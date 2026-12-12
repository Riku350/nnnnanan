import React, { useRef, useState } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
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
  BannerItem,
  GalleryItem,
  ServiceCategory,
  ServiceItem,
  SiteSettings,
  TestimonialItem,
  TravelPackage,
} from '../../types/domain';

// Shared Upload Button Helper
const MediaUploadButton: React.FC<{
  accept: string;
  label: string;
  onUploaded: (res: { mediaUrl: string; r2Key: string; mediaType: 'image' | 'video'; storage: 'r2' | 'local' }) => void;
  onError: (msg: string) => void;
}> = ({ accept, label, onUploaded, onError }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadAdminMedia(file);
      onUploaded(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <>
      <input ref={inputRef} type="file" accept={accept} onChange={handleFile} className="hidden" />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#0D241B]/15 bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#0D241B] hover:bg-[#ECEAE3] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
      >
        <Upload className="h-3.5 w-3.5 text-[#9E7C3B]" />
        <span>{uploading ? 'Uploading...' : label}</span>
      </button>
    </>
  );
};

// 1. SERVICES MANAGER (Rafting, Adventure, Bikes, Hotels, Camping, Char Dham, etc.)
export const AdminServicesPanel: React.FC<{
  services: ServiceItem[];
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}> = ({ services, onRefresh, onNotify }) => {
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [catFilter, setCatFilter] = useState<'all' | ServiceCategory>('all');

  const filtered = catFilter === 'all' ? services : services.filter((s) => s.category === catFilter);

  const startNew = () => {
    setEditing({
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await saveService({
        ...editing,
        id: editing.id || undefined,
      });
      onNotify(`Saved "${editing.name}" — customer website updated live.`);
      setEditing(null);
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'adventure', 'stay', 'rental', 'pilgrimage', 'transport', 'guide'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                catFilter === cat
                  ? 'bg-[#0D241B] text-white'
                  : 'border border-[#0D241B]/12 bg-white text-[#4C6158]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0D241B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#143327] cursor-pointer"
        >
          <Plus className="h-4 w-4 text-[#DFC07F]" />
          <span>Add New Service</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-2xl border border-[#C8A45D]/40 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold text-[#0D241B]">
              {editing.id ? `Edit Service: ${editing.name}` : 'Create New Service'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-medium text-[#4C6158] hover:text-[#0D241B] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#0D241B]">Service Name</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D241B]">Category</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value as ServiceCategory })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm bg-white"
              >
                <option value="adventure">Adventure (Rafting / Bungee / Fox)</option>
                <option value="stay">Stay (Camping / Hotels)</option>
                <option value="rental">Bike & Scooty Rental</option>
                <option value="pilgrimage">Char Dham / Ganga Aarti</option>
                <option value="transport">Taxi & Transportation</option>
                <option value="guide">Tour Guide</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D241B]">Price (INR)</label>
              <input
                type="number"
                required
                min={0}
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) || 0 })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#0D241B]">Price Unit</label>
              <input
                type="text"
                value={editing.price_unit}
                onChange={(e) => setEditing({ ...editing, price_unit: e.target.value })}
                placeholder="per person / per day"
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D241B]">Duration</label>
              <input
                type="text"
                value={editing.duration}
                onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0D241B]">Location</label>
              <input
                type="text"
                value={editing.location}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D241B]">Subtitle</label>
            <input
              type="text"
              value={editing.subtitle}
              onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
              className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0D241B]">Description</label>
            <textarea
              rows={3}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#0D241B]/15 p-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-semibold text-[#0D241B]">Photo URL</label>
              <input
                type="text"
                value={editing.image_url}
                onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-xs font-mono"
              />
            </div>
            <MediaUploadButton
              accept="image/jpeg,image/png,image/webp"
              label="Upload Photo to R2"
              onUploaded={(res) => setEditing({ ...editing, image_url: res.mediaUrl })}
              onError={onNotify}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="flex items-center gap-2 text-sm text-[#0D241B] cursor-pointer">
              <input
                type="checkbox"
                checked={editing.available}
                onChange={(e) => setEditing({ ...editing, available: e.target.checked })}
                className="h-4 w-4 accent-[#0D241B]"
              />
              <span>Available for customer booking</span>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0D241B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#143327] disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-4 w-4 text-[#DFC07F]" />
              <span>{saving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-[#0D241B]/10 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#0D241B]/10 bg-[#FAF9F6] text-xs font-semibold text-[#4C6158]">
            <tr>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3">Availability</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0D241B]/8">
            {filtered.map((svc) => (
              <tr key={svc.id} className="hover:bg-[#FAF9F6]/70">
                <td className="px-4 py-3 font-medium text-[#0D241B]">
                  <div>{svc.name}</div>
                  <div className="text-xs font-normal text-[#4C6158] truncate max-w-xs">{svc.subtitle}</div>
                </td>
                <td className="px-4 py-3 text-xs capitalize text-[#4C6158]">{svc.category}</td>
                <td className="px-4 py-3 text-right font-mono font-semibold text-[#0D241B] tabular-nums">
                  ₹{svc.price.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-xs">
                  <span className={svc.available ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                    {svc.available ? 'Available' : 'Paused'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEditing(svc)}
                    className="rounded-lg border border-[#0D241B]/15 px-3 py-1.5 text-xs font-semibold text-[#0D241B] hover:bg-[#F2F0EA] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteService(svc.id);
                      onNotify(`Deleted "${svc.name}".`);
                      onRefresh();
                    }}
                    className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                    aria-label={`Delete ${svc.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// 2. PACKAGES MANAGER
export const AdminPackagesPanel: React.FC<{
  packages: TravelPackage[];
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}> = ({ packages, onRefresh, onNotify }) => {
  const [editing, setEditing] = useState<TravelPackage | null>(null);
  const [inclusionsText, setInclusionsText] = useState('');

  const openEditor = (pkg?: TravelPackage) => {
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
    setEditing(target);
    setInclusionsText(target.inclusions.join('\n'));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await savePackage({
      ...editing,
      id: editing.id || undefined,
      inclusions: inclusionsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    onNotify(`Saved package "${editing.title}".`);
    setEditing(null);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0D241B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <Plus className="h-4 w-4 text-[#DFC07F]" />
          <span>Add Package</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="rounded-2xl border border-[#C8A45D]/40 bg-white p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-display text-xl font-semibold text-[#0D241B]">
              {editing.id ? 'Edit Package' : 'New Travel Package'}
            </h3>
            <button type="button" onClick={() => setEditing(null)} className="text-xs text-[#4C6158] cursor-pointer">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Package Title"
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Duration (e.g. 2 Days / 1 Night)"
              value={editing.duration}
              onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
              className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
            />
            <input
              type="number"
              required
              placeholder="Offer Price (INR)"
              value={editing.price}
              onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) || 0 })}
              className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm font-mono"
            />
            <input
              type="number"
              placeholder="Original Price (optional)"
              value={editing.original_price ?? ''}
              onChange={(e) =>
                setEditing({ ...editing, original_price: e.target.value ? Number(e.target.value) : null })
              }
              className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm font-mono"
            />
            <input
              type="text"
              placeholder="Category"
              value={editing.category}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Package summary"
            value={editing.summary}
            onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
            className="w-full rounded-xl border border-[#0D241B]/15 p-3 text-sm"
          />
          <textarea
            rows={4}
            placeholder="Inclusions (one per line)"
            value={inclusionsText}
            onChange={(e) => setInclusionsText(e.target.value)}
            className="w-full rounded-xl border border-[#0D241B]/15 p-3 text-sm"
          />
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={editing.image_url}
              onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
              className="flex-1 min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-xs font-mono"
            />
            <MediaUploadButton
              accept="image/jpeg,image/png,image/webp"
              label="Upload Cover Photo"
              onUploaded={(res) => setEditing({ ...editing, image_url: res.mediaUrl })}
              onError={onNotify}
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#0D241B] px-5 text-xs font-semibold text-white cursor-pointer"
            >
              Save Package
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {packages.map((pkg) => (
          <div key={pkg.id} className="rounded-2xl border border-[#0D241B]/10 bg-white p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-[#4C6158]">
                <span>{pkg.category} · {pkg.duration}</span>
                <span className="font-mono font-bold text-[#0D241B]">₹{pkg.price.toLocaleString('en-IN')}</span>
              </div>
              <h4 className="mt-1 font-display text-xl font-semibold text-[#0D241B]">{pkg.title}</h4>
              <p className="mt-1 text-xs text-[#4C6158] line-clamp-2">{pkg.summary}</p>
            </div>
            <div className="mt-4 flex justify-end gap-2 border-t border-[#0D241B]/8 pt-3">
              <button
                type="button"
                onClick={() => openEditor(pkg)}
                className="rounded-lg border border-[#0D241B]/15 px-3 py-1.5 text-xs font-semibold text-[#0D241B] cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deletePackage(pkg.id);
                  onNotify(`Deleted package "${pkg.title}".`);
                  onRefresh();
                }}
                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// 3. GALLERY, BANNERS & TESTIMONIALS MANAGER
export const AdminMediaAndContentPanel: React.FC<{
  gallery: GalleryItem[];
  banners: BannerItem[];
  testimonials: TestimonialItem[];
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}> = ({ gallery, banners, testimonials, onRefresh, onNotify }) => {
  // Gallery form
  const [gTitle, setGTitle] = useState('');
  const [gCategory, setGCategory] = useState('Adventure');
  const [gCaption, setGCaption] = useState('');
  const [gUrl, setGUrl] = useState('');
  const [gType, setGType] = useState<'image' | 'video'>('image');
  const [gR2Key, setGR2Key] = useState('');

  // Banner form
  const [bTitle, setBTitle] = useState(banners[0]?.title || '');
  const [bSubtitle, setBSubtitle] = useState(banners[0]?.subtitle || '');
  const [bUrl, setBUrl] = useState(banners[0]?.media_url || '/src/assets/images/hero_rishikesh_ganga_1797088235948.jpg');
  const [bType, setBType] = useState<'image' | 'video'>(banners[0]?.media_type || 'image');

  // Testimonial form
  const [tAuthor, setTAuthor] = useState('');
  const [tCity, setTCity] = useState('');
  const [tTrip, setTTrip] = useState('');
  const [tQuote, setTQuote] = useState('');

  const handleAddGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTitle || !gUrl) return;
    await addGalleryItem({
      title: gTitle,
      category: gCategory,
      media_type: gType,
      media_url: gUrl,
      r2_key: gR2Key,
      caption: gCaption,
      featured: true,
    });
    setGTitle('');
    setGCaption('');
    setGUrl('');
    setGR2Key('');
    onNotify('Published new media to Photo & Video Gallery.');
    onRefresh();
  };

  const handleSaveHeroBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveBanner({
      id: banners[0]?.id,
      title: bTitle,
      subtitle: bSubtitle,
      media_url: bUrl,
      media_type: bType,
      cta_text: banners[0]?.cta_text || 'Book Your Experience',
      cta_target: banners[0]?.cta_target || '/river-rafting',
      active: true,
    });
    onNotify('Homepage hero banner updated live.');
    onRefresh();
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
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
    onNotify('Added guest testimonial to homepage.');
    onRefresh();
  };

  return (
    <div className="space-y-8">
      {/* Homepage Hero Banner Manager */}
      <section className="rounded-2xl border border-[#0D241B]/10 bg-white p-6 space-y-4">
        <h3 className="font-display text-2xl font-semibold text-[#0D241B]">
          Homepage Hero Banner & Video
        </h3>
        <form onSubmit={handleSaveHeroBanner} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Hero Headline"
            value={bTitle}
            onChange={(e) => setBTitle(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3.5 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Hero Subtitle"
            value={bSubtitle}
            onChange={(e) => setBSubtitle(e.target.value)}
            className="w-full rounded-xl border border-[#0D241B]/15 p-3 text-sm"
          />
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              required
              value={bUrl}
              onChange={(e) => setBUrl(e.target.value)}
              placeholder="Banner Image or MP4 Video URL"
              className="flex-1 min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-xs font-mono"
            />
            <MediaUploadButton
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              label="Upload Banner / Video"
              onUploaded={(res) => {
                setBUrl(res.mediaUrl);
                setBType(res.mediaType);
                onNotify('Banner media uploaded.');
              }}
              onError={onNotify}
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#0D241B] px-5 text-xs font-semibold text-white cursor-pointer"
            >
              Update Hero Banner
            </button>
          </div>
        </form>
        {banners.length > 1 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {banners.slice(1).map((b) => (
              <div key={b.id} className="flex items-center gap-2 rounded-lg border border-[#0D241B]/10 px-3 py-1.5 text-xs">
                <span>{b.title}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteBanner(b.id);
                    onRefresh();
                  }}
                  className="text-red-700 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Gallery Upload & Manager */}
      <section className="rounded-2xl border border-[#0D241B]/10 bg-white p-6 space-y-5">
        <h3 className="font-display text-2xl font-semibold text-[#0D241B]">
          Photo & Video Gallery Uploads (Cloudflare R2 Ready)
        </h3>
        <form onSubmit={handleAddGallery} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Media Title"
            value={gTitle}
            onChange={(e) => setGTitle(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Category (Adventure / Camping / Yatra)"
            value={gCategory}
            onChange={(e) => setGCategory(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Short Caption"
            value={gCaption}
            onChange={(e) => setGCaption(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
          <div className="sm:col-span-3 flex flex-wrap items-center gap-3">
            <input
              type="text"
              required
              placeholder="Upload a file or paste verified media URL"
              value={gUrl}
              onChange={(e) => setGUrl(e.target.value)}
              className="flex-1 min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-xs font-mono"
            />
            <MediaUploadButton
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              label="Upload Photo / Video"
              onUploaded={(res) => {
                setGUrl(res.mediaUrl);
                setGType(res.mediaType);
                setGR2Key(res.r2Key);
                onNotify(`Uploaded ${res.mediaType} to ${res.storage === 'r2' ? 'Cloudflare R2' : 'media storage'}.`);
              }}
              onError={onNotify}
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#0D241B] px-5 text-xs font-semibold text-white cursor-pointer"
            >
              Publish to Gallery
            </button>
          </div>
        </form>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {gallery.map((item) => (
            <div key={item.id} className="overflow-hidden rounded-xl border border-[#0D241B]/10 bg-[#FAF9F6]">
              <div className="h-32 bg-[#0D241B] overflow-hidden">
                {item.media_type === 'video' ? (
                  <video src={item.media_url} muted className="h-full w-full object-cover" />
                ) : (
                  <img src={item.media_url} alt={item.title} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#0D241B]">{item.title}</p>
                  <p className="text-[11px] text-[#4C6158]">{item.category} · {item.media_type}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteGalleryItem(item.id);
                    onNotify(`Removed "${item.title}" from gallery.`);
                    onRefresh();
                  }}
                  aria-label={`Delete ${item.title}`}
                  className="rounded-lg p-1.5 text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials Manager */}
      <section className="rounded-2xl border border-[#0D241B]/10 bg-white p-6 space-y-4">
        <h3 className="font-display text-2xl font-semibold text-[#0D241B]">
          Guest Testimonials
        </h3>
        <form onSubmit={handleAddTestimonial} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            placeholder="Guest Name"
            value={tAuthor}
            onChange={(e) => setTAuthor(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="City"
            value={tCity}
            onChange={(e) => setTCity(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
          <input
            type="text"
            placeholder="Trip Taken"
            value={tTrip}
            onChange={(e) => setTTrip(e.target.value)}
            className="min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
          <textarea
            rows={2}
            required
            placeholder="Guest review quote..."
            value={tQuote}
            onChange={(e) => setTQuote(e.target.value)}
            className="sm:col-span-3 rounded-xl border border-[#0D241B]/15 p-3 text-sm"
          />
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-[#0D241B] px-5 text-xs font-semibold text-white cursor-pointer"
            >
              Add Testimonial
            </button>
          </div>
        </form>
        <div className="divide-y divide-[#0D241B]/8">
          {testimonials.map((t) => (
            <div key={t.id} className="py-3 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0D241B]">
                  {t.author_name} <span className="font-normal text-[#4C6158]">· {t.author_city} · {t.trip_taken}</span>
                </p>
                <p className="mt-0.5 text-xs text-[#4C6158]">{t.quote}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await deleteTestimonial(t.id);
                  onNotify('Deleted testimonial.');
                  onRefresh();
                }}
                className="text-xs text-red-700 hover:underline shrink-0 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

// 4. WEBSITE SETTINGS, UPI & PAYMENT QR, CONTACT & SOCIAL LINKS
export const AdminSettingsPanel: React.FC<{
  settings: SiteSettings;
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}> = ({ settings, onRefresh, onNotify }) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSiteSettings(form);
      onNotify('Website settings, UPI & contact details updated live.');
      onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-[#0D241B]/10 bg-white p-6 space-y-6">
      <div>
        <h3 className="font-display text-2xl font-semibold text-[#0D241B]">
          Business Details, UPI Payment QR & Social Links
        </h3>
        <p className="mt-1 text-xs text-[#4C6158]">
          Changes saved here automatically update the customer website header, footer, Contact page, and Booking PDFs.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">Business Name</label>
          <input
            type="text"
            value={form.business_name}
            onChange={(e) => setForm({ ...form, business_name: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">Owner Name</label>
          <input
            type="text"
            value={form.owner_name}
            onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#0D241B]">Rishikesh Address</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">Phone Number</label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">WhatsApp Number</label>
          <input
            type="text"
            value={form.whatsapp}
            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">Business Email</label>
          <input
            type="email"
            value={form.business_email}
            onChange={(e) => setForm({ ...form, business_email: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">Official UPI ID</label>
          <input
            type="text"
            value={form.upi_id}
            onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">UPI Payee Name</label>
          <input
            type="text"
            value={form.upi_payee_name}
            onChange={(e) => setForm({ ...form, upi_payee_name: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">Payment QR Image</label>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="text"
              value={form.payment_qr_url}
              onChange={(e) => setForm({ ...form, payment_qr_url: e.target.value })}
              placeholder="Upload QR image"
              className="flex-1 min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-xs font-mono"
            />
            <MediaUploadButton
              accept="image/jpeg,image/png,image/webp"
              label="Upload QR"
              onUploaded={(res) => setForm({ ...form, payment_qr_url: res.mediaUrl })}
              onError={onNotify}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">Instagram URL</label>
          <input
            type="url"
            value={form.instagram_url}
            onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">Facebook URL</label>
          <input
            type="url"
            value={form.facebook_url}
            onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">YouTube URL</label>
          <input
            type="url"
            value={form.youtube_url}
            onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
            className="mt-1 w-full min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0D241B]">Cinematic Hero Video (MP4/WebM)</label>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="text"
              value={form.hero_video_url}
              onChange={(e) => setForm({ ...form, hero_video_url: e.target.value })}
              placeholder="Optional looping mountain video URL"
              className="flex-1 min-h-[42px] rounded-xl border border-[#0D241B]/15 px-3 text-xs font-mono"
            />
            <MediaUploadButton
              accept="video/mp4,video/webm"
              label="Upload Video"
              onUploaded={(res) => setForm({ ...form, hero_video_url: res.mediaUrl })}
              onError={onNotify}
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0D241B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#143327] disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4 text-[#DFC07F]" />
          <span>{saving ? 'Saving Settings...' : 'Save Website Settings'}</span>
        </button>
      </div>
    </form>
  );
};
