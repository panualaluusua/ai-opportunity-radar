// Forge runtime adapters: asUser Jira client, KVS case store, revision cache. Constitution rule 2: every product call
// runs as the user. Rule 4: nothing here logs page or issue bodies.
import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import type { ResponseCase } from '../core/case';
import { forgeReader } from '../confluence/forgeReader';
import { kvsRevisionCache } from '../audit/log';
import type { CaseStore, JiraClient, Platform } from '../service/caseService';

async function result<T>(res: { status: number; json: () => Promise<unknown> }) {
  if (res.status >= 400) return { status: res.status, body: null };
  return { status: res.status, body: (await res.json()) as T };
}

export const forgeJira: JiraClient = {
  async search(jql, fields, maxResults) {
    const res = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ jql, fields, maxResults }),
    });
    return result(res);
  },
  async issueTypes(projectKey) {
    const p = await api.asUser().requestJira(route`/rest/api/3/project/${projectKey}`, { headers: { Accept: 'application/json' } });
    if (p.status >= 400) return { status: p.status, body: null };
    const { id } = (await p.json()) as { id: string };
    const res = await api
      .asUser()
      .requestJira(route`/rest/api/3/issuetype/project?projectId=${id}`, { headers: { Accept: 'application/json' } });
    return result(res);
  },
  async createIssue(fields) {
    const res = await api.asUser().requestJira(route`/rest/api/3/issue`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields }),
    });
    return result(res);
  },
};

const INDEX_KEY = 'case-index';
type IndexEntry = { id: string; title: string; createdAt: string; reference: string | null };

export const kvsCaseStore: CaseStore = {
  async get(id) {
    return (await kvs.get<ResponseCase>(`case:${id}`)) ?? undefined;
  },
  async put(c) {
    await kvs.set(`case:${c.id}`, c);
    const index = (await kvs.get<IndexEntry[]>(INDEX_KEY)) ?? [];
    if (!index.some((e) => e.id === c.id)) {
      index.unshift({ id: c.id, title: c.title ?? c.letterSource.label, createdAt: c.createdAt, reference: c.letter.reference });
      await kvs.set(INDEX_KEY, index.slice(0, 50));
    }
  },
  async list() {
    return (await kvs.get<IndexEntry[]>(INDEX_KEY)) ?? [];
  },
};

export function forgePlatform(): Platform {
  return { confluence: forgeReader, jira: forgeJira, store: kvsCaseStore, cache: kvsRevisionCache, now: () => new Date(), recordProjects: ['QE'] };
}
