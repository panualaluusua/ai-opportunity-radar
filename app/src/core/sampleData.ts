// Pure rules for the synthetic ticket set (slice 1): types, deterministic generation helpers, Jira issue fields and
// the step plan for loading. No Forge imports. The data itself lives in a pack (constitution rule 7).

export type Role = string; // e.g. 'it', 'hr', 'finance', 'procurement' – defined by the pack

export interface SampleTicket {
  /** Pack role of the handling project (mapped to a real project key by the person). */
  role: Role;
  summary: string;
  /** Free text without the date/team/marker lines; those are added by `ticketDescription`. */
  text: string;
  /** ISO date the request was made (Jira cannot back-date `created`). */
  reported: string;
  requestingTeam: string;
  state: 'open' | 'in-progress' | 'done';
  /** Handling effort in minutes, written as a worklog with a past start date. */
  effortMinutes?: number;
  /** Ground truth for tests only; never written to Jira. */
  pattern: string | null;
  /**
   * Cross-team case this ticket belongs to: tickets with the same chain id are one request handed from team to team.
   * The loader links them in Jira ("Relates"); the miner counts those links as hand-offs.
   */
  chain?: string;
  /** Closed, reopened and closed again (rework). The loader makes that status history in Jira. */
  reopened?: boolean;
}

export interface SampleProjectRole {
  role: Role;
  defaultKey: string;
  name: string;
}

export interface SampleSet {
  id: string;
  company: string;
  roles: SampleProjectRole[];
  tickets: SampleTicket[];
}

export const SYNTHETIC_TICKET_NOTE = 'Synthetic demo ticket (AI Opportunity Radar, Codegeist 2026).';
export const STEP_SIZE = 10;

// ---- deterministic generation helpers ------------------------------------------------------------------------

/** Small seeded PRNG (mulberry32) so the sample set is identical on every site. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];

/** Fills `{slot}` placeholders from the slot lists. */
export function fill(r: () => number, template: string, slots: Record<string, readonly string[]>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => {
    const xs = slots[k];
    if (!xs) throw new Error(`No slot values for {${k}}`);
    return pick(r, xs);
  });
}

/** ISO date between from and to (inclusive), uniform. */
export function dateBetween(r: () => number, from: string, to: string): string {
  const a = Date.parse(from + 'T00:00:00Z');
  const b = Date.parse(to + 'T00:00:00Z');
  const d = new Date(a + Math.floor(r() * ((b - a) / 86400000 + 1)) * 86400000);
  return d.toISOString().slice(0, 10);
}

// ---- Jira shape ------------------------------------------------------------------------------------------------

export function ticketDescription(t: SampleTicket): string {
  return [`Reported on: ${t.reported}`, `Requesting team: ${t.requestingTeam}`, '', t.text, '', SYNTHETIC_TICKET_NOTE].join('\n');
}

const adf = (text: string) => ({
  type: 'doc',
  version: 1,
  content: text.split('\n').map((p) => ({ type: 'paragraph', content: p ? [{ type: 'text', text: p }] : [] })),
});

export function ticketIssueFields(t: SampleTicket, projectKey: string, issueTypeId: string): Record<string, unknown> {
  return {
    project: { key: projectKey },
    issuetype: { id: issueTypeId },
    summary: t.summary,
    labels: ['radar-sample'],
    description: adf(ticketDescription(t)),
  };
}

/** Worklog body with a past start date (Jira accepts it). Null when the ticket has no effort. */
export function ticketWorklog(t: SampleTicket): { started: string; timeSpentSeconds: number } | null {
  if (!t.effortMinutes) return null;
  return { started: `${t.reported}T10:00:00.000+0000`, timeSpentSeconds: t.effortMinutes * 60 };
}

export function statusCategoryFor(state: SampleTicket['state']): 'done' | 'indeterminate' | null {
  return state === 'done' ? 'done' : state === 'in-progress' ? 'indeterminate' : null;
}

// ---- step plan -------------------------------------------------------------------------------------------------

export interface SampleStep {
  id: string;
  role: Role;
  /** Indexes into set.tickets. */
  tickets: number[];
  label: string;
  /** How many of the step's tickets already exist (matched on summary). */
  existing: number;
}

/**
 * Groups the tickets into steps of at most STEP_SIZE per project role, so one resolver call stays far below 25 s.
 * `existing` maps role → summaries already in the chosen project.
 */
export function planSampleSteps(set: SampleSet, existing: Record<Role, Iterable<string>>): SampleStep[] {
  const steps: SampleStep[] = [];
  for (const role of set.roles) {
    const have = new Set(existing[role.role] ?? []);
    const idx = set.tickets.map((t, i) => (t.role === role.role ? i : -1)).filter((i) => i >= 0);
    for (let s = 0; s < idx.length; s += STEP_SIZE) {
      const part = idx.slice(s, s + STEP_SIZE);
      steps.push({
        id: `${role.role}:${s / STEP_SIZE}`,
        role: role.role,
        tickets: part,
        label: `${role.name}: tickets ${s + 1}–${s + part.length}`,
        existing: part.filter((i) => have.has(set.tickets[i].summary)).length,
      });
    }
  }
  return steps;
}

export function stepTickets(set: SampleSet, stepId: string): { role: Role; tickets: SampleTicket[] } | undefined {
  const m = String(stepId).match(/^([a-z]+):(\d+)$/);
  if (!m || !set.roles.some((r) => r.role === m[1])) return undefined;
  const all = set.tickets.filter((t) => t.role === m[1]);
  const part = all.slice(Number(m[2]) * STEP_SIZE, (Number(m[2]) + 1) * STEP_SIZE);
  return part.length ? { role: m[1], tickets: part } : undefined;
}

/** Status ids used by the in-memory Jira and `asJiraIssues` (real sites map their own ids via /rest/api/3/status). */
export const MEMORY_STATUS = { new: '1', indeterminate: '3', done: '5' } as const;
export const MEMORY_STATUS_CATEGORIES: Record<string, string> = { '1': 'new', '3': 'indeterminate', '5': 'done' };

/** Pairs of ticket indexes to link: consecutive tickets of each chain (one request handed from team to team). */
export function chainLinks(set: SampleSet): Array<[number, number]> {
  const byChain = new Map<string, number[]>();
  set.tickets.forEach((t, i) => t.chain && byChain.set(t.chain, [...(byChain.get(t.chain) ?? []), i]));
  const out: Array<[number, number]> = [];
  for (const idx of byChain.values()) {
    const sorted = [...idx].sort((a, b) => set.tickets[a].reported.localeCompare(set.tickets[b].reported) || a - b);
    for (let i = 1; i < sorted.length; i++) out.push([sorted[i - 1], sorted[i]]);
  }
  return out;
}

/**
 * The sample set as Jira would return it after loading (keys numbered per project in set order, chain tickets
 * linked, reopened tickets with a done → in progress → done history). Used by tests and the local UI preview so
 * they exercise the same parsing path as a live mining run.
 */
export function asJiraIssues(set: SampleSet, keys?: Record<Role, string>) {
  const counter = new Map<string, number>();
  const keyOf: string[] = [];
  const issues = set.tickets.map((t, idx) => {
    const role = set.roles.find((r) => r.role === t.role)!;
    const pk = keys?.[t.role] ?? role.defaultKey;
    const n = (counter.get(pk) ?? 0) + 1;
    counter.set(pk, n);
    keyOf[idx] = `${pk}-${n}`;
    const fields = ticketIssueFields(t, pk, '1');
    const cat = statusCategoryFor(t.state) ?? 'new';
    const S = MEMORY_STATUS;
    const hist = (from: string, to: string) => ({ items: [{ field: 'status', from, to }] });
    const histories =
      t.state === 'done'
        ? [hist(S.new, S.done), ...(t.reopened ? [hist(S.done, S.indeterminate), hist(S.indeterminate, S.done)] : [])]
        : t.state === 'in-progress'
          ? [hist(S.new, S.indeterminate)]
          : [];
    return {
      key: keyOf[idx],
      fields: {
        summary: t.summary,
        description: fields.description,
        project: { key: pk, name: role.name },
        created: '2026-12-03T09:00:00.000+0000',
        status: { id: S[cat as keyof typeof S], statusCategory: { key: cat } },
        timespent: t.effortMinutes ? t.effortMinutes * 60 : null,
        issuelinks: [] as Array<{ outwardIssue?: { key: string }; inwardIssue?: { key: string } }>,
      },
      changelog: { histories },
    };
  });
  for (const [a, b] of chainLinks(set)) {
    issues[a].fields.issuelinks.push({ outwardIssue: { key: keyOf[b] } });
    issues[b].fields.issuelinks.push({ inwardIssue: { key: keyOf[a] } });
  }
  return issues;
}
