import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlignCenter,
  AlignLeft,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Minus,
  MoveHorizontal,
  Network,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { DocumentBlock, ImageAlignment } from '../types/editor';
import { generateDiagramSvg } from '../utils/aiClient';
import { slugifyFilename, triggerFileDownload } from '../utils/exporters';
import { sanitizeSvg } from '../utils/sanitize';

interface DiagramBlockProps {
  block: DocumentBlock;
  documentTitle: string;
  onUpdate: (patch: Partial<DocumentBlock>) => void;
  onDelete: () => void;
}

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.2;

function clampZoom(z: number): number {
  return Math.round(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z)) * 100) / 100;
}

async function exportSvgAsPng(svgMarkup: string, filename: string): Promise<void> {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
  const root = doc.querySelector('svg');
  const vb = (root?.getAttribute('viewBox') || '0 0 760 320')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const w = Number.isFinite(vb[2]) && vb[2] > 0 ? vb[2] : 760;
  const h = Number.isFinite(vb[3]) && vb[3] > 0 ? vb[3] : 320;
  const scale = 2;

  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'sync';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not render SVG to PNG.'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );
    if (!pngBlob) throw new Error('PNG export failed.');
    const pngUrl = URL.createObjectURL(pngBlob);
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(pngUrl), 1500);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const DiagramBlock = memo(function DiagramBlock({
  block,
  documentTitle,
  onUpdate,
  onDelete,
}: DiagramBlockProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  const [regenerating, setRegenerating] = useState(false);
  const [refineOpen, setRefineOpen] = useState(false);
  const [refinePrompt, setRefinePrompt] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copiedSvg, setCopiedSvg] = useState(false);
  const [error, setError] = useState('');

  // Lightbox independent pan/zoom
  const [lbZoom, setLbZoom] = useState(1);
  const [lbPan, setLbPan] = useState({ x: 0, y: 0 });
  const lbDragRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);

  const exportMenuRef = useRef<HTMLDivElement>(null);
  const refineInputRef = useRef<HTMLInputElement>(null);

  const safeSvg = useMemo(() => sanitizeSvg(block.diagramSvg ?? ''), [block.diagramSvg]);
  const alignment: ImageAlignment = block.imageAlignment ?? 'full';

  const alignClass =
    alignment === 'left'
      ? 'mr-auto max-w-full sm:max-w-[68%]'
      : alignment === 'center'
        ? 'mx-auto max-w-full sm:max-w-[86%]'
        : 'w-full';

  useEffect(() => {
    if (!exportOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [exportOpen]);

  useEffect(() => {
    if (refineOpen) {
      requestAnimationFrame(() => refineInputRef.current?.focus());
    }
  }, [refineOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    setLbZoom(1);
    setLbPan({ x: 0, y: 0 });
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [lightboxOpen]);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleZoomChange = useCallback((next: number) => {
    const clamped = clampZoom(next);
    setZoom(clamped);
    if (clamped <= 1) setPan({ x: 0, y: 0 });
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1 || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, origX: pan.x, origY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    setPan({
      x: dragStartRef.current.origX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.origY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const runGenerate = async (promptText: string, nextTitle?: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || regenerating) return;
    setRegenerating(true);
    setError('');
    try {
      const result = await generateDiagramSvg({
        prompt: trimmed,
        documentTitle,
      });
      const cleaned = sanitizeSvg(result.svg);
      if (!cleaned) {
        throw new Error('Generated SVG did not pass safety checks.');
      }
      onUpdate({
        diagramSvg: cleaned,
        diagramTitle: nextTitle ?? result.title,
      });
      setRefineOpen(false);
      setRefinePrompt('');
      resetView();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update diagram.');
    } finally {
      setRegenerating(false);
    }
  };

  const handleCopySvg = () => {
    if (!safeSvg) return;
    navigator.clipboard
      ?.writeText(safeSvg)
      .then(() => {
        setCopiedSvg(true);
        setTimeout(() => setCopiedSvg(false), 1600);
      })
      .catch(() => setError('Clipboard permission blocked.'));
  };

  const handleDownloadSvg = () => {
    if (!safeSvg) return;
    triggerFileDownload(
      safeSvg,
      slugifyFilename(block.diagramTitle || 'diagram', 'svg'),
      'image/svg+xml;charset=utf-8',
    );
  };

  const handleDownloadPng = async () => {
    if (!safeSvg) return;
    try {
      await exportSvgAsPng(safeSvg, slugifyFilename(block.diagramTitle || 'diagram', 'png'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export PNG.');
    }
  };

  const hasControlsHover = refineOpen || exportOpen || regenerating;

  return (
    <>
      <figure
        data-testid="diagram-block"
        className={`group relative my-7 ${alignClass}`}
      >
        {/* Frameless floating interactive controls bar */}
        <div
          data-testid="diagram-controls"
          className={`no-print mb-2 flex max-w-full items-center justify-start overflow-x-auto transition-opacity duration-150 sm:absolute sm:right-0 sm:top-0 sm:z-20 sm:mb-0 sm:justify-end sm:overflow-visible ${
            hasControlsHover
              ? 'opacity-100'
              : 'opacity-95 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
          }`}
        >
          <div className="flex shrink-0 flex-nowrap items-center gap-0.5 rounded-xl border border-black/8 bg-white/95 p-1 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.16)] backdrop-blur-xl dark:border-white/12 dark:bg-[#16161B]/95 dark:shadow-black/70">
            {/* Zoom controls */}
            <button
              type="button"
              onClick={() => handleZoomChange(zoom - ZOOM_STEP)}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out diagram"
              title="Zoom out"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset diagram zoom"
              title="Reset zoom & position"
              className="flex h-7 min-w-[42px] items-center justify-center rounded-lg px-1 font-mono text-[10.5px] font-semibold tabular-nums text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/10"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => handleZoomChange(zoom + ZOOM_STEP)}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in diagram"
              title="Zoom in"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 h-4 w-px bg-black/8 dark:bg-white/12" aria-hidden="true" />

            {/* Alignment / Width controls */}
            <button
              type="button"
              onClick={() => onUpdate({ imageAlignment: 'left' })}
              aria-label="Align diagram left"
              aria-pressed={alignment === 'left'}
              title="Left (68%)"
              className={`hidden h-7 w-7 items-center justify-center rounded-lg transition-colors sm:flex ${
                alignment === 'left'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/10'
              }`}
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ imageAlignment: 'center' })}
              aria-label="Align diagram center"
              aria-pressed={alignment === 'center'}
              title="Center (86%)"
              className={`hidden h-7 w-7 items-center justify-center rounded-lg transition-colors sm:flex ${
                alignment === 'center'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/10'
              }`}
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ imageAlignment: 'full' })}
              aria-label="Full width diagram"
              aria-pressed={alignment === 'full'}
              title="Full width"
              className={`hidden h-7 w-7 items-center justify-center rounded-lg transition-colors sm:flex ${
                alignment === 'full'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/10'
              }`}
            >
              <MoveHorizontal className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 hidden h-4 w-px bg-black/8 sm:block dark:bg-white/12" aria-hidden="true" />

            {/* Refine with AI / Regenerate */}
            <button
              type="button"
              onClick={() => setRefineOpen((prev) => !prev)}
              aria-label="Edit diagram with AI"
              aria-expanded={refineOpen}
              title="Refine with AI"
              className={`flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                refineOpen
                  ? 'bg-blue-600 text-white'
                  : 'text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              <span className="hidden sm:inline">Refine</span>
            </button>

            <button
              type="button"
              onClick={() => runGenerate(block.diagramTitle || 'diagram', block.diagramTitle)}
              disabled={regenerating}
              aria-label="Regenerate diagram"
              title="Regenerate"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              {regenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            </button>

            {/* Fullscreen lightbox */}
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Expand diagram fullscreen"
              title="Inspect fullscreen"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>

            {/* Export dropdown */}
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportOpen((prev) => !prev)}
                aria-label="Export diagram"
                aria-expanded={exportOpen}
                title="Download or copy diagram"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Download className="h-3.5 w-3.5" />
              </button>

              {exportOpen && (
                <div
                  role="menu"
                  className="animate-vellum-pop absolute right-0 top-9 z-40 w-44 rounded-xl border border-black/8 bg-white p-1 shadow-xl shadow-black/15 dark:border-white/10 dark:bg-[#16161B] dark:shadow-black/70"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      handleCopySvg();
                      setExportOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/10"
                  >
                    {copiedSvg ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-zinc-400" />}
                    <span>{copiedSvg ? 'Copied SVG' : 'Copy SVG'}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      handleDownloadSvg();
                      setExportOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Download SVG</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      handleDownloadPng();
                      setExportOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/10"
                  >
                    <ImageIcon className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Download PNG (2×)</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete diagram"
              title="Delete diagram"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-red-500/20 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Frameless interactive diagram surface — NO outer box, NO border, NO card background */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={() => {
            if (zoom > 1) {
              resetView();
            } else {
              handleZoomChange(1.5);
            }
          }}
          className={`relative overflow-hidden py-2 ${
            zoom > 1
              ? isDragging
                ? 'cursor-grabbing select-none'
                : 'cursor-grab select-none'
              : 'cursor-zoom-in'
          }`}
        >
          {safeSvg ? (
            <div
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
              className={`mx-auto w-full transition-transform ${
                isDragging ? 'duration-0' : 'duration-150 ease-out'
              } ${
                regenerating ? 'opacity-45' : 'opacity-100'
              } [&>svg]:block [&>svg]:h-auto [&>svg]:w-full dark:[&>svg]:invert-[0.88] dark:[&>svg]:hue-rotate-180`}
              dangerouslySetInnerHTML={{ __html: safeSvg }}
            />
          ) : (
            <div className="py-10 text-center text-xs text-zinc-500">
              Diagram markup could not be rendered safely.
            </div>
          )}

          {regenerating && (
            <div className="no-print absolute inset-0 flex items-center justify-center">
              <div className="flex items-center gap-2 rounded-full border border-black/8 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-zinc-700 shadow-lg dark:border-white/12 dark:bg-[#16161B]/95 dark:text-zinc-200">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                <span>Redrawing diagram…</span>
              </div>
            </div>
          )}
        </div>

        {/* Inline AI Refine prompt bar */}
        {refineOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const instruction = refinePrompt.trim();
              if (!instruction) return;
              const combined = block.diagramTitle
                ? `${block.diagramTitle}. Update instructions: ${instruction}`
                : instruction;
              runGenerate(combined, block.diagramTitle || instruction);
            }}
            className="no-print animate-vellum-pop mt-2 flex items-center gap-2 rounded-xl border border-blue-200/80 bg-blue-50/50 p-2 dark:border-blue-500/30 dark:bg-blue-950/20"
          >
            <input
              ref={refineInputRef}
              type="text"
              value={refinePrompt}
              onChange={(e) => setRefinePrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setRefineOpen(false);
              }}
              placeholder="Refine diagram: e.g. add 5th phase, shorten labels, switch to vertical flow…"
              aria-label="Refine diagram instructions"
              className="h-8 flex-1 rounded-lg border border-black/8 bg-white px-3 text-[16px] text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none sm:text-xs dark:border-white/10 dark:bg-[#121215] dark:text-zinc-100"
            />
            <button
              type="submit"
              disabled={!refinePrompt.trim() || regenerating}
              className="flex h-8 shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-40"
            >
              <Send className="h-3 w-3" />
              <span>Update</span>
            </button>
            <button
              type="button"
              onClick={() => setRefineOpen(false)}
              aria-label="Close refine prompt"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-black/5 dark:text-zinc-400 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </form>
        )}

        {error && (
          <div className="no-print mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Quiet bare caption — no border box */}
        <figcaption className="mt-1.5">
          <input
            type="text"
            value={block.diagramTitle ?? ''}
            onChange={(e) => onUpdate({ diagramTitle: e.target.value })}
            placeholder="Add a caption (optional)…"
            aria-label="Diagram caption"
            className={`w-full bg-transparent text-[12px] text-zinc-500 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-400 dark:placeholder:text-zinc-600 ${
              alignment === 'left' ? 'text-left' : 'text-center'
            }`}
          />
        </figcaption>
      </figure>

      {/* Fullscreen interactive inspection lightbox (portaled to body for solid opaque stacking) */}
      {lightboxOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Interactive diagram viewer"
            data-testid="diagram-lightbox"
            className="no-print fixed inset-0 z-[100] flex flex-col bg-white dark:bg-[#0A0A0B]"
          onWheel={(e) => {
            if (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 4) return;
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.15 : 0.15;
            setLbZoom((z) => clampZoom(z + delta));
          }}
        >
          <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-black/8 px-4 dark:border-white/10">
            <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              <Network className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span className="truncate">{block.diagramTitle || 'Diagram Viewer'}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <div className="hidden items-center gap-0.5 rounded-lg border border-black/8 bg-zinc-100/80 p-0.5 sm:flex dark:border-white/10 dark:bg-white/5">
                <button
                  type="button"
                  onClick={() => setLbZoom((z) => clampZoom(z - 0.25))}
                  aria-label="Zoom out viewer"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 hover:bg-white dark:text-zinc-300 dark:hover:bg-white/10"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[44px] text-center font-mono text-[11px] font-semibold tabular-nums text-zinc-700 dark:text-zinc-200">
                  {Math.round(lbZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setLbZoom((z) => clampZoom(z + 0.25))}
                  aria-label="Zoom in viewer"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 hover:bg-white dark:text-zinc-300 dark:hover:bg-white/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLbZoom(1);
                    setLbPan({ x: 0, y: 0 });
                  }}
                  aria-label="Reset viewer"
                  title="Reset view"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 hover:bg-white dark:text-zinc-300 dark:hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-black/8 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">SVG</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">PNG</span>
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close diagram viewer"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              lbDragRef.current = { x: e.clientX, y: e.clientY, origX: lbPan.x, origY: lbPan.y };
            }}
            onPointerMove={(e) => {
              if (!lbDragRef.current) return;
              setLbPan({
                x: lbDragRef.current.origX + (e.clientX - lbDragRef.current.x),
                y: lbDragRef.current.origY + (e.clientY - lbDragRef.current.y),
              });
            }}
            onPointerUp={() => {
              lbDragRef.current = null;
            }}
            onPointerCancel={() => {
              lbDragRef.current = null;
            }}
            className="flex flex-1 cursor-grab items-center justify-center overflow-hidden p-6 active:cursor-grabbing sm:p-12"
          >
            <div
              style={{
                transform: `translate3d(${lbPan.x}px, ${lbPan.y}px, 0) scale(${lbZoom})`,
              }}
              className="w-full max-w-[1100px] select-none transition-transform duration-100 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full dark:[&>svg]:invert-[0.88] dark:[&>svg]:hue-rotate-180"
              dangerouslySetInnerHTML={{ __html: safeSvg }}
            />
          </div>
        </div>,
          document.body,
        )}
    </>
  );
});

interface DiagramPromptBarProps {
  documentTitle: string;
  onInsertDiagram: (payload: { svg: string; title: string }) => void;
  onCancel: () => void;
}

const DIAGRAM_PRESETS = [
  'Project Timeline (4 phases)',
  'Compare Option A vs Option B',
  'User Onboarding Flowchart',
  'Q1 Revenue Bar Chart',
];

export function DiagramPromptBar({
  documentTitle,
  onInsertDiagram,
  onCancel,
}: DiagramPromptBarProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    return () => abortRef.current?.abort();
  }, []);

  const handleGenerate = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPrompt(trimmed);
    setLoading(true);
    setError('');
    try {
      const result = await generateDiagramSvg({
        prompt: trimmed,
        documentTitle,
        signal: controller.signal,
      });
      const safe = sanitizeSvg(result.svg);
      if (!safe) {
        throw new Error('Generated SVG did not pass safety checks. Please try a simpler prompt.');
      }
      onInsertDiagram({ svg: safe, title: result.title });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to generate diagram.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-testid="diagram-prompt-bar"
      className="no-print animate-vellum-pop my-4 rounded-xl border border-blue-200/80 bg-blue-50/45 p-3.5 dark:border-blue-500/30 dark:bg-blue-950/20"
    >
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
          <Network className="h-3.5 w-3.5" strokeWidth={1.9} />
          <span>Generate Visual Diagram</span>
        </div>
        <button
          type="button"
          onClick={() => {
            abortRef.current?.abort();
            onCancel();
          }}
          aria-label="Cancel diagram generator"
          className="rounded-md p-1 text-zinc-500 hover:bg-zinc-200/60 dark:text-zinc-400 dark:hover:bg-zinc-800"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleGenerate(prompt);
        }}
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
      >
        <input
          ref={inputRef}
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onCancel();
          }}
          placeholder="e.g. Project Timeline, Compare A vs B, or Signup Flow…"
          aria-label="Diagram concept prompt"
          className="h-9 flex-1 rounded-lg border border-zinc-200 bg-white px-3 text-[16px] text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <button
          type="submit"
          disabled={!prompt.trim() || loading}
          className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700 disabled:opacity-40"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          <span>{loading ? 'Drawing…' : 'Generate'}</span>
        </button>
      </form>

      {!loading && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DIAGRAM_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleGenerate(preset)}
              className="rounded-md border border-zinc-200/80 bg-white px-2.5 py-1 text-[11.5px] font-medium text-zinc-700 transition-colors hover:border-blue-300 hover:text-blue-700 dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-blue-500/40 dark:hover:text-blue-300"
            >
              {preset}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}
