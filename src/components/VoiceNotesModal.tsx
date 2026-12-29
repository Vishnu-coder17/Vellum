import { useEffect, useRef, useState } from 'react';
import { Check, FileText, Loader2, Mic, MicOff, Sparkles, X } from 'lucide-react';
import { streamAiCompletion } from '../utils/aiClient';

interface VoiceNotesModalProps {
  open: boolean;
  documentTitle: string;
  onClose: () => void;
  onInsertFormatted: (markdownText: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function VoiceNotesModal({
  open,
  documentTitle,
  onClose,
  onInsertFormatted,
}: VoiceNotesModalProps) {
  const [tab, setTab] = useState<'voice' | 'notes'>('voice');
  const [notes, setNotes] = useState('');
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const baseTextRef = useRef('');

  const stopRecognition = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore if already stopped
    }
    recognitionRef.current = null;
  };

  useEffect(() => {
    const supported = Boolean(getSpeechRecognitionCtor());
    setSpeechSupported(supported);
    if (open) {
      setError('');
      setSpeechError('');
      setOutput('');
      if (!supported) setTab('notes');
    } else {
      stopRecognition();
      setListening(false);
      abortRef.current?.abort();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        stopRecognition();
        abortRef.current?.abort();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      stopRecognition();
      abortRef.current?.abort();
    };
  }, []);

  if (!open) return null;

  const toggleRecording = async () => {
    setSpeechError('');
    if (listening) {
      stopRecognition();
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError('Voice dictation is not supported in this browser. Use the Paste Messy Notes tab instead.');
      setTab('notes');
      return;
    }

    // Explicitly request microphone access first so embedded frames surface the permission prompt reliably.
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        const name = (err as Error)?.name ?? '';
        setSpeechError(
          name === 'NotAllowedError' || name === 'PermissionDeniedError'
            ? 'Microphone permission was denied. Allow microphone access in your browser settings, or use Paste Messy Notes below.'
            : name === 'NotFoundError'
              ? 'No microphone was detected on this device. You can paste messy notes below instead.'
              : 'Could not access the microphone. Check permissions or use the Paste Messy Notes tab.',
        );
        return;
      }
    }

    try {
      stopRecognition();
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      baseTextRef.current = notes.trim();

      recognition.onresult = (event) => {
        let finalized = '';
        let interim = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const chunk = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalized += `${chunk} `;
          } else {
            interim += chunk;
          }
        }
        const combined = [baseTextRef.current, finalized.trim(), interim.trim()].filter(Boolean).join(' ');
        setNotes(combined);
      };

      recognition.onerror = (event) => {
        setListening(false);
        recognitionRef.current = null;
        if (event.error === 'no-speech') {
          setSpeechError('No speech detected. Try speaking a bit closer to your microphone.');
        } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setSpeechError('Microphone access was blocked. Allow microphone permission or paste messy notes below.');
        } else if (event.error !== 'aborted') {
          setSpeechError('Voice capture stopped unexpectedly. You can edit the text or switch to Paste Messy Notes.');
        }
      };

      recognition.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      recognitionRef.current = null;
      setSpeechError('Could not start microphone capture. Please use the Paste Messy Notes tab.');
    }
  };

  const handleFormat = async () => {
    const trimmed = notes.trim();
    if (!trimmed || loading) return;

    stopRecognition();
    setListening(false);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    setOutput('');

    try {
      await streamAiCompletion({
        action: 'format-notes',
        customPrompt: trimmed,
        documentTitle,
        signal: controller.signal,
        onDelta: (chunk) => setOutput((prev) => prev + chunk),
      });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to format notes right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="no-print animate-vellum-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4 dark:bg-black/65"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-modal-title"
        data-testid="voice-notes-modal"
        className="animate-vellum-modal flex max-h-[90dvh] w-full max-w-xl flex-col rounded-t-2xl border border-black/8 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-h-[88vh] sm:rounded-2xl sm:p-5 dark:border-white/10 dark:bg-[#121215]"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="voice-modal-title" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Voice to Formatted Doc
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Dictate ideas or paste rough notes and let Gemini structure headings, prose, and tables.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice dialog"
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode toggle */}
        <div className="mb-3 flex items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800/80">
          <button
            type="button"
            onClick={() => setTab('voice')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
              tab === 'voice'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>Voice Dictation</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopRecognition();
              setListening(false);
              setTab('notes');
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
              tab === 'notes'
                ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-950 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Paste Messy Notes</span>
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto">
          {tab === 'voice' && (
            <div className="flex flex-col items-center rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-4 py-5 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
              <button
                type="button"
                onClick={toggleRecording}
                aria-label={listening ? 'Stop recording' : 'Start voice recording'}
                className={`flex h-14 w-14 items-center justify-center rounded-full transition-all ${
                  listening
                    ? 'bg-red-600 text-white shadow-lg shadow-red-600/25'
                    : 'bg-blue-600 text-white shadow-md shadow-blue-600/20 hover:bg-blue-700'
                }`}
              >
                {listening ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
              </button>
              <div className="mt-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
                {listening ? 'Listening… click to stop' : speechSupported ? 'Click the microphone and start speaking' : 'Voice capture unavailable in this browser'}
              </div>
              {speechError && (
                <div className="mt-2 text-[11.5px] text-amber-700 dark:text-amber-400">
                  {speechError}
                </div>
              )}
            </div>
          )}

          <div>
            <label htmlFor="messy-notes-input" className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              {tab === 'voice' ? 'Captured transcript (editable)' : 'Rough bullet points or raw transcript'}
            </label>
            <textarea
              id="messy-notes-input"
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. launch meeting notes - design done friday, qa starts monday led by alex, need pricing page review, compare tier A $12 vs tier B $24..."
              className="w-full resize-y rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-[16px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:text-xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          {(loading || output) && (
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
              <div className="mb-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Formatted Preview
              </div>
              <div className="max-h-44 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
                {output || (
                  <span className="flex items-center gap-1.5 text-zinc-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Structuring your notes with Gemini…
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-end gap-2 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="h-8 rounded-lg px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
          {output && !loading ? (
            <button
              type="button"
              onClick={() => {
                onInsertFormatted(output);
                setNotes('');
                setOutput('');
                onClose();
              }}
              className="flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Insert into document</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFormat}
              disabled={!notes.trim() || loading}
              className="flex h-8 items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              <span>{loading ? 'Formatting…' : 'Format with Gemini'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
