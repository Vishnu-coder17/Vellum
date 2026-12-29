import { memo } from 'react';
import { ChevronRight, Trash2 } from 'lucide-react';
import type { DocumentBlock } from '../types/editor';
import { EditableRichText } from './EditableRichText';

interface ToggleBlockProps {
  block: DocumentBlock;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
  onUpdate: (patch: Partial<DocumentBlock>) => void;
  onDelete: () => void;
  onBodyKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
}

export const ToggleBlock = memo(function ToggleBlock({
  block,
  registerRef,
  onUpdate,
  onDelete,
  onBodyKeyDown,
}: ToggleBlockProps) {
  const isOpen = block.toggleOpen ?? true;

  return (
    <div
      data-testid="toggle-block"
      className="group my-3 rounded-xl border border-zinc-200/80 bg-zinc-50/60 transition-colors dark:border-zinc-800 dark:bg-zinc-900/45"
    >
      <div className="flex items-center gap-2 px-3 py-2.5">
        <button
          type="button"
          onClick={() => onUpdate({ toggleOpen: !isOpen })}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Collapse toggle section' : 'Expand toggle section'}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <ChevronRight
            className={`h-4 w-4 transition-transform duration-150 ${isOpen ? 'rotate-90' : ''}`}
            strokeWidth={2}
          />
        </button>

        <input
          type="text"
          value={block.toggleTitle ?? ''}
          onChange={(e) => onUpdate({ toggleTitle: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !isOpen) {
              e.preventDefault();
              onUpdate({ toggleOpen: true });
            }
          }}
          placeholder="Toggle heading or question…"
          aria-label="Toggle heading"
          className="min-w-0 flex-1 bg-transparent text-[14.5px] font-semibold text-zinc-900 placeholder:font-normal placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />

        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete toggle block"
          className="no-print shrink-0 rounded-md p-1 text-zinc-400 opacity-75 transition-opacity hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 dark:hover:bg-red-500/20 dark:hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-zinc-200/60 px-4 py-3 pl-11 dark:border-zinc-800/80">
          <EditableRichText
            blockId={block.id}
            html={block.content}
            placeholder="Write the hidden answer, study note, or details…"
            ariaLabel="Toggle body content"
            registerRef={registerRef}
            onChange={(html) => onUpdate({ content: html })}
            onKeyDown={onBodyKeyDown}
            className="text-[14.5px] leading-[1.68] text-zinc-700 dark:text-zinc-300"
          />
        </div>
      )}
    </div>
  );
});
