import { describe, expect, it } from 'vitest';
import { adfToText, carryOver, mine, toMinedTicket } from './mining';
import { evidenceScore, levelFor, monthsSpanned } from './card';
import { asJiraIssues, MEMORY_STATUS_CATEGORIES } from './sampleData';
import { buildBrightwaterSet } from '../packs/sample/brightwater';
import { businessPack } from '../packs/business';

const SITE = 'https://example.atlassian.net';
const set = buildBrightwaterSet();
const issues = asJiraIssues(set);
const tickets = issues.map((i) => toMinedTicket(i, SITE, MEMORY_STATUS_CATEGORIES));
const result = mine('run-1', tickets, businessPack);

describe('parsing', () => {
  it('turns ADF into lines', () => {
    expect(adfToText({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'a' }] }, { type: 'paragraph', content: [{ type: 'text', text: 'b' }] }] })).toBe('a\nb');
  });
  it('reads the declared date and requesting team and strips header lines', () => {
    const t = tickets[0];
    expect(t.reported).toBe(set.tickets[0].reported);
    expect(t.requestingTeam).toBe(set.tickets[0].requestingTeam);
    expect(t.text).toBe(set.tickets[0].text);
    expect(t.url).toBe(`${SITE}/browse/${t.key}`);
    expect(t.effortMinutes).toBe(set.tickets[0].effortMinutes);
  });
  it('falls back to created when no date line exists', () => {
    const t = toMinedTicket({ key: 'X-1', fields: { summary: 's', created: '2026-10-05T10:00:00.000+0000' } }, SITE);
    expect(t.reported).toBe('2026-10-05');
    expect(t.requestingTeam).toBeNull();
    expect(t.effortMinutes).toBeNull();
  });
});

describe('cards from the sample set', () => {
  it('makes one card per planted pattern, each citing only counted tickets', () => {
    expect(result.cards).toHaveLength(12);
    expect(result.ticketsRead).toBe(set.tickets.length);
    for (const c of result.cards) {
      expect(c.volume.tickets).toBe(c.ticketKeys.length);
      expect(c.projects.reduce((n, p) => n + p.tickets, 0)).toBe(c.volume.tickets);
      expect(c.examples.length).toBeGreaterThanOrEqual(3);
      for (const e of c.examples) expect(c.ticketKeys).toContain(e.key);
      expect(c.evidence.score).toBe(c.evidence.volume.points + c.evidence.fit.points + c.evidence.reach.points);
      expect(c.evidence.score).toBeGreaterThan(0);
      expect(c.evidence.score).toBeLessThanOrEqual(100);
    }
  });
  it('finds both cross-functional patterns with examples from each side', () => {
    const cross = result.cards.filter((c) => c.crossFunctional);
    expect(cross.map((c) => c.projects.map((p) => p.key).sort().join('+')).sort()).toEqual(['BWFIN+BWHR+BWSAL', 'BWFIN+BWPRC', 'BWFIN+BWPRC+BWSAL', 'BWHR+BWIT']);
    for (const c of cross.filter((x) => x.projects.length === 2)) {
      expect(new Set(c.examples.map((e) => e.project)).size).toBe(2);
      expect(c.level.id).toBe('org');
    }
  });
  it('classifies the kinds of work and solution types from the pack', () => {
    const byKind = Object.fromEntries(result.cards.map((c) => [c.typicalRequest, `${c.kind.id}/${c.solution.id}`]));
    const kinds = result.cards.map((c) => c.kind.id);
    expect(kinds).toContain('access');
    expect(kinds).toContain('document');
    expect(kinds).toContain('analysis');
    expect(kinds).toContain('onboarding');
    expect(Object.keys(byKind)).toHaveLength(12);
  });
  it('ranks by Evidence Score and puts a cross-functional card near the top', () => {
    const scores = result.cards.map((c) => c.evidence.score);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    expect(result.cards.slice(0, 3).some((c) => c.crossFunctional)).toBe(true);
  });
  it('counts hand-offs, cases, the usual path and rework from links and status history', () => {
    const d1 = result.cards.find((c) => c.projects.length === 3 && c.projects.some((p) => p.key === 'BWHR'))!;
    expect(d1.volume.tickets).toBe(39);
    expect(d1.flow).toEqual({ handoffs: 26, chains: 13, path: ['BWSAL', 'BWFIN', 'BWHR'], reworkTickets: 16, reworkShare: 0.41 });
    expect(d1.evidence.reach.points).toBe(25);
    expect(d1.evidence.reach.detail).toContain('26 hand-offs');
    const d2 = result.cards.find((c) => c.projects.some((p) => p.key === 'BWPRC') && c.projects.length === 3)!;
    expect(d2.flow.path).toEqual(['BWSAL', 'BWPRC', 'BWFIN']);
    expect(d2.flow.reworkTickets).toBe(9);
    const single = result.cards.find((c) => !c.crossFunctional)!;
    expect(single.flow).toMatchObject({ handoffs: 0, chains: 0, path: [], reworkTickets: 0 });
    for (const c of result.cards) expect(c.automationPotential).toBeGreaterThan(0);
  });
  it('shows effort only from logged time', () => {
    const c = result.cards[0];
    expect(c.effort?.ticketsWithEffort).toBe(c.volume.tickets);
  });
  it('carries human decisions over to the next run', () => {
    const prev = result.cards.map((c) => ({ ...c, human: { ...c.human, strategicFit: 4 } }));
    const again = mine('run-2', tickets, businessPack);
    const merged = carryOver(prev, again.cards);
    expect(merged.every((c) => c.human.strategicFit === 4)).toBe(true);
    expect(merged.map((c) => c.id).sort()).toEqual(prev.map((c) => c.id).sort());
  });
});

describe('score and helpers', () => {
  it('counts months inclusively', () => {
    expect(monthsSpanned('2026-06-03', '2026-11-28')).toBe(6);
    expect(monthsSpanned('2026-06-03', '2026-06-28')).toBe(1);
  });
  it('gives reach points only for crossing teams', () => {
    const base = { tickets: 20, share: 0.05, perMonth: 3, solutionFit: 0.9, solutionLabel: 'x', cohesion: 0.3 };
    expect(evidenceScore({ ...base, projects: 1, teams: 1 }).reach.points).toBe(0);
    expect(evidenceScore({ ...base, projects: 2, teams: 6 }).reach.points).toBe(18);
    expect(evidenceScore({ ...base, projects: 3, teams: 6 }).reach.points).toBe(25);
  });
  it('picks the widest matching level', () => {
    expect(levelFor(businessPack, 2, 1).id).toBe('org');
    expect(levelFor(businessPack, 1, 3, 'agent').id).toBe('team');
    expect(levelFor(businessPack, 1, 3, 'assistant').id).toBe('person');
    expect(levelFor(businessPack, 1, 9, 'assistant').id).toBe('org');
  });
});

describe('concentration rule (found in the real-data validation)', () => {
  const t = (key: string, summary: string) => ({
    key, projectKey: 'Z', projectName: 'Z', summary, text: summary, reported: '2026-06-01', requestingTeam: null,
    statusCategory: 'done', effortMinutes: null, linkedKeys: [], reopened: false, url: key,
  });
  it('does not build a card held together only by boilerplate spread over the whole queue', () => {
    const words = ['printer', 'password', 'laptop', 'mailbox', 'vpn', 'monitor', 'scanner', 'phone', 'badge', 'invoice'];
    // 60 topic tickets (6 per topic); half start with the same email boilerplate, some use the generic word "problem".
    const tickets = words.flatMap((w, i) =>
      Array.from({ length: 6 }, (_, j) => t(`Z-${i * 6 + j}`, `${j < 3 ? 'New support ticket received - ' : ''}${w} ${w} ${j < 2 ? 'problem ' : ''}fix needed`)),
    );
    // Plus 8 tickets that share only the boilerplate and a generic word that the topic tickets use too.
    const mixed = ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel'].map((w, i) => t(`M-${i}`, `New support ticket received - problem ${w}`));
    const r = mine('r', [...tickets, ...mixed], { ...businessPack, threshold: 0.15 });
    const mixedCard = (cards: typeof r.cards) => cards.some((c) => c.ticketKeys.filter((k) => k.startsWith('M-')).length >= 6);
    expect(mixedCard(r.cards)).toBe(false);
    // Without the rule the boilerplate group does become a card (the failure seen on real tickets).
    const before = mine('r', [...tickets, ...mixed], { ...businessPack, core: { ...businessPack.core, minConcentration: 0 } });
    expect(mixedCard(before.cards)).toBe(true);
  });
});
