// Text normalisation and features for deterministic clustering (slice 2). Pure TypeScript.

const STOP = new Set(
  ('a an and are as at be been but by can could did do does for from get got has have i if in into is it its me my ' +
    'no not of on or our please so that the their them then there they this to too us was we were what when which who ' +
    'will with would you your hi hello thanks thank again also still only just new one two three day days before after ' +
    'about any some need needs needed want wants like should since every all how why now today morning since because ' +
    'eur via per question questions')
    .split(' '),
);

/** Very light English stemmer: enough to merge plural/verb forms (invoices/invoice, blocked/block). */
export function stem(w: string): string {
  if (w.length <= 4) return w;
  if (w.endsWith('ies') && w.length > 5) return w.slice(0, -3) + 'y';
  if (w.endsWith('ing') && w.length > 6) return w.slice(0, -3);
  if (w.endsWith('ed') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('es') && /(ss|sh|ch|x)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1);
  return w;
}

/** Lowercase words with stopwords, numbers and ids removed; synonyms mapped first (pack vocabulary). */
export function tokens(text: string, synonyms: Record<string, string> = {}): string[] {
  let t = ' ' + text.toLowerCase().replace(/[’']/g, '') + ' ';
  for (const [from, to] of Object.entries(synonyms)) {
    t = t.replace(new RegExp(`(?<![a-z0-9])${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`, 'g'), ` ${to} `);
  }
  return t
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !/\d/.test(w) && !STOP.has(w))
    .map(stem)
    .filter((w) => !STOP.has(w));
}

export interface FeatureOptions {
  synonyms?: Record<string, string>;
  /** Weight of summary tokens relative to description tokens. */
  summaryWeight?: number;
}

/** Bag of unigram + bigram counts; summary counted `summaryWeight` times. */
export function features(summary: string, body: string, o: FeatureOptions = {}): Map<string, number> {
  const m = new Map<string, number>();
  const add = (ws: string[], w: number) => {
    ws.forEach((x, i) => {
      m.set(x, (m.get(x) ?? 0) + w);
      if (i + 1 < ws.length) {
        const bg = `${x}_${ws[i + 1]}`;
        m.set(bg, (m.get(bg) ?? 0) + w);
      }
    });
  };
  add(tokens(summary, o.synonyms), o.summaryWeight ?? 2);
  add(tokens(body, o.synonyms), 1);
  return m;
}

/** Maps each stem to the word form used most often in the texts, so labels read "approved", not "approv". */
export function surfaceForms(texts: string[], synonyms: Record<string, string> = {}): (term: string) => string {
  const counts = new Map<string, Map<string, number>>();
  for (const text of texts) {
    let t = text.toLowerCase().replace(/[’']/g, '');
    for (const [from, to] of Object.entries(synonyms)) t = t.split(from).join(to);
    for (const w of t.split(/[^a-z0-9]+/)) {
      if (w.length < 2) continue;
      const s = stem(w);
      const m = counts.get(s) ?? new Map<string, number>();
      m.set(w, (m.get(w) ?? 0) + 1);
      counts.set(s, m);
    }
  }
  const best = (s: string) => {
    const m = counts.get(s);
    if (!m) return s;
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
  };
  return (term) => term.split('_').map(best).join(' ');
}
