// Ports the services depend on. The Forge layer (src/platform) implements them with api.asUser(), KVS and the async
// events queue; tests and the local UI preview implement them with in-memory fakes. No Forge imports here.
import type { JiraIssue } from '../core/mining';
import { PortfolioRuleError, type AuditEvent } from '../core/portfolio';
import type { TaxonomyPack } from '../core/pack';

export interface HttpResult<T> {
  status: number;
  body: T | null;
}

export interface Store {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface SearchPage {
  issues: JiraIssue[];
  nextPageToken?: string;
  isLast?: boolean;
}

export interface JiraProject {
  id: string;
  key: string;
  name: string;
}

export interface JiraPort {
  /** POST /rest/api/3/search/jql (token paging). */
  search(jql: string, fields: string[], maxResults: number, nextPageToken?: string, expand?: string): Promise<HttpResult<SearchPage>>;
  /** Status id → status category key, for reading status history without status names. */
  statusCategories(): Promise<HttpResult<Record<string, string>>>;
  /** Links two issues with the "Relates" link type. */
  linkIssues(fromKey: string, toKey: string): Promise<HttpResult<unknown>>;
  /** Projects the user can browse. */
  listProjects(): Promise<HttpResult<JiraProject[]>>;
  issueTypes(projectKey: string): Promise<HttpResult<Array<{ id: string; name: string; untranslatedName?: string; hierarchyLevel?: number }>>>;
  createIssue(fields: Record<string, unknown>): Promise<HttpResult<{ id: string; key: string }>>;
  addWorklog(issueKey: string, body: { started: string; timeSpentSeconds: number }): Promise<HttpResult<unknown>>;
  transitions(issueKey: string): Promise<HttpResult<{ transitions: Array<{ id: string; to?: { statusCategory?: { key?: string } } }> }>>;
  transition(issueKey: string, transitionId: string): Promise<HttpResult<unknown>>;
  /** Creates a business project led by the current user (needs Jira admin rights). */
  createProject(key: string, name: string): Promise<HttpResult<{ id: number | string; key: string }>>;
}

export interface SpaceInfo {
  id: string;
  key: string;
  name: string;
  homepageId?: string | null;
}

export interface ConfluencePort {
  listSpaces(): Promise<HttpResult<{ results: SpaceInfo[] }>>;
  getSpace(spaceId: string): Promise<HttpResult<SpaceInfo>>;
  /** Whether a page with this id is still current (deleted or trashed pages are not). */
  pageExists(pageId: string): Promise<boolean>;
  findPage(spaceId: string, title: string): Promise<HttpResult<{ id: string; version: number } | null>>;
  createPage(spaceId: string, parentId: string | null, title: string, storage: string): Promise<HttpResult<{ id: string }>>;
  updatePage(pageId: string, title: string, storage: string, version: number, message: string): Promise<HttpResult<{ id: string }>>;
}

export interface QueuePort {
  push(body: Record<string, unknown>): Promise<string>;
}

export interface Env {
  store: Store;
  jira: JiraPort;
  /** null when Confluence is not installed for the app on this site. */
  confluence: ConfluencePort | null;
  queue: QueuePort;
  pack: TaxonomyPack;
  audit(ev: AuditEvent): Promise<void>;
  now(): Date;
  siteUrl(): Promise<string>;
  /** Time budget for one background run in ms (the consumer's timeoutSeconds minus a safety margin). */
  budgetMs: number;
}

export type Outcome<T> = { ok: true; value: T } | { ok: false; error: string };

export class ServiceError extends Error {}

export async function guarded<T>(fn: () => Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await fn() };
  } catch (e) {
    if (e instanceof ServiceError || e instanceof PortfolioRuleError) return { ok: false, error: e.message };
    throw e;
  }
}

export function must<T>(r: HttpResult<T>, what: string): T {
  if (r.status >= 400 || r.body === null) throw new ServiceError(`${what} failed (status ${r.status}).`);
  return r.body;
}
