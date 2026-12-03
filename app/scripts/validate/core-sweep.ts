// Second run (after the fix): which cards of the out-of-the-box run survive the distinctive-core rule, per cut-off,
// with the blind verdicts given before the fix. Also re-checks the synthetic set. Usage: npx tsx scripts/validate/core-sweep.ts
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mine, toMinedTicket } from '../../src/core/mining';
import { asJiraIssues, MEMORY_STATUS_CATEGORIES } from '../../src/core/sampleData';
import { buildBrightwaterSet } from '../../src/packs/sample/brightwater';
import { businessPack } from '../../src/packs/business';
import { parseCsv } from './zenodo';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', '..');
void parseCsv;
const review = readFileSync(join(ROOT, 'validation', 'blind-review.md'), 'utf8');
const firstKey = [...review.matchAll(/^## Card (\d+)[^\n]*\n[^\n]*\n- (Z-\d+):/gm)].map((m) => ({ n: Number(m[1]), key: m[2] }));
const verdicts = [...review.matchAll(/^verdict:\s*(yes|partly|no)/gm)].map((m) => m[1]);
const set = buildBrightwaterSet();
const synth = asJiraIssues(set).map((i) => toMinedTicket(i, 'https://x', MEMORY_STATUS_CATEGORIES));
for (const cut of [0, 0.3, 0.5, 0.7]) {
  const pack = { ...businessPack, core: { ...businessPack.core, minConcentration: cut } };
  const s = mine('s', synth, pack);
  console.log(`cut ${cut}: synthetic cards ${s.cards.length}`);
}

// Zenodo: cards per cut-off with the verdicts from the blind review (cards are matched by their first example).
import { load, toTickets } from './zenodo';
const rows = load();
const tickets = toTickets(rows);
const labelOf = new Map(rows.map((r) => [`Z-${r.id}`, r.label]));
const verdictOf = new Map(firstKey.map((f, i) => [f.key, verdicts[i]]));
for (const cut of [0, 0.3, 0.5, 0.7]) {
  const pack = { ...businessPack, core: { ...businessPack.core, minConcentration: cut } };
  const r = mine('z', tickets, pack);
  const vs = r.cards.map((c) => verdictOf.get(c.examples[0].key) ?? '?');
  const yes = vs.filter((v) => v === 'yes').length + 0.5 * vs.filter((v) => v === 'partly').length;
  const pur = r.cards.map((c) => {
    const m = new Map<string, number>();
    for (const k of c.ticketKeys) m.set(labelOf.get(k)!, (m.get(labelOf.get(k)!) ?? 0) + 1);
    return Math.max(...m.values()) / c.ticketKeys.length;
  });
  const tot = r.cards.reduce((n, c) => n + c.volume.tickets, 0);
  const wp = r.cards.reduce((n, c, i) => n + pur[i] * c.volume.tickets, 0) / tot;
  const noise = r.cards.filter((c, i) => vs[i] === 'no' && pur[i] < 0.5).length;
  console.log(
    `zenodo cut ${cut}: cards ${r.cards.length}, unmatched ${vs.filter((v) => v === '?').length}, review yes ${Math.round((100 * yes) / r.cards.length)} %, ` +
      `weighted purity ${wp.toFixed(2)}, cards ≥0.70 ${Math.round((100 * pur.filter((p) => p >= 0.7).length) / r.cards.length)} %, noise ${Math.round((100 * noise) / r.cards.length)} %, coverage ${Math.round((100 * tot) / tickets.length)} %, "no" cards left ${vs.filter((v) => v === 'no').length}`,
  );
}
