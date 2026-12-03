// Forge function handlers: portfolio UI resolver, mining consumer (async events) and Rovo actions.
import Resolver from '@forge/resolver';
import { buildBrightwaterSet } from './packs/sample/brightwater';
import { forgeEnv, ticketTexts } from './platform/forge';
import { fetchMining, latestRun, processMining, startMining, startOver } from './service/miningService';
import { createPilotBrief, decideSvc, findCard, portfolio, publishPortfolio, renameSvc, scoreCardSvc, spaces } from './service/portfolioService';
import { runSampleStep, samplePlan, sampleTargets } from './service/sampleService';
import { cardDetail, cardSummary, ticketView } from './service/views';

const sampleSet = buildBrightwaterSet();
const log = (action: string, detail: Record<string, unknown>) => console.log(JSON.stringify({ action, ...detail }));

// ---- Portfolio UI resolver ---------------------------------------------------------------------------------------

type Req = { payload: Record<string, any>; context: { accountId?: string } };
const actor = (req: Req) => req.context?.accountId ?? null;
const resolver = new Resolver();
// Log which resolver failed (name and error type only, never payloads – rule 4), then rethrow so Forge can react
// (for example by asking the person for consent).
const define = (name: string, fn: (req: Req) => Promise<unknown>) =>
  resolver.define(name, async (req) => {
    try {
      return await fn(req as unknown as Req);
    } catch (e) {
      console.error(JSON.stringify({ resolver: name, error: String((e as Error)?.name ?? ''), message: String((e as Error)?.message ?? e).slice(0, 200) }));
      throw e;
    }
  });

define('portfolio', async () => {
  const env = await forgeEnv();
  const [p, run] = await Promise.all([portfolio(env), latestRun(env)]);
  return { ...p, run: run && { ...run, ticketKeys: undefined } };
});
define('runStatus', async () => {
  const run = await latestRun(await forgeEnv());
  return run && { ...run, ticketKeys: undefined };
});
define('projects', async () => {
  const r = await (await forgeEnv()).jira.listProjects();
  return r.body ?? [];
});
define('startMining', async (req: Req) => {
  const r = await startMining(await forgeEnv(), actor(req), req.payload.projects);
  log('start-mining', { ok: r.ok, runId: r.ok ? r.value.id : undefined });
  return r.ok ? { ok: true, run: { ...r.value, ticketKeys: undefined } } : r;
});
// Reads the next pages of the run's tickets as the user (well under the 25 s resolver limit); the UI calls it until
// the run leaves 'fetching', then grouping runs in the background consumer.
define('mineStep', async (req: Req) => {
  const r = await fetchMining(await forgeEnv(), req.payload.runId, 15_000);
  return r.ok ? { ok: true, run: { ...r.value, ticketKeys: undefined } } : r;
});
define('startOver', async (req: Req) => startOver(await forgeEnv(), actor(req)));
define('score', async (req: Req) => scoreCardSvc(await forgeEnv(), req.payload.cardId, req.payload, actor(req)));
define('rename', async (req: Req) => renameSvc(await forgeEnv(), req.payload.cardId, req.payload.title, actor(req)));
define('decide', async (req: Req) => decideSvc(await forgeEnv(), req.payload.cardId, req.payload.status, actor(req)));
define('spaces', async () => spaces(await forgeEnv({ checkConfluence: true })));
define('publish', async (req: Req) => publishPortfolio(await forgeEnv({ checkConfluence: true }), req.payload.spaceId, actor(req)));
define('pilotBrief', async (req: Req) =>
  createPilotBrief(await forgeEnv({ checkConfluence: true }), req.payload.cardId, req.payload.spaceId, actor(req)),
);
define('siteUrl', async () => (await forgeEnv()).siteUrl());

// Slice 1: sample data. The UI shows the plan and asks the person to confirm before the first sampleStep call.
define('sampleTargets', async () => sampleTargets(await forgeEnv(), sampleSet));
define('samplePlan', async (req: Req) => samplePlan(await forgeEnv(), sampleSet, req.payload.targets));
define('sampleStep', async (req: Req) => {
  const r = await runSampleStep(await forgeEnv(), sampleSet, req.payload.targets, req.payload.stepId, actor(req));
  log('sample-step', { step: req.payload.stepId, ok: r.ok, created: r.ok ? r.value.created.length : 0 });
  return r;
});

export const portfolioResolver = resolver.getDefinitions();

// ---- Mining consumer (async events, timeoutSeconds 900) ------------------------------------------------------------

export async function miningConsumer(event: { body?: { runId?: string } }) {
  const runId = String(event?.body?.runId ?? '');
  const run = await processMining(await forgeEnv(), runId);
  log('mining-run', { runId, status: run?.status, fetched: run?.fetched, cards: run?.cardCount });
}

// ---- Rovo actions --------------------------------------------------------------------------------------------------

interface ActionContext {
  principal?: { accountId: string };
}
const who = (ctx: ActionContext) => ctx?.principal?.accountId ?? null;

const noCards = {
  status: 'no-cards',
  detail: 'No idea cards yet. Start a mining run (start-mining) or open AI Opportunity Radar from the Jira apps menu and set up sample data.',
};

export async function listCardsAction(payload: { status?: unknown }) {
  const env = await forgeEnv();
  const { index, cards } = await portfolio(env);
  if (!index) return noCards;
  const want = typeof payload?.status === 'string' ? payload.status.trim().toLowerCase() : '';
  const list = cards.filter((c) => !want || c.human.status === want);
  log('list-cards', { cards: list.length });
  return {
    status: 'ok',
    minedAt: index.minedAt,
    ticketsRead: index.ticketsRead,
    projects: index.projects,
    ticketsWithoutCard: index.ungrouped,
    cards: list.map(cardSummary),
  };
}

export async function explainCardAction(payload: { card?: unknown }) {
  const r = await findCard(await forgeEnv(), payload?.card);
  log('explain-card', { ok: r.ok, cardId: r.ok ? r.value.id : undefined });
  return r.ok ? { status: 'ok', ...cardDetail(r.value) } : { status: 'error', detail: r.error };
}

export async function cardTicketsAction(payload: { card?: unknown; limit?: unknown }) {
  const env = await forgeEnv();
  const r = await findCard(env, payload?.card);
  if (!r.ok) return { status: 'error', detail: r.error };
  const n = Math.min(12, Math.max(3, Number(payload?.limit) || 8));
  // Examples first (one from each project), then more of the card's own tickets: never tickets outside the card.
  const keys = [...new Set([...r.value.examples.map((e) => e.key), ...r.value.ticketKeys])].slice(0, n);
  const res = await ticketTexts(keys);
  log('card-tickets', { cardId: r.value.id, asked: keys.length, status: res.status });
  if (!res.body) return { status: 'error', detail: `Reading the tickets failed (status ${res.status}).` };
  return {
    status: 'ok',
    cardId: r.value.id,
    title: cardDetail(r.value).title,
    totalTicketsOnCard: r.value.volume.tickets,
    note: 'These are a sample of the card’s tickets, as the user can see them. Summarise only what they say; cite ticket keys.',
    tickets: ticketView(res.body.issues, await env.siteUrl()),
  };
}

export async function startMiningAction(payload: { projects?: unknown }, context: ActionContext) {
  const env = await forgeEnv();
  let projects = payload?.projects;
  if (!projects || !String(projects).trim()) projects = (await portfolio(env)).index?.projects;
  const r = await startMining(env, who(context), projects);
  if (!r.ok) return { status: 'error', detail: r.error };
  // Read the tickets as the user inside the action's 55 s; grouping then runs in the background.
  const t0 = Date.now();
  let run = r.value;
  while (run.status === 'fetching' && Date.now() - t0 < 35_000) {
    const f = await fetchMining(env, run.id, 10_000);
    if (!f.ok) return { status: 'error', detail: f.error };
    run = f.value;
  }
  log('start-mining-action', { runId: run.id, status: run.status, fetched: run.fetched });
  if (run.status === 'failed') return { status: 'error', detail: run.error };
  return run.status === 'fetching'
    ? { status: 'started', runId: run.id, ticketsRead: run.fetched, detail: 'Many tickets: open AI Opportunity Radar in Jira to finish reading them; the page continues the run.' }
    : { status: 'started', runId: run.id, ticketsRead: run.fetched, projects: run.projects, detail: 'Tickets read; grouping runs in the background and usually takes under a minute. Ask again for the cards then.' };
}

export async function pilotBriefAction(payload: { card?: unknown; spaceId?: unknown }, context: ActionContext) {
  const env = await forgeEnv({ checkConfluence: true });
  const f = await findCard(env, payload?.card);
  if (!f.ok) return { status: 'error', detail: f.error };
  const r = await createPilotBrief(env, f.value.id, payload?.spaceId, who(context));
  log('pilot-brief-action', { ok: r.ok, cardId: f.value.id });
  if (!r.ok) return { status: 'error', detail: r.error };
  const site = await env.siteUrl();
  return { status: r.value.created ? 'created' : 'already-exists', title: r.value.title, url: `${site}/wiki/pages/viewpage.action?pageId=${r.value.pageId}` };
}
