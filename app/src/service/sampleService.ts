// Slice 1: load the pack's synthetic ticket set into four Jira projects the person picks (or lets the app create).
// One step per call keeps every resolver call far below 25 s; each step re-checks what exists, so retrying is safe.
// The UI shows the plan and asks the person to confirm before the first step (rule 3). Audit: ids only (rules 4, 5).
import {
  chainLinks, planSampleSteps, statusCategoryFor, stepTickets, ticketIssueFields, ticketWorklog, type SampleSet, type SampleStep, type SampleTicket,
} from '../core/sampleData';
import { guarded, must, ServiceError, type Env, type JiraProject, type Outcome } from './ports';
import { wasReopened } from '../core/mining';

export interface SampleTargetRole {
  role: string;
  key: string;
  /** Name for a project the app creates; ignored for existing projects. */
  name: string;
}

export interface SamplePlan {
  setName: string;
  roles: Array<SampleTargetRole & { exists: boolean }>;
  steps: Array<SampleStep | { id: string; label: string; links: number }>;
  ticketsToCreate: number;
}

const PROJECT_KEY = /^[A-Z][A-Z0-9]{1,9}$/;
const ISSUE_TYPE = 'Task';

async function projects(env: Env): Promise<JiraProject[]> {
  return must(await env.jira.listProjects(), 'Listing Jira projects');
}

function checkTargets(set: SampleSet, raw: unknown): SampleTargetRole[] {
  const list = Array.isArray(raw) ? (raw as Array<Partial<SampleTargetRole>>) : [];
  return set.roles.map((r) => {
    const t = list.find((x) => x?.role === r.role);
    const key = String(t?.key ?? r.defaultKey).trim().toUpperCase();
    if (!PROJECT_KEY.test(key)) throw new ServiceError(`"${key}" is not a valid Jira project key (2–10 letters or digits, starting with a letter).`);
    return { role: r.role, key, name: String(t?.name ?? `${r.name} (sample)`).slice(0, 80) };
  });
}

type Existing = { key: string; category: string; links: string[]; reopened: boolean };

async function summaries(env: Env, projectKey: string, withHistory = false): Promise<Map<string, Existing>> {
  const out = new Map<string, Existing>();
  const cats = withHistory ? ((await env.jira.statusCategories()).body ?? {}) : {};
  let token: string | undefined;
  for (let i = 0; i < 10; i++) {
    const page = must(
      await env.jira.search(`project = "${projectKey}" ORDER BY key ASC`, ['summary', 'status', 'issuelinks'], 100, token, withHistory ? 'changelog' : undefined),
      `Reading Jira project ${projectKey}`,
    );
    // Compare summaries in code: JQL `summary ~` is fuzzy (caused duplicates in Fifteen Days).
    for (const i of page.issues)
      out.set(i.fields.summary ?? '', {
        key: i.key,
        category: i.fields.status?.statusCategory?.key ?? '',
        links: (i.fields.issuelinks ?? []).map((l) => l.outwardIssue?.key ?? l.inwardIssue?.key ?? '').filter(Boolean),
        reopened: withHistory && wasReopened(i, cats),
      });
    token = page.nextPageToken;
    if (page.isLast || !token) break;
  }
  return out;
}

/** Projects the person can see, the set's roles with default keys, for the pickers. */
export async function sampleTargets(env: Env, set: SampleSet) {
  return guarded(async () => ({
    setName: set.company,
    tickets: set.tickets.length,
    roles: set.roles.map((r) => ({ role: r.role, defaultKey: r.defaultKey, name: r.name, count: set.tickets.filter((t) => t.role === r.role).length })),
    projects: (await projects(env)).map((p) => ({ key: p.key, name: p.name })),
  }));
}

/** What would be created and what already exists. Writes nothing. */
export async function samplePlan(env: Env, set: SampleSet, targets: unknown): Promise<Outcome<SamplePlan>> {
  return guarded(async () => {
    const t = checkTargets(set, targets);
    if (new Set(t.map((x) => x.key)).size !== t.length) throw new ServiceError('Use a different project for each team.');
    const existing = new Set((await projects(env)).map((p) => p.key));
    // Forge apps cannot create Jira projects as the user (seen live 3 Dec 2026), so the person creates them first.
    const missing = t.filter((x) => !existing.has(x.key));
    if (missing.length)
      throw new ServiceError(
        `Create ${missing.length === 1 ? 'this Jira project' : `these ${missing.length} Jira projects`} first (Projects > Create project, any business or software template): ` +
          missing.map((x) => `${x.key} "${x.name}"`).join(', ') + '. Then press "Check again".',
      );
    const have: Record<string, string[]> = {};
    for (const x of t) if (existing.has(x.key)) have[x.role] = [...(await summaries(env, x.key)).keys()];
    const steps = [
      ...planSampleSteps(set, have),
      ...linkSteps(set),
    ];
    const ticketsToCreate = planSampleSteps(set, have).reduce((n, s) => n + s.tickets.length - s.existing, 0);
    return { setName: set.company, roles: t.map((x) => ({ ...x, exists: existing.has(x.key) })), steps, ticketsToCreate };
  });
}

const LINK_STEP = 12;

/** Link steps of at most LINK_STEP hand-offs each, so one call stays under the 25 s resolver limit. */
function linkSteps(set: SampleSet) {
  const n = chainLinks(set).length;
  return Array.from({ length: Math.ceil(n / LINK_STEP) }, (_, i) => ({
    id: `links:${i}`,
    label: `Link hand-offs between teams ${i * LINK_STEP + 1}–${Math.min(n, (i + 1) * LINK_STEP)} of ${n}`,
    links: Math.min(n, (i + 1) * LINK_STEP) - i * LINK_STEP,
  }));
}

async function moveToCategory(env: Env, key: string, want: string): Promise<boolean> {
  const r = await env.jira.transitions(key);
  const tr = r.body?.transitions.find((x) => x.to?.statusCategory?.key === want);
  if (!tr) return false; // the workflow has no such transition: keep the status
  const moved = await env.jira.transition(key, tr.id);
  if (moved.status >= 400) throw new ServiceError(`Moving ${key} failed (status ${moved.status}).`);
  return true;
}

async function moveTo(env: Env, key: string, current: string, t: SampleTicket): Promise<boolean> {
  const want = statusCategoryFor(t.state);
  if (!want || current === want) return false;
  return moveToCategory(env, key, want);
}

/**
 * Rework: close, reopen, close again, so the status history shows the ticket came back. Reopens to "in progress" when
 * the workflow has it, else to "to do" (seen live: business task tracking goes Done → Reopen → To Do).
 */
async function closeWithRework(env: Env, key: string, current = 'new'): Promise<void> {
  if (current !== 'done' && !(await moveToCategory(env, key, 'done'))) return;
  if (!(await moveToCategory(env, key, 'indeterminate')) && !(await moveToCategory(env, key, 'new'))) return;
  await moveToCategory(env, key, 'done');
}

export interface SampleStepResult {
  step: string;
  created: string[];
  completed: string[];
  skipped: number;
  /** True when the step stopped at its time budget: call it again (finished tickets are skipped). */
  partial?: boolean;
}

/** Each call stops well before the 25 s resolver limit (seen live: a slow site needed ~20 s for 10 tickets). */
export const STEP_BUDGET_MS = 14_000;

/** Runs one step of the plan as the user. Call only after the person confirmed the plan. */
export async function runSampleStep(
  env: Env, set: SampleSet, targets: unknown, stepId: unknown, who: string | null, budgetMs = STEP_BUDGET_MS,
): Promise<Outcome<SampleStepResult>> {
  return guarded(async () => {
    const started = env.now().getTime();
    const overBudget = () => env.now().getTime() - started > budgetMs;
    const t = checkTargets(set, targets);
    const id = String(stepId ?? '');
    const res: SampleStepResult = { step: id, created: [], completed: [], skipped: 0 };
    const lm = id.match(/^links:(\d+)$/);
    if (lm) {
      const part = chainLinks(set).slice(Number(lm[1]) * LINK_STEP, (Number(lm[1]) + 1) * LINK_STEP);
      if (!part.length) throw new ServiceError(`Unknown sample step: ${id}`);
      const keyOf = new Map<number, string>();
      const linksOf = new Map<string, string[]>();
      for (const x of t) {
        const have = await summaries(env, x.key);
        set.tickets.forEach((tk, i) => {
          const e = tk.role === x.role ? have.get(tk.summary) : undefined;
          if (e) {
            keyOf.set(i, e.key);
            linksOf.set(e.key, e.links);
          }
        });
      }
      for (const [a, b] of part) {
        if (overBudget()) {
          res.partial = true;
          break;
        }
        const ka = keyOf.get(a);
        const kb = keyOf.get(b);
        if (!ka || !kb) continue; // a ticket step has not run yet; the plan runs links last
        if (linksOf.get(ka)?.includes(kb)) {
          res.skipped++;
          continue;
        }
        must(await env.jira.linkIssues(ka, kb), `Linking ${ka} and ${kb}`);
        res.created.push(`${ka}>${kb}`);
      }
    } else {
      const step = stepTickets(set, id);
      if (!step) throw new ServiceError(`Unknown sample step: ${id}`);
      const target = t.find((x) => x.role === step.role)!;
      const have = await summaries(env, target.key, true);
      const types = must(await env.jira.issueTypes(target.key), `Reading Jira project ${target.key}`);
      const type = types.find((x) => (x.untranslatedName ?? x.name) === ISSUE_TYPE) ?? types.find((x) => (x.hierarchyLevel ?? 0) === 0);
      if (!type) throw new ServiceError(`Project ${target.key} has no suitable issue type.`);
      for (const ticket of step.tickets) {
        if (overBudget()) {
          res.partial = true;
          break;
        }
        // Jira search lags behind writes (seen live: a ticket created seconds before was not found and got created
        // twice), so every created key is also recorded in app storage and checked first.
        const ledgerKey = `sample:${target.key}:${set.tickets.indexOf(ticket)}`;
        const recorded = await env.store.get<string>(ledgerKey);
        if (recorded && !have.has(ticket.summary)) {
          res.skipped++;
          continue;
        }
        const found = have.get(ticket.summary);
        if (found) {
          // Re-runs repair what an earlier run could not do: the status and the rework history.
          if (ticket.reopened && !found.reopened) {
            await closeWithRework(env, found.key, found.category);
            res.completed.push(found.key);
          } else if (await moveTo(env, found.key, found.category, ticket)) res.completed.push(found.key);
          else res.skipped++;
          continue;
        }
        const created = must(await env.jira.createIssue(ticketIssueFields(ticket, target.key, type.id)), `Creating "${ticket.summary}"`);
        await env.store.set(ledgerKey, created.key);
        const wl = ticketWorklog(ticket);
        if (wl) await env.jira.addWorklog(created.key, wl); // best effort: a missing worklog only hides effort
        if (ticket.reopened) await closeWithRework(env, created.key);
        else await moveTo(env, created.key, 'new', ticket);
        res.created.push(created.key);
      }
    }
    if (res.created.length || res.completed.length) {
      await env.audit({ action: 'sample-data', at: env.now().toISOString(), who, ids: [...res.created, ...res.completed], detail: { set: set.id, step: id } });
    }
    return res;
  });
}
