// Slice 6 validation on Zenodo 7648117 (real IT support tickets, CC BY 4.0). Plan: specs/06-validation/plan.md.
// Usage (from app/):
//   npx tsx scripts/validate/zenodo.ts blind     → validation/blind-review.md (cards WITHOUT labels)
//   npx tsx scripts/validate/zenodo.ts metrics   → validation/report-zenodo.md (needs the review file filled in)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mine } from '../../src/core/mining';
import type { MinedTicket } from '../../src/core/card';
import { businessPack } from '../../src/packs/business';
import type { TaxonomyPack } from '../../src/core/pack';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', '..');
const DATA = join(ROOT, 'validation', 'data', 'zenodo-7648117');

/** Minimal RFC 4180 CSV parser (quoted fields, doubled quotes, newlines inside quotes). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') row.push(field), (field = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field), rows.push(row), (row = []), (field = '');
    } else field += c;
  }
  if (field || row.length) row.push(field), rows.push(row);
  return rows.filter((r) => r.length > 1 || r[0]);
}

export function load(): Array<{ id: string; text: string; label: string }> {
  const out: Array<{ id: string; text: string; label: string }> = [];
  for (const part of ['train', 'test']) {
    const x = parseCsv(readFileSync(join(DATA, `X_${part}.csv`), 'utf8')).slice(1);
    const y = new Map(parseCsv(readFileSync(join(DATA, `y_${part}.csv`), 'utf8')).slice(1).map((r) => [r[0], r[1]]));
    for (const [id, text] of x) out.push({ id, text, label: y.get(id) ?? '?' });
  }
  return out;
}

/** Data preparation (stated in the report): remove anonymisation tags such as [NAME], which real Jira data does not have. */
const clean = (s: string) => s.replace(/\[[A-Z _]+\]/g, ' ').replace(/\s+/g, ' ').trim();

export function toTickets(rows: ReturnType<typeof load>): MinedTicket[] {
  return rows.map((r) => {
    const t = clean(r.text);
    // No summary field in this dataset: first sentence / first 80 characters as summary, the rest as description.
    const cut = t.search(/[.!?\n]\s/);
    const summary = (cut > 10 && cut < 120 ? t.slice(0, cut + 1) : t.slice(0, 80)).trim();
    return {
      key: `Z-${r.id}`, projectKey: 'Z', projectName: 'IT support (Zenodo)', summary, text: t, reported: '2020-01-01',
      requestingTeam: null, statusCategory: 'done', effortMinutes: null, linkedKeys: [], reopened: false, url: `zenodo:${r.id}`,
    };
  });
}

const ENGLISH = new Set('the to and a of is in for i not my please with it on be can you this have from are we at'.split(' '));
const lang = (t: string) => {
  const w = t.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  return w.length && w.filter((x) => ENGLISH.has(x)).length / w.length >= 0.08 ? 'en' : 'other';
};

function rng(seed: number) {
  let a = seed >>> 0;
  return () => ((a = (a * 1664525 + 1013904223) >>> 0), a / 4294967296);
}

function runCards(tickets: MinedTicket[], pack: TaxonomyPack = businessPack) {
  return mine('validation', tickets, pack);
}

const mode = process.argv[2];
const rows = load();
const tickets = toTickets(rows);
const labelOf = new Map(rows.map((r) => [`Z-${r.id}`, r.label]));
const result = runCards(tickets);

if (mode === 'blind') {
  const lines = [
    '# Blind review – Zenodo 7648117 (filled in WITHOUT seeing the labels)',
    '',
    `Run ${new Date().toISOString().slice(0, 10)}: ${result.ticketsRead} tickets, ${result.cards.length} cards, ${result.ticketsRead - result.ungrouped} tickets in cards.`,
    'For each card write in the two lines: `verdict: yes|partly|no` and `name: <short name>`.',
    '',
  ];
  result.cards.forEach((c, i) => {
    lines.push(`## Card ${i + 1} (${c.volume.tickets} tickets, Evidence ${c.evidence.score}, kind: ${c.kind.label})`);
    lines.push(`Shared core: ${c.core.map((x) => `${x.term} ${Math.round(x.share * 100)} %`).join(', ')}`);
    const members = c.ticketKeys.slice();
    const r = rng(i + 1);
    const pickExtra = members.sort(() => r() - 0.5).slice(0, 3);
    for (const k of [...c.examples.map((e) => e.key), ...pickExtra.filter((k) => !c.examples.some((e) => e.key === k))].slice(0, 8)) {
      const t = tickets.find((x) => x.key === k)!;
      lines.push(`- ${k}: ${t.text.slice(0, 160)}`);
    }
    lines.push('verdict: ', 'name: ', '');
  });
  writeFileSync(join(ROOT, 'validation', 'blind-review.md'), lines.join('\n'));
  console.log(`wrote validation/blind-review.md with ${result.cards.length} cards`);
}

if (mode === 'metrics') {
  const review = existsSync(join(ROOT, 'validation', 'blind-review.md')) ? readFileSync(join(ROOT, 'validation', 'blind-review.md'), 'utf8') : '';
  // Verdicts are matched to cards by the card's first example ticket (the review may cover a larger card set).
  const blocks = review.split('\n## Card ').slice(1);
  const byFirst = new Map(
    blocks.map((b) => [
      (b.match(/\n- (Z-\d+):/) ?? [])[1],
      { v: ((b.match(/^verdict:\s*(yes|partly|no)/m) ?? [])[1] ?? '?').toLowerCase(), n: ((b.match(/^name:\s*(.+)$/m) ?? [])[1] ?? '').trim() },
    ]),
  );
  const verdicts = result.cards.map((c) => byFirst.get(c.examples[0].key)?.v ?? '?');
  const names = result.cards.map((c) => byFirst.get(c.examples[0].key)?.n ?? '');
  const labels = [...new Set(rows.map((r) => r.label))];
  const dist = labels.map((l) => [l, rows.filter((r) => r.label === l).length] as const).sort((a, b) => b[1] - a[1]);
  const purityOf = (keys: string[]) => {
    const c = new Map<string, number>();
    for (const k of keys) c.set(labelOf.get(k)!, (c.get(labelOf.get(k)!) ?? 0) + 1);
    const [lab, n] = [...c.entries()].sort((a, b) => b[1] - a[1])[0];
    return { label: lab, purity: n / keys.length };
  };
  const cards = result.cards.map((c, i) => ({ c, i, ...purityOf(c.ticketKeys), verdict: verdicts[i] ?? '?', name: names[i] ?? '' }));
  const total = cards.reduce((n, x) => n + x.c.volume.tickets, 0);
  const wPurity = cards.reduce((n, x) => n + x.purity * x.c.volume.tickets, 0) / total;
  const share70 = cards.filter((x) => x.purity >= 0.7).length / cards.length;
  // Chance: random groups of the same sizes drawn from all tickets.
  const rr = rng(42);
  let chance = 0;
  for (let rep = 0; rep < 200; rep++)
    for (const x of cards) {
      const keys = Array.from({ length: x.c.volume.tickets }, () => tickets[Math.floor(rr() * tickets.length)].key);
      chance += purityOf(keys).purity * x.c.volume.tickets;
    }
  chance /= 200 * total;
  const yes = verdicts.filter((v) => v === 'yes').length + 0.5 * verdicts.filter((v) => v === 'partly').length;
  const m3 = verdicts.some((v) => v !== '?') ? yes / cards.length : NaN;
  // Stability: 5 runs on 80 % subsamples.
  let stableCount = 0;
  const subs = [1, 2, 3, 4, 5].map((s) => {
    const r = rng(100 + s);
    const sub = tickets.filter(() => r() < 0.8);
    return { keys: new Set(sub.map((t) => t.key)), cards: runCards(sub).cards };
  });
  for (const x of cards) {
    let hits = 0;
    for (const s of subs) {
      const mine = x.c.ticketKeys.filter((k) => s.keys.has(k));
      const ok = s.cards.some((o) => {
        const inter = o.ticketKeys.filter((k) => mine.includes(k)).length;
        return inter / (mine.length + o.ticketKeys.length - inter) >= 0.5;
      });
      if (ok) hits++;
    }
    if (hits >= 4) stableCount++;
  }
  const m4 = stableCount / cards.length;
  const m5 = cards.filter((x) => x.verdict === 'no' && x.purity < 0.5).length / cards.length;
  const m6 = result.cards.every((c) => c.volume.tickets === c.ticketKeys.length && c.examples.every((e) => c.ticketKeys.includes(e.key)));
  // Language split.
  const enKeys = new Set(tickets.filter((t) => lang(t.text) === 'en').map((t) => t.key));
  const inCards = new Set(result.cards.flatMap((c) => c.ticketKeys));
  const covEn = [...enKeys].filter((k) => inCards.has(k)).length / enKeys.size;
  const otherN = tickets.length - enKeys.size;
  const covOther = tickets.filter((t) => !enKeys.has(t.key) && inCards.has(t.key)).length / Math.max(1, otherN);
  // Sensitivity.
  const sweep = [0.1, 0.12, 0.15, 0.18, 0.2, 0.25].map((th) => {
    const r = runCards(tickets, { ...businessPack, threshold: th });
    const tot = r.cards.reduce((n, c) => n + c.volume.tickets, 0);
    const wp = r.cards.reduce((n, c) => n + purityOf(c.ticketKeys).purity * c.volume.tickets, 0) / Math.max(1, tot);
    return `| ${th} | ${r.cards.length} | ${Math.round((100 * tot) / tickets.length)} % | ${wp.toFixed(2)} |`;
  });
  const pass = (b: boolean) => (b ? '**pass**' : '**fail**');
  const p1 = wPurity >= 0.75 && share70 >= 0.7;
  const p1b = wPurity - chance >= 0.2;
  const p3 = m3 >= 0.7;
  const p4 = m4 >= 0.7;
  const p5 = m5 <= 0.1;
  const verdict = p1 && p1b && p3 && p4 && p5 ? 'works' : p1 && p3 ? 'works with limits' : 'does not work';
  const md = [
    '# Validation on real tickets – Zenodo 7648117',
    '',
    `Run ${new Date().toISOString().slice(0, 10)} with the business-teams pack (threshold ${businessPack.threshold}, min ${businessPack.minCardSize} tickets, shared core ${businessPack.core.minTerms} terms ≥ ${Math.round(businessPack.core.share * 100)} %, concentration ≥ ${businessPack.core.minConcentration ?? 0}). Plan and criteria: \`specs/06-validation/plan.md\` (written before the run).`,
    '',
    'Data: "Classification of IT Support Tickets", Zenodo record 7648117 (CC BY 4.0), 2,229 real tickets of an IT support company, labelled by three IT professionals into 7 categories. Preparation: anonymisation tags such as [NAME] removed; first sentence used as summary.',
    '',
    `## Verdict: ${verdict}`,
    '',
    '| # | Metric | Result | Criterion | |',
    '|---|---|---|---|---|',
    `| M1 | Weighted card purity / cards ≥ 0.70 | ${wPurity.toFixed(2)} / ${Math.round(share70 * 100)} % | ≥ 0.75 and ≥ 70 % | ${pass(p1)} |`,
    `| M1b | Lift over random groups of the same size | ${(wPurity - chance).toFixed(2)} (chance ${chance.toFixed(2)}) | ≥ 0.20 | ${pass(p1b)} |`,
    `| M2 | Coverage | ${Math.round((100 * total) / tickets.length)} % (${total} of ${tickets.length}) | reported | |`,
    `| M3 | Blind review "one recurring request" | ${Number.isNaN(m3) ? 'not filled in' : Math.round(m3 * 100) + ' %'} | ≥ 70 % | ${pass(p3)} |`,
    `| M4 | Stable over 5 subsamples (≥ 4 of 5) | ${Math.round(m4 * 100)} % | ≥ 70 % | ${pass(p4)} |`,
    `| M5 | Noise cards (review "no" and purity < 0.5) | ${Math.round(m5 * 100)} % | ≤ 10 % | ${pass(p5)} |`,
    `| M6 | Counts and examples consistent | ${m6 ? 'yes' : 'NO'} | 100 % | ${pass(m6)} |`,
    '',
    `Language: ${enKeys.size} tickets detected as English, ${otherN} other. Coverage English ${Math.round(covEn * 100)} %, other ${Math.round(covOther * 100)} %.`,
    '',
    `Label distribution: ${dist.map(([l, n]) => `${l} ${n}`).join(', ')}.`,
    '',
    '## Cards',
    '',
    '| # | Blind name | Tickets | Evidence | Majority label | Purity | Review | Kind (pack) |',
    '|---|---|---|---|---|---|---|---|',
    ...cards.map((x) => `| ${x.i + 1} | ${x.name} | ${x.c.volume.tickets} | ${x.c.evidence.score} | ${x.label} | ${x.purity.toFixed(2)} | ${x.verdict} | ${x.c.kind.label} |`),
    '',
    '## Sensitivity (not used for the verdict)',
    '',
    '| Threshold | Cards | Coverage | Weighted purity |',
    '|---|---|---|---|',
    ...sweep,
  ];
  writeFileSync(join(ROOT, 'validation', 'report-zenodo.md'), md.join('\n'));
  console.log(md.slice(0, 20).join('\n'));
}
