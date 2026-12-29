import type {
  BlockType,
  DocumentBlock,
  SlashCommandItem,
  TableData,
} from '../types/editor';
import { escapeHtml } from './sanitize';

let idCounter = 0;

export function createId(prefix = 'blk'): string {
  idCounter += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

export function createBlock(
  type: BlockType = 'paragraph',
  overrides: Partial<DocumentBlock> = {},
): DocumentBlock {
  const base: DocumentBlock = {
    id: overrides.id ?? createId('blk'),
    type,
    content: overrides.content ?? '',
  };

  if (type === 'checklist') {
    base.checked = overrides.checked ?? false;
  }
  if (type === 'callout') {
    base.calloutTone = overrides.calloutTone ?? 'note';
  }
  if (type === 'code') {
    base.language = overrides.language ?? 'typescript';
  }
  if (type === 'table') {
    base.tableData = overrides.tableData ?? {
      rows: [
        ['Column 1', 'Column 2', 'Column 3'],
        ['', '', ''],
        ['', '', ''],
      ],
    };
  }
  if (type === 'image') {
    base.imageUrl = overrides.imageUrl ?? '';
    base.imageAlt = overrides.imageAlt ?? '';
    base.imageCaption = overrides.imageCaption ?? '';
    base.imageAlignment = overrides.imageAlignment ?? 'center';
  }
  if (type === 'toggle') {
    base.toggleTitle = overrides.toggleTitle ?? '';
    base.toggleOpen = overrides.toggleOpen ?? true;
  }
  if (type === 'diagram') {
    base.diagramSvg = overrides.diagramSvg ?? '';
    base.diagramTitle = overrides.diagramTitle ?? '';
  }

  return base;
}

export const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: 'ai-draft',
    label: 'AI Draft',
    description: 'Write a new section or outline with Gemini',
    keywords: ['ai', 'gemini', 'draft', 'write', 'generate', 'prompt'],
    group: 'Intelligence',
    action: 'ai-draft',
  },
  {
    id: 'diagram',
    label: 'Diagram',
    description: 'Generate a flowchart, timeline, or chart',
    keywords: ['diagram', 'svg', 'chart', 'flowchart', 'timeline', 'visual', 'compare'],
    group: 'Intelligence',
    action: 'ai-diagram',
  },
  {
    id: 'heading1',
    label: 'Heading 1',
    description: 'Large section title',
    keywords: ['h1', 'title', 'heading', 'large'],
    group: 'Structure',
    blockType: 'heading1',
  },
  {
    id: 'heading2',
    label: 'Heading 2',
    description: 'Medium section heading',
    keywords: ['h2', 'subtitle', 'heading', 'section'],
    group: 'Structure',
    blockType: 'heading2',
  },
  {
    id: 'heading3',
    label: 'Heading 3',
    description: 'Small subheading',
    keywords: ['h3', 'heading', 'subheading'],
    group: 'Structure',
    blockType: 'heading3',
  },
  {
    id: 'paragraph',
    label: 'Text',
    description: 'Plain body paragraph',
    keywords: ['p', 'text', 'paragraph', 'body'],
    group: 'Structure',
    blockType: 'paragraph',
  },
  {
    id: 'bullet',
    label: 'Bullet List',
    description: 'Simple unordered list item',
    keywords: ['ul', 'bullet', 'list', 'dots'],
    group: 'Structure',
    blockType: 'bullet',
  },
  {
    id: 'numbered',
    label: 'Numbered List',
    description: 'Sequential ordered list item',
    keywords: ['ol', 'number', 'ordered', 'list'],
    group: 'Structure',
    blockType: 'numbered',
  },
  {
    id: 'checklist',
    label: 'Checklist',
    description: 'Trackable to-do item with checkbox',
    keywords: ['todo', 'task', 'check', 'checkbox', 'checklist'],
    group: 'Structure',
    blockType: 'checklist',
  },
  {
    id: 'callout',
    label: 'Callout Box',
    description: 'Subtle highlighted note, tip, or warning',
    keywords: ['callout', 'note', 'tip', 'warning', 'box', 'aside'],
    group: 'Media & Data',
    blockType: 'callout',
  },
  {
    id: 'blockquote',
    label: 'Blockquote',
    description: 'Editorial pull quote or citation',
    keywords: ['quote', 'blockquote', 'cite'],
    group: 'Structure',
    blockType: 'blockquote',
  },
  {
    id: 'table',
    label: 'Table',
    description: 'Structured editable grid with rows and columns',
    keywords: ['table', 'grid', 'rows', 'columns', 'data'],
    group: 'Media & Data',
    blockType: 'table',
  },
  {
    id: 'code',
    label: 'Code Block',
    description: 'Monospace snippet with copy button',
    keywords: ['code', 'snippet', 'pre', 'mono', 'dev'],
    group: 'Media & Data',
    blockType: 'code',
  },
  {
    id: 'image',
    label: 'Image',
    description: 'Insert via URL or upload from your device',
    keywords: ['image', 'photo', 'picture', 'upload', 'media'],
    group: 'Media & Data',
    action: 'image-modal',
  },
  {
    id: 'toggle',
    label: 'Toggle',
    description: 'Collapsible FAQ, note, or study block',
    keywords: ['toggle', 'collapse', 'accordion', 'faq', 'details', 'study', 'expand'],
    group: 'Structure',
    blockType: 'toggle',
  },
  {
    id: 'divider',
    label: 'Divider',
    description: 'Subtle horizontal rule between sections',
    keywords: ['divider', 'hr', 'line', 'rule', 'separator'],
    group: 'Media & Data',
    blockType: 'divider',
  },
];

export function filterSlashCommands(query: string): SlashCommandItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return SLASH_COMMANDS;
  return SLASH_COMMANDS.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.includes(q)),
  );
}

export function getNumberedIndex(blocks: DocumentBlock[], index: number): number {
  let count = 0;
  for (let i = index; i >= 0; i -= 1) {
    if (blocks[i]?.type === 'numbered') {
      count += 1;
    } else {
      break;
    }
  }
  return count;
}

export function detectMarkdownShortcut(rawText: string): {
  type: BlockType;
  remainder: string;
} | null {
  const text = rawText.replace(/\u00a0/g, ' ');
  if (text.startsWith('# ')) return { type: 'heading1', remainder: text.slice(2) };
  if (text.startsWith('## ')) return { type: 'heading2', remainder: text.slice(3) };
  if (text.startsWith('### ')) return { type: 'heading3', remainder: text.slice(4) };
  if (text.startsWith('- ') || text.startsWith('* ')) return { type: 'bullet', remainder: text.slice(2) };
  if (/^\d+\.\s/.test(text)) return { type: 'numbered', remainder: text.replace(/^\d+\.\s/, '') };
  if (text.startsWith('[] ') || text.startsWith('[ ] ')) {
    return { type: 'checklist', remainder: text.replace(/^\[\s?\]\s/, '') };
  }
  if (text.startsWith('> ')) return { type: 'blockquote', remainder: text.slice(2) };
  if (text === '---' || text === '—-') return { type: 'divider', remainder: '' };
  return null;
}

export function addTableRow(data: TableData): TableData {
  const colCount = data.rows[0]?.length ?? 3;
  return {
    rows: [...data.rows, Array.from({ length: colCount }, () => '')],
  };
}

export function removeTableRow(data: TableData, rowIndex: number): TableData {
  if (data.rows.length <= 2 || rowIndex <= 0) return data;
  return {
    rows: data.rows.filter((_, idx) => idx !== rowIndex),
  };
}

export function addTableColumn(data: TableData): TableData {
  return {
    rows: data.rows.map((row, idx) => [...row, idx === 0 ? `Column ${row.length + 1}` : '']),
  };
}

export function removeTableColumn(data: TableData, colIndex: number): TableData {
  const colCount = data.rows[0]?.length ?? 0;
  if (colCount <= 1) return data;
  return {
    rows: data.rows.map((row) => row.filter((_, idx) => idx !== colIndex)),
  };
}

/**
 * Converts plain markdown-ish text from Gemini AI drafts into structured DocumentBlocks.
 */
export function parseDraftTextToBlocks(text: string): DocumentBlock[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: DocumentBlock[] = [];
  let paragraphLines: string[] = [];
  let tableLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) return;
    const joined = paragraphLines.join(' ').trim();
    if (joined) {
      blocks.push(createBlock('paragraph', { content: formatBasicInline(joined) }));
    }
    paragraphLines = [];
  };

  const flushTable = () => {
    if (tableLines.length === 0) return;
    const parsedRows: string[][] = [];
    for (const rowLine of tableLines) {
      const cells = rowLine
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim());
      // Skip separator rows like | --- | --- |
      const isSeparator = cells.every((c) => /^:?-{2,}:?$/.test(c));
      if (!isSeparator && cells.some(Boolean)) {
        parsedRows.push(cells);
      }
    }
    if (parsedRows.length >= 2) {
      const colCount = Math.max(...parsedRows.map((r) => r.length));
      const normalizedRows = parsedRows.map((r) =>
        Array.from({ length: colCount }, (_, idx) => r[idx] ?? ''),
      );
      blocks.push(createBlock('table', { tableData: { rows: normalizedRows } }));
    } else if (parsedRows.length === 1) {
      blocks.push(createBlock('paragraph', { content: formatBasicInline(parsedRows[0].join(' · ')) }));
    }
    tableLines = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushTable();
      flushParagraph();
      continue;
    }
    if (line.startsWith('|') && line.endsWith('|')) {
      flushParagraph();
      tableLines.push(line);
      continue;
    }
    flushTable();

    if (line.startsWith('### ')) {
      flushParagraph();
      blocks.push(createBlock('heading3', { content: formatBasicInline(line.slice(4)) }));
    } else if (line.startsWith('## ')) {
      flushParagraph();
      blocks.push(createBlock('heading2', { content: formatBasicInline(line.slice(3)) }));
    } else if (line.startsWith('# ')) {
      flushParagraph();
      blocks.push(createBlock('heading1', { content: formatBasicInline(line.slice(2)) }));
    } else if (line.startsWith('- [ ] ') || line.startsWith('- [x] ') || line.startsWith('- [X] ')) {
      flushParagraph();
      const checked = line[3].toLowerCase() === 'x';
      blocks.push(createBlock('checklist', { content: formatBasicInline(line.slice(6)), checked }));
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      flushParagraph();
      blocks.push(createBlock('bullet', { content: formatBasicInline(line.slice(2)) }));
    } else if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      blocks.push(createBlock('numbered', { content: formatBasicInline(line.replace(/^\d+\.\s+/, '')) }));
    } else if (line.startsWith('> ')) {
      flushParagraph();
      blocks.push(createBlock('blockquote', { content: formatBasicInline(line.slice(2)) }));
    } else if (line === '---') {
      flushParagraph();
      blocks.push(createBlock('divider'));
    } else {
      paragraphLines.push(line);
    }
  }

  flushTable();
  flushParagraph();
  return blocks;
}

function formatBasicInline(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}
