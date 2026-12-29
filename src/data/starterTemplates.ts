import type { DocumentVibe, StarterTemplate } from '../types/editor';
import { createId } from '../utils/blockOps';

export interface VibeDefinition {
  id: DocumentVibe;
  label: string;
  tagline: string;
  fontLabel: string;
  containerClass: string;
  titleClass: string;
  calloutAccentClass: string;
}

export const VIBE_DEFINITIONS: VibeDefinition[] = [
  {
    id: 'default',
    label: 'Classic Clean',
    tagline: 'Balanced default layout and margins',
    fontLabel: 'Uses selected font',
    containerClass: '',
    titleClass: '',
    calloutAccentClass: '',
  },
  {
    id: 'editorial',
    label: 'Editorial Magazine',
    tagline: 'Literary serif, wide air, bold pull quotes',
    fontLabel: 'Source Serif 4',
    containerClass: 'vibe-editorial doc-theme-serif',
    titleClass: 'tracking-[-0.035em] font-semibold italic sm:text-[2.95rem]',
    calloutAccentClass: 'border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/60',
  },
  {
    id: 'memo',
    label: 'Startup Memo',
    tagline: 'Crisp sans, tighter rhythm, decision-ready',
    fontLabel: 'Plus Jakarta Sans',
    containerClass: 'vibe-memo doc-theme-sans',
    titleClass: 'tracking-[-0.03em] font-bold sm:text-[2.25rem]',
    calloutAccentClass: 'border-blue-300/80 bg-blue-50/75 dark:border-blue-500/35 dark:bg-blue-950/35',
  },
  {
    id: 'academic',
    label: 'Academic Paper',
    tagline: 'Formal serif, generous measure, citation-ready',
    fontLabel: 'Source Serif 4',
    containerClass: 'vibe-academic doc-theme-serif',
    titleClass: 'text-center font-semibold tracking-[-0.015em] sm:text-[2.15rem]',
    calloutAccentClass: 'border-zinc-300/90 bg-zinc-50/70 dark:border-zinc-700 dark:bg-zinc-900/50',
  },
  {
    id: 'resume',
    label: 'Minimalist Resume',
    tagline: 'Tight margins, crisp hierarchy, scannable layout',
    fontLabel: 'Plus Jakarta Sans',
    containerClass: 'vibe-resume doc-theme-sans',
    titleClass: 'tracking-[-0.03em] font-bold sm:text-[2.1rem]',
    calloutAccentClass: 'border-zinc-200 bg-zinc-50/90 dark:border-zinc-800 dark:bg-zinc-900/80',
  },
];

export function getVibeDefinition(vibe: DocumentVibe = 'default'): VibeDefinition {
  return VIBE_DEFINITIONS.find((v) => v.id === vibe) ?? VIBE_DEFINITIONS[0];
}

export function createStarterTemplates(): StarterTemplate[] {
  return [
    {
      id: 'tpl_editorial_feature',
      name: 'Editorial Magazine',
      description: 'Feature essay with pull quote & toggle FAQ',
      vibe: 'editorial',
      title: 'The Architecture of Calm Spaces',
      blocks: [
        {
          id: createId('blk'),
          type: 'paragraph',
          content:
            '<em>By Claire Mercer · Architecture & Design</em> — Great rooms rarely announce themselves through ornament. They earn quiet authority through daylight, proportion, and honest materials that age gracefully over decades.',
        },
        {
          id: createId('blk'),
          type: 'heading2',
          content: 'Light as the Primary Building Material',
        },
        {
          id: createId('blk'),
          type: 'paragraph',
          content:
            'Before drafting a floor plan or selecting a finish, architects study how morning light sweeps across plaster walls. Deep window reveals soften harsh glare and create natural rhythm from dawn until dusk.',
        },
        {
          id: createId('blk'),
          type: 'blockquote',
          content:
            'Restraint is not the absence of warmth; it is the discipline to keep only what genuinely elevates daily life.',
        },
        {
          id: createId('blk'),
          type: 'toggle',
          toggleTitle: 'Reader notes: Further reading & references',
          toggleOpen: false,
          content:
            'Explore classic monographs on Nordic daylighting, Japanese joinery, and Swiss typographic grids—or highlight any paragraph above and click <strong>Ask AI</strong> to generate APA or MLA citations.',
        },
      ],
    },
    {
      id: 'tpl_startup_memo',
      name: 'Startup Memo',
      description: 'One-page decision doc with metrics table',
      vibe: 'memo',
      title: 'Q2 Product Strategy Memo',
      blocks: [
        {
          id: createId('blk'),
          type: 'callout',
          calloutTone: 'note',
          content:
            '<strong>Decision Requested:</strong> Approve moving our onboarding flow to instant zero-signup editing by Week 4.',
        },
        {
          id: createId('blk'),
          type: 'heading2',
          content: 'Context & Opportunity',
        },
        {
          id: createId('blk'),
          type: 'paragraph',
          content:
            'Activation interviews show that 62% of new writers want to test formatting speed and export quality before creating an account. Removing the initial barrier turns first-visit curiosity into daily habit.',
        },
        {
          id: createId('blk'),
          type: 'heading2',
          content: 'Key Metrics & Ownership',
        },
        {
          id: createId('blk'),
          type: 'table',
          content: '',
          tableData: {
            rows: [
              ['Metric', 'Current', 'Q2 Target', 'Owner'],
              ['First-word latency', '4.2s', '< 1.0s', 'Core Editor'],
              ['Day-7 retention', '28%', '42%', 'Growth'],
              ['Export completion', '51%', '70%', 'Design Systems'],
            ],
          },
        },
        {
          id: createId('blk'),
          type: 'heading2',
          content: 'Action Items',
        },
        {
          id: createId('blk'),
          type: 'checklist',
          checked: true,
          content: 'Ship local offline document library with instant autosave',
        },
        {
          id: createId('blk'),
          type: 'checklist',
          checked: false,
          content: 'Validate Voice-to-Formatted-Doc accuracy with 10 beta writers',
        },
        {
          id: createId('blk'),
          type: 'checklist',
          checked: false,
          content: 'Publish final migration note and FAQ toggle',
        },
      ],
    },
    {
      id: 'tpl_academic_paper',
      name: 'Academic Paper',
      description: 'Abstract, methodology, citations & toggles',
      vibe: 'academic',
      title: 'Cognitive Load in Minimalist Writing Environments',
      blocks: [
        {
          id: createId('blk'),
          type: 'paragraph',
          content:
            '<strong>Abstract.</strong> This paper examines how visual tool density in modern word processors affects sustained drafting fluency, revision frequency, and perceived clarity among university writers.',
        },
        {
          id: createId('blk'),
          type: 'heading2',
          content: '1. Introduction',
        },
        {
          id: createId('blk'),
          type: 'paragraph',
          content:
            'Persistent ribbon interfaces present dozens of formatting controls simultaneously regardless of whether the writer is drafting prose, inserting citations, or laying out print pages. Highlight any sentence here and select <strong>Ask AI</strong> to insert an APA or MLA citation automatically.',
        },
        {
          id: createId('blk'),
          type: 'heading2',
          content: '2. Methodology & Study Questions',
        },
        {
          id: createId('blk'),
          type: 'toggle',
          toggleTitle: 'Study Question 1: Does progressive disclosure reduce distraction?',
          toggleOpen: true,
          content:
            'Participants drafted two 600-word essays under randomized conditions: a standard ribbon interface versus a slash-command and floating-selection workspace.',
        },
        {
          id: createId('blk'),
          type: 'heading2',
          content: '3. References',
        },
        {
          id: createId('blk'),
          type: 'paragraph',
          content:
            'Norman, D. A. (2013). <em>The Design of Everyday Things</em> (Revised ed.). Basic Books.',
        },
      ],
    },
    {
      id: 'tpl_minimal_resume',
      name: 'Minimalist Resume',
      description: 'Clean one-page CV ready for PDF export',
      vibe: 'resume',
      title: 'Jordan Ellis — Product Designer',
      blocks: [
        {
          id: createId('blk'),
          type: 'paragraph',
          content:
            'San Francisco, CA · jordan@example.com · portfolio.example.com · <strong>8+ years</strong> designing calm productivity software and design systems.',
        },
        {
          id: createId('blk'),
          type: 'divider',
          content: '',
        },
        {
          id: createId('blk'),
          type: 'heading2',
          content: 'Experience',
        },
        {
          id: createId('blk'),
          type: 'heading3',
          content: 'Staff Product Designer · Meridian Labs (2023 – Present)',
        },
        {
          id: createId('blk'),
          type: 'bullet',
          content: 'Led core editor redesign, cutting task completion time by 38% across 180K active writers.',
        },
        {
          id: createId('blk'),
          type: 'bullet',
          content: 'Established cross-platform typography tokens, dark mode pairing rules, and print export stylesheets.',
        },
        {
          id: createId('blk'),
          type: 'heading3',
          content: 'Senior Product Designer · Northstar Tools (2020 – 2023)',
        },
        {
          id: createId('blk'),
          type: 'bullet',
          content: 'Shipped collaborative commenting, instant slash commands, and offline document sync.',
        },
        {
          id: createId('blk'),
          type: 'heading2',
          content: 'Education & Skills',
        },
        {
          id: createId('blk'),
          type: 'table',
          content: '',
          tableData: {
            rows: [
              ['Category', 'Highlights'],
              ['Education', 'B.S. Human-Computer Interaction, University of Washington'],
              ['Core Skills', 'Interaction Design, Typography, Design Systems, React/TypeScript Prototyping'],
            ],
          },
        },
      ],
    },
  ];
}
