import { describe, expect, it } from 'vitest';
import { agglomerate, cohesion, coreTerms, cosine, tfidf } from './cluster';
import { features, stem, tokens } from './text';
import { buildBrightwaterSet, PLANTED_PATTERNS } from '../packs/sample/brightwater';
import { businessPack } from '../packs/business';

describe('text', () => {
  it('stems plural and verb forms and drops stopwords, numbers and ids', () => {
    expect(stem('invoices')).toBe('invoice');
    expect(stem('blocked')).toBe('block');
    expect(tokens('Invoice INV-404 from the supplier is blocked!')).toEqual(['invoice', 'inv', 'supplier', 'block']);
  });
  it('maps pack synonyms before tokenising', () => {
    expect(tokens('PO missing', businessPack.synonyms)).toEqual(['purchase', 'order', 'miss']);
  });
  it('builds unigram and bigram features with summary weight', () => {
    const f = features('Password reset', 'reset please', { summaryWeight: 2 });
    expect(f.get('password_reset')).toBe(2);
    expect(f.get('reset')).toBe(3);
  });
});

describe('clustering', () => {
  it('groups identical documents and keeps unrelated ones apart', () => {
    const docs = [
      { id: 'a', features: features('password reset outlook', '') },
      { id: 'b', features: features('password reset vpn', '') },
      { id: 'c', features: features('invoice blocked supplier', '') },
      { id: 'd', features: features('invoice blocked order', '') },
    ];
    const v = tfidf(docs);
    expect(cosine(v.get('a')!, v.get('b')!)).toBeGreaterThan(0.5);
    expect(agglomerate(['a', 'b', 'c', 'd'], v, { threshold: 0.3 })).toEqual([['a', 'b'], ['c', 'd']]);
  });

  it('recovers every planted pattern in the sample set with recall ≥ 0.8 and purity ≥ 0.85, and no noise cards', () => {
    const set = buildBrightwaterSet();
    const docs = set.tickets.map((t, i) => ({ id: String(i), features: features(t.summary, t.text, { synonyms: businessPack.synonyms }) }));
    const vecs = tfidf(docs);
    const groups = agglomerate(docs.map((d) => d.id), vecs, { threshold: businessPack.threshold }).filter((g) => g.length >= businessPack.minCardSize && coreTerms(g, vecs, businessPack.core.share).length >= businessPack.core.minTerms);
    const pat = (id: string) => set.tickets[Number(id)].pattern;
    for (const p of PLANTED_PATTERNS) {
      const total = set.tickets.filter((t) => t.pattern === p).length;
      const best = groups.map((g) => ({ g, hit: g.filter((x) => pat(x) === p).length })).sort((a, b) => b.hit - a.hit)[0];
      expect(best.hit / total, p).toBeGreaterThanOrEqual(0.8);
      expect(best.hit / best.g.length, p).toBeGreaterThanOrEqual(0.85);
    }
    for (const g of groups) expect(g.filter((x) => pat(x) === null).length / g.length).toBeLessThan(0.5);
    expect(cohesion(groups[0], vecs)).toBeGreaterThan(0.15);
  });

  it('is deterministic', () => {
    const set = buildBrightwaterSet();
    const run = () => {
      const docs = set.tickets.map((t, i) => ({ id: String(i), features: features(t.summary, t.text, { synonyms: businessPack.synonyms }) }));
      return agglomerate(docs.map((d) => d.id), tfidf(docs), { threshold: businessPack.threshold });
    };
    expect(run()).toEqual(run());
  });
});

describe('surface forms', () => {
  it('shows the most common word form for a stem', async () => {
    const { surfaceForms } = await import('./text');
    const d = surfaceForms(['Approved by manager', 'approved again', 'approve it', 'Bank details changed']);
    expect(d('approv')).toBe('approved');
    expect(d('bank_detail')).toBe('bank details');
  });
});
