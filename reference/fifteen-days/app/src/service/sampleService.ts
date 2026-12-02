// Slice 6: load the rule pack's sample set into a space and project the person picked. Runs one step per call so a
// UI resolver call never nears the 25 s limit. Every step re-checks what exists, so it is safe to retry.
// No Forge imports: the Forge layer injects asUser clients (constitution rule 2). The UI asks the person to confirm
// before the first step (rule 3). The audit trail stores ids and outcomes only (rules 4 and 5).

import {
  letterPageBody, planSampleSteps, recordIssueFields, remainingRevisions, revisionMessage, sampleItem, sopPageBody,
  statusCategoryFor, type SampleRecord, type SampleSet, type SampleSop, type SampleStep,
} from '../core/sampleData';
import type { HttpResult } from '../confluence/sopSource';
import type { JiraClient, Outcome } from './caseService';

export interface SpaceInfo {
  id: string;
  key: string;
  name: string;
  homepageId?: string | null;
}

export interface ConfluenceWriter {
  listSpaces(): Promise<HttpResult<{ results: SpaceInfo[] }>>;
  getSpace(spaceId: string): Promise<HttpResult<SpaceInfo>>;
  /** Titles of the current pages in the space (used for the plan). */
  listPageTitles(spaceId: string): Promise<HttpResult<string[]>>;
  /** The current page with this exact title in the space, with its version number; body null when none. */
  findPage(spaceId: string, title: string): Promise<HttpResult<{ id: string; version: number } | null>>;
  createPage(spaceId: string, parentId: string | null, title: string, storage: string): Promise<HttpResult<{ id: string }>>;
  updatePage(pageId: string, title: string, storage: string, version: number, message: string): Promise<HttpResult<{ id: string }>>;
}

export interface SampleJira extends JiraClient {
  listProjects(): Promise<HttpResult<Array<{ id: string; key: string; name: string }>>>;
  transitions(issueKey: string): Promise<HttpResult<{ transitions: Array<{ id: string; to?: { statusCategory?: { key?: string } } }> }>>;
  transition(issueKey: string, transitionId: string): Promise<HttpResult<unknown>>;
}

export interface SampleAuditRecord {
  action: 'sample-data';
  at: string;
  who: string | null;
  set: string;
  target: { spaceId: string; projectKey: string };
  step: string;
  outcome: StepOutcome;
  /** Created or completed page ids / issue keys. */
  ids: string[];
}

export interface SamplePlatform {
  set: SampleSet;
  /** Issue type name for records (untranslated), e.g. "Task". */
  issueType: string;
  confluence: ConfluenceWriter;
  jira: SampleJira;
  audit(rec: SampleAuditRecord): Promise<void>;
  now(): Date;
  sleep(ms: number): Promise<void>;
}

const MAX_CONFLICTS = 3;
const CONFLICT_WAIT_MS = 700;

export interface SampleTarget {
  spaceId: string;
  projectKey: string;
}

export type StepOutcome = 'created' | 'completed' | 'skipped';

export interface StepResult {
  step: string;
  outcome: StepOutcome;
  pageId?: string;
  issueKey?: string;
  /** Set by the letter step: the page to open as a case. */
  letterPageId?: string;
}

class SampleError extends Error {}

const PROJECT_KEY = /^[A-Z][A-Z0-9_]{1,9}$/;
const SPACE_ID = /^\d+$/;

async function guarded<T>(fn: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await fn() };
  } catch (e) {
    if (e instanceof SampleError) return { ok: false, error: e.message };
    throw e;
  }
}

function must<T>(r: HttpResult<T>, what: string): T {
  if (r.status >= 400 || r.body === null) throw new SampleError(`${what} failed (status ${r.status}).`);
  return r.body;
}

/** null body means no such page, which is not an error. */
async function findPage(p: SamplePlatform, spaceId: string, title: string) {
  const r = await p.confluence.findPage(spaceId, title);
  if (r.status >= 400) throw new SampleError(`Looking up "${title}" failed (status ${r.status}).`);
  return r.body;
}

function checkTarget(t: SampleTarget): SampleTarget {
  const spaceId = String(t?.spaceId ?? '').trim();
  const projectKey = String(t?.projectKey ?? '').trim().toUpperCase();
  if (!SPACE_ID.test(spaceId)) throw new SampleError('Pick a Confluence space.');
  if (!PROJECT_KEY.test(projectKey)) throw new SampleError('Pick a Jira project.');
  return { spaceId, projectKey };
}

async function projectSummaries(p: SamplePlatform, projectKey: string) {
  const r = await p.jira.search(`project = "${projectKey}" ORDER BY key ASC`, ['summary', 'status'], 100);
  const issues = must(r, `Reading Jira project ${projectKey}`).issues ?? [];
  // Compare summaries in code: JQL `summary ~` is fuzzy and matched punctuation unreliably (caused duplicates once).
  return new Map(issues.map((i) => [i.fields.summary ?? '', { key: i.key, category: i.fields.status?.statusCategory?.key ?? '' }]));
}

/** Spaces and projects the person can see, for the pickers. */
export async function sampleTargets(p: SamplePlatform) {
  return guarded(async () => {
    const [spaces, projects] = await Promise.all([p.confluence.listSpaces(), p.jira.listProjects()]);
    return {
      setName: p.set.name,
      spaces: (spaces.body?.results ?? []).map((s) => ({ id: s.id, key: s.key, name: s.name })),
      projects: (projects.body ?? []).map((x) => ({ key: x.key, name: x.name })),
    };
  });
}

/** What would be created and what already exists. Writes nothing. */
export async function samplePlan(p: SamplePlatform, target: SampleTarget): Promise<Outcome<{ target: SampleTarget & { spaceKey: string }; steps: SampleStep[] }>> {
  return guarded(async () => {
    const t = checkTarget(target);
    const space = must(await p.confluence.getSpace(t.spaceId), 'Reading the Confluence space');
    must(await p.jira.issueTypes(t.projectKey), `Reading Jira project ${t.projectKey}`);
    const titles = must(await p.confluence.listPageTitles(t.spaceId), 'Listing pages in the space');
    const summaries = await projectSummaries(p, t.projectKey);
    return { target: { ...t, spaceKey: space.key }, steps: planSampleSteps(p.set, titles, summaries.keys()) };
  });
}

async function writeSop(p: SamplePlatform, t: SampleTarget, sop: SampleSop, who: string | null): Promise<Omit<StepResult, 'step'>> {
  let page = await findPage(p, t.spaceId, sop.title);
  let outcome: StepOutcome = 'skipped';
  if (!page) {
    const space = must(await p.confluence.getSpace(t.spaceId), 'Reading the Confluence space');
    const created = must(
      await p.confluence.createPage(t.spaceId, space.homepageId ?? null, sop.title, sopPageBody(sop, sop.revisions[0], who)),
      `Creating page "${sop.title}"`,
    );
    page = { id: created.id, version: 1 };
    outcome = 'created';
  }
  let todo = remainingRevisions(sop, page.version);
  const wrote = todo.length > 0;
  for (let conflicts = 0; todo.length; ) {
    const { pageVersion, revision } = todo[0];
    const r = await p.confluence.updatePage(page.id, sop.title, sopPageBody(sop, revision, who), pageVersion, revisionMessage(revision));
    if (r.status === 409 && conflicts < MAX_CONFLICTS) {
      // Seen live: Confluence answers 409 right after the previous update while it still reports the old version.
      // Wait, re-read the page version and continue from there; never write a revision twice.
      conflicts++;
      await p.sleep(CONFLICT_WAIT_MS * conflicts);
      const now = await findPage(p, t.spaceId, sop.title);
      if (!now) throw new SampleError(`Page "${sop.title}" disappeared while it was being written.`);
      todo = remainingRevisions(sop, now.version);
      continue;
    }
    must(r, `Adding version ${pageVersion} to "${sop.title}"`);
    todo = todo.slice(1);
  }
  if (outcome === 'skipped' && wrote) outcome = 'completed';
  return { outcome, pageId: page.id };
}

async function moveTo(p: SamplePlatform, key: string, current: string, rec: SampleRecord): Promise<boolean> {
  const want = statusCategoryFor(rec.state);
  if (!want || current === want) return false;
  const r = await p.jira.transitions(key);
  const tr = r.body?.transitions.find((x) => x.to?.statusCategory?.key === want);
  if (!tr) return false; // workflow has no such transition: leave the status, the description still has the facts
  const moved = await p.jira.transition(key, tr.id); // 204 No Content on success
  if (moved.status >= 400) throw new SampleError(`Moving ${key} failed (status ${moved.status}).`);
  return true;
}

async function writeRecord(p: SamplePlatform, t: SampleTarget, rec: SampleRecord): Promise<Omit<StepResult, 'step'>> {
  const existing = (await projectSummaries(p, t.projectKey)).get(rec.summary);
  if (existing) {
    const moved = await moveTo(p, existing.key, existing.category, rec);
    return { outcome: moved ? 'completed' : 'skipped', issueKey: existing.key };
  }
  const types = must(await p.jira.issueTypes(t.projectKey), `Reading Jira project ${t.projectKey}`);
  const type =
    types.find((x) => (x.untranslatedName ?? x.name) === p.issueType) ?? types.find((x) => (x.hierarchyLevel ?? 0) === 0);
  if (!type) throw new SampleError(`Project ${t.projectKey} has no suitable issue type.`);
  const created = must(await p.jira.createIssue(recordIssueFields(rec, t.projectKey, type.id)), `Creating "${rec.summary}"`);
  await moveTo(p, created.key, 'new', rec);
  return { outcome: 'created', issueKey: created.key };
}

async function writeLetter(p: SamplePlatform, t: SampleTarget): Promise<Omit<StepResult, 'step'>> {
  const { letter } = p.set;
  const found = await findPage(p, t.spaceId, letter.title);
  if (found) return { outcome: 'skipped', pageId: found.id, letterPageId: found.id };
  const space = must(await p.confluence.getSpace(t.spaceId), 'Reading the Confluence space');
  const created = must(await p.confluence.createPage(t.spaceId, space.homepageId ?? null, letter.title, letterPageBody(letter)), 'Creating the letter page');
  return { outcome: 'created', pageId: created.id, letterPageId: created.id };
}

/** Runs one step of the plan as the user. Call only after the person confirmed the plan. */
export async function runSampleStep(p: SamplePlatform, target: SampleTarget, stepId: string, who: string | null): Promise<Outcome<StepResult>> {
  return guarded(async () => {
    const item = sampleItem(p.set, String(stepId));
    if (!item) throw new SampleError(`Unknown sample step: ${stepId}`);
    const t = checkTarget(target);
    const r =
      item.kind === 'sop' ? await writeSop(p, t, item.sop, who) : item.kind === 'record' ? await writeRecord(p, t, item.record) : await writeLetter(p, t);
    const ids = [r.pageId, r.issueKey].filter((x): x is string => !!x);
    if (r.outcome !== 'skipped') {
      await p.audit({ action: 'sample-data', at: p.now().toISOString(), who, set: p.set.id, target: t, step: stepId, outcome: r.outcome, ids });
    }
    return { step: stepId, ...r };
  });
}
