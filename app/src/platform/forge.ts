// Forge implementations of the service ports. Rule 2: every Jira and Confluence call runs as the user
// (api.asUser()); the consumer runs as the user who started the run. Rule 4: nothing here logs ticket or page bodies.
import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { Queue } from '@forge/events';
import { businessPack } from '../packs/business';
import type { AuditEvent } from '../core/portfolio';
import type { ConfluencePort, Env, HttpResult, JiraPort, JiraProject, SearchPage, SpaceInfo, Store } from '../service/ports';

export const MINING_QUEUE = 'radar-mining';
const JSON_HEADERS = { Accept: 'application/json', 'Content-Type': 'application/json' };

async function result<T>(res: { status: number; text: () => Promise<string> }): Promise<HttpResult<T>> {
  if (res.status >= 400 || res.status === 204) return { status: res.status, body: null };
  // Some writes (e.g. POST /issueLink) answer 201 with an empty body: treat that as success with an empty object.
  const text = await res.text();
  return { status: res.status, body: (text ? JSON.parse(text) : {}) as T };
}

const jira = (path: ReturnType<typeof route>, init: RequestInit = {}) => api.asUser().requestJira(path, { headers: JSON_HEADERS, ...init } as never);
const confluenceReq = (path: ReturnType<typeof route>, init: RequestInit = {}) =>
  api.asUser().requestConfluence(path, { headers: JSON_HEADERS, ...init } as never);

export const forgeJira: JiraPort = {
  async search(jql, fields, maxResults, nextPageToken, expand) {
    const res = await jira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      body: JSON.stringify({ jql, fields, maxResults, ...(nextPageToken ? { nextPageToken } : {}), ...(expand ? { expand } : {}) }),
    });
    return result<SearchPage>(res);
  },
  async statusCategories() {
    const r = await result<Array<{ id: string; statusCategory?: { key?: string } }>>(await jira(route`/rest/api/3/status`));
    if (!r.body) return { status: r.status, body: null };
    return { status: 200, body: Object.fromEntries(r.body.map((s) => [s.id, s.statusCategory?.key ?? ''])) };
  },
  async linkIssues(fromKey, toKey) {
    return result(
      await jira(route`/rest/api/3/issueLink`, {
        method: 'POST',
        body: JSON.stringify({ type: { name: 'Relates' }, outwardIssue: { key: toKey }, inwardIssue: { key: fromKey } }),
      }),
    );
  },
  async listProjects() {
    const out: JiraProject[] = [];
    for (let startAt = 0; startAt < 500; startAt += 100) {
      const r = await result<{ values: JiraProject[]; isLast?: boolean }>(
        await jira(route`/rest/api/3/project/search?maxResults=100&startAt=${startAt}&orderBy=name`),
      );
      if (!r.body) return { status: r.status, body: null };
      out.push(...r.body.values.map((p) => ({ id: p.id, key: p.key, name: p.name })));
      if (r.body.isLast !== false) break;
    }
    return { status: 200, body: out };
  },
  async issueTypes(projectKey) {
    const p = await result<{ id: string }>(await jira(route`/rest/api/3/project/${projectKey}`));
    if (!p.body) return { status: p.status, body: null };
    return result(await jira(route`/rest/api/3/issuetype/project?projectId=${p.body.id}`));
  },
  async createIssue(fields) {
    return result(await jira(route`/rest/api/3/issue`, { method: 'POST', body: JSON.stringify({ fields }) }));
  },
  async addWorklog(issueKey, body) {
    return result(await jira(route`/rest/api/3/issue/${issueKey}/worklog?notifyUsers=false`, { method: 'POST', body: JSON.stringify(body) }));
  },
  async transitions(issueKey) {
    return result(await jira(route`/rest/api/3/issue/${issueKey}/transitions`));
  },
  async transition(issueKey, transitionId) {
    return result(await jira(route`/rest/api/3/issue/${issueKey}/transitions`, { method: 'POST', body: JSON.stringify({ transition: { id: transitionId } }) }));
  },
  async createProject(key, name) {
    let step = 'myself';
    try {
      const me = await result<{ accountId: string }>(await jira(route`/rest/api/3/myself`));
      if (!me.body) return { status: me.status, body: null };
      step = 'create';
      return await createProjectAs(key, name, me.body.accountId);
    } catch (e) {
      const name = String((e as Error)?.name ?? e);
      console.error(JSON.stringify({ action: 'create-project', step, error: name }));
      // Seen live 3 Dec 2026: creating a project as the user ends in NEEDS_AUTHENTICATION_ERR even after consent,
      // and rethrowing makes Forge ask for consent again in a loop. Report "not allowed" so the person creates the
      // project in Jira instead.
      if (/NEEDS_AUTHENTICATION/.test(name)) return { status: 403, body: null };
      throw e;
    }
  },
};

async function createProjectAs(key: string, name: string, leadAccountId: string): Promise<HttpResult<{ id: number | string; key: string }>> {
  {
    return result(
      await jira(route`/rest/api/3/project`, {
        method: 'POST',
        body: JSON.stringify({
          key, name, leadAccountId, projectTypeKey: 'business',
          projectTemplateKey: 'com.atlassian.jira-core-project-templates:jira-core-simplified-task-tracking',
        }),
      }),
    );
  }
}

type PageList = { results: Array<{ id: string; title: string; version?: { number?: number } }> };

export const forgeConfluence: ConfluencePort = {
  async listSpaces() {
    const r = await result<{ results: SpaceInfo[] }>(await confluenceReq(route`/wiki/api/v2/spaces?limit=100&status=current`));
    if (r.body) r.body.results.sort((a, b) => a.name.localeCompare(b.name));
    return r;
  },
  async getSpace(spaceId) {
    return result<SpaceInfo>(await confluenceReq(route`/wiki/api/v2/spaces/${spaceId}`));
  },
  async pageExists(pageId) {
    const r = await confluenceReq(route`/wiki/api/v2/pages/${pageId}`);
    if (r.status >= 400) return false;
    const body = (await r.json()) as { status?: string };
    return body.status === 'current';
  },
  async findPage(spaceId, title) {
    const r = await result<PageList>(await confluenceReq(route`/wiki/api/v2/spaces/${spaceId}/pages?status=current&title=${title}`));
    if (!r.body) return { status: r.status, body: null };
    const hit = r.body.results.find((x) => x.title === title);
    if (!hit) return { status: 200, body: null };
    let version = hit.version?.number;
    if (version === undefined) {
      const page = await result<{ version: { number: number } }>(await confluenceReq(route`/wiki/api/v2/pages/${hit.id}`));
      if (!page.body) return { status: page.status, body: null };
      version = page.body.version.number;
    }
    return { status: 200, body: { id: hit.id, version } };
  },
  async createPage(spaceId, parentId, title, storage) {
    return result(
      await confluenceReq(route`/wiki/api/v2/pages`, {
        method: 'POST',
        body: JSON.stringify({ spaceId, status: 'current', title, ...(parentId ? { parentId } : {}), body: { representation: 'storage', value: storage } }),
      }),
    );
  },
  async updatePage(pageId, title, storage, version, message) {
    return result(
      await confluenceReq(route`/wiki/api/v2/pages/${pageId}`, {
        method: 'PUT',
        body: JSON.stringify({ id: pageId, status: 'current', title, body: { representation: 'storage', value: storage }, version: { number: version, message } }),
      }),
    );
  },
};

export const kvsStore: Store = {
  async get<T>(key: string) {
    return ((await kvs.get(key)) as T | null | undefined) ?? undefined;
  },
  async set(key, value) {
    await kvs.set(key, value as never);
  },
  async delete(key) {
    await kvs.delete(key);
  },
};

export async function appendAudit(ev: AuditEvent): Promise<void> {
  await kvs.set(`audit:${ev.at}:${Math.random().toString(36).slice(2, 8)}`, ev as never);
}

let site: string | null = null;
async function siteUrl(): Promise<string> {
  if (site) return site;
  const r = await result<{ baseUrl: string }>(await jira(route`/rest/api/3/serverInfo`));
  site = r.body?.baseUrl ?? '';
  return site;
}

const queue = new Queue({ key: MINING_QUEUE });

/** Whether Confluence is reachable for this app on this site (optional product, see specs/00-spike/plan.md). */
async function confluenceAvailable(): Promise<boolean> {
  try {
    const r = await confluenceReq(route`/wiki/api/v2/spaces?limit=1`);
    return r.status < 400;
  } catch {
    return false;
  }
}

export async function forgeEnv(opts: { checkConfluence?: boolean } = {}): Promise<Env> {
  const cf = !opts.checkConfluence || (await confluenceAvailable()) ? forgeConfluence : null;
  return {
    store: kvsStore,
    jira: forgeJira,
    confluence: cf,
    queue: { push: async (body) => (await queue.push({ body })).jobId },
    pack: businessPack,
    audit: appendAudit,
    now: () => new Date(),
    siteUrl,
    budgetMs: 780_000, // consumer timeoutSeconds is 900
  };
}

/** Plain text of a few tickets, for the agent to summarise exceptions (asUser: only what the person can see). */
export async function ticketTexts(keys: string[]): Promise<HttpResult<SearchPage>> {
  const safe = keys.filter((k) => /^[A-Z][A-Z0-9_]+-\d+$/.test(k)).slice(0, 12);
  if (!safe.length) return { status: 200, body: { issues: [] } };
  return forgeJira.search(`key in (${safe.join(',')}) ORDER BY key ASC`, ['summary', 'description', 'status', 'project', 'created'], safe.length);
}
