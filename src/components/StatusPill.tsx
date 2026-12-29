import { memo } from 'react';
import type { DocumentStats } from '../types/editor';

interface StatusPillProps {
  stats: DocumentStats;
  isTyping: boolean;
  zenMode: boolean;
}

export const StatusPill = memo(function StatusPill({ stats, isTyping, zenMode }: StatusPillProps) {
  return (
    <div
      data-testid="doc-stats"
      role="status"
      aria-live="polite"
      className={`no-print fixed right-4 bottom-3.5 z-20 hidden items-center gap-2 rounded-full border border-black/8 bg-white/88 px-3 py-1 text-[11px] font-medium text-zinc-600 shadow-[0_6px_24px_-8px_rgba(0,0,0,0.16)] backdrop-blur-xl transition-opacity duration-150 md:flex dark:border-white/10 dark:bg-[#141418]/88 dark:text-zinc-300 dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.75)] ${
        isTyping ? 'opacity-40 hover:opacity-100' : zenMode ? 'opacity-60 hover:opacity-100' : 'opacity-100'
      }`}
    >
      <span className="tabular-nums">
        {stats.words}
        <span className="sm:hidden"> w</span>
        <span className="hidden sm:inline"> {stats.words === 1 ? 'word' : 'words'}</span>
      </span>
      <span className="hidden text-zinc-300 sm:inline dark:text-zinc-600" aria-hidden="true">
        ·
      </span>
      <span className="hidden tabular-nums sm:inline">{stats.readingTimeLabel}</span>
      <span className="text-zinc-300 dark:text-zinc-600" aria-hidden="true">
        ·
      </span>
      <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200">
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full transition-colors ${
            isTyping
              ? 'bg-amber-400'
              : 'animate-saved-pulse bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]'
          }`}
        />
        <span className="hidden sm:inline">{isTyping ? 'Saving…' : 'Saved locally'}</span>
        <span className="sm:hidden">{isTyping ? 'Saving' : 'Saved'}</span>
      </span>
    </div>
  );
});
