// Portfolio actions (slices 3–5): read cards, score, decide, publish approved cards and create pilot briefs.
// Rule 3: nothing is written to Confluence until a person approved the card and pressed publish (UI) or confirmed a
// CREATE action (Rovo). Rule 5: every change is an audit event.
import type { IdeaCard } from '../core/card';
import { briefTitle, pilotBriefBody, PORTFOLIO_TITLE, portfolioPageBody } from '../core/pages';
import { decide, renameCard, scoreCard, cardTitle } from '../core/portfolio';
import { K, loadCards, type CardIndex } from './miningService';
import { guarded, must, ServiceError, type ConfluencePort, type Env, type Outcome } from './ports';

const SPACE_ID = /^\d+$/;

async function card(env: Env, id: unknown): Promise<IdeaCard> {
  const c = await env.store.get<IdeaCard>(K.card(String(id ?? '')));
  if (!c) throw new ServiceError('No such card. Run mining again or pick a card from the portfolio.');
  return c;
}

function confluence(env: Env): ConfluencePort {
  if (!env.confluence) throw new ServiceError('Confluence is not available for this app on this site. Install the app for Confluence to publish.');
  return env.confluence;
}

export async function portfolio(env: Env): Promise<{ index: CardIndex | null; cards: IdeaCard[] }> {
  return loadCards(env);
}

/** Finds a card by id, or by a few words of its title / typical request (for the Rovo agent). */
export async function findCard(env: Env, ref: unknown): Promise<Outcome<IdeaCard>> {
  return guarded(async () => {
    const s = String(ref ?? '').trim();
    if (!s) throw new ServiceError('Name the card: its id or a few words of its title.');
    const direct = await env.store.get<IdeaCard>(K.card(s));
    if (direct) return direct;
    const { cards } = await loadCards(env);
    const words = s.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
    const scored = cards
      .map((c) => {
        const hay = `${cardTitle(c)} ${c.typicalRequest} ${c.kind.label} ${c.core.map((x) => x.term).join(' ')}`.toLowerCase();
        return { c, hits: words.filter((w) => hay.includes(w)).length };
      })
      .filter((x) => x.hits > 0)
      .sort((a, b) => b.hits - a.hits || b.c.evidence.score - a.c.evidence.score);
    if (!scored.length) throw new ServiceError(`No card matches "${s}".`);
    return scored[0].c;
  });
}

async function mutate(env: Env, id: unknown, fn: (c: IdeaCard, at: string) => ReturnType<typeof scoreCard>): Promise<Outcome<IdeaCard>> {
  return guarded(async () => {
    const c = await card(env, id);
    const ev = fn(c, env.now().toISOString());
    await env.store.set(K.card(c.id), c);
    await env.audit(ev);
    return c;
  });
}

export const scoreCardSvc = (env: Env, id: unknown, input: { strategicFit?: unknown; risk?: unknown; note?: unknown }, who: string | null) =>
  mutate(env, id, (c, at) => scoreCard(c, input, who, at));
export const decideSvc = (env: Env, id: unknown, status: unknown, who: string | null) => mutate(env, id, (c, at) => decide(c, status, who, at));
export const renameSvc = (env: Env, id: unknown, title: unknown, who: string | null) => mutate(env, id, (c, at) => renameCard(c, title, who, at));

export async function spaces(env: Env): Promise<Outcome<Array<{ id: string; key: string; name: string }>>> {
  return guarded(async () => {
    const r = must(await confluence(env).listSpaces(), 'Listing Confluence spaces');
    return r.results.map((s) => ({ id: s.id, key: s.key, name: s.name }));
  });
}

async function upsert(cf: ConfluencePort, spaceId: string, parentId: string | null, title: string, body: string, message: string) {
  const found = await cf.findPage(spaceId, title);
  if (found.status >= 400) throw new ServiceError(`Looking up "${title}" failed (status ${found.status}).`);
  if (found.body) {
    must(await cf.updatePage(found.body.id, title, body, found.body.version + 1, message), `Updating "${title}"`);
    return { id: found.body.id, created: false };
  }
  const created = must(await cf.createPage(spaceId, parentId, title, body), `Creating "${title}"`);
  return { id: created.id, created: true };
}

function checkSpace(spaceId: unknown): string {
  const s = String(spaceId ?? '').trim();
  if (!SPACE_ID.test(s)) throw new ServiceError('Pick a Confluence space.');
  return s;
}

/** Writes (or updates) the "AI idea portfolio" page with the approved cards. Call only after the person pressed publish. */
export async function publishPortfolio(env: Env, spaceId: unknown, who: string | null): Promise<Outcome<{ pageId: string; created: boolean; approved: number }>> {
  return guarded(async () => {
    const cf = confluence(env);
    const sid = checkSpace(spaceId);
    const { index, cards } = await loadCards(env);
    if (!index) throw new ServiceError('Run mining first.');
    const approved = cards.filter((c) => c.human.status === 'approved');
    if (!approved.length) throw new ServiceError('Approve at least one card before publishing.');
    const space = must(await cf.getSpace(sid), 'Reading the Confluence space');
    const at = env.now().toISOString();
    const body = portfolioPageBody(cards, { runId: index.runId, minedAt: index.minedAt, ticketsRead: index.ticketsRead, projects: index.projects, publishedAt: at });
    const page = await upsert(cf, sid, space.homepageId ?? null, PORTFOLIO_TITLE, body, `Published ${approved.length} approved card(s)`);
    for (const c of approved) {
      c.human.publishedPageId = page.id;
      await env.store.set(K.card(c.id), c);
    }
    await env.store.set('portfolio:space', sid);
    await env.audit({ action: 'publish', at, who, runId: index.runId, ids: [page.id, ...approved.map((c) => c.id)], detail: { spaceId: sid, approved: approved.length } });
    return { pageId: page.id, created: page.created, approved: approved.length };
  });
}

/** Creates the pilot brief page for an approved card (idempotent: returns the existing page). */
export async function createPilotBrief(env: Env, cardId: unknown, spaceId: unknown, who: string | null): Promise<Outcome<{ pageId: string; title: string; created: boolean }>> {
  return guarded(async () => {
    const cf = confluence(env);
    const c = await card(env, cardId);
    if (c.human.status !== 'approved') throw new ServiceError('Only cards a person approved for a pilot get a pilot brief. Score and approve the card first.');
    const title = briefTitle(c);
    // A brief someone deleted is created again (in the space the person chooses now).
    if (c.human.pilotBriefPageId && (await cf.pageExists(c.human.pilotBriefPageId))) return { pageId: c.human.pilotBriefPageId, title, created: false };
    const sid = checkSpace(spaceId ?? (await env.store.get<string>('portfolio:space')));
    const space = must(await cf.getSpace(sid), 'Reading the Confluence space');
    const parent = await cf.findPage(sid, PORTFOLIO_TITLE);
    const at = env.now().toISOString();
    const page = await upsert(cf, sid, parent.body?.id ?? space.homepageId ?? null, title, pilotBriefBody(c, { runId: c.runId, createdAt: at }), 'Pilot brief');
    c.human.pilotBriefPageId = page.id;
    await env.store.set(K.card(c.id), c);
    await env.audit({ action: 'pilot-brief', at, who, cardId: c.id, ids: [page.id], detail: { spaceId: sid } });
    return { pageId: page.id, title, created: page.created };
  });
}
