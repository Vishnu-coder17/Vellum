import { useEffect, useRef } from 'react';
import {
  CheckSquare,
  ChevronRightSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Info,
  List,
  ListOrdered,
  Minus,
  Network,
  Quote,
  Sparkles,
  Table2,
  Type,
  X,
} from 'lucide-react';
import type { SlashCommandItem } from '../types/editor';

interface SlashCommandMenuProps {
  items: SlashCommandItem[];
  selectedIndex: number;
  position: { top: number; anchorTop: number; left: number };
  query: string;
  onSelect: (item: SlashCommandItem) => void;
  onHoverIndex: (index: number) => void;
  onClose?: () => void;
}

function getCommandIcon(id: string) {
  switch (id) {
    case 'ai-draft':
      return Sparkles;
    case 'diagram':
      return Network;
    case 'toggle':
      return ChevronRightSquare;
    case 'heading1':
      return Heading1;
    case 'heading2':
      return Heading2;
    case 'heading3':
      return Heading3;
    case 'bullet':
      return List;
    case 'numbered':
      return ListOrdered;
    case 'checklist':
      return CheckSquare;
    case 'callout':
      return Info;
    case 'blockquote':
      return Quote;
    case 'table':
      return Table2;
    case 'code':
      return Code2;
    case 'image':
      return ImageIcon;
    case 'divider':
      return Minus;
    default:
      return Type;
  }
}

export function SlashCommandMenu({
  items,
  selectedIndex,
  position,
  query,
  onSelect,
  onHoverIndex,
  onClose,
}: SlashCommandMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onClose) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [onClose]);

  const groups = ['Intelligence', 'Structure', 'Media & Data'] as const;
  const menuWidth = Math.min(296, window.innerWidth - 24);
  const menuHeight = Math.min(328, Math.floor(window.innerHeight * 0.5));
  const openAbove = position.top + menuHeight > window.innerHeight - 64 && position.anchorTop > menuHeight + 16;

  let runningIndex = -1;

  return (
    <div
      ref={menuRef}
      role="listbox"
      aria-label="Insert block commands"
      data-testid="slash-menu"
      style={
        openAbove
          ? {
              width: menuWidth,
              maxHeight: menuHeight,
              bottom: Math.max(64, window.innerHeight - position.anchorTop + 8),
              left: Math.max(12, Math.min(position.left, window.innerWidth - menuWidth - 12)),
            }
          : {
              width: menuWidth,
              maxHeight: menuHeight,
              top: Math.max(12, position.top),
              left: Math.max(12, Math.min(position.left, window.innerWidth - menuWidth - 12)),
            }
      }
      className="no-print animate-vellum-pop fixed z-50 overflow-y-auto rounded-xl border border-black/8 bg-white p-1.5 shadow-xl shadow-zinc-950/15 dark:border-white/10 dark:bg-[#121215] dark:shadow-black/75"
    >
      <div className="flex items-center justify-between gap-2 px-2.5 pt-1 pb-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        <div className="flex min-w-0 items-center gap-2">
          <span>Insert block</span>
          {query && <span className="truncate font-mono text-[10px]">/{query}</span>}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close insert menu"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 sm:hidden dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="px-3 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
          No commands match “{query}”
        </div>
      ) : (
        groups.map((groupName) => {
          const groupItems = items.filter((item) => item.group === groupName);
          if (groupItems.length === 0) return null;

          return (
            <div key={groupName} className="mb-1 last:mb-0">
              <div className="px-2.5 pt-1.5 pb-1 text-[10.5px] font-medium text-zinc-400 dark:text-zinc-500">
                {groupName}
              </div>
              {groupItems.map((item) => {
                runningIndex += 1;
                const currentIdx = runningIndex;
                const isSelected = currentIdx === selectedIndex;
                const Icon = getCommandIcon(item.id);
                const isAi = item.id === 'ai-draft' || item.id === 'diagram';

                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelect(item);
                    }}
                    onMouseEnter={() => onHoverIndex(currentIdx)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-zinc-50'
                        : 'text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                        isAi
                          ? 'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-400'
                          : 'border-zinc-200/80 bg-white text-zinc-600 dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-300'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12.5px] font-semibold leading-tight">
                        {item.label}
                      </div>
                      <div className="truncate text-[11px] leading-tight text-zinc-500 dark:text-zinc-400">
                        {item.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          );
        })
      )}
    </div>
  );
}
