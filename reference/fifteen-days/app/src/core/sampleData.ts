// Pure rules for loading a rule pack's sample set (slice 6): what to create, page and issue bodies, resume logic.
// No Forge imports and no regulator names: the data itself lives in the rule pack (constitution rule 7).

export interface SampleSopRevision {
  version: string;
  /** ISO date; '' means the Effective Date row is left empty on purpose (broken-metadata case). */
  effective: string;
  status: 'Effective' | 'Retired';
  retired?: string;
  /** Date the revision is meant to have been recorded. Confluence saves "now", so it goes into the version message. */
  recorded: string;
  note?: string;
}

export interface SampleSop {
  sopId: string;
  title: string;
  purpose: string;
  /** One Confluence page version per revision, in order. */
  revisions: SampleSopRevision[];
}

export interface SampleRecord {
  summary: string;
  labels: string[];
  /** ISO date of the event; Jira creation dates cannot be back-dated, so it is written into the description. */
  event: string;
  state: 'open' | 'in-progress' | 'done';
  text: string;
}

export interface SampleLetter {
  title: string;
  notice: string;
  lines: string[];
}

export interface SampleSet {
  id: string;
  name: string;
  sops: SampleSop[];
  records: SampleRecord[];
  letter: SampleLetter;
}

export type SampleStepKind = 'sop' | 'record' | 'letter';

export interface SampleStep {
  id: string;
  kind: SampleStepKind;
  label: string;
  /** True when a page with this title (or an issue with this summary) is already there; the step then only completes it. */
  exists: boolean;
}

export const SYNTHETIC_PAGE_NOTE = 'Synthetic demo content for Fifteen Days (Codegeist 2026). Not a real procedure.';
export const SYNTHETIC_RECORD_NOTE = 'Synthetic demo record (Fifteen Days, Codegeist 2026).';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function planSampleSteps(set: SampleSet, existingPageTitles: Iterable<string>, existingSummaries: Iterable<string>): SampleStep[] {
  const titles = new Set(existingPageTitles);
  const summaries = new Set(existingSummaries);
  const n = (k: number) => (k === 1 ? '1 version' : `${k} versions`);
  return [
    ...set.sops.map((s, i): SampleStep => ({ id: `sop:${i}`, kind: 'sop', label: `${s.title} (${n(s.revisions.length)})`, exists: titles.has(s.title) })),
    ...set.records.map((r, i): SampleStep => ({ id: `record:${i}`, kind: 'record', label: r.summary, exists: summaries.has(r.summary) })),
    { id: 'letter', kind: 'letter', label: set.letter.title, exists: titles.has(set.letter.title) },
  ];
}

/** Resolves a step id to its item; undefined when the id is not part of the set. */
export function sampleItem(
  set: SampleSet,
  stepId: string,
): { kind: 'sop'; sop: SampleSop } | { kind: 'record'; record: SampleRecord } | { kind: 'letter'; letter: SampleLetter } | undefined {
  if (stepId === 'letter') return { kind: 'letter', letter: set.letter };
  const m = stepId.match(/^(sop|record):(\d+)$/);
  if (!m) return undefined;
  const i = Number(m[2]);
  if (m[1] === 'sop') return set.sops[i] ? { kind: 'sop', sop: set.sops[i] } : undefined;
  return set.records[i] ? { kind: 'record', record: set.records[i] } : undefined;
}

/** Storage-format body with the Page Properties rows that core/pageProperties reads. */
export function sopPageBody(sop: SampleSop, rev: SampleSopRevision, ownerAccountId: string | null): string {
  const row = (k: string, v: string) => `<tr><th><p>${k}</p></th><td><p>${v}</p></td></tr>`;
  const rows = [
    row('SOP ID', esc(sop.sopId)),
    row('Version', esc(rev.version)),
    row('Effective Date', esc(rev.effective)),
    row('Status', esc(rev.status)),
    ...(rev.status === 'Retired' && rev.retired ? [row('Retired Date', esc(rev.retired))] : []),
    ...(ownerAccountId ? [row('Owner', `<ac:link><ri:user ri:account-id="${esc(ownerAccountId)}" /></ac:link>`)] : []),
  ].join('');
  return (
    `<ac:structured-macro ac:name="details" ac:schema-version="1"><ac:rich-text-body>` +
    `<table><tbody>${rows}</tbody></table></ac:rich-text-body></ac:structured-macro>` +
    // Declared record date: Confluence saves "now", the story needs the date this version was meant to be recorded.
    // Honoured only on pages with the synthetic marker (core/pageProperties.ts declaredDemoRecordDate).
    `<p><em>${SYNTHETIC_PAGE_NOTE} Demo record date: ${esc(rev.recorded)} (Confluence page history shows the real save time).</em></p>` +
    `<h2>1. Purpose</h2><p>${esc(sop.purpose)}</p>` +
    `<h2>2. Procedure (version ${esc(rev.version)})</h2><p>${esc(rev.note ?? 'Steps as approved for this version.')}</p>`
  );
}

export function revisionMessage(rev: SampleSopRevision): string {
  return `SOP ${rev.version}, recorded ${rev.recorded}`;
}

/** Revisions still to write when the page is at `currentVersion` (page version k holds revision k). */
export function remainingRevisions(sop: SampleSop, currentVersion: number): Array<{ pageVersion: number; revision: SampleSopRevision }> {
  return sop.revisions.slice(Math.max(currentVersion, 1)).map((revision, i) => ({ pageVersion: Math.max(currentVersion, 1) + i + 1, revision }));
}

const adf = (text: string) => ({
  type: 'doc',
  version: 1,
  content: text.split('\n').map((p) => ({ type: 'paragraph', content: p ? [{ type: 'text', text: p }] : [] })),
});

export function recordIssueFields(rec: SampleRecord, projectKey: string, issueTypeId: string): Record<string, unknown> {
  return {
    project: { key: projectKey },
    issuetype: { id: issueTypeId },
    summary: rec.summary,
    labels: rec.labels,
    description: adf(`Event date: ${rec.event}\n${rec.text}\n${SYNTHETIC_RECORD_NOTE}`),
  };
}

/** Jira status category the record should end in; null keeps the workflow's initial status. */
export function statusCategoryFor(state: SampleRecord['state']): 'done' | 'indeterminate' | null {
  return state === 'done' ? 'done' : state === 'in-progress' ? 'indeterminate' : null;
}

export function letterPageBody(letter: SampleLetter): string {
  return (
    `<ac:structured-macro ac:name="info"><ac:rich-text-body><p>${esc(letter.notice)}</p></ac:rich-text-body></ac:structured-macro>` +
    letter.lines
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => `<p>${esc(l)}</p>`)
      .join('')
  );
}
