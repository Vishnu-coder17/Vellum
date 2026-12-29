import type { DocumentBlock, DocumentItem, TypographyTheme } from '../types/editor';
import { escapeHtml, isSafeImageUrl, isSafeLinkUrl, sanitizeInlineHtml, sanitizeSvg, stripHtmlToText } from './sanitize';

function inlineHtmlToMarkdown(html: string): string {
  if (!html) return '';
  let md = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<a\s+[^>]*href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a>/gi, (_m, h1, h2, h3, label) => {
      const href = String(h1 ?? h2 ?? h3 ?? '');
      const cleanLabel = stripHtmlToText(label);
      return isSafeLinkUrl(href) ? `[${cleanLabel || href}](${href})` : cleanLabel;
    })
    .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<(em|i)>([\s\S]*?)<\/\1>/gi, '*$2*')
    .replace(/<(s|strike|del)>([\s\S]*?)<\/\1>/gi, '~~$2~~')
    .replace(/<u>([\s\S]*?)<\/u>/gi, '<u>$1</u>')
    .replace(/<code>([\s\S]*?)<\/code>/gi, '`$1`');

  md = md
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  return md.trim();
}

export function exportToMarkdown(doc: DocumentItem): string {
  const lines: string[] = [];
  if (doc.title.trim()) {
    lines.push(`# ${doc.title.trim()}`);
    lines.push('');
  }

  let numberedCounter = 0;

  for (const block of doc.blocks) {
    if (block.type === 'numbered') {
      numberedCounter += 1;
    } else {
      numberedCounter = 0;
    }

    switch (block.type) {
      case 'heading1':
        lines.push(`# ${inlineHtmlToMarkdown(block.content)}`);
        lines.push('');
        break;
      case 'heading2':
        lines.push(`## ${inlineHtmlToMarkdown(block.content)}`);
        lines.push('');
        break;
      case 'heading3':
        lines.push(`### ${inlineHtmlToMarkdown(block.content)}`);
        lines.push('');
        break;
      case 'paragraph': {
        const text = inlineHtmlToMarkdown(block.content);
        if (text) {
          lines.push(text);
          lines.push('');
        }
        break;
      }
      case 'bullet':
        lines.push(`- ${inlineHtmlToMarkdown(block.content)}`);
        break;
      case 'numbered':
        lines.push(`${numberedCounter}. ${inlineHtmlToMarkdown(block.content)}`);
        break;
      case 'checklist':
        lines.push(`- [${block.checked ? 'x' : ' '}] ${inlineHtmlToMarkdown(block.content)}`);
        break;
      case 'blockquote':
        lines.push(`> ${inlineHtmlToMarkdown(block.content)}`);
        lines.push('');
        break;
      case 'callout': {
        const tone = (block.calloutTone ?? 'note').toUpperCase();
        lines.push(`> **${tone}:** ${inlineHtmlToMarkdown(block.content)}`);
        lines.push('');
        break;
      }
      case 'code': {
        const lang = block.language ?? '';
        lines.push(`\`\`\`${lang}`);
        lines.push(block.content);
        lines.push('```');
        lines.push('');
        break;
      }
      case 'divider':
        lines.push('---');
        lines.push('');
        break;
      case 'table': {
        const rows = block.tableData?.rows ?? [];
        if (rows.length > 0) {
          const colCount = Math.max(...rows.map((r) => r.length));
          const formatRow = (r: string[]) =>
            `| ${Array.from({ length: colCount }, (_, i) => inlineHtmlToMarkdown(r[i] ?? '').replace(/\|/g, '\\|')).join(' | ')} |`;
          lines.push(formatRow(rows[0]));
          lines.push(`| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`);
          for (let i = 1; i < rows.length; i += 1) {
            lines.push(formatRow(rows[i]));
          }
          lines.push('');
        }
        break;
      }
      case 'image': {
        const url = block.imageUrl ?? '';
        if (isSafeImageUrl(url)) {
          const alt = (block.imageCaption || block.imageAlt || 'Image').replace(/[\[\]]/g, '');
          lines.push(`![${alt}](${url})`);
          if (block.imageCaption?.trim()) {
            lines.push(`*${block.imageCaption.trim()}*`);
          }
          lines.push('');
        }
        break;
      }
      case 'toggle': {
        const summary = (block.toggleTitle || 'Details').trim();
        lines.push(`<details><summary>${escapeHtml(summary)}</summary>`);
        lines.push('');
        lines.push(inlineHtmlToMarkdown(block.content));
        lines.push('');
        lines.push('</details>');
        lines.push('');
        break;
      }
      case 'diagram': {
        if (block.diagramTitle?.trim()) {
          lines.push(`> **Diagram:** ${block.diagramTitle.trim()}`);
          lines.push('');
        }
        break;
      }
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

function getFontStackForTheme(theme: TypographyTheme): string {
  switch (theme) {
    case 'serif':
      return '"Source Serif 4", Georgia, "Times New Roman", serif';
    case 'mono':
      return '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
    case 'sans':
    default:
      return '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  }
}

function renderBlockToHtml(block: DocumentBlock): string {
  switch (block.type) {
    case 'heading1':
      return `<h1>${sanitizeInlineHtml(block.content)}</h1>`;
    case 'heading2':
      return `<h2>${sanitizeInlineHtml(block.content)}</h2>`;
    case 'heading3':
      return `<h3>${sanitizeInlineHtml(block.content)}</h3>`;
    case 'paragraph':
      return block.content ? `<p>${sanitizeInlineHtml(block.content)}</p>` : '';
    case 'bullet':
      return `<li>${sanitizeInlineHtml(block.content)}</li>`;
    case 'numbered':
      return `<li>${sanitizeInlineHtml(block.content)}</li>`;
    case 'checklist':
      return `<div class="checklist"><input type="checkbox" ${block.checked ? 'checked' : ''} disabled /> <span class="${block.checked ? 'done' : ''}">${sanitizeInlineHtml(block.content)}</span></div>`;
    case 'blockquote':
      return `<blockquote>${sanitizeInlineHtml(block.content)}</blockquote>`;
    case 'callout': {
      const tone = block.calloutTone ?? 'note';
      const label = tone.charAt(0).toUpperCase() + tone.slice(1);
      return `<aside class="callout callout-${escapeHtml(tone)}"><div class="callout-label">${escapeHtml(label)}</div><div>${sanitizeInlineHtml(block.content)}</div></aside>`;
    }
    case 'code':
      return `<pre><code>${escapeHtml(block.content)}</code></pre>`;
    case 'divider':
      return '<hr />';
    case 'table': {
      const rows = block.tableData?.rows ?? [];
      if (rows.length === 0) return '';
      const head = `<thead><tr>${rows[0].map((c) => `<th>${sanitizeInlineHtml(c)}</th>`).join('')}</tr></thead>`;
      const bodyRows = rows
        .slice(1)
        .map((r) => `<tr>${r.map((c) => `<td>${sanitizeInlineHtml(c)}</td>`).join('')}</tr>`)
        .join('');
      return `<table>${head}${bodyRows ? `<tbody>${bodyRows}</tbody>` : ''}</table>`;
    }
    case 'image': {
      const url = block.imageUrl ?? '';
      if (!isSafeImageUrl(url)) return '';
      const align = block.imageAlignment ?? 'center';
      const alt = escapeHtml(block.imageAlt || block.imageCaption || 'Document image');
      const caption = block.imageCaption?.trim()
        ? `<figcaption>${escapeHtml(block.imageCaption.trim())}</figcaption>`
        : '';
      return `<figure class="img-${escapeHtml(align)}"><img src="${escapeHtml(url)}" alt="${alt}" />${caption}</figure>`;
    }
    case 'toggle': {
      const summary = escapeHtml((block.toggleTitle || 'Toggle section').trim());
      return `<details class="toggle-block"><summary>${summary}</summary><div class="toggle-body">${sanitizeInlineHtml(block.content)}</div></details>`;
    }
    case 'diagram': {
      const svg = block.diagramSvg ? sanitizeSvg(block.diagramSvg) : '';
      if (!svg) return '';
      const caption = block.diagramTitle?.trim()
        ? `<figcaption>${escapeHtml(block.diagramTitle.trim())}</figcaption>`
        : '';
      return `<figure class="diagram-block">${svg}${caption}</figure>`;
    }
    default:
      return '';
  }
}

export function exportToHtml(doc: DocumentItem, theme: TypographyTheme = 'sans'): string {
  const parts: string[] = [];
  let i = 0;
  while (i < doc.blocks.length) {
    const block = doc.blocks[i];
    if (block.type === 'bullet') {
      const items: string[] = [];
      while (i < doc.blocks.length && doc.blocks[i].type === 'bullet') {
        items.push(renderBlockToHtml(doc.blocks[i]));
        i += 1;
      }
      parts.push(`<ul>${items.join('')}</ul>`);
      continue;
    }
    if (block.type === 'numbered') {
      const items: string[] = [];
      while (i < doc.blocks.length && doc.blocks[i].type === 'numbered') {
        items.push(renderBlockToHtml(doc.blocks[i]));
        i += 1;
      }
      parts.push(`<ol>${items.join('')}</ol>`);
      continue;
    }
    const rendered = renderBlockToHtml(block);
    if (rendered) parts.push(rendered);
    i += 1;
  }

  const safeTitle = escapeHtml(doc.title.trim() || 'Untitled Document');
  const fontStack = getFontStackForTheme(theme);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 56px 24px 80px;
      font-family: ${fontStack};
      font-size: 16px;
      line-height: 1.7;
      color: #18181b;
      background: #ffffff;
    }
    main { max-width: 720px; margin: 0 auto; }
    .doc-title { font-size: 2.25rem; line-height: 1.2; letter-spacing: -0.025em; margin: 0 0 1.5rem; font-weight: 700; }
    h1 { font-size: 1.75rem; line-height: 1.25; letter-spacing: -0.02em; margin: 2rem 0 0.75rem; }
    h2 { font-size: 1.35rem; line-height: 1.3; letter-spacing: -0.015em; margin: 1.75rem 0 0.6rem; }
    h3 { font-size: 1.1rem; line-height: 1.4; margin: 1.4rem 0 0.5rem; }
    p { margin: 0 0 1rem; }
    ul, ol { margin: 0 0 1rem; padding-left: 1.5rem; }
    li { margin-bottom: 0.35rem; }
    blockquote {
      margin: 1.25rem 0;
      padding: 0.25rem 0 0.25rem 1.25rem;
      color: #52525b;
      font-style: italic;
      border-left: 1px solid #d4d4d8;
    }
    pre {
      background: #f4f4f5;
      border: 1px solid #e4e4e7;
      border-radius: 10px;
      padding: 16px;
      overflow-x: auto;
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 0.875rem;
      line-height: 1.6;
    }
    code {
      font-family: "JetBrains Mono", ui-monospace, monospace;
      font-size: 0.875em;
      background: #f4f4f5;
      padding: 0.12em 0.35em;
      border-radius: 4px;
    }
    pre code { background: transparent; padding: 0; }
    hr { border: 0; border-top: 1px solid #e4e4e7; margin: 2rem 0; }
    table { width: 100%; border-collapse: collapse; margin: 1.25rem 0; font-size: 0.9375rem; }
    th, td { border: 1px solid #e4e4e7; padding: 10px 12px; text-align: left; }
    th { background: #fafafa; font-weight: 600; }
    .callout {
      margin: 1.25rem 0;
      padding: 14px 16px;
      border-radius: 10px;
      border: 1px solid #e4e4e7;
      background: #f4f4f5;
    }
    .callout-note { background: #eff6ff; border-color: #dbeafe; }
    .callout-tip { background: #f0fdf4; border-color: #dcfce7; }
    .callout-warning { background: #fffbeb; border-color: #fef3c7; }
    .callout-important { background: #fef2f2; border-color: #fee2e2; }
    .callout-label { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.02em; margin-bottom: 4px; color: #3f3f46; }
    .checklist { display: flex; align-items: baseline; gap: 8px; margin-bottom: 0.4rem; }
    .checklist .done { text-decoration: line-through; color: #71717a; }
    figure { margin: 1.5rem 0; }
    figure img { max-width: 100%; border-radius: 10px; display: block; }
    figure.img-left img { max-width: 65%; margin-right: auto; }
    figure.img-center img { max-width: 82%; margin-left: auto; margin-right: auto; }
    figure.img-full img { width: 100%; }
    figcaption { font-size: 0.8125rem; color: #71717a; margin-top: 8px; text-align: center; }
    figure.img-left figcaption { text-align: left; }
    details.toggle-block { margin: 1rem 0; border: 1px solid #e4e4e7; border-radius: 10px; padding: 12px 16px; background: #fafafa; }
    details.toggle-block summary { font-weight: 600; cursor: pointer; }
    details.toggle-block .toggle-body { margin-top: 8px; color: #3f3f46; }
    figure.diagram-block { margin: 1.75rem 0; background: transparent; }
    figure.diagram-block svg { width: 100%; height: auto; display: block; }
    a { color: #2563eb; text-decoration: underline; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <main>
    <h1 class="doc-title">${safeTitle}</h1>
    ${parts.join('\n    ')}
  </main>
</body>
</html>
`;
}

export function slugifyFilename(title: string, extension: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  return `${base || 'untitled-document'}.${extension}`;
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
