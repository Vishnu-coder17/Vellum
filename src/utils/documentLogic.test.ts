import test from 'node:test';
import assert from 'node:assert/strict';
import type { DocumentItem } from '../types/editor';
import {
  addTableColumn,
  addTableRow,
  detectMarkdownShortcut,
  filterSlashCommands,
  getNumberedIndex,
  parseDraftTextToBlocks,
  removeTableColumn,
  removeTableRow,
} from './blockOps';
import { countWordsInText, getDocumentStats, getDocumentExcerpt } from './documentStats';
import { exportToHtml, exportToMarkdown, slugifyFilename } from './exporters';
import { applyAutoTypography, findAutoTypographyAtCaret } from './autoTypography';
import { parseSseBuffer } from './aiClient';
import {
  isSafeImageUrl,
  isSafeLinkUrl,
  sanitizeInlineHtml,
  sanitizeSvg,
  stripHtmlToText,
} from './sanitize';

function makeDoc(blocks: DocumentItem['blocks'], title = 'Test Document'): DocumentItem {
  return {
    id: 'doc_test',
    title,
    blocks,
    createdAt: 1000,
    updatedAt: 2000,
  };
}

test('countWordsInText and getDocumentStats compute counts across rich blocks', () => {
  assert.equal(countWordsInText('   '), 0);
  assert.equal(countWordsInText('Hello   world from Vellum'), 4);

  const doc = makeDoc(
    [
      { id: '1', type: 'paragraph', content: 'One <strong>two</strong> three.' },
      { id: '2', type: 'checklist', checked: true, content: 'Four five' },
      {
        id: '3',
        type: 'table',
        content: '',
        tableData: {
          rows: [
            ['Six', 'Seven'],
            ['Eight', 'Nine'],
          ],
        },
      },
      {
        id: '4',
        type: 'image',
        content: '',
        imageUrl: '/src/assets/images/test.jpg',
        imageCaption: 'Ten eleven',
      },
      { id: '5', type: 'divider', content: '' },
    ],
    'Alpha Beta',
  );

  const stats = getDocumentStats(doc);
  assert.equal(stats.words, 13);
  assert.equal(stats.readingTimeMinutes, 1);
  assert.equal(stats.readingTimeLabel, '1 min read');
  assert.equal(getDocumentExcerpt(doc), 'One two three.');
});

test('sanitizeInlineHtml and URL validators block unsafe markup and schemes', () => {
  assert.equal(isSafeLinkUrl('https://example.com'), true);
  assert.equal(isSafeLinkUrl('mailto:hello@example.com'), true);
  assert.equal(isSafeLinkUrl('javascript:alert(1)'), false);
  assert.equal(isSafeLinkUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.equal(isSafeImageUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeImageUrl('https://example.com/pic.png'), true);
  assert.equal(isSafeImageUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);

  const cleaned = sanitizeInlineHtml(
    '<b>Safe</b> <script>alert(1)</script> <a href="javascript:evil()">bad</a> <a href="https://example.com">ok</a>',
  );
  assert.equal(cleaned.includes('<script'), false);
  assert.equal(cleaned.includes('javascript:'), false);
  assert.equal(cleaned.includes('<b>Safe</b>'), true);
  assert.equal(cleaned.includes('https://example.com'), true);
  assert.equal(stripHtmlToText('Hello <strong>world</strong>&nbsp;today'), 'Hello world today');
});

test('exportToMarkdown outputs structured Markdown for every block type', () => {
  const doc = makeDoc(
    [
      { id: 'b1', type: 'heading2', content: 'Overview' },
      { id: 'b2', type: 'paragraph', content: 'Crisp <strong>prose</strong> and <em>tone</em>.' },
      { id: 'b3', type: 'checklist', checked: true, content: 'Ship editor' },
      { id: 'b4', type: 'checklist', checked: false, content: 'Review typography' },
      { id: 'b5', type: 'numbered', content: 'First' },
      { id: 'b6', type: 'numbered', content: 'Second' },
      { id: 'b7', type: 'callout', calloutTone: 'tip', content: 'Use shortcuts.' },
      {
        id: 'b8',
        type: 'table',
        content: '',
        tableData: {
          rows: [
            ['Key', 'Action'],
            ['Cmd+B', 'Bold'],
          ],
        },
      },
      { id: 'b9', type: 'code', language: 'ts', content: 'const x = 1;' },
      { id: 'b10', type: 'divider', content: '' },
      {
        id: 'b11',
        type: 'image',
        content: '',
        imageUrl: 'https://example.com/photo.jpg',
        imageCaption: 'Desk setup',
      },
    ],
    'Guide',
  );

  const md = exportToMarkdown(doc);
  assert.ok(md.includes('# Guide'));
  assert.ok(md.includes('## Overview'));
  assert.ok(md.includes('Crisp **prose** and *tone*.'));
  assert.ok(md.includes('- [x] Ship editor'));
  assert.ok(md.includes('- [ ] Review typography'));
  assert.ok(md.includes('1. First'));
  assert.ok(md.includes('2. Second'));
  assert.ok(md.includes('> **TIP:** Use shortcuts.'));
  assert.ok(md.includes('| Key | Action |'));
  assert.ok(md.includes('```ts\nconst x = 1;\n```'));
  assert.ok(md.includes('---'));
  assert.ok(md.includes('![Desk setup](https://example.com/photo.jpg)'));
});

test('exportToHtml escapes titles and untrusted code blocks safely', () => {
  const doc = makeDoc(
    [
      { id: 'c1', type: 'code', language: 'html', content: '<script>alert("xss")</script>' },
      { id: 'i1', type: 'image', content: '', imageUrl: 'javascript:alert(1)', imageCaption: 'Bad' },
    ],
    'Title <With> Tags',
  );
  const html = exportToHtml(doc, 'serif');
  assert.ok(html.includes('<title>Title &lt;With&gt; Tags</title>'));
  assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));
  assert.equal(html.includes('javascript:alert(1)'), false);
  assert.ok(html.includes('Source Serif 4'));
  assert.equal(slugifyFilename('My Draft: 2026!', 'md'), 'my-draft-2026.md');
});

test('block helpers handle shortcuts, slash filtering, table ops, and AI draft parsing', () => {
  assert.deepEqual(detectMarkdownShortcut('## '), { type: 'heading2', remainder: '' });
  assert.deepEqual(detectMarkdownShortcut('[] Milk'), { type: 'checklist', remainder: 'Milk' });
  assert.deepEqual(detectMarkdownShortcut('---'), { type: 'divider', remainder: '' });
  assert.equal(detectMarkdownShortcut('Plain sentence'), null);

  const aiMatches = filterSlashCommands('draft');
  assert.ok(aiMatches.some((i) => i.id === 'ai-draft'));

  const table = addTableColumn(
    addTableRow({
      rows: [
        ['A', 'B'],
        ['1', '2'],
      ],
    }),
  );
  assert.equal(table.rows.length, 3);
  assert.equal(table.rows[0].length, 3);
  assert.equal(removeTableRow(table, 2).rows.length, 2);
  assert.equal(removeTableColumn(table, 2).rows[0].length, 2);

  const parsed = parseDraftTextToBlocks('## Plan\n\nFirst paragraph.\n- Item one\n- [x] Done');
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].type, 'heading2');
  assert.equal(parsed[1].type, 'paragraph');
  assert.equal(parsed[2].type, 'bullet');
  assert.equal(parsed[3].type, 'checklist');
  assert.equal(parsed[3].checked, true);

  assert.equal(
    getNumberedIndex(
      [
        { id: '1', type: 'paragraph', content: '' },
        { id: '2', type: 'numbered', content: 'A' },
        { id: '3', type: 'numbered', content: 'B' },
      ],
      2,
    ),
    2,
  );
});

test('sanitizeSvg strips unsafe tags and attributes while keeping safe vector primitives', () => {
  const dirty = `<svg viewBox="0 0 400 200" onclick="alert(1)"><script>alert(1)</script><foreignObject><div>evil</div></foreignObject><iframe src="https://evil.example"></iframe><image href="https://evil.example/x.png" /><rect x="10" y="10" width="120" height="40" onload="evil()" fill="#eff6ff" /><path d="M10 10 L100 10" stroke="#2563eb" /><a xlink:href="javascript:alert(1)"><text x="20" y="35">Bad</text></a><text x="20" y="35">Step One</text></svg>`;
  const cleaned = sanitizeSvg(dirty);
  assert.ok(cleaned.startsWith('<svg'));
  assert.equal(/<script/i.test(cleaned), false);
  assert.equal(/<foreignObject/i.test(cleaned), false);
  assert.equal(/<iframe/i.test(cleaned), false);
  assert.equal(/<image/i.test(cleaned), false);
  assert.equal(/\son(click|load)\s*=/i.test(cleaned), false);
  assert.equal(/xlink:href|href=|javascript:/i.test(cleaned), false);
  assert.ok(cleaned.includes('<rect'));
  assert.ok(cleaned.includes('<path'));
  assert.ok(cleaned.includes('Step One'));
  assert.equal(sanitizeSvg('<div>Not an SVG</div>'), '');
});

test('sanitizeSvg strips full-canvas outer background rect while keeping inner node rects', () => {
  const boxedPercent = `<svg viewBox="0 0 800 400"><rect x="0" y="0" width="100%" height="100%" rx="14" fill="#ffffff" stroke="#e4e4e7"/><rect x="40" y="60" width="180" height="80" rx="10" fill="#eff6ff" stroke="#2563eb"/><text x="130" y="105">Node A</text></svg>`;
  const cleanedPercent = sanitizeSvg(boxedPercent);
  assert.equal((cleanedPercent.match(/<rect\b/gi) ?? []).length, 1);
  assert.equal(cleanedPercent.includes('width="100%"'), false);
  assert.ok(cleanedPercent.includes('width="180"'));
  assert.ok(cleanedPercent.includes('Node A'));

  const boxedNumeric = `<svg viewBox="0 0 800 400"><rect x="2" y="2" width="796" height="396" rx="12" fill="#f8fafc" stroke="#cbd5e1"/><rect x="100" y="100" width="200" height="90" rx="8" fill="#fef3c7"/><text x="200" y="150">Node B</text></svg>`;
  const cleanedNumeric = sanitizeSvg(boxedNumeric);
  assert.equal((cleanedNumeric.match(/<rect\b/gi) ?? []).length, 1);
  assert.equal(cleanedNumeric.includes('width="796"'), false);
  assert.ok(cleanedNumeric.includes('width="200"'));
  assert.ok(cleanedNumeric.includes('Node B'));
});

test('stats and exporters support toggle and diagram blocks safely', () => {
  const doc = makeDoc(
    [
      {
        id: 't1',
        type: 'toggle',
        toggleTitle: 'FAQ Question',
        toggleOpen: false,
        content: 'Detailed answer here',
      },
      {
        id: 'd1',
        type: 'diagram',
        content: '',
        diagramTitle: 'Launch Timeline',
        diagramSvg:
          '<svg viewBox="0 0 400 160"><script>alert(1)</script><rect x="0" y="0" width="80" height="40" /><text x="10" y="25">Q1</text></svg>',
      },
    ],
    'Visual Brief',
  );

  // Title (2) + toggle title (2) + toggle body (3) + diagram title (2) = 9
  const stats = getDocumentStats(doc);
  assert.equal(stats.words, 9);

  const md = exportToMarkdown(doc);
  assert.ok(md.includes('<details><summary>FAQ Question</summary>'));
  assert.ok(md.includes('Detailed answer here'));
  assert.ok(md.includes('</details>'));
  assert.ok(md.includes('> **Diagram:** Launch Timeline'));

  const html = exportToHtml(doc, 'sans');
  assert.ok(html.includes('<details class="toggle-block"><summary>FAQ Question</summary>'));
  assert.ok(html.includes('Detailed answer here'));
  assert.ok(html.includes('<figure class="diagram-block"><svg'));
  assert.ok(html.includes('<figcaption>Launch Timeline</figcaption>'));
  assert.equal(html.includes('<script>alert(1)</script>'), false);
});

test('slash commands include /diagram and /toggle and AI draft parser handles Markdown tables', () => {
  const diagramMatches = filterSlashCommands('diagram');
  assert.ok(diagramMatches.some((item) => item.id === 'diagram' && item.action === 'ai-diagram'));

  const toggleMatches = filterSlashCommands('toggle');
  assert.ok(toggleMatches.some((item) => item.id === 'toggle' && item.blockType === 'toggle'));

  const parsed = parseDraftTextToBlocks(
    '## Comparison\n\n| Option | Speed | Notes |\n| --- | --- | --- |\n| Alpha | Fast | Best overall |\n| Beta | Steady | Good fallback |\n\nSummary line.',
  );
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].type, 'heading2');
  assert.equal(parsed[1].type, 'table');
  assert.deepEqual(parsed[1].tableData?.rows, [
    ['Option', 'Speed', 'Notes'],
    ['Alpha', 'Fast', 'Best overall'],
    ['Beta', 'Steady', 'Good fallback'],
  ]);
  assert.equal(parsed[2].type, 'paragraph');
});

test('auto-typography converts --, ->, and != accurately without breaking divider shortcut', () => {
  assert.deepEqual(findAutoTypographyAtCaret('Wait--'), {
    start: 4,
    end: 6,
    trigger: '--',
    replacement: '—',
  });
  assert.deepEqual(findAutoTypographyAtCaret('Go->'), {
    start: 2,
    end: 4,
    trigger: '->',
    replacement: '→',
  });
  assert.deepEqual(findAutoTypographyAtCaret('a != '), null);
  assert.deepEqual(findAutoTypographyAtCaret('a !='), {
    start: 2,
    end: 4,
    trigger: '!=',
    replacement: '≠',
  });
  assert.equal(findAutoTypographyAtCaret('---'), null);
  assert.equal(applyAutoTypography('Plan -- draft -> ship, 1 != 2'), 'Plan — draft → ship, 1 ≠ 2');
  assert.deepEqual(detectMarkdownShortcut('—-'), { type: 'divider', remainder: '' });
});

test('parseSseBuffer handles chunked frames and flushes trailing delta without double newline', () => {
  const first = parseSseBuffer('data: {"delta":"Hello "}\n\ndata: {"delta":"wor');
  assert.deepEqual(first.events, [{ delta: 'Hello ' }]);
  assert.equal(first.remainder, 'data: {"delta":"wor');

  const second = parseSseBuffer(`${first.remainder}ld"}\n\ndata: {"error":"Rate limited"}`, false);
  assert.deepEqual(second.events, [{ delta: 'world' }]);
  assert.equal(second.remainder, 'data: {"error":"Rate limited"}');

  const flushed = parseSseBuffer(second.remainder, true);
  assert.deepEqual(flushed.events, [{ error: 'Rate limited' }]);
  assert.equal(flushed.remainder, '');
});


