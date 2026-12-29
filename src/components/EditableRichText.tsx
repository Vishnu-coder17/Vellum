import { memo, useEffect, useRef } from 'react';
import { findAutoTypographyAtCaret } from '../utils/autoTypography';
import { sanitizeInlineHtml } from '../utils/sanitize';

interface EditableRichTextProps {
  blockId: string;
  html: string;
  placeholder?: string;
  className?: string;
  autoFocusKey?: number;
  disableAutoTypography?: boolean;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
  onChange: (newHtml: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  onInputRaw?: (rawText: string, el: HTMLDivElement) => void;
  onFocus?: () => void;
  ariaLabel?: string;
}

export const EditableRichText = memo(function EditableRichText({
  blockId,
  html,
  placeholder,
  className = '',
  disableAutoTypography = false,
  registerRef,
  onChange,
  onKeyDown,
  onInputRaw,
  onFocus,
  ariaLabel,
}: EditableRichTextProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string>(html);

  useEffect(() => {
    registerRef(blockId, elRef.current);
    return () => registerRef(blockId, null);
  }, [blockId, registerRef]);

  // Set initial HTML on mount
  useEffect(() => {
    const el = elRef.current;
    if (el && el.innerHTML !== html) {
      el.innerHTML = sanitizeInlineHtml(html);
      lastEmittedRef.current = el.innerHTML;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync only when external html changes (AI replace, doc switch, conversion)
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (html !== lastEmittedRef.current && el.innerHTML !== html) {
      el.innerHTML = sanitizeInlineHtml(html);
      lastEmittedRef.current = el.innerHTML;
    }
  }, [html]);

  const tryAutoTypography = (container: HTMLDivElement) => {
    if (disableAutoTypography) return;
    const sel = window.getSelection();
    if (!sel || !sel.isCollapsed || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (range.startContainer.nodeType !== Node.TEXT_NODE) return;

    const textNode = range.startContainer as Text;
    if (!container.contains(textNode)) return;
    // Never transform text inside inline <code> tags
    if (textNode.parentElement?.closest('code')) return;

    const caretOffset = range.startOffset;
    const before = textNode.data.slice(0, caretOffset);
    const match = findAutoTypographyAtCaret(before);
    if (!match) return;

    const after = textNode.data.slice(caretOffset);
    textNode.data = `${textNode.data.slice(0, match.start)}${match.replacement}${after}`;
    const nextCaret = match.start + match.replacement.length;
    const nextRange = document.createRange();
    nextRange.setStart(textNode, nextCaret);
    nextRange.collapse(true);
    sel.removeAllRanges();
    sel.addRange(nextRange);
  };

  const handleInput = () => {
    const el = elRef.current;
    if (!el) return;
    tryAutoTypography(el);

    let nextHtml = el.innerHTML;
    // Normalize empty browsers emitting trailing <br>
    if (nextHtml === '<br>' || nextHtml === '<div><br></div>') {
      nextHtml = '';
      el.innerHTML = '';
    }
    lastEmittedRef.current = nextHtml;
    onChange(nextHtml);
    if (onInputRaw) {
      onInputRaw(el.textContent ?? '', el);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const htmlData = e.clipboardData.getData('text/html');
    const plainData = e.clipboardData.getData('text/plain');
    if (htmlData) {
      const cleaned = sanitizeInlineHtml(htmlData);
      document.execCommand('insertHTML', false, cleaned);
    } else if (plainData) {
      document.execCommand('insertText', false, plainData);
    }
    handleInput();
  };

  return (
    <div
      ref={elRef}
      data-block-id={blockId}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label={ariaLabel}
      data-placeholder={placeholder}
      onInput={handleInput}
      onPaste={handlePaste}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      className={`vellum-editable outline-none break-words ${className}`}
    />
  );
});
