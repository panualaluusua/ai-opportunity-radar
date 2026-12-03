import { describe, expect, it } from 'vitest';
import { buildBrightwaterSet, PLANTED_PATTERNS } from '../packs/sample/brightwater';
import { planSampleSteps, STEP_SIZE, stepTickets, SYNTHETIC_TICKET_NOTE, ticketDescription, ticketIssueFields, ticketWorklog } from './sampleData';

const set = buildBrightwaterSet();

describe('Brightwater sample set', () => {
  it('is deterministic', () => {
    expect(buildBrightwaterSet()).toEqual(set);
  });
  it('has ~380 tickets in five project roles with 12 planted patterns', () => {
    expect(set.tickets.length).toBe(381);
    expect(new Set(set.tickets.map((t) => t.role))).toEqual(new Set(['it', 'hr', 'finance', 'procurement', 'sales']));
    expect(PLANTED_PATTERNS).toHaveLength(12);
    const p1 = set.tickets.filter((t) => t.pattern === 'P1-password-reset');
    expect(p1).toHaveLength(38);
  });
  it('plants two cross-functional patterns', () => {
    const roles = (id: string) => new Set(set.tickets.filter((t) => t.pattern === id).map((t) => t.role));
    expect(roles('P2-new-starter')).toEqual(new Set(['hr', 'it']));
    expect(roles('P5-invoice-no-po')).toEqual(new Set(['finance', 'procurement']));
  });
  it('has unique summaries per project and dates in the window', () => {
    for (const role of ['it', 'hr', 'finance', 'procurement', 'sales']) {
      const s = set.tickets.filter((t) => t.role === role).map((t) => t.summary);
      expect(new Set(s).size).toBe(s.length);
    }
    for (const t of set.tickets) {
      expect(t.reported >= '2026-06-01' && t.reported <= '2026-11-30').toBe(true);
    }
  });
  it('writes date, team and synthetic marker into the description, never the ground truth', () => {
    const t = set.tickets[0];
    const d = ticketDescription(t);
    expect(d).toMatch(/^Reported on: \d{4}-\d{2}-\d{2}\nRequesting team: /);
    expect(d.endsWith(SYNTHETIC_TICKET_NOTE)).toBe(true);
    const f = JSON.stringify(ticketIssueFields(t, 'BWIT', '10001'));
    expect(f).not.toMatch(/P\d+-/);
    expect(ticketWorklog(t)?.started.startsWith(t.reported)).toBe(true);
  });
});

it('plants two three-team chains with linked hand-offs and counted rework', async () => {
  const { chainLinks } = await import('./sampleData');
  const d1 = set.tickets.filter((t) => t.pattern === 'D1-commission');
  expect(d1).toHaveLength(39);
  expect(new Set(d1.map((t) => t.role))).toEqual(new Set(['sales', 'finance', 'hr']));
  expect(new Set(d1.map((t) => t.chain)).size).toBe(13);
  expect(d1.filter((t) => t.reopened)).toHaveLength(16); // 40 %
  const d2 = set.tickets.filter((t) => t.pattern === 'D2-customer-return');
  expect(new Set(d2.map((t) => t.role))).toEqual(new Set(['sales', 'procurement', 'finance']));
  expect(d2.filter((t) => t.reopened)).toHaveLength(9); // 30 %
  expect(chainLinks(set)).toHaveLength(13 * 2 + 10 * 2);
  for (const [a, b] of chainLinks(set)) expect(set.tickets[a].chain).toBe(set.tickets[b].chain);
});

describe('step plan', () => {
  it('splits per role into steps of at most STEP_SIZE and counts existing summaries', () => {
    const it0 = set.tickets.filter((t) => t.role === 'it');
    const steps = planSampleSteps(set, { it: [it0[0].summary, it0[1].summary] });
    expect(steps.every((s) => s.tickets.length <= STEP_SIZE)).toBe(true);
    expect(steps.reduce((n, s) => n + s.tickets.length, 0)).toBe(set.tickets.length);
    expect(steps[0].id).toBe('it:0');
    expect(steps[0].existing).toBe(2);
    expect(stepTickets(set, 'it:0')?.tickets[0].summary).toBe(it0[0].summary);
    expect(stepTickets(set, 'nope:0')).toBeUndefined();
    expect(stepTickets(set, 'it:99')).toBeUndefined();
  });
});
