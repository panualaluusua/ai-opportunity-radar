// Mining pipeline (slice 2), pure: Jira issue JSON → MinedTicket → groups → idea cards. The Forge layer only fetches
// pages of issues and stores results; everything that decides what a card says lives here and is unit-tested.
import { agglomerate, coreTerms, tfidf } from './cluster';
import { buildCard, cardName, genericTitle, type IdeaCard, type MinedTicket } from './card';
import type { TaxonomyPack } from './pack';
import { features, surfaceForms } from './text';

/** Fields the miner asks Jira for (keep small: one page of 100 issues must stay well under the payload limits). */
export const MINING_FIELDS = ['summary', 'description', 'project', 'created', 'status', 'timespent', 'issuelinks'];
/** Changelog is read for status history only (reopened = rework). */
export const MINING_EXPAND = 'changelog';

interface AdfNode {
  type?: string;
  text?: string;
  content?: AdfNode[];
}

/** Plain text from Atlassian Document Format (paragraphs and list items become lines). */
export function adfToText(doc: unknown): string {
  if (typeof doc === 'string') return doc;
  const out: string[] = [];
  const walk = (n: AdfNode, line: string[]): void => {
    if (n.type === 'text' && n.text) line.push(n.text);
    else if (n.type === 'hardBreak') line.push('\n');
    for (const c of n.content ?? []) {
      if (c.type === 'paragraph' || c.type === 'heading' || c.type === 'listItem' || c.type === 'codeBlock') {
        const l: string[] = [];
        walk(c, l);
        out.push(l.join(''));
      } else walk(c, line);
    }
  };
  const top: string[] = [];
  if (doc && typeof doc === 'object') walk(doc as AdfNode, top);
  if (top.length) out.unshift(top.join(''));
  return out.join('\n').trim();
}

export interface JiraIssue {
  key: string;
  fields: {
    summary?: string;
    description?: unknown;
    project?: { key?: string; name?: string };
    created?: string;
    status?: { id?: string; statusCategory?: { key?: string } };
    timespent?: number | null;
    issuelinks?: Array<{ outwardIssue?: { key?: string }; inwardIssue?: { key?: string } }>;
  };
  changelog?: { histories?: Array<{ items?: Array<{ field?: string; from?: string | null; to?: string | null }> }> };
}

/** Status id → status category key ('new' | 'indeterminate' | 'done'), from /rest/api/3/status. */
export type StatusCategories = Record<string, string>;

/**
 * True when the status history shows the ticket left a done-category status for a not-done one (reopened = rework).
 * Uses status ids and categories, never status names (they are localised).
 */
export function wasReopened(issue: JiraIssue, cats: StatusCategories): boolean {
  for (const h of issue.changelog?.histories ?? []) {
    for (const it of h.items ?? []) {
      if (it.field !== 'status' || !it.from || !it.to) continue;
      if (cats[it.from] === 'done' && cats[it.to] && cats[it.to] !== 'done') return true;
    }
  }
  return false;
}

export function linkedKeys(issue: JiraIssue): string[] {
  return [...new Set((issue.fields.issuelinks ?? []).map((l) => l.outwardIssue?.key ?? l.inwardIssue?.key).filter((k): k is string => !!k))].sort();
}

const REPORTED = /^\s*Reported on:\s*(\d{4}-\d{2}-\d{2})\s*$/im;
const TEAM = /^\s*Requesting team:\s*(.+?)\s*$/im;

/**
 * Jira issue → MinedTicket. Synthetic and imported data carry the request date in a "Reported on:" line (Jira cannot
 * back-date `created`); otherwise `created` is used. Header lines are removed from the text used for grouping.
 */
export function toMinedTicket(issue: JiraIssue, siteUrl: string, cats: StatusCategories = {}): MinedTicket {
  const f = issue.fields;
  const raw = adfToText(f.description);
  const reported = raw.match(REPORTED)?.[1] ?? (f.created ?? '').slice(0, 10);
  const team = raw.match(TEAM)?.[1] ?? null;
  const text = raw
    .split('\n')
    .filter((l) => !REPORTED.test(l) && !TEAM.test(l) && !/^Synthetic demo ticket/i.test(l.trim()))
    .join('\n')
    .trim();
  return {
    key: issue.key,
    projectKey: f.project?.key ?? issue.key.split('-')[0],
    projectName: f.project?.name ?? f.project?.key ?? '',
    summary: f.summary ?? '',
    text,
    reported,
    requestingTeam: team,
    statusCategory: f.status?.statusCategory?.key ?? '',
    effortMinutes: typeof f.timespent === 'number' ? Math.round(f.timespent / 60) : null,
    linkedKeys: linkedKeys(issue),
    reopened: wasReopened(issue, cats),
    url: `${siteUrl.replace(/\/$/, '')}/browse/${issue.key}`,
  };
}

export interface MiningResult {
  cards: IdeaCard[];
  /** Tickets read, and tickets that ended in no card (shown so the person sees what was left out). */
  ticketsRead: number;
  ungrouped: number;
}

/** Groups tickets and builds one card per group of at least `pack.minCardSize` tickets, best Evidence Score first. */
export function mine(runId: string, tickets: MinedTicket[], pack: TaxonomyPack): MiningResult {
  const byKey = new Map(tickets.map((t) => [t.key, t]));
  const docs = tickets.map((t) => ({ id: t.key, features: features(t.summary, t.text, { synonyms: pack.synonyms }) }));
  const vecs = tfidf(docs);
  const groups = agglomerate(
    docs.map((d) => d.id),
    vecs,
    { threshold: pack.threshold },
  );
  const df = new Map<string, number>();
  for (const v of vecs.values()) for (const t of v.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  // A core term is distinctive when it is concentrated in this group: at least `minConcentration` of all tickets that
  // use it are in the group. Words spread over the whole queue (email boilerplate) are not.
  const minConc = pack.core.minConcentration ?? 0;
  const distinctiveCore = (g: string[]) => {
    const inG = new Map<string, number>();
    for (const id of g) for (const t of vecs.get(id)!.keys()) inG.set(t, (inG.get(t) ?? 0) + 1);
    return coreTerms(g, vecs, pack.core.share).filter((x) => (inG.get(x.term) ?? 0) / (df.get(x.term) ?? 1) >= minConc);
  };
  const kept = groups.filter((g) => g.length >= pack.minCardSize && distinctiveCore(g).length >= pack.core.minTerms);
  const display = surfaceForms(tickets.map((t) => `${t.summary} ${t.text}`), pack.synonyms);
  const cards = kept
    .map((g) => {
      const c = buildCard(runId, g, byKey, vecs, tickets.length, pack, display);
      // Name only from the distinctive core words, never from boilerplate spread over the queue.
      c.name = genericTitle(cardName(distinctiveCore(g).map((x) => display(x.term)), g.map((k) => byKey.get(k)!.summary.replace(/(\s*\([^)]*\))+\s*$/, ''))), c.typicalRequest);
      return c;
    })
    .sort((a, b) => b.evidence.score - a.evidence.score || b.volume.tickets - a.volume.tickets);
  const grouped = cards.reduce((n, c) => n + c.volume.tickets, 0);
  return { cards, ticketsRead: tickets.length, ungrouped: tickets.length - grouped };
}

/**
 * Keeps people's work when mining runs again: a new card that shares most of its tickets with an earlier card
 * (Jaccard ≥ 0.5) takes over that card's id and human layer (scores, status, notes, pages).
 */
export function carryOver(previous: IdeaCard[], next: IdeaCard[]): IdeaCard[] {
  const used = new Set<string>();
  return next.map((c) => {
    const mine = new Set(c.ticketKeys);
    let best: { card: IdeaCard; j: number } | null = null;
    for (const p of previous) {
      if (used.has(p.id)) continue;
      const inter = p.ticketKeys.filter((k) => mine.has(k)).length;
      const j = inter / (mine.size + p.ticketKeys.length - inter);
      if (j >= 0.5 && (!best || j > best.j)) best = { card: p, j };
    }
    if (!best) return c;
    used.add(best.card.id);
    return { ...c, id: best.card.id, human: best.card.human };
  });
}
