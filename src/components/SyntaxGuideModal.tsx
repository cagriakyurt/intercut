import React from 'react';
import { Plus, X } from 'lucide-react';

interface SyntaxGuideModalProps {
  open: boolean;
  onClose: () => void;
  onInsertSnippet: (snippet: string) => void;
}

const SNIPPETS: Array<{ title: string; syntax: string; note: string }> = [
  {
    title: 'Sahne Başlığı (Türkçe / Zorunlu)',
    syntax: '.İÇ. - EV - SALON - GECE',
    note: 'Başına nokta koyduğunuzda veya İÇ./DIŞ. ile başladığında otomatik kalın ve büyük harf olur.',
  },
  {
    title: 'Sahne Numarası',
    syntax: '.DIŞ. - SOKAK - GÜN #12A#',
    note: 'Satır sonunda #...# ile özel sahne numarası belirleyebilirsiniz.',
  },
  {
    title: 'Karakter ve Diyalog',
    syntax: 'DENİZ\n(sessizce)\nBuraya gelmemeliydin.',
    note: 'Tamamen büyük harf satır karakter olur; altındaki parantez ve diyalog otomatik ortalanır.',
  },
  {
    title: 'Zorunlu Karakter (@)',
    syntax: '@Kısa Ad\nDiyalog metni.',
    note: 'Küçük harf içeren karakter isimlerinin başına @ ekleyebilirsiniz.',
  },
  {
    title: 'İkili Diyalog (Aynı Anda Konuşma)',
    syntax: 'DENİZ\nBekle!\n\nKEREM ^\nArtık çok geç.',
    note: 'İkinci karakterin sonuna ^ koyarak yan yana diyalog oluşturabilirsiniz.',
  },
  {
    title: 'Geçiş (Sağa Hizalı)',
    syntax: '>KESME:',
    note: 'Büyük harf ve iki nokta veya başına > koyarak sağa yaslayın.',
  },
  {
    title: 'Ortalanmış Metin',
    syntax: '>SON<',
    note: 'Metni > ve < işaretleri arasına alarak ortalayın.',
  },
  {
    title: 'Vurgu (Kalın / İtalik / Altı Çizili)',
    syntax: '**kalın** · *italik* · _altı çizili_',
    note: 'Aksiyon ve diyalog satırlarında satır içi biçimlendirme.',
  },
  {
    title: 'Şarkı Sözü',
    syntax: '~Rüzgâr eser, gece yürür...',
    note: 'Satır başına ~ koyarak italik ve ortalanmış sözler yazın.',
  },
  {
    title: 'Sayfa Sonu',
    syntax: '===',
    note: 'Üç eşittir işareti yeni sayfa başlatır.',
  },
  {
    title: 'Yazar Notu',
    syntax: '[[Kamera yavaşça pencereye yaklaşır.]]',
    note: 'Çift köşeli parantez notları PDF çıktısında gizlenir.',
  },
  {
    title: 'Kapak Sayfası Bilgileri',
    syntax: 'Başlık: Film Adı\nYazar: Adınız Soyadınız\nTarih: Birinci Taslak',
    note: 'Belgenin en üstüne yazıldığında otomatik kapak sayfası oluşur.',
  },
];

export const SyntaxGuideModal: React.FC<SyntaxGuideModalProps> = ({
  open,
  onClose,
  onInsertSnippet,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full sm:max-w-2xl flex-col rounded-t-2xl sm:rounded-xl bg-white dark:bg-[#26292E] border border-[#E4E4DF] dark:border-[#363A42] shadow-xl pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#ECECE6] dark:border-[#363A42] px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#141413] dark:text-[#ECEEF2]">
              Fountain Sözdizimi Rehberi
            </h2>
            <p className="mt-0.5 text-xs text-[#767670] dark:text-[#A2A7B0]">
              Herhangi bir örneği tek dokunuşla senaryonuza ekleyebilirsiniz.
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

        <div className="subtle-scroll flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#ECECE6] dark:divide-[#363A42]">
          {SNIPPETS.map((item) => (
            <div key={item.title} className="flex items-start justify-between gap-4 py-3.5">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[#141413] dark:text-[#ECEEF2]">
                  {item.title}
                </div>
                <pre className="mt-1.5 whitespace-pre-wrap rounded-md bg-[#F7F7F5] dark:bg-[#1E2024] px-3 py-2 font-script text-xs text-[#141413] dark:text-[#ECEEF2]">
                  {item.syntax}
                </pre>
                <p className="mt-1.5 text-xs text-[#6B6B65] dark:text-[#A2A7B0]">
                  {item.note}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onInsertSnippet(item.syntax);
                  onClose();
                }}
                className="mt-0.5 inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-[#E4E4DF] dark:border-[#3E434C] px-2.5 text-xs font-medium text-[#141413] dark:text-[#ECEEF2] hover:bg-[#F2F2EE] dark:hover:bg-[#32363E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Ekle</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
