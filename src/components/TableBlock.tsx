import { memo, useEffect, useRef } from 'react';
import { Columns3, Rows3, Trash2, Plus, Minus } from 'lucide-react';
import type { DocumentBlock, TableData } from '../types/editor';
import {
  addTableColumn,
  addTableRow,
  removeTableColumn,
  removeTableRow,
} from '../utils/blockOps';

interface TableBlockProps {
  block: DocumentBlock;
  onUpdate: (patch: Partial<DocumentBlock>) => void;
  onDelete: () => void;
}

function AutoSizeCell({
  value,
  onChange,
  ariaLabel,
  placeholder,
  className,
}: {
  value: string;
  onChange: (val: string) => void;
  ariaLabel: string;
  placeholder: string;
  className: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const resize = () => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };
    resize();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
      placeholder={placeholder}
      className={`block w-full resize-none overflow-hidden bg-transparent leading-snug focus:outline-none ${className}`}
    />
  );
}

export const TableBlock = memo(function TableBlock({ block, onUpdate, onDelete }: TableBlockProps) {
  const tableData: TableData = block.tableData ?? {
    rows: [
      ['Column 1', 'Column 2', 'Column 3'],
      ['', '', ''],
    ],
  };

  const rows = tableData.rows;
  const colCount = rows[0]?.length ?? 1;

  const updateCell = (rowIndex: number, colIndex: number, value: string) => {
    const nextRows = rows.map((row, rIdx) =>
      rIdx === rowIndex ? row.map((cell, cIdx) => (cIdx === colIndex ? value : cell)) : row,
    );
    onUpdate({ tableData: { rows: nextRows } });
  };

  return (
    <div className="group relative my-6" data-testid="table-block">
      <div className="overflow-x-auto rounded-xl border border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
        <table className="w-full border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-zinc-200/90 bg-zinc-50/90 dark:border-zinc-800 dark:bg-zinc-800/50">
              {rows[0].map((cell, colIndex) => (
                <th
                  key={colIndex}
                  className="border-r border-zinc-200/70 p-0 align-top font-semibold text-zinc-900 last:border-r-0 dark:border-zinc-800 dark:text-zinc-100"
                >
                  <AutoSizeCell
                    value={cell.replace(/<\/?code>/g, '')}
                    onChange={(val) => updateCell(0, colIndex, val)}
                    ariaLabel={`Table header column ${colIndex + 1}`}
                    placeholder={`Header ${colIndex + 1}`}
                    className="min-w-[110px] px-3.5 py-2.5 text-[13px] font-semibold text-zinc-900 placeholder:text-zinc-400 focus:bg-blue-50/40 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:bg-blue-500/10"
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(1).map((row, bodyIdx) => {
              const rowIndex = bodyIdx + 1;
              return (
                <tr
                  key={rowIndex}
                  className="border-b border-zinc-200/70 last:border-b-0 dark:border-zinc-800/80"
                >
                  {row.map((cell, colIndex) => (
                    <td
                      key={colIndex}
                      className="border-r border-zinc-200/70 p-0 align-top last:border-r-0 dark:border-zinc-800/80"
                    >
                      <AutoSizeCell
                        value={cell.replace(/<\/?code>/g, '')}
                        onChange={(val) => updateCell(rowIndex, colIndex, val)}
                        ariaLabel={`Row ${rowIndex}, column ${colIndex + 1}`}
                        placeholder="…"
                        className="min-w-[110px] px-3.5 py-2.5 text-[13.5px] font-normal text-zinc-700 placeholder:text-zinc-300 focus:bg-blue-50/40 dark:text-zinc-300 dark:placeholder:text-zinc-600 dark:focus:bg-blue-500/10"
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Subtle table controls on hover/focus */}
      <div className="no-print mt-1.5 flex items-center justify-between gap-1 overflow-x-auto opacity-90 transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => onUpdate({ tableData: addTableRow(tableData) })}
            aria-label="Add row"
            className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 sm:px-2 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Plus className="h-3 w-3" />
            <Rows3 className="hidden h-3 w-3 sm:inline" />
            <span>Row</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ tableData: removeTableRow(tableData, rows.length - 1) })}
            disabled={rows.length <= 2}
            aria-label="Remove last row"
            className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40 disabled:hover:bg-transparent sm:px-2 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Minus className="h-3 w-3" />
            <span>Row</span>
          </button>
          <div className="mx-0.5 h-3 w-px bg-zinc-200 sm:mx-1 dark:bg-zinc-700" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onUpdate({ tableData: addTableColumn(tableData) })}
            aria-label="Add column"
            className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 sm:px-2 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Plus className="h-3 w-3" />
            <Columns3 className="hidden h-3 w-3 sm:inline" />
            <span>Col</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ tableData: removeTableColumn(tableData, colCount - 1) })}
            disabled={colCount <= 1}
            aria-label="Remove last column"
            className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40 disabled:hover:bg-transparent sm:px-2 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Minus className="h-3 w-3" />
            <span>Col</span>
          </button>
        </div>
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete table"
          className="flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 sm:px-2 dark:text-zinc-400 dark:hover:bg-red-500/15 dark:hover:text-red-400"
        >
          <Trash2 className="h-3 w-3" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
});
