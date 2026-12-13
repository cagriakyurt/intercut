import React from 'react';
import { FileDown, Printer, X } from 'lucide-react';
import { ParsedScreenplay } from '../lib/fountain';
import { EditorSettings } from '../lib/storage';
import { ScreenplayPreview } from './ScreenplayPreview';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  scriptTitle: string;
  parsed: ParsedScreenplay;
  settings: EditorSettings;
  onUpdateSettings: (patch: Partial<EditorSettings>) => void;
  onExportPDF: () => void;
  onDownloadFountain: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  scriptTitle,
  parsed,
  settings,
  onUpdateSettings,
  onExportPDF,
  onDownloadFountain,
}) => {
  if (!open) return null;

  const isA4 = settings.paperSize === 'a4';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full sm:max-w-4xl flex-col overflow-hidden rounded-t-2xl sm:rounded-xl bg-white dark:bg-[#26292E] border border-[#E4E4DF] dark:border-[#363A42] shadow-xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#ECECE6] dark:border-[#363A42] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#141413] dark:text-[#ECEEF2]">
              PDF Önizleme ve Dışa Aktar
            </h2>
            <p className="mt-0.5 text-xs text-[#767670] dark:text-[#A2A7B0] tabular-nums">
              {scriptTitle} · {isA4 ? 'A4 (210 × 297 mm)' : 'US Letter (216 × 279 mm)'} ·{' '}
              {parsed.stats.estimatedPages} sayfa · {parsed.stats.scenes} sahne
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#6B6B65] dark:text-[#A2A7B0] hover:bg-[#F2F2EE] dark:hover:bg-[#32363E] cursor-pointer"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[1fr_300px] overflow-hidden">
          {/* Live A4 PDF Preview Pane */}
          <div className="subtle-scroll hidden md:block overflow-y-auto bg-[#ECECE6] dark:bg-[#1E2024] p-6 border-r border-[#E4E4DF] dark:border-[#363A42]">
            <div className="mx-auto w-full max-w-[520px]">
              <ScreenplayPreview
                parsed={parsed}
                alignment={settings.alignment}
                showSceneNumbers={settings.showSceneNumbers}
                showNotes={false}
                showTitlePage={settings.showTitlePage}
                paperSize={settings.paperSize}
                isModalPreview
              />
            </div>
          </div>

          {/* Export Options Column */}
          <div className="subtle-scroll flex flex-col justify-between overflow-y-auto p-6">
            <div className="space-y-4">
              {/* Paper size (Default A4) */}
              <div>
                <span className="block text-xs font-medium text-[#575752] dark:text-[#A2A7B0]">
                  Sayfa Boyutu
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-[#F2F2EE] dark:bg-[#1E2024] p-1">
                  {(['a4', 'letter'] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => onUpdateSettings({ paperSize: size })}
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        settings.paperSize === size
                          ? 'bg-white dark:bg-[#32363E] text-[#141413] dark:text-[#ECEEF2] shadow-xs'
                          : 'text-[#6B6B65] dark:text-[#A2A7B0] hover:text-[#141413] dark:hover:text-[#ECEEF2]'
                      }`}
                    >
                      {size === 'a4' ? 'A4 (Varsayılan)' : 'US Letter'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dialogue Alignment */}
              <div>
                <span className="block text-xs font-medium text-[#575752] dark:text-[#A2A7B0]">
                  Diyalog Düzeni
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-[#F2F2EE] dark:bg-[#1E2024] p-1">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ alignment: 'centered' })}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      settings.alignment === 'centered'
                        ? 'bg-white dark:bg-[#32363E] text-[#141413] dark:text-[#ECEEF2] shadow-xs'
                        : 'text-[#6B6B65] dark:text-[#A2A7B0] hover:text-[#141413] dark:hover:text-[#ECEEF2]'
                    }`}
                  >
                    Ortalanmış
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ alignment: 'classic' })}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      settings.alignment === 'classic'
                        ? 'bg-white dark:bg-[#32363E] text-[#141413] dark:text-[#ECEEF2] shadow-xs'
                        : 'text-[#6B6B65] dark:text-[#A2A7B0] hover:text-[#141413] dark:hover:text-[#ECEEF2]'
                    }`}
                  >
                    Klasik
                  </button>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 border-t border-[#ECECE6] dark:border-[#363A42] pt-4">
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-[#141413] dark:text-[#ECEEF2]">
                  <span>Kapak sayfasını dahil et</span>
                  <input
                    type="checkbox"
                    checked={settings.showTitlePage}
                    onChange={(e) => onUpdateSettings({ showTitlePage: e.target.checked })}
                    className="h-4 w-4 accent-[#C83E2B] rounded cursor-pointer"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-[#141413] dark:text-[#ECEEF2]">
                  <span>Sahne numaralarını göster</span>
                  <input
                    type="checkbox"
                    checked={settings.showSceneNumbers}
                    onChange={(e) => onUpdateSettings({ showSceneNumbers: e.target.checked })}
                    className="h-4 w-4 accent-[#C83E2B] rounded cursor-pointer"
                  />
                </label>
              </div>

              <p className="rounded-lg bg-[#F7F7F5] dark:bg-[#1E2024] px-3.5 py-2.5 text-xs leading-relaxed text-[#5F5F59] dark:text-[#A2A7B0]">
                PDF çıktısı varsayılan olarak <strong>A4</strong> boyutunda ve Türkçe karakter destekli vektörel <strong>Courier Prime</strong> yazı tipiyle hazırlanır.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onExportPDF}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#C83E2B] text-sm font-semibold text-white hover:bg-[#B03524] transition-colors cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>{isA4 ? 'A4 PDF Olarak Kaydet' : 'PDF Olarak Kaydet'}</span>
              </button>
              <button
                type="button"
                onClick={onDownloadFountain}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#E4E4DF] dark:border-[#3E434C] text-sm font-medium text-[#141413] dark:text-[#ECEEF2] hover:bg-[#F7F7F5] dark:hover:bg-[#32363E] transition-colors cursor-pointer"
              >
                <FileDown className="h-4 w-4" />
                <span>.fountain Dosyası İndir</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
