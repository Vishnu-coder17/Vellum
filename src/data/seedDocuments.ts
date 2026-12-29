import type { DocumentItem } from '../types/editor';

export function createSeedDocuments(): DocumentItem[] {
  const now = Date.now();
  return [
    {
      id: 'doc_craft_of_quiet_software',
      title: 'The Craft of Quiet Software',
      createdAt: now - 1000 * 60 * 60 * 24 * 3,
      updatedAt: now - 1000 * 60 * 14,
      blocks: [
        {
          id: 'blk_intro_img',
          type: 'image',
          content: '',
          imageUrl: '/src/assets/images/sample_workspace_desk_1798464913854.jpg',
          imageAlt: 'Sunlit oak writing desk with a fountain pen and open linen notebook',
          imageCaption: 'A calm writing surface invites clearer thinking before a single word is typed.',
          imageAlignment: 'full',
        },
        {
          id: 'blk_lead',
          type: 'paragraph',
          content:
            'Most modern word processors greet you with hundreds of chrome buttons, nested ribbons, and competing pop-ups before your first sentence exists. <strong>Quiet software</strong> takes the opposite stance: it recedes into the background so attention stays anchored to ideas, structure, and rhythm.',
        },
        {
          id: 'blk_h2_1',
          type: 'heading2',
          content: 'Principles for Faster, Calmer Writing',
        },
        {
          id: 'blk_p_1',
          type: 'paragraph',
          content:
            'Select any phrase in this document to summon the floating formatting toolbar—or press <code>/</code> on a fresh line to insert headings, callouts, checklists, tables, images, or an <em>AI Draft</em> powered by Gemini.',
        },
        {
          id: 'blk_callout_1',
          type: 'callout',
          calloutTone: 'note',
          content:
            '<strong>Quick tip:</strong> Switch between <strong>Clean Page View</strong> and <strong>Focus Canvas</strong> in the top bar, or try the Editorial Serif typeface for long-form essays and monographs.',
        },
        {
          id: 'blk_h3_checklist',
          type: 'heading3',
          content: 'Try these features in your first minute',
        },
        {
          id: 'blk_check_1',
          type: 'checklist',
          checked: true,
          content: 'Read a paragraph in Clean Page View with generous margins',
        },
        {
          id: 'blk_check_2',
          type: 'checklist',
          checked: false,
          content: 'Highlight any sentence and click <strong>Ask AI</strong> to polish or condense it',
        },
        {
          id: 'blk_check_3',
          type: 'checklist',
          checked: false,
          content: 'Type <code>/</code> on a new line to insert a table, divider, or image',
        },
        {
          id: 'blk_check_4',
          type: 'checklist',
          checked: false,
          content: 'Export this document as a crisp PDF, Markdown file, or standalone HTML page',
        },
        {
          id: 'blk_quote_1',
          type: 'blockquote',
          content:
            'Good typography is to prose what clean acoustics are to music: you stop noticing the room and simply hear the thought.',
        },
        {
          id: 'blk_h2_table',
          type: 'heading2',
          content: 'Keyboard & Formatting Reference',
        },
        {
          id: 'blk_table_1',
          type: 'table',
          content: '',
          tableData: {
            rows: [
              ['Shortcut', 'Action', 'Where it works'],
              ['# / ##', 'Convert line to Heading 1 or 2', 'Start of any line'],
              ['- / []', 'Start a bullet list or checklist', 'Start of any line'],
              ['/', 'Open the floating slash command palette', 'Empty line or start'],
              ['⌘B / ⌘I', 'Toggle bold or italic emphasis', 'Selected text'],
            ],
          },
        },
        {
          id: 'blk_h3_code',
          type: 'heading3',
          content: 'Structured Content Model',
        },
        {
          id: 'blk_code_1',
          type: 'code',
          language: 'typescript',
          content: `interface DocumentBlock {\n  id: string;\n  type: 'paragraph' | 'heading1' | 'heading2' | 'checklist' | 'table' | 'image';\n  content: string;\n}`,
        },
        {
          id: 'blk_end_p',
          type: 'paragraph',
          content: '',
        },
      ],
    },
    {
      id: 'doc_paper_and_proportion',
      title: 'On Paper & Proportion',
      createdAt: now - 1000 * 60 * 60 * 24 * 7,
      updatedAt: now - 1000 * 60 * 60 * 5,
      blocks: [
        {
          id: 'blk_paper_img',
          type: 'image',
          content: '',
          imageUrl: '/src/assets/images/sample_paper_texture_1798464916429.jpg',
          imageAlt: 'Macro photograph of stacked archival cotton rag paper edges',
          imageCaption: 'Figure 1 — Archival cotton sheets showing deckle texture under directional light.',
          imageAlignment: 'center',
        },
        {
          id: 'blk_paper_p1',
          type: 'paragraph',
          content:
            'The ISO A4 sheet has endured for over a century because its <code>1 : √2</code> aspect ratio feels effortlessly balanced to the human eye. Whether viewed as a printed booklet or a centered digital card, generous margins frame prose with calm authority.',
        },
        {
          id: 'blk_paper_h2',
          type: 'heading2',
          content: 'Line Length & Reading Comfort',
        },
        {
          id: 'blk_paper_p2',
          type: 'paragraph',
          content:
            'Typographers have long observed that lines between <strong>60 and 75 characters</strong> minimize eye fatigue during extended reading. Too wide, and the eye loses its place on the return sweep; too narrow, and sentences fragment into choppy rhythms.',
        },
        {
          id: 'blk_paper_bullets_1',
          type: 'bullet',
          content: '<strong>Sans-serif</strong> excels for specifications, product briefs, and fast scanning.',
        },
        {
          id: 'blk_paper_bullets_2',
          type: 'bullet',
          content: '<strong>Editorial serif</strong> invites slower, deeper immersion for essays and narratives.',
        },
        {
          id: 'blk_paper_bullets_3',
          type: 'bullet',
          content: '<strong>Monospace</strong> clarifies technical notes, API drafts, and structured outlines.',
        },
        {
          id: 'blk_paper_callout',
          type: 'callout',
          calloutTone: 'tip',
          content:
            'Use <strong>Export PDF</strong> in the top bar at any time to generate a clean, chrome-free A4 printout with preserved typography and page-break awareness.',
        },
      ],
    },
    {
      id: 'doc_product_brief_template',
      title: 'Q1 Product Brief — Draft',
      createdAt: now - 1000 * 60 * 60 * 24 * 1,
      updatedAt: now - 1000 * 60 * 60 * 2,
      blocks: [
        {
          id: 'blk_brief_h2_1',
          type: 'heading2',
          content: '1. Objective',
        },
        {
          id: 'blk_brief_p1',
          type: 'paragraph',
          content:
            'Reduce document editing latency below 16ms per keystroke while giving writers immediate access to clean formatting, structured media, and inline editing intelligence without cluttering the viewport.',
        },
        {
          id: 'blk_brief_h2_2',
          type: 'heading2',
          content: '2. Milestones',
        },
        {
          id: 'blk_brief_table',
          type: 'table',
          content: '',
          tableData: {
            rows: [
              ['Milestone', 'Owner', 'Target'],
              ['Core block editor & shortcuts', 'Editorial Team', 'Week 2'],
              ['Smart image layout controls', 'Design Systems', 'Week 4'],
              ['Gemini streaming actions', 'Platform', 'Week 6'],
            ],
          },
        },
        {
          id: 'blk_brief_h2_3',
          type: 'heading2',
          content: '3. Open Questions',
        },
        {
          id: 'blk_brief_q1',
          type: 'checklist',
          checked: false,
          content: 'Confirm PDF print margins across A4 and US Letter exports',
        },
        {
          id: 'blk_brief_q2',
          type: 'checklist',
          checked: false,
          content: 'Validate dark-mode contrast ratios for callout tones and inline code',
        },
      ],
    },
  ];
}
