import { describe, expect, it } from 'vitest';
import { parsePageProperties } from './pageProperties';
import {
  letterPageBody, planSampleSteps, recordIssueFields, remainingRevisions, revisionMessage, sopPageBody, statusCategoryFor,
  type SampleSet,
} from './sampleData';
import { adfToText, storageToText } from './text';

const SET: SampleSet = {
  id: 'test',
  name: 'Test set',
  sops: [
    {
      sopId: 'SOP-1', title: 'SOP-1 Deviations', purpose: 'Deviations & <escalation>.',
      revisions: [
        { version: '1.0', effective: '2025-01-01', status: 'Effective', recorded: '2024-12-20' },
        { version: '2.0', effective: '2025-06-01', status: 'Effective', recorded: '2025-05-20', note: 'Three days.' },
        { version: '2.0', effective: '2025-06-01', status: 'Retired', retired: '2026-01-01', recorded: '2026-01-01' },
      ],
    },
    { sopId: 'SOP-2', title: 'SOP-2 Training', purpose: 'Training.', revisions: [{ version: '1.0', effective: '', status: 'Effective', recorded: '2025-01-01' }] },
  ],
  records: [
    { summary: 'OOS assay batch 1', labels: ['oos'], event: '2026-01-14', state: 'done', text: 'Result 93 %.\nClosed.' },
    { summary: 'CAPA-1 retrain', labels: ['capa'], event: '2026-02-01', state: 'in-progress', text: 'Open.' },
    { summary: 'Change control', labels: [], event: '2026-03-01', state: 'open', text: 'New.' },
  ],
  letter: { title: 'Letter 1', notice: 'Public letter.', lines: ['WARNING LETTER', 'A < B & C', ''] },
};

describe('planSampleSteps', () => {
  it('lists every SOP, record and the letter as to-create on an empty target (test case 1)', () => {
    const steps = planSampleSteps(SET, [], []);
    expect(steps.map((s) => s.id)).toEqual(['sop:0', 'sop:1', 'record:0', 'record:1', 'record:2', 'letter']);
    expect(steps.every((s) => !s.exists)).toBe(true);
    expect(steps[0]).toMatchObject({ kind: 'sop', label: 'SOP-1 Deviations (3 versions)' });
    expect(steps[5]).toMatchObject({ kind: 'letter', label: 'Letter 1' });
  });

  it('marks pages and issues that already exist (test case 2)', () => {
    const steps = planSampleSteps(SET, ['SOP-1 Deviations', 'Other page'], ['CAPA-1 retrain']);
    expect(steps.filter((s) => s.exists).map((s) => s.id)).toEqual(['sop:0', 'record:1']);
  });
});

describe('sopPageBody (test case 3)', () => {
  it('writes the page properties core reads, and parses back to the same values', () => {
    const body = sopPageBody(SET.sops[0], SET.sops[0].revisions[1], 'acc-1');
    expect(body).toContain('ac:name="details"');
    expect(body).toContain('Synthetic demo content');
    expect(body).not.toContain('Retired Date');
    expect(body).toContain('Deviations &amp; &lt;escalation&gt;.');
    expect(parsePageProperties(body)).toEqual({
      sopId: 'SOP-1', version: '2.0', effectiveDate: '2025-06-01', status: 'Effective', retiredDate: null, owner: 'acc-1',
    });
  });

  it('adds the retired date only for a retired revision', () => {
    const body = sopPageBody(SET.sops[0], SET.sops[0].revisions[2], 'acc-1');
    expect(parsePageProperties(body)).toMatchObject({ status: 'Retired', retiredDate: '2026-01-01' });
  });

  it('keeps a missing effective date empty and leaves out the owner when unknown', () => {
    const body = sopPageBody(SET.sops[1], SET.sops[1].revisions[0], null);
    expect(parsePageProperties(body)).toMatchObject({ sopId: 'SOP-2', effectiveDate: null, owner: null });
  });
});

describe('remainingRevisions (test case 4)', () => {
  it('returns the revisions after the current page version, with their target version numbers', () => {
    expect(remainingRevisions(SET.sops[0], 1).map((r) => r.pageVersion)).toEqual([2, 3]);
    expect(remainingRevisions(SET.sops[0], 2)).toEqual([{ pageVersion: 3, revision: SET.sops[0].revisions[2] }]);
    expect(remainingRevisions(SET.sops[0], 3)).toEqual([]);
    expect(remainingRevisions(SET.sops[0], 7)).toEqual([]);
  });

  it('names the intended record date in the version message', () => {
    expect(revisionMessage(SET.sops[0].revisions[1])).toBe('SOP 2.0, recorded 2025-05-20');
  });
});

describe('recordIssueFields (test case 5)', () => {
  it('builds the Jira fields with the event date first in the description', () => {
    const f = recordIssueFields(SET.records[0], 'QX', '10001');
    expect(f).toMatchObject({ project: { key: 'QX' }, issuetype: { id: '10001' }, summary: 'OOS assay batch 1', labels: ['oos'] });
    const text = adfToText(f.description);
    expect(text.startsWith('Event date: 2026-01-14')).toBe(true);
    expect(text).toContain('Result 93 %.');
    expect(text).toContain('Synthetic demo record');
  });

  it('maps the planned state to a Jira status category', () => {
    expect(statusCategoryFor('done')).toBe('done');
    expect(statusCategoryFor('in-progress')).toBe('indeterminate');
    expect(statusCategoryFor('open')).toBeNull();
  });
});

describe('letterPageBody (test case 6)', () => {
  it('puts the notice first and one escaped paragraph per non-empty line', () => {
    const body = letterPageBody(SET.letter);
    expect(body.indexOf('Public letter.')).toBeLessThan(body.indexOf('WARNING LETTER'));
    expect(body).toContain('<p>A &lt; B &amp; C</p>');
    expect(body.match(/<p>/g)).toHaveLength(3);
    expect(storageToText(body)).toContain('A < B & C');
  });
});
