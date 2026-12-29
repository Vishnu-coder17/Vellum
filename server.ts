import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

let cachedAiKey = '';
let cachedAiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey) return null;
  if (!cachedAiClient || cachedAiKey !== apiKey) {
    cachedAiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAiClient;
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /\b(502|503|504)\b/.test(msg) || /UNAVAILABLE|ECONNRESET|ETIMEDOUT|fetch failed/i.test(msg);
}

async function withTransientRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries && isTransientError(err)) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

const ALLOWED_ACTIONS = new Set([
  'improve',
  'grammar',
  'concise',
  'summarize',
  'custom',
  'draft',
  'cite-apa',
  'cite-mla',
  'format-notes',
]);

function buildSystemInstruction(action: string): string {
  switch (action) {
    case 'improve':
      return 'You are a meticulous senior editor. Improve the clarity, rhythm, word choice, and polish of the provided text while preserving its exact meaning and voice. Return only the improved text with no preamble, quotes, or meta-commentary.';
    case 'grammar':
      return 'You are an expert proofreader. Fix spelling, grammar, punctuation, and awkward phrasing in the provided text without changing the author\'s meaning or tone. Return only the corrected text with no preamble, quotes, or meta-commentary.';
    case 'concise':
      return 'You are a sharp editor specializing in brevity. Rewrite the provided text to be tighter, clearer, and roughly 30-50% shorter without losing any key facts. Return only the concise rewrite with no preamble, quotes, or meta-commentary.';
    case 'summarize':
      return 'You are an executive editor. Distill the provided text into a crisp, readable summary of its core points (1 to 3 sentences or concise bullet lines starting with "- "). Return only the summary with no preamble.';
    case 'cite-apa':
      return 'You are an academic research librarian. Generate an accurate APA 7th edition reference and parenthetical in-text citation based on the provided text or source details. If exact author/year/URL details are missing, use clean bracketed placeholders like [Author, Year] or [Title] so the user can fill them in cleanly. Return only the formatted in-text citation and reference entry with no extra commentary.';
    case 'cite-mla':
      return 'You are an academic research librarian. Generate an accurate MLA 9th edition in-text citation and Works Cited entry based on the provided text or source details. If exact author/page/source details are missing, use clean bracketed placeholders like [Author] or [Title] so the user can fill them in cleanly. Return only the formatted in-text citation and Works Cited entry with no extra commentary.';
    case 'format-notes':
      return 'You are an executive editor inside a document app. Transform rough spoken transcripts or messy bullet notes into a cleanly formatted, structured document using Markdown: use "## " for logical section headings, concise well-written paragraphs, "- " for bullet points, "- [ ] " for clear action items, and a clean Markdown table (| Col 1 | Col 2 |) when structured comparisons, dates, or owners appear. Return only the formatted document content with no preamble or wrapping code fences.';
    case 'draft':
      return 'You are a skilled writer embedded inside a minimalist document editor. Draft crisp, publication-ready prose matching the user\'s request. You may use clean blank lines to separate paragraphs, "## " for optional subheadings, or "- " for bullet items when helpful. Return only the draft content with no meta-commentary or wrapping code fences.';
    case 'custom':
    default:
      return 'You are a skilled writing collaborator inside a minimalist document editor. Follow the user\'s instruction precisely on the provided text (or generate new text if none is selected). Return only the resulting text with no preamble, quotes, or meta-commentary.';
  }
}

function buildPrompt(params: {
  action: string;
  selectedText: string;
  customPrompt: string;
  documentTitle: string;
  contextSnippet: string;
}): string {
  const { action, selectedText, customPrompt, documentTitle, contextSnippet } = params;
  const parts: string[] = [];

  if (documentTitle) {
    parts.push(`Document title: ${documentTitle}`);
  }

  if (action === 'format-notes') {
    parts.push(`Transform these spoken words or rough notes into a cleanly structured document:\n"""\n${customPrompt || selectedText}\n"""`);
    return parts.join('\n\n');
  }

  if (action === 'draft') {
    if (contextSnippet) {
      parts.push(`Surrounding document context:\n"""\n${contextSnippet}\n"""`);
    }
    parts.push(`Write the following section:\n${customPrompt}`);
    return parts.join('\n\n');
  }

  if (action === 'custom') {
    if (selectedText) {
      parts.push(`Selected text:\n"""\n${selectedText}\n"""`);
      parts.push(`Instruction: ${customPrompt}`);
    } else {
      if (contextSnippet) {
        parts.push(`Document context:\n"""\n${contextSnippet}\n"""`);
      }
      parts.push(`Request: ${customPrompt}`);
    }
    return parts.join('\n\n');
  }

  parts.push(`Text to process:\n"""\n${selectedText}\n"""`);
  return parts.join('\n\n');
}

function stripUnsafeSvgServer(raw: string): string {
  // Extract first <svg ...>...</svg> block
  const match = raw.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return '';
  return match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<image[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(href|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

function formatErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|502|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'Gemini API key is not configured. Please check Settings > Secrets to enable AI writing tools.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || status === 403 || status === 401) {
    return {
      status: 403,
      message: 'Unable to authenticate with Gemini. Please verify your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Please wait a moment and try again, or check your billing plan in Settings > Secrets.',
    };
  }
  if (raw.includes('MODEL_NOT_FOUND') || status === 404) {
    return {
      status: 404,
      message: 'The configured Gemini model could not be reached. Please try again shortly.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: 'AI writing service encountered an error. Please try again in a moment.',
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/ai/diagram', async (req, res) => {
    const body = req.body ?? {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const documentTitle = typeof body.documentTitle === 'string' ? body.documentTitle.trim().slice(0, 200) : '';

    if (!prompt) {
      res.status(400).json({ error: 'Please describe the diagram or visual you want to create.' });
      return;
    }
    if (prompt.length > 1200) {
      res.status(400).json({ error: 'Diagram description is too long (maximum 1,200 characters).' });
      return;
    }
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please check Settings > Secrets to enable diagram generation.',
      });
      return;
    }

    try {
      const interaction = await withTransientRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction:
            'You are an editorial information designer creating ultra-clean, Apple-inspired inline SVG diagrams for a minimalist document editor. ' +
            'Output ONLY a single valid <svg viewBox="0 0 760 320" xmlns="http://www.w3.org/2000/svg" width="100%">...</svg> element with NO markdown fences, NO surrounding text, NO <script>, NO <foreignObject>, NO <image>, and NO external URLs. ' +
            'Design rules: TRANSPARENT background with NO outer background rect and NO outer canvas border box around the entire diagram—let shapes float directly on the page. Use crisp neutral strokes (#e4e4e7, #d4d4d8), #18181b dark headings, #52525b body labels, #2563eb cobalt accent highlights, and soft #eff6ff and #f4f4f5 fills for individual nodes only. ' +
            'Use clean geometric shapes (rounded rect, line, path, circle, polygon arrowheads), legible sans-serif typography (font-family="Plus Jakarta Sans, system-ui, sans-serif", font-size 12-16px), generous padding, zero overlapping text, and clear visual hierarchy. Choose the best layout for the concept: horizontal flowchart, timeline, 2-column comparison card, bar chart, or cycle.',
          input: documentTitle
            ? `Document title: ${documentTitle}\nCreate a clean SVG diagram for: ${prompt}`
            : `Create a clean SVG diagram for: ${prompt}`,
          generation_config: {
            thinking_level: 'minimal',
          },
          store: false,
        }),
      );

      const rawOutput = interaction.output_text ?? '';
      const cleanSvg = stripUnsafeSvgServer(rawOutput);

      if (!cleanSvg) {
        res.status(502).json({ error: 'Could not generate a valid SVG diagram for that prompt. Please try rephrasing.' });
        return;
      }

      res.json({ svg: cleanSvg, title: prompt });
    } catch (err) {
      console.error('Gemini diagram error:', err instanceof Error ? err.message : String(err));
      const formatted = formatErrorMessage(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai', async (req, res) => {
    const body = req.body ?? {};
    const action = typeof body.action === 'string' ? body.action.trim() : '';
    const selectedText = typeof body.selectedText === 'string' ? body.selectedText.trim() : '';
    const customPrompt = typeof body.customPrompt === 'string' ? body.customPrompt.trim() : '';
    const documentTitle = typeof body.documentTitle === 'string' ? body.documentTitle.trim().slice(0, 200) : '';
    const contextSnippet = typeof body.contextSnippet === 'string' ? body.contextSnippet.trim().slice(0, 4000) : '';

    if (!ALLOWED_ACTIONS.has(action)) {
      res.status(400).json({ error: 'Invalid AI action requested.' });
      return;
    }

    if (selectedText.length > 20000) {
      res.status(400).json({ error: 'Selected text is too long (maximum 20,000 characters).' });
      return;
    }

    if (customPrompt.length > 20000) {
      res.status(400).json({ error: 'Input is too long (maximum 20,000 characters).' });
      return;
    }

    if (action !== 'draft' && action !== 'custom' && action !== 'format-notes' && !selectedText) {
      res.status(400).json({ error: 'Please select some text before running this AI action.' });
      return;
    }

    if ((action === 'draft' || action === 'custom') && !customPrompt) {
      res.status(400).json({ error: 'Please enter a prompt describing what you want to write or change.' });
      return;
    }

    if (action === 'format-notes' && !customPrompt && !selectedText) {
      res.status(400).json({ error: 'Please speak or paste some notes first.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please check Settings > Secrets to enable AI writing tools.',
      });
      return;
    }

    const abortController = new AbortController();
    // Use res.on('close') instead of req.on('close'): in Node 18+/22+, req closes as soon
    // as express.json() finishes reading the request body, which prematurely aborts streams.
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    const safeWrite = (payload: Record<string, unknown>) => {
      if (!res.writableEnded && !res.destroyed && !abortController.signal.aborted) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const promptInput = buildPrompt({
        action,
        selectedText,
        customPrompt,
        documentTitle,
        contextSnippet,
      });
      const systemInstruction = buildSystemInstruction(action);

      const stream = await withTransientRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: systemInstruction,
          input: promptInput,
          generation_config: {
            thinking_level: 'minimal',
          },
          stream: true,
          store: false,
        }),
      );

      let emittedAny = false;
      for await (const event of stream) {
        if (abortController.signal.aborted || res.destroyed) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          emittedAny = true;
          safeWrite({ delta: event.delta.text });
        }
      }

      if (!emittedAny && !abortController.signal.aborted) {
        safeWrite({ error: 'No text was returned by the model. Please try rephrasing your prompt.' });
      } else if (!abortController.signal.aborted) {
        safeWrite({ done: true });
      }
      if (!res.writableEnded) res.end();
    } catch (err) {
      if (!abortController.signal.aborted) {
        console.error('Gemini API error:', err instanceof Error ? err.message : String(err));
        const formatted = formatErrorMessage(err);
        safeWrite({ error: formatted.message });
        if (!res.writableEnded) res.end();
      }
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vellum server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
