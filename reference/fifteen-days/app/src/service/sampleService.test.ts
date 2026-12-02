import { describe, expect, it } from 'vitest';
import type { SampleSet } from '../core/sampleData';
import { runSampleStep, samplePlan, type SampleAuditRecord, type SamplePlatform } from './sampleService';

const SET: SampleSet = {
  id: 'test',
  name: 'Test set',
  sops: [
    {
      sopId: 'SOP-1', title: 'SOP-1 Deviations', purpose: 'p',
      revisions: [
        { version: '1.0', effective: '2025-01-01', status: 'Effective', recorded: '2024-12-20' },
        { version: '2.0', effective: '2025-06-01', status: 'Effective', recorded: '2025-05-20' },
        { version: '3.0', effective: '2026-01-01', status: 'Effective', recorded: '2025-12-20' },
      ],
    },
  ],
  records: [
    { summary: 'OOS batch 1', labels: ['oos'], event: '2026-01-14', state: 'done', text: 't' },
    { summary: 'CAPA-1', labels: ['capa'], event: '2026-02-01', state: 'open', text: 't' },
  ],
  letter: { title: 'Letter 1', notice: 'n', lines: ['WARNING LETTER'] },
};

type Page = { id: string; spaceId: string; title: string; version: number; messages: string[] };
type Issue = { key: string; project: string; summary: string; category: string };

function fakes() {
  const pages: Page[] = [];
  const issues: Issue[] = [];
  const audit: SampleAuditRecord[] = [];
  const calls = { creates: 0, updates: 0, issueCreates: 0, transitions: 0 };
  const conflict = { next: 0 }; // answer 409 to this many updates, as Confluence did live
  const p: SamplePlatform = {
    set: SET,
    issueType: 'Task',
    now: () => new Date('2026-12-01T10:00:00Z'),
    audit: async (r) => void audit.push(r),
    sleep: async () => undefined,
    confluence: {
      async listSpaces() {
        return { status: 200, body: { results: [{ id: '100', key: 'DEMO', name: 'Demo', homepageId: '1' }] } };
      },
      async getSpace(id) {
        return id === '100' ? { status: 200, body: { id: '100', key: 'DEMO', name: 'Demo', homepageId: '1' } } : { status: 404, body: null };
      },
      async listPageTitles(spaceId) {
        return { status: 200, body: pages.filter((x) => x.spaceId === spaceId).map((x) => x.title) };
      },
      async findPage(spaceId, title) {
        const x = pages.find((pg) => pg.spaceId === spaceId && pg.title === title);
        return { status: 200, body: x ? { id: x.id, version: x.version } : null };
      },
      async createPage(spaceId, _parentId, title) {
        calls.creates++;
        const pg = { id: String(500 + pages.length), spaceId, title, version: 1, messages: [] };
        pages.push(pg);
        return { status: 200, body: { id: pg.id } };
      },
      async updatePage(pageId, _title, _body, version, message) {
        calls.updates++;
        const pg = pages.find((x) => x.id === pageId)!;
        if (conflict.next > 0) {
          conflict.next--;
          return { status: 409, body: null };
        }
        if (version !== pg.version + 1) return { status: 409, body: null };
        pg.version = version;
        pg.messages.push(message);
        return { status: 200, body: { id: pageId } };
      },
    },
    jira: {
      async listProjects() {
        return { status: 200, body: [{ id: '1', key: 'QX', name: 'Quality' }] };
      },
      async search(jql) {
        const key = jql.match(/project = "([A-Z0-9_]+)"/)?.[1];
        return {
          status: 200,
          body: {
            issues: issues
              .filter((i) => i.project === key)
              .map((i) => ({ key: i.key, fields: { summary: i.summary, status: { statusCategory: { key: i.category } } } })),
          },
        };
      },
      async issueTypes(projectKey) {
        return projectKey === 'QX'
          ? { status: 200, body: [{ id: 'e', name: 'Epic', hierarchyLevel: 1 }, { id: 't', name: 'Task', untranslatedName: 'Task', hierarchyLevel: 0 }] }
          : { status: 404, body: null };
      },
      async createIssue(fields) {
        calls.issueCreates++;
        const key = `QX-${issues.length + 1}`;
        issues.push({ key, project: (fields.project as { key: string }).key, summary: String(fields.summary), category: 'new' });
        return { status: 201, body: { key } };
      },
      async transitions() {
        return {
          status: 200,
          body: { transitions: [{ id: '21', to: { statusCategory: { key: 'indeterminate' } } }, { id: '31', to: { statusCategory: { key: 'done' } } }] },
        };
      },
      async transition(key, id) {
        calls.transitions++;
        issues.find((i) => i.key === key)!.category = id === '31' ? 'done' : 'indeterminate';
        return { status: 204, body: null };
      },
    },
  };
  return { p, pages, issues, audit, calls, conflict };
}

const target = { spaceId: '100', projectKey: 'QX' };

describe('sample data service (test case 7)', () => {
  it('creates everything once, and a second run creates nothing', async () => {
    const f = fakes();
    const plan = await samplePlan(f.p, target);
    expect(plan.ok && plan.value.steps.map((s) => s.id)).toEqual(['sop:0', 'record:0', 'record:1', 'letter']);

    const outcomes = [];
    for (const s of plan.ok ? plan.value.steps : []) {
      const r = await runSampleStep(f.p, target, s.id, 'acc-1');
      expect(r.ok).toBe(true);
      if (r.ok) outcomes.push(r.value);
    }
    expect(outcomes.map((o) => o.outcome)).toEqual(['created', 'created', 'created', 'created']);
    expect(f.pages.map((x) => [x.title, x.version])).toEqual([['SOP-1 Deviations', 3], ['Letter 1', 1]]);
    expect(f.pages[0].messages).toEqual(['SOP 2.0, recorded 2025-05-20', 'SOP 3.0, recorded 2025-12-20']);
    expect(f.issues.map((i) => [i.key, i.category])).toEqual([['QX-1', 'done'], ['QX-2', 'new']]);
    expect(outcomes[3].letterPageId).toBe('501');
    expect(f.audit).toHaveLength(4);
    expect(f.audit[0]).toMatchObject({ action: 'sample-data', who: 'acc-1', step: 'sop:0', outcome: 'created', ids: ['500'] });
    expect(JSON.stringify(f.audit)).not.toContain('WARNING LETTER'); // no bodies in the audit trail

    const again = await samplePlan(f.p, target);
    expect(again.ok && again.value.steps.every((s) => s.exists)).toBe(true);
    const before = { ...f.calls };
    for (const s of again.ok ? again.value.steps : []) {
      const r = await runSampleStep(f.p, target, s.id, 'acc-1');
      expect(r.ok && r.value.outcome).toBe('skipped');
    }
    expect(f.calls).toEqual(before);
  });

  it('completes a SOP page that has fewer versions than planned', async () => {
    const f = fakes();
    f.pages.push({ id: '900', spaceId: '100', title: 'SOP-1 Deviations', version: 2, messages: ['SOP 2.0, recorded 2025-05-20'] });
    const r = await runSampleStep(f.p, target, 'sop:0', 'acc-1');
    expect(r.ok && r.value.outcome).toBe('completed');
    expect(f.pages[0].version).toBe(3);
    expect(f.calls.creates).toBe(0);
  });

  it('moves an existing record to its planned status without creating it again', async () => {
    const f = fakes();
    f.issues.push({ key: 'QX-9', project: 'QX', summary: 'OOS batch 1', category: 'new' });
    const r = await runSampleStep(f.p, target, 'record:0', 'acc-1');
    expect(r.ok && r.value).toMatchObject({ outcome: 'completed', issueKey: 'QX-9' });
    expect(f.issues[0].category).toBe('done');
    expect(f.calls.issueCreates).toBe(0);
  });

  it('retries a version conflict without writing a revision twice', async () => {
    const f = fakes();
    f.conflict.next = 2;
    const r = await runSampleStep(f.p, target, 'sop:0', 'acc-1');
    expect(r.ok && r.value.outcome).toBe('created');
    expect(f.pages[0].messages).toEqual(['SOP 2.0, recorded 2025-05-20', 'SOP 3.0, recorded 2025-12-20']);
  });

  it('gives up after repeated conflicts with a clear error', async () => {
    const f = fakes();
    f.conflict.next = 10;
    const r = await runSampleStep(f.p, target, 'sop:0', 'acc-1');
    expect(r).toMatchObject({ ok: false, error: expect.stringContaining('status 409') });
  });
});

describe('sample data service guards (test case 8)', () => {
  it('rejects a step id that is not in the plan', async () => {
    const r = await runSampleStep(fakes().p, target, 'sop:7', 'acc-1');
    expect(r).toEqual({ ok: false, error: 'Unknown sample step: sop:7' });
  });

  it('rejects an invalid project key and an unknown space', async () => {
    const f = fakes();
    expect(await samplePlan(f.p, { spaceId: '100', projectKey: 'qx" OR 1=1' })).toMatchObject({ ok: false });
    expect(await samplePlan(f.p, { spaceId: '999', projectKey: 'QX' })).toMatchObject({ ok: false });
    expect(await runSampleStep(f.p, { spaceId: '100', projectKey: 'NOPE' }, 'record:0', 'acc-1')).toMatchObject({ ok: false });
  });
});
