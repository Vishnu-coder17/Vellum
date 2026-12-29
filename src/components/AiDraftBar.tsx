import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Send, Sparkles, X } from 'lucide-react';
import { streamAiCompletion } from '../utils/aiClient';

interface AiDraftBarProps {
  documentTitle: string;
  contextSnippet: string;
  onInsertDraft: (draftText: string) => void;
  onCancel: () => void;
}

const DRAFT_SUGGESTIONS = [
  'Executive summary',
  'Key takeaways list',
  'Project timeline outline',
  'Closing paragraph',
];

export function AiDraftBar({
  documentTitle,
  contextSnippet,
  onInsertDraft,
  onCancel,
}: AiDraftBarProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    return () => abortRef.current?.abort();
  }, []);

  const generate = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPrompt(trimmed);
    setLoading(true);
    setOutput('');
    setError('');

    try {
      await streamAiCompletion({
        action: 'draft',
        customPrompt: trimmed,
        documentTitle,
        contextSnippet,
        signal: controller.signal,
        onDelta: (chunk) => setOutput((prev) => prev + chunk),
      });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to generate draft right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-testid="ai-draft-bar"
      className="no-print animate-vellum-pop my-4 rounded-xl border border-blue-200/80 bg-blue-50/50 p-3 dark:border-blue-500/30 dark:bg-blue-950/20"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.9} />
          <span>AI Draft</span>
        </div>
        <button
          type="button"
          onClick={() => {
            abortRef.current?.abort();
            onCancel();
          }}
          aria-label="Cancel AI draft"
          className="rounded-md p-1 text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          generate(prompt);
        }}
        className="flex items-center gap-2"
      >
        <input
          ref={inputRef}
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              abortRef.current?.abort();
              onCancel();
            }
          }}
          placeholder="Describe what Gemini should draft here…"
          aria-label="AI draft prompt"
          className="h-9 flex-1 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />
        <button
          type="submit"
          disabled={!prompt.trim() || loading}
          className="flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700 disabled:opacity-40"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5" />
          )}
          <span>Draft</span>
        </button>
      </form>

      {!output && !loading && !error && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DRAFT_SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => generate(s)}
              className="rounded-md border border-zinc-200/80 bg-white px-2.5 py-1 text-[11.5px] font-medium text-zinc-700 transition-colors hover:border-blue-300 hover:text-blue-700 dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-blue-500/40 dark:hover:text-blue-300"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {(loading || output) && (
        <div className="mt-3">
          <div className="max-h-56 overflow-y-auto rounded-lg border border-zinc-200/80 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-zinc-800 whitespace-pre-wrap dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
            {output || (
              <span className="flex items-center gap-2 text-xs text-zinc-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Drafting with Gemini…
              </span>
            )}
          </div>
          {!loading && output && (
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onInsertDraft(output)}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Insert into document</span>
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="h-8 rounded-lg px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Discard
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
