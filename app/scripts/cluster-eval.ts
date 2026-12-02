// Quality check of the clustering engine on the planted sample set: per pattern, the best cluster's recall and
// purity, and clusters ≥ minSize that are mostly noise. Usage: npx tsx scripts/cluster-eval.ts [threshold...]
import { buildBrightwaterSet } from '../src/packs/sample/brightwater';
import { agglomerate, coreTerms, tfidf } from '../src/core/cluster';
import { features } from '../src/core/text';
import { businessPack } from '../src/packs/business';

const set = buildBrightwaterSet();
const docs = set.tickets.map((t, i) => ({ id: String(i), features: features(t.summary, t.text, { synonyms: businessPack.synonyms }) }));
const vecs = tfidf(docs);
const ths = process.argv.slice(2).map(Number);
for (const th of ths.length ? ths : [0.1, 0.15, 0.2, 0.25, 0.3]) {
  const groups = agglomerate(docs.map((d) => d.id), vecs, { threshold: th }).filter((g) => g.length >= businessPack.minCardSize && coreTerms(g, vecs, businessPack.core.share).length >= businessPack.core.minTerms);
  const pat = (id: string) => set.tickets[Number(id)].pattern ?? 'noise';
  const lines: string[] = [];
  let ok = 0;
  for (const p of [...new Set(set.tickets.map((t) => t.pattern).filter(Boolean))] as string[]) {
    const total = set.tickets.filter((t) => t.pattern === p).length;
    let bestG: string[] = [];
    let hit = 0;
    for (const g of groups) {
      const h = g.filter((x) => pat(x) === p).length;
      if (h > hit) [hit, bestG] = [h, g];
    }
    const recall = hit / total;
    const purity = bestG.length ? hit / bestG.length : 0;
    if (recall >= 0.8 && purity >= 0.85) ok++;
    lines.push(`  ${p.padEnd(28)} recall ${recall.toFixed(2)} purity ${purity.toFixed(2)} (${hit}/${total}, group ${bestG.length})`);
  }
  const noisy = groups.filter((g) => g.filter((x) => pat(x) === 'noise').length / g.length > 0.5);
  console.log(`threshold ${th}: ${groups.length} groups ≥ ${businessPack.minCardSize}, ${ok}/${set.tickets.filter((t, i, a) => t.pattern && a.findIndex((x) => x.pattern === t.pattern) === i).length} patterns good, ${noisy.length} noise groups`);
  if (ths.length) console.log(lines.join('\n'));
}
