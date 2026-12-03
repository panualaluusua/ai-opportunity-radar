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
  /** Pages of tickets staged so far, and the Jira paging token for the next page. */
  pages: number;
  cursor: string | null;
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
  page: (id: string, n: number) => `run:${id}:p${n}`,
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

/**
 * Starts a run. Tickets are then read as the user in short steps (`fetchMining`, driven by the UI or the Rovo action),
 * because async-event consumers have no user context (`asUser` fails there with AUTH_TYPE_UNAVAILABLE, seen live
 * 3 Dec 2026). Only the grouping, which needs no product calls, runs in the background consumer.
 */
export async function startMining(env: Env, who: string | null, projects: unknown): Promise<Outcome<MiningRun>> {
  return guarded(async () => {
    const keys = checkProjects(projects);
    const prev = await latestRun(env);
    const now = env.now();
    if (prev && ['queued', 'fetching', 'grouping'].includes(prev.status) && now.getTime() - Date.parse(prev.updatedAt) < STALE_MS)
      throw new ServiceError('A mining run is already in progress. Wait for it to finish.');
    const run: MiningRun = {
      id: `run-${now.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}-${Math.random().toString(36).slice(2, 6)}`,
      status: 'fetching', projects: keys, startedBy: who, startedAt: now.toISOString(), updatedAt: now.toISOString(),
      fetched: 0, partial: false, cardCount: 0, ungrouped: 0, error: null, ticketKeys: [], pages: 0, cursor: null,
    };
    await env.store.set(K.run(run.id), run);
    await env.store.set(K.latestRun, run.id);
    return run;
  });
}

/**
 * Reads the next pages of tickets as the user until `budgetMs` is used, staging them in Storage (one key per page,
 * deleted after grouping). When the last page is read, queues the grouping. Safe to call again after a failure.
 */
export async function fetchMining(env: Env, runId: unknown, budgetMs = 15_000): Promise<Outcome<MiningRun>> {
  return guarded(async () => {
    const run = await env.store.get<MiningRun>(K.run(String(runId ?? '')));
    if (!run) throw new ServiceError('No such mining run.');
    if (run.status !== 'fetching') return run;
    const started = env.now().getTime();
    const save = async (patch: Partial<MiningRun>) => {
      Object.assign(run, patch, { updatedAt: env.now().toISOString() });
      await env.store.set(K.run(run.id), run);
    };
    try {
      const site = await env.siteUrl();
      // Status categories let the miner spot reopened tickets (rework) without matching localised status names.
      const cats = (await env.jira.statusCategories()).body ?? {};
      const jql = `project in (${run.projects.map((k) => `"${k}"`).join(', ')}) ORDER BY created DESC`;
      for (;;) {
        const page = must(await env.jira.search(jql, MINING_FIELDS, PAGE, run.cursor ?? undefined, MINING_EXPAND), 'Reading Jira tickets');
        const tickets = page.issues.map((i) => toMinedTicket(i, site, cats));
        await env.store.set(K.page(run.id, run.pages), tickets);
        const done = page.isLast || !page.nextPageToken || !page.issues.length;
        const full = run.fetched + tickets.length >= MAX_TICKETS;
        await save({ fetched: run.fetched + tickets.length, pages: run.pages + 1, cursor: page.nextPageToken ?? null, partial: !done && full });
        if (done || full) {
          await save({ status: 'queued' });
          await env.queue.push({ runId: run.id });
          return run;
        }
        if (env.now().getTime() - started > budgetMs) return run;
      }
    } catch (e) {
      await save({ status: 'failed', error: e instanceof ServiceError ? e.message : 'Reading tickets failed. Try again.' });
      if (!(e instanceof ServiceError)) console.error(JSON.stringify({ action: 'mine-fetch', runId: run.id, error: String(e).slice(0, 300) }));
      return run;
    }
  });
}

/**
 * Start over: removes the cards, their people's decisions and the run status from app storage, so the next mining run
 * starts fresh. Writes nothing to Jira or Confluence (pages already published stay). The audit trail keeps everything.
 */
export async function startOver(env: Env, who: string | null): Promise<Outcome<{ removed: number }>> {
  return guarded(async () => {
    const prev = await latestRun(env);
    if (prev && ['fetching', 'queued', 'grouping'].includes(prev.status) && env.now().getTime() - Date.parse(prev.updatedAt) < STALE_MS)
      throw new ServiceError('A mining run is in progress. Wait for it to finish.');
    const index = await env.store.get<CardIndex>(K.index);
    for (const id of index?.ids ?? []) await env.store.delete(K.card(id));
    await env.store.delete(K.index);
    await env.store.delete(K.latestRun);
    await env.audit({ action: 'start-over', at: env.now().toISOString(), who, ids: index?.ids ?? [], detail: { removed: index?.ids.length ?? 0 } });
    return { removed: index?.ids.length ?? 0 };
  });
}

export async function loadCards(env: Env): Promise<{ index: CardIndex | null; cards: IdeaCard[] }> {
  const index = (await env.store.get<CardIndex>(K.index)) ?? null;
  if (!index) return { index: null, cards: [] };
  const cards = (await Promise.all(index.ids.map((id) => env.store.get<IdeaCard>(K.card(id))))).filter((c): c is IdeaCard => !!c);
  return { index, cards };
}

/** Background part, called by the async events consumer: groups the staged tickets. Never throws. */
export async function processMining(env: Env, runId: string): Promise<MiningRun | null> {
  const run = await env.store.get<MiningRun>(K.run(String(runId)));
  if (!run || run.status !== 'queued') return run ?? null;
  const save = async (patch: Partial<MiningRun>) => {
    Object.assign(run, patch, { updatedAt: env.now().toISOString() });
    await env.store.set(K.run(run.id), run);
  };
  try {
    const partial = run.partial;
    const tickets: MinedTicket[] = [];
    for (let i = 0; i < run.pages; i++) tickets.push(...((await env.store.get<MinedTicket[]>(K.page(run.id, i))) ?? []));
    await save({ status: 'grouping' });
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
    // Staged ticket texts are only needed for grouping (rule 4: keep no ticket bodies).
    for (let i = 0; i < run.pages; i++) await env.store.delete(K.page(run.id, i));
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
