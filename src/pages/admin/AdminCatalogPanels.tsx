import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Film,
  Image as ImageIcon,
  Phone,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  addGalleryItem,
  addTestimonial,
  deleteBanner,
  deleteGalleryItem,
  deletePackage,
  deleteService,
  deleteTestimonial,
  saveBanner,
  savePackage,
  saveService,
  updateSiteSettings,
  uploadAdminMedia,
} from '../../lib/api';
import type {
  AuditLogItem,
  BannerItem,
  GalleryItem,
  ServiceCategory,
  ServiceItem,
  SiteSettings,
  TestimonialItem,
  TravelPackage,
} from '../../types/domain';

// Shared Upload Button with Real Percentage Progress Bar
export const MediaUploadButton: React.FC<{
  accept: string;
  label: string;
  onUploaded: (res: {
    mediaUrl: string;
    r2Key: string;
    mediaType: 'image' | 'video';
    storage: 'r2' | 'local';
  }) => void;
  onError: (msg: string) => void;
}> = ({ accept, label, onUploaded, onError }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setProgress(5);
    try {
      const res = await uploadAdminMedia(file, (pct) => setProgress(pct));
      setProgress(100);
      onUploaded(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Upload failed / अपलोड विफल हुआ।');
    } finally {
      window.setTimeout(() => {
        setUploading(false);
        setProgress(0);
      }, 300);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="inline-flex flex-col gap-1.5">
      <input ref={inputRef} type="file" accept={accept} onChange={handleFile} className="hidden" />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#0F2B20]/20 bg-[#FAF8F2] px-4 py-2 text-sm font-semibold text-[#0F2B20] hover:bg-[#EFECE3] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
      >
        <Upload className="h-4 w-4 text-[#9E7C3B]" />
        <span>{uploading ? `Uploading ${progress}%...` : label}</span>
      </button>
      {uploading && (
        <div className="h-2 w-full min-w-[140px] overflow-hidden rounded-full bg-[#0F2B20]/10">
          <div
            className="h-full bg-[#C8A45D] transition-all duration-150"
            style={{ width: `${Math.max(progress, 8)}%` }}
          />
        </div>
      )}
    </div>
  );
};

// 1. PACKAGES & SERVICES PRICE MANAGER ("पैकेज और कीमत")
export const AdminPackagesAndPricesPanel: React.FC<{
  services: ServiceItem[];
  packages: TravelPackage[];
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}> = ({ services, packages, onRefresh, onNotify }) => {
  const [subTab, setSubTab] = useState<'services' | 'packages'>('services');

  // Service Editor state
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [savingService, setSavingService] = useState(false);

  // Package Editor state
  const [editingPkg, setEditingPkg] = useState<TravelPackage | null>(null);
  const [inclusionsText, setInclusionsText] = useState('');
  const [savingPkg, setSavingPkg] = useState(false);

  const startNewService = () => {
    setEditingService({
      id: '',
      slug: '',
      category: 'adventure',
      name: '',
      subtitle: '',
      description: '',
      price: 999,
      price_unit: 'per person',
      duration: '2 Hours',
      location: 'Laxman Jhula, Rishikesh',
      highlights: ['Certified local guides', 'Direct Rishikesh desk pricing'],
      inclusions: ['Safety gear & briefing'],
      image_url: '/src/assets/images/service_river_rafting_1797088231890.jpg',
      available: true,
      featured: false,
      sort_order: services.length + 1,
    });
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    setSavingService(true);
    try {
      await saveService({ ...editingService, id: editingService.id || undefined });
      onNotify(`"${editingService.name}" सेव हो गया — वेबसाइट पर अपडेट हो गया है।`);
      setEditingService(null);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Service save failed.', true);
    } finally {
      setSavingService(false);
    }
  };

  const toggleServiceAvailability = async (svc: ServiceItem) => {
    try {
      await saveService({ ...svc, available: !svc.available });
      onNotify(
        svc.available
          ? `"${svc.name}" को बंद (Disabled) कर दिया गया।`
          : `"${svc.name}" को चालू (Enabled) कर दिया गया।`
      );
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update status.', true);
    }
  };

  const openPackageEditor = (pkg?: TravelPackage) => {
    const target: TravelPackage = pkg || {
      id: '',
      slug: '',
      title: '',
      duration: '2 Days / 1 Night',
      price: 2999,
      original_price: 3500,
      category: 'Adventure Combo',
      summary: '',
      inclusions: ['16 KM River Rafting', 'Riverside Camp Stay'],
      image_url: '/src/assets/images/service_luxury_camping_1797088230645.jpg',
      available: true,
      featured: true,
      sort_order: packages.length + 1,
    };
    setEditingPkg(target);
    setInclusionsText(target.inclusions.join('\n'));
  };

  const handleSavePkg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    setSavingPkg(true);
    try {
      await savePackage({
        ...editingPkg,
        id: editingPkg.id || undefined,
        inclusions: inclusionsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onNotify(`पैकेज "${editingPkg.title}" सेव हो गया।`);
      setEditingPkg(null);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Package save failed.', true);
    } finally {
      setSavingPkg(false);
    }
  };

  const togglePkgAvailability = async (pkg: TravelPackage) => {
    try {
      await savePackage({ ...pkg, available: !pkg.available });
      onNotify(
        pkg.available
          ? `पैकेज "${pkg.title}" बंद कर दिया गया।`
          : `पैकेज "${pkg.title}" चालू कर दिया गया।`
      );
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update package.', true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Large Simple Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('services')}
            className={`min-h-[46px] rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer ${
              subTab === 'services'
                ? 'bg-[#0F2B20] text-[#DFC07F]'
                : 'border border-[#0F2B20]/15 bg-white text-[#0F2B20] hover:bg-[#FAF8F2]'
            }`}
          >
            सभी सेवाएं और कीमत / Services ({services.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('packages')}
            className={`min-h-[46px] rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer ${
              subTab === 'packages'
                ? 'bg-[#0F2B20] text-[#DFC07F]'
                : 'border border-[#0F2B20]/15 bg-white text-[#0F2B20] hover:bg-[#FAF8F2]'
            }`}
          >
            यात्रा पैकेज / Travel Packages ({packages.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => (subTab === 'services' ? startNewService() : openPackageEditor())}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#C8A45D] px-5 py-2.5 text-sm font-bold text-[#0F2B20] hover:bg-[#b8934b] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>{subTab === 'services' ? 'नई सेवा जोड़ें / Add Service' : 'नया पैकेज जोड़ें / Add Package'}</span>
        </button>
      </div>

      {/* SERVICES VIEW */}
      {subTab === 'services' && (
        <div className="space-y-5">
          {editingService && (
            <form
              onSubmit={handleSaveService}
              className="rounded-2xl border-2 border-[#C8A45D] bg-white p-5 sm:p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">
                  {editingService.id ? `बदलें / Edit: ${editingService.name}` : 'नई सेवा जोड़ें / New Service'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingService(null)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#0F2B20]/15 px-3 text-sm font-medium text-[#4C6158] cursor-pointer"
                >
                  <X className="h-4 w-4" /> बंद करें
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    सेवा का नाम / Service Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingService.name}
                    onChange={(e) => setEditingService({ ...editingService, name: e.target.value })}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    कीमत (₹) / Price (INR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingService.price}
                    onChange={(e) =>
                      setEditingService({ ...editingService, price: Number(e.target.value) || 0 })
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-base font-mono font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    श्रेणी / Category
                  </label>
                  <select
                    value={editingService.category}
                    onChange={(e) =>
                      setEditingService({ ...editingService, category: e.target.value as ServiceCategory })
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm bg-white"
                  >
                    <option value="adventure">Adventure (Rafting / Bungee / Fox)</option>
                    <option value="stay">Camping & Hotels</option>
                    <option value="rental">Bike & Scooty Rental</option>
                    <option value="pilgrimage">Char Dham / Ganga Aarti</option>
                    <option value="transport">Taxi & Transport</option>
                    <option value="guide">Tour Guide</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    इकाई / Price Unit
                  </label>
                  <input
                    type="text"
                    value={editingService.price_unit}
                    onChange={(e) => setEditingService({ ...editingService, price_unit: e.target.value })}
                    placeholder="per person / per day"
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    समय / Duration
                  </label>
                  <input
                    type="text"
                    value={editingService.duration}
                    onChange={(e) => setEditingService({ ...editingService, duration: e.target.value })}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    स्थान / Location
                  </label>
                  <input
                    type="text"
                    value={editingService.location}
                    onChange={(e) => setEditingService({ ...editingService, location: e.target.value })}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F2B20]">
                  विवरण / Description
                </label>
                <textarea
                  rows={3}
                  value={editingService.description}
                  onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#0F2B20]/20 p-3.5 text-sm"
                />
              </div>

              {/* Photo preview & upload */}
              <div className="rounded-xl border border-[#0F2B20]/10 bg-[#FAF8F2] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                {editingService.image_url && (
                  <img
                    src={editingService.image_url}
                    alt={editingService.name || 'Preview'}
                    className="h-24 w-36 rounded-lg object-cover border border-[#0F2B20]/10 shrink-0"
                  />
                )}
                <div className="flex-1 space-y-2">
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    फोटो / Service Photo
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <MediaUploadButton
                      accept="image/jpeg,image/png,image/webp"
                      label="नई फोटो अपलोड करें / Upload Photo"
                      onUploaded={(res) => {
                        setEditingService({ ...editingService, image_url: res.mediaUrl });
                        onNotify('फोटो अपलोड हो गई। अब Save बटन दबाएं।');
                      }}
                      onError={(msg) => onNotify(msg, true)}
                    />
                    <input
                      type="text"
                      value={editingService.image_url}
                      onChange={(e) => setEditingService({ ...editingService, image_url: e.target.value })}
                      placeholder="Photo URL"
                      className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-[#0F2B20]/15 bg-white px-3 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <label className="flex items-center gap-2.5 text-sm font-medium text-[#0F2B20] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingService.available}
                    onChange={(e) => setEditingService({ ...editingService, available: e.target.checked })}
                    className="h-5 w-5 accent-[#0F2B20]"
                  />
                  <span>ग्राहकों के लिए चालू रखें (Available for booking)</span>
                </label>

                <button
                  type="submit"
                  disabled={savingService}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F2B20] px-6 py-2.5 text-sm font-semibold text-[#DFC07F] hover:bg-[#173c2d] disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingService ? 'सेव हो रहा है...' : 'बदलाव सेव करें / Save Changes'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {services.map((svc) => (
              <div
                key={svc.id}
                className="rounded-2xl border border-[#0F2B20]/10 bg-white p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex gap-4">
                  <img
                    src={svc.image_url}
                    alt={svc.name}
                    className="h-24 w-24 rounded-xl object-cover shrink-0 bg-[#0F2B20]/10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display text-xl font-semibold text-[#0F2B20] leading-tight">
                        {svc.name}
                      </h4>
                      <span className="font-mono text-lg font-bold text-[#0F2B20] tabular-nums shrink-0">
                        ₹{svc.price.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4C6158]">
                      {svc.price_unit} · {svc.duration}
                    </p>
                    <p className="mt-1.5 text-xs font-semibold">
                      Status:{' '}
                      <span className={svc.available ? 'text-emerald-700' : 'text-red-700'}>
                        {svc.available ? 'चालू (Active)' : 'बंद (Disabled)'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0F2B20]/10 pt-3">
                  <button
                    type="button"
                    onClick={() => toggleServiceAvailability(svc)}
                    className={`min-h-[42px] rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
                      svc.available
                        ? 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    {svc.available ? 'बंद करें / Disable' : 'चालू करें / Enable'}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingService(svc)}
                      className="min-h-[42px] rounded-xl bg-[#0F2B20] px-4 text-xs font-semibold text-white hover:bg-[#173c2d] cursor-pointer"
                    >
                      कीमत/फोटो बदलें (Edit)
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteService(svc.id);
                          onNotify(`"${svc.name}" हटा दिया गया।`);
                          onRefresh();
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Delete failed.', true);
                        }
                      }}
                      aria-label={`Delete ${svc.name}`}
                      className="min-h-[42px] rounded-xl border border-red-200 px-3 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PACKAGES VIEW */}
      {subTab === 'packages' && (
        <div className="space-y-5">
          {editingPkg && (
            <form
              onSubmit={handleSavePkg}
              className="rounded-2xl border-2 border-[#C8A45D] bg-white p-5 sm:p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">
                  {editingPkg.id ? `पैकेज बदलें: ${editingPkg.title}` : 'नया यात्रा पैकेज / New Package'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingPkg(null)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#0F2B20]/15 px-3 text-sm text-[#4C6158] cursor-pointer"
                >
                  <X className="h-4 w-4" /> बंद करें
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    पैकेज का नाम / Package Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingPkg.title}
                    onChange={(e) => setEditingPkg({ ...editingPkg, title: e.target.value })}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    दिन और रात / Duration
                  </label>
                  <input
                    type="text"
                    value={editingPkg.duration}
                    onChange={(e) => setEditingPkg({ ...editingPkg, duration: e.target.value })}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    ऑफर कीमत (₹) / Offer Price *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingPkg.price}
                    onChange={(e) => setEditingPkg({ ...editingPkg, price: Number(e.target.value) || 0 })}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-base font-mono font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    पुरानी कीमत (वैकल्पिक) / Original Price
                  </label>
                  <input
                    type="number"
                    value={editingPkg.original_price ?? ''}
                    onChange={(e) =>
                      setEditingPkg({
                        ...editingPkg,
                        original_price: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2B20]">
                    श्रेणी / Category
                  </label>
                  <input
                    type="text"
                    value={editingPkg.category}
                    onChange={(e) => setEditingPkg({ ...editingPkg, category: e.target.value })}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F2B20]">
                  पैकेज विवरण / Description
                </label>
                <textarea
                  rows={2}
                  value={editingPkg.summary}
                  onChange={(e) => setEditingPkg({ ...editingPkg, summary: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#0F2B20]/20 p-3.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F2B20]">
                  क्या-क्या शामिल है (हर लाइन में एक) / Inclusions
                </label>
                <textarea
                  rows={3}
                  value={inclusionsText}
                  onChange={(e) => setInclusionsText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#0F2B20]/20 p-3.5 text-sm"
                />
              </div>

              <div className="rounded-xl border border-[#0F2B20]/10 bg-[#FAF8F2] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                {editingPkg.image_url && (
                  <img
                    src={editingPkg.image_url}
                    alt={editingPkg.title || 'Preview'}
                    className="h-24 w-36 rounded-lg object-cover border border-[#0F2B20]/10 shrink-0"
                  />
                )}
                <div className="flex-1 flex flex-wrap items-center gap-3">
                  <MediaUploadButton
                    accept="image/jpeg,image/png,image/webp"
                    label="कवर फोटो अपलोड करें / Upload Photo"
                    onUploaded={(res) => {
                      setEditingPkg({ ...editingPkg, image_url: res.mediaUrl });
                      onNotify('पैकेज फोटो अपलोड हो गई।');
                    }}
                    onError={(msg) => onNotify(msg, true)}
                  />
                  <input
                    type="text"
                    value={editingPkg.image_url}
                    onChange={(e) => setEditingPkg({ ...editingPkg, image_url: e.target.value })}
                    className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-[#0F2B20]/15 bg-white px-3 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <label className="flex items-center gap-2.5 text-sm font-medium text-[#0F2B20] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPkg.available}
                    onChange={(e) => setEditingPkg({ ...editingPkg, available: e.target.checked })}
                    className="h-5 w-5 accent-[#0F2B20]"
                  />
                  <span>वेबसाइट पर दिखाएं (Enabled)</span>
                </label>
                <button
                  type="submit"
                  disabled={savingPkg}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F2B20] px-6 text-sm font-semibold text-[#DFC07F] hover:bg-[#173c2d] disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingPkg ? 'सेव हो रहा है...' : 'पैकेज सेव करें / Save Package'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="rounded-2xl border border-[#0F2B20]/10 bg-white p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex gap-4">
                  <img
                    src={pkg.image_url}
                    alt={pkg.title}
                    className="h-24 w-24 rounded-xl object-cover shrink-0 bg-[#0F2B20]/10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display text-xl font-semibold text-[#0F2B20] leading-tight">
                        {pkg.title}
                      </h4>
                      <span className="font-mono text-lg font-bold text-[#0F2B20] tabular-nums shrink-0">
                        ₹{pkg.price.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4C6158]">
                      {pkg.category} · {pkg.duration}
                    </p>
                    <p className="mt-1.5 text-xs font-semibold">
                      Status:{' '}
                      <span className={pkg.available ? 'text-emerald-700' : 'text-red-700'}>
                        {pkg.available ? 'चालू (Active)' : 'बंद (Disabled)'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0F2B20]/10 pt-3">
                  <button
                    type="button"
                    onClick={() => togglePkgAvailability(pkg)}
                    className={`min-h-[42px] rounded-xl px-3.5 text-xs font-semibold cursor-pointer ${
                      pkg.available
                        ? 'border border-amber-300 bg-amber-50 text-amber-900'
                        : 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {pkg.available ? 'बंद करें / Disable' : 'चालू करें / Enable'}
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openPackageEditor(pkg)}
                      className="min-h-[42px] rounded-xl bg-[#0F2B20] px-4 text-xs font-semibold text-white cursor-pointer"
                    >
                      बदलें (Edit)
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deletePackage(pkg.id);
                          onNotify(`पैकेज "${pkg.title}" हटा दिया गया।`);
                          onRefresh();
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Delete failed.', true);
                        }
                      }}
                      aria-label={`Delete ${pkg.title}`}
                      className="min-h-[42px] rounded-xl border border-red-200 px-3 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// 2. PHOTO & VIDEO MANAGER ("फोटो और वीडियो")
export const AdminPhotoVideoPanel: React.FC<{
  gallery: GalleryItem[];
  testimonials: TestimonialItem[];
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}> = ({ gallery, testimonials, onRefresh, onNotify }) => {
  const [gTitle, setGTitle] = useState('');
  const [gCategory, setGCategory] = useState('Adventure');
  const [gCaption, setGCaption] = useState('');
  const [gUrl, setGUrl] = useState('');
  const [gType, setGType] = useState<'image' | 'video'>('image');
  const [gR2Key, setGR2Key] = useState('');
  const [publishing, setPublishing] = useState(false);

  // Reviews state
  const [tAuthor, setTAuthor] = useState('');
  const [tCity, setTCity] = useState('');
  const [tTrip, setTTrip] = useState('');
  const [tQuote, setTQuote] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const handlePublishMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle.trim() || !gUrl.trim()) {
      onNotify('कृपया पहले फोटो/वीडियो चुनें और नाम लिखें।', true);
      return;
    }
    setPublishing(true);
    try {
      await addGalleryItem({
        title: gTitle.trim(),
        category: gCategory,
        media_type: gType,
        media_url: gUrl.trim(),
        r2_key: gR2Key,
        caption: gCaption.trim(),
        featured: true,
      });
      setGTitle('');
      setGCaption('');
      setGUrl('');
      setGR2Key('');
      onNotify('फोटो/वीडियो गैलरी में पब्लिश हो गया।');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Publish failed.', true);
    } finally {
      setPublishing(false);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingReview(true);
    try {
      await addTestimonial({
        author_name: tAuthor,
        author_city: tCity,
        trip_taken: tTrip,
        rating: 5,
        quote: tQuote,
        featured: true,
      });
      setTAuthor('');
      setTCity('');
      setTTrip('');
      setTQuote('');
      onNotify('ग्राहक रिव्यू वेबसाइट पर जोड़ दिया गया।');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not add review.', true);
    } finally {
      setSavingReview(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Step-by-Step Simple Upload & Preview */}
      <section className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">
            नई फोटो या वीडियो अपलोड करें / Upload Photo or Video
          </h3>
          <p className="mt-1 text-sm text-[#4C6158]">
            1. फाइल चुनें → 2. लाइव प्रीव्यू देखें → 3. गैलरी में पब्लिश करें।
          </p>
        </div>

        <form onSubmit={handlePublishMedia} className="space-y-4">
          <div className="rounded-2xl border-2 border-dashed border-[#C8A45D]/60 bg-[#FAF8F2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0F2B20]">
                चरण 1: अपने फोन या कंप्यूटर से फोटो / वीडियो चुनें
              </p>
              <p className="text-xs text-[#4C6158]">
                JPG, PNG, WebP (फोटो) या MP4, WebM (वीडियो) — सीधे Cloudflare R2 / सुरक्षित स्टोरेज में अपलोड।
              </p>
            </div>
            <MediaUploadButton
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              label="फोटो / वीडियो चुनें (Select File)"
              onUploaded={(res) => {
                setGUrl(res.mediaUrl);
                setGType(res.mediaType);
                setGR2Key(res.r2Key);
                if (!gTitle) {
                  setGTitle(res.mediaType === 'video' ? 'Rishikesh Adventure Video' : 'Rishikesh Yatra Photo');
                }
                onNotify(
                  `${res.mediaType === 'video' ? 'वीडियो' : 'फोटो'} सफलतापूर्वक अपलोड हो गया! अब नीचे "गैलरी में जोड़ें" बटन दबाएं।`
                );
              }}
              onError={(msg) => onNotify(msg, true)}
            />
          </div>

          {/* Live Preview before publishing */}
          {gUrl && (
            <div className="rounded-2xl border border-[#0F2B20]/15 bg-[#FAF8F2] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <Eye className="h-4 w-4" />
                  प्रीव्यू तैयार है / Live Preview ({gType === 'video' ? 'Video' : 'Photo'})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setGUrl('');
                    setGR2Key('');
                  }}
                  className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                >
                  हटाएं (Clear)
                </button>
              </div>
              <div className="max-h-64 overflow-hidden rounded-xl bg-[#0F2B20]">
                {gType === 'video' ? (
                  <video src={gUrl} controls className="max-h-64 w-full object-contain" />
                ) : (
                  <img src={gUrl} alt="Upload preview" className="max-h-64 w-full object-contain" />
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#0F2B20]">
                शीर्षक / Title *
              </label>
              <input
                type="text"
                required
                placeholder="जैसे: 16 KM Ganga Rafting"
                value={gTitle}
                onChange={(e) => setGTitle(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F2B20]">
                श्रेणी / Category
              </label>
              <select
                value={gCategory}
                onChange={(e) => setGCategory(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm bg-white"
              >
                <option value="Adventure">Adventure (Rafting / Bungee)</option>
                <option value="Camping">Camping & Hotels</option>
                <option value="Char Dham">Char Dham Yatra</option>
                <option value="Ganga Aarti">Ganga Aarti</option>
                <option value="Bikes">Bike & Scooty Rental</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0F2B20]">
                छोटा विवरण / Caption
              </label>
              <input
                type="text"
                placeholder="Optional note"
                value={gCaption}
                onChange={(e) => setGCaption(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <input
              type="text"
              placeholder="या सीधे फोटो/वीडियो लिंक पेस्ट करें (Optional URL)"
              value={gUrl}
              onChange={(e) => setGUrl(e.target.value)}
              className="flex-1 min-w-[220px] min-h-[44px] rounded-xl border border-[#0F2B20]/15 px-3 text-xs font-mono"
            />
            <button
              type="submit"
              disabled={publishing || !gUrl}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F2B20] px-6 text-sm font-semibold text-[#DFC07F] hover:bg-[#173c2d] disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{publishing ? 'पब्लिश हो रहा है...' : 'गैलरी में जोड़ें / Publish'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Existing Gallery Items */}
      <section className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">
          मौजूदा फोटो और वीडियो / Published Gallery ({gallery.length})
        </h3>
        {gallery.length === 0 ? (
          <p className="text-sm text-[#4C6158]">अभी कोई फोटो या वीडियो नहीं है। ऊपर से अपलोड करें।</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-2xl border border-[#0F2B20]/10 bg-[#FAF8F2] flex flex-col"
              >
                <div className="h-44 bg-[#0F2B20] overflow-hidden relative">
                  {item.media_type === 'video' ? (
                    <video src={item.media_url} controls muted className="h-full w-full object-cover" />
                  ) : (
                    <img
                      src={item.media_url}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0F2B20]">{item.title}</p>
                    <p className="text-xs text-[#4C6158] flex items-center gap-1 mt-0.5">
                      {item.media_type === 'video' ? (
                        <Film className="h-3.5 w-3.5 text-[#9E7C3B]" />
                      ) : (
                        <ImageIcon className="h-3.5 w-3.5 text-[#9E7C3B]" />
                      )}
                      <span>
                        {item.category} · {item.media_type === 'video' ? 'Video' : 'Photo'}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteGalleryItem(item.id);
                        onNotify(`"${item.title}" गैलरी से हटा दिया गया।`);
                        onRefresh();
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Delete failed.', true);
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>हटाएं</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Customer Reviews (Testimonials) */}
      <section className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">
          ग्राहक रिव्यू / Customer Reviews ({testimonials.length})
        </h3>
        <form onSubmit={handleAddReview} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="ग्राहक का नाम / Name"
            value={tAuthor}
            onChange={(e) => setTAuthor(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
          />
          <input
            type="text"
            placeholder="शहर / City"
            value={tCity}
            onChange={(e) => setTCity(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
          />
          <input
            type="text"
            placeholder="यात्रा / Trip (e.g. River Rafting)"
            value={tTrip}
            onChange={(e) => setTTrip(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
          />
          <textarea
            rows={2}
            required
            placeholder="ग्राहक का अनुभव लिखें / Customer review..."
            value={tQuote}
            onChange={(e) => setTQuote(e.target.value)}
            className="sm:col-span-3 rounded-xl border border-[#0F2B20]/20 p-3.5 text-sm"
          />
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={savingReview}
              className="min-h-[44px] rounded-xl bg-[#0F2B20] px-5 text-sm font-semibold text-[#DFC07F] cursor-pointer"
            >
              {savingReview ? 'सेव हो रहा है...' : 'रिव्यू जोड़ें / Add Review'}
            </button>
          </div>
        </form>
        <div className="divide-y divide-[#0F2B20]/10">
          {testimonials.map((t) => (
            <div key={t.id} className="py-3 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0F2B20]">
                  {t.author_name}{' '}
                  <span className="font-normal text-[#4C6158]">
                    · {t.author_city} · {t.trip_taken}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[#4C6158]">{t.quote}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await deleteTestimonial(t.id);
                    onNotify('रिव्यू हटा दिया गया।');
                    onRefresh();
                  } catch (err) {
                    onNotify(err instanceof Error ? err.message : 'Delete failed.', true);
                  }
                }}
                className="text-xs font-semibold text-red-700 hover:underline shrink-0 cursor-pointer"
              >
                हटाएं
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

// 3. WEBSITE SETTINGS, HERO BANNER & UPI QR ("वेबसाइट सेटिंग")
export const AdminWebsiteSettingsPanel: React.FC<{
  settings: SiteSettings;
  banners: BannerItem[];
  auditLogs: AuditLogItem[];
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}> = ({ settings, banners, auditLogs, onRefresh, onNotify }) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [bTitle, setBTitle] = useState(banners[0]?.title || '');
  const [bSubtitle, setBSubtitle] = useState(banners[0]?.subtitle || '');
  const [bUrl, setBUrl] = useState(
    banners[0]?.media_url || '/src/assets/images/hero_rishikesh_ganga_1797088235948.jpg'
  );
  const [bType, setBType] = useState<'image' | 'video'>(banners[0]?.media_type || 'image');
  const [savingBanner, setSavingBanner] = useState(false);
  const [showLogs, setShowLogs] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    if (banners[0]) {
      setBTitle(banners[0].title);
      setBSubtitle(banners[0].subtitle);
      setBUrl(banners[0].media_url);
      setBType(banners[0].media_type);
    }
  }, [banners]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateSiteSettings(form);
      onNotify('वेबसाइट सेटिंग और UPI QR अपडेट हो गया।');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save settings.', true);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBanner(true);
    try {
      await saveBanner({
        id: banners[0]?.id,
        title: bTitle,
        subtitle: bSubtitle,
        media_url: bUrl,
        media_type: bType,
        cta_text: banners[0]?.cta_text || 'Book Now',
        cta_target: banners[0]?.cta_target || '/river-rafting',
        active: true,
      });
      onNotify('होमपेज बैनर लाइव अपडेट हो गया।');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save banner.', true);
    } finally {
      setSavingBanner(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* UPI & Website Title / Video */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5 sm:p-6 space-y-5"
      >
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">
            UPI पेमेंट, QR कोड और वेबसाइट सेटिंग / UPI & Site Settings
          </h3>
          <p className="mt-1 text-sm text-[#4C6158]">
            यहाँ बदली गई जानकारी तुरंत ग्राहकों को बुकिंग रसीद और होमपेज पर दिखेगी।
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#0F2B20]">
              व्यवसाय का नाम / Business Name
            </label>
            <input
              type="text"
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F2B20]">
              आधिकारिक UPI ID / Official UPI ID
            </label>
            <input
              type="text"
              value={form.upi_id}
              onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F2B20]">
              UPI नाम / Payee Name
            </label>
            <input
              type="text"
              value={form.upi_payee_name}
              onChange={(e) => setForm({ ...form, upi_payee_name: e.target.value })}
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F2B20]">
              होमपेज वीडियो (MP4/WebM) / Hero Background Video
            </label>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={form.hero_video_url}
                onChange={(e) => setForm({ ...form, hero_video_url: e.target.value })}
                placeholder="Optional MP4 video URL"
                className="flex-1 min-w-[160px] min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3 text-xs font-mono"
              />
              <MediaUploadButton
                accept="video/mp4,video/webm"
                label="वीडियो अपलोड"
                onUploaded={(res) => {
                  setForm({ ...form, hero_video_url: res.mediaUrl });
                  onNotify('होमपेज वीडियो अपलोड हो गया। अब सेव करें।');
                }}
                onError={(msg) => onNotify(msg, true)}
              />
            </div>
          </div>
        </div>

        {/* Payment QR Preview + Upload */}
        <div className="rounded-xl border border-[#0F2B20]/10 bg-[#FAF8F2] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          {form.payment_qr_url ? (
            <img
              src={form.payment_qr_url}
              alt="UPI QR"
              className="h-28 w-28 rounded-xl border border-[#0F2B20]/15 bg-white object-contain p-1 shrink-0"
            />
          ) : (
            <div className="h-28 w-28 rounded-xl border border-dashed border-[#0F2B20]/20 bg-white flex items-center justify-center text-xs text-[#4C6158] text-center p-2 shrink-0">
              No QR uploaded
            </div>
          )}
          <div className="flex-1 space-y-2">
            <label className="block text-xs font-semibold text-[#0F2B20]">
              पेमेंट QR फोटो / Payment QR Code Image
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <MediaUploadButton
                accept="image/jpeg,image/png,image/webp"
                label="QR फोटो अपलोड करें / Upload QR"
                onUploaded={(res) => {
                  setForm({ ...form, payment_qr_url: res.mediaUrl });
                  onNotify('QR कोड अपलोड हो गया। अब सेव बटन दबाएं।');
                }}
                onError={(msg) => onNotify(msg, true)}
              />
              <input
                type="text"
                value={form.payment_qr_url}
                onChange={(e) => setForm({ ...form, payment_qr_url: e.target.value })}
                placeholder="QR Image URL"
                className="flex-1 min-w-[180px] min-h-[44px] rounded-xl border border-[#0F2B20]/15 bg-white px-3 text-xs font-mono"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F2B20] px-6 text-sm font-semibold text-[#DFC07F] hover:bg-[#173c2d] disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>{savingSettings ? 'सेव हो रहा है...' : 'सेटिंग सेव करें / Save Settings'}</span>
          </button>
        </div>
      </form>

      {/* Homepage Hero Banner */}
      <form
        onSubmit={handleSaveBanner}
        className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5 sm:p-6 space-y-4"
      >
        <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">
          होमपेज बैनर / Homepage Hero Banner
        </h3>
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#0F2B20]">
              मुख्य हेडिंग / Hero Headline
            </label>
            <input
              type="text"
              required
              value={bTitle}
              onChange={(e) => setBTitle(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0F2B20]">
              उप-शीर्षक / Hero Subtitle
            </label>
            <textarea
              rows={2}
              value={bSubtitle}
              onChange={(e) => setBSubtitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#0F2B20]/20 p-3.5 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              required
              value={bUrl}
              onChange={(e) => setBUrl(e.target.value)}
              placeholder="Banner photo or video URL"
              className="flex-1 min-w-[200px] min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3 text-xs font-mono"
            />
            <MediaUploadButton
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              label="बैनर अपलोड करें"
              onUploaded={(res) => {
                setBUrl(res.mediaUrl);
                setBType(res.mediaType);
                onNotify('बैनर फाइल अपलोड हो गई। अब सेव करें।');
              }}
              onError={(msg) => onNotify(msg, true)}
            />
            <button
              type="submit"
              disabled={savingBanner}
              className="min-h-[44px] rounded-xl bg-[#0F2B20] px-5 text-sm font-semibold text-[#DFC07F] cursor-pointer"
            >
              {savingBanner ? 'सेव...' : 'बैनर अपडेट करें'}
            </button>
          </div>
        </div>
        {banners.length > 1 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {banners.slice(1).map((b) => (
              <div key={b.id} className="flex items-center gap-2 rounded-lg border border-[#0F2B20]/10 px-3 py-1.5 text-xs">
                <span>{b.title}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteBanner(b.id);
                    onRefresh();
                  }}
                  className="text-red-700 cursor-pointer"
                >
                  हटाएं
                </button>
              </div>
            ))}
          </div>
        )}
      </form>

      {/* Collapsible Activity Log for Security Transparency */}
      <div className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5">
        <button
          type="button"
          onClick={() => setShowLogs((s) => !s)}
          className="w-full flex items-center justify-between text-left text-sm font-semibold text-[#0F2B20] cursor-pointer"
        >
          <span>सुरक्षा और एडमिन रिकॉर्ड / Admin Activity Log ({auditLogs.length})</span>
          <span className="text-xs text-[#9E7C3B]">{showLogs ? 'छुपाएं (Hide)' : 'देखें (View)'}</span>
        </button>
        {showLogs && (
          <div className="mt-4 divide-y divide-[#0F2B20]/10 text-xs max-h-64 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-semibold text-[#0F2B20] mr-2">{log.action}</span>
                  <span className="text-[#4C6158]">{log.details}</span>
                </div>
                <span className="font-mono text-[#4C6158] tabular-nums">{log.created_at}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// 4. WHATSAPP & CONTACT DETAILS ("WhatsApp और Contact")
export const AdminContactSettingsPanel: React.FC<{
  settings: SiteSettings;
  onRefresh: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}> = ({ settings, onRefresh, onNotify }) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSiteSettings(form);
      onNotify('WhatsApp, फोन नंबर और पता वेबसाइट पर अपडेट हो गया।');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save contact details.', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#0F2B20]/10 bg-white p-5 sm:p-6 space-y-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F2B20] text-[#DFC07F] shrink-0">
          <Phone className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-display text-2xl font-semibold text-[#0F2B20]">
            WhatsApp, फोन और संपर्क जानकारी / Contact & Social Links
          </h3>
          <p className="mt-0.5 text-sm text-[#4C6158]">
            यहाँ से अपना WhatsApp नंबर, कॉल नंबर, पता और सोशल मीडिया लिंक बदलें।
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-[#0F2B20]">
            WhatsApp नंबर / WhatsApp Number
          </label>
          <input
            type="text"
            value={form.whatsapp}
            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
            className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-base font-mono tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0F2B20]">
            कॉल नंबर / Phone Number
          </label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-base font-mono tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0F2B20]">
            संचालक का नाम / Owner Name
          </label>
          <input
            type="text"
            value={form.owner_name}
            onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
            className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0F2B20]">
            बिज़नेस ईमेल / Business Email
          </label>
          <input
            type="email"
            value={form.business_email}
            onChange={(e) => setForm({ ...form, business_email: e.target.value })}
            className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#0F2B20]">
            ऑफिस का पता / Rishikesh Office Address
          </label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0F2B20]">Instagram Link</label>
          <input
            type="url"
            value={form.instagram_url}
            onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
            placeholder="https://instagram.com/..."
            className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0F2B20]">Facebook Link</label>
          <input
            type="url"
            value={form.facebook_url}
            onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
            placeholder="https://facebook.com/..."
            className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#0F2B20]">YouTube Link</label>
          <input
            type="url"
            value={form.youtube_url}
            onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
            placeholder="https://youtube.com/..."
            className="mt-1 w-full min-h-[44px] rounded-xl border border-[#0F2B20]/20 px-3.5 text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#0F2B20] px-6 text-sm font-semibold text-[#DFC07F] hover:bg-[#173c2d] disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'सेव हो रहा है...' : 'संपर्क जानकारी सेव करें / Save Contact Info'}</span>
        </button>
      </div>
    </form>
  );
};
