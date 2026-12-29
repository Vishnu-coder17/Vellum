import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Undo2 } from 'lucide-react';
import { CommandPalette } from './components/CommandPalette';
import {
  DocumentEditor,
  type BlocksChangeOptions,
  type MobileActionRequest,
} from './components/DocumentEditor';
import { LandingPage } from './components/LandingPage';
import { MobileToolbar } from './components/MobileToolbar';
import { ShortcutsModal } from './components/ShortcutsModal';
import { Sidebar } from './components/Sidebar';
import { StatusPill } from './components/StatusPill';
import { TopBar } from './components/TopBar';
import { VoiceNotesModal } from './components/VoiceNotesModal';
import { createSeedDocuments } from './data/seedDocuments';
import type {
  DocumentBlock,
  DocumentItem,
  DocumentVibe,
  EditorPreferences,
  StarterTemplate,
  TypographyTheme,
  ViewMode,
} from './types/editor';
import { createBlock, createId, parseDraftTextToBlocks } from './utils/blockOps';
import { getDocumentStats } from './utils/documentStats';
import { exportToHtml, exportToMarkdown, slugifyFilename, triggerFileDownload } from './utils/exporters';
import {
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type HistoryStack,
} from './utils/history';

const DOCS_STORAGE_KEY = 'vellum_documents_v1';
const ACTIVE_DOC_STORAGE_KEY = 'vellum_active_doc_v1';
const PREFS_STORAGE_KEY = 'vellum_prefs_v1';

const DEFAULT_PREFS: EditorPreferences = {
  typography: 'sans',
  viewMode: 'page',
  darkMode: false,
  sidebarOpen: true,
};

function loadDocuments(): DocumentItem[] {
  try {
    const raw = localStorage.getItem(DOCS_STORAGE_KEY);
    if (!raw) return createSeedDocuments();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return createSeedDocuments();
}

function loadPreferences(): EditorPreferences {
  const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS, sidebarOpen: isDesktop };
    const parsed = JSON.parse(raw);
    return {
      typography: parsed.typography === 'serif' || parsed.typography === 'mono' ? parsed.typography : 'sans',
      viewMode: parsed.viewMode === 'focus' ? 'focus' : 'page',
      darkMode: Boolean(parsed.darkMode),
      // Never auto-open the overlay drawer on mobile/tablet even if desktop saved it open
      sidebarOpen: isDesktop
        ? (typeof parsed.sidebarOpen === 'boolean' ? parsed.sidebarOpen : true)
        : false,
    };
  } catch {
    return { ...DEFAULT_PREFS, sidebarOpen: isDesktop };
  }
}

export default function App() {
  const [screen, setScreen] = useState<'landing' | 'editor'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' || params.get('view') === 'editor') {
        return 'editor';
      }
    }
    return 'landing';
  });
  const [documents, setDocuments] = useState<DocumentItem[]>(() => loadDocuments());
  const [activeDocId, setActiveDocId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_DOC_STORAGE_KEY);
      if (savedId) return savedId;
    } catch {
      // ignore
    }
    return '';
  });
  const [prefs, setPrefs] = useState<EditorPreferences>(() => loadPreferences());
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const isTypingRef = useRef(false);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [diagramTriggerNonce, setDiagramTriggerNonce] = useState(0);
  const [jumpTarget, setJumpTarget] = useState<{ blockId: string; nonce: number } | null>(null);
  const [mobileActionRequest, setMobileActionRequest] = useState<MobileActionRequest | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const [toast, setToast] = useState<{ message: string; showUndo?: boolean } | null>(null);
  const historyMapRef = useRef<Map<string, HistoryStack<DocumentBlock[]>>>(new Map());
  const lastHistoryBurstRef = useRef<number>(0);
  const [historyMeta, setHistoryMeta] = useState<{ canUndo: boolean; canRedo: boolean }>({
    canUndo: false,
    canRedo: false,
  });

  const markTyping = useCallback(() => {
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      setIsTyping(true);
    }
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }
    typingTimerRef.current = window.setTimeout(() => {
      isTypingRef.current = false;
      setIsTyping(false);
    }, 650);
  }, []);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const activeDoc = useMemo(() => {
    return documents.find((d) => d.id === activeDocId) ?? documents[0];
  }, [documents, activeDocId]);
  const activeDocRef = useRef<DocumentItem>(activeDoc);
  activeDocRef.current = activeDoc;

  useEffect(() => {
    if (activeDoc && activeDoc.id !== activeDocId) {
      setActiveDocId(activeDoc.id);
    }
  }, [activeDoc, activeDocId]);

  const documentsRef = useRef<DocumentItem[]>(documents);
  documentsRef.current = documents;
  const persistTimerRef = useRef<number | null>(null);
  const hasPendingPersistRef = useRef(false);

  const flushDocumentsToStorage = useCallback(() => {
    if (persistTimerRef.current) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    if (!hasPendingPersistRef.current) return;
    try {
      localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(documentsRef.current));
      hasPendingPersistRef.current = false;
    } catch {
      setToast({ message: 'Storage full — consider removing large embedded images.' });
    }
  }, []);

  useEffect(() => {
    hasPendingPersistRef.current = true;
    if (persistTimerRef.current) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      flushDocumentsToStorage();
    }, 250);
  }, [documents, flushDocumentsToStorage]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushDocumentsToStorage();
      }
    };
    window.addEventListener('beforeunload', flushDocumentsToStorage);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushDocumentsToStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
      flushDocumentsToStorage();
    };
  }, [flushDocumentsToStorage]);

  useEffect(() => {
    if (!activeDocId) return;
    try {
      localStorage.setItem(ACTIVE_DOC_STORAGE_KEY, activeDocId);
    } catch {
      // ignore
    }
  }, [activeDocId]);

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.showUndo ? 4200 : 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message: string, showUndo = false) => {
    setToast({ message, showUndo });
  }, []);

  const syncHistoryMeta = useCallback((docId: string) => {
    const stack = historyMapRef.current.get(docId);
    const canUndo = Boolean(stack && stack.past.length > 0);
    const canRedo = Boolean(stack && stack.future.length > 0);
    setHistoryMeta((prev) =>
      prev.canUndo === canUndo && prev.canRedo === canRedo ? prev : { canUndo, canRedo },
    );
  }, []);

  useEffect(() => {
    if (!activeDoc) return;
    if (!historyMapRef.current.has(activeDoc.id)) {
      historyMapRef.current.set(activeDoc.id, createHistory(activeDoc.blocks));
    }
    syncHistoryMeta(activeDoc.id);
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(0)';
      progressBarRef.current.style.opacity = '0';
    }
  }, [activeDoc.id, syncHistoryMeta]);

  const handleUndo = useCallback(() => {
    const docId = activeDoc.id;
    const stack = historyMapRef.current.get(docId);
    if (!stack || stack.past.length === 0) return;
    const nextStack = undoHistory(stack);
    historyMapRef.current.set(docId, nextStack);
    syncHistoryMeta(docId);
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === docId ? { ...doc, blocks: nextStack.present, updatedAt: Date.now() } : doc,
      ),
    );
    showToast('Undid last change');
  }, [activeDoc.id, syncHistoryMeta, showToast]);

  const handleRedo = useCallback(() => {
    const docId = activeDoc.id;
    const stack = historyMapRef.current.get(docId);
    if (!stack || stack.future.length === 0) return;
    const nextStack = redoHistory(stack);
    historyMapRef.current.set(docId, nextStack);
    syncHistoryMeta(docId);
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === docId ? { ...doc, blocks: nextStack.present, updatedAt: Date.now() } : doc,
      ),
    );
    showToast('Redid change');
  }, [activeDoc.id, syncHistoryMeta, showToast]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }
      if (mod && e.key === '/') {
        e.preventDefault();
        setCommandPaletteOpen(false);
        setShortcutsOpen((prev) => !prev);
        return;
      }
      if (screen === 'editor' && mod && e.key === '\\') {
        e.preventDefault();
        setZenMode(false);
        setPrefs((prev) => ({ ...prev, sidebarOpen: !prev.sidebarOpen }));
        return;
      }
      if (screen === 'editor' && mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setZenMode((prev) => !prev);
        return;
      }
      if (screen === 'editor' && mod && e.key.toLowerCase() === 'z') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if (screen === 'editor' && mod && e.key.toLowerCase() === 'y') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [screen, handleUndo, handleRedo]);

  const stats = useMemo(() => getDocumentStats(activeDoc), [activeDoc]);

  const handleCreateDoc = useCallback(() => {
    const now = Date.now();
    const newDoc: DocumentItem = {
      id: createId('doc'),
      title: 'Untitled Document',
      vibe: 'default',
      blocks: [createBlock('paragraph')],
      createdAt: now,
      updatedAt: now,
    };
    setDocuments((prev) => [newDoc, ...prev]);
    setActiveDocId(newDoc.id);
    setScreen('editor');
    showToast('Created new document');
  }, [showToast]);

  const handleCreateFromTemplate = useCallback(
    (template: StarterTemplate) => {
      const now = Date.now();
      const newDoc: DocumentItem = {
        id: createId('doc'),
        title: template.title,
        vibe: template.vibe,
        blocks: template.blocks.map((b) => ({
          ...b,
          id: createId('blk'),
          tableData: b.tableData ? { rows: b.tableData.rows.map((r) => [...r]) } : undefined,
        })),
        createdAt: now,
        updatedAt: now,
      };
      setDocuments((prev) => [newDoc, ...prev]);
      setActiveDocId(newDoc.id);
      setScreen('editor');
      showToast(`Started from ${template.name}`);
    },
    [showToast],
  );

  const handleTitleChange = useCallback(
    (newTitle: string) => {
      markTyping();
      const targetId = activeDocRef.current.id;
      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === targetId ? { ...doc, title: newTitle, updatedAt: Date.now() } : doc,
        ),
      );
    },
    [markTyping],
  );

  const handleBlocksChange = useCallback(
    (newBlocks: DocumentBlock[], options?: BlocksChangeOptions) => {
      markTyping();
      const currentDoc = activeDocRef.current;
      const targetId = currentDoc.id;
      const now = Date.now();
      const currentStack =
        historyMapRef.current.get(targetId) ?? createHistory(currentDoc.blocks);

      if (options?.recordImmediate || now - lastHistoryBurstRef.current > 1200) {
        historyMapRef.current.set(targetId, pushHistory(currentStack, newBlocks));
        lastHistoryBurstRef.current = options?.recordImmediate ? 0 : now;
      } else {
        // Coalesce rapid keystrokes into the current undo burst
        historyMapRef.current.set(targetId, {
          ...currentStack,
          present: newBlocks,
          future: [],
        });
      }
      syncHistoryMeta(targetId);

      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === targetId ? { ...doc, blocks: newBlocks, updatedAt: now } : doc,
        ),
      );
      if (options?.undoLabel) {
        showToast(options.undoLabel, true);
      }
    },
    [markTyping, syncHistoryMeta, showToast],
  );

  const handleVibeChange = useCallback(
    (vibe: DocumentVibe) => {
      const targetId = activeDocRef.current.id;
      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === targetId ? { ...doc, vibe, updatedAt: Date.now() } : doc,
        ),
      );
      showToast(
        vibe === 'default'
          ? 'Switched to Classic Clean vibe'
          : `Applied ${vibe.charAt(0).toUpperCase() + vibe.slice(1)} vibe`,
      );
    },
    [showToast],
  );

  const handleInsertFormattedNotes = useCallback(
    (markdownText: string) => {
      const parsed = parseDraftTextToBlocks(markdownText);
      if (parsed.length === 0) return;
      const targetId = activeDoc.id;
      const nonEmpty = activeDoc.blocks.filter(
        (b) => b.type !== 'paragraph' || b.content.trim().length > 0,
      );
      const nextBlocks = [...nonEmpty, ...parsed, createBlock('paragraph')];
      const currentStack =
        historyMapRef.current.get(targetId) ?? createHistory(activeDoc.blocks);
      historyMapRef.current.set(targetId, pushHistory(currentStack, nextBlocks));
      syncHistoryMeta(targetId);
      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === targetId ? { ...doc, blocks: nextBlocks, updatedAt: Date.now() } : doc,
        ),
      );
      showToast('Formatted notes added', true);
    },
    [activeDoc.id, activeDoc.blocks, syncHistoryMeta, showToast],
  );

  const handleRenameDoc = useCallback(
    (id: string, newTitle: string) => {
      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === id ? { ...doc, title: newTitle, updatedAt: Date.now() } : doc,
        ),
      );
      showToast('Document renamed');
    },
    [showToast],
  );

  const handleDeleteDoc = useCallback(
    (id: string) => {
      setDocuments((prev) => {
        const remaining = prev.filter((doc) => doc.id !== id);
        if (remaining.length === 0) {
          const now = Date.now();
          const fresh: DocumentItem = {
            id: createId('doc'),
            title: 'Untitled Document',
            vibe: 'default',
            blocks: [createBlock('paragraph')],
            createdAt: now,
            updatedAt: now,
          };
          setActiveDocId(fresh.id);
          return [fresh];
        }
        if (activeDocId === id) {
          setActiveDocId(remaining[0].id);
        }
        return remaining;
      });
      showToast('Document deleted');
    },
    [activeDocId, showToast],
  );

  const handleExportPdf = useCallback(() => {
    window.print();
  }, []);

  const handleExportMarkdown = useCallback(() => {
    const md = exportToMarkdown(activeDoc);
    const filename = slugifyFilename(activeDoc.title, 'md');
    triggerFileDownload(md, filename, 'text/markdown;charset=utf-8');
    showToast(`Exported ${filename}`);
  }, [activeDoc, showToast]);

  const handleExportHtml = useCallback(() => {
    const html = exportToHtml(activeDoc, prefs.typography);
    const filename = slugifyFilename(activeDoc.title, 'html');
    triggerFileDownload(html, filename, 'text/html;charset=utf-8');
    showToast(`Downloaded ${filename}`);
  }, [activeDoc, prefs.typography, showToast]);

  const handleCopyMarkdown = useCallback(() => {
    const md = exportToMarkdown(activeDoc);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(md)
        .then(() => showToast('Copied Markdown to clipboard'))
        .catch(() => showToast('Clipboard permission blocked'));
    } else {
      showToast('Clipboard unavailable in this browser');
    }
  }, [activeDoc, showToast]);

  const handleJumpToBlock = useCallback((blockId: string) => {
    setScreen('editor');
    setJumpTarget((prev) => ({ blockId, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const triggerMobileAction = useCallback((type: MobileActionRequest['type']) => {
    setMobileActionRequest((prev) => ({ type, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleToggleZenMode = useCallback(() => {
    setZenMode((prev) => {
      const next = !prev;
      showToast(next ? 'Zen Focus Mode on' : 'Zen Focus Mode off');
      return next;
    });
  }, [showToast]);

  const handleInsertDiagramCommand = useCallback(() => {
    setScreen('editor');
    setDiagramTriggerNonce((prev) => prev + 1);
  }, []);

  const handleToggleDarkMode = useCallback(() => {
    setPrefs((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const handleToggleSidebar = useCallback(() => {
    setZenMode(false);
    setPrefs((prev) => ({ ...prev, sidebarOpen: !prev.sidebarOpen }));
  }, []);

  const handleGoHome = useCallback(() => {
    setZenMode(false);
    setScreen('landing');
  }, []);

  const handleOpenCommandPalette = useCallback(() => {
    setCommandPaletteOpen(true);
  }, []);

  const handleOpenVoice = useCallback(() => {
    setVoiceModalOpen(true);
  }, []);

  const handleViewModeChange = useCallback((viewMode: ViewMode) => {
    setPrefs((prev) => ({ ...prev, viewMode }));
  }, []);

  const handleTypographyChange = useCallback((typography: TypographyTheme) => {
    setPrefs((prev) => ({ ...prev, typography }));
  }, []);

  const handleStartWriting = useCallback(() => {
    setScreen('editor');
  }, []);

  const handleSelectDoc = useCallback((id: string) => {
    setActiveDocId(id);
  }, []);

  const handleCloseMobileSidebar = useCallback(() => {
    if (window.innerWidth < 1024) {
      setPrefs((prev) => ({ ...prev, sidebarOpen: false }));
    }
  }, []);

  const commandPaletteNode = (
    <CommandPalette
      open={commandPaletteOpen}
      screen={screen}
      documents={documents}
      activeDocId={activeDoc.id}
      activeVibe={activeDoc.vibe ?? 'default'}
      viewMode={prefs.viewMode}
      zenMode={zenMode}
      sidebarOpen={prefs.sidebarOpen && !zenMode}
      darkMode={prefs.darkMode}
      onClose={() => setCommandPaletteOpen(false)}
      onSelectDoc={(id) => {
        setActiveDocId(id);
        setScreen('editor');
      }}
      onCreateDoc={handleCreateDoc}
      onCreateFromTemplate={handleCreateFromTemplate}
      onVibeChange={(vibe) => {
        setScreen('editor');
        handleVibeChange(vibe);
      }}
      onToggleViewMode={() =>
        setPrefs((prev) => ({
          ...prev,
          viewMode: prev.viewMode === 'page' ? 'focus' : 'page',
        }))
      }
      onToggleZenMode={() => {
        setScreen('editor');
        handleToggleZenMode();
      }}
      onToggleSidebar={() => {
        setZenMode(false);
        setScreen('editor');
        setPrefs((prev) => ({ ...prev, sidebarOpen: !prev.sidebarOpen }));
      }}
      onToggleDarkMode={() => setPrefs((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
      onOpenVoice={() => {
        setScreen('editor');
        setVoiceModalOpen(true);
      }}
      onInsertDiagram={handleInsertDiagramCommand}
      onGoHome={() => {
        setZenMode(false);
        setScreen('landing');
      }}
      onOpenEditor={() => setScreen('editor')}
      onExportPdf={handleExportPdf}
      onExportMarkdown={handleExportMarkdown}
      onExportHtml={handleExportHtml}
      onCopyMarkdown={handleCopyMarkdown}
      onJumpToBlock={handleJumpToBlock}
      onOpenShortcuts={() => setShortcutsOpen(true)}
    />
  );

  const shortcutsModalNode = (
    <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
  );

  if (screen === 'landing') {
    return (
      <>
        <LandingPage
          darkMode={prefs.darkMode}
          onToggleDarkMode={handleToggleDarkMode}
          onStartWriting={handleStartWriting}
          onStartWithTemplate={handleCreateFromTemplate}
        />
        {commandPaletteNode}
        {shortcutsModalNode}
      </>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-zinc-900 transition-colors sm:bg-zinc-100 dark:bg-[#0A0A0B] dark:text-zinc-100">
      <TopBar
        title={activeDoc.title}
        onTitleChange={handleTitleChange}
        sidebarOpen={prefs.sidebarOpen && !zenMode}
        onToggleSidebar={handleToggleSidebar}
        onGoHome={handleGoHome}
        onOpenCommandPalette={handleOpenCommandPalette}
        zenMode={zenMode}
        onToggleZenMode={handleToggleZenMode}
        viewMode={prefs.viewMode}
        onViewModeChange={handleViewModeChange}
        typography={prefs.typography}
        onTypographyChange={handleTypographyChange}
        vibe={activeDoc.vibe ?? 'default'}
        onVibeChange={handleVibeChange}
        onOpenVoice={handleOpenVoice}
        darkMode={prefs.darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        onExportPdf={handleExportPdf}
        onExportMarkdown={handleExportMarkdown}
        onExportHtml={handleExportHtml}
        onCopyMarkdown={handleCopyMarkdown}
        progressBarRef={progressBarRef}
      />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          open={prefs.sidebarOpen && !zenMode}
          documents={documents}
          activeDocId={activeDoc.id}
          onSelectDoc={handleSelectDoc}
          onCreateDoc={handleCreateDoc}
          onCreateFromTemplate={handleCreateFromTemplate}
          onRenameDoc={handleRenameDoc}
          onDeleteDoc={handleDeleteDoc}
          onCloseMobile={handleCloseMobileSidebar}
        />

        <DocumentEditor
          document={activeDoc}
          viewMode={prefs.viewMode}
          typography={prefs.typography}
          zenMode={zenMode}
          diagramTriggerNonce={diagramTriggerNonce}
          jumpTarget={jumpTarget}
          mobileActionRequest={mobileActionRequest}
          progressBarRef={progressBarRef}
          onTitleChange={handleTitleChange}
          onBlocksChange={handleBlocksChange}
        />
      </div>

      <StatusPill stats={stats} isTyping={isTyping} zenMode={zenMode} />

      <MobileToolbar
        stats={stats}
        isTyping={isTyping}
        canUndo={historyMeta.canUndo}
        canRedo={historyMeta.canRedo}
        onFormat={(cmd) => triggerMobileAction(cmd)}
        onToggleHeading={() => triggerMobileAction('heading')}
        onToggleChecklist={() => triggerMobileAction('checklist')}
        onInsertBlock={() => triggerMobileAction('insert')}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      <VoiceNotesModal
        open={voiceModalOpen}
        documentTitle={activeDoc.title}
        onClose={() => setVoiceModalOpen(false)}
        onInsertFormatted={handleInsertFormattedNotes}
      />

      {commandPaletteNode}
      {shortcutsModalNode}

      {/* Subtle transient feedback toast stacked neatly above dock / Status Pill */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="toast"
          className="no-print animate-vellum-pop fixed bottom-16 right-3 z-50 flex items-center gap-2 rounded-full border border-black/8 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-800 shadow-lg shadow-zinc-950/12 md:bottom-14 md:right-4 dark:border-white/10 dark:bg-[#141418] dark:text-zinc-100"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" strokeWidth={2} />
          <span>{toast.message}</span>
          {toast.showUndo && historyMeta.canUndo && (
            <button
              type="button"
              onClick={handleUndo}
              className="ml-1 inline-flex items-center gap-1 rounded-full bg-zinc-900/6 px-2 py-0.5 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-50 dark:bg-white/10 dark:text-blue-300 dark:hover:bg-blue-500/20"
            >
              <Undo2 className="h-3 w-3" />
              <span>Undo</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
