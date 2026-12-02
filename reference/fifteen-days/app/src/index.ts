// Forge function handlers: Rovo actions (also exposed over rovo:mcp) and the Workbench resolver.
import Resolver from '@forge/resolver';
import { answerSopVersionAt } from './actions/answerSopVersionAt';
import { appendAudit, kvsRevisionCache } from './audit/log';
import { forgeReader } from './confluence/forgeReader';
import { forgePlatform } from './platform/forgePlatform';
import {
  approve, approveCommitmentIds, createCommitmentTasks, draftResponse, gatherEvidence, openCase, setReceived, updateCommitment,
  updateSection, type Outcome,
} from './service/caseService';
import { draftView, evidenceView, letterView } from './service/views';
import { runSampleStep, samplePlan, sampleTargets } from './service/sampleService';
import { forgeSamplePlatform } from './platform/forgeSample';

interface ActionContext {
  principal?: { accountId: string };
}
interface ActionPayload {
  [k: string]: unknown;
  context?: { confluence?: { contentId?: string } };
}

const DEFAULT_PROJECT = 'QE';

const who = (ctx: ActionContext) => ctx?.principal?.accountId ?? null;

function letterPageId(payload: ActionPayload): string | null {
  const raw = payload.letterPageId ?? payload.context?.confluence?.contentId;
  const s = typeof raw === 'string' || typeof raw === 'number' ? String(raw).trim() : '';
  const fromUrl = s.match(/pageId=(\d+)|\/pages\/(\d+)/);
  const id = fromUrl ? (fromUrl[1] ?? fromUrl[2]) : s;
  return /^\d+$/.test(id) ? id : null;
}

function logDecision(action: string, detail: Record<string, unknown>) {
  console.log(JSON.stringify({ action, ...detail }));
}

const needPage = {
  status: 'error',
  reason: 'NO_LETTER_PAGE',
  detail: 'Give the Confluence page id or URL that holds the warning letter or Form 483 text, or run this on that page.',
};

// ---- Rovo actions ----------------------------------------------------------------------------------------------

export async function sopVersionAt(payload: { sopId?: unknown; date?: unknown }, context: ActionContext) {
  const result = await answerSopVersionAt(payload, who(context), {
    reader: forgeReader,
    cache: kvsRevisionCache,
    audit: appendAudit,
    now: () => new Date(),
  });
  logDecision('sop-version-at', { sopId: result.sopId, status: result.status, reason: result.status === 'found' ? undefined : result.reason });
  return result;
}

export async function splitObservations(payload: ActionPayload, context: ActionContext) {
  const pageId = letterPageId(payload);
  if (!pageId) return needPage;
  const p = forgePlatform();
  let r = await openCase(p, pageId, who(context), { refresh: payload.refresh === true });
  if (r.ok && typeof payload.receivedOn === 'string' && payload.receivedOn.trim()) {
    r = await setReceived(p, pageId, payload.receivedOn, who(context));
  }
  logDecision('split-observations', { pageId, ok: r.ok, observations: r.ok ? r.value.letter.observations.length : 0 });
  return r.ok ? { status: 'ok', ...letterView(r.value) } : { status: 'error', detail: r.error };
}

export async function gatherEvidenceAction(payload: ActionPayload, context: ActionContext) {
  const pageId = letterPageId(payload);
  if (!pageId) return needPage;
  const p = forgePlatform();
  const opened = await openCase(p, pageId, who(context));
  if (!opened.ok) return { status: 'error', detail: opened.error };
  const n = Number(payload.observation);
  const only = Number.isInteger(n) && n > 0 ? n : undefined;
  const r = await gatherEvidence(p, pageId, who(context), only, payload.recordProjects);
  logDecision('gather-evidence', { pageId, observation: only ?? 'all', projects: r.ok ? r.value.recordProjects : [], ok: r.ok });
  if (!r.ok) return { status: 'error', detail: r.error };
  return { status: 'ok', caseId: pageId, recordsSearchedIn: r.value.recordProjects, observations: evidenceView(r.value, only) };
}

export async function draftResponseAction(payload: ActionPayload, context: ActionContext) {
  const pageId = letterPageId(payload);
  if (!pageId) return needPage;
  const p = forgePlatform();
  const existing = await p.store.get(pageId);
  if (!existing || Object.keys(existing.evidence).length < existing.letter.observations.length) {
    const g = await gatherEvidence(p, pageId, who(context));
    if (!g.ok) {
      const opened = await openCase(p, pageId, who(context));
      if (!opened.ok) return { status: 'error', detail: opened.error };
      const g2 = await gatherEvidence(p, pageId, who(context));
      if (!g2.ok) return { status: 'error', detail: g2.error };
    }
  }
  const r = await draftResponse(p, pageId, who(context));
  logDecision('draft-response', { pageId, ok: r.ok });
  if (!r.ok) return { status: 'error', detail: r.error };
  const n = Number(payload.observation);
  return {
    status: 'ok',
    note: 'Draft only. Text in [GAP: ...] must be written by a person. Review, edit and approve in the 483 Response Workbench.',
    ...draftView(r.value, Number.isInteger(n) && n > 0 ? n : undefined),
  };
}

export async function createCommitmentsAction(payload: ActionPayload, context: ActionContext) {
  const pageId = letterPageId(payload);
  if (!pageId) return needPage;
  const projectKey = typeof payload.projectKey === 'string' && payload.projectKey.trim() ? payload.projectKey.trim().toUpperCase() : DEFAULT_PROJECT;
  const r = await createCommitmentTasks(forgePlatform(), pageId, projectKey, who(context));
  logDecision('create-commitments', { pageId, projectKey, ok: r.ok, created: r.ok ? r.value.report.created.length : 0 });
  if (!r.ok) return { status: 'error', detail: r.error };
  const { report } = r.value;
  if (report.created.length === 0 && report.failed.length === 0) {
    return {
      status: 'nothing-to-create',
      detail: 'No approved commitments are waiting. A person must approve commitments in the 483 Response Workbench first.',
      notApproved: report.skipped,
    };
  }
  return { status: 'ok', projectKey, ...report };
}

// ---- Workbench resolver ---------------------------------------------------------------------------------------

const resolver = new Resolver();
type Req = { payload: Record<string, any>; context: { accountId?: string } };
const actor = (req: Req) => req.context?.accountId ?? null;
const out = <T>(r: Outcome<T>) => (r.ok ? { ok: true, case: r.value } : { ok: false, error: r.error });

resolver.define('listCases', async () => forgePlatform().store.list());
resolver.define('findLetters', async () => {
  const cql = 'type=page AND (title ~ "warning letter" OR title ~ "483" OR text ~ "\\"WARNING LETTER\\"" OR text ~ "\\"OBSERVATION 1\\"") ORDER BY lastmodified DESC';
  const res = await forgeReader.searchPages(cql);
  return (res.body?.results ?? []).map((h) => ({ id: h.content?.id, title: h.content?.title })).filter((x) => x.id);
});
resolver.define('openCase', async (req: Req) =>
  out(await openCase(forgePlatform(), String(req.payload.pageId), actor(req), { refresh: !!req.payload.refresh, recordProjects: req.payload.recordProjects })),
);

// Slice 6: sample data. The UI shows the plan and asks the person to confirm before the first sampleStep call.
const noSample = { ok: false, error: 'This rule pack has no sample data.' };
resolver.define('sampleTargets', async () => {
  const p = forgeSamplePlatform();
  return p ? sampleTargets(p) : noSample;
});
resolver.define('samplePlan', async (req: Req) => {
  const p = forgeSamplePlatform();
  return p ? samplePlan(p, { spaceId: req.payload.spaceId, projectKey: req.payload.projectKey }) : noSample;
});
resolver.define('sampleStep', async (req: Req) => {
  const p = forgeSamplePlatform();
  if (!p) return noSample;
  const r = await runSampleStep(p, { spaceId: req.payload.spaceId, projectKey: req.payload.projectKey }, String(req.payload.stepId), actor(req));
  logDecision('sample-step', { step: req.payload.stepId, ok: r.ok, outcome: r.ok ? r.value.outcome : undefined });
  return r;
});
resolver.define('gather', async (req: Req) =>
  out(await gatherEvidence(forgePlatform(), String(req.payload.caseId), actor(req), undefined, req.payload.recordProjects)),
);
resolver.define('draft', async (req: Req) => out(await draftResponse(forgePlatform(), String(req.payload.caseId), actor(req))));
resolver.define('setReceived', async (req: Req) =>
  out(await setReceived(forgePlatform(), String(req.payload.caseId), req.payload.receivedOn, actor(req))),
);
resolver.define('editSection', async (req: Req) => {
  const { caseId, part, key, text } = req.payload;
  return out(await updateSection(forgePlatform(), String(caseId), String(part), String(key), String(text), actor(req)));
});
resolver.define('approve', async (req: Req) => out(await approve(forgePlatform(), String(req.payload.caseId), String(req.payload.part), actor(req))));
resolver.define('editCommitment', async (req: Req) => {
  const { caseId, id, text, dueDate } = req.payload;
  return out(await updateCommitment(forgePlatform(), String(caseId), String(id), { text, dueDate }, actor(req)));
});
resolver.define('approveCommitments', async (req: Req) =>
  out(await approveCommitmentIds(forgePlatform(), String(req.payload.caseId), (req.payload.ids ?? []).map(String), actor(req))),
);
resolver.define('createCommitments', async (req: Req) => {
  const projectKey = String(req.payload.projectKey || DEFAULT_PROJECT).toUpperCase();
  const r = await createCommitmentTasks(forgePlatform(), String(req.payload.caseId), projectKey, actor(req));
  return r.ok ? { ok: true, case: r.value.case, report: r.value.report } : { ok: false, error: r.error };
});

export const workbenchResolver = resolver.getDefinitions();
