// Forge adapters for loading sample data (slice 6). Every call runs as the user (constitution rule 2), so the
// person can only write where their own permissions allow. Nothing here logs page or issue bodies (rule 4).
import api, { route } from '@forge/api';
import { appendSampleAudit } from '../audit/log';
import { getRulePack } from '../rulepacks';
import type { HttpResult } from '../confluence/sopSource';
import type { ConfluenceWriter, SampleJira, SamplePlatform, SpaceInfo } from '../service/sampleService';
import { forgeJira } from './forgePlatform';

const JSON_HEADERS = { Accept: 'application/json', 'Content-Type': 'application/json' };

async function result<T>(res: { status: number; json: () => Promise<unknown> }): Promise<HttpResult<T>> {
  if (res.status >= 400) return { status: res.status, body: null };
  if (res.status === 204) return { status: res.status, body: null };
  return { status: res.status, body: (await res.json()) as T };
}

const confluence = (path: ReturnType<typeof route>, init: RequestInit = {}) =>
  api.asUser().requestConfluence(path, { headers: JSON_HEADERS, ...init } as never);

type PageList = { results: Array<{ id: string; title: string; version?: { number?: number } }>; _links?: { next?: string } };

const cursorOf = (next?: string) => (next ? new URLSearchParams(next.split('?')[1] ?? '').get('cursor') : null);

export const forgeConfluenceWriter: ConfluenceWriter = {
  async listSpaces() {
    const r = await result<{ results: SpaceInfo[] }>(await confluence(route`/wiki/api/v2/spaces?limit=100&status=current`));
    if (r.body) r.body.results.sort((a, b) => a.name.localeCompare(b.name));
    return r;
  },
  async getSpace(spaceId) {
    return result<SpaceInfo>(await confluence(route`/wiki/api/v2/spaces/${spaceId}`));
  },
  async listPageTitles(spaceId) {
    const titles: string[] = [];
    let cursor: string | null = null;
    for (let i = 0; i < 4; i++) {
      const res = cursor
        ? await confluence(route`/wiki/api/v2/spaces/${spaceId}/pages?status=current&limit=250&cursor=${cursor}`)
        : await confluence(route`/wiki/api/v2/spaces/${spaceId}/pages?status=current&limit=250`);
      const r = await result<PageList>(res);
      if (!r.body) return { status: r.status, body: null };
      titles.push(...r.body.results.map((x) => x.title));
      cursor = cursorOf(r.body._links?.next);
      if (!cursor) break;
    }
    return { status: 200, body: titles };
  },
  async findPage(spaceId, title) {
    const r = await result<PageList>(await confluence(route`/wiki/api/v2/spaces/${spaceId}/pages?status=current&title=${title}`));
    if (!r.body) return { status: r.status, body: null };
    const hit = r.body.results.find((x) => x.title === title);
    if (!hit) return { status: 200, body: null };
    let version = hit.version?.number;
    if (version === undefined) {
      const page = await result<{ version: { number: number } }>(await confluence(route`/wiki/api/v2/pages/${hit.id}`));
      if (!page.body) return { status: page.status, body: null };
      version = page.body.version.number;
    }
    return { status: 200, body: { id: hit.id, version } };
  },
  async createPage(spaceId, parentId, title, storage) {
    const res = await confluence(route`/wiki/api/v2/pages`, {
      method: 'POST',
      body: JSON.stringify({
        spaceId, status: 'current', title, ...(parentId ? { parentId } : {}), body: { representation: 'storage', value: storage },
      }),
    });
    return result<{ id: string }>(res);
  },
  async updatePage(pageId, title, storage, version, message) {
    const res = await confluence(route`/wiki/api/v2/pages/${pageId}`, {
      method: 'PUT',
      body: JSON.stringify({ id: pageId, status: 'current', title, body: { representation: 'storage', value: storage }, version: { number: version, message } }),
    });
    return result<{ id: string }>(res);
  },
};

const jira = (path: ReturnType<typeof route>, init: RequestInit = {}) =>
  api.asUser().requestJira(path, { headers: JSON_HEADERS, ...init } as never);

export const forgeSampleJira: SampleJira = {
  ...forgeJira,
  async listProjects() {
    // action=create: only projects where the user may create issues.
    const r = await result<{ values: Array<{ id: string; key: string; name: string }> }>(
      await jira(route`/rest/api/3/project/search?action=create&maxResults=100&orderBy=name`),
    );
    return { status: r.status, body: r.body?.values ?? null };
  },
  async transitions(issueKey) {
    return result(await jira(route`/rest/api/3/issue/${issueKey}/transitions`));
  },
  async transition(issueKey, transitionId) {
    return result(await jira(route`/rest/api/3/issue/${issueKey}/transitions`, { method: 'POST', body: JSON.stringify({ transition: { id: transitionId } }) }));
  },
};

export function forgeSamplePlatform(): SamplePlatform | null {
  const pack = getRulePack();
  if (!pack.sampleData) return null;
  return {
    set: pack.sampleData,
    issueType: pack.commitmentIssueType,
    confluence: forgeConfluenceWriter,
    jira: forgeSampleJira,
    audit: (rec) => appendSampleAudit(rec),
    now: () => new Date(),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  };
}
