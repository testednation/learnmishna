import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle';
  alwaysShowGuide?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'primary',
  alwaysShowGuide = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    if (!alwaysShowGuide) return null;
    return (
      <div className="inline-flex items-center gap-2 text-sm text-[#1E3A5F] dark:text-[#7DA5D8]">
        <Check className="w-4 h-4" />
        <span>Installed for offline use</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'primary'
            ? 'inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-[#1E3A5F] text-[#FBF9F5] hover:bg-[#162C49] dark:bg-[#2C4F7C] dark:hover:bg-[#366096] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-4 h-4" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS || alwaysShowGuide) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className={
            variant === 'primary'
              ? 'min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-app-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer'
              : 'min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-app-hairline text-app-ink hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
          }
        >
          <Smartphone className="w-4 h-4" />
          <span>{isIOS ? 'Install on iOS' : 'How to Install Offline'}</span>
        </button>

        {showGuideModal && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[1px] sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
          >
            <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-lg bg-app-elevated border-t sm:border border-app-hairline px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-6 shadow-xl">
              <div className="sm:hidden w-10 h-1.5 rounded-full bg-stone-300 dark:bg-stone-700 mx-auto mb-3" />
              <div className="flex items-start justify-between gap-4">
                <h3
                  id="pwa-install-title"
                  className="font-editorial text-xl font-semibold text-app-ink"
                >
                  Install Seder Mishnah Offline
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 -mr-2 -mt-2 sm:m-0 flex items-center justify-center p-1 text-stone-500 hover:text-app-ink cursor-pointer"
                  aria-label="Close install instructions"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-4 space-y-2.5 text-sm text-app-secondary leading-relaxed list-decimal list-inside">
                  <li>
                    Open this page in <strong>Safari</strong> on your iPhone or iPad.
                  </li>
                  <li>
                    Tap the <strong>Share</strong> icon in the browser toolbar.
                  </li>
                  <li>
                    Scroll down and select <strong>Add to Home Screen</strong>.
                  </li>
                  <li>
                    Open the Offline Library tab to download all six orders for full offline study.
                  </li>
                </ol>
              ) : (
                <div className="mt-4 space-y-3 text-sm text-app-secondary leading-relaxed">
                  <p>
                    This application includes a full Progressive Web App manifest and service worker for offline use.
                  </p>
                  <ul className="space-y-2 list-disc list-inside">
                    <li>
                      <strong>Chrome / Edge (Desktop):</strong> Click the install icon in the browser address bar or open browser menu → <em>Save and Share → Install Seder Mishnah</em>.
                    </li>
                    <li>
                      <strong>Android:</strong> Tap the browser menu (⋮) and choose <em>Install app</em> or <em>Add to Home screen</em>.
                    </li>
                    <li>
                      <strong>iOS Safari:</strong> Tap <em>Share → Add to Home Screen</em>.
                    </li>
                  </ul>
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-sm font-medium rounded-lg sm:rounded-md bg-app-accent transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-16 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-md border border-stone-300 dark:border-stone-700 bg-[#1C1917] dark:bg-[#EFECE6] text-[#FBF9F5] dark:text-[#141210] px-3.5 py-2 text-xs font-medium shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Reading from saved local library</span>
    </div>
  );
};
