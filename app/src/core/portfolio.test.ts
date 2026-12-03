import { describe, expect, it } from 'vitest';
import { decide, PortfolioRuleError, quadrant, renameCard, scoreCard, cardTitle } from './portfolio';
import { briefTitle, pilotBriefBody, portfolioPageBody } from './pages';
import { mine, toMinedTicket } from './mining';
import { asJiraIssues, MEMORY_STATUS_CATEGORIES } from './sampleData';
import { buildBrightwaterSet } from '../packs/sample/brightwater';
import { businessPack } from '../packs/business';

const fresh = () => mine('run-1', asJiraIssues(buildBrightwaterSet()).map((i) => toMinedTicket(i, 'https://ex.atlassian.net', MEMORY_STATUS_CATEGORIES)), businessPack).cards;
const AT = '2026-12-03T08:00:00.000Z';

describe('human layer', () => {
  it('validates scores 1–5 and records who scored', () => {
    const c = fresh()[0];
    const ev = scoreCard(c, { strategicFit: 4, risk: '2' }, 'acc-1', AT);
    expect(c.human.strategicFit).toBe(4);
    expect(c.human.risk).toBe(2);
    expect(ev).toMatchObject({ action: 'score', who: 'acc-1', cardId: c.id });
    expect(() => scoreCard(c, { risk: 7 }, 'acc-1', AT)).toThrow(PortfolioRuleError);
    expect(() => scoreCard(c, { strategicFit: 2.5 }, 'acc-1', AT)).toThrow(PortfolioRuleError);
  });
  it('refuses approval before a person scored the card', () => {
    const c = fresh()[0];
    expect(() => decide(c, 'approved', 'acc-1', AT)).toThrow(/Score strategic fit and risk/);
    scoreCard(c, { strategicFit: 5, risk: 1 }, 'acc-1', AT);
    const ev = decide(c, 'approved', 'acc-1', AT);
    expect(c.human).toMatchObject({ status: 'approved', decidedBy: 'acc-1', decidedAt: AT });
    expect(ev.ids).toEqual(c.ticketKeys);
    expect(() => scoreCard(c, { risk: 3 }, 'acc-1', AT)).toThrow(/back to Proposed/);
  });
  it('keeps an approved card with a brief from going back to proposed', () => {
    const c = fresh()[0];
    scoreCard(c, { strategicFit: 5, risk: 1 }, 'a', AT);
    decide(c, 'approved', 'a', AT);
    c.human.pilotBriefPageId = '123';
    expect(() => decide(c, 'proposed', 'a', AT)).toThrow();
    expect(() => decide(c, 'rejected', 'a', AT)).not.toThrow();
  });
  it('places cards on the matrix only when scored', () => {
    const c = fresh()[0];
    expect(quadrant(c)).toBe('unscored');
    scoreCard(c, { strategicFit: 5, risk: 1 }, 'a', AT);
    expect(quadrant(c)).toBe(c.evidence.score >= 70 ? 'quick-win' : 'strategic-bet');
    scoreCard(c, { strategicFit: 2, risk: 4 }, 'a', AT);
    expect(['nice-to-have', 'not-now']).toContain(quadrant(c));
  });
  it('lets a person rename a card', () => {
    const c = fresh()[0];
    renameCard(c, '  PO-less invoices ', 'a', AT);
    expect(cardTitle(c)).toBe('PO-less invoices');
    renameCard(c, '', 'a', AT);
    expect(cardTitle(c)).toContain(c.typicalRequest);
  });
});

describe('pages', () => {
  it('publishes approved cards in full with ticket links and no ground truth', () => {
    const cards = fresh();
    scoreCard(cards[0], { strategicFit: 5, risk: 2 }, 'a', AT);
    decide(cards[0], 'approved', 'a', AT);
    const body = portfolioPageBody(cards, { runId: 'run-1', minedAt: AT, ticketsRead: 302, projects: ['BWIT', 'BWHR'], publishedAt: AT });
    expect(body).toContain('Approved for pilot (1)');
    for (const e of cards[0].examples) expect(body).toContain(`href="${e.url}"`);
    expect(body).toContain('other card(s) are still being scored');
    expect(body).toContain('<th>Teams</th>');
    expect(body).not.toMatch(/P\d+-[a-z]/);
    expect(body).not.toMatch(/<script/i);
  });
  it('writes a pilot brief with baseline, evidence and draft agent instructions', () => {
    const c = fresh().find((x) => x.solution.id === 'agent')!;
    scoreCard(c, { strategicFit: 4, risk: 4 }, 'a', AT);
    const body = pilotBriefBody(c, { runId: 'run-1', createdAt: AT });
    expect(body).toContain('Baseline:');
    expect(body).toContain('Draft instructions for a Rovo agent');
    expect(body).toContain('keep a person approving every outcome');
    expect(briefTitle(c).startsWith('Pilot brief: ')).toBe(true);
  });
  it('shows the team path and rework of a three-team card in the summary and the pilot brief', () => {
    const cards = fresh();
    const d1 = cards.find((c) => c.projects.length === 3 && c.projects.some((p) => p.key === 'BWHR'))!;
    scoreCard(d1, { strategicFit: 5, risk: 3 }, 'a', AT);
    decide(d1, 'approved', 'a', AT);
    const body = portfolioPageBody(cards, { runId: 'r', minedAt: AT, ticketsRead: 381, projects: [], publishedAt: AT });
    expect(body).toContain('Sales Operations → Finance → People (HR)');
    expect(body).toContain('16 of 39 tickets (41 %) were reopened');
    expect(body).toContain('13 cases handed between teams (26 linked hand-offs)');
    const brief = pilotBriefBody(d1, { runId: 'r', createdAt: AT });
    expect(brief).toContain('41 % of tickets reopened');
    expect(brief).toContain('share reopened');
  });
  it('escapes ticket text', () => {
    const c = fresh()[0];
    c.examples[0] = { ...c.examples[0], summary: '<b>x</b> & "y"' };
    scoreCard(c, { strategicFit: 3, risk: 3 }, 'a', AT);
    decide(c, 'approved', 'a', AT);
    const body = portfolioPageBody([c], { runId: 'r', minedAt: AT, ticketsRead: 1, projects: [], publishedAt: AT });
    expect(body).toContain('&lt;b&gt;x&lt;/b&gt; &amp; &quot;y&quot;');
  });
});
