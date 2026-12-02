// Compact JSON shapes returned to Rovo actions (keep payloads small; full case is for the Workbench).
import type { ResponseCase } from '../core/case';
import { responseDueDate } from '../core/draft';
import { getRulePack } from '../rulepacks';

export function letterView(c: ResponseCase) {
  const l = c.letter;
  return {
    caseId: c.id,
    source: c.letterSource,
    kind: l.kind,
    reference: l.reference,
    letterDate: l.letterDate,
    establishmentId: l.establishmentId,
    inspection: { start: l.inspectionStart, end: l.inspectionEnd },
    receivedOn: c.receivedOn ?? null,
    responseDue: responseDueDate(getRulePack(c.rulePack), l, c.receivedOn),
    observations: l.observations.map((o) => ({
      number: o.number,
      title: o.title,
      citations: o.citations,
      findingType: o.findingTypeLabel,
      requestedActions: o.requestedActions.length,
    })),
    warnings: l.warnings,
  };
}

export function evidenceView(c: ResponseCase, only?: number) {
  return Object.values(c.evidence)
    .filter((e) => only === undefined || e.observationNumber === only)
    .map((e) => ({
      observation: e.observationNumber,
      findingDate: e.findingDate,
      evidence: e.items.slice(0, 12).map((i) => ({
        id: i.id,
        kind: i.kind,
        title: i.title,
        version: i.version ?? null,
        validFrom: i.validFrom ?? null,
        validTo: i.validTo ?? null,
        date: i.date,
        timing: i.timing,
        url: i.url,
        notes: i.notes,
      })),
      required: e.required,
      gaps: e.gaps,
    }));
}

export function draftView(c: ResponseCase, only?: number) {
  const d = c.draft;
  if (!d) return null;
  return {
    responseDue: d.responseDue,
    observations: d.observations
      .filter((o) => only === undefined || o.number === only)
      .map((o) => ({
        number: o.number,
        title: o.title,
        approved: !!c.approvals[String(o.number)],
        sections: o.sections.map((s) => ({ title: s.title, text: s.text, sources: s.citations })),
      })),
    commitments: d.commitments
      .filter((k) => only === undefined || k.observationNumber === only)
      .map((k) => ({ id: k.id, text: k.text, dueDate: k.dueDate, status: k.status, jiraKey: k.jiraKey ?? null })),
  };
}
