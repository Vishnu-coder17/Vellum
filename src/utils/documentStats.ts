import type { DocumentBlock, DocumentItem, DocumentStats } from '../types/editor';
import { stripHtmlToText } from './sanitize';

const WORDS_PER_MINUTE = 220;

export function countWordsInText(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function extractBlockText(block: DocumentBlock): string {
  switch (block.type) {
    case 'divider':
      return '';
    case 'image':
      return (block.imageCaption ?? '').trim();
    case 'diagram':
      return (block.diagramTitle ?? '').trim();
    case 'toggle':
      return `${block.toggleTitle ?? ''} ${stripHtmlToText(block.content)}`.trim();
    case 'table':
      return (block.tableData?.rows ?? [])
        .flat()
        .map((cell) => stripHtmlToText(cell))
        .filter(Boolean)
        .join(' ');
    case 'code':
      return block.content ?? '';
    default:
      return stripHtmlToText(block.content);
  }
}

export function getDocumentStats(doc: Pick<DocumentItem, 'title' | 'blocks'>): DocumentStats {
  const parts: string[] = [];
  if (doc.title?.trim()) {
    parts.push(doc.title.trim());
  }
  for (const block of doc.blocks) {
    const text = extractBlockText(block);
    if (text) parts.push(text);
  }

  const combined = parts.join(' ');
  const words = countWordsInText(combined);
  const characters = combined.length;
  const readingTimeMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
  const readingTimeLabel = words === 0 ? '< 1 min read' : `${readingTimeMinutes} min read`;

  return {
    words,
    characters,
    readingTimeMinutes,
    readingTimeLabel,
  };
}

export function getDocumentExcerpt(doc: DocumentItem, maxLength = 96): string {
  for (const block of doc.blocks) {
    if (block.type === 'divider' || block.type === 'image' || block.type === 'table') continue;
    const text = extractBlockText(block);
    if (text) {
      return text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text;
    }
  }
  return 'Empty document';
}

export function formatRelativeDate(timestamp: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getDocumentContextSnippet(blocks: DocumentBlock[], activeBlockId?: string): string {
  const parts: string[] = [];
  for (const b of blocks) {
    if (b.id === activeBlockId) break;
    const txt = extractBlockText(b);
    if (txt) parts.push(txt);
  }
  const joined = parts.join('\n');
  return joined.length > 2500 ? joined.slice(-2500) : joined;
}
