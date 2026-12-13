import React, { useRef, useState } from 'react';
import { Copy, FilePlus2, FileUp, Trash2, X } from 'lucide-react';
import { ScriptDocument } from '../lib/storage';

interface ScriptLibraryDrawerProps {
  open: boolean;
  onClose: () => void;
  scripts: ScriptDocument[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onImport: (title: string, content: string) => void;
}

export const ScriptLibraryDrawer: React.FC<ScriptLibraryDrawerProps> = ({
  open,
  onClose,
  scripts,
  activeId,
  onSelect,
  onCreate,
  onDuplicate,
  onDelete,
  onImport,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const cleanName = file.name.replace(/\.(fountain|txt|md)$/i, '') || 'İçe Aktarılan Senaryo';
      onImport(cleanName, content);
      onClose();
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-xs flex-col bg-white dark:bg-[#24272C] border-r border-[#E4E4DF] dark:border-[#363A42] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#ECECE6] dark:border-[#363A42] px-5 py-4">
          <h2 className="text-base font-semibold tracking-tight text-[#141413] dark:text-[#ECEEF2]">
            Senaryolarım
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-md text-[#6B6B65] dark:text-[#A2A7B0] hover:bg-[#F2F2EE] dark:hover:bg-[#32363E] cursor-pointer"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-[#ECECE6] dark:border-[#363A42] px-4 py-3">
          <button
            type="button"
            onClick={() => {
              onCreate();
              onClose();
            }}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#141413] dark:bg-[#ECEEF2] px-3 text-xs font-medium text-white dark:text-[#1E2024] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span>Yeni Senaryo</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#E4E4DF] dark:border-[#3E434C] px-3 text-xs font-medium text-[#141413] dark:text-[#ECEEF2] hover:bg-[#F2F2EE] dark:hover:bg-[#32363E] transition-colors cursor-pointer whitespace-nowrap"
            title=".fountain veya .txt dosyası aç"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>Aç</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".fountain,.txt,.md"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <div className="subtle-scroll flex-1 overflow-y-auto p-3 space-y-1">
          {scripts
            .slice()
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .map((script) => {
              const isActive = script.id === activeId;
              const isConfirming = confirmDeleteId === script.id;
              const wordCount = script.content.trim()
                ? script.content.trim().split(/\s+/).length
                : 0;

              return (
                <div
                  key={script.id}
                  className={`group rounded-lg px-3 py-2.5 transition-colors ${
                    isActive
                      ? 'bg-[#F2F2EE] dark:bg-[#32363E]'
                      : 'hover:bg-[#F7F7F5] dark:hover:bg-[#2C3037]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(script.id);
                      onClose();
                    }}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="truncate text-sm font-medium text-[#141413] dark:text-[#ECEEF2]">
                      {script.title || 'İsimsiz Senaryo'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#767670] dark:text-[#A2A7B0] tabular-nums">
                      {wordCount} kelime ·{' '}
                      {new Date(script.updatedAt).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </div>
                  </button>

                  <div className="mt-2 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicate(script.id)}
                      className="inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] text-[#6B6B65] dark:text-[#A2A7B0] hover:bg-white dark:hover:bg-[#3B404A] hover:text-[#141413] dark:hover:text-[#ECEEF2] cursor-pointer"
                      title="Çoğalt"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Çoğalt</span>
                    </button>
                    {scripts.length > 1 && (
                      isConfirming ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(script.id);
                              setConfirmDeleteId(null);
                            }}
                            className="h-7 rounded bg-[#C83E2B] px-2 text-[11px] font-medium text-white cursor-pointer"
                          >
                            Sil
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-7 rounded px-2 text-[11px] text-[#6B6B65] dark:text-[#A2A7B0] hover:bg-white dark:hover:bg-[#3B404A] cursor-pointer"
                          >
                            İptal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(script.id)}
                          className="inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] text-[#6B6B65] dark:text-[#A2A7B0] hover:bg-white dark:hover:bg-[#3B404A] hover:text-[#C83E2B] cursor-pointer"
                          title="Sil"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Sil</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
        </div>

        <div className="border-t border-[#ECECE6] dark:border-[#363A42] px-5 py-3 text-[11px] text-[#767670] dark:text-[#A2A7B0]">
          Tüm senaryolar cihazınızda güvenle saklanır ve çevrimdışı çalışır.
        </div>
      </aside>
    </div>
  );
};
