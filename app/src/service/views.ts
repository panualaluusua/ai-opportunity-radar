// Compact views of cards for Rovo actions (stay well under the 5 MB action limit; ids and counts, no people).
import type { IdeaCard } from '../core/card';
import { cardTitle, QUADRANT_LABEL, quadrant } from '../core/portfolio';
import { adfToText, type JiraIssue } from '../core/mining';

export function cardSummary(c: IdeaCard) {
  return {
    cardId: c.id,
    title: cardTitle(c),
    evidenceScore: c.evidence.score,
    cardStatus: c.human.status,
    matrix: QUADRANT_LABEL[quadrant(c)],
    tickets: c.volume.tickets,
    perMonth: c.volume.perMonth,
    projects: c.projects.map((p) => `${p.name} (${p.key}): ${p.tickets}`),
    crossFunctional: c.crossFunctional,
    teamPath: c.flow.path.length > 1 ? c.flow.path.join(' → ') : null,
    reopenedShare: c.flow.reworkTickets ? `${Math.round(c.flow.reworkShare * 100)} %` : null,
    automationPotential: c.automationPotential,
    solution: c.solution.label,
    level: c.level.label,
  };
}

export function cardDetail(c: IdeaCard) {
  return {
    ...cardSummary(c),
    kindOfWork: c.kind.label,
    typicalRequest: c.typicalRequest,
    period: `${c.volume.first} to ${c.volume.last} (${c.volume.months} months)`,
    shareOfTicketsRead: `${Math.round(c.volume.share * 100)} %`,
    requestingTeams: c.requestingTeams.map((t) => `${t.name}: ${t.tickets}`),
    handOffs: c.flow.chains
      ? `${c.flow.chains} cases handed between teams with ${c.flow.handoffs} linked hand-offs, usually ${c.flow.path.join(' → ')}`
      : 'No linked hand-offs between teams',
    rework: c.flow.reworkTickets
      ? `${c.flow.reworkTickets} of ${c.volume.tickets} tickets were reopened after being closed (Jira status history)`
      : 'No reopened tickets',
    loggedEffort: c.effort ? `${c.effort.hoursPerMonth} h a month (${c.effort.ticketsWithEffort} of ${c.volume.tickets} tickets have time logged)` : 'No time logged',
    whyGrouped: c.core.map((x) => `"${x.term}" in ${Math.round(x.share * 100)} % of the tickets`),
    scoreFactors: {
      volume: `${c.evidence.volume.points}/${c.evidence.volume.max}: ${c.evidence.volume.detail}`,
      fit: `${c.evidence.fit.points}/${c.evidence.fit.max}: ${c.evidence.fit.detail}`,
      crossSiloReach: `${c.evidence.reach.points}/${c.evidence.reach.max}: ${c.evidence.reach.detail}`,
    },
    solutionReason: c.solution.reason,
    peopleScores: { strategicFit: c.human.strategicFit, risk: c.human.risk, note: c.human.note || null, decidedAt: c.human.decidedAt },
    exampleTickets: c.examples.map((e) => ({ key: e.key, summary: e.summary, url: e.url })),
    pilotBriefPageId: c.human.pilotBriefPageId,
  };
}

/** Ticket texts for the agent (trimmed); the synthetic header lines are dropped. */
export function ticketView(issues: JiraIssue[], siteUrl: string) {
  return issues.map((i) => ({
    key: i.key,
    url: `${siteUrl.replace(/\/$/, '')}/browse/${i.key}`,
    project: i.fields.project?.key ?? '',
    summary: i.fields.summary ?? '',
    status: i.fields.status?.statusCategory?.key ?? '',
    text: adfToText(i.fields.description)
      .split('\n')
      .filter((l) => !/^(Reported on|Requesting team):/i.test(l) && !/^Synthetic demo ticket/i.test(l))
      .join(' ')
      .trim()
      .slice(0, 600),
  }));
}
