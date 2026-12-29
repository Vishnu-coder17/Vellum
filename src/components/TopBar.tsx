import { memo, useEffect, useRef, useState, type RefObject } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  Home,
  Maximize2,
  Mic,
  Moon,
  MoreHorizontal,
  Palette,
  PanelLeft,
  Printer,
  Search,
  Sun,
  Type,
  X,
} from 'lucide-react';
import { VIBE_DEFINITIONS } from '../data/starterTemplates';
import type { DocumentVibe, TypographyTheme, ViewMode } from '../types/editor';

interface TopBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onGoHome: () => void;
  onOpenCommandPalette: () => void;
  zenMode: boolean;
  onToggleZenMode: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  typography: TypographyTheme;
  onTypographyChange: (theme: TypographyTheme) => void;
  vibe: DocumentVibe;
  onVibeChange: (vibe: DocumentVibe) => void;
  onOpenVoice: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onExportPdf: () => void;
  onExportMarkdown: () => void;
  onExportHtml: () => void;
  onCopyMarkdown: () => void;
  progressBarRef?: RefObject<HTMLDivElement | null>;
}

const TYPOGRAPHY_OPTIONS: {
  id: TypographyTheme;
  label: string;
  sample: string;
  detail: string;
  fontClass: string;
}[] = [
  {
    id: 'sans',
    label: 'Modern Sans',
    sample: 'Aa',
    detail: 'Plus Jakarta Sans · Crisp & geometric',
    fontClass: 'font-sans',
  },
  {
    id: 'serif',
    label: 'Editorial Serif',
    sample: 'Aa',
    detail: 'Source Serif 4 · Essays & long-form',
    fontClass: 'font-serif',
  },
  {
    id: 'mono',
    label: 'Technical Mono',
    sample: 'Aa',
    detail: 'JetBrains Mono · Specs & code notes',
    fontClass: 'font-mono',
  },
];

export const TopBar = memo(function TopBar({
  title,
  onTitleChange,
  sidebarOpen,
  onToggleSidebar,
  onGoHome,
  onOpenCommandPalette,
  zenMode,
  onToggleZenMode,
  viewMode,
  onViewModeChange,
  typography,
  onTypographyChange,
  vibe,
  onVibeChange,
  onOpenVoice,
  darkMode,
  onToggleDarkMode,
  onExportPdf,
  onExportMarkdown,
  onExportHtml,
  onCopyMarkdown,
  progressBarRef,
}: TopBarProps) {
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [vibeMenuOpen, setVibeMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const typeRef = useRef<HTMLDivElement>(null);
  const vibeRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (typeRef.current && !typeRef.current.contains(event.target as Node)) {
        setTypeMenuOpen(false);
      }
      if (vibeRef.current && !vibeRef.current.contains(event.target as Node)) {
        setVibeMenuOpen(false);
      }
      if (exportRef.current && !exportRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setTypeMenuOpen(false);
        setVibeMenuOpen(false);
        setExportMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const currentTypeLabel =
    TYPOGRAPHY_OPTIONS.find((opt) => opt.id === typography)?.label ?? 'Modern Sans';

  return (
    <>
      <header
        className={`no-print sticky top-0 z-30 flex h-14 w-full shrink-0 items-center justify-between gap-2 border-b border-black/5 bg-white/85 px-2.5 backdrop-blur-xl transition-opacity sm:gap-3 sm:px-4 dark:border-white/10 dark:bg-[#0A0A0B]/85 ${
          zenMode ? 'opacity-65 hover:opacity-100 focus-within:opacity-100' : 'opacity-100'
        }`}
      >
        {/* Subtle reading progress hairline along header bottom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden"
        >
          <div
            ref={progressBarRef}
            style={{
              transform: 'scaleX(0)',
              opacity: 0,
            }}
            className="h-full w-full origin-left bg-blue-600/80 will-change-[transform,opacity] transition-opacity duration-200 dark:bg-blue-400/85"
          />
        </div>
        {/* Left zone: Sidebar toggle + (Desktop Home) + Editable Title */}
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
          {!zenMode && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={sidebarOpen ? 'Collapse documents sidebar' : 'Expand documents sidebar'}
              aria-expanded={sidebarOpen}
              title={sidebarOpen ? 'Hide sidebar (⌘\\)' : 'Show sidebar (⌘\\)'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-700 transition-colors hover:bg-black/[0.04] hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 sm:h-8 sm:w-8 dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-zinc-100"
            >
              <PanelLeft className="h-[18px] w-[18px] sm:h-[17px] sm:w-[17px]" strokeWidth={1.75} />
            </button>
          )}

          {/* Desktop Home button (on mobile, Home lives cleanly inside the More sheet) */}
          <button
            type="button"
            onClick={onGoHome}
            aria-label="Back to Home"
            title="Back to Home"
            className="hidden h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-black/[0.04] hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 sm:flex dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-zinc-100"
          >
            <Home className="h-[15px] w-[15px]" strokeWidth={1.8} />
            <span className="hidden md:inline">Home</span>
          </button>

          <div className="hidden h-4 w-px shrink-0 bg-black/8 sm:block dark:bg-white/10" aria-hidden="true" />

          <div className="flex min-w-0 flex-1 items-center gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              aria-label="Document title"
              placeholder="Untitled Document"
              className="w-full min-w-0 max-w-[260px] truncate rounded-md bg-transparent px-1.5 py-1.5 text-[15px] font-semibold tracking-[-0.005em] text-zinc-900 placeholder:text-zinc-400 transition-colors hover:bg-black/[0.03] focus:bg-black/[0.04] focus:outline-none focus:ring-2 focus:ring-blue-500/25 sm:py-1 sm:text-sm dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:hover:bg-white/[0.05] dark:focus:bg-white/[0.07]"
            />

            {/* Desktop Command Palette trigger */}
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Open Command Palette"
              title="Command Palette (⌘K)"
              className="hidden h-7 shrink-0 items-center gap-2 rounded-lg border border-black/8 bg-zinc-900/[0.03] px-2.5 text-[11.5px] font-medium text-zinc-500 whitespace-nowrap transition-colors hover:border-black/15 hover:bg-zinc-900/[0.055] hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 md:inline-flex dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:border-white/15 dark:hover:bg-white/[0.08] dark:hover:text-zinc-200"
            >
              <Search className="h-3 w-3 shrink-0" strokeWidth={2} />
              <span className="hidden xl:inline">Search…</span>
              <kbd className="rounded border border-black/8 bg-white/80 px-1 py-[1px] font-mono text-[10px] font-medium text-zinc-500 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-400">
                ⌘K
              </kbd>
            </button>
          </div>
        </div>

        {/* Mobile Right Zone: Spacious 3-button strip (Voice, Search, More sheet) */}
        <div className="flex shrink-0 items-center gap-0.5 md:hidden">
          <button
            type="button"
            onClick={onOpenVoice}
            aria-label="Voice to Formatted Doc"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-700 transition-colors hover:bg-blue-50 hover:text-blue-700 dark:text-zinc-300 dark:hover:bg-blue-500/15 dark:hover:text-blue-300"
          >
            <Mic className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Search commands"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-700 transition-colors hover:bg-black/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.07]"
          >
            <Search className="h-[17px] w-[17px]" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="More document options"
            aria-expanded={mobileMenuOpen}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-700 transition-colors hover:bg-black/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.07]"
          >
            <MoreHorizontal className="h-[19px] w-[19px]" strokeWidth={1.9} />
          </button>
        </div>

        {/* Desktop Right Zone: Full toolbar */}
        <div className="hidden shrink-0 items-center gap-1.5 md:flex">
          {/* Zen Focus Mode toggle */}
          <button
            type="button"
            onClick={onToggleZenMode}
            aria-pressed={zenMode}
            aria-label={zenMode ? 'Exit Zen Focus Mode' : 'Enter Zen Focus Mode'}
            title="Zen Focus Mode (⌘⇧F)"
            className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
              zenMode
                ? 'border border-blue-500/25 bg-blue-500/10 text-blue-700 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-300'
                : 'text-zinc-600 hover:bg-black/[0.04] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-zinc-100'
            }`}
          >
            {zenMode ? (
              <EyeOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
            ) : (
              <Eye className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
            )}
            <span className="hidden lg:inline">{zenMode ? 'Exit Zen' : 'Zen'}</span>
          </button>

          {/* Clean Page View / Focus Canvas segmented toggle */}
          <div
            className="flex items-center gap-0.5 rounded-lg border border-black/5 bg-zinc-900/[0.04] p-0.5 dark:border-white/10 dark:bg-white/[0.05]"
            role="group"
            aria-label="Editor layout mode"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('page')}
              aria-pressed={viewMode === 'page'}
              className={`flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                viewMode === 'page'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-[#1C1C21] dark:text-zinc-100 dark:ring-1 dark:ring-white/10'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden xl:inline">Clean Page</span>
              <span className="xl:hidden">Page</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('focus')}
              aria-pressed={viewMode === 'focus'}
              className={`flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                viewMode === 'focus'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-[#1C1C21] dark:text-zinc-100 dark:ring-1 dark:ring-white/10'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden xl:inline">Focus Canvas</span>
              <span className="xl:hidden">Focus</span>
            </button>
          </div>

          {/* 1-Click Vibe Switcher */}
          <div className="relative" ref={vibeRef}>
            <button
              type="button"
              onClick={() => {
                setVibeMenuOpen((prev) => !prev);
                setTypeMenuOpen(false);
                setExportMenuOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={vibeMenuOpen}
              aria-label="Vibe Switcher"
              title="1-Click Document Vibe"
              className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-700 whitespace-nowrap transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
            >
              <Palette className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" strokeWidth={1.85} />
              <span>Vibe</span>
              <ChevronDown className="h-3 w-3 shrink-0 opacity-60" strokeWidth={2} />
            </button>

            {vibeMenuOpen && (
              <div
                role="menu"
                aria-label="Document vibes"
                className="animate-vellum-pop absolute right-0 top-10 z-50 w-72 rounded-xl border border-black/8 bg-white/95 p-1.5 shadow-xl shadow-zinc-950/10 backdrop-blur-xl dark:border-white/10 dark:bg-[#121215]/95 dark:shadow-black/70"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  1-Click Vibe Switcher
                </div>
                {VIBE_DEFINITIONS.map((option) => {
                  const active = vibe === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        onVibeChange(option.id);
                        setVibeMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                          : 'text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/80'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold leading-tight">{option.label}</div>
                        <div className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {option.tagline}
                        </div>
                      </div>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Voice-to-Formatted-Doc Microphone button */}
          <button
            type="button"
            onClick={onOpenVoice}
            aria-label="Voice to Formatted Doc"
            title="Voice or Messy Notes to Doc"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:text-zinc-400 dark:hover:bg-blue-500/15 dark:hover:text-blue-300"
          >
            <Mic className="h-[16px] w-[16px]" strokeWidth={1.8} />
          </button>

          {/* Theme & Typography switcher */}
          <div className="relative" ref={typeRef}>
            <button
              type="button"
              onClick={() => {
                setTypeMenuOpen((prev) => !prev);
                setVibeMenuOpen(false);
                setExportMenuOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={typeMenuOpen}
              aria-label="Theme and Typography"
              className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-700 whitespace-nowrap transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:text-zinc-300 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
            >
              <Type className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
              <span className="hidden lg:inline">{currentTypeLabel}</span>
              <ChevronDown className="h-3 w-3 shrink-0 opacity-60" strokeWidth={2} />
            </button>

            {typeMenuOpen && (
              <div
                role="menu"
                aria-label="Typography themes"
                className="animate-vellum-pop absolute right-0 top-10 z-50 w-64 rounded-xl border border-black/8 bg-white/95 p-1.5 shadow-xl shadow-zinc-950/10 backdrop-blur-xl dark:border-white/10 dark:bg-[#121215]/95 dark:shadow-black/70"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Theme & Typography
                </div>
                {TYPOGRAPHY_OPTIONS.map((option) => {
                  const active = typography === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        onTypographyChange(option.id);
                        setTypeMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                          : 'text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/80'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border text-sm font-semibold ${option.fontClass} ${
                          active
                            ? 'border-blue-200 bg-white text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300'
                            : 'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700/80 dark:bg-zinc-800/80 dark:text-zinc-300'
                        }`}
                      >
                        {option.sample}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold leading-tight">{option.label}</div>
                        <div className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {option.detail}
                        </div>
                      </div>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dark / Light Mode toggle */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
          >
            {darkMode ? (
              <Sun className="h-[16px] w-[16px]" strokeWidth={1.75} />
            ) : (
              <Moon className="h-[16px] w-[16px]" strokeWidth={1.75} />
            )}
          </button>

          {/* Export menu */}
          <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => {
                setExportMenuOpen((prev) => !prev);
                setTypeMenuOpen(false);
                setVibeMenuOpen(false);
              }}
              aria-haspopup="menu"
              aria-expanded={exportMenuOpen}
              className="flex h-8 items-center gap-1.5 rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
              <span>Export</span>
            </button>

            {exportMenuOpen && (
              <div
                role="menu"
                aria-label="Export options"
                className="animate-vellum-pop absolute right-0 top-10 z-50 w-56 rounded-xl border border-black/8 bg-white p-1.5 shadow-xl shadow-zinc-950/12 dark:border-white/10 dark:bg-[#121215] dark:shadow-black/70"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportMenuOpen(false);
                    onCopyMarkdown();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/80"
                >
                  <Copy className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
                  <div>
                    <div className="font-semibold">Copy Markdown</div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Instant clipboard copy</div>
                  </div>
                </button>
                <div className="my-1 h-px bg-black/5 dark:bg-white/10" aria-hidden="true" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportMenuOpen(false);
                    onExportPdf();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/80"
                >
                  <Printer className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" strokeWidth={1.75} />
                  <div>
                    <div className="font-semibold">Export PDF</div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Clean A4 print layout</div>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportMenuOpen(false);
                    onExportMarkdown();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/80"
                >
                  <FileText className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" strokeWidth={1.75} />
                  <div>
                    <div className="font-semibold">Export Markdown</div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Download as .md file</div>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setExportMenuOpen(false);
                    onExportHtml();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/80"
                >
                  <FileCode2 className="h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" strokeWidth={1.75} />
                  <div>
                    <div className="font-semibold">Download .html</div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Standalone styled page</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile native-style bottom sheet for document options */}
      {mobileMenuOpen && (
        <div
          className="no-print animate-vellum-backdrop fixed inset-0 z-50 flex items-end bg-black/45 md:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Document options"
            data-testid="mobile-options-sheet"
            className="animate-vellum-modal max-h-[82dvh] w-full overflow-y-auto rounded-t-2xl border-t border-black/10 bg-white px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-white/10 dark:bg-[#121215]"
          >
            <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-zinc-300 dark:bg-zinc-700" aria-hidden="true" />
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Document Options</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close options"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Quick toggles */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onToggleDarkMode();
                  setMobileMenuOpen(false);
                }}
                className="flex h-11 items-center justify-center gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 text-xs font-semibold text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleZenMode();
                  setMobileMenuOpen(false);
                }}
                className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-xs font-semibold ${
                  zenMode
                    ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300'
                    : 'border-zinc-200/80 bg-zinc-50 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200'
                }`}
              >
                {zenMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                <span>{zenMode ? 'Exit Zen' : 'Zen Focus'}</span>
              </button>
            </div>

            {/* Vibe Switcher */}
            <div className="mt-4">
              <div className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                Vibe Theme
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {VIBE_DEFINITIONS.map((option) => {
                  const active = vibe === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        onVibeChange(option.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                        active
                          ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300'
                          : 'border-zinc-200/80 bg-white text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-200'
                      }`}
                    >
                      <span className="truncate">{option.label}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Typography */}
            <div className="mt-4">
              <div className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                Typography
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {TYPOGRAPHY_OPTIONS.map((option) => {
                  const active = typography === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        onTypographyChange(option.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex flex-col items-center justify-center rounded-xl border py-2.5 text-xs transition-colors ${
                        active
                          ? 'border-blue-300 bg-blue-50 font-semibold text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300'
                          : 'border-zinc-200/80 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300'
                      }`}
                    >
                      <span className={`text-base font-bold leading-none ${option.fontClass}`}>
                        {option.sample}
                      </span>
                      <span className="mt-1 text-[10.5px]">{option.label.split(' ')[1]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Export */}
            <div className="mt-4">
              <div className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                Export
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onCopyMarkdown();
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <Copy className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span>Copy Markdown</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExportPdf();
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <Printer className="h-4 w-4 text-zinc-500" />
                  <span>Export PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExportMarkdown();
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <FileText className="h-4 w-4 text-zinc-500" />
                  <span>Export Markdown (.md)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onExportHtml();
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <FileCode2 className="h-4 w-4 text-zinc-500" />
                  <span>Download HTML (.html)</span>
                </button>
              </div>
            </div>

            {/* Home button */}
            <div className="mt-3 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGoHome();
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                <Home className="h-3.5 w-3.5" />
                <span>Back to Home</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
