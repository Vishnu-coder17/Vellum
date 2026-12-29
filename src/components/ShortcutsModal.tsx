import { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: { title: string; items: { label: string; keys: string }[] }[] = [
  {
    title: 'Navigation & View',
    items: [
      { label: 'Command Palette & Outline', keys: '⌘K' },
      { label: 'Toggle Documents Sidebar', keys: '⌘\\' },
      { label: 'Zen Focus Mode', keys: '⌘⇧F' },
      { label: 'Keyboard Shortcuts Guide', keys: '⌘/' },
    ],
  },
  {
    title: 'Editing & History',
    items: [
      { label: 'Undo Last Change', keys: '⌘Z' },
      { label: 'Redo Change', keys: '⌘⇧Z' },
      { label: 'Bold / Italic / Underline', keys: '⌘B / ⌘I / ⌘U' },
      { label: 'Insert Menu & AI Blocks', keys: '/' },
    ],
  },
  {
    title: 'Smart Markdown Lines',
    items: [
      { label: 'Heading 1 / 2 / 3', keys: '# / ## / ###' },
      { label: 'Bullet or Numbered List', keys: '- / 1.' },
      { label: 'Interactive Checklist', keys: '[]' },
      { label: 'Blockquote or Divider', keys: '> / ---' },
    ],
  },
  {
    title: 'Live Auto-Typography',
    items: [
      { label: 'Em Dash', keys: '-- → —' },
      { label: 'Right Arrow', keys: '-> → →' },
      { label: 'Not Equal', keys: '!= → ≠' },
      { label: 'Interactive Visual Diagram', keys: '/diagram' },
    ],
  },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        data-testid="shortcuts-modal"
        className="max-h-[86dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-black/8 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-6 dark:border-white/10 dark:bg-[#121215]"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-white/8 dark:text-zinc-200">
              <Keyboard className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <div>
              <h2 id="shortcuts-modal-title" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Keyboard Shortcuts & Tips
              </h2>
              <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
                Write effortlessly without lifting your hands. On Windows/Linux use Ctrl instead of ⌘.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts guide"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="mb-2 px-1 text-[10.5px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                {group.title}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-xs hover:bg-zinc-50 dark:hover:bg-white/[0.04]"
                  >
                    <span className="text-zinc-700 dark:text-zinc-300">{item.label}</span>
                    <kbd className="shrink-0 rounded-md border border-black/8 bg-zinc-100/90 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-zinc-600 [font-variant-ligatures:none] dark:border-white/10 dark:bg-white/6 dark:text-zinc-300">
                      {item.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
