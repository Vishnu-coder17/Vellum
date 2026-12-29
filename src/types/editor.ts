export type BlockType =
  | 'paragraph'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'bullet'
  | 'numbered'
  | 'checklist'
  | 'blockquote'
  | 'code'
  | 'callout'
  | 'table'
  | 'divider'
  | 'image'
  | 'toggle'
  | 'diagram';

export type CalloutTone = 'note' | 'tip' | 'warning' | 'important';
export type ImageAlignment = 'left' | 'center' | 'full';
export type TypographyTheme = 'sans' | 'serif' | 'mono';
export type ViewMode = 'page' | 'focus';
export type DocumentVibe = 'default' | 'editorial' | 'memo' | 'academic' | 'resume';
export type AiAction =
  | 'improve'
  | 'grammar'
  | 'concise'
  | 'summarize'
  | 'custom'
  | 'draft'
  | 'cite-apa'
  | 'cite-mla'
  | 'format-notes';

export interface TableData {
  rows: string[][];
}

export interface DocumentBlock {
  id: string;
  type: BlockType;
  /** Sanitized inline HTML for text blocks, or raw text for code blocks, or body content for toggle blocks */
  content: string;
  /** Checklist state */
  checked?: boolean;
  /** Callout box styling tone */
  calloutTone?: CalloutTone;
  /** Code block language label */
  language?: string;
  /** Table cell contents (first row is header) */
  tableData?: TableData;
  /** Image block source URL or base64 data URI */
  imageUrl?: string;
  /** Image alt text */
  imageAlt?: string;
  /** Image optional caption */
  imageCaption?: string;
  /** Image alignment inside document flow */
  imageAlignment?: ImageAlignment;
  /** Collapsible toggle summary title */
  toggleTitle?: string;
  /** Collapsible toggle expanded state */
  toggleOpen?: boolean;
  /** Diagram block sanitized SVG markup */
  diagramSvg?: string;
  /** Diagram block prompt / caption title */
  diagramTitle?: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  blocks: DocumentBlock[];
  vibe?: DocumentVibe;
  createdAt: number;
  updatedAt: number;
}

export interface EditorPreferences {
  typography: TypographyTheme;
  viewMode: ViewMode;
  darkMode: boolean;
  sidebarOpen: boolean;
}

export interface DocumentStats {
  words: number;
  characters: number;
  readingTimeMinutes: number;
  readingTimeLabel: string;
}

export interface SlashCommandItem {
  id: string;
  label: string;
  description: string;
  keywords: string[];
  group: 'Structure' | 'Media & Data' | 'Intelligence';
  blockType?: BlockType;
  action?: 'image-modal' | 'ai-draft' | 'ai-diagram';
}

export interface StarterTemplate {
  id: string;
  name: string;
  description: string;
  vibe: DocumentVibe;
  title: string;
  blocks: DocumentBlock[];
}
