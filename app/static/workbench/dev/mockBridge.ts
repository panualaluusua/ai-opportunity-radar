// Local preview only (vite --mode mock): stands in for @forge/bridge using the same pure case rules as the
// resolver, on a case captured from the dev site by scripts/live-workflow.ts. Never bundled in the Forge build.
import data from './case.json';
import { fdaRulePack } from '../../../src/rulepacks/fda';
import {
  approveCommitments, approvePart, CaseRuleError, commitmentsToCreate, editCommitment, editSection, recordCreated, setReceivedOn,
  type ResponseCase,
} from '../../../src/core/case';

let c: ResponseCase | null = null;
const now = () => new Date().toISOString();
const me = 'preview-user';
let nextKey = 900;

function wrap(fn: () => void) {
  try {
    fn();
    return { ok: true, case: structuredClone(c) };
  } catch (e) {
    if (e instanceof CaseRuleError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function invoke(name: string, p: Record<string, any> = {}): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 250));
  switch (name) {
    case 'listCases':
      return [{ id: (data as ResponseCase).id, title: (data as ResponseCase).title, createdAt: (data as ResponseCase).createdAt, reference: '320-27-18' }];
    case 'findLetters':
      return [{ id: (data as ResponseCase).id, title: (data as ResponseCase).title }];
    case 'openCase':
    case 'gather':
    case 'draft':
      c = c ?? structuredClone(data as ResponseCase);
      return { ok: true, case: structuredClone(c) };
    case 'setReceived':
      return wrap(() => setReceivedOn(c!, fdaRulePack, p.receivedOn || null, me, now()));
    case 'editSection':
      return wrap(() => editSection(c!, p.part, p.key, p.text, me, now()));
    case 'approve':
      return wrap(() => approvePart(c!, p.part, me, now()));
    case 'editCommitment':
      return wrap(() => editCommitment(c!, p.id, { text: p.text, dueDate: p.dueDate }, me, now()));
    case 'approveCommitments':
      return wrap(() => approveCommitments(c!, p.ids, me, now()));
    case 'createCommitments': {
      const report = { created: [] as { id: string; key: string }[], failed: [], skipped: [] };
      const r = wrap(() => {
        for (const k of commitmentsToCreate(c!)) {
          const key = `${p.projectKey}-${nextKey++}`;
          recordCreated(c!, k.id, key, me, now());
          report.created.push({ id: k.id, key });
        }
      });
      return { ...r, report };
    }
    default:
      throw new Error(`mock: unknown resolver ${name}`);
  }
}

export const router = { open: async (url: string) => void window.open(url, '_blank') };
export const view = { theme: { enable: async () => undefined } };
