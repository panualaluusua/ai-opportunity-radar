// Human layer (slice 3): a person scores strategic fit and risk, names the card and decides its status.
// Constitution rule 3: the app only proposes; approval is a person's act, recorded with who and when (rule 5).
import type { IdeaCard } from './card';

export class PortfolioRuleError extends Error {}

export interface AuditEvent {
  action: 'mine' | 'score' | 'decide' | 'rename' | 'publish' | 'pilot-brief' | 'sample-data' | 'start-over';
  at: string;
  who: string | null;
  runId?: string;
  cardId?: string;
  /** Ticket keys or page ids the action used (ids only, never bodies – rule 4). */
  ids?: string[];
  detail?: Record<string, string | number | boolean | null>;
}

const SCALE = (x: unknown, what: string): number | null => {
  if (x === null || x === undefined || x === '') return null;
  const n = Number(x);
  if (!Number.isInteger(n) || n < 1 || n > 5) throw new PortfolioRuleError(`${what} must be a whole number from 1 to 5.`);
  return n;
};

export function scoreCard(card: IdeaCard, input: { strategicFit?: unknown; risk?: unknown; note?: unknown }, who: string | null, at: string): AuditEvent {
  if (card.human.status !== 'proposed') throw new PortfolioRuleError('Move the card back to Proposed before changing its scores.');
  if ('strategicFit' in input) card.human.strategicFit = SCALE(input.strategicFit, 'Strategic fit');
  if ('risk' in input) card.human.risk = SCALE(input.risk, 'Risk');
  if (typeof input.note === 'string') card.human.note = input.note.slice(0, 2000);
  return { action: 'score', at, who, cardId: card.id, detail: { strategicFit: card.human.strategicFit, risk: card.human.risk } };
}

export function renameCard(card: IdeaCard, title: unknown, who: string | null, at: string): AuditEvent {
  const t = typeof title === 'string' ? title.trim().slice(0, 120) : '';
  card.human.title = t || null;
  return { action: 'rename', at, who, cardId: card.id, detail: { title: card.human.title } };
}

export type Decision = 'approved' | 'rejected' | 'proposed';

export function decide(card: IdeaCard, status: unknown, who: string | null, at: string): AuditEvent {
  if (status !== 'approved' && status !== 'rejected' && status !== 'proposed') throw new PortfolioRuleError('Unknown status.');
  if (status === 'approved' && (card.human.strategicFit === null || card.human.risk === null))
    throw new PortfolioRuleError('Score strategic fit and risk before approving a card for a pilot.');
  if (status === 'proposed' && card.human.pilotBriefPageId)
    throw new PortfolioRuleError('This card already has a pilot brief; keep it approved or reject it.');
  card.human.status = status;
  card.human.decidedBy = status === 'proposed' ? null : who;
  card.human.decidedAt = status === 'proposed' ? null : at;
  return { action: 'decide', at, who, cardId: card.id, ids: card.ticketKeys, detail: { status, evidenceScore: card.evidence.score } };
}

export type Quadrant = 'quick-win' | 'strategic-bet' | 'nice-to-have' | 'not-now' | 'unscored';

/**
 * Where the card sits on the portfolio matrix: Evidence Score (data) against strategic fit minus risk (people).
 * Unscored cards stay out of the matrix until a person has scored them.
 */
export function quadrant(card: IdeaCard): Quadrant {
  const { strategicFit, risk } = card.human;
  if (strategicFit === null || risk === null) return 'unscored';
  const strong = card.evidence.score >= 70;
  const wanted = strategicFit - risk >= 1;
  return strong && wanted ? 'quick-win' : wanted ? 'strategic-bet' : strong ? 'nice-to-have' : 'not-now';
}

export const QUADRANT_LABEL: Record<Quadrant, string> = {
  'quick-win': 'Quick win',
  'strategic-bet': 'Strategic bet',
  'nice-to-have': 'Nice to have',
  'not-now': 'Not now',
  unscored: 'Waiting for scoring',
};

export const cardTitle = (c: IdeaCard) => c.human.title ?? c.name ?? `${c.kind.label}: ${c.typicalRequest}`;
