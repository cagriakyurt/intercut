import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  BookOpen,
  Check,
  Download,
  Eye,
  FolderOpen,
  List,
  Moon,
  PenLine,
  Save,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { ExportModal } from './components/ExportModal';
import { NewScriptModal, ScriptTemplateId } from './components/NewScriptModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ScreenplayPreview } from './components/ScreenplayPreview';
import { ScriptLibraryDrawer } from './components/ScriptLibraryDrawer';
import { SyntaxGuideModal } from './components/SyntaxGuideModal';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { parseFountain } from './lib/fountain';
import {
  createNewScript,
  EditorSettings,
  loadActiveScriptId,
  loadScripts,
  loadSettings,
  saveActiveScriptId,
  saveScripts,
  saveSettings,
  ScriptDocument,
} from './lib/storage';

type DesktopMode = 'edit' | 'split' | 'preview';
type MobileTab = 'edit' | 'preview' | 'outline';

const QUICK_INSERTS: Array<{ label: string; insert: string; selectOffset?: number }> = [
  { label: '.İÇ.', insert: '\n.İÇ. - MEKAN - GÜN\n\n' },
  { label: '.DIŞ.', insert: '\n.DIŞ. - MEKAN - GECE\n\n' },
  { label: 'Karakter', insert: '\nKARAKTER\n', selectOffset: 1 },
  { label: '( )', insert: '(sessizce)\n' },
  { label: '>KESME:', insert: '\n>KESME:\n\n' },
  { label: '>Ortala<', insert: '\n>METİN<\n' },
  { label: 'İkili ^', insert: ' ^\n' },
  { label: 'Sayfa ===', insert: '\n===\n\n' },
  { label: '**Kalın**', insert: '**metin**' },
  { label: '*İtalik*', insert: '*metin*' },
  { label: '[[Not]]', insert: '[[not]]' },
];

export default function App() {
  const isOnline = useOnlineStatus();

  const [scripts, setScripts] = useState<ScriptDocument[]>(() => loadScripts());
  const [activeId, setActiveId] = useState<string>(() => loadActiveScriptId(loadScripts()));
  const [settings, setSettings] = useState<EditorSettings>(() => loadSettings());

  const [desktopMode, setDesktopMode] = useState<DesktopMode>('split');
  const [mobileTab, setMobileTab] = useState<MobileTab>('edit');
  const [showOutlineDesktop, setShowOutlineDesktop] = useState(false);

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [newScriptOpen, setNewScriptOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const [isDirty, setIsDirty] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number>(() => Date.now());
  const savedTimerRef = useRef<number | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);

  const activeScript = useMemo(
    () => scripts.find((s) => s.id === activeId) || scripts[0],
    [scripts, activeId]
  );

  // Sync dark mode class, theme-color meta tag, and @page print size (default A4)
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#1E2024' : '#F7F7F5');
    }

    let pageStyle = document.getElementById('intercut-page-size-style') as HTMLStyleElement | null;
    if (!pageStyle) {
      pageStyle = document.createElement('style');
      pageStyle.id = 'intercut-page-size-style';
      document.head.appendChild(pageStyle);
    }
    const pageDimensions =
      settings.paperSize === 'letter'
        ? 'size: letter portrait; margin: 25.4mm 25.4mm 25.4mm 38.1mm;'
        : 'size: A4 portrait; margin: 25mm 25mm 25mm 35mm;';
    pageStyle.textContent = `@media print { @page { ${pageDimensions} } }`;

    saveSettings(settings);
  }, [settings]);

  // Crash-safe local persistence
  useEffect(() => {
    saveScripts(scripts);
  }, [scripts]);

  useEffect(() => {
    if (activeScript?.id) {
      saveActiveScriptId(activeScript.id);
    }
  }, [activeScript?.id]);

  // Explicit Save action (button & Ctrl/Cmd+S)
  const handleSave = useCallback(() => {
    const now = Date.now();
    setScripts((prev) => {
      const updated = prev.map((s) =>
        s.id === activeId ? { ...s, updatedAt: now } : s
      );
      saveScripts(updated);
      return updated;
    });
    setIsDirty(false);
    setLastSavedAt(now);
    setJustSaved(true);
    if (savedTimerRef.current) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setJustSaved(false);
    }, 2000);
  }, [activeId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (savedTimerRef.current) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, [handleSave]);

  // Live Fountain parsing
  const parsed = useMemo(
    () => parseFountain(activeScript?.content || ''),
    [activeScript?.content]
  );

  // Update document title dynamically when printing
  const handleExportPDF = () => {
    setExportOpen(false);
    const prevTitle = document.title;
    document.title = activeScript?.title || 'intercut-senaryo';
    // Allow modal close before print dialog opens
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.title = prevTitle;
      }, 300);
    }, 120);
  };

  const handleDownloadFountain = () => {
    const filename =
      (activeScript?.title || 'senaryo')
        .toLocaleLowerCase('tr-TR')
        .replace(/[^a-z0-9çğıöşü]+/gi, '-')
        .replace(/^-|-$/g, '') || 'senaryo';
    const blob = new Blob([activeScript?.content || ''], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.fountain`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const updateActiveContent = (content: string) => {
    setScripts((prev) =>
      prev.map((s) =>
        s.id === activeScript.id
          ? {
              ...s,
              content,
              updatedAt: Date.now(),
            }
          : s
      )
    );
    setIsDirty(true);
  };

  const updateActiveTitle = (title: string) => {
    setScripts((prev) =>
      prev.map((s) =>
        s.id === activeScript.id ? { ...s, title, updatedAt: Date.now() } : s
      )
    );
    setIsDirty(true);
  };

  const updateSettings = (patch: Partial<EditorSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleCreateScript = (
    title?: string,
    author = '',
    template: ScriptTemplateId = 'standard'
  ) => {
    const next = createNewScript(
      title || `Yeni Senaryo ${scripts.length + 1}`,
      author,
      template
    );
    setScripts((prev) => [next, ...prev]);
    setActiveId(next.id);
    setIsDirty(false);
    setLastSavedAt(Date.now());
    setMobileTab('edit');
  };

  const handleDuplicateScript = (id: string) => {
    const source = scripts.find((s) => s.id === id);
    if (!source) return;
    const copy: ScriptDocument = {
      id: `script-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${source.title} (Kopya)`,
      content: source.content,
      updatedAt: Date.now(),
    };
    setScripts((prev) => [copy, ...prev]);
    setActiveId(copy.id);
  };

  const handleDeleteScript = (id: string) => {
    setScripts((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((s) => s.id !== id);
      if (id === activeId) {
        setActiveId(filtered[0].id);
      }
      return filtered;
    });
  };

  const handleImportScript = (title: string, content: string) => {
    const imported: ScriptDocument = {
      id: `script-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      content,
      updatedAt: Date.now(),
    };
    setScripts((prev) => [imported, ...prev]);
    setActiveId(imported.id);
  };

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    const current = activeScript?.content || '';

    if (!el) {
      updateActiveContent(current ? `${current}\n\n${snippet}` : snippet);
      return;
    }

    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const next = current.slice(0, start) + snippet + current.slice(end);
    updateActiveContent(next);

    // Ensure editor stays focused after quick insert
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const jumpToLine = (lineNumber: number) => {
    // Scroll preview to matching scene heading
    const previewNode = document.getElementById(`preview-line-${lineNumber}`);
    if (previewNode) {
      previewNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Move textarea caret to matching line
    const el = textareaRef.current;
    if (el) {
      const lines = (activeScript?.content || '').split('\n');
      let charOffset = 0;
      for (let i = 0; i < Math.min(lineNumber - 1, lines.length); i++) {
        charOffset += lines[i].length + 1;
      }
      el.focus();
      el.setSelectionRange(charOffset, charOffset);
    }

    if (window.innerWidth < 1024) {
      setMobileTab('preview');
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Tab inserts 4 spaces for title page / indentation rather than leaving textarea
    if (e.key === 'Tab') {
      e.preventDefault();
      insertAtCursor('  ');
    }
  };

  const outlineContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#ECECE6] dark:border-[#363A42] px-4 py-3">
        <span className="text-xs font-semibold tracking-wide text-[#575752] dark:text-[#A2A7B0]">
          Sahne Akışı
        </span>
        <button
          type="button"
          onClick={() => setShowOutlineDesktop(false)}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded text-[#767670] dark:text-[#A2A7B0] hover:bg-[#EFEFEA] dark:hover:bg-[#30343B] cursor-pointer"
          aria-label="Sahne panelini kapat"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="subtle-scroll flex-1 overflow-y-auto px-2 py-2">
        {parsed.outline.length === 0 ? (
          <p className="px-2 py-6 text-xs leading-relaxed text-[#767670] dark:text-[#A2A7B0]">
            Sahne eklemek için satır başına <span className="font-script">.İÇ.</span> veya{' '}
            <span className="font-script">.DIŞ.</span> yazın.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {parsed.outline.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => jumpToLine(item.line)}
                  className={`flex w-full items-baseline gap-2 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-[#EFEFEA] dark:hover:bg-[#30343B] cursor-pointer ${
                    item.type === 'section'
                      ? 'mt-2 text-xs font-semibold text-[#C83E2B]'
                      : 'text-xs text-[#141413] dark:text-[#ECEEF2]'
                  }`}
                >
                  {item.type === 'scene' && item.sceneNumber && (
                    <span className="w-5 shrink-0 font-script text-[11px] text-[#767670] dark:text-[#8E94A0] tabular-nums">
                      {item.sceneNumber}
                    </span>
                  )}
                  <span className="truncate font-script">{item.text}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {parsed.characters.length > 0 && (
          <div className="mt-6 border-t border-[#ECECE6] dark:border-[#363A42] pt-3 px-2.5">
            <div className="mb-2 text-[11px] font-semibold text-[#767670] dark:text-[#A2A7B0]">
              Karakterler ({parsed.characters.length})
            </div>
            <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs font-script text-[#575752] dark:text-[#B4B9C2]">
              {parsed.characters.map((name, idx) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => insertAtCursor(`\n${name}\n`)}
                  className="hover:text-[#C83E2B] transition-colors cursor-pointer"
                  title={`${name} ekle`}
                >
                  {name}
                  {idx < parsed.characters.length - 1 ? ' ·' : ''}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#F7F7F5] text-[#141413] dark:bg-[#1E2024] dark:text-[#ECEEF2] print:hidden">
      {/* Top Bar Contract: Brand — Nav Links — Primary CTA */}
      <header className="z-30 flex h-[52px] shrink-0 items-center justify-between gap-4 sm:gap-8 border-b border-[#E4E4DF] dark:border-[#363A42] bg-[#F7F7F5]/95 dark:bg-[#24272C]/95 backdrop-blur-md px-4 sm:px-6">
        {/* Zone 1: Brand wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-[19px] font-bold tracking-[-0.04em] text-[#141413] dark:text-[#ECEEF2] whitespace-nowrap shrink-0">
            inter<span className="text-[#C83E2B]">cut</span>
          </span>
        </div>

        {/* Zone 2: Concise text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5F5F59] dark:text-[#A2A7B0]">
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="hover:text-[#141413] dark:hover:text-[#ECEEF2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Senaryolar
          </button>
          <button
            type="button"
            onClick={() => setNewScriptOpen(true)}
            className="hover:text-[#141413] dark:hover:text-[#ECEEF2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Yeni Senaryo
          </button>
          <button
            type="button"
            onClick={() => setShowOutlineDesktop((v) => !v)}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showOutlineDesktop
                ? 'text-[#141413] dark:text-[#ECEEF2]'
                : 'hover:text-[#141413] dark:hover:text-[#ECEEF2]'
            }`}
          >
            Sahneler
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="hover:text-[#141413] dark:hover:text-[#ECEEF2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Rehber
          </button>
        </nav>

        {/* Zone 3: Primary action (+ compact mobile library/guide triggers) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-md text-[#5F5F59] dark:text-[#A2A7B0] hover:bg-[#EFEFEA] dark:hover:bg-[#30343B] cursor-pointer"
            aria-label="Senaryolarım"
          >
            <FolderOpen className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-md text-[#5F5F59] dark:text-[#A2A7B0] hover:bg-[#EFEFEA] dark:hover:bg-[#30343B] cursor-pointer"
            aria-label="Sözdizimi Rehberi"
          >
            <BookOpen className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#C83E2B] px-3.5 text-xs font-semibold text-white hover:bg-[#B03524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>PDF</span>
            <span className="hidden sm:inline">Dışa Aktar</span>
          </button>
        </div>
      </header>

      {/* Secondary Workspace Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#E4E4DF] dark:border-[#363A42] bg-[#F7F7F5] dark:bg-[#24272C] px-4 sm:px-6 py-2">
        {/* Editable Title + quiet metadata */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <input
            type="text"
            value={activeScript?.title || ''}
            onChange={(e) => updateActiveTitle(e.target.value)}
            placeholder="Senaryo Başlığı"
            className="min-w-0 max-w-[160px] sm:max-w-[260px] truncate bg-transparent text-sm font-semibold text-[#141413] dark:text-[#ECEEF2] placeholder:text-[#8E8E86] dark:placeholder:text-[#858B96] focus:outline-none"
          />
          <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-[#767670] dark:text-[#989EA8] tabular-nums whitespace-nowrap shrink-0">
            <span>{settings.paperSize === 'a4' ? 'A4' : 'Letter'}</span>
            <span aria-hidden="true">·</span>
            <span>{parsed.stats.estimatedPages} sayfa</span>
            <span aria-hidden="true">·</span>
            <span>{parsed.stats.scenes} sahne</span>
            <span aria-hidden="true">·</span>
            <span>
              {isDirty
                ? 'Kaydedilmemiş değişiklik'
                : `Kaydedildi ${new Date(lastSavedAt).toLocaleTimeString('tr-TR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`}
            </span>
          </span>
        </div>

        {/* Workspace controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Explicit Save Button */}
          <button
            type="button"
            onClick={handleSave}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              justSaved
                ? 'border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300'
                : isDirty
                  ? 'border-[#141413] dark:border-[#ECEEF2] bg-[#141413] dark:bg-[#ECEEF2] text-white dark:text-[#1E2024] hover:opacity-90'
                  : 'border-[#DFDFD9] dark:border-[#3E434C] text-[#575752] dark:text-[#C0C5CE] hover:bg-[#EFEFEA] dark:hover:bg-[#30343B]'
            }`}
            title="Senaryoyu kaydet (Ctrl+S)"
          >
            {justSaved ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Kaydedildi</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>Kaydet</span>
              </>
            )}
          </button>

          {/* Desktop view mode toggle */}
          <div className="hidden lg:flex items-center gap-0.5 rounded-lg bg-[#ECECE6] dark:bg-[#1E2024] p-0.5">
            {([
              { id: 'edit', label: 'Yaz' },
              { id: 'split', label: 'Bölünmüş' },
              { id: 'preview', label: 'Önizleme' },
            ] as const).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setDesktopMode(mode.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  desktopMode === mode.id
                    ? 'bg-white dark:bg-[#32363E] text-[#141413] dark:text-[#ECEEF2] shadow-xs'
                    : 'text-[#6B6B65] dark:text-[#A2A7B0] hover:text-[#141413] dark:hover:text-[#ECEEF2]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* Dialogue Alignment Toggle */}
          <button
            type="button"
            onClick={() =>
              updateSettings({
                alignment: settings.alignment === 'centered' ? 'classic' : 'centered',
              })
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#DFDFD9] dark:border-[#3E434C] px-2.5 text-xs font-medium text-[#575752] dark:text-[#C0C5CE] hover:bg-[#EFEFEA] dark:hover:bg-[#30343B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={
              settings.alignment === 'centered'
                ? 'Diyaloglar ortalanmış (Klasik görünüme geç)'
                : 'Klasik düzen (Ortalanmış görünüme geç)'
            }
          >
            {settings.alignment === 'centered' ? (
              <>
                <AlignCenter className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Ortalanmış</span>
              </>
            ) : (
              <>
                <AlignLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Klasik</span>
              </>
            )}
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={() =>
              updateSettings({
                theme: settings.theme === 'light' ? 'dark' : 'light',
              })
            }
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#DFDFD9] dark:border-[#3E434C] text-[#575752] dark:text-[#C0C5CE] hover:bg-[#EFEFEA] dark:hover:bg-[#30343B] transition-colors cursor-pointer"
            aria-label={settings.theme === 'light' ? 'Koyu moda geç' : 'Açık moda geç'}
            title={settings.theme === 'light' ? 'Koyu mod' : 'Açık mod'}
          >
            {settings.theme === 'light' ? (
              <Moon className="h-3.5 w-3.5" />
            ) : (
              <Sun className="h-3.5 w-3.5" />
            )}
          </button>

          {/* PWA Install Button */}
          <PWAInstallButton compact />
        </div>
      </div>

      {/* Main Studio Area */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Scene Outline Sidebar */}
        {showOutlineDesktop && (
          <aside className="hidden lg:block w-60 shrink-0 border-r border-[#E4E4DF] dark:border-[#363A42] bg-[#F3F3F0] dark:bg-[#23262B]">
            {outlineContent}
          </aside>
        )}

        {/* Editor Pane */}
        <section
          className={`flex min-h-0 min-w-0 flex-col border-[#E4E4DF] dark:border-[#363A42] bg-white dark:bg-[#26292E] ${
            mobileTab === 'edit' ? 'flex flex-1' : 'hidden'
          } ${
            desktopMode === 'edit'
              ? 'lg:flex lg:flex-1'
              : desktopMode === 'split'
                ? 'lg:flex lg:w-[46%] lg:flex-none lg:border-r'
                : 'lg:hidden'
          }`}
        >
          {/* Fountain Quick-Insert Toolbar */}
          <div className="subtle-scroll flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[#ECECE6] dark:border-[#343840] px-3 py-1.5">
            {QUICK_INSERTS.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => insertAtCursor(btn.insert)}
                className="shrink-0 whitespace-nowrap rounded px-2 py-1 font-script text-[11px] font-medium text-[#575752] dark:text-[#B4B9C2] hover:bg-[#F2F2EE] dark:hover:bg-[#32363E] hover:text-[#141413] dark:hover:text-[#ECEEF2] active:scale-[0.98] transition-colors cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
          </div>

          <textarea
            ref={textareaRef}
            value={activeScript?.content || ''}
            onChange={(e) => updateActiveContent(e.target.value)}
            onKeyDown={handleEditorKeyDown}
            spellCheck={false}
            placeholder={`.İÇ. - EV - SALON - GECE\n\nYağmur cama vuruyor.\n\nDENİZ\n(sessizce)\nBuraya gelmemeliydin.`}
            className="subtle-scroll min-h-0 w-full flex-1 resize-none bg-transparent px-5 py-6 sm:px-8 sm:py-8 font-script text-[14px] sm:text-[15px] leading-[1.65] text-[#141413] dark:text-[#ECEEF2] placeholder:text-[#A4A49C] dark:placeholder:text-[#787E89] focus:outline-none"
          />
        </section>

        {/* Live Preview Pane */}
        <section
          ref={previewScrollRef}
          className={`subtle-scroll min-h-0 min-w-0 overflow-y-auto bg-[#EFEFEA] dark:bg-[#1E2024] px-3 py-5 sm:px-8 sm:py-8 ${
            mobileTab === 'preview' ? 'block flex-1' : 'hidden'
          } ${
            desktopMode === 'preview'
              ? 'lg:block lg:flex-1'
              : desktopMode === 'split'
                ? 'lg:block lg:flex-1'
                : 'lg:hidden'
          }`}
        >
          <ScreenplayPreview
            parsed={parsed}
            alignment={settings.alignment}
            showSceneNumbers={settings.showSceneNumbers}
            showNotes={settings.showNotes}
            showTitlePage={settings.showTitlePage}
            paperSize={settings.paperSize}
            onSceneClick={jumpToLine}
          />
        </section>

        {/* Mobile Outline Tab */}
        <section
          className={`min-h-0 flex-1 bg-[#F7F7F5] dark:bg-[#23262B] lg:hidden ${
            mobileTab === 'outline' ? 'flex flex-col' : 'hidden'
          }`}
        >
          {outlineContent}
        </section>
      </main>

      {/* Mobile Bottom Tab Bar (respects 15% sticky height cap) */}
      <nav className="grid shrink-0 grid-cols-3 border-t border-[#E4E4DF] dark:border-[#363A42] bg-[#F7F7F5]/95 dark:bg-[#24272C]/95 backdrop-blur-md pb-safe lg:hidden">
        {([
          { id: 'edit', label: 'Yaz', icon: PenLine },
          { id: 'preview', label: 'Önizleme', icon: Eye },
          { id: 'outline', label: 'Sahneler', icon: List },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileTab(tab.id)}
              className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-[#C83E2B]'
                  : 'text-[#6B6B65] dark:text-[#A2A7B0]'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.2 : 1.75} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Offline Connectivity Notice */}
      {!isOnline && (
        <div className="fixed bottom-16 left-4 lg:bottom-4 z-40 inline-flex items-center gap-2 rounded-lg bg-[#141413] dark:bg-[#32363E] px-3 py-2 text-xs font-medium text-white shadow-lg">
          <WifiOff className="h-3.5 w-3.5 text-amber-400" />
          <span>Çevrimdışı mod — değişiklikler cihazınızda saklanıyor.</span>
        </div>
      )}

      {/* Drawers & Modals */}
      <ScriptLibraryDrawer
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        scripts={scripts}
        activeId={activeScript.id}
        onSelect={(id) => {
          setActiveId(id);
          setIsDirty(false);
          setMobileTab('edit');
        }}
        onCreate={() => setNewScriptOpen(true)}
        onDuplicate={handleDuplicateScript}
        onDelete={handleDeleteScript}
        onImport={handleImportScript}
      />

      <NewScriptModal
        open={newScriptOpen}
        onClose={() => setNewScriptOpen(false)}
        defaultTitle={`Yeni Senaryo ${scripts.length + 1}`}
        onCreate={(title, author, template) => handleCreateScript(title, author, template)}
      />

      <SyntaxGuideModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onInsertSnippet={(snippet) => {
          insertAtCursor(`\n${snippet}\n`);
          setMobileTab('edit');
        }}
      />

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        scriptTitle={activeScript?.title || 'Senaryo'}
        parsed={parsed}
        settings={settings}
        onUpdateSettings={updateSettings}
        onExportPDF={handleExportPDF}
        onDownloadFountain={handleDownloadFountain}
      />

      {/* Hidden Print-Only Vector PDF Root */}
      <div className="hidden print:block">
        <ScreenplayPreview
          parsed={parsed}
          alignment={settings.alignment}
          showSceneNumbers={settings.showSceneNumbers}
          showNotes={false}
          showTitlePage={settings.showTitlePage}
          paperSize={settings.paperSize}
          isPrintOnly
          printRootId="intercut-print-root"
        />
      </div>
    </div>
  );
}
