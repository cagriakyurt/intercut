import React, { useEffect, useRef, useState } from 'react';
import { FilePlus2, X } from 'lucide-react';

export type ScriptTemplateId = 'standard' | 'blank' | 'short_film';

interface NewScriptModalProps {
  open: boolean;
  onClose: () => void;
  defaultTitle: string;
  onCreate: (title: string, author: string, template: ScriptTemplateId) => void;
}

const TEMPLATES: Array<{ id: ScriptTemplateId; title: string; desc: string }> = [
  {
    id: 'standard',
    title: 'Standart Başlangıç',
    desc: 'Kapak sayfası, örnek bir sahne başlığı ve diyalog bloğu ile başlar.',
  },
  {
    id: 'short_film',
    title: 'Kısa Film Taslağı',
    desc: 'Üç perdelik bölüm başlıkları, özet satırları ve örnek sahneler içerir.',
  },
  {
    id: 'blank',
    title: 'Boş Sayfa',
    desc: 'Sadece başlık ve tertemiz bir yazım alanı ile sıfırdan başlar.',
  },
];

export const NewScriptModal: React.FC<NewScriptModalProps> = ({
  open,
  onClose,
  defaultTitle,
  onCreate,
}) => {
  const [title, setTitle] = useState(defaultTitle);
  const [author, setAuthor] = useState('');
  const [template, setTemplate] = useState<ScriptTemplateId>('standard');
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTitle(defaultTitle);
      setTemplate('standard');
      requestAnimationFrame(() => {
        titleInputRef.current?.focus();
        titleInputRef.current?.select();
      });
    }
  }, [open, defaultTitle]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = title.trim() || defaultTitle;
    onCreate(finalTitle, author.trim(), template);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-xl bg-white dark:bg-[#26292E] border border-[#E4E4DF] dark:border-[#363A42] p-6 shadow-xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#141413] dark:text-[#ECEEF2]">
              Yeni Senaryo
            </h2>
            <p className="mt-1 text-xs text-[#767670] dark:text-[#A2A7B0]">
              Yeni bir Fountain projesi oluşturun.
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

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="new-script-title"
              className="block text-xs font-medium text-[#575752] dark:text-[#A2A7B0]"
            >
              Senaryo Başlığı
            </label>
            <input
              ref={titleInputRef}
              id="new-script-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Son Vapur"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DFDFD9] dark:border-[#3E434C] bg-[#F7F7F5] dark:bg-[#1E2024] px-3 text-sm text-[#141413] dark:text-[#ECEEF2] placeholder:text-[#9A9A92] dark:placeholder:text-[#787E89] focus:border-[#C83E2B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-script-author"
              className="block text-xs font-medium text-[#575752] dark:text-[#A2A7B0]"
            >
              Yazar (İsteğe bağlı)
            </label>
            <input
              id="new-script-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Adınız Soyadınız"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DFDFD9] dark:border-[#3E434C] bg-[#F7F7F5] dark:bg-[#1E2024] px-3 text-sm text-[#141413] dark:text-[#ECEEF2] placeholder:text-[#9A9A92] dark:placeholder:text-[#787E89] focus:border-[#C83E2B] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#575752] dark:text-[#A2A7B0]">
              Şablon
            </span>
            <div className="mt-1.5 space-y-2">
              {TEMPLATES.map((tpl) => {
                const selected = template === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplate(tpl.id)}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#C83E2B] bg-[#C83E2B]/5 dark:bg-[#C83E2B]/15'
                        : 'border-[#E4E4DF] dark:border-[#363A42] hover:bg-[#F7F7F5] dark:hover:bg-[#30343B]'
                    }`}
                  >
                    <div className="text-sm font-medium text-[#141413] dark:text-[#ECEEF2]">
                      {tpl.title}
                    </div>
                    <div className="mt-0.5 text-xs text-[#6B6B65] dark:text-[#A2A7B0]">
                      {tpl.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-[#E4E4DF] dark:border-[#3E434C] px-4 text-sm font-medium text-[#575752] dark:text-[#C0C5CE] hover:bg-[#F7F7F5] dark:hover:bg-[#32363E] transition-colors cursor-pointer"
          >
            İptal
          </button>
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#C83E2B] px-4 text-sm font-semibold text-white hover:bg-[#B03524] transition-colors cursor-pointer"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Oluştur</span>
          </button>
        </div>
      </form>
    </div>
  );
};
