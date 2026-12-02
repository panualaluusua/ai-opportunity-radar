// Workflow for slices 2–5 on top of pure core + transport interfaces. No Forge imports: the Forge layer injects
// asUser clients, KVS store and clock; scripts can inject Basic-auth clients for live checks.

import {
  approveCommitments, approvePart, CaseRuleError, commitmentIssueFields, commitmentsToCreate, editCommitment,
  editSection, newCase, recordCreated, rereadLetter, setDraft, setEvidence, setReceivedOn, type ResponseCase,
} from '../core/case';
import { buildDraft, type Citation } from '../core/draft';
import { buildEvidenceMap, eventDateFrom, type IssueRecord, type SopEvidenceInput } from '../core/evidence';
import { resolveVersion } from '../core/sopVersion';
import { adfToText, storageToText } from '../core/text';
import { loadSopPages, type ConfluenceReader, type HttpResult, type RevisionCache } from '../confluence/sopSource';
import { getRulePack, DEFAULT_RULE_PACK } from '../rulepacks';

export interface JiraIssueJson {
  key: string;
  fields: {
    summary?: string;
    labels?: string[];
    status?: { name?: string; statusCategory?: { key?: string } };
    description?: unknown;
    created?: string;
  };
}

export interface JiraClient {
  search(jql: string, fields: string[], maxResults: number): Promise<HttpResult<{ issues: JiraIssueJson[] }>>;
  issueTypes(projectKey: string): Promise<HttpResult<Array<{ id: string; name: string; untranslatedName?: string; hierarchyLevel?: number }>>>;
  createIssue(fields: Record<string, unknown>): Promise<HttpResult<{ key: string }>>;
}

export interface CaseStore {
  get(id: string): Promise<ResponseCase | undefined>;
  put(c: ResponseCase): Promise<void>;
  list(): Promise<Array<{ id: string; title: string; createdAt: string; reference: string | null }>>;
}

export interface Platform {
  confluence: ConfluenceReader;
  jira: JiraClient;
  store: CaseStore;
  cache: RevisionCache;
  now: () => Date;
  /** Jira projects searched for quality records when neither the request nor the case names any. */
  recordProjects?: string[];
}

export type Outcome<T> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T>(value: T): Outcome<T> => ({ ok: true, value });
const fail = (error: string): Outcome<never> => ({ ok: false, error });

const MAX_SOPS = 6;
const MAX_ISSUES = 40;

const q = (s: string) => s.replace(/["\\]/g, '');

export function sopSearchCql(keywords: string[]): string {
  const terms = keywords.map((k) => `text ~ "\\"${q(k)}\\""`).join(' OR ');
  return `type=page AND title ~ "SOP" AND (${terms})`;
}

export function issueSearchJql(keywords: string[], labels: string[], projects: string[] = []): string {
  const parts = keywords.map((k) => `text ~ "\\"${q(k)}\\""`);
  if (labels.length) parts.push(`labels in (${labels.map((l) => `"${q(l)}"`).join(', ')})`);
  const scope = projects.length ? `project in (${projects.map((k) => `"${k}"`).join(', ')}) AND ` : '';
  return `${scope}(${parts.join(' OR ')}) ORDER BY updated DESC`;
}

const PROJECT_KEY = /^[A-Z][A-Z0-9_]{1,9}$/;

/**
 * Jira projects that hold the quality records: the request (comma-separated or list), else the case's earlier
 * choice, else the default. Only valid project keys are kept, and an invalid request never widens the scope.
 */
export function recordProjects(requested: unknown, fromCase: string[] | undefined, fallback: string[]): string[] {
  const raw = Array.isArray(requested) ? requested.map(String) : typeof requested === 'string' ? requested.split(',') : [];
  const keys = [...new Set(raw.map((k) => k.trim().toUpperCase()).filter((k) => PROJECT_KEY.test(k)))];
  if (keys.length) return keys;
  return fromCase?.length ? fromCase : fallback;
}

function siteFromBase(base: string): string {
  return base.replace(/\/wiki\/?$/, '');
}

async function loadCase(p: Platform, id: string): Promise<ResponseCase> {
  const c = await p.store.get(id);
  if (!c) throw new CaseRuleError(`No case for page ${id}. Open the letter first.`);
  return c;
}

async function guarded<T>(fn: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return ok(await fn());
  } catch (e) {
    if (e instanceof CaseRuleError) return fail(e.message);
    throw e;
  }
}

/** Slice 2: read the letter page as the user, split it into observations, store the case. */
export async function openCase(
  p: Platform,
  pageId: string,
  who: string | null,
  opts: { refresh?: boolean; rulePack?: string; recordProjects?: unknown } = {},
): Promise<Outcome<ResponseCase>> {
  const existing = await p.store.get(pageId);
  // Sample data: the person picked the Jira project the records went to, so the case searches there.
  const projects = (c: ResponseCase) =>
    opts.recordProjects === undefined ? c.recordProjects : recordProjects(opts.recordProjects, c.recordProjects, []);
  if (existing && !opts.refresh) {
    const wanted = projects(existing);
    if (!wanted?.length || wanted.join() === existing.recordProjects?.join()) return ok(existing);
    existing.recordProjects = wanted;
    return guarded(async () => {
      await p.store.put(existing);
      return existing;
    });
  }

  const page = await p.confluence.getPage(pageId);
  if ([401, 403, 404].includes(page.status) || !page.body) {
    return fail('You do not have permission to read this page, or it does not exist.');
  }
  const pack = getRulePack(opts.rulePack ?? existing?.rulePack ?? DEFAULT_RULE_PACK);
  const letter = pack.parseLetter(storageToText(page.body.body?.storage?.value ?? ''));
  const base = page.body._links?.base ?? '';
  const source: Citation = {
    id: `page:${pageId}`,
    label: `${page.body.title} (v${page.body.version.number})`,
    url: `${base}/pages/viewpage.action?pageId=${pageId}&pageVersion=${page.body.version.number}`,
    confluenceVersion: page.body.version.number,
  };
  const at = p.now().toISOString();
  const fresh = newCase(pageId, pack.id, source, letter, who, at);
  fresh.siteUrl = siteFromBase(base);
  fresh.title = page.body.title;
  return guarded(async () => {
    const c = existing ? rereadLetter(existing, fresh, who, at) : fresh;
    const wanted = projects(c);
    if (wanted?.length) c.recordProjects = wanted;
    await p.store.put(c);
    return c;
  });
}

async function findSops(p: Platform, keywords: string[], findingDate: string, today: string): Promise<SopEvidenceInput[]> {
  const res = await p.confluence.searchPages(sopSearchCql(keywords));
  if (res.status >= 400 || !res.body) return [];
  const ids = [
    ...new Set(
      res.body.results
        .map((h) => h.content?.title?.match(/\bSOP-\d+\b/i)?.[0]?.toUpperCase())
        .filter((x): x is string => !!x),
    ),
  ].slice(0, MAX_SOPS);

  const out: SopEvidenceInput[] = [];
  for (const sopId of ids) {
    const loaded = await loadSopPages(p.confluence, sopId, p.cache);
    if (loaded.kind !== 'ok') continue;
    const title = loaded.pages[0]?.title ?? sopId;
    out.push({
      sopId,
      title,
      atFinding: resolveVersion({ sopId, date: findingDate, pages: loaded.pages, baseUrl: loaded.baseUrl }),
      current: resolveVersion({ sopId, date: today, pages: loaded.pages, baseUrl: loaded.baseUrl }),
    });
  }
  return out;
}

async function findIssues(
  p: Platform,
  keywords: string[],
  labels: string[],
  projects: string[],
  site: string,
): Promise<IssueRecord[]> {
  const res = await p.jira.search(
    issueSearchJql(keywords, labels, projects),
    ['summary', 'labels', 'status', 'description', 'created'],
    MAX_ISSUES,
  );
  if (res.status >= 400 || !res.body) return [];
  return res.body.issues.map((i) => {
    const text = adfToText(i.fields.description);
    return {
      key: i.key,
      summary: i.fields.summary ?? '',
      labels: i.fields.labels ?? [],
      statusName: i.fields.status?.name ?? '',
      statusCategory: i.fields.status?.statusCategory?.key ?? '',
      text,
      eventDate: eventDateFrom(text, i.fields.created ?? null),
      url: `${site}/browse/${i.key}`,
    };
  });
}

/** Slice 3: evidence for one observation (or all when observation is omitted). */
export async function gatherEvidence(
  p: Platform,
  caseId: string,
  who: string | null,
  observation?: number,
  projects?: unknown,
): Promise<Outcome<ResponseCase>> {
  return guarded(async () => {
    const c = await loadCase(p, caseId);
    c.recordProjects = recordProjects(projects, c.recordProjects, p.recordProjects ?? []);
    const pack = getRulePack(c.rulePack);
    const findingDate = pack.findingDate(c.letter);
    if (!findingDate) throw new CaseRuleError('The letter has no inspection or letter date, so procedure versions cannot be dated.');
    const today = p.now().toISOString().slice(0, 10);
    const site = c.siteUrl ?? '';
    const targets = c.letter.observations.filter((o) => observation === undefined || o.number === observation);
    if (targets.length === 0) throw new CaseRuleError(`Observation ${observation} is not in this letter.`);
    for (const o of targets) {
      const profile = pack.evidenceProfile(o.findingType);
      const labels = [...new Set(profile.required.flatMap((r) => r.issueLabels ?? []))];
      const [sops, issues] = await Promise.all([
        findSops(p, profile.sopKeywords, findingDate, today),
        findIssues(p, profile.issueKeywords, labels, c.recordProjects, site),
      ]);
      setEvidence(c, buildEvidenceMap({ observation: o, profile, findingDate, sops, issues }), who, p.now().toISOString());
    }
    await p.store.put(c);
    return c;
  });
}

/** Slice 4: build the draft from stored evidence. */
export async function draftResponse(p: Platform, caseId: string, who: string | null): Promise<Outcome<ResponseCase>> {
  return guarded(async () => {
    const c = await loadCase(p, caseId);
    const pack = getRulePack(c.rulePack);
    const missing = c.letter.observations.filter((o) => !c.evidence[o.number]).map((o) => o.number);
    if (missing.length) throw new CaseRuleError(`Gather evidence first for observation(s) ${missing.join(', ')}.`);
    setDraft(c, buildDraft(pack, c.letter, c.evidence, c.letterSource, c.receivedOn), who, p.now().toISOString());
    await p.store.put(c);
    return c;
  });
}

export async function updateSection(p: Platform, caseId: string, part: string, key: string, text: string, who: string | null) {
  return guarded(async () => {
    const c = await loadCase(p, caseId);
    editSection(c, part, key, text, who, p.now().toISOString());
    await p.store.put(c);
    return c;
  });
}

export async function approve(p: Platform, caseId: string, part: string, who: string | null) {
  return guarded(async () => {
    const c = await loadCase(p, caseId);
    approvePart(c, part, who, p.now().toISOString());
    await p.store.put(c);
    return c;
  });
}

/** Records (or clears, with null/empty) the day the letter was received; moves the response clock. */
export async function setReceived(p: Platform, caseId: string, date: unknown, who: string | null) {
  return guarded(async () => {
    const c = await loadCase(p, caseId);
    const d = typeof date === 'string' && date.trim() ? date.trim() : null;
    setReceivedOn(c, getRulePack(c.rulePack), d, who, p.now().toISOString());
    await p.store.put(c);
    return c;
  });
}

export async function updateCommitment(p: Platform, caseId: string, id: string, patch: { text?: string; dueDate?: string }, who: string | null) {
  return guarded(async () => {
    const c = await loadCase(p, caseId);
    editCommitment(c, id, patch, who, p.now().toISOString());
    await p.store.put(c);
    return c;
  });
}

export async function approveCommitmentIds(p: Platform, caseId: string, ids: string[], who: string | null) {
  return guarded(async () => {
    const c = await loadCase(p, caseId);
    approveCommitments(c, ids, who, p.now().toISOString());
    await p.store.put(c);
    return c;
  });
}

export interface CreateReport {
  created: Array<{ id: string; key: string }>;
  failed: Array<{ id: string; error: string }>;
  skipped: string[];
}

/** Slice 5: create Jira tasks for approved commitments only. Idempotent per commitment. */
export async function createCommitmentTasks(
  p: Platform,
  caseId: string,
  projectKey: string,
  who: string | null,
): Promise<Outcome<{ report: CreateReport; case: ResponseCase }>> {
  return guarded(async () => {
    const c = await loadCase(p, caseId);
    const pack = getRulePack(c.rulePack);
    const todo = commitmentsToCreate(c);
    const report: CreateReport = {
      created: [],
      failed: [],
      skipped: (c.draft?.commitments ?? []).filter((k) => k.status === 'proposed').map((k) => k.id),
    };
    if (todo.length === 0) return { report, case: c };

    const types = await p.jira.issueTypes(projectKey);
    if (types.status >= 400 || !types.body) throw new CaseRuleError(`Cannot read project ${projectKey} (status ${types.status}).`);
    const type =
      types.body.find((t) => (t.untranslatedName ?? t.name) === pack.commitmentIssueType) ??
      types.body.find((t) => (t.hierarchyLevel ?? 0) === 0);
    if (!type) throw new CaseRuleError(`Project ${projectKey} has no suitable issue type.`);

    for (const k of todo) {
      const res = await p.jira.createIssue(commitmentIssueFields(c, k, projectKey, type.id));
      if (res.status < 300 && res.body?.key) {
        recordCreated(c, k.id, res.body.key, who, p.now().toISOString());
        report.created.push({ id: k.id, key: res.body.key });
      } else {
        report.failed.push({ id: k.id, error: `Jira returned ${res.status}` });
      }
      await p.store.put(c); // save after each write so a retry never duplicates
    }
    return { report, case: c };
  });
}
