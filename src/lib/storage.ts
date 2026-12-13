export interface ScriptDocument {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface EditorSettings {
  theme: 'light' | 'dark';
  alignment: 'centered' | 'classic';
  showSceneNumbers: boolean;
  showNotes: boolean;
  showTitlePage: boolean;
  paperSize: 'a4' | 'letter';
}

const SCRIPTS_KEY = 'intercut_scripts_v1';
const ACTIVE_SCRIPT_KEY = 'intercut_active_script_v1';
const SETTINGS_KEY = 'intercut_settings_v1';

export const DEFAULT_SAMPLE_SCRIPT = `Başlık: Gece Yarısı Kesmesi
Yazar: intercut
Tarih: Birinci Taslak
İletişim: senaryo@intercut.app

# Birinci Perde

= Kısa bir karşılaşmanın ardından eski iki arkadaşın yüzleşmesi.

.İÇ. - EV - SALON - GECE

Yağmur pencere camına ince, düzenli çizgiler çiziyor. Loş bir **masa lambası** odanın sadece bir köşesini aydınlatıyor.

Sehpanın üzerinde yarısı içilmiş iki çay bardağı ve katlanmış eski bir mektup duruyor.

DENİZ (30'larında), pencereden dışarı bakıyor. Sırtı odaya dönük.

DENİZ
(sessizce)
Geleceğini düşünmemiştim.

Arkadaki kapı usulca aralanır. KEREM (30'larında), ıslak paltosunu çıkarıp askıya asar.

KEREM
Yağmur bastırınca dönmek istemedim. Hem mektubu açmadın mı?

DENİZ
(masaya bakarak)
Açtım. *Üç yıl sonra* göndermek için ilginç bir zaman seçmişsin.

[[Not: Burada kamera çay bardaklarına yavaşça yaklaşabilir.]]

KEREM
Çay hâlâ sıcak mı?

DENİZ ^
Buz gibi.

KEREM ^
Her zamanki gibi.

İkisi de kısa bir an göz göze gelir. Sessizlik uzar.

>KESME:

.DIŞ. - SOKAK - GECE

Islak asfalt sokak lambasının sarı ışığını yansıtıyor. Uzaktan bir tramvay zili duyulur.

~Rüzgâr eser, gece yürür, şehir hiç uyumaz...

>KARARIR.<
`;

export const DEFAULT_SETTINGS: EditorSettings = {
  theme: 'light',
  alignment: 'centered',
  showSceneNumbers: true,
  showNotes: false,
  showTitlePage: true,
  paperSize: 'a4',
};

export function loadScripts(): ScriptDocument[] {
  try {
    const raw = localStorage.getItem(SCRIPTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ScriptDocument[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  const initial: ScriptDocument[] = [
    {
      id: 'sample-gece-yarisi',
      title: 'Gece Yarısı Kesmesi',
      content: DEFAULT_SAMPLE_SCRIPT,
      updatedAt: Date.now(),
    },
  ];
  saveScripts(initial);
  return initial;
}

export function saveScripts(scripts: ScriptDocument[]): void {
  try {
    localStorage.setItem(SCRIPTS_KEY, JSON.stringify(scripts));
  } catch {
    // ignore quota errors
  }
}

export function loadActiveScriptId(scripts: ScriptDocument[]): string {
  try {
    const id = localStorage.getItem(ACTIVE_SCRIPT_KEY);
    if (id && scripts.some((s) => s.id === id)) {
      return id;
    }
  } catch {
    // ignore
  }
  return scripts[0].id;
}

export function saveActiveScriptId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_SCRIPT_KEY, id);
  } catch {
    // ignore
  }
}

export function loadSettings(): EditorSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<EditorSettings>) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: EditorSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function createNewScript(
  title = 'Yeni Senaryo',
  author = '',
  template: 'standard' | 'blank' | 'short_film' = 'standard'
): ScriptDocument {
  const dateStr = new Date().toLocaleDateString('tr-TR');
  const authorLine = author ? `Yazar: ${author}\n` : 'Yazar: \n';

  let content = '';
  if (template === 'blank') {
    content = `Başlık: ${title}\n${authorLine}Tarih: ${dateStr}\n\n`;
  } else if (template === 'short_film') {
    content = `Başlık: ${title}\n${authorLine}Tarih: ${dateStr}\n\n# Birinci Perde\n\n= Açılış sahnesi ve ana karakterin dünyası.\n\n.İÇ. - EV - SALON - GÜN\n\nOda sessiz. Pencereden sızan sabah ışığı masanın üzerine düşüyor.\n\nKARAKTER\n(kendi kendine)\nBugün her şey değişecek.\n\n>KESME:\n\n# İkinci Perde\n\n.DIŞ. - SOKAK - GÜN\n\nKalabalık caddede adımlar hızlanır.\n\n# Üçüncü Perde\n\n.İÇ. - EV - SALON - GECE\n\nHer şey yerli yerine oturmuştur.\n\n>KARARIR.<\n`;
  } else {
    content = `Başlık: ${title}\n${authorLine}Tarih: ${dateStr}\n\n.İÇ. - EV - SALON - GECE\n\nSahne aksiyonu buraya yazılır.\n\nKARAKTER\n(sessizce)\nDiyalog metni otomatik olarak ortalanır.\n`;
  }

  return {
    id: `script-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    content,
    updatedAt: Date.now(),
  };
}
