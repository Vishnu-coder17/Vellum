import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  CornerDownLeft,
  Download,
  Eye,
  FileCode2,
  FilePlus2,
  FileText,
  Hash,
  Home,
  Keyboard,
  LayoutTemplate,
  Maximize2,
  Mic,
  Moon,
  Network,
  Palette,
  PanelLeft,
  Printer,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { createStarterTemplates, VIBE_DEFINITIONS } from '../data/starterTemplates';
import type { DocumentItem, DocumentVibe, StarterTemplate, ViewMode } from '../types/editor';
import { getDocumentStats } from '../utils/documentStats';
import { stripHtmlToText } from '../utils/sanitize';

export interface CommandPaletteProps {
  open: boolean;
  screen: 'landing' | 'editor';
  documents: DocumentItem[];
  activeDocId: string;
  activeVibe: DocumentVibe;
  viewMode: ViewMode;
  zenMode: boolean;
  sidebarOpen: boolean;
  darkMode: boolean;
  onClose: () => void;
  onSelectDoc: (id: string) => void;
  onCreateDoc: () => void;
  onCreateFromTemplate: (template: StarterTemplate) => void;
  onVibeChange: (vibe: DocumentVibe) => void;
  onToggleViewMode: () => void;
  onToggleZenMode: () => void;
  onToggleSidebar: () => void;
  onToggleDarkMode: () => void;
  onOpenVoice: () => void;
  onInsertDiagram: () => void;
  onGoHome: () => void;
  onOpenEditor: () => void;
  onExportPdf: () => void;
  onExportMarkdown: () => void;
  onExportHtml: () => void;
  onCopyMarkdown: () => void;
  onJumpToBlock?: (blockId: string) => void;
  onOpenShortcuts?: () => void;
}

interface PaletteCommand {
  id: string;
  group: 'Actions' | 'Outline' | 'Documents' | 'Vibe Themes' | 'Export' | 'Templates';
  label: string;
  detail: string;
  keywords: string;
  shortcut?: string;
  active?: boolean;
  icon: typeof FileText;
  run: () => void;
}

const GROUP_ORDER: PaletteCommand['group'][] = [
  'Actions',
  'Outline',
  'Documents',
  'Vibe Themes',
  'Export',
  'Templates',
];

export function CommandPalette({
  open,
  screen,
  documents,
  activeDocId,
  activeVibe,
  viewMode,
  zenMode,
  sidebarOpen,
  darkMode,
  onClose,
  onSelectDoc,
  onCreateDoc,
  onCreateFromTemplate,
  onVibeChange,
  onToggleViewMode,
  onToggleZenMode,
  onToggleSidebar,
  onToggleDarkMode,
  onOpenVoice,
  onInsertDiagram,
  onGoHome,
  onOpenEditor,
  onExportPdf,
  onExportMarkdown,
  onExportHtml,
  onCopyMarkdown,
  onJumpToBlock,
  onOpenShortcuts,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const templates = useMemo(() => createStarterTemplates(), []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const allCommands = useMemo<PaletteCommand[]>(() => {
    if (!open) return [];
    const actions: PaletteCommand[] = [
      {
        id: 'act-new-doc',
        group: 'Actions',
        label: 'New Document',
        detail: 'Create a blank sheet immediately',
        keywords: 'new blank create document page file',
        icon: FilePlus2,
        run: onCreateDoc,
      },
      {
        id: 'act-zen-mode',
        group: 'Actions',
        label: zenMode ? 'Exit Zen Focus Mode' : 'Enter Zen Focus Mode',
        detail: 'Dim inactive paragraphs and hide sidebars',
        keywords: 'zen focus distraction dim hide sidebar pure writing',
        shortcut: '⌘⇧F',
        active: zenMode,
        icon: Eye,
        run: onToggleZenMode,
      },
      {
        id: 'act-view-mode',
        group: 'Actions',
        label: viewMode === 'page' ? 'Switch to Focus Canvas' : 'Switch to Clean Page View',
        detail: viewMode === 'page' ? 'Expand writing area full width' : 'Center A4 paper card',
        keywords: 'layout canvas page full width a4',
        icon: Maximize2,
        run: onToggleViewMode,
      },
      {
        id: 'act-diagram',
        group: 'Actions',
        label: 'Insert /diagram Visual',
        detail: 'Generate a flowchart, timeline, or chart',
        keywords: 'diagram svg flowchart chart timeline visual draw',
        shortcut: '/diagram',
        icon: Network,
        run: onInsertDiagram,
      },
      {
        id: 'act-voice',
        group: 'Actions',
        label: 'Voice to Formatted Doc',
        detail: 'Dictate or paste messy notes for Gemini',
        keywords: 'voice microphone dictate speech audio messy notes',
        icon: Mic,
        run: onOpenVoice,
      },
      {
        id: 'act-theme',
        group: 'Actions',
        label: darkMode ? 'Switch to Light Mode' : 'Switch to Obsidian Dark Mode',
        detail: darkMode ? 'Crisp daylight paper palette' : 'Deep obsidian #0A0A0B workspace',
        keywords: 'dark light mode theme obsidian night appearance',
        icon: darkMode ? Sun : Moon,
        run: onToggleDarkMode,
      },
      {
        id: 'act-sidebar',
        group: 'Actions',
        label: sidebarOpen ? 'Hide Documents Sidebar' : 'Show Documents Sidebar',
        detail: 'Toggle the left library rail',
        keywords: 'sidebar library panel rail collapse',
        shortcut: '⌘\\',
        icon: PanelLeft,
        run: onToggleSidebar,
      },
      ...(onOpenShortcuts
        ? [
            {
              id: 'act-shortcuts',
              group: 'Actions' as const,
              label: 'Keyboard Shortcuts & Tips',
              detail: 'View hotkeys, Markdown shortcuts, and auto-typography',
              keywords: 'keyboard shortcuts help hotkeys cheatsheet guide tips commands',
              shortcut: '⌘/',
              icon: Keyboard,
              run: onOpenShortcuts,
            },
          ]
        : []),
      screen === 'editor'
        ? {
            id: 'act-home',
            group: 'Actions',
            label: 'Back to Home',
            detail: 'Open the Vellum landing page',
            keywords: 'home landing overview start page',
            icon: Home,
            run: onGoHome,
          }
        : {
            id: 'act-open-editor',
            group: 'Actions',
            label: 'Open Editor',
            detail: 'Resume writing your active document',
            keywords: 'open editor write resume',
            icon: FileText,
            run: onOpenEditor,
          },
    ];

    const docItems: PaletteCommand[] = documents.map((doc) => {
      const stats = getDocumentStats(doc);
      const isCurrent = screen === 'editor' && doc.id === activeDocId;
      return {
        id: `doc-${doc.id}`,
        group: 'Documents',
        label: doc.title.trim() || 'Untitled Document',
        detail: `${stats.words} words · ${stats.readingTimeLabel}${isCurrent ? ' · Current' : ''}`,
        keywords: `document open file switch ${doc.title}`,
        active: isCurrent,
        icon: FileText,
        run: () => onSelectDoc(doc.id),
      };
    });

    const vibeItems: PaletteCommand[] = VIBE_DEFINITIONS.map((vibe) => ({
      id: `vibe-${vibe.id}`,
      group: 'Vibe Themes',
      label: vibe.label,
      detail: `${vibe.tagline} (${vibe.fontLabel})`,
      keywords: `vibe theme style font template ${vibe.label} ${vibe.tagline}`,
      active: activeVibe === vibe.id,
      icon: Palette,
      run: () => onVibeChange(vibe.id),
    }));

    const activeDocObj = screen === 'editor' ? documents.find((d) => d.id === activeDocId) : undefined;
    const outlineItems: PaletteCommand[] =
      activeDocObj && onJumpToBlock
        ? activeDocObj.blocks
            .filter(
              (b) =>
                (b.type === 'heading1' || b.type === 'heading2' || b.type === 'heading3') &&
                stripHtmlToText(b.content).trim().length > 0,
            )
            .map((b) => {
              const headingText = stripHtmlToText(b.content).trim();
              const levelLabel = b.type === 'heading1' ? 'H1' : b.type === 'heading2' ? 'H2' : 'H3';
              return {
                id: `jump-${b.id}`,
                group: 'Outline' as const,
                label: headingText,
                detail: `Jump to ${levelLabel} section`,
                keywords: `heading section jump outline ${levelLabel} ${headingText}`,
                shortcut: levelLabel,
                icon: Hash,
                run: () => onJumpToBlock(b.id),
              };
            })
        : [];

    const exportItems: PaletteCommand[] = [
      {
        id: 'exp-copy-md',
        group: 'Export',
        label: 'Copy Markdown',
        detail: 'Copy clean Markdown to clipboard',
        keywords: 'copy clipboard markdown md paste share',
        icon: Copy,
        run: onCopyMarkdown,
      },
      {
        id: 'exp-pdf',
        group: 'Export',
        label: 'Export PDF',
        detail: 'Clean A4 print layout',
        keywords: 'export pdf print download a4',
        icon: Printer,
        run: onExportPdf,
      },
      {
        id: 'exp-md',
        group: 'Export',
        label: 'Export Markdown (.md)',
        detail: 'Download clean Markdown file',
        keywords: 'export markdown md download file',
        icon: Download,
        run: onExportMarkdown,
      },
      {
        id: 'exp-html',
        group: 'Export',
        label: 'Download HTML (.html)',
        detail: 'Standalone styled web page',
        keywords: 'export html web download standalone',
        icon: FileCode2,
        run: onExportHtml,
      },
    ];

    const templateItems: PaletteCommand[] = templates.map((tpl) => ({
      id: `tpl-${tpl.id}`,
      group: 'Templates',
      label: `New ${tpl.name}`,
      detail: tpl.description,
      keywords: `template starter new ${tpl.name} ${tpl.description}`,
      icon: LayoutTemplate,
      run: () => onCreateFromTemplate(tpl),
    }));

    return [...actions, ...outlineItems, ...docItems, ...vibeItems, ...exportItems, ...templateItems];
  }, [
    open,
    documents,
    activeDocId,
    activeVibe,
    viewMode,
    zenMode,
    sidebarOpen,
    darkMode,
    screen,
    templates,
    onCreateDoc,
    onToggleZenMode,
    onToggleViewMode,
    onInsertDiagram,
    onOpenVoice,
    onToggleDarkMode,
    onToggleSidebar,
    onGoHome,
    onOpenEditor,
    onSelectDoc,
    onVibeChange,
    onCopyMarkdown,
    onExportPdf,
    onExportMarkdown,
    onExportHtml,
    onCreateFromTemplate,
    onJumpToBlock,
    onOpenShortcuts,
  ]);

  const filtered = useMemo(() => {
    if (!open) return [];
    const q = query.trim().toLowerCase();
    if (!q) return allCommands;
    const tokens = q.split(/\s+/).filter(Boolean);
    return allCommands.filter((cmd) => {
      const hay = `${cmd.label} ${cmd.detail} ${cmd.group} ${cmd.keywords}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [allCommands, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector(`[data-cmd-index="${selectedIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, open]);

  if (!open) return null;

  const execute = (cmd: PaletteCommand | undefined) => {
    if (!cmd) return;
    onClose();
    cmd.run();
  };

  let runningIndex = -1;

  return (
    <div
      className="no-print animate-vellum-backdrop fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-3 pt-[6vh] sm:px-4 sm:pt-[12vh] dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        data-testid="command-palette"
        className="animate-vellum-modal flex max-h-[78dvh] w-full max-w-[580px] flex-col overflow-hidden rounded-2xl border border-black/8 bg-white shadow-[0_32px_90px_-16px_rgba(0,0,0,0.28)] sm:max-h-[68vh] dark:border-white/10 dark:bg-[#121215] dark:shadow-[0_32px_90px_-12px_rgba(0,0,0,0.85)]"
      >
        {/* Search bar */}
        <div className="flex items-center gap-3 border-b border-black/5 px-4 py-3.5 dark:border-white/10">
          <Search className="h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500" strokeWidth={1.9} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
                return;
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
                return;
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(
                  (prev) => (prev - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length),
                );
                return;
              }
              if (e.key === 'Enter' && filtered.length > 0) {
                e.preventDefault();
                execute(filtered[Math.min(selectedIndex, filtered.length - 1)]);
              }
            }}
            placeholder="Search documents, switch vibes, insert diagrams, or export…"
            aria-label="Search commands and documents"
            className="w-full bg-transparent text-[16px] font-medium text-zinc-900 placeholder:font-normal placeholder:text-zinc-400 focus:outline-none sm:text-[14.5px] dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          <kbd className="hidden shrink-0 rounded-md border border-black/8 bg-zinc-100/90 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 sm:inline-block dark:border-white/10 dark:bg-white/6 dark:text-zinc-400">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 sm:hidden dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div ref={listRef} role="listbox" aria-label="Command results" className="flex-1 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-12 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No matching commands or documents for “{query}”.
            </div>
          ) : (
            GROUP_ORDER.map((group) => {
              const items = filtered.filter((c) => c.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="mb-2 last:mb-0">
                  <div className="px-2.5 pt-1.5 pb-1 text-[10.5px] font-semibold tracking-wide text-zinc-400 dark:text-zinc-500">
                    {group}
                  </div>
                  {items.map((cmd) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isSelected = idx === selectedIndex;
                    const Icon = cmd.icon;

                    return (
                      <button
                        key={cmd.id}
                        type="button"
                        role="option"
                        data-cmd-index={idx}
                        aria-selected={isSelected}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => execute(cmd)}
                        className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                          isSelected
                            ? 'bg-zinc-900/[0.06] text-zinc-950 dark:bg-white/[0.09] dark:text-white'
                            : 'text-zinc-700 hover:bg-zinc-900/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                            isSelected
                              ? 'border-blue-500/25 bg-blue-500/10 text-blue-600 dark:border-blue-400/30 dark:bg-blue-500/15 dark:text-blue-400'
                              : 'border-black/5 bg-white/80 text-zinc-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" strokeWidth={1.85} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[13px] font-medium leading-tight">
                              {cmd.label}
                            </span>
                            {cmd.active && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" aria-hidden="true" />
                            )}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                            {cmd.detail}
                          </div>
                        </div>
                        {cmd.shortcut ? (
                          <kbd className="shrink-0 rounded-md border border-black/8 bg-zinc-100/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 dark:border-white/10 dark:bg-white/[0.06] dark:text-zinc-400">
                            {cmd.shortcut}
                          </kbd>
                        ) : isSelected ? (
                          <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Quiet keyboard / touch footer */}
        <div className="flex items-center justify-between border-t border-black/5 bg-zinc-50/70 px-4 py-2 text-[11px] text-zinc-500 dark:border-white/10 dark:bg-black/25 dark:text-zinc-400">
          <div className="hidden items-center gap-3 sm:flex">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <span className="sm:hidden">Tap any item to run</span>
          <span className="tabular-nums">{filtered.length} items</span>
        </div>
      </div>
    </div>
  );
}
