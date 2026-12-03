// Idea cards and the automatic Evidence Score (slices 2–3). Pure TypeScript.
// Constitution rule 1: every number on a card is counted from the tickets it cites; nothing is estimated.
// Rule 4: cards carry teams and counts, never people.
import { centralMembers, cohesion, coreTerms, topTerms, type Vec } from './cluster';
import { solutionType, type TaxonomyPack } from './pack';

export interface MinedTicket {
  key: string;
  projectKey: string;
  projectName: string;
  summary: string;
  text: string;
  /** ISO date of the request (description "Reported on:" line, else Jira created). */
  reported: string;
  requestingTeam: string | null;
  statusCategory: string;
  /** Logged handling time in minutes; null when nothing is logged. */
  effortMinutes: number | null;
  /** Keys of linked issues (any project). Links to tickets of another team are hand-offs. */
  linkedKeys: string[];
  /** The status history shows it was closed and reopened (rework). */
  reopened: boolean;
  url: string;
}

export interface ScoreFactor {
  points: number;
  max: number;
  /** Plain-language explanation of how the points were counted. */
  detail: string;
}

export interface EvidenceScore {
  score: number;
  volume: ScoreFactor;
  fit: ScoreFactor;
  reach: ScoreFactor;
}

export interface CardHuman {
  /** Name a person gave the card; null shows the generated title. */
  title: string | null;
  status: 'proposed' | 'approved' | 'rejected';
  /** 1–5, set by a person. */
  strategicFit: number | null;
  /** 1–5 (5 = highest risk), set by a person. */
  risk: number | null;
  note: string;
  decidedBy: string | null;
  decidedAt: string | null;
  pilotBriefPageId: string | null;
  publishedPageId: string | null;
}

export interface IdeaCard {
  id: string;
  runId: string;
  kind: { id: string; label: string };
  /** Generic name for leadership, from the phrase most of the card's requests use (e.g. "Purchase order"). */
  name: string;
  /** The most typical request in the group, as written by a requester. */
  typicalRequest: string;
  solution: { id: string; label: string; description: string; reason: string };
  level: { id: string; label: string };
  volume: { tickets: number; share: number; months: number; perMonth: number; first: string; last: string };
  projects: Array<{ key: string; name: string; tickets: number }>;
  requestingTeams: Array<{ name: string; tickets: number }>;
  crossFunctional: boolean;
  /** How the work moves between teams, counted from issue links and status history. */
  flow: {
    /** Links between this card's tickets in different projects. */
    handoffs: number;
    /** Cases: groups of this card's tickets linked across projects. */
    chains: number;
    /** Usual order of projects in a case (by request date), e.g. SAL → FIN → PPL. */
    path: string[];
    reworkTickets: number;
    reworkShare: number;
  };
  /** 0–100: how well this kind of work suits automation (solution-type fit and how alike the tickets are). */
  automationPotential: number;
  effort: { minutes: number; ticketsWithEffort: number; hoursPerMonth: number } | null;
  examples: Array<{ key: string; summary: string; url: string; project: string }>;
  ticketKeys: string[];
  terms: string[];
  /** Words most of the card's tickets share (why they were grouped), with the share of tickets using each. */
  core: Array<{ term: string; share: number }>;
  cohesion: number;
  evidence: EvidenceScore;
  human: CardHuman;
}

const round1 = (x: number) => Math.round(x * 10) / 10;

/** Calendar months touched by the dates (inclusive), at least 1. */
export function monthsSpanned(first: string, last: string): number {
  const [y1, m1] = first.split('-').map(Number);
  const [y2, m2] = last.split('-').map(Number);
  return Math.max(1, (y2 - y1) * 12 + (m2 - m1) + 1);
}

export function kindFor(pack: TaxonomyPack, termWeights: Map<string, number>) {
  let best: { kind: (typeof pack.kinds)[number]; score: number } | null = null;
  for (const kind of pack.kinds) {
    let s = 0;
    for (const [t, w] of termWeights) {
      const parts = t.split('_');
      if (parts.some((p) => kind.keywords.some((k) => p === k || p.startsWith(k)))) s += w;
    }
    if (!best || s > best.score) best = { kind, score: s };
  }
  const total = [...termWeights.values()].reduce((a, b) => a + b, 0) || 1;
  // A kind must explain a fair share of the group's vocabulary, otherwise a person classifies it.
  return best && best.score / total >= 0.2 ? best.kind : null;
}

export function levelFor(pack: TaxonomyPack, projects: number, teams: number, solution?: string) {
  for (const l of pack.levels) {
    if (l.solutions && !(solution && l.solutions.includes(solution))) continue;
    const set = l.minProjects !== undefined || l.minRequestingTeams !== undefined;
    if (!set || (l.minProjects !== undefined && projects >= l.minProjects) || (l.minRequestingTeams !== undefined && teams >= l.minRequestingTeams))
      return { id: l.id, label: l.label };
  }
  return { id: 'unknown', label: 'Unknown' };
}

/**
 * Evidence Score 0–100 = volume (max 40) + fit (max 35) + cross-silo reach (max 25). Documented in
 * specs/03-cards-score/spec.md; the card shows each factor with its explanation.
 */
export function evidenceScore(i: {
  tickets: number;
  share: number;
  perMonth: number;
  solutionFit: number;
  solutionLabel: string;
  cohesion: number;
  projects: number;
  teams: number;
  handoffs?: number;
}): EvidenceScore {
  const vol = Math.min(1, 0.7 * Math.min(1, Math.log(i.tickets) / Math.log(40)) + 0.3 * Math.min(1, i.share / 0.1));
  const volume: ScoreFactor = {
    points: Math.round(40 * vol),
    max: 40,
    detail: `${i.tickets} tickets (${Math.round(i.share * 100)} % of the tickets read, about ${round1(i.perMonth)} a month). Full points from 40 tickets or a 10 % share.`,
  };
  const coh = Math.min(1, i.cohesion / 0.35);
  const fit: ScoreFactor = {
    points: Math.round(35 * (0.6 * i.solutionFit + 0.4 * coh)),
    max: 35,
    detail: `Solution type "${i.solutionLabel}" suits this work ${Math.round(i.solutionFit * 100)} % (taxonomy pack). The tickets are alike enough for ${Math.round(coh * 100)} % of the full similarity points.`,
  };
  const reachP = Math.min(1, (i.projects - 1) / 2);
  // Spread: many requesting teams, or tickets linked across teams (one hand-off per two tickets gives full points).
  const reachT = Math.max(Math.min(1, (i.teams - 1) / 5), Math.min(1, (2 * (i.handoffs ?? 0)) / i.tickets));
  const hand = i.handoffs ? ` ${i.handoffs} hand-off${i.handoffs === 1 ? '' : 's'} between teams are linked in Jira.` : '';
  const reach: ScoreFactor = {
    points: Math.round(15 * reachP + 10 * reachT),
    max: 25,
    detail: `${i.projects} handling project${i.projects === 1 ? '' : 's'} and ${i.teams} requesting team${i.teams === 1 ? '' : 's'}.${hand} Full points from 3 handling teams with work spread across teams.`,
  };
  return { score: volume.points + fit.points + reach.points, volume, fit, reach };
}

/**
 * A generic card name: the core phrase (two words, either order) that most of the card's summaries contain, so the
 * name reads like the requests ("Purchase order", "Employment certificate"). Null when no phrase is shared enough.
 */
export function cardName(coreTerms: string[], summaries: string[]): string | null {
  const low = summaries.map((s) => ' ' + s.toLowerCase().replace(/[^a-z0-9äöåüéèáíóúãõç ]+/g, ' ').replace(/\s+/g, ' ') + ' ');
  const uni = coreTerms.filter((t) => !t.includes(' ')).slice(0, 4);
  const cands = new Set(coreTerms.filter((t) => t.includes(' ')));
  for (const a of uni) for (const b of uni) if (a !== b) cands.add(`${a} ${b}`);
  let best = '';
  let bestN = 0;
  for (const c of cands) {
    const n = low.filter((s) => s.includes(` ${c} `)).length;
    if (n > bestN || (n === bestN && c.length > best.length)) [best, bestN] = [c, n];
  }
  // A phrase most requests share makes a good name; otherwise null (the caller uses the typical request).
  if (!best || bestN < 0.3 * summaries.length) return null;
  const name = best;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The phrase name, else the typical request without ID-like tokens ("deal D-4627" → "deal"). */
export function genericTitle(phrase: string | null, typical: string): string {
  if (phrase) return phrase;
  const t = typical.replace(/\s*[#:]?\s*\b[A-Z]*-?\d[\w-]*\b/g, '').replace(/\s+([:,.])/g, '$1').replace(/[\s:–-]+$/, '').trim();
  return t || typical;
}

/** Hand-offs, cases and rework, counted from the tickets' own links and status history. */
export function flowOf(tickets: MinedTicket[]): IdeaCard['flow'] {
  const byKey = new Map(tickets.map((t) => [t.key, t]));
  const edges = new Set<string>();
  const parent = new Map<string, string>();
  const find = (k: string): string => {
    const p = parent.get(k) ?? k;
    if (p === k) return k;
    const r = find(p);
    parent.set(k, r);
    return r;
  };
  for (const t of tickets) {
    for (const k of t.linkedKeys) {
      const o = byKey.get(k);
      if (!o || o.projectKey === t.projectKey) continue;
      edges.add([t.key, k].sort().join('>'));
      parent.set(find(t.key), find(k));
    }
  }
  const groups = new Map<string, MinedTicket[]>();
  for (const t of tickets) {
    if (!parent.has(t.key) && ![...parent.values()].includes(t.key)) continue;
    const r = find(t.key);
    groups.set(r, [...(groups.get(r) ?? []), t]);
  }
  const chains = [...groups.values()].filter((g) => new Set(g.map((t) => t.projectKey)).size > 1);
  // Usual order: the most common project sequence among the cases (ordered by request date, then key).
  const seqs = new Map<string, number>();
  for (const g of chains) {
    const seq = [...g].sort((a, b) => a.reported.localeCompare(b.reported) || a.key.localeCompare(b.key)).map((t) => t.projectKey);
    const k = seq.filter((p, i) => seq.indexOf(p) === i).join('>');
    seqs.set(k, (seqs.get(k) ?? 0) + 1);
  }
  const path = [...seqs.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0].split('>') ?? [];
  const rework = tickets.filter((t) => t.reopened).length;
  return { handoffs: edges.size, chains: chains.length, path, reworkTickets: rework, reworkShare: Math.round((100 * rework) / tickets.length) / 100 };
}

export const newHuman = (): CardHuman => ({
  title: null, status: 'proposed', strategicFit: null, risk: null, note: '', decidedBy: null, decidedAt: null, pilotBriefPageId: null, publishedPageId: null,
});

const countBy = <T>(xs: T[], f: (x: T) => string | null) => {
  const m = new Map<string, number>();
  for (const x of xs) {
    const k = f(x);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};

export function buildCard(
  runId: string,
  group: string[],
  byKey: Map<string, MinedTicket>,
  vecs: Map<string, Vec>,
  totalTickets: number,
  pack: TaxonomyPack,
  display: (term: string) => string = (t) => t.replace(/_/g, ' '),
): IdeaCard {
  const tickets = group.map((k) => byKey.get(k)!);
  const central = centralMembers(group, vecs);
  const weights = new Map<string, number>();
  for (const k of group) for (const [t, w] of vecs.get(k)!) weights.set(t, (weights.get(t) ?? 0) + w);
  const kind = kindFor(pack, weights);
  const k = kind ?? pack.fallback;
  const sol = solutionType(pack, k.solution);
  const dates = tickets.map((t) => t.reported).sort();
  const months = monthsSpanned(dates[0], dates[dates.length - 1]);
  const projects = countBy(tickets, (t) => t.projectKey).map(([key, n]) => ({ key, name: tickets.find((t) => t.projectKey === key)!.projectName, tickets: n }));
  const teams = countBy(tickets, (t) => t.requestingTeam).map(([name, n]) => ({ name, tickets: n }));
  const withEffort = tickets.filter((t) => t.effortMinutes !== null && t.effortMinutes > 0);
  const minutes = withEffort.reduce((a, t) => a + (t.effortMinutes ?? 0), 0);
  const coh = cohesion(group, vecs);
  const typical = byKey.get(central[0].id)!.summary.replace(/(\s*\([^)]*\))+\s*$/, '');
  // Examples: typical tickets, taking turns between projects (a cross-functional card shows both sides) and
  // preferring differently worded requests so the five examples are not near-copies of each other.
  const base = (id: string) => byKey.get(id)!.summary.replace(/(\s*\([^)]*\))+\s*$/, '').toLowerCase();
  const examples: string[] = [];
  const queues = projects.map((p) => central.filter((c) => byKey.get(c.id)!.projectKey === p.key).map((c) => c.id));
  for (const distinct of [true, false]) {
    for (let round = 0; examples.length < 5 && round < group.length; round++) {
      let added = false;
      for (const q of queues) {
        const next = q.find((id) => !examples.includes(id) && (!distinct || !examples.some((e) => base(e) === base(id))));
        if (next && examples.length < 5) {
          examples.push(next);
          added = true;
        }
      }
      if (!added) break;
    }
  }
  const perMonth = group.length / months;
  const core = coreTerms(group, vecs, pack.core.share).slice(0, 6).map((x) => ({ term: display(x.term), share: Math.round(x.share * 100) / 100 }));
  const flow = flowOf(tickets);
  const automationPotential = Math.round(100 * (0.6 * sol.fit + 0.4 * Math.min(1, coh / 0.35)));
  return {
    id: `card-${k.id}-${central[0].id}`,
    runId,
    kind: { id: k.id, label: k.label },
    name: genericTitle(cardName(core.map((x) => x.term), tickets.map((t) => t.summary.replace(/(\s*\([^)]*\))+\s*$/, ''))), typical),
    typicalRequest: typical,
    solution: { id: sol.id, label: sol.label, description: sol.description, reason: k.reason },
    level: levelFor(pack, projects.length, teams.length, sol.id),
    volume: { tickets: group.length, share: group.length / totalTickets, months, perMonth: round1(perMonth), first: dates[0], last: dates[dates.length - 1] },
    projects,
    requestingTeams: teams,
    crossFunctional: projects.length > 1,
    flow,
    automationPotential,
    effort: withEffort.length ? { minutes, ticketsWithEffort: withEffort.length, hoursPerMonth: round1(minutes / 60 / months) } : null,
    examples: examples.slice(0, 5).map((id) => {
      const t = byKey.get(id)!;
      return { key: t.key, summary: t.summary, url: t.url, project: t.projectKey };
    }),
    ticketKeys: [...group].sort(),
    terms: topTerms(group, vecs, 8).map(display),
    core,
    cohesion: Math.round(coh * 1000) / 1000,
    evidence: evidenceScore({
      tickets: group.length, share: group.length / totalTickets, perMonth, solutionFit: sol.fit, solutionLabel: sol.label, cohesion: coh,
      projects: projects.length, teams: teams.length, handoffs: flow.handoffs,
    }),
    human: newHuman(),
  };
}
