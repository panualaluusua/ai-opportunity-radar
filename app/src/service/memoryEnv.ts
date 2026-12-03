// In-memory implementation of the ports for unit tests and the local UI preview (vite --mode mock).
// Behaves like the Forge layer where it matters: token paging, status categories, page versions.
import type { JiraIssue } from '../core/mining';
import { MEMORY_STATUS, MEMORY_STATUS_CATEGORIES } from '../core/sampleData';
import type { AuditEvent } from '../core/portfolio';
import type { TaxonomyPack } from '../core/pack';
import type { ConfluencePort, Env, JiraPort, JiraProject, QueuePort, Store } from './ports';

export interface MemoryWorld {
  projects: JiraProject[];
  issues: JiraIssue[];
  worklogs: Array<{ key: string; started: string; timeSpentSeconds: number }>;
  pages: Array<{ id: string; spaceId: string; parentId: string | null; title: string; body: string; version: number }>;
  spaces: Array<{ id: string; key: string; name: string; homepageId: string }>;
  kv: Map<string, unknown>;
  queued: Array<Record<string, unknown>>;
  audit: AuditEvent[];
  calls: string[];
  canCreateProjects: boolean;
}

export function memoryWorld(partial: Partial<MemoryWorld> = {}): MemoryWorld {
  return {
    projects: [], issues: [], worklogs: [], pages: [], spaces: [{ id: '1001', key: 'RAD', name: 'Radar demo', homepageId: '1' }],
    kv: new Map(), queued: [], audit: [], calls: [], canCreateProjects: true, ...partial,
  };
}

const clone = <T>(x: T): T => (x === undefined ? x : JSON.parse(JSON.stringify(x)));

export function memoryStore(w: MemoryWorld): Store {
  return {
    async get<T>(k: string) {
      return clone(w.kv.get(k)) as T | undefined;
    },
    async set(k, v) {
      w.kv.set(k, clone(v));
    },
    async delete(k) {
      w.kv.delete(k);
    },
  };
}

/** Very small JQL subset: `project = "X"` or `project in ("A", "B")`. */
function projectsOf(jql: string): string[] {
  const m = jql.match(/project\s*(?:=|in)\s*\(?([^)]*?)\)?\s*ORDER/i);
  return (m?.[1] ?? '').split(',').map((s) => s.replace(/"/g, '').trim()).filter(Boolean);
}

export function memoryJira(w: MemoryWorld): JiraPort {
  let seq = 0;
  return {
    async search(jql, _fields, maxResults, token, expand) {
      w.calls.push(`search ${jql}`);
      const keys = projectsOf(jql);
      const all = w.issues.filter((i) => keys.includes(i.fields.project?.key ?? ''));
      const start = token ? Number(token) : 0;
      const page = all.slice(start, start + maxResults).map((i) => (expand?.includes('changelog') ? i : { ...i, changelog: undefined }));
      const next = start + maxResults < all.length ? String(start + maxResults) : undefined;
      return { status: 200, body: { issues: clone(page), nextPageToken: next, isLast: !next } };
    },
    async statusCategories() {
      return { status: 200, body: { ...MEMORY_STATUS_CATEGORIES } };
    },
    async linkIssues(from, to) {
      const a = w.issues.find((x) => x.key === from);
      const b = w.issues.find((x) => x.key === to);
      if (!a || !b) return { status: 404, body: null };
      (a.fields.issuelinks ??= []).push({ outwardIssue: { key: to } });
      (b.fields.issuelinks ??= []).push({ inwardIssue: { key: from } });
      w.calls.push(`link ${from} ${to}`);
      return { status: 201, body: {} };
    },
    async listProjects() {
      return { status: 200, body: clone(w.projects) };
    },
    async issueTypes(key) {
      if (!w.projects.some((p) => p.key === key)) return { status: 404, body: null };
      return { status: 200, body: [{ id: '10001', name: 'Task', untranslatedName: 'Task', hierarchyLevel: 0 }] };
    },
    async createIssue(fields) {
      const pk = (fields.project as { key: string }).key;
      const project = w.projects.find((p) => p.key === pk);
      if (!project) return { status: 400, body: null };
      const n = w.issues.filter((i) => i.fields.project?.key === pk).length + 1;
      const key = `${pk}-${n}`;
      w.issues.push({
        key,
        fields: {
          summary: fields.summary as string, description: fields.description, project: { key: pk, name: project.name },
          created: new Date().toISOString(), status: { id: MEMORY_STATUS.new, statusCategory: { key: 'new' } }, timespent: null, issuelinks: [],
        },
        changelog: { histories: [] },
      });
      return { status: 201, body: { id: String(++seq), key } };
    },
    async addWorklog(key, body) {
      w.worklogs.push({ key, ...body });
      const i = w.issues.find((x) => x.key === key);
      if (i) i.fields.timespent = (i.fields.timespent ?? 0) + body.timeSpentSeconds;
      return { status: 201, body: {} };
    },
    async transitions() {
      return { status: 200, body: { transitions: [{ id: '11', to: { statusCategory: { key: 'new' } } }, { id: '21', to: { statusCategory: { key: 'indeterminate' } } }, { id: '31', to: { statusCategory: { key: 'done' } } }] } };
    },
    async transition(key, id) {
      const i = w.issues.find((x) => x.key === key);
      if (!i) return { status: 404, body: null };
      const cat = id === '31' ? 'done' : id === '21' ? 'indeterminate' : 'new';
      const from = i.fields.status?.id ?? MEMORY_STATUS.new;
      const to = MEMORY_STATUS[cat];
      i.fields.status = { id: to, statusCategory: { key: cat } };
      ((i.changelog ??= {}).histories ??= []).push({ items: [{ field: 'status', from, to }] });
      return { status: 204, body: null };
    },
    async createProject(key, name) {
      if (!w.canCreateProjects) return { status: 403, body: null };
      w.projects.push({ id: String(10000 + w.projects.length), key, name });
      return { status: 201, body: { id: 10000 + w.projects.length, key } };
    },
  };
}

export function memoryConfluence(w: MemoryWorld): ConfluencePort {
  let seq = 5000;
  return {
    async listSpaces() {
      return { status: 200, body: { results: clone(w.spaces) } };
    },
    async getSpace(id) {
      const s = w.spaces.find((x) => x.id === id);
      return s ? { status: 200, body: clone(s) } : { status: 404, body: null };
    },
    async pageExists(id) {
      return w.pages.some((x) => x.id === id);
    },
    async findPage(spaceId, title) {
      const p = w.pages.find((x) => x.spaceId === spaceId && x.title === title);
      return { status: 200, body: p ? { id: p.id, version: p.version } : null };
    },
    async createPage(spaceId, parentId, title, body) {
      if (w.pages.some((x) => x.spaceId === spaceId && x.title === title)) return { status: 400, body: null };
      const id = String(++seq);
      w.pages.push({ id, spaceId, parentId, title, body, version: 1 });
      return { status: 200, body: { id } };
    },
    async updatePage(id, title, body, version) {
      const p = w.pages.find((x) => x.id === id);
      if (!p) return { status: 404, body: null };
      if (version !== p.version + 1) return { status: 409, body: null };
      Object.assign(p, { title, body, version });
      return { status: 200, body: { id } };
    },
  };
}

export function memoryEnv(w: MemoryWorld, pack: TaxonomyPack, opts: { now?: () => Date; queue?: QueuePort; confluence?: boolean } = {}): Env {
  return {
    store: memoryStore(w),
    jira: memoryJira(w),
    confluence: opts.confluence === false ? null : memoryConfluence(w),
    queue: opts.queue ?? {
      async push(body) {
        w.queued.push(body);
        return `job-${w.queued.length}`;
      },
    },
    pack,
    async audit(ev) {
      w.audit.push(ev);
    },
    now: opts.now ?? (() => new Date()),
    async siteUrl() {
      return 'https://brightwater-demo.atlassian.net';
    },
    budgetMs: 840_000,
  };
}
