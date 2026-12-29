import { useEffect, useRef, useState } from 'react';
import { AlignCenter, AlignLeft, Link2, Maximize, Upload, X } from 'lucide-react';
import type { ImageAlignment } from '../types/editor';
import { isSafeImageUrl } from '../utils/sanitize';

interface ImageInsertModalProps {
  open: boolean;
  initialUrl?: string;
  initialCaption?: string;
  initialAlignment?: ImageAlignment;
  onClose: () => void;
  onInsert: (payload: {
    imageUrl: string;
    imageCaption: string;
    imageAlt: string;
    imageAlignment: ImageAlignment;
  }) => void;
}

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB for localStorage friendliness

export function ImageInsertModal({
  open,
  initialUrl = '',
  initialCaption = '',
  initialAlignment = 'center',
  onClose,
  onInsert,
}: ImageInsertModalProps) {
  const [tab, setTab] = useState<'url' | 'upload'>('url');
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [uploadedDataUrl, setUploadedDataUrl] = useState('');
  const [uploadedName, setUploadedName] = useState('');
  const [caption, setCaption] = useState(initialCaption);
  const [alignment, setAlignment] = useState<ImageAlignment>(initialAlignment);
  const [error, setError] = useState('');
  const urlRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setUrlInput(initialUrl);
      setUploadedDataUrl('');
      setUploadedName('');
      setCaption(initialCaption);
      setAlignment(initialAlignment);
      setError('');
      setTab(initialUrl.startsWith('data:') ? 'upload' : 'url');
      setTimeout(() => urlRef.current?.focus(), 40);
    }
  }, [open, initialUrl, initialCaption, initialAlignment]);

  if (!open) return null;

  const activePreviewUrl = tab === 'url' ? urlInput.trim() : uploadedDataUrl;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type)) {
      setError('Please choose a PNG, JPEG, WebP, or GIF image.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Image is larger than 2 MB. Please compress it or paste an image URL instead.');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedDataUrl(reader.result);
        setUploadedName(file.name);
      }
    };
    reader.onerror = () => setError('Could not read the selected image file.');
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetUrl = tab === 'url' ? urlInput.trim() : uploadedDataUrl;
    if (!targetUrl) {
      setError(tab === 'url' ? 'Please enter an image URL.' : 'Please choose an image file.');
      return;
    }
    if (!isSafeImageUrl(targetUrl)) {
      setError('Please enter a valid http://, https://, or relative image URL.');
      return;
    }
    onInsert({
      imageUrl: targetUrl,
      imageCaption: caption.trim(),
      imageAlt: caption.trim() || uploadedName || 'Inserted image',
      imageAlignment: alignment,
    });
    onClose();
  };

  return (
    <div
      className="no-print animate-vellum-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-modal-title"
        className="animate-vellum-modal w-full max-w-md rounded-2xl border border-black/8 bg-white/95 p-5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-[#121215]/95"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="image-modal-title" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Insert image
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image dialog"
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Source segmented toggle */}
        <div className="mb-4 flex items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800/80">
          <button
            type="button"
            onClick={() => {
              setTab('url');
              setError('');
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
              tab === 'url'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Image URL</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('upload');
              setError('');
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
              tab === 'upload'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload file</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'url' ? (
            <div>
              <label htmlFor="image-url-input" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                URL
              </label>
              <input
                ref={urlRef}
                id="image-url-input"
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setError('');
                }}
                placeholder="https://example.com/photo.jpg"
                className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          ) : (
            <div>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-7 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40 dark:border-zinc-700 dark:bg-zinc-900/50 dark:hover:border-blue-500/50">
                <Upload className="h-5 w-5 text-zinc-400" strokeWidth={1.75} />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {uploadedName || 'Click to choose PNG, JPEG, WebP, or GIF'}
                </span>
                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Up to 2 MB · stored offline</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {activePreviewUrl && isSafeImageUrl(activePreviewUrl) && (
            <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
              <img
                src={activePreviewUrl}
                alt="Preview"
                referrerPolicy="no-referrer"
                className="h-32 w-full object-cover"
              />
            </div>
          )}

          <div>
            <label htmlFor="image-caption-input" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Caption <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              id="image-caption-input"
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a brief caption…"
              className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div>
            <div className="mb-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">Alignment</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'left', label: 'Left', icon: AlignLeft },
                  { id: 'center', label: 'Center', icon: AlignCenter },
                  { id: 'full', label: 'Full Width', icon: Maximize },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = alignment === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAlignment(opt.id)}
                    className={`flex h-8 items-center justify-center gap-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500/60 dark:bg-blue-500/15 dark:text-blue-300'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-8 rounded-lg px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-8 rounded-lg bg-zinc-900 px-4 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              {initialUrl ? 'Update image' : 'Insert image'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
