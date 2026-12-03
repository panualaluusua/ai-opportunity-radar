// Slice 6b held-out check + business impact on Hugging Face customer-support-tickets (synthetic, CC BY-NC 4.0).
// Plan: specs/06-validation/plan-heldout.md. Radar frozen (business pack as shipped). Usage (from app/):
//   npx tsx scripts/validate/hf.ts blind     → validation/blind-review-hf.md (cards WITHOUT labels, sample A)
//   npx tsx scripts/validate/hf.ts metrics   → validation/report-hf.md
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mine } from '../../src/core/mining';
import type { MinedTicket } from '../../src/core/card';
import { businessPack } from '../../src/packs/business';
import { parseCsv } from './csv';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', '..');
const FILE = join(ROOT, 'validation', 'data', 'hf-customer-support', 'tickets.csv');

type Row = { i: number; subject: string; body: string; type: string; queue: string; tag: string; lang: string };

function loadEnglish(): Row[] {
  const rows = parseCsv(readFileSync(FILE, 'utf8'));
  const h = rows[0];
  const col = (n: string) => h.indexOf(n);
  return rows
    .slice(1)
    .map((r, i) => ({ i, subject: r[col('subject')] ?? '', body: (r[col('body')] ?? '').replace(/\n/g, '\n'), type: r[col('type')] ?? '', queue: r[col('queue')] ?? '', tag: r[col('tag_1')] ?? '', lang: r[col('language')] ?? '' }))
    .filter((r) => r.lang === 'en' && (r.subject || r.body));
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => ((a = (a * 1664525 + 1013904223) >>> 0), a / 4294967296);
}

export function sample(all: Row[], seed: number, n = 3000): Row[] {
  const r = rng(seed);
  const idx = all.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, n).map((i) => all[i]);
}

const toTickets = (rows: Row[]): MinedTicket[] =>
  rows.map((r) => ({
    key: `H-${r.i}`, projectKey: 'H', projectName: 'Customer support (HF)', summary: r.subject || r.body.slice(0, 80), text: r.body,
    reported: '2025-01-01', requestingTeam: null, statusCategory: 'done', effortMinutes: null, linkedKeys: [], reopened: false, url: `hf:${r.i}`,
  }));

const mode = process.argv[2];
const all = loadEnglish();
const A = sample(all, 2026);
const tA = toTickets(A);
const rA = mine('hfA', tA, businessPack);

if (mode === 'blind') {
  const lines = [
    '# Blind review – HF customer-support-tickets (synthetic), sample A (filled in WITHOUT seeing queue, type or tags)',
    '',
    `Run ${new Date().toISOString().slice(0, 10)}: ${all.length} English tickets in the file, sample of ${tA.length}, ${rA.cards.length} cards, ${rA.ticketsRead - rA.ungrouped} tickets in cards.`,
    'Per card: `verdict: yes|partly|no`, `name: …`, `act: act|maybe|no – why`.',
    '',
  ];
  rA.cards.forEach((c, n) => {
    lines.push(`## Card ${n + 1} (${c.volume.tickets} tickets, Evidence ${c.evidence.score}, solution: ${c.solution.label}, title: ${c.name})`);
    lines.push(`Shared core: ${c.core.map((x) => `${x.term} ${Math.round(x.share * 100)} %`).join(', ')}`);
    const r = rng(n + 7);
    const extra = c.ticketKeys.slice().sort(() => r() - 0.5).slice(0, 3);
    for (const k of [...c.examples.map((e) => e.key), ...extra.filter((k) => !c.examples.some((e) => e.key === k))].slice(0, 8)) {
      const t = tA.find((x) => x.key === k)!;
      lines.push(`- ${k}: ${t.summary.slice(0, 90)} — ${t.text.replace(/\s+/g, ' ').slice(0, 140)}`);
    }
    lines.push('verdict: ', 'name: ', 'act: ', '');
  });
  writeFileSync(join(ROOT, 'validation', 'blind-review-hf.md'), lines.join('\n'));
  console.log(`wrote validation/blind-review-hf.md with ${rA.cards.length} cards (${all.length} English tickets in file)`);
}

if (mode === 'sampleB') {
  // Second sample (different seed): top-5 cards for a separate blind naming (B4).
  const tB = toTickets(sample(all, 7));
  const rB = mine('hfB', tB, businessPack);
  const top = [...rB.cards].sort((a, b) => b.volume.tickets - a.volume.tickets).slice(0, 5);
  console.log(`sample B: ${rB.cards.length} cards, ${rB.ticketsRead - rB.ungrouped} tickets in cards`);
  for (const c of top) {
    console.log(`## ${c.volume.tickets} tickets: ` + c.examples.slice(0, 4).map((e) => tB.find((t) => t.key === e.key)!.summary.slice(0, 70)).join(' | '));
  }
}

if (mode === 'metrics') {
  const review = readFileSync(join(ROOT, 'validation', 'blind-review-hf.md'), 'utf8');
  const blocks = review.split('\n## Card ').slice(1);
  const byFirst = new Map(
    blocks.map((b) => [
      (b.match(/\n- (H-\d+):/) ?? [])[1],
      {
        v: ((b.match(/^verdict:\s*(yes|partly|no)/m) ?? [])[1] ?? '?').toLowerCase(),
        n: ((b.match(/^name:\s*(.+)$/m) ?? [])[1] ?? '').trim(),
        act: ((b.match(/^act:\s*(act|maybe|no)/m) ?? [])[1] ?? '?').toLowerCase(),
      },
    ]),
  );
  const labelOf = new Map(A.map((r) => [`H-${r.i}`, r.queue]));
  const purityOf = (keys: string[]) => {
    const m = new Map<string, number>();
    for (const k of keys) m.set(labelOf.get(k)!, (m.get(labelOf.get(k)!) ?? 0) + 1);
    const [lab, n] = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
    return { label: lab, purity: n / keys.length };
  };
  const cards = rA.cards.map((c) => ({ c, ...purityOf(c.ticketKeys), ...(byFirst.get(c.examples[0].key) ?? { v: '?', n: '', act: '?' }) }));
  const N = tA.length;
  const inCards = cards.reduce((n, x) => n + x.c.volume.tickets, 0);
  const wP = cards.reduce((n, x) => n + x.purity * x.c.volume.tickets, 0) / inCards;
  const share70 = cards.filter((x) => x.purity >= 0.7).length / cards.length;
  const rr = rng(42);
  let chance = 0;
  for (let rep = 0; rep < 200; rep++)
    for (const x of cards) chance += purityOf(Array.from({ length: x.c.volume.tickets }, () => tA[Math.floor(rr() * N)].key)).purity * x.c.volume.tickets;
  chance /= 200 * inCards;
  const m3 = (cards.filter((x) => x.v === 'yes').length + 0.5 * cards.filter((x) => x.v === 'partly').length) / cards.length;
  const m5 = cards.filter((x) => x.v === 'no' && x.purity < 0.5).length / cards.length;
  let stable = 0;
  const subs = [1, 2, 3, 4, 5].map((s) => {
    const r = rng(300 + s);
    const sub = tA.filter(() => r() < 0.8);
    return { keys: new Set(sub.map((t) => t.key)), cards: mine('s', sub, businessPack).cards };
  });
  for (const x of cards) {
    let hits = 0;
    for (const s of subs) {
      const mineK = x.c.ticketKeys.filter((k) => s.keys.has(k));
      if (s.cards.some((o) => { const i = o.ticketKeys.filter((k) => mineK.includes(k)).length; return i / (mineK.length + o.ticketKeys.length - i) >= 0.5; })) hits++;
    }
    if (hits >= 4) stable++;
  }
  const m4 = stable / cards.length;
  const top5 = [...cards].sort((a, b) => b.c.volume.tickets - a.c.volume.tickets).slice(0, 5);
  const b1 = top5.reduce((n, x) => n + x.c.volume.tickets, 0) / N;
  const b2 = cards.filter((x) => x.act === 'act').reduce((n, x) => n + x.c.volume.tickets, 0) / N;
  const b3 = cards.filter((x) => x.c.solution.id !== 'review').reduce((n, x) => n + x.c.volume.tickets, 0) / inCards;
  const pass = (b: boolean) => (b ? '**pass**' : '**fail**');
  const md = [
    '# Held-out check and business impact – HF customer-support-tickets (synthetic)',
    '',
    `Run ${new Date().toISOString().slice(0, 10)}, radar frozen after the Zenodo run. Plan: \`specs/06-validation/plan-heldout.md\`. Sample A: ${N} English tickets (seed 2026) of ${all.length} in the file.`,
    '',
    '| # | Metric | Result | Criterion | |',
    '|---|---|---|---|---|',
    `| M1 | Weighted queue purity / cards ≥ 0.70 | ${wP.toFixed(2)} / ${Math.round(share70 * 100)} % | ≥ 0.75 and ≥ 70 % | ${pass(wP >= 0.75 && share70 >= 0.7)} |`,
    `| M1b | Lift over random groups | ${(wP - chance).toFixed(2)} (chance ${chance.toFixed(2)}) | ≥ 0.20 | ${pass(wP - chance >= 0.2)} |`,
    `| M2 | Coverage | ${Math.round((100 * inCards) / N)} % (${inCards} of ${N}) | reported | |`,
    `| M3 | Blind "one recurring request" | ${Math.round(m3 * 100)} % | ≥ 70 % | ${pass(m3 >= 0.7)} |`,
    `| M4 | Stable (≥ 4 of 5 subsamples) | ${Math.round(m4 * 100)} % | ≥ 70 % | ${pass(m4 >= 0.7)} |`,
    `| M5 | Noise cards | ${Math.round(m5 * 100)} % | ≤ 10 % | ${pass(m5 <= 0.1)} |`,
    `| B1 | Share of all tickets in the 5 largest cards | ${Math.round(b1 * 100)} % | ≥ 20 % | ${pass(b1 >= 0.2)} |`,
    `| B2 | Share of all tickets in cards a manager would act on | ${Math.round(b2 * 100)} % | ≥ 25 % | ${pass(b2 >= 0.25)} |`,
    `| B3 | Carded tickets with a concrete solution type | ${Math.round(b3 * 100)} % | ≥ 50 % | ${pass(b3 >= 0.5)} |`,
    '',
    '## Cards (sample A)',
    '',
    '| Blind name | Tickets | Queue (majority) | Purity | Review | Act | Solution (pack) |',
    '|---|---|---|---|---|---|---|',
    ...[...cards].sort((a, b) => b.c.volume.tickets - a.c.volume.tickets).map((x) => `| ${x.n} | ${x.c.volume.tickets} | ${x.label} | ${x.purity.toFixed(2)} | ${x.v} | ${x.act} | ${x.c.solution.label} |`),
  ];
  writeFileSync(join(ROOT, 'validation', 'report-hf.md'), md.join('\n'));
  console.log(md.slice(4, 16).join('\n'));
}
