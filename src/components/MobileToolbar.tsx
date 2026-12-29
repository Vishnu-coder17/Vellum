import { useEffect, useState } from 'react';
import {
  Bold,
  CheckSquare,
  Heading2,
  Italic,
  Plus,
  Redo2,
  Undo2,
} from 'lucide-react';
import type { DocumentStats } from '../types/editor';

interface MobileToolbarProps {
  stats: DocumentStats;
  isTyping: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onFormat: (command: 'bold' | 'italic') => void;
  onToggleHeading: () => void;
  onToggleChecklist: () => void;
  onInsertBlock: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

/**
 * Tactile quick-formatting & insert dock for phones/tablets (< md).
 * Tracks window.visualViewport so it floats right above virtual keyboards
 * while keeping writing actions one tap away without cluttering the top bar.
 */
export function MobileToolbar({
  stats,
  isTyping,
  canUndo,
  canRedo,
  onFormat,
  onToggleHeading,
  onToggleChecklist,
  onInsertBlock,
  onUndo,
  onRedo,
}: MobileToolbarProps) {
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(offset > 4 ? Math.round(offset) : 0);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  const keepFocus = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
  };

  return (
    <div
      data-testid="mobile-toolbar"
      role="toolbar"
      aria-label="Quick formatting tools"
      style={
        keyboardOffset > 0
          ? { bottom: `${keyboardOffset}px` }
          : undefined
      }
      className={`no-print fixed inset-x-0 z-30 flex items-center justify-between gap-1 border-t border-black/8 bg-white/95 px-2 pt-1.5 backdrop-blur-xl md:hidden dark:border-white/10 dark:bg-[#0F0F12]/95 ${
        keyboardOffset > 0
          ? 'pb-1.5'
          : 'bottom-0 pb-[max(0.45rem,env(safe-area-inset-bottom))]'
      }`}
    >
      <div className="flex items-center gap-0.5 overflow-x-auto">
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={onInsertBlock}
          aria-label="Insert block"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </button>

        <div className="mx-1 h-4 w-px shrink-0 bg-black/10 dark:bg-white/10" aria-hidden="true" />

        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => onFormat('bold')}
          aria-label="Bold"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-black/[0.05] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
        >
          <Bold className="h-[17px] w-[17px]" strokeWidth={2.2} />
        </button>
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => onFormat('italic')}
          aria-label="Italic"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-black/[0.05] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
        >
          <Italic className="h-[17px] w-[17px]" strokeWidth={2.1} />
        </button>
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={onToggleHeading}
          aria-label="Toggle heading"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-black/[0.05] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
        >
          <Heading2 className="h-[17px] w-[17px]" strokeWidth={2} />
        </button>
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={onToggleChecklist}
          aria-label="Toggle checklist"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-black/[0.05] dark:text-zinc-200 dark:hover:bg-white/[0.08]"
        >
          <CheckSquare className="h-[16px] w-[16px]" strokeWidth={1.95} />
        </button>

        <div className="mx-1 h-4 w-px shrink-0 bg-black/10 dark:bg-white/10" aria-hidden="true" />

        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-black/[0.05] disabled:opacity-30 dark:text-zinc-200 dark:hover:bg-white/[0.08]"
        >
          <Undo2 className="h-[16px] w-[16px]" strokeWidth={2} />
        </button>
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="Redo"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-black/[0.05] disabled:opacity-30 dark:text-zinc-200 dark:hover:bg-white/[0.08]"
        >
          <Redo2 className="h-[16px] w-[16px]" strokeWidth={2} />
        </button>
      </div>

      {/* Quiet inline word counter & saved indicator — zero overlap with prose */}
      <div
        className="flex shrink-0 items-center gap-1.5 pr-1.5 text-[11px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400"
        aria-live="polite"
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full transition-colors ${
            isTyping
              ? 'bg-amber-400'
              : 'animate-saved-pulse bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.6)]'
          }`}
        />
        <span>{stats.words}w</span>
      </div>
    </div>
  );
}
