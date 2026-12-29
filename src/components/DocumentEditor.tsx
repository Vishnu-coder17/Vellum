import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Info,
  Lightbulb,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  BlockType,
  CalloutTone,
  DocumentBlock,
  DocumentItem,
  ImageAlignment,
  SlashCommandItem,
  TypographyTheme,
  ViewMode,
} from '../types/editor';
import {
  createBlock,
  detectMarkdownShortcut,
  filterSlashCommands,
  getNumberedIndex,
  parseDraftTextToBlocks,
} from '../utils/blockOps';
import { getVibeDefinition } from '../data/starterTemplates';
import { getDocumentContextSnippet } from '../utils/documentStats';
import { escapeHtml } from '../utils/sanitize';
import { AiDraftBar } from './AiDraftBar';
import { DiagramBlock, DiagramPromptBar } from './DiagramBlock';
import { EditableRichText } from './EditableRichText';
import { FloatingToolbar, type SelectionSnapshot } from './FloatingToolbar';
import { ImageInsertModal } from './ImageInsertModal';
import { SlashCommandMenu } from './SlashCommandMenu';
import { SmartImageBlock } from './SmartImageBlock';
import { TableBlock } from './TableBlock';
import { ToggleBlock } from './ToggleBlock';

export interface BlocksChangeOptions {
  recordImmediate?: boolean;
  undoLabel?: string;
}

export interface MobileActionRequest {
  type: 'bold' | 'italic' | 'heading' | 'checklist' | 'insert';
  nonce: number;
}

interface DocumentEditorProps {
  document: DocumentItem;
  viewMode: ViewMode;
  typography: TypographyTheme;
  zenMode?: boolean;
  diagramTriggerNonce?: number;
  jumpTarget?: { blockId: string; nonce: number } | null;
  mobileActionRequest?: MobileActionRequest | null;
  progressBarRef?: RefObject<HTMLDivElement | null>;
  onTitleChange: (title: string) => void;
  onBlocksChange: (blocks: DocumentBlock[], options?: BlocksChangeOptions) => void;
}

interface SlashState {
  blockId: string;
  query: string;
  position: { top: number; anchorTop: number; left: number };
  selectedIndex: number;
}

interface SavedRangeOffsets {
  blockId: string;
  start: number;
  end: number;
}

const CALLOUT_META: Record<
  CalloutTone,
  { label: string; icon: typeof Info; className: string; iconClass: string }
> = {
  note: {
    label: 'Note',
    icon: Info,
    className:
      'border-blue-200/70 bg-blue-50/55 dark:border-blue-500/25 dark:bg-blue-950/25',
    iconClass: 'text-blue-600 dark:text-blue-400',
  },
  tip: {
    label: 'Tip',
    icon: Lightbulb,
    className:
      'border-emerald-200/70 bg-emerald-50/55 dark:border-emerald-500/25 dark:bg-emerald-950/25',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  warning: {
    label: 'Warning',
    icon: AlertTriangle,
    className:
      'border-amber-200/70 bg-amber-50/60 dark:border-amber-500/25 dark:bg-amber-950/25',
    iconClass: 'text-amber-600 dark:text-amber-400',
  },
  important: {
    label: 'Important',
    icon: AlertCircle,
    className:
      'border-rose-200/70 bg-rose-50/55 dark:border-rose-500/25 dark:bg-rose-950/25',
    iconClass: 'text-rose-600 dark:text-rose-400',
  },
};

function getCaretOffsets(container: HTMLElement, range: Range): { start: number; end: number } {
  const preRange = document.createRange();
  preRange.selectNodeContents(container);
  preRange.setEnd(range.startContainer, range.startOffset);
  const start = preRange.toString().length;
  const end = start + range.toString().length;
  return { start, end };
}

function setRangeByOffsets(container: HTMLElement, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let charIndex = 0;
  let startNode: Node | null = null;
  let startNodeOffset = 0;
  let endNode: Node | null = null;
  let endNodeOffset = 0;

  let current = walker.nextNode();
  while (current) {
    const length = current.textContent?.length ?? 0;
    if (!startNode && charIndex + length >= start) {
      startNode = current;
      startNodeOffset = Math.max(0, start - charIndex);
    }
    if (!endNode && charIndex + length >= end) {
      endNode = current;
      endNodeOffset = Math.max(0, end - charIndex);
      break;
    }
    charIndex += length;
    current = walker.nextNode();
  }

  if (!startNode || !endNode) return null;
  const range = document.createRange();
  range.setStart(startNode, startNodeOffset);
  range.setEnd(endNode, endNodeOffset);
  return range;
}

function focusElementAt(el: HTMLElement | null, position: 'start' | 'end' = 'end') {
  if (!el) return;
  el.focus();
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(position === 'start');
  selection.removeAllRanges();
  selection.addRange(range);
}

function getBlockTypographyClass(type: BlockType): string {
  switch (type) {
    case 'heading1':
      return 'text-[1.85rem] font-bold leading-[1.2] tracking-[-0.025em] text-zinc-950 dark:text-zinc-50';
    case 'heading2':
      return 'text-[1.375rem] font-semibold leading-[1.3] tracking-[-0.018em] text-zinc-900 dark:text-zinc-100';
    case 'heading3':
      return 'text-[1.125rem] font-semibold leading-[1.38] tracking-[-0.01em] text-zinc-900 dark:text-zinc-100';
    case 'blockquote':
      return 'text-[1.02rem] italic leading-[1.7] text-zinc-600 dark:text-zinc-300';
    default:
      return 'text-[16px] leading-[1.72] text-zinc-800 sm:text-[15.5px] sm:leading-[1.75] dark:text-zinc-200';
  }
}

export function DocumentEditor({
  document: doc,
  viewMode,
  typography,
  zenMode = false,
  diagramTriggerNonce = 0,
  jumpTarget = null,
  mobileActionRequest = null,
  progressBarRef,
  onTitleChange,
  onBlocksChange,
}: DocumentEditorProps) {
  const mainRef = useRef<HTMLElement>(null);
  const blockRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const savedOffsetsRef = useRef<SavedRangeOffsets | null>(null);
  const blocksRef = useRef<DocumentBlock[]>(doc.blocks);
  blocksRef.current = doc.blocks;

  const [slashState, setSlashState] = useState<SlashState | null>(null);
  const [selectionState, setSelectionState] = useState<SelectionSnapshot | null>(null);
  const selectionStateRef = useRef<SelectionSnapshot | null>(null);
  selectionStateRef.current = selectionState;
  const [aiDraftAnchorId, setAiDraftAnchorId] = useState<string | null>(null);
  const [diagramAnchorId, setDiagramAnchorId] = useState<string | null>(null);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(doc.blocks[0]?.id ?? null);
  const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const lastDiagramNonceRef = useRef(diagramTriggerNonce);
  const lastJumpNonceRef = useRef(jumpTarget?.nonce ?? 0);
  const lastMobileActionNonceRef = useRef(mobileActionRequest?.nonce ?? 0);
  const [imageModalState, setImageModalState] = useState<{
    open: boolean;
    targetBlockId: string | null;
    mode: 'insert-after' | 'replace';
    initialUrl: string;
    initialCaption: string;
    initialAlignment: ImageAlignment;
  }>({
    open: false,
    targetBlockId: null,
    mode: 'insert-after',
    initialUrl: '',
    initialCaption: '',
    initialAlignment: 'center',
  });

  const registerRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      blockRefs.current.set(id, el);
    } else {
      blockRefs.current.delete(id);
    }
  }, []);

  // Auto-resize document title textarea cleanly
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [doc.title, doc.id, viewMode, typography]);

  // Clear floating UI when switching documents
  useEffect(() => {
    setSlashState(null);
    setSelectionState(null);
    setAiDraftAnchorId(null);
    setDiagramAnchorId(null);
    setActiveBlockId(doc.blocks[0]?.id ?? null);
  }, [doc.id]);

  // Open /diagram prompt bar when triggered via global Command Palette
  useEffect(() => {
    if (diagramTriggerNonce === lastDiagramNonceRef.current) return;
    lastDiagramNonceRef.current = diagramTriggerNonce;
    const list = blocksRef.current;
    const last = list[list.length - 1];
    setAiDraftAnchorId(null);
    if (last && last.type === 'paragraph' && !last.content.trim()) {
      setDiagramAnchorId(last.id);
      setActiveBlockId(last.id);
    } else {
      const p = createBlock('paragraph');
      onBlocksChange([...list, p]);
      setDiagramAnchorId(p.id);
      setActiveBlockId(p.id);
    }
  }, [diagramTriggerNonce, onBlocksChange]);

  // Drive reading progress hairline directly via GPU transform (zero React re-renders on scroll)
  useEffect(() => {
    const el = mainRef.current;
    if (!el || !progressBarRef) return;
    let rafId = 0;
    const emit = () => {
      rafId = 0;
      const bar = progressBarRef.current;
      if (!bar) return;
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      const progress = maxScroll <= 12 ? 0 : Math.min(1, Math.max(0, el.scrollTop / maxScroll));
      bar.style.transform = `scaleX(${progress})`;
      bar.style.opacity = progress > 0.01 ? '1' : '0';
    };
    const handleScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(emit);
    };
    emit();
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [progressBarRef, doc.id]);

  // Smooth jump-to-heading from Command Palette Outline
  useEffect(() => {
    if (!jumpTarget || jumpTarget.nonce === lastJumpNonceRef.current) return;
    lastJumpNonceRef.current = jumpTarget.nonce;
    const container = mainRef.current;
    const targetEl = container?.querySelector(`[data-outline-id="${jumpTarget.blockId}"]`) as HTMLElement | null;
    if (!targetEl) return;
    targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setActiveBlockId(jumpTarget.blockId);
    setHighlightedBlockId(jumpTarget.blockId);
    const timer = window.setTimeout(() => {
      setHighlightedBlockId((curr) => (curr === jumpTarget.blockId ? null : curr));
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [jumpTarget]);

  // Execute one-tap formatting & insert actions triggered from MobileToolbar
  useEffect(() => {
    if (!mobileActionRequest || mobileActionRequest.nonce === lastMobileActionNonceRef.current) return;
    lastMobileActionNonceRef.current = mobileActionRequest.nonce;
    const { type } = mobileActionRequest;

    if (type === 'bold' || type === 'italic') {
      window.document.execCommand(type);
      const sel = window.getSelection();
      const anchorNode = sel?.anchorNode;
      const el = (
        anchorNode?.nodeType === Node.ELEMENT_NODE
          ? (anchorNode as Element)
          : anchorNode?.parentElement
      )?.closest('[data-block-id]') as HTMLElement | null;
      const blockId = el?.getAttribute('data-block-id');
      if (el && blockId) {
        onBlocksChange(
          blocksRef.current.map((b) => (b.id === blockId ? { ...b, content: el.innerHTML } : b)),
        );
      }
      return;
    }

    const list = blocksRef.current;
    const targetBlock =
      list.find((b) => b.id === activeBlockId && b.type !== 'image' && b.type !== 'table' && b.type !== 'diagram') ??
      list[list.length - 1];

    if (type === 'heading' && targetBlock) {
      const nextType: BlockType = targetBlock.type === 'heading2' ? 'paragraph' : 'heading2';
      onBlocksChange(
        list.map((b) => (b.id === targetBlock.id ? { ...b, type: nextType } : b)),
        { recordImmediate: true },
      );
      requestAnimationFrame(() => focusElementAt(blockRefs.current.get(targetBlock.id) ?? null, 'end'));
      return;
    }

    if (type === 'checklist' && targetBlock) {
      const nextType: BlockType = targetBlock.type === 'checklist' ? 'paragraph' : 'checklist';
      onBlocksChange(
        list.map((b) =>
          b.id === targetBlock.id ? { ...b, type: nextType, checked: nextType === 'checklist' ? false : undefined } : b,
        ),
        { recordImmediate: true },
      );
      requestAnimationFrame(() => focusElementAt(blockRefs.current.get(targetBlock.id) ?? null, 'end'));
      return;
    }

    if (type === 'insert') {
      const last = list[list.length - 1];
      let anchor: DocumentBlock;
      if (last && last.type === 'paragraph' && !last.content.trim()) {
        anchor = last;
      } else {
        anchor = createBlock('paragraph');
        onBlocksChange([...list, anchor]);
      }
      requestAnimationFrame(() => {
        const el = blockRefs.current.get(anchor.id);
        if (el) {
          focusElementAt(el, 'start');
          const rect = el.getBoundingClientRect();
          setSlashState({
            blockId: anchor.id,
            query: '',
            position: { top: rect.bottom + 8, anchorTop: rect.top, left: rect.left },
            selectedIndex: 0,
          });
        } else {
          setSlashState({
            blockId: anchor.id,
            query: '',
            position: { top: Math.max(88, window.innerHeight * 0.25), anchorTop: window.innerHeight * 0.5, left: 16 },
            selectedIndex: 0,
          });
        }
      });
    }
  }, [mobileActionRequest, activeBlockId, onBlocksChange]);

  // Track text selections inside editor blocks to position FloatingToolbar
  const updateSelectionToolbar = useCallback(() => {
    const clearSelectionIfActive = () => {
      if (selectionStateRef.current !== null) {
        setSelectionState(null);
      }
    };

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      // Only clear if the user isn't currently typing inside the toolbar itself
      const activeEl = window.document.activeElement;
      if (activeEl?.closest('[data-testid="floating-toolbar"]')) {
        return;
      }
      clearSelectionIfActive();
      return;
    }

    const range = sel.getRangeAt(0);
    const text = range.toString().trim();
    if (!text) {
      clearSelectionIfActive();
      return;
    }

    const anchorNode = range.commonAncestorContainer;
    const anchorEl = anchorNode.nodeType === Node.ELEMENT_NODE
      ? (anchorNode as Element)
      : anchorNode.parentElement;
    const blockEl = anchorEl?.closest('[data-block-id]') as HTMLDivElement | null;
    if (!blockEl) {
      clearSelectionIfActive();
      return;
    }

    const blockId = blockEl.getAttribute('data-block-id');
    if (!blockId) return;

    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    try {
      const offsets = getCaretOffsets(blockEl, range);
      savedOffsetsRef.current = { blockId, start: offsets.start, end: offsets.end };
    } catch {
      savedOffsetsRef.current = null;
    }

    setSelectionState({
      blockId,
      selectedText: text,
      rect: {
        top: rect.top,
        left: rect.left,
        bottom: rect.bottom,
        width: rect.width,
      },
    });
  }, []);

  useEffect(() => {
    let pendingTimer: number | null = null;
    const scheduleUpdate = () => {
      if (pendingTimer !== null) window.clearTimeout(pendingTimer);
      pendingTimer = window.setTimeout(() => {
        pendingTimer = null;
        updateSelectionToolbar();
      }, 10);
    };
    const handleMouseUp = () => scheduleUpdate();
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.shiftKey || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        scheduleUpdate();
      }
    };
    const handleSelectionChange = () => {
      if (selectionStateRef.current === null) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        const activeEl = window.document.activeElement;
        if (!activeEl?.closest('[data-testid="floating-toolbar"]')) {
          setSelectionState(null);
        }
      }
    };
    window.document.addEventListener('mouseup', handleMouseUp);
    window.document.addEventListener('keyup', handleKeyUp);
    window.document.addEventListener('selectionchange', handleSelectionChange);
    return () => {
      if (pendingTimer !== null) window.clearTimeout(pendingTimer);
      window.document.removeEventListener('mouseup', handleMouseUp);
      window.document.removeEventListener('keyup', handleKeyUp);
      window.document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, [updateSelectionToolbar]);

  // Dismiss slash menu on outside click
  useEffect(() => {
    if (!slashState) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-testid="slash-menu"]')) {
        setSlashState(null);
      }
    };
    window.document.addEventListener('mousedown', handleOutside);
    return () => window.document.removeEventListener('mousedown', handleOutside);
  }, [slashState]);

  const updateBlock = useCallback(
    (blockId: string, patch: Partial<DocumentBlock>) => {
      const next = blocksRef.current.map((b) => (b.id === blockId ? { ...b, ...patch } : b));
      onBlocksChange(next);
    },
    [onBlocksChange],
  );

  const deleteBlock = useCallback(
    (blockId: string, focusPrevious = false) => {
      const list = blocksRef.current;
      const idx = list.findIndex((b) => b.id === blockId);
      if (idx === -1) return;

      if (list.length === 1) {
        onBlocksChange([createBlock('paragraph')]);
        return;
      }

      const deleted = list[idx];
      const undoLabel =
        !focusPrevious && deleted
          ? deleted.type === 'table'
            ? 'Table removed'
            : deleted.type === 'image'
              ? 'Image removed'
              : deleted.type === 'callout'
                ? 'Callout removed'
                : deleted.type === 'diagram'
                  ? 'Diagram removed'
                  : deleted.type === 'toggle'
                    ? 'Toggle removed'
                    : deleted.type === 'code'
                      ? 'Code block removed'
                      : deleted.type === 'divider'
                        ? 'Divider removed'
                        : deleted.type === 'heading1' || deleted.type === 'heading2' || deleted.type === 'heading3'
                          ? 'Heading removed'
                          : deleted.type === 'blockquote'
                            ? 'Quote removed'
                            : deleted.type === 'checklist'
                              ? 'Checklist item removed'
                              : deleted.type === 'bullet' || deleted.type === 'numbered'
                                ? 'List item removed'
                                : 'Block removed'
          : undefined;

      const prevBlock = idx > 0 ? list[idx - 1] : null;
      const next = list.filter((b) => b.id !== blockId);
      onBlocksChange(next, undoLabel ? { recordImmediate: true, undoLabel } : undefined);

      if (focusPrevious && prevBlock) {
        requestAnimationFrame(() => {
          focusElementAt(blockRefs.current.get(prevBlock.id) ?? null, 'end');
        });
      }
    },
    [onBlocksChange],
  );

  const insertBlocksAfter = useCallback(
    (anchorId: string, newBlocks: DocumentBlock[], focusFirstId?: string) => {
      const list = blocksRef.current;
      const idx = list.findIndex((b) => b.id === anchorId);
      const next = idx === -1 ? [...list, ...newBlocks] : [...list.slice(0, idx + 1), ...newBlocks, ...list.slice(idx + 1)];
      onBlocksChange(next);
      if (focusFirstId) {
        requestAnimationFrame(() => {
          focusElementAt(blockRefs.current.get(focusFirstId) ?? null, 'start');
        });
      }
    },
    [onBlocksChange],
  );

  const slashItems = slashState ? filterSlashCommands(slashState.query) : [];

  const executeSlashCommand = useCallback(
    (item: SlashCommandItem) => {
      if (!slashState) return;
      const targetId = slashState.blockId;
      const el = blockRefs.current.get(targetId);
      if (el) {
        el.innerHTML = '';
      }
      setSlashState(null);

      if (item.action === 'ai-draft') {
        updateBlock(targetId, { content: '' });
        setDiagramAnchorId(null);
        setAiDraftAnchorId(targetId);
        return;
      }

      if (item.action === 'ai-diagram') {
        updateBlock(targetId, { content: '' });
        setAiDraftAnchorId(null);
        setDiagramAnchorId(targetId);
        return;
      }

      if (item.action === 'image-modal') {
        updateBlock(targetId, { content: '' });
        setImageModalState({
          open: true,
          targetBlockId: targetId,
          mode: 'replace',
          initialUrl: '',
          initialCaption: '',
          initialAlignment: 'center',
        });
        return;
      }

      if (!item.blockType) return;

      const list = blocksRef.current;
      const idx = list.findIndex((b) => b.id === targetId);
      if (idx === -1) return;

      const replacement = createBlock(item.blockType, { id: targetId, content: '' });
      const next = [...list];
      next[idx] = replacement;

      if (item.blockType === 'divider' || item.blockType === 'table') {
        const trailing = createBlock('paragraph');
        next.splice(idx + 1, 0, trailing);
        onBlocksChange(next);
        if (item.blockType === 'divider') {
          requestAnimationFrame(() => focusElementAt(blockRefs.current.get(trailing.id) ?? null, 'start'));
        }
        return;
      }

      onBlocksChange(next);
      requestAnimationFrame(() => {
        focusElementAt(blockRefs.current.get(targetId) ?? null, 'start');
      });
    },
    [slashState, onBlocksChange, updateBlock],
  );

  const handleRawInput = useCallback(
    (block: DocumentBlock, rawText: string, el: HTMLDivElement) => {
      // Check slash command menu trigger
      if (block.type !== 'code' && rawText.startsWith('/')) {
        const query = rawText.slice(1);
        if (!query.includes(' ') || query.length <= 16) {
          const rect = el.getBoundingClientRect();
          setSlashState((prev) => ({
            blockId: block.id,
            query,
            position: { top: rect.bottom + 6, anchorTop: rect.top, left: rect.left },
            selectedIndex: prev && prev.blockId === block.id ? 0 : 0,
          }));
          return;
        }
      }

      if (slashState && slashState.blockId === block.id) {
        setSlashState(null);
      }

      // Check inline markdown shortcuts
      if (block.type === 'paragraph') {
        const shortcut = detectMarkdownShortcut(rawText);
        if (shortcut) {
          if (shortcut.type === 'divider') {
            const list = blocksRef.current;
            const idx = list.findIndex((b) => b.id === block.id);
            if (idx !== -1) {
              const trailing = createBlock('paragraph');
              const next = [...list];
              next[idx] = createBlock('divider', { id: block.id });
              next.splice(idx + 1, 0, trailing);
              onBlocksChange(next);
              requestAnimationFrame(() =>
                focusElementAt(blockRefs.current.get(trailing.id) ?? null, 'start'),
              );
            }
            return;
          }

          el.innerHTML = escapeHtml(shortcut.remainder);
          updateBlock(block.id, { type: shortcut.type, content: escapeHtml(shortcut.remainder), checked: false });
          requestAnimationFrame(() => focusElementAt(el, 'end'));
        }
      }
    },
    [slashState, onBlocksChange, updateBlock],
  );

  const handleBlockKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>, block: DocumentBlock, index: number) => {
      // Slash menu keyboard navigation
      if (slashState && slashState.blockId === block.id) {
        const filtered = filterSlashCommands(slashState.query);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSlashState((prev) =>
            prev ? { ...prev, selectedIndex: (prev.selectedIndex + 1) % Math.max(1, filtered.length) } : null,
          );
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSlashState((prev) =>
            prev
              ? {
                  ...prev,
                  selectedIndex:
                    (prev.selectedIndex - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length),
                }
              : null,
          );
          return;
        }
        if (e.key === 'Enter') {
          if (filtered.length > 0) {
            e.preventDefault();
            executeSlashCommand(filtered[Math.min(slashState.selectedIndex, filtered.length - 1)]);
            return;
          }
          setSlashState(null);
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          setSlashState(null);
          return;
        }
      }

      // Formatting shortcuts
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        window.document.execCommand('bold');
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        window.document.execCommand('italic');
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        window.document.execCommand('underline');
        return;
      }

      // Enter creates a new block below
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const plain = (e.currentTarget.textContent ?? '').trim();
        const isListLike =
          block.type === 'bullet' || block.type === 'numbered' || block.type === 'checklist';

        if (isListLike && plain === '') {
          updateBlock(block.id, { type: 'paragraph', content: '' });
          return;
        }

        const nextType: BlockType = isListLike ? block.type : 'paragraph';
        const nextBlock = createBlock(nextType);
        insertBlocksAfter(block.id, [nextBlock], nextBlock.id);
        return;
      }

      // Backspace on empty block reverts or removes
      if (e.key === 'Backspace') {
        const plain = e.currentTarget.textContent ?? '';
        if (plain === '') {
          e.preventDefault();
          if (block.type !== 'paragraph') {
            updateBlock(block.id, { type: 'paragraph', content: '' });
            return;
          }
          if (blocksRef.current.length > 1) {
            deleteBlock(block.id, true);
          }
        }
        return;
      }

      // Quick Up/Down navigation across blocks
      if (e.key === 'ArrowUp' && index > 0) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && sel.getRangeAt(0).startOffset === 0) {
          const prev = blocksRef.current[index - 1];
          const prevEl = prev ? blockRefs.current.get(prev.id) : null;
          if (prevEl) {
            e.preventDefault();
            focusElementAt(prevEl, 'end');
          }
        }
      }
      if (e.key === 'ArrowDown' && index < blocksRef.current.length - 1) {
        const sel = window.getSelection();
        const len = e.currentTarget.textContent?.length ?? 0;
        if (sel && sel.rangeCount > 0 && sel.getRangeAt(0).endOffset >= len) {
          const next = blocksRef.current[index + 1];
          const nextEl = next ? blockRefs.current.get(next.id) : null;
          if (nextEl) {
            e.preventDefault();
            focusElementAt(nextEl, 'start');
          }
        }
      }
    },
    [slashState, executeSlashCommand, updateBlock, insertBlocksAfter, deleteBlock],
  );

  // Floating toolbar inline formatting handler
  const handleToolbarFormat = useCallback(
    (command: 'bold' | 'italic' | 'underline' | 'strikeThrough' | 'code') => {
      if (!selectionState) return;
      const el = blockRefs.current.get(selectionState.blockId);
      if (!el) return;

      if (command === 'code') {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;
        const range = sel.getRangeAt(0);
        const text = range.toString();
        if (!text) return;
        window.document.execCommand('insertHTML', false, `<code>${escapeHtml(text)}</code>`);
      } else {
        window.document.execCommand(command, false);
      }
      updateBlock(selectionState.blockId, { content: el.innerHTML });
      setTimeout(updateSelectionToolbar, 10);
    },
    [selectionState, updateBlock, updateSelectionToolbar],
  );

  const handleReplaceSelection = useCallback(
    (newText: string) => {
      if (!selectionState) return;
      const targetId = selectionState.blockId;
      const el = blockRefs.current.get(targetId);
      const saved = savedOffsetsRef.current;

      if (el && saved && saved.blockId === targetId) {
        const range = setRangeByOffsets(el, saved.start, saved.end);
        if (range) {
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
          range.deleteContents();
          const textNode = window.document.createTextNode(newText.trim());
          range.insertNode(textNode);
          sel?.collapseToEnd();
          updateBlock(targetId, { content: el.innerHTML });
          setSelectionState(null);
          return;
        }
      }

      // Fallback: replace matching plain substring or whole block content
      const block = blocksRef.current.find((b) => b.id === targetId);
      if (block) {
        const safeText = escapeHtml(newText.trim());
        const nextContent = block.content.includes(escapeHtml(selectionState.selectedText))
          ? block.content.replace(escapeHtml(selectionState.selectedText), safeText)
          : safeText;
        updateBlock(targetId, { content: nextContent });
      }
      setSelectionState(null);
    },
    [selectionState, updateBlock],
  );

  const handleInsertAiBelow = useCallback(
    (newText: string) => {
      if (!selectionState) return;
      const parsed = parseDraftTextToBlocks(newText);
      const blocksToInsert =
        parsed.length > 0 ? parsed : [createBlock('paragraph', { content: escapeHtml(newText.trim()) })];
      insertBlocksAfter(selectionState.blockId, blocksToInsert, blocksToInsert[0]?.id);
      setSelectionState(null);
    },
    [selectionState, insertBlocksAfter],
  );

  const handleInsertDraft = useCallback(
    (anchorId: string, draftText: string) => {
      const parsed = parseDraftTextToBlocks(draftText);
      if (parsed.length === 0) {
        setAiDraftAnchorId(null);
        return;
      }
      const list = blocksRef.current;
      const idx = list.findIndex((b) => b.id === anchorId);
      if (idx === -1) {
        onBlocksChange([...list, ...parsed]);
      } else {
        const isEmptyAnchor = !list[idx].content.trim();
        const next = isEmptyAnchor
          ? [...list.slice(0, idx), ...parsed, ...list.slice(idx + 1)]
          : [...list.slice(0, idx + 1), ...parsed, ...list.slice(idx + 1)];
        onBlocksChange(next);
      }
      setAiDraftAnchorId(null);
      requestAnimationFrame(() => focusElementAt(blockRefs.current.get(parsed[0].id) ?? null, 'end'));
    },
    [onBlocksChange],
  );

  const handleImageModalInsert = useCallback(
    (payload: {
      imageUrl: string;
      imageCaption: string;
      imageAlt: string;
      imageAlignment: ImageAlignment;
    }) => {
      const targetId = imageModalState.targetBlockId;
      if (imageModalState.mode === 'replace' && targetId) {
        const list = blocksRef.current;
        const idx = list.findIndex((b) => b.id === targetId);
        if (idx !== -1) {
          const next = [...list];
          next[idx] = createBlock('image', { id: targetId, ...payload });
          if (idx === next.length - 1) {
            next.push(createBlock('paragraph'));
          }
          onBlocksChange(next);
          return;
        }
      }
      const imgBlock = createBlock('image', payload);
      const trailing = createBlock('paragraph');
      const anchorId = targetId ?? blocksRef.current[blocksRef.current.length - 1]?.id ?? '';
      insertBlocksAfter(anchorId, [imgBlock, trailing]);
    },
    [imageModalState, onBlocksChange, insertBlocksAfter],
  );

  const handleInsertDiagram = useCallback(
    (anchorId: string, payload: { svg: string; title: string }) => {
      const diagramBlock = createBlock('diagram', {
        diagramSvg: payload.svg,
        diagramTitle: payload.title,
      });
      const trailing = createBlock('paragraph');
      const list = blocksRef.current;
      const idx = list.findIndex((b) => b.id === anchorId);
      if (idx === -1) {
        onBlocksChange([...list, diagramBlock, trailing]);
      } else {
        const isEmptyAnchor = !list[idx].content.trim();
        const next = isEmptyAnchor
          ? [...list.slice(0, idx), diagramBlock, trailing, ...list.slice(idx + 1)]
          : [...list.slice(0, idx + 1), diagramBlock, trailing, ...list.slice(idx + 1)];
        onBlocksChange(next);
      }
      setDiagramAnchorId(null);
    },
    [onBlocksChange],
  );

  const vibeDef = getVibeDefinition(doc.vibe ?? 'default');
  const themeClass =
    typography === 'serif'
      ? 'doc-theme-serif'
      : typography === 'mono'
        ? 'doc-theme-mono'
        : 'doc-theme-sans';

  const containerClass =
    viewMode === 'page'
      ? `mx-auto my-0 w-full max-w-[816px] min-h-full rounded-none bg-white px-5 pt-6 pb-28 transition-all duration-150 sm:my-9 sm:min-h-[calc(100vh-112px)] sm:rounded-xl sm:px-16 sm:py-16 sm:vellum-paper-shadow dark:bg-[#0A0A0B] sm:dark:bg-[#121215] ${vibeDef.containerClass}`
      : `mx-auto w-full max-w-[900px] min-h-full px-5 pt-6 pb-28 transition-all duration-150 sm:min-h-[calc(100vh-56px)] sm:px-12 sm:py-14 ${vibeDef.containerClass}`;

  const activeToolbarBlockType =
    doc.blocks.find((b) => b.id === selectionState?.blockId)?.type ?? 'paragraph';

  const zenProps = (blockId: string) => ({
    'data-zen-active': activeBlockId === blockId ? 'true' : 'false',
    'data-outline-id': blockId,
    onFocusCapture: () => setActiveBlockId(blockId),
    onMouseDownCapture: () => setActiveBlockId(blockId),
  });

  const renderDeleteBlockBtn = (blockId: string, label: string, insideClassName = 'right-0 top-1') => {
    const isActiveBlock = activeBlockId === blockId;
    return (
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation();
          deleteBlock(blockId);
        }}
        aria-label={label}
        title="Delete block"
        data-testid="delete-block-btn"
        className={`no-print absolute flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 transition-opacity hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30 dark:text-zinc-500 dark:hover:bg-red-500/20 dark:hover:text-red-400 ${
          isActiveBlock
            ? 'opacity-70 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
            : 'opacity-0 pointer-events-none sm:pointer-events-auto sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
        } ${insideClassName}`}
      >
        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
      </button>
    );
  };

  return (
    <main
      ref={mainRef}
      className={`print-reset-scroll flex-1 overflow-y-auto overscroll-y-contain transition-colors duration-150 ${
        viewMode === 'page'
          ? 'obsidian-stage bg-white px-0 sm:bg-zinc-100/90 sm:px-6 dark:bg-[#0A0A0B]'
          : 'obsidian-stage bg-white dark:bg-[#0A0A0B]'
      }`}
    >
      <article
        className={`print-paper ${containerClass} ${themeClass} ${zenMode ? 'zen-mode' : ''}`}
        data-view-mode={viewMode}
        data-zen-mode={zenMode ? 'true' : 'false'}
      >
        {/* Document Title */}
        <textarea
          ref={titleRef}
          rows={1}
          value={doc.title}
          onChange={(e) => onTitleChange(e.target.value)}
          onFocus={() => setActiveBlockId('__title__')}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              const first = doc.blocks[0];
              if (first) focusElementAt(blockRefs.current.get(first.id) ?? null, 'start');
            }
          }}
          placeholder="Untitled Document"
          aria-label="Document heading"
          className={`zen-block mb-6 block w-full resize-none overflow-hidden bg-transparent text-[clamp(1.85rem,3.6vw,2.5rem)] font-bold leading-[1.15] tracking-[-0.03em] text-zinc-950 placeholder:text-zinc-300 focus:outline-none dark:text-zinc-50 dark:placeholder:text-zinc-600 ${vibeDef.titleClass}`}
          data-zen-active={activeBlockId === '__title__' ? 'true' : 'false'}
        />

        {/* Blocks */}
        <div className="space-y-3" data-testid="editor-blocks">
          {doc.blocks.map((block, index) => {
            const isDraftAnchor = aiDraftAnchorId === block.id;
            const isDiagramAnchor = diagramAnchorId === block.id;

            if (block.type === 'divider') {
              return (
                <div key={block.id} {...zenProps(block.id)} className="zen-block group relative py-3">
                  <hr className="border-t border-zinc-200 dark:border-zinc-800" />
                  <button
                    type="button"
                    onClick={() => deleteBlock(block.id)}
                    aria-label="Remove divider"
                    title="Delete divider"
                    data-testid="delete-block-btn"
                    className={`no-print absolute right-0 top-1/2 -translate-y-1/2 rounded-md bg-white p-1 text-zinc-400 shadow-xs transition-opacity hover:text-red-600 dark:bg-zinc-900 dark:hover:text-red-400 ${
                      activeBlockId === block.id
                        ? 'opacity-85 sm:opacity-0 sm:group-hover:opacity-100'
                        : 'opacity-0 sm:group-hover:opacity-100'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            }

            if (block.type === 'image') {
              return (
                <div key={block.id} {...zenProps(block.id)} className="zen-block">
                  <SmartImageBlock
                    block={block}
                    onUpdate={(patch) => updateBlock(block.id, patch)}
                    onDelete={() => deleteBlock(block.id)}
                    onReplace={() =>
                      setImageModalState({
                        open: true,
                        targetBlockId: block.id,
                        mode: 'replace',
                        initialUrl: block.imageUrl ?? '',
                        initialCaption: block.imageCaption ?? '',
                        initialAlignment: block.imageAlignment ?? 'center',
                      })
                    }
                  />
                </div>
              );
            }

            if (block.type === 'table') {
              return (
                <div key={block.id} {...zenProps(block.id)} className="zen-block">
                  <TableBlock
                    block={block}
                    onUpdate={(patch) => updateBlock(block.id, patch)}
                    onDelete={() => deleteBlock(block.id)}
                  />
                </div>
              );
            }

            if (block.type === 'toggle') {
              return (
                <div key={block.id} {...zenProps(block.id)} className="zen-block">
                  <ToggleBlock
                    block={block}
                    registerRef={registerRef}
                    onUpdate={(patch) => updateBlock(block.id, patch)}
                    onDelete={() => deleteBlock(block.id)}
                    onBodyKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                  />
                </div>
              );
            }

            if (block.type === 'diagram') {
              return (
                <div key={block.id} {...zenProps(block.id)} className="zen-block">
                  <DiagramBlock
                    block={block}
                    documentTitle={doc.title}
                    onUpdate={(patch) => updateBlock(block.id, patch)}
                    onDelete={() => deleteBlock(block.id)}
                  />
                </div>
              );
            }

            if (block.type === 'code') {
              const isCopied = copiedCodeId === block.id;
              return (
                <div
                  key={block.id}
                  {...zenProps(block.id)}
                  className="zen-block group relative my-5 overflow-hidden rounded-xl border border-black/8 bg-zinc-50 dark:border-white/10 dark:bg-zinc-900/90"
                  data-testid="code-block"
                >
                  <div className="no-print flex items-center justify-between border-b border-zinc-200/70 px-3 py-1.5 dark:border-zinc-800">
                    <div className="relative inline-flex items-center">
                      <select
                        value={block.language ?? 'typescript'}
                        onChange={(e) => updateBlock(block.id, { language: e.target.value })}
                        aria-label="Code language"
                        className="cursor-pointer appearance-none bg-transparent pr-4 font-mono text-[11px] font-medium text-zinc-500 transition-colors hover:text-zinc-800 focus:outline-none dark:text-zinc-400 dark:hover:text-zinc-200"
                      >
                        <option value="typescript">typescript</option>
                        <option value="javascript">javascript</option>
                        <option value="python">python</option>
                        <option value="html">html</option>
                        <option value="css">css</option>
                        <option value="json">json</option>
                        <option value="bash">bash</option>
                        <option value="sql">sql</option>
                        <option value="text">plain text</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-zinc-400" strokeWidth={2} />
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(block.content).catch(() => undefined);
                          setCopiedCodeId(block.id);
                          setTimeout(() => setCopiedCodeId(null), 1600);
                        }}
                        aria-label="Copy code"
                        className="flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        {isCopied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        <span>{isCopied ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBlock(block.id)}
                        aria-label="Delete code block"
                        className="rounded-md p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/20 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={block.content}
                    onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Tab') {
                        e.preventDefault();
                        const target = e.currentTarget;
                        const start = target.selectionStart;
                        const end = target.selectionEnd;
                        const nextVal = `${block.content.slice(0, start)}  ${block.content.slice(end)}`;
                        updateBlock(block.id, { content: nextVal });
                        requestAnimationFrame(() => {
                          target.selectionStart = target.selectionEnd = start + 2;
                        });
                      }
                    }}
                    rows={Math.max(2, block.content.split('\n').length)}
                    wrap="off"
                    spellCheck={false}
                    aria-label="Code block editor"
                    placeholder="// Write code here…"
                    className="block w-full resize-none overflow-x-auto whitespace-pre bg-transparent px-4 py-3.5 font-mono text-[12.5px] leading-[1.65] text-zinc-800 placeholder:text-zinc-400 focus:outline-none sm:text-[13px] dark:text-zinc-200 dark:placeholder:text-zinc-600"
                  />
                </div>
              );
            }

            if (block.type === 'callout') {
              const tone = block.calloutTone ?? 'note';
              const meta = CALLOUT_META[tone];
              const Icon = meta.icon;
              return (
                <div key={block.id} {...zenProps(block.id)} className="zen-block">
                  <aside
                    className={`vellum-callout group relative my-5 rounded-xl border px-4 py-3.5 transition-colors ${
                      vibeDef.calloutAccentClass || meta.className
                    }`}
                    data-testid="callout-block"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Icon className={`h-4 w-4 shrink-0 ${meta.iconClass}`} strokeWidth={1.9} />
                        <div className="relative inline-flex items-center">
                          <select
                            value={tone}
                            onChange={(e) => updateBlock(block.id, { calloutTone: e.target.value as CalloutTone })}
                            aria-label="Callout style"
                            style={{ fieldSizing: 'content' } as React.CSSProperties}
                            className={`cursor-pointer appearance-none bg-transparent pr-4 text-xs font-semibold focus:outline-none ${meta.iconClass}`}
                          >
                            <option value="note">Note</option>
                            <option value="tip">Tip</option>
                            <option value="warning">Warning</option>
                            <option value="important">Important</option>
                          </select>
                          <ChevronDown className={`pointer-events-none absolute right-0 h-3 w-3 opacity-70 ${meta.iconClass}`} strokeWidth={2.2} />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteBlock(block.id)}
                        aria-label="Delete callout box"
                        className="no-print rounded-md p-1 text-zinc-400 opacity-75 transition-opacity hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <EditableRichText
                      blockId={block.id}
                      html={block.content}
                      placeholder="Write a helpful note, insight, or caveat…"
                      ariaLabel="Callout content"
                      registerRef={registerRef}
                      onChange={(html) => updateBlock(block.id, { content: html })}
                      onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                      className="text-[14.5px] leading-[1.65] text-zinc-800 dark:text-zinc-200"
                    />
                  </aside>
                </div>
              );
            }

            if (block.type === 'checklist') {
              const checked = Boolean(block.checked);
              return (
                <div
                  key={block.id}
                  {...zenProps(block.id)}
                  className="zen-block group relative flex items-start gap-2.5 py-0.5 pr-7 sm:pr-0"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={checked ? 'Mark item incomplete' : 'Mark item complete'}
                    onClick={() => updateBlock(block.id, { checked: !checked })}
                    className={`mt-[5px] flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-[5px] border transition-colors ${
                      checked
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-zinc-300 bg-white hover:border-blue-500 dark:border-zinc-600 dark:bg-zinc-900'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" strokeWidth={2.75} />}
                  </button>
                  <EditableRichText
                    blockId={block.id}
                    html={block.content}
                    placeholder="To-do item…"
                    ariaLabel="Checklist item"
                    registerRef={registerRef}
                    onChange={(html) => updateBlock(block.id, { content: html })}
                    onInputRaw={(raw, el) => handleRawInput(block, raw, el)}
                    onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                    className={`flex-1 text-[15.5px] leading-[1.68] transition-colors ${
                      checked
                        ? 'text-zinc-400 line-through dark:text-zinc-500'
                        : 'text-zinc-800 dark:text-zinc-200'
                    }`}
                  />
                  {renderDeleteBlockBtn(block.id, 'Delete checklist item', 'right-0 top-1 sm:-right-8')}
                </div>
              );
            }

            if (block.type === 'bullet') {
              return (
                <div
                  key={block.id}
                  {...zenProps(block.id)}
                  className="zen-block group relative flex items-start gap-3 py-0.5 pl-2 pr-7 sm:pr-0"
                >
                  <span
                    aria-hidden="true"
                    className="mt-[11px] h-[5px] w-[5px] shrink-0 rounded-full bg-zinc-400 dark:bg-zinc-500"
                  />
                  <EditableRichText
                    blockId={block.id}
                    html={block.content}
                    placeholder="List item…"
                    ariaLabel="Bullet list item"
                    registerRef={registerRef}
                    onChange={(html) => updateBlock(block.id, { content: html })}
                    onInputRaw={(raw, el) => handleRawInput(block, raw, el)}
                    onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                    className="flex-1 text-[15.5px] leading-[1.68] text-zinc-800 dark:text-zinc-200"
                  />
                  {renderDeleteBlockBtn(block.id, 'Delete list item', 'right-0 top-1 sm:-right-8')}
                </div>
              );
            }

            if (block.type === 'numbered') {
              const num = getNumberedIndex(doc.blocks, index);
              return (
                <div
                  key={block.id}
                  {...zenProps(block.id)}
                  className="zen-block group relative flex items-start gap-2.5 py-0.5 pl-1.5 pr-7 sm:pr-0"
                >
                  <span
                    aria-hidden="true"
                    className="mt-[1px] min-w-[20px] shrink-0 text-right text-[14.5px] font-medium text-zinc-400 tabular-nums dark:text-zinc-500"
                  >
                    {num}.
                  </span>
                  <EditableRichText
                    blockId={block.id}
                    html={block.content}
                    placeholder="List item…"
                    ariaLabel={`Numbered list item ${num}`}
                    registerRef={registerRef}
                    onChange={(html) => updateBlock(block.id, { content: html })}
                    onInputRaw={(raw, el) => handleRawInput(block, raw, el)}
                    onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                    className="flex-1 text-[15.5px] leading-[1.68] text-zinc-800 dark:text-zinc-200"
                  />
                  {renderDeleteBlockBtn(block.id, 'Delete list item', 'right-0 top-1 sm:-right-8')}
                </div>
              );
            }

            if (block.type === 'blockquote') {
              return (
                <blockquote
                  key={block.id}
                  {...zenProps(block.id)}
                  className="zen-block group relative my-5 rounded-xl bg-zinc-50/80 px-6 py-4 pr-10 sm:pr-6 dark:bg-white/[0.03]"
                >
                  <EditableRichText
                    blockId={block.id}
                    html={block.content}
                    placeholder="Quote or citation…"
                    ariaLabel="Blockquote"
                    registerRef={registerRef}
                    onChange={(html) => updateBlock(block.id, { content: html })}
                    onInputRaw={(raw, el) => handleRawInput(block, raw, el)}
                    onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                    className={getBlockTypographyClass('blockquote')}
                  />
                  {renderDeleteBlockBtn(block.id, 'Delete quote block', 'right-2 top-2')}
                </blockquote>
              );
            }

            const spacingClass =
              block.type === 'heading1'
                ? 'pt-5 pb-1'
                : block.type === 'heading2'
                  ? 'pt-4 pb-0.5'
                  : block.type === 'heading3'
                    ? 'pt-3 pb-0.5'
                    : '';

            const placeholderText =
              block.type === 'heading1'
                ? 'Heading 1'
                : block.type === 'heading2'
                  ? 'Heading 2'
                  : block.type === 'heading3'
                    ? 'Heading 3'
                    : index === doc.blocks.length - 1
                      ? "Start writing, or type '/' for commands…"
                      : '';

            const isHighlighted = highlightedBlockId === block.id;

            return (
              <div
                key={block.id}
                {...zenProps(block.id)}
                className={`zen-block group relative rounded-md pr-7 transition-colors sm:pr-0 ${spacingClass} ${
                  isHighlighted ? 'animate-heading-flash' : ''
                }`}
              >
                {isDraftAnchor ? (
                  <AiDraftBar
                    documentTitle={doc.title}
                    contextSnippet={getDocumentContextSnippet(doc.blocks, block.id)}
                    onInsertDraft={(text) => handleInsertDraft(block.id, text)}
                    onCancel={() => {
                      setAiDraftAnchorId(null);
                      requestAnimationFrame(() =>
                        focusElementAt(blockRefs.current.get(block.id) ?? null, 'start'),
                      );
                    }}
                  />
                ) : isDiagramAnchor ? (
                  <DiagramPromptBar
                    documentTitle={doc.title}
                    onInsertDiagram={(payload) => handleInsertDiagram(block.id, payload)}
                    onCancel={() => {
                      setDiagramAnchorId(null);
                      requestAnimationFrame(() =>
                        focusElementAt(blockRefs.current.get(block.id) ?? null, 'start'),
                      );
                    }}
                  />
                ) : (
                  <>
                    <EditableRichText
                      blockId={block.id}
                      html={block.content}
                      placeholder={placeholderText}
                      ariaLabel={
                        block.type === 'paragraph'
                          ? 'Document paragraph'
                          : `${block.type} text`
                      }
                      registerRef={registerRef}
                      onChange={(html) => updateBlock(block.id, { content: html })}
                      onInputRaw={(raw, el) => handleRawInput(block, raw, el)}
                      onKeyDown={(e) => handleBlockKeyDown(e, block, index)}
                      className={getBlockTypographyClass(block.type)}
                    />
                    {renderDeleteBlockBtn(
                      block.id,
                      block.type === 'paragraph' ? 'Delete block' : `Delete ${block.type} block`,
                      'right-0 top-1 sm:-right-8',
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Clickable bottom breathing area to quickly add a new line */}
        <div
          className="no-print mt-8 flex min-h-[140px] flex-col items-start pt-4"
          onClick={(e) => {
            if (e.target !== e.currentTarget) return;
            const last = doc.blocks[doc.blocks.length - 1];
            if (last && last.type === 'paragraph' && !last.content.trim()) {
              focusElementAt(blockRefs.current.get(last.id) ?? null, 'start');
            } else {
              const p = createBlock('paragraph');
              onBlocksChange([...doc.blocks, p]);
              requestAnimationFrame(() => focusElementAt(blockRefs.current.get(p.id) ?? null, 'start'));
            }
          }}
        >
          <button
            type="button"
            onClick={() => {
              const p = createBlock('paragraph');
              onBlocksChange([...doc.blocks, p]);
              requestAnimationFrame(() => {
                const el = blockRefs.current.get(p.id);
                if (el) {
                  focusElementAt(el, 'start');
                  const rect = el.getBoundingClientRect();
                  setSlashState({
                    blockId: p.id,
                    query: '',
                    position: { top: rect.bottom + 8, anchorTop: rect.top, left: rect.left },
                    selectedIndex: 0,
                  });
                }
              });
            }}
            className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-200"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Insert block</span>
          </button>
        </div>
      </article>

      {/* Slash Command Floating Palette */}
      {slashState && (
        <SlashCommandMenu
          items={slashItems}
          selectedIndex={slashState.selectedIndex}
          position={slashState.position}
          query={slashState.query}
          onSelect={executeSlashCommand}
          onHoverIndex={(idx) => setSlashState((prev) => (prev ? { ...prev, selectedIndex: idx } : null))}
          onClose={() => setSlashState(null)}
        />
      )}

      {/* Floating Selection Toolbar + Ask AI */}
      {selectionState && (
        <FloatingToolbar
          selection={selectionState}
          documentTitle={doc.title}
          currentBlockType={activeToolbarBlockType}
          onFormat={handleToolbarFormat}
          onConvertBlock={(type) => {
            updateBlock(selectionState.blockId, { type });
            setSelectionState(null);
          }}
          onReplaceSelection={handleReplaceSelection}
          onInsertBelow={handleInsertAiBelow}
          onDismiss={() => setSelectionState(null)}
        />
      )}

      {/* Smart Image Insert / Replace Modal */}
      <ImageInsertModal
        open={imageModalState.open}
        initialUrl={imageModalState.initialUrl}
        initialCaption={imageModalState.initialCaption}
        initialAlignment={imageModalState.initialAlignment}
        onClose={() => setImageModalState((prev) => ({ ...prev, open: false }))}
        onInsert={handleImageModalInsert}
      />
    </main>
  );
}
