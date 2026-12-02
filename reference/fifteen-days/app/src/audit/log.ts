// Forge Storage audit trail and revision cache (constitution rules 4 and 5: ids, versions, decisions only).
import { kvs } from '@forge/kvs';
import type { AuditRecord } from '../actions/answerSopVersionAt';
import type { RevisionCache } from '../confluence/sopSource';
import type { Revision } from '../core/sopVersion';

export async function appendAudit(rec: AuditRecord): Promise<void> {
  const rand = Math.random().toString(36).slice(2, 8);
  await kvs.set(`audit:${rec.at}:${rand}`, rec);
}

// Old Confluence versions never change, so their parsed properties can be cached forever.
export const kvsRevisionCache: RevisionCache = {
  async get(pageId, version) {
    return (await kvs.get<Revision>(`rev:${pageId}:${version}`)) ?? undefined;
  },
  async set(pageId, version, rev) {
    await kvs.set(`rev:${pageId}:${version}`, rev);
  },
};

/** Audit record for sample-data steps (ids and outcomes only). */
export async function appendSampleAudit(rec: { at: string }): Promise<void> {
  const rand = Math.random().toString(36).slice(2, 8);
  await kvs.set(`audit:${rec.at}:${rand}`, rec);
}
