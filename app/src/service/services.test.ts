import { describe, expect, it } from 'vitest';
import { memoryEnv, memoryWorld } from './memoryEnv';
import { runSampleStep, samplePlan, sampleTargets } from './sampleService';
import { fetchMining, latestRun, processMining, startMining, startOver, type MiningRun } from './miningService';
import type { Env } from './ports';

/** Drives a run like the UI does: fetch steps as the user, then the background grouping. */
async function runAll(env: Env, id: string): Promise<MiningRun | null> {
  for (let i = 0; i < 50; i++) {
    const r = await fetchMining(env, id, 0);
    if (!r.ok || r.value.status !== 'fetching') break;
  }
  return processMining(env, id);
}
import { createPilotBrief, decideSvc, findCard, portfolio, publishPortfolio, scoreCardSvc } from './portfolioService';
import { buildBrightwaterSet } from '../packs/sample/brightwater';
import { businessPack } from '../packs/business';
import { PORTFOLIO_TITLE } from '../core/pages';

const set = buildBrightwaterSet();
const targets = set.roles.map((r) => ({ role: r.role, key: r.defaultKey, name: r.name }));

const sampleProjects = () => set.roles.map((r, i) => ({ id: String(10000 + i), key: r.defaultKey, name: r.name }));

async function loaded() {
  const w = memoryWorld({ projects: sampleProjects() });
  const env = memoryEnv(w, businessPack);
  const plan = await samplePlan(env, set, targets);
  if (!plan.ok) throw new Error(plan.error);
  for (const s of plan.value.steps) {
    const r = await runSampleStep(env, set, targets, s.id, 'acc-1');
    if (!r.ok) throw new Error(r.error);
  }
  return { w, env };
}

describe('sample data service', () => {
  it('plans ticket and link steps into existing projects, then loads everything once', async () => {
    const w = memoryWorld({ projects: sampleProjects() });
    const env = memoryEnv(w, businessPack);
    const t = await sampleTargets(env, set);
    expect(t.ok && t.value.roles.map((r) => r.defaultKey)).toEqual(['BWIT', 'BWHR', 'BWFIN', 'BWPRC', 'BWSAL']);
    const plan = await samplePlan(env, set, targets);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.value.steps.filter((s) => s.id.startsWith('links:')).map((s) => s.id)).toEqual(['links:0', 'links:1', 'links:2', 'links:3']);
    expect(plan.value.ticketsToCreate).toBe(set.tickets.length);
    expect(w.issues).toHaveLength(0); // planning writes nothing
    for (const s of plan.value.steps) expect((await runSampleStep(env, set, targets, s.id, 'acc-1')).ok).toBe(true);
    expect(w.issues).toHaveLength(set.tickets.length);
    expect(w.worklogs.length).toBe(set.tickets.length);
    expect(w.calls.filter((c) => c.startsWith('link ')).length).toBe(46);
    const reopened = w.issues.filter((i) => (i.changelog?.histories ?? []).some((h) => h.items?.some((x) => x.from === '5' && x.to === '3')));
    expect(reopened).toHaveLength(set.tickets.filter((x) => x.reopened).length);
    expect(w.audit.every((a) => a.action === 'sample-data' && !JSON.stringify(a).includes('Reported on'))).toBe(true);
    // Re-running the whole plan creates nothing new.
    const again = await samplePlan(env, set, targets);
    expect(again.ok && again.value.ticketsToCreate).toBe(0);
    for (const s of again.ok ? again.value.steps : []) await runSampleStep(env, set, targets, s.id, 'acc-1');
    expect(w.issues).toHaveLength(set.tickets.length);
    expect(w.calls.filter((c) => c.startsWith('link ')).length).toBe(46); // no duplicate links
  });
  it('makes rework history in a To Do → Done → Reopen workflow and repairs it on a re-run', async () => {
    const w = memoryWorld({ projects: sampleProjects() });
    const env = memoryEnv(w, businessPack);
    // Like the live business template: no in-progress status.
    const doneOrNew = async () => ({ status: 200, body: { transitions: [{ id: '11', to: { statusCategory: { key: 'new' } } }, { id: '31', to: { statusCategory: { key: 'done' } } }] } });
    const plan = await samplePlan(env, set, targets);
    if (!plan.ok) throw new Error(plan.error);
    // First run with a workflow that cannot reopen at all (as before the fix): no rework history.
    env.jira.transitions = async () => ({ status: 200, body: { transitions: [{ id: '31', to: { statusCategory: { key: 'done' } } }] } });
    for (const st of plan.value.steps) await runSampleStep(env, set, targets, st.id, 'a');
    const reopenedNow = () => w.issues.filter((i) => (i.changelog?.histories ?? []).some((h) => h.items?.some((x) => x.from === '5' && x.to !== '5'))).length;
    expect(reopenedNow()).toBe(0);
    env.jira.transitions = doneOrNew;
    for (const st of plan.value.steps) await runSampleStep(env, set, targets, st.id, 'a');
    expect(reopenedNow()).toBe(set.tickets.filter((x) => x.reopened).length);
    for (const st of plan.value.steps) await runSampleStep(env, set, targets, st.id, 'a');
    expect(reopenedNow()).toBe(set.tickets.filter((x) => x.reopened).length); // not repeated
  });
  it('stops a step at its time budget and finishes it on the next call', async () => {
    const w = memoryWorld({ projects: sampleProjects() });
    let t = 0;
    const env = memoryEnv(w, businessPack, { now: () => new Date(Date.UTC(2026, 11, 3) + t) });
    const create = env.jira.createIssue;
    env.jira.createIssue = async (f) => ((t += 4000), create(f)); // a slow site: 4 s per ticket
    const first = await runSampleStep(env, set, targets, 'it:0', 'a', 14_000);
    expect(first.ok && first.value.partial).toBe(true);
    const n = w.issues.length;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(10);
    let r = first;
    for (let i = 0; i < 20 && r.ok && r.value.partial; i++) r = await runSampleStep(env, set, targets, 'it:0', 'a', 14_000);
    expect(r.ok && r.value.partial).toBeFalsy();
    expect(w.issues).toHaveLength(10); // nothing duplicated across calls
  });
  it('never creates a ticket twice when Jira search has not indexed it yet', async () => {
    const w = memoryWorld({ projects: sampleProjects() });
    const env = memoryEnv(w, businessPack);
    const search = env.jira.search;
    let hide = true;
    // Search sees nothing created in the last call (index lag).
    env.jira.search = async (...args) => {
      const r = await search(...args);
      return hide && r.body ? { ...r, body: { ...r.body, issues: [] } } : r;
    };
    await runSampleStep(env, set, targets, 'it:0', 'a');
    await runSampleStep(env, set, targets, 'it:0', 'a');
    expect(w.issues).toHaveLength(10);
    hide = false;
    await runSampleStep(env, set, targets, 'it:0', 'a');
    expect(w.issues).toHaveLength(10);
  });
  it('asks the person to create missing projects first and writes nothing', async () => {
    const w = memoryWorld({ projects: sampleProjects().slice(0, 3) });
    const env = memoryEnv(w, businessPack);
    const r = await samplePlan(env, set, targets);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toMatch(/Create these 2 Jira projects first.*BWPRC.*BWSAL/);
    expect(w.issues).toHaveLength(0);
  });
  it('rejects bad keys and duplicate projects', async () => {
    const env = memoryEnv(memoryWorld(), businessPack);
    expect((await samplePlan(env, set, [{ role: 'it', key: 'it-1' }])).ok).toBe(false);
    expect((await samplePlan(env, set, set.roles.map((r) => ({ role: r.role, key: 'SAME' })))).ok).toBe(false);
  });
});

describe('mining → portfolio → pilot brief', () => {
  it('runs in the background and stores cards with the run record', async () => {
    const { w, env } = await loaded();
    const started = await startMining(env, 'acc-1', 'BWIT, BWHR,BWFIN,BWPRC,BWSAL');
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(w.queued).toEqual([]); // reading tickets happens as the user, in steps
    expect((await startMining(env, 'acc-1', ['BWIT'])).ok).toBe(false); // one run at a time
    const run = await runAll(env, started.value.id);
    expect(w.queued).toEqual([{ runId: started.value.id }]); // grouping is queued after the last page
    expect([...w.kv.keys()].some((k) => /:p\d+$/.test(k))).toBe(false); // staged tickets are deleted
    expect(run?.status).toBe('done');
    expect(run?.fetched).toBe(set.tickets.length);
    expect(run?.ticketKeys).toHaveLength(set.tickets.length);
    expect(w.calls.filter((c) => c.startsWith('search project in')).length).toBe(Math.ceil(set.tickets.length / 100));
    const { index, cards } = await portfolio(env);
    expect(cards).toHaveLength(12);
    expect(index?.ticketsRead).toBe(set.tickets.length);
    expect(cards[0].examples[0].url).toMatch(/^https:\/\/brightwater-demo\.atlassian\.net\/browse\//);
    expect(w.audit.at(-1)).toMatchObject({ action: 'mine', who: 'acc-1' });
    expect((await latestRun(env))?.cardCount).toBe(12);
    // Live path (loader → Jira links + status history → miner) gives the same flow as the pure set.
    const d1 = cards.find((c) => c.projects.length === 3 && c.projects.some((p) => p.key === 'BWHR'))!;
    expect(d1.flow).toMatchObject({ handoffs: 26, chains: 13, reworkTickets: 16 });
  });

  it('keeps people’s scores across a second run', async () => {
    const { env } = await loaded();
    const a = await startMining(env, 'acc-1', ['BWIT', 'BWHR', 'BWFIN', 'BWPRC', 'BWSAL']);
    await runAll(env, a.ok ? a.value.id : '');
    const first = (await portfolio(env)).cards[0];
    await scoreCardSvc(env, first.id, { strategicFit: 5, risk: 2 }, 'acc-1');
    const b = await startMining(env, 'acc-1', ['BWIT', 'BWHR', 'BWFIN', 'BWPRC', 'BWSAL']);
    await runAll(env, b.ok ? b.value.id : '');
    const again = (await portfolio(env)).cards.find((c) => c.id === first.id);
    expect(again?.human.strategicFit).toBe(5);
    expect(again?.runId).toBe(b.ok ? b.value.id : '');
  });

  it('fails a run cleanly when Jira refuses', async () => {
    const w = memoryWorld();
    const env = memoryEnv(w, businessPack);
    env.jira.search = async () => ({ status: 403, body: null });
    const s = await startMining(env, 'acc-1', ['BWIT']);
    const run = await runAll(env, s.ok ? s.value.id : '');
    expect(run?.status).toBe('failed');
    expect(run?.error).toMatch(/Reading Jira tickets failed \(status 403\)/);
  });

  it('publishes only approved cards and creates a pilot brief under the portfolio page', async () => {
    const { w, env } = await loaded();
    const s = await startMining(env, 'acc-1', ['BWIT', 'BWHR', 'BWFIN', 'BWPRC', 'BWSAL']);
    await runAll(env, s.ok ? s.value.id : '');
    const { cards } = await portfolio(env);
    expect((await publishPortfolio(env, '1001', 'acc-1')).ok).toBe(false); // nothing approved yet
    const card = cards.find((c) => c.crossFunctional)!;
    expect((await createPilotBrief(env, card.id, '1001', 'acc-1')).ok).toBe(false); // not approved
    expect((await decideSvc(env, card.id, 'approved', 'acc-1')).ok).toBe(false); // not scored
    await scoreCardSvc(env, card.id, { strategicFit: 5, risk: 2 }, 'acc-1');
    const d = await decideSvc(env, card.id, 'approved', 'acc-2');
    expect(d.ok && d.value.human.decidedBy).toBe('acc-2');
    const pub = await publishPortfolio(env, '1001', 'acc-2');
    expect(pub.ok && pub.value).toMatchObject({ created: true, approved: 1 });
    const pub2 = await publishPortfolio(env, '1001', 'acc-2');
    expect(pub2.ok && pub2.value.created).toBe(false);
    expect(w.pages.find((p) => p.title === PORTFOLIO_TITLE)?.version).toBe(2);
    const brief = await createPilotBrief(env, card.id, undefined, 'acc-2');
    expect(brief.ok).toBe(true);
    const page = w.pages.find((p) => p.id === (brief.ok ? brief.value.pageId : ''));
    expect(page?.parentId).toBe(pub.ok ? pub.value.pageId : '');
    const again = await createPilotBrief(env, card.id, '1001', 'acc-2');
    expect(again.ok && again.value.created).toBe(false);
    // Deleted by someone: created again.
    w.pages = w.pages.filter((p) => p.id !== (brief.ok ? brief.value.pageId : ''));
    const third = await createPilotBrief(env, card.id, '1001', 'acc-2');
    expect(third.ok && third.value.created).toBe(true);
    expect(w.audit.map((a) => a.action)).toEqual(expect.arrayContaining(['score', 'decide', 'publish', 'pilot-brief']));
  });

  it('finds a card by a few words for the agent', async () => {
    const { env } = await loaded();
    const s = await startMining(env, 'acc-1', ['BWIT', 'BWHR', 'BWFIN', 'BWPRC', 'BWSAL']);
    await runAll(env, s.ok ? s.value.id : '');
    const f = await findCard(env, 'invoices without purchase order');
    expect(f.ok && f.value.projects.map((p) => p.key).sort()).toEqual(['BWFIN', 'BWPRC']);
    expect((await findCard(env, 'zebra')).ok).toBe(false);
  });

  it('starts over: removes cards and decisions, keeps the audit trail, then mines fresh', async () => {
    const { w, env } = await loaded();
    const s = await startMining(env, 'acc-1', ['BWIT', 'BWHR', 'BWFIN', 'BWPRC', 'BWSAL']);
    await runAll(env, s.ok ? s.value.id : '');
    const first = (await portfolio(env)).cards[0];
    await scoreCardSvc(env, first.id, { strategicFit: 5, risk: 2 }, 'acc-1');
    const r = await startOver(env, 'acc-1');
    expect(r.ok && r.value.removed).toBe(12);
    expect((await portfolio(env)).index).toBeNull();
    expect(w.audit.some((a) => a.action === 'start-over')).toBe(true);
    const s2 = await startMining(env, 'acc-1', ['BWIT', 'BWHR', 'BWFIN', 'BWPRC', 'BWSAL']);
    await runAll(env, s2.ok ? s2.value.id : '');
    expect((await portfolio(env)).cards.every((c) => c.human.strategicFit === null)).toBe(true);
  });
  it('says so when Confluence is not installed', async () => {
    const env = memoryEnv(memoryWorld(), businessPack, { confluence: false });
    const r = await publishPortfolio(env, '1001', 'a');
    expect(!r.ok && r.error).toMatch(/Confluence is not available/);
  });
});
