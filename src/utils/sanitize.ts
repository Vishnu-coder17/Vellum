const ALLOWED_TAGS = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'code', 'a', 'br']);
const SAFE_IMAGE_DATA_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSafeLinkUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  if (SAFE_IMAGE_DATA_RE.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Strips HTML tags and decodes common entities into plain text.
 * Pure string helper safe for both browser and Node unit tests.
 */
export function stripHtmlToText(html: string): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(p|div|li|h[1-6]|blockquote)[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Sanitizes inline HTML to an allowlist of safe formatting tags and attributes.
 * Works both in browser DOM and via regex fallback in non-DOM test contexts.
 */
export function sanitizeInlineHtml(html: string): string {
  if (!html) return '';

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
    const container = doc.body.firstElementChild;
    if (!container) return '';

    const cleanNode = (node: Node): string => {
      if (node.nodeType === Node.TEXT_NODE) {
        return escapeHtml(node.textContent ?? '');
      }
      if (node.nodeType !== Node.ELEMENT_NODE) {
        return '';
      }
      const el = node as Element;
      const tag = el.tagName.toLowerCase();

      if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed') {
        return '';
      }

      const inner = Array.from(el.childNodes).map(cleanNode).join('');

      if (!ALLOWED_TAGS.has(tag)) {
        if (tag === 'div' || tag === 'p') {
          return inner ? `${inner}<br>` : '';
        }
        return inner;
      }

      if (tag === 'br') {
        return '<br>';
      }

      if (tag === 'a') {
        const href = el.getAttribute('href') ?? '';
        if (isSafeLinkUrl(href)) {
          return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
        }
        return inner;
      }

      return `<${tag}>${inner}</${tag}>`;
    };

    const result = Array.from(container.childNodes).map(cleanNode).join('');
    return result.replace(/(<br>)+$/i, '');
  }

  // Fallback for Node environments without DOMParser
  return html
    .replace(/<(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(\/?)([a-z0-9]+)([^>]*)>/gi, (_match, slash, tagRaw, attrsRaw) => {
      const tag = String(tagRaw).toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return '';
      if (slash) return tag === 'br' ? '' : `</${tag}>`;
      if (tag === 'br') return '<br>';
      if (tag === 'a') {
        const hrefMatch = String(attrsRaw).match(/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const href = hrefMatch ? (hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? '') : '';
        if (isSafeLinkUrl(href)) {
          return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">`;
        }
        return '';
      }
      return `<${tag}>`;
    });
}

const ALLOWED_SVG_TAGS = new Set([
  'svg',
  'g',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'path',
  'text',
  'tspan',
  'defs',
  'marker',
  'lineargradient',
  'radialgradient',
  'stop',
  'title',
  'desc',
]);

/**
 * Strictly sanitizes SVG markup for AI-generated diagrams so only safe vector
 * primitives and non-script attributes can render.
 */
export function sanitizeSvg(rawSvg: string): string {
  if (!rawSvg) return '';
  const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return '';
  const svgStr = match[0];

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgStr, 'image/svg+xml');
    const root = doc.querySelector('svg');
    if (!root || doc.querySelector('parsererror')) {
      return '';
    }

    const walk = (el: Element) => {
      const children = Array.from(el.children);
      for (const child of children) {
        const tag = child.tagName.toLowerCase();
        if (!ALLOWED_SVG_TAGS.has(tag)) {
          child.remove();
          continue;
        }
        // Strip unsafe attributes (event handlers, external hrefs, style URLs)
        for (const attr of Array.from(child.attributes)) {
          const name = attr.name.toLowerCase();
          const val = attr.value.trim();
          if (
            name.startsWith('on') ||
            name === 'href' ||
            name === 'xlink:href' ||
            /javascript:/i.test(val) ||
            /url\(\s*['"]?https?:/i.test(val)
          ) {
            child.removeAttribute(attr.name);
          }
        }
        walk(child);
      }
    };

    for (const attr of Array.from(root.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith('on') || name === 'href' || name === 'xlink:href') {
        root.removeAttribute(attr.name);
      }
    }
    if (!root.getAttribute('viewBox')) {
      root.setAttribute('viewBox', '0 0 760 320');
    }
    const viewBoxParts = (root.getAttribute('viewBox') || '0 0 760 320')
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    const vbMinX = Number.isFinite(viewBoxParts[0]) ? viewBoxParts[0] : 0;
    const vbMinY = Number.isFinite(viewBoxParts[1]) ? viewBoxParts[1] : 0;
    const vbWidth = Number.isFinite(viewBoxParts[2]) && viewBoxParts[2] > 0 ? viewBoxParts[2] : 760;
    const vbHeight = Number.isFinite(viewBoxParts[3]) && viewBoxParts[3] > 0 ? viewBoxParts[3] : 320;

    // Remove any outer full-canvas background/frame <rect> so diagrams float seamlessly on the page
    const firstLevelRects = Array.from(root.children).filter(
      (child) => child.tagName.toLowerCase() === 'rect',
    );
    for (const rect of firstLevelRects) {
      const rx = Number.parseFloat(rect.getAttribute('x') ?? '0') || 0;
      const ry = Number.parseFloat(rect.getAttribute('y') ?? '0') || 0;
      const wAttr = (rect.getAttribute('width') ?? '').trim();
      const hAttr = (rect.getAttribute('height') ?? '').trim();
      const coversW = wAttr === '100%' || (Number.parseFloat(wAttr) || 0) >= vbWidth * 0.92;
      const coversH = hAttr === '100%' || (Number.parseFloat(hAttr) || 0) >= vbHeight * 0.92;
      if (Math.abs(rx - vbMinX) <= 8 && Math.abs(ry - vbMinY) <= 8 && coversW && coversH) {
        rect.remove();
      }
    }

    root.setAttribute('width', '100%');
    root.removeAttribute('height');
    walk(root);
    return root.outerHTML;
  }

  // Non-DOM fallback for Node unit tests and server-side usage
  const cleaned = svgStr
    .replace(/<(script|foreignObject|iframe|object|embed|image|a)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(image|script|iframe|embed)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(href|xlink:href)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');

  const vbMatch = cleaned.match(/viewBox\s*=\s*["']([^"']+)["']/i);
  const vbParts = (vbMatch?.[1] ?? '0 0 760 320').trim().split(/[\s,]+/).map(Number);
  const vbMinX = Number.isFinite(vbParts[0]) ? vbParts[0] : 0;
  const vbMinY = Number.isFinite(vbParts[1]) ? vbParts[1] : 0;
  const vbW = Number.isFinite(vbParts[2]) && vbParts[2] > 0 ? vbParts[2] : 760;
  const vbH = Number.isFinite(vbParts[3]) && vbParts[3] > 0 ? vbParts[3] : 320;

  return cleaned.replace(/<rect\b([^>]*)(?:\/>|>\s*<\/rect>)/gi, (full, attrs: string) => {
    const getAttr = (name: string) =>
      attrs.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i'))?.[1]?.trim() ?? '';
    const rx = Number.parseFloat(getAttr('x') || '0') || 0;
    const ry = Number.parseFloat(getAttr('y') || '0') || 0;
    const wAttr = getAttr('width');
    const hAttr = getAttr('height');
    const coversW = wAttr === '100%' || (Number.parseFloat(wAttr) || 0) >= vbW * 0.92;
    const coversH = hAttr === '100%' || (Number.parseFloat(hAttr) || 0) >= vbH * 0.92;
    if (Math.abs(rx - vbMinX) <= 8 && Math.abs(ry - vbMinY) <= 8 && coversW && coversH) {
      return '';
    }
    return full;
  });
}
