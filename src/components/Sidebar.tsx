import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, LayoutTemplate, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { createStarterTemplates } from '../data/starterTemplates';
import type { DocumentItem, StarterTemplate } from '../types/editor';
import { formatRelativeDate, getDocumentExcerpt, getDocumentStats } from '../utils/documentStats';

interface SidebarProps {
  open: boolean;
  documents: DocumentItem[];
  activeDocId: string;
  onSelectDoc: (id: string) => void;
  onCreateDoc: () => void;
  onCreateFromTemplate: (template: StarterTemplate) => void;
  onRenameDoc: (id: string, newTitle: string) => void;
  onDeleteDoc: (id: string) => void;
  onCloseMobile: () => void;
}

const TEMPLATES_OPEN_KEY = 'vellum_templates_open_v1';

interface CachedDocEntry {
  doc: DocumentItem;
  displayTitle: string;
  searchExcerpt: string;
  excerpt: string;
  stats: ReturnType<typeof getDocumentStats>;
  relDate: string;
}

const docEntryCache = new WeakMap<DocumentItem, CachedDocEntry>();

function getCachedDocEntry(doc: DocumentItem): CachedDocEntry {
  const cached = docEntryCache.get(doc);
  if (cached) return cached;
  const entry: CachedDocEntry = {
    doc,
    displayTitle: doc.title.trim() || 'Untitled Document',
    searchExcerpt: getDocumentExcerpt(doc, 160).toLowerCase(),
    excerpt: getDocumentExcerpt(doc, 64),
    stats: getDocumentStats(doc),
    relDate: formatRelativeDate(doc.updatedAt),
  };
  docEntryCache.set(doc, entry);
  return entry;
}

export const Sidebar = memo(function Sidebar({
  open,
  documents,
  activeDocId,
  onSelectDoc,
  onCreateDoc,
  onCreateFromTemplate,
  onRenameDoc,
  onDeleteDoc,
  onCloseMobile,
}: SidebarProps) {
  const starterTemplates = useMemo(() => createStarterTemplates(), []);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [templatesOpen, setTemplatesOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(TEMPLATES_OPEN_KEY);
      if (saved === 'false') return false;
    } catch {
      // ignore storage errors
    }
    return true;
  });
  const editInputRef = useRef<HTMLInputElement>(null);

  const toggleTemplates = () => {
    setTemplatesOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(TEMPLATES_OPEN_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const docEntries = useMemo(() => {
    return documents.map(getCachedDocEntry);
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return docEntries;
    return docEntries.filter(
      (entry) =>
        entry.doc.title.toLowerCase().includes(q) || entry.searchExcerpt.includes(q),
    );
  }, [docEntries, searchQuery]);

  const commitRename = (id: string) => {
    const trimmed = editValue.trim();
    if (trimmed) {
      onRenameDoc(id, trimmed);
    }
    setEditingId(null);
  };

  if (!open) return null;

  return (
    <>
      {/* Mobile backdrop (sits below drawer, covers full viewport cleanly without heavy blur) */}
      <div
        className="no-print animate-vellum-backdrop fixed inset-0 z-40 bg-black/45 lg:hidden"
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        aria-label="Documents sidebar"
        className="no-print fixed inset-y-0 left-0 z-50 flex w-[min(300px,84vw)] shrink-0 flex-col border-r border-black/8 bg-[#FAFAFA] pb-[env(safe-area-inset-bottom)] shadow-2xl transition-colors lg:static lg:z-10 lg:w-72 lg:bg-[#FAFAFA]/95 lg:shadow-none lg:backdrop-blur-xl dark:border-white/10 dark:bg-[#0D0D10] dark:lg:bg-[#0D0D10]/95"
      >
        {/* Top brand & New Document button */}
        <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
          <span className="text-[14px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Vellum
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onCreateDoc();
                onCloseMobile();
              }}
              aria-label="New document"
              className="flex h-8 items-center gap-1 rounded-lg bg-zinc-900 px-2.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 lg:h-7 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              <span>New</span>
            </button>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close documents sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 lg:hidden dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search documents */}
        <div className="px-3 pb-2.5">
          <label className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-400" strokeWidth={1.75} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter documents…"
              aria-label="Filter documents"
              className="h-8 w-full rounded-lg border border-zinc-200/80 bg-white pl-8 pr-7 text-xs text-zinc-800 placeholder:text-zinc-400 transition-colors focus:border-blue-500/50 focus:outline-none focus:ring-2 focus:ring-blue-500/15 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-200 dark:placeholder:text-zinc-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </label>
        </div>

        {/* Document count */}
        <div className="flex items-center justify-between px-4 pb-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          <span>Library</span>
          <span className="tabular-nums">{filteredDocs.length}</span>
        </div>

        {/* Document list */}
        <nav className="flex-1 overflow-y-auto px-2 pb-4" aria-label="Saved documents">
          {filteredDocs.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No matching documents.
            </div>
          ) : (
            <ul className="space-y-0.5">
              {filteredDocs.map(({ doc, displayTitle, excerpt, stats: docStats, relDate }) => {
                const isActive = doc.id === activeDocId;
                const isEditing = editingId === doc.id;
                const isConfirmingDelete = confirmDeleteId === doc.id;

                return (
                  <li key={doc.id} className="group relative">
                    {isEditing ? (
                      <div className="flex items-center gap-1 rounded-lg bg-white px-2 py-2 shadow-xs ring-1 ring-blue-500/40 dark:bg-zinc-900">
                        <input
                          ref={editInputRef}
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          aria-label={`Rename ${displayTitle}`}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitRename(doc.id);
                            } else if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                          onBlur={() => commitRename(doc.id)}
                          className="min-w-0 flex-1 bg-transparent text-xs font-medium text-zinc-900 focus:outline-none dark:text-zinc-100"
                        />
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => commitRename(doc.id)}
                          aria-label="Save new title"
                          className="rounded p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`flex flex-col rounded-lg px-2.5 py-2 transition-colors ${
                          isActive
                            ? 'bg-zinc-200/75 text-zinc-950 dark:bg-zinc-800/90 dark:text-zinc-50'
                            : 'text-zinc-700 hover:bg-zinc-200/45 dark:text-zinc-300 dark:hover:bg-zinc-800/45'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectDoc(doc.id);
                              setConfirmDeleteId(null);
                              onCloseMobile();
                            }}
                            aria-current={isActive ? 'page' : undefined}
                            className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                          >
                            <div className="truncate text-[13px] font-semibold leading-snug">
                              {displayTitle}
                            </div>
                            <div className="mt-0.5 truncate text-[11.5px] leading-snug text-zinc-500 dark:text-zinc-400">
                              {excerpt}
                            </div>
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                              <span>{relDate}</span>
                              <span aria-hidden="true">·</span>
                              <span>{docStats.words} w</span>
                            </div>
                          </button>

                          {/* Action buttons */}
                          {isConfirmingDelete ? (
                            <div className="flex shrink-0 items-center gap-1 pt-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteDoc(doc.id);
                                  setConfirmDeleteId(null);
                                }}
                                aria-label={`Confirm delete ${displayTitle}`}
                                className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-red-700"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                aria-label="Cancel delete"
                                className="rounded p-0.5 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex shrink-0 items-center gap-0.5 opacity-75 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingId(doc.id);
                                  setEditValue(doc.title);
                                  setConfirmDeleteId(null);
                                }}
                                aria-label={`Rename ${displayTitle}`}
                                title="Rename"
                                className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-300/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                              >
                                <Pencil className="h-3 w-3" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeleteId(doc.id);
                                }}
                                aria-label={`Delete ${displayTitle}`}
                                title="Delete"
                                className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 hover:bg-red-100 hover:text-red-700 dark:text-zinc-400 dark:hover:bg-red-500/20 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        {/* Ready-to-use Starter Templates (togglable) */}
        <div className="border-t border-black/5 px-3 py-2.5 dark:border-white/10">
          <button
            type="button"
            onClick={toggleTemplates}
            aria-expanded={templatesOpen}
            aria-controls="starter-templates-panel"
            data-testid="toggle-starter-templates"
            className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-zinc-200/60 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-200"
          >
            <span className="flex items-center gap-1.5">
              <LayoutTemplate className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Starter Templates</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="tabular-nums text-[10.5px] text-zinc-400 dark:text-zinc-500">
                {starterTemplates.length}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  templatesOpen ? 'rotate-0' : '-rotate-90'
                }`}
                strokeWidth={2}
              />
            </span>
          </button>

          {templatesOpen && (
            <div id="starter-templates-panel" className="mt-1 grid grid-cols-1 gap-0.5">
              {starterTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onCreateFromTemplate(tpl);
                    onCloseMobile();
                  }}
                  className="flex flex-col rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-zinc-200/60 dark:hover:bg-zinc-800/70"
                >
                  <span className="text-[12px] font-medium text-zinc-800 dark:text-zinc-200">
                    {tpl.name}
                  </span>
                  <span className="truncate text-[10.5px] text-zinc-500 dark:text-zinc-400">
                    {tpl.description}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
});
