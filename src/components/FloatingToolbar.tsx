import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Bold,
  Check,
  Code,
  Italic,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Strikethrough,
  Underline,
  X,
} from 'lucide-react';
import type { AiAction, BlockType } from '../types/editor';
import { streamAiCompletion } from '../utils/aiClient';

export interface SelectionSnapshot {
  blockId: string;
  selectedText: string;
  rect: { top: number; left: number; bottom: number; width: number };
}

interface FloatingToolbarProps {
  selection: SelectionSnapshot;
  documentTitle: string;
  currentBlockType: BlockType;
  onFormat: (command: 'bold' | 'italic' | 'underline' | 'strikeThrough' | 'code') => void;
  onConvertBlock: (type: BlockType) => void;
  onReplaceSelection: (newText: string) => void;
  onInsertBelow: (newText: string) => void;
  onDismiss: () => void;
}

const QUICK_AI_ACTIONS: { id: AiAction; label: string }[] = [
  { id: 'improve', label: 'Improve Writing' },
  { id: 'grammar', label: 'Fix Grammar' },
  { id: 'concise', label: 'Make Concise' },
  { id: 'summarize', label: 'Summarize Selection' },
  { id: 'cite-apa', label: 'Add Citation (APA)' },
  { id: 'cite-mla', label: 'Add Citation (MLA)' },
];

export function FloatingToolbar({
  selection,
  documentTitle,
  currentBlockType,
  onFormat,
  onConvertBlock,
  onReplaceSelection,
  onInsertBelow,
  onDismiss,
}: FloatingToolbarProps) {
  const [aiOpen, setAiOpen] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultText, setResultText] = useState('');
  const [errorText, setErrorText] = useState('');
  const [lastAction, setLastAction] = useState<{ action: AiAction; prompt: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        abortRef.current?.abort();
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onDismiss]);

  useEffect(() => {
    if (aiOpen && !loading && !resultText) {
      const timer = setTimeout(() => promptInputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
  }, [aiOpen, loading, resultText]);

  const runAi = async (action: AiAction, promptText = '') => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorText('');
    setResultText('');
    setLastAction({ action, prompt: promptText });

    try {
      await streamAiCompletion({
        action,
        selectedText: selection.selectedText,
        customPrompt: promptText,
        documentTitle,
        signal: controller.signal,
        onDelta: (chunk) => {
          setResultText((prev) => prev + chunk);
        },
      });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setErrorText(err instanceof Error ? err.message : 'Unable to reach AI writing service.');
    } finally {
      setLoading(false);
    }
  };

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customPrompt.trim();
    if (!trimmed || loading) return;
    runAi('custom', trimmed);
  };

  // Compute safe fixed position right above selection (or below if near top)
  const isCompact = window.innerWidth < 640;
  const maxWidth = window.innerWidth - 16;
  const toolbarWidth = isCompact ? maxWidth : (aiOpen ? 400 : 344);
  const centerX = selection.rect.left + selection.rect.width / 2;
  const clampedLeft = isCompact
    ? 8
    : Math.max(12, Math.min(centerX - toolbarWidth / 2, window.innerWidth - toolbarWidth - 12));
  const showBelow = selection.rect.top < 78 || (aiOpen && selection.rect.top < 260);
  const top = showBelow
    ? Math.min(selection.rect.bottom + 10, window.innerHeight - (aiOpen ? 300 : 56))
    : Math.max(12, selection.rect.top - 56);

  return (
    <div
      data-testid="floating-toolbar"
      role="toolbar"
      aria-label="Text formatting and AI actions"
      style={{
        top,
        left: clampedLeft,
        width: isCompact ? maxWidth : aiOpen ? Math.min(400, window.innerWidth - 24) : 'auto',
      }}
      className="no-print animate-vellum-pop fixed z-50 rounded-xl border border-black/8 bg-white/94 shadow-xl shadow-zinc-950/15 backdrop-blur-xl dark:border-white/10 dark:bg-[#121215]/94 dark:shadow-black/75"
      onMouseDown={(e) => {
        // Keep editor text selection intact when pressing formatting buttons
        const target = e.target as HTMLElement;
        if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
          e.preventDefault();
        }
      }}
    >
      {/* Primary formatting row */}
      <div className="flex items-center justify-between gap-0.5 overflow-x-auto p-1">
        {/* Quick block type selector */}
        <div className="flex items-center gap-0.5 pr-1">
          {(
            [
              { type: 'paragraph', label: 'T', title: 'Paragraph' },
              { type: 'heading1', label: 'H1', title: 'Heading 1' },
              { type: 'heading2', label: 'H2', title: 'Heading 2' },
              { type: 'heading3', label: 'H3', title: 'Heading 3' },
            ] as const
          ).map((item) => {
            const active = currentBlockType === item.type;
            return (
              <button
                key={item.type}
                type="button"
                title={item.title}
                aria-label={item.title}
                onClick={() => onConvertBlock(item.type)}
                className={`flex h-7 min-w-[26px] items-center justify-center rounded-md px-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-zinc-200/90 text-zinc-950 dark:bg-zinc-700 dark:text-zinc-50'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="mx-0.5 h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden="true" />

        <button
          type="button"
          onClick={() => onFormat('bold')}
          aria-label="Bold"
          title="Bold (⌘B)"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
        >
          <Bold className="h-3.5 w-3.5" strokeWidth={2.2} />
        </button>
        <button
          type="button"
          onClick={() => onFormat('italic')}
          aria-label="Italic"
          title="Italic (⌘I)"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
        >
          <Italic className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => onFormat('underline')}
          aria-label="Underline"
          title="Underline (⌘U)"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
        >
          <Underline className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => onFormat('strikeThrough')}
          aria-label="Strikethrough"
          title="Strikethrough"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
        >
          <Strikethrough className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => onFormat('code')}
          aria-label="Inline code"
          title="Inline code"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
        >
          <Code className="h-3.5 w-3.5" strokeWidth={2} />
        </button>

        <div className="mx-0.5 h-4 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setAiOpen((prev) => !prev)}
          aria-expanded={aiOpen}
          className={`flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
            aiOpen
              ? 'bg-blue-600 text-white'
              : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.9} />
          <span>Ask AI</span>
        </button>
      </div>

      {/* Expanded Gemini AI drawer */}
      {aiOpen && (
        <div className="border-t border-zinc-200/80 p-2.5 dark:border-zinc-800">
          {/* Custom prompt input */}
          <form onSubmit={handlePromptSubmit} className="flex items-center gap-1.5">
            <input
              ref={promptInputRef}
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Ask AI to rewrite or generate…"
              aria-label="Ask AI to rewrite or generate"
              className="h-9 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-[16px] text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/15 sm:h-8 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:bg-zinc-900"
            />
            <button
              type="submit"
              disabled={!customPrompt.trim() || loading}
              aria-label="Send AI prompt"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:opacity-40"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            </button>
          </form>

          {/* Quick action buttons */}
          {!resultText && !loading && (
            <div className="mt-2 grid grid-cols-2 gap-1">
              {QUICK_AI_ACTIONS.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => runAi(act.id)}
                  className="rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
                >
                  {act.label}
                </button>
              ))}
            </div>
          )}

          {/* Error state */}
          {errorText && (
            <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {errorText}
            </div>
          )}

          {/* Streaming preview */}
          {(loading || resultText) && (
            <div className="mt-2.5">
              <div className="max-h-40 overflow-y-auto rounded-lg border border-zinc-200/90 bg-zinc-50/80 px-3 py-2 text-xs leading-relaxed text-zinc-800 whitespace-pre-wrap dark:border-zinc-700/80 dark:bg-zinc-900/80 dark:text-zinc-200">
                {resultText || (
                  <span className="flex items-center gap-1.5 text-zinc-500">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Writing with Gemini…
                  </span>
                )}
              </div>

              {!loading && resultText && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onReplaceSelection(resultText)}
                      className="flex h-7 items-center gap-1 rounded-md bg-blue-600 px-2.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-blue-700"
                    >
                      <Check className="h-3 w-3" />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInsertBelow(resultText)}
                      className="flex h-7 items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 text-[11.5px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                    >
                      <ArrowDown className="h-3 w-3" />
                      <span>Insert below</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    {lastAction && (
                      <button
                        type="button"
                        onClick={() => runAi(lastAction.action, lastAction.prompt)}
                        aria-label="Retry AI response"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setResultText('');
                        setErrorText('');
                        onDismiss();
                      }}
                      aria-label="Discard AI response"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
