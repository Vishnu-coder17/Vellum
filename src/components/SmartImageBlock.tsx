import { memo, useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  ImageOff,
  Maximize,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { DocumentBlock, ImageAlignment } from '../types/editor';
import { isSafeImageUrl } from '../utils/sanitize';

interface SmartImageBlockProps {
  block: DocumentBlock;
  onUpdate: (patch: Partial<DocumentBlock>) => void;
  onDelete: () => void;
  onReplace: () => void;
}

const ALIGN_OPTIONS: { id: ImageAlignment; label: string; icon: typeof AlignLeft }[] = [
  { id: 'left', label: 'Align left', icon: AlignLeft },
  { id: 'center', label: 'Align center', icon: AlignCenter },
  { id: 'full', label: 'Full width', icon: Maximize },
];

export const SmartImageBlock = memo(function SmartImageBlock({
  block,
  onUpdate,
  onDelete,
  onReplace,
}: SmartImageBlockProps) {
  const [hasError, setHasError] = useState(false);
  const captionRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    setHasError(false);
  }, [block.imageUrl]);
  useEffect(() => {
    const el = captionRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [block.imageCaption]);
  const alignment = block.imageAlignment ?? 'center';
  const safeSrc = block.imageUrl && isSafeImageUrl(block.imageUrl) ? block.imageUrl : '';

  const widthClass =
    alignment === 'left'
      ? 'w-full sm:w-2/3 mr-auto'
      : alignment === 'center'
        ? 'w-full sm:w-[82%] mx-auto'
        : 'w-full';

  const captionAlignClass = alignment === 'left' ? 'text-left' : 'text-center';

  return (
    <figure className={`group relative my-6 ${widthClass}`} data-testid="smart-image-block">
      <div className="relative overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
        {safeSrc && !hasError ? (
          <img
            src={safeSrc}
            alt={block.imageAlt || block.imageCaption || 'Inserted document image'}
            referrerPolicy="no-referrer"
            onError={() => setHasError(true)}
            className="block h-auto max-h-[540px] w-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center text-zinc-500 dark:text-zinc-400">
            <ImageOff className="h-7 w-7 opacity-60" strokeWidth={1.5} />
            <div className="text-xs font-medium">Image could not be loaded</div>
            <button
              type="button"
              onClick={onReplace}
              className="mt-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              Choose another image
            </button>
          </div>
        )}

        {/* Floating alignment & media toolbar (visible on touch/mobile, hover-reveal on desktop) */}
        <div className="no-print pointer-events-auto absolute right-2 top-2 flex items-center gap-0.5 rounded-lg border border-zinc-200/80 bg-white/92 p-1 opacity-90 shadow-md backdrop-blur-md transition-opacity duration-150 sm:pointer-events-none sm:right-2.5 sm:top-2.5 sm:opacity-0 sm:group-hover:pointer-events-auto sm:group-hover:opacity-100 sm:group-focus-within:pointer-events-auto sm:group-focus-within:opacity-100 dark:border-zinc-700/80 dark:bg-zinc-900/92">
          {ALIGN_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = alignment === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdate({ imageAlignment: opt.id })}
                aria-label={opt.label}
                aria-pressed={active}
                title={opt.label}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.85} />
              </button>
            );
          })}
          <div className="mx-0.5 h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden="true" />
          <button
            type="button"
            onClick={onReplace}
            aria-label="Replace image"
            title="Replace image"
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.85} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="Remove image"
            title="Remove image"
            className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-zinc-300 dark:hover:bg-red-500/20 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
          </button>
        </div>
      </div>

      {/* Optional editable wrapping caption */}
      <figcaption className={`mt-2 ${captionAlignClass}`}>
        <textarea
          ref={captionRef}
          rows={1}
          value={block.imageCaption ?? ''}
          onChange={(e) => onUpdate({ imageCaption: e.target.value })}
          placeholder="Add a caption (optional)…"
          aria-label="Image caption"
          className={`block w-full resize-none overflow-hidden bg-transparent text-[13px] leading-snug text-zinc-500 placeholder:text-zinc-400 transition-colors focus:outline-none focus:text-zinc-800 dark:text-zinc-400 dark:placeholder:text-zinc-500 dark:focus:text-zinc-200 ${captionAlignClass}`}
        />
      </figcaption>
    </figure>
  );
});
