import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-md font-medium transition-colors cursor-pointer ${
          compact
            ? 'h-8 px-2.5 text-xs text-[#141413] dark:text-[#ECEEF2] border border-[#DFDFD9] dark:border-[#3E434C] hover:bg-[#EFEFEA] dark:hover:bg-[#30343B]'
            : 'h-9 px-3 text-xs text-[#141413] dark:text-[#ECEEF2] border border-[#DFDFD9] dark:border-[#3E434C] hover:bg-[#EFEFEA] dark:hover:bg-[#30343B]'
        }`}
        title="Uygulamayı cihaza yükle"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Uygulamayı Yükle</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border border-[#DFDFD9] dark:border-[#3E434C] px-2.5 text-xs font-medium text-[#141413] dark:text-[#ECEEF2] hover:bg-[#EFEFEA] dark:hover:bg-[#30343B] transition-colors cursor-pointer"
          title="Ana ekrana ekle"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Ana Ekrana Ekle</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-2xl sm:rounded-xl bg-white dark:bg-[#26292E] border border-[#E4E4DF] dark:border-[#363A42] p-6 shadow-xl pb-safe"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-base font-semibold text-[#141413] dark:text-[#ECEEF2]">
                  intercut&apos;ı Uygulama Olarak Kaydet
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B6B65] dark:text-[#A2A7B0] hover:bg-[#F2F2EE] dark:hover:bg-[#32363E] cursor-pointer"
                  aria-label="Kapat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#575752] dark:text-[#A2A7B0]">
                Telefonunuzda uygulama gibi tam ekran ve çevrimdışı kullanmak için:
              </p>
              <ol className="mt-4 space-y-3 text-sm text-[#141413] dark:text-[#ECEEF2]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F2F2EE] dark:bg-[#32363E] text-xs font-semibold tabular-nums">
                    1
                  </span>
                  <span>
                    Tarayıcı alt çubuğundaki <Share className="inline h-3.5 w-3.5 mx-0.5 -mt-0.5" />{' '}
                    <strong>Paylaş</strong> simgesine dokunun.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F2F2EE] dark:bg-[#32363E] text-xs font-semibold tabular-nums">
                    2
                  </span>
                  <span>
                    Listeden <strong>Ana Ekrana Ekle</strong> seçeneğini belirleyin.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F2F2EE] dark:bg-[#32363E] text-xs font-semibold tabular-nums">
                    3
                  </span>
                  <span>
                    Sağ üstten <strong>Ekle</strong>&apos;ye dokunarak tamamlayın.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 h-11 w-full rounded-lg bg-[#141413] dark:bg-[#ECEEF2] text-sm font-medium text-white dark:text-[#1E2024] hover:opacity-90 transition-opacity cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
