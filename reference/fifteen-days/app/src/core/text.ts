// Pure converters from Confluence storage format and Jira ADF to plain text lines.

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export function storageToText(xhtml: string): string {
  const marked = xhtml
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|h[1-6]|tr|div|blockquote|pre)>/gi, '\n')
    .replace(/<(p|li|h[1-6]|tr|div)\b[^>]*>/gi, '\n');
  return decodeEntities(marked.replace(/<[^>]+>/g, ''))
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').trim())
    .filter((l) => l.length > 0)
    .join('\n');
}

interface AdfNode {
  type?: string;
  text?: string;
  content?: AdfNode[];
}

export function adfToText(node: unknown): string {
  const lines: string[] = [];
  const walk = (n: AdfNode, buf: string[]): void => {
    if (n.type === 'text' && n.text) buf.push(n.text);
    for (const c of n.content ?? []) {
      if (['paragraph', 'heading', 'listItem', 'codeBlock'].includes(c.type ?? '')) {
        const inner: string[] = [];
        walk(c, inner);
        if (inner.length) lines.push(inner.join(''));
      } else walk(c, buf);
    }
  };
  if (!node || typeof node !== 'object') return '';
  const top: string[] = [];
  walk(node as AdfNode, top);
  if (top.length) lines.unshift(top.join(''));
  return lines.join('\n');
}

const ABBREVIATIONS = /(?:\b(?:U\.S|e\.g|i\.e|etc|vs|No|Inc|Ltd|Co|Dr|Mr|Ms|Mrs|approx)|\b[A-Z])$/;

/** First sentence, not fooled by abbreviations such as "U.S." or "e.g."; trimmed to max characters. */
export function firstSentence(s: string, max = Infinity): string {
  const t = s.replace(/\s+/g, ' ').trim();
  const re = /[.!?](?=\s+[A-Z(“"]|$)/g;
  let m: RegExpExecArray | null;
  let end = t.length;
  while ((m = re.exec(t))) {
    if (!ABBREVIATIONS.test(t.slice(0, m.index))) {
      end = m.index + 1;
      break;
    }
  }
  const one = t.slice(0, end);
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
}
