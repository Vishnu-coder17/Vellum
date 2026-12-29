export interface AutoTypographyRule {
  trigger: string;
  replacement: string;
  label: string;
}

export const AUTO_TYPOGRAPHY_RULES: AutoTypographyRule[] = [
  { trigger: '--', replacement: '—', label: 'Em dash' },
  { trigger: '->', replacement: '→', label: 'Right arrow' },
  { trigger: '!=', replacement: '≠', label: 'Not equal' },
];

export interface TypographyReplacement {
  start: number;
  end: number;
  trigger: string;
  replacement: string;
}

/**
 * Checks if the text immediately preceding the caret ends with an auto-typography
 * trigger (`--`, `->`, `!=`). Pure helper safe for Node unit tests.
 */
export function findAutoTypographyAtCaret(
  textBeforeCaret: string,
): TypographyReplacement | null {
  if (!textBeforeCaret || textBeforeCaret.length < 2) return null;

  for (const rule of AUTO_TYPOGRAPHY_RULES) {
    if (textBeforeCaret.endsWith(rule.trigger)) {
      const start = textBeforeCaret.length - rule.trigger.length;
      // Avoid transforming triple hyphens inside markdown-like sequences after em-dash
      if (rule.trigger === '--' && start > 0 && textBeforeCaret[start - 1] === '-') {
        continue;
      }
      return {
        start,
        end: textBeforeCaret.length,
        trigger: rule.trigger,
        replacement: rule.replacement,
      };
    }
  }

  return null;
}

/**
 * Converts all supported shorthand typography tokens in a plain string.
 */
export function applyAutoTypography(text: string): string {
  if (!text) return '';
  return text
    .replace(/(^|[^-])--(?=[^-]|$)/g, '$1—')
    .replace(/->/g, '→')
    .replace(/!=/g, '≠');
}
