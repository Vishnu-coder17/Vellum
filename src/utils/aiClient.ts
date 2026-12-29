import type { AiAction } from '../types/editor';

export interface StreamAiRequest {
  action: AiAction;
  selectedText?: string;
  customPrompt?: string;
  documentTitle?: string;
  contextSnippet?: string;
  signal?: AbortSignal;
  onDelta: (chunk: string) => void;
}

export interface SsePayload {
  delta?: string;
  done?: boolean;
  error?: string;
}

export function parseSseBuffer(
  buffer: string,
  flush = false,
): { events: SsePayload[]; remainder: string } {
  const parts = buffer.split('\n\n');
  const remainder = flush ? '' : (parts.pop() ?? '');
  const events: SsePayload[] = [];

  for (const part of parts) {
    if (!part.trim()) continue;
    const lines = part.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;
      try {
        events.push(JSON.parse(jsonStr) as SsePayload);
      } catch {
        // skip malformed SSE frame
      }
    }
  }

  return { events, remainder };
}

export async function streamAiCompletion(params: StreamAiRequest): Promise<string> {
  const { action, selectedText = '', customPrompt = '', documentTitle = '', contextSnippet = '', signal, onDelta } = params;

  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      action,
      selectedText,
      customPrompt,
      documentTitle,
      contextSnippet,
    }),
  });

  if (!response.ok) {
    let message = 'AI writing service encountered an error. Please try again.';
    try {
      const data = await response.json();
      if (typeof data?.error === 'string' && data.error.trim()) {
        message = data.error;
      }
    } catch {
      // keep default error message
    }
    throw new Error(message);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('Unable to read streaming response from AI service.');
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  const emitEvents = (events: SsePayload[]) => {
    for (const payload of events) {
      if (payload.error) {
        throw new Error(payload.error);
      }
      if (typeof payload.delta === 'string' && payload.delta.length > 0) {
        fullText += payload.delta;
        onDelta(payload.delta);
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parsed = parseSseBuffer(buffer, false);
    buffer = parsed.remainder;
    emitEvents(parsed.events);
  }

  buffer += decoder.decode();
  if (buffer.trim()) {
    const finalParsed = parseSseBuffer(buffer, true);
    emitEvents(finalParsed.events);
  }

  return fullText;
}

export async function generateDiagramSvg(params: {
  prompt: string;
  documentTitle?: string;
  signal?: AbortSignal;
}): Promise<{ svg: string; title: string }> {
  const response = await fetch('/api/ai/diagram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      prompt: params.prompt,
      documentTitle: params.documentTitle ?? '',
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data?.error === 'string' && data.error.trim()
        ? data.error
        : 'Unable to generate diagram right now. Please try again.',
    );
  }

  if (typeof data?.svg !== 'string' || !data.svg.trim()) {
    throw new Error('Diagram generator returned an empty visual. Please try a different prompt.');
  }

  return { svg: data.svg, title: data.title || params.prompt };
}
