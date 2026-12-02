// Mining runs (slice 2). The UI or the Rovo agent starts a run; the work happens in the async events consumer
// (up to 900 s), never in a 25 s resolver or a 55 s Rovo action. Progress and results live in Forge Storage.
// Rule 2: the consumer reads Jira as the user who started the run (asUser in the Forge layer).
// Rule 5: the run record keeps who, when, which projects and which ticket keys were read.
import { carryOver, mine, MINING_EXPAND, MINING_FIELDS, toMinedTicket } from '../core/mining';
import type { IdeaCard, MinedTicket } from '../core/card';
import { guarded, must, ServiceError, type Env, type Outcome } from './ports';

export const MAX_TICKETS = 3000;
const PAGE = 100;
const STALE_MS = 20 * 60 * 1000;

export interface MiningRun {
  id: string;
  status: 'queued' | 'fetching' | 'grouping' | 'done' | 'failed';
  projects: string[];
  startedBy: string | null;
  startedAt: string;
  updatedAt: string;
  fetched: number;
  /** True when the run stopped at MAX_TICKETS or the time budget; cards cover the tickets read. */
  partial: boolean;
  cardCount: number;
  ungrouped: number;
  error: string | null;
  ticketKeys: string[];
}

export interface CardIndex {
  runId: string;
  minedAt: string;
  ticketsRead: number;
  ungrouped: number;
  projects: string[];
  ids: string[];
}

export const K = {
  run: (id: string) => `run:${id}`,
  latestRun: 'run:latest',
  card: (id: string) => `card:${id}`,
  index: 'cards:index',
};

const PROJECT_KEY = /^[A-Z][A-Z0-9_]{1,9}$/;

export function checkProjects(raw: unknown): string[] {
  const list = (Array.isArray(raw) ? raw : String(raw ?? '').split(','))
    .map((x) => String(x).trim().toUpperCase())
    .filter(Boolean);
  const keys = [...new Set(list)];
  if (!keys.length) throw new ServiceError('Pick at least one Jira project to mine.');
  if (keys.length > 10) throw new ServiceError('Mine at most 10 projects at a time.');
  const bad = keys.find((k) => !PROJECT_KEY.test(k));
  if (bad) throw new ServiceError(`"${bad}" is not a Jira project key.`);
  return keys;
}

export async function latestRun(env: Env): Promise<MiningRun | null> {
  const id = await env.store.get<string>(K.latestRun);
  return id ? ((await env.store.get<MiningRun>(K.run(id))) ?? null) : null;
}

/** Queues a run. Refuses while another run is still active (unless it looks stuck). */
export async function startMining(env: Env, who: string | null, projects: unknown): Promise<Outcome<MiningRun>> {
  return guarded(async () => {
    const keys = checkProjects(projects);
    const prev = await latestRun(env);
    const now = env.now();
    if (prev && ['queued', 'fetching', 'grouping'].includes(prev.status) && now.getTime() - Date.parse(prev.updatedAt) < STALE_MS)
      throw new ServiceError('A mining run is already in progress. Wait for it to finish.');
    const run: MiningRun = {
      id: `run-${now.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}-${Math.random().toString(36).slice(2, 6)}`,
      status: 'queued', projects: keys, startedBy: who, startedAt: now.toISOString(), updatedAt: now.toISOString(),
      fetched: 0, partial: false, cardCount: 0, ungrouped: 0, error: null, ticketKeys: [],
    };
    await env.store.set(K.run(run.id), run);
    await env.store.set(K.latestRun, run.id);
    await env.queue.push({ runId: run.id });
    return run;
  });
}

export async function loadCards(env: Env): Promise<{ index: CardIndex | null; cards: IdeaCard[] }> {
  const index = (await env.store.get<CardIndex>(K.index)) ?? null;
  if (!index) return { index: null, cards: [] };
  const cards = (await Promise.all(index.ids.map((id) => env.store.get<IdeaCard>(K.card(id))))).filter((c): c is IdeaCard => !!c);
  return { index, cards };
}

/** Background part, called by the async events consumer. Never throws: failures end in status 'failed'. */
export async function processMining(env: Env, runId: string): Promise<MiningRun | null> {
  const run = await env.store.get<MiningRun>(K.run(String(runId)));
  if (!run || run.status === 'done' || run.status === 'failed') return run ?? null;
  const started = env.now().getTime();
  const save = async (patch: Partial<MiningRun>) => {
    Object.assign(run, patch, { updatedAt: env.now().toISOString() });
    await env.store.set(K.run(run.id), run);
  };
  try {
    await save({ status: 'fetching', fetched: 0 });
    const site = await env.siteUrl();
    // Status categories let the miner spot reopened tickets (rework) without matching localised status names.
    const cats = (await env.jira.statusCategories()).body ?? {};
    const jql = `project in (${run.projects.map((k) => `"${k}"`).join(', ')}) ORDER BY created DESC`;
    const tickets: MinedTicket[] = [];
    let token: string | undefined;
    let partial = false;
    for (;;) {
      const page = must(await env.jira.search(jql, MINING_FIELDS, PAGE, token, MINING_EXPAND), 'Reading Jira tickets');
      tickets.push(...page.issues.map((i) => toMinedTicket(i, site, cats)));
      await save({ fetched: tickets.length });
      token = page.nextPageToken;
      if (page.isLast || !token || !page.issues.length) break;
      if (tickets.length >= MAX_TICKETS || env.now().getTime() - started > env.budgetMs) {
        partial = true;
        break;
      }
    }
    await save({ status: 'grouping', partial });
    const result = mine(run.id, tickets.slice(0, MAX_TICKETS), env.pack);
    const previous = await loadCards(env);
    const cards = carryOver(previous.cards, result.cards);
    for (const c of cards) await env.store.set(K.card(c.id), c);
    const keep = new Set(cards.map((c) => c.id));
    for (const old of previous.index?.ids ?? []) if (!keep.has(old)) await env.store.delete(K.card(old));
    const index: CardIndex = {
      runId: run.id, minedAt: env.now().toISOString(), ticketsRead: result.ticketsRead, ungrouped: result.ungrouped, projects: run.projects,
      ids: cards.map((c) => c.id),
    };
    await env.store.set(K.index, index);
    await save({ status: 'done', cardCount: cards.length, ungrouped: result.ungrouped, ticketKeys: tickets.map((t) => t.key) });
    await env.audit({
      action: 'mine', at: env.now().toISOString(), who: run.startedBy, runId: run.id, ids: cards.map((c) => c.id),
      detail: { projects: run.projects.join(','), ticketsRead: result.ticketsRead, cards: cards.length, partial },
    });
  } catch (e) {
    await save({ status: 'failed', error: e instanceof ServiceError ? e.message : 'Mining failed unexpectedly. Try again.' });
    if (!(e instanceof ServiceError)) console.error(JSON.stringify({ action: 'mine', runId: run.id, error: String(e).slice(0, 300) }));
  }
  return run;
}
