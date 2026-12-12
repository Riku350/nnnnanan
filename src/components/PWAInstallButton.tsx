import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'gold' | 'forest' | 'outline'; className?: string }> = ({
  variant = 'forest',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const baseClasses =
    variant === 'gold'
      ? 'bg-[#C8A45D] text-[#0D241B] hover:bg-[#DFC07F]'
      : variant === 'outline'
      ? 'border border-[#C8A45D]/50 text-[#FAF9F6] hover:bg-[#C8A45D]/15'
      : 'bg-[#0D241B] text-[#FAF9F6] hover:bg-[#143327]';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${baseClasses} ${className}`}
      >
        {isIOS ? <Smartphone className="h-4 w-4" /> : <Download className="h-4 w-4" />}
        <span>{isIOS ? 'Install on iPhone' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Install Riddhi Siddhi Yatra Club App"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#C8A45D]/30 bg-[#0D241B] p-6 text-[#FAF9F6] shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-2xl font-semibold text-[#DFC07F]">
                Install Mobile App
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[#FAF9F6]/70 hover:bg-white/10 hover:text-white cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#FAF9F6]/85 leading-relaxed">
                <li>1. Tap the <strong>Share</strong> icon in Safari&apos;s bottom toolbar.</li>
                <li>2. Scroll down and select <strong>Add to Home Screen</strong>.</li>
                <li>3. Tap <strong>Add</strong> to launch Riddhi Siddhi Yatra Club like a native app.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-[#FAF9F6]/85 leading-relaxed">
                <li>1. Open your browser menu (three dots in the top-right corner).</li>
                <li>2. Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                <li>3. Launch anytime for quick offline booking passes and trip guides.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-[#C8A45D] py-2.5 text-sm font-semibold text-[#0D241B] hover:bg-[#DFC07F] transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-16 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-xl border border-amber-300/40 bg-[#0D241B] px-4 py-2 text-xs font-medium text-[#DFC07F] shadow-xl"
    >
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline Mode — Showing saved travel details</span>
    </div>
  );
};
