import { memo, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  Mic,
  Minus,
  Moon,
  Network,
  Palette,
  Sparkles,
  Sun,
} from 'lucide-react';
import { createStarterTemplates } from '../data/starterTemplates';
import type { StarterTemplate } from '../types/editor';

interface LandingPageProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onStartWriting: () => void;
  onStartWithTemplate: (template: StarterTemplate) => void;
}

const COMPARISON_ROWS: {
  feature: string;
  word: string;
  vellum: string;
  wordGood?: boolean;
}[] = [
  {
    feature: 'First-word launch speed',
    word: 'Heavy desktop install & slow boot',
    vellum: 'Instant in any browser tab',
  },
  {
    feature: 'Interface & toolbars',
    word: 'Crowded multi-tab ribbon',
    vellum: 'Zero clutter, floating selection bar',
  },
  {
    feature: 'Account & sign-in',
    word: 'Microsoft 365 subscription required',
    vellum: 'Free with no login required',
  },
  {
    feature: 'Built-in AI editing & citations',
    word: 'Paid Copilot add-on',
    vellum: 'Included: rewrite, summarize, APA/MLA',
  },
  {
    feature: 'Instant /diagram visuals',
    word: 'Manual SmartArt boxes',
    vellum: 'Type /diagram to draw clean SVGs',
  },
  {
    feature: 'Voice / messy notes to doc',
    word: 'Raw unformatted dictation',
    vellum: 'Turns speech into headings & tables',
  },
  {
    feature: '1-Click styling vibes',
    word: 'Brittle legacy Word templates',
    vellum: 'Editorial, Memo, Academic, Resume',
  },
  {
    feature: 'Interactive collapsible toggles',
    word: 'Not supported',
    vellum: 'Built-in /toggle FAQ & study blocks',
  },
  {
    feature: 'Exports & privacy',
    word: 'Cloud-synced .docx lock-in',
    vellum: 'Local storage + PDF, .md, and .html',
  },
];

export const LandingPage = memo(function LandingPage({
  darkMode,
  onToggleDarkMode,
  onStartWriting,
  onStartWithTemplate,
}: LandingPageProps) {
  const [demoToggleOpen, setDemoToggleOpen] = useState(true);
  const templates = useMemo(() => createStarterTemplates(), []);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-zinc-900 transition-colors dark:bg-[#0A0A0B] dark:text-zinc-100">
      {/* Frosted glass sticky navbar (3-zone contract) */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/75 backdrop-blur-xl dark:border-white/10 dark:bg-[#0A0A0B]/75">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#top"
            className="shrink-0 text-[16px] font-bold tracking-[-0.03em] text-zinc-950 whitespace-nowrap dark:text-white"
          >
            Vellum
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden items-center gap-7 text-[13px] font-medium text-zinc-600 md:flex dark:text-zinc-400">
            <a
              href="#features"
              className="whitespace-nowrap transition-colors hover:text-zinc-950 dark:hover:text-white"
            >
              Features
            </a>
            <a
              href="#compare"
              className="whitespace-nowrap transition-colors hover:text-zinc-950 dark:hover:text-white"
            >
              Compare
            </a>
            <a
              href="#templates"
              className="whitespace-nowrap transition-colors hover:text-zinc-950 dark:hover:text-white"
            >
              Templates
            </a>
          </nav>

          {/* Zone 3: Theme switch + primary action */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onStartWriting}
              className="h-8 rounded-full bg-zinc-950 px-4 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              Open Editor
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative mx-auto max-w-6xl px-5 pt-14 pb-12 sm:px-8 sm:pt-28 sm:pb-24">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-[clamp(2.25rem,9.5vw,4.75rem)] font-bold leading-[1.06] tracking-[-0.032em] text-zinc-950 [text-wrap:balance] dark:text-white">
            Writing, stripped of everything in your way.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[clamp(0.96rem,1.6vw,1.2rem)] leading-[1.6] text-zinc-600 sm:mt-6 dark:text-zinc-400">
            Faster than Microsoft Word. Cleaner than a blank sheet of paper. With instant diagrams,
            voice-to-doc formatting, and built-in Gemini intelligence.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:mt-9 sm:flex-row">
            <button
              type="button"
              onClick={onStartWriting}
              className="group inline-flex h-12 max-w-full items-center gap-2 rounded-full bg-zinc-950 px-5 text-[13.5px] font-semibold text-white whitespace-nowrap shadow-lg shadow-zinc-950/15 transition-all duration-200 hover:bg-zinc-800 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 sm:px-7 sm:text-[14.5px] dark:bg-white dark:text-zinc-950 dark:shadow-white/10 dark:hover:bg-zinc-100"
            >
              <span>Start Writing Free — No Login Required</span>
              <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>

          <p className="mx-auto mt-4 max-w-sm text-xs text-zinc-500 [text-wrap:balance] sm:max-w-none dark:text-zinc-500">
            Works offline in your browser · Exports to PDF, Markdown, and HTML
          </p>
        </div>

        {/* Floating 3D-styled browser preview mockup */}
        <div className="hero-mockup-stage mx-auto mt-14 max-w-5xl sm:mt-18">
          <div className="hero-mockup-card overflow-hidden rounded-2xl border border-black/8 bg-zinc-100 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.2)] dark:border-white/10 dark:bg-[#121215] dark:shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)]">
            {/* Mock browser chrome */}
            <div className="flex h-10 items-center justify-between border-b border-zinc-200/80 bg-white/90 px-4 dark:border-zinc-800 dark:bg-[#16161A]">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
              </div>
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                The Craft of Quiet Software · 277 words · 2 min read
              </div>
              <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                <span className="hidden sm:inline">Editorial Serif</span>
              </div>
            </div>

            {/* Inside editor preview */}
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Mock sidebar */}
              <div className="hidden border-r border-zinc-200/70 bg-[#FAFAFA] p-4 md:col-span-3 md:block dark:border-zinc-800/80 dark:bg-[#0F0F12]">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Vellum</span>
                  <span className="rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                    + New
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="rounded-lg bg-zinc-200/75 px-2.5 py-2 dark:bg-zinc-800">
                    <div className="truncate text-[11.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      The Craft of Quiet Software
                    </div>
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">Just now · 277 w</div>
                  </div>
                  <div className="rounded-lg px-2.5 py-2">
                    <div className="truncate text-[11.5px] font-medium text-zinc-600 dark:text-zinc-400">
                      On Paper & Proportion
                    </div>
                    <div className="text-[10px] text-zinc-400 dark:text-zinc-500">5h ago · 151 w</div>
                  </div>
                  <div className="rounded-lg px-2.5 py-2">
                    <div className="truncate text-[11.5px] font-medium text-zinc-600 dark:text-zinc-400">
                      Q2 Product Strategy Memo
                    </div>
                    <div className="text-[10px] text-zinc-400 dark:text-zinc-500">Yesterday · 184 w</div>
                  </div>
                </div>
              </div>

              {/* Mock paper sheet */}
              <div className="relative bg-zinc-100/90 p-5 sm:p-8 md:col-span-9 dark:bg-[#0B0B0D]">
                <div className="mx-auto max-w-xl rounded-xl border border-zinc-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-[#141417]">
                  <div className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-white">
                    The Craft of Quiet Software
                  </div>
                  <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200/70 dark:border-zinc-800">
                    <img
                      src="/src/assets/images/sample_workspace_desk_1798464913854.jpg"
                      alt="Minimalist sunlit writing desk inside the Vellum editor preview"
                      referrerPolicy="no-referrer"
                      className="h-44 w-full object-cover sm:h-52"
                    />
                  </div>
                  <div className="relative mt-5 text-[13.5px] leading-[1.7] text-zinc-700 dark:text-zinc-300">
                    Most modern word processors greet you with hundreds of chrome buttons before your
                    first sentence exists.{' '}
                    <span className="rounded bg-blue-100 px-1 py-0.5 text-zinc-950 dark:bg-blue-500/30 dark:text-white">
                      Quiet software recedes
                    </span>{' '}
                    so attention stays anchored to ideas, structure, and rhythm.

                    {/* Miniature floating toolbar callout */}
                    <div className="mt-4 inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 shadow-md dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                      <span className="px-1 font-bold">B</span>
                      <span className="px-1 italic">I</span>
                      <span className="px-1 underline">U</span>
                      <span className="mx-1 h-3 w-px bg-zinc-200 dark:bg-zinc-700" />
                      <span className="inline-flex items-center gap-1 rounded bg-blue-600 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                        <Sparkles className="h-2.5 w-2.5" />
                        Ask AI
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Grid Features */}
      <section
        id="features"
        className="border-t border-black/5 bg-zinc-50/70 py-20 sm:py-28 dark:border-white/10 dark:bg-[#0D0D10]"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-12 max-w-2xl">
            <h2 className="text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-zinc-950 [text-wrap:balance] dark:text-white">
              Every tool you reach for. None of the ribbon you ignore.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Wide card 1: 1-Click Vibe Switcher */}
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 md:col-span-2 sm:p-8 dark:border-zinc-800 dark:bg-[#141417]">
              <div>
                <Palette className="h-5 w-5 text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                  1-Click Vibe Switcher
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Instantly transform typography, page margins, and callout styling across the entire
                  document—no manual stylesheet wrestling required.
                </p>
              </div>
              <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { name: 'Editorial Magazine', sample: 'Serif · Wide air', cls: 'font-serif italic' },
                  { name: 'Startup Memo', sample: 'Sans · Decision-ready', cls: 'font-sans font-bold' },
                  { name: 'Academic Paper', sample: 'Serif · Citation-ready', cls: 'font-serif' },
                  { name: 'Minimalist Resume', sample: 'Sans · Tight layout', cls: 'font-sans font-semibold' },
                ].map((v) => (
                  <div
                    key={v.name}
                    className="rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/70"
                  >
                    <div className={`text-lg text-zinc-900 dark:text-zinc-100 ${v.cls}`}>Aa</div>
                    <div className="mt-1.5 text-[11.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {v.name}
                    </div>
                    <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">{v.sample}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 2: Voice-to-Formatted-Doc */}
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-[#141417]">
              <div>
                <Mic className="h-5 w-5 text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                  Voice to Formatted Doc
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Speak naturally or paste rough meeting bullets. Gemini transforms messy notes into
                  headings, crisp paragraphs, checklists, and tables.
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3.5 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300">
                <div className="font-mono text-[10.5px] text-zinc-400">Raw → Structured</div>
                <div className="mt-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                  Q2 Launch Checklist
                </div>
                <div className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  3 action items · 1 comparison table
                </div>
              </div>
            </div>

            {/* Card 3: Instant /diagram */}
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-[#141417]">
              <div>
                <Network className="h-5 w-5 text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                  Instant /diagram Visuals
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Type <code className="rounded bg-zinc-100 px-1 font-mono text-xs dark:bg-zinc-800">/diagram</code> and
                  describe a timeline, flowchart, or comparison to generate crisp vector SVG diagrams.
                </p>
              </div>
              {/* Clean sample inline SVG flowchart */}
              <div className="mt-6 rounded-xl border border-zinc-200/80 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
                <svg viewBox="0 0 260 64" className="h-auto w-full" aria-hidden="true">
                  <rect x="4" y="14" width="68" height="36" rx="8" fill="#ffffff" stroke="#d4d4d8" />
                  <text x="38" y="36" textAnchor="middle" fontSize="11" fontWeight="600" fill="#18181b">
                    Draft
                  </text>
                  <line x1="72" y1="32" x2="94" y2="32" stroke="#2563eb" strokeWidth="1.5" />
                  <polygon points="94,28 100,32 94,36" fill="#2563eb" />
                  <rect x="100" y="14" width="68" height="36" rx="8" fill="#eff6ff" stroke="#93c5fd" />
                  <text x="134" y="36" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1d4ed8">
                    Refine
                  </text>
                  <line x1="168" y1="32" x2="190" y2="32" stroke="#2563eb" strokeWidth="1.5" />
                  <polygon points="190,28 196,32 190,36" fill="#2563eb" />
                  <rect x="196" y="14" width="60" height="36" rx="8" fill="#18181b" />
                  <text x="226" y="36" textAnchor="middle" fontSize="11" fontWeight="600" fill="#ffffff">
                    Export
                  </text>
                </svg>
              </div>
            </div>

            {/* Wide card 4: Interactive /toggle & Slash Commands */}
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 md:col-span-2 sm:p-8 dark:border-zinc-800 dark:bg-[#141417]">
              <div>
                <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                  Slash commands & collapsible toggles
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Press <code className="rounded bg-zinc-100 px-1 font-mono text-xs dark:bg-zinc-800">/</code> on
                  any line to insert headings, callouts, checklists, tables, images, diagrams, or
                  interactive FAQ study toggles.
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-zinc-200/80 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/60">
                <button
                  type="button"
                  onClick={() => setDemoToggleOpen((prev) => !prev)}
                  aria-expanded={demoToggleOpen}
                  className="flex w-full items-center gap-2 px-4 py-3 text-left text-xs font-semibold text-zinc-900 dark:text-zinc-100"
                >
                  <ChevronRight
                    className={`h-4 w-4 text-zinc-500 transition-transform duration-150 ${
                      demoToggleOpen ? 'rotate-90' : ''
                    }`}
                  />
                  <span>Try clicking this live /toggle block</span>
                </button>
                {demoToggleOpen && (
                  <div className="border-t border-zinc-200/70 px-10 py-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                    Keep dense notes, study flashcards, or FAQ answers tucked cleanly out of sight
                    until readers click to expand.
                  </div>
                )}
              </div>
            </div>

            {/* Card 5: Citations */}
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-[#141417]">
              <div>
                <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                  APA & MLA Citations
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  Highlight any claim or source reference and click <strong>Ask AI</strong> to insert
                  formatted APA 7th or MLA 9th citations directly below.
                </p>
              </div>
            </div>

            {/* Wide card 6: Offline Storage & Clean Exports */}
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 md:col-span-2 sm:p-8 dark:border-zinc-800 dark:bg-[#141417]">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                <div>
                  <Download className="h-5 w-5 text-blue-600 dark:text-blue-400" strokeWidth={1.8} />
                  <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                    Local-first privacy. Clean universal exports.
                  </h3>
                  <p className="mt-2 max-w-lg text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    Your documents save automatically to your browser with zero sign-in walls. Export
                    clean A4 PDFs, Markdown files, or standalone styled HTML pages in one click.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-zinc-600 tabular-nums dark:text-zinc-400">
                  <span>PDF</span>
                  <span aria-hidden="true">·</span>
                  <span>.md</span>
                  <span aria-hidden="true">·</span>
                  <span>.html</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MS Word vs. Vellum Comparison Table */}
      <section id="compare" className="mx-auto max-w-5xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="mb-12 text-center">
          <h2 className="text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-zinc-950 [text-wrap:balance] dark:text-white">
            MS Word vs. Vellum
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-zinc-600 dark:text-zinc-400">
            Designed from scratch for modern speed, visual calm, and effortless formatting.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-black/8 bg-white dark:border-white/10 dark:bg-[#121215]">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200/80 bg-zinc-50/90 dark:border-zinc-800 dark:bg-zinc-900/70">
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  Capability
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  Microsoft Word
                </th>
                <th className="px-6 py-4 text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Vellum
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr
                  key={row.feature}
                  className="border-b border-zinc-200/60 last:border-b-0 dark:border-zinc-800/70"
                >
                  <td className="px-6 py-4 font-medium text-zinc-900 dark:text-zinc-100">
                    {row.feature}
                  </td>
                  <td className="px-6 py-4 text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-2">
                      <Minus className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span>{row.word}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 font-medium text-zinc-950 dark:text-zinc-100">
                    <span className="inline-flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" strokeWidth={2.2} />
                      <span>{row.vellum}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Starter Templates Quick Launch */}
      <section
        id="templates"
        className="border-t border-black/5 bg-zinc-50/70 py-20 sm:py-24 dark:border-white/10 dark:bg-[#0D0D10]"
      >
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-[clamp(1.75rem,3vw,2.4rem)] font-bold leading-[1.12] tracking-[-0.03em] text-zinc-950 dark:text-white">
                Start from a finished vibe.
              </h2>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Open any starter template directly inside the editor.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onStartWithTemplate(tpl)}
                className="group flex flex-col items-start justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 text-left transition-all duration-150 hover:border-blue-300 hover:shadow-md dark:border-zinc-800 dark:bg-[#141417] dark:hover:border-blue-500/40"
              >
                <div>
                  <div className="text-[15px] font-semibold text-zinc-950 dark:text-white">
                    {tpl.name}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {tpl.description}
                  </p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  Use template
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-4xl px-5 py-24 text-center sm:px-8">
        <h2 className="text-[clamp(2rem,4vw,3.1rem)] font-bold leading-[1.08] tracking-[-0.035em] text-zinc-950 [text-wrap:balance] dark:text-white">
          Open a quiet page and start writing.
        </h2>
        <div className="mt-8">
          <button
            type="button"
            onClick={onStartWriting}
            className="group inline-flex h-12 max-w-full items-center gap-2 rounded-full bg-zinc-950 px-5 text-[13.5px] font-semibold text-white whitespace-nowrap shadow-lg shadow-zinc-950/15 transition-all hover:bg-zinc-800 sm:px-7 sm:text-[14.5px] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            <span>Start Writing Free — No Login Required</span>
            <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-zinc-200/70 py-8 dark:border-zinc-800/70">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-xs text-zinc-500 sm:flex-row sm:px-8 dark:text-zinc-400">
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">Vellum</span>
          <div className="flex items-center gap-5">
            <a href="#features" className="hover:text-zinc-900 dark:hover:text-white">
              Features
            </a>
            <a href="#compare" className="hover:text-zinc-900 dark:hover:text-white">
              Compare
            </a>
            <button
              type="button"
              onClick={onStartWriting}
              className="hover:text-zinc-900 dark:hover:text-white"
            >
              Open Editor
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
});
