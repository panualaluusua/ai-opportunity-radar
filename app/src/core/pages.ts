// Confluence page bodies (storage format) for the published portfolio and the pilot brief (slices 4–5).
// Every number comes from the card (counted); every claim links to example tickets (rule 1). No person names (rule 4).
import type { IdeaCard } from './card';
import { cardTitle, QUADRANT_LABEL, quadrant } from './portfolio';

export const PORTFOLIO_TITLE = 'AI idea portfolio – executive summary';
export const briefTitle = (c: IdeaCard) => `Pilot brief: ${cardTitle(c)}`.slice(0, 250);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const link = (url: string, text: string) => `<a href="${esc(url)}">${esc(text)}</a>`;
const pct = (x: number) => `${Math.round(x * 100)} %`;
const p = (s: string) => `<p>${s}</p>`;
const panel = (kind: 'info' | 'note' | 'warning', body: string) =>
  `<ac:structured-macro ac:name="${kind}"><ac:rich-text-body>${body}</ac:rich-text-body></ac:structured-macro>`;
const status = (text: string, colour: 'Green' | 'Yellow' | 'Red' | 'Blue' | 'Grey') =>
  `<ac:structured-macro ac:name="status"><ac:parameter ac:name="colour">${colour}</ac:parameter><ac:parameter ac:name="title">${esc(text)}</ac:parameter></ac:structured-macro>`;

function evidenceLines(c: IdeaCard): string {
  const e = c.evidence;
  return `<ul>
<li><strong>Volume ${e.volume.points}/${e.volume.max}:</strong> ${esc(e.volume.detail)}</li>
<li><strong>Fit ${e.fit.points}/${e.fit.max}:</strong> ${esc(e.fit.detail)}</li>
<li><strong>Cross-silo reach ${e.reach.points}/${e.reach.max}:</strong> ${esc(e.reach.detail)}</li>
</ul>`;
}

const examples = (c: IdeaCard) => `<ul>${c.examples.map((x) => `<li>${link(x.url, x.key)} ${esc(x.summary)}</li>`).join('')}</ul>`;
const where = (c: IdeaCard) => c.projects.map((x) => `${esc(x.name)} (${x.tickets})`).join(', ');
const teams = (c: IdeaCard) => c.requestingTeams.slice(0, 6).map((x) => `${esc(x.name)} (${x.tickets})`).join(', ') + (c.requestingTeams.length > 6 ? ', …' : '');
const path = (c: IdeaCard) => (c.flow.path.length > 1 ? c.flow.path : c.projects.map((p) => p.key)).map((k) => esc(c.projects.find((p) => p.key === k)?.name ?? k)).join(c.flow.path.length > 1 ? ' → ' : ', ');
const flowLine = (c: IdeaCard) =>
  [
    c.flow.chains ? `${c.flow.chains} cases handed between teams (${c.flow.handoffs} linked hand-offs), usually ${path(c)}` : '',
    c.flow.reworkTickets ? `${c.flow.reworkTickets} of ${c.volume.tickets} tickets (${pct(c.flow.reworkShare)}) were reopened after being closed` : '',
  ].filter(Boolean).join('. ');
const effort = (c: IdeaCard) =>
  c.effort ? `${c.effort.hoursPerMonth} h a month of logged handling time (${c.effort.ticketsWithEffort} of ${c.volume.tickets} tickets have time logged)` : 'no time logged';

export interface PortfolioMeta {
  runId: string;
  minedAt: string;
  ticketsRead: number;
  projects: string[];
  publishedAt: string;
}

/**
 * Executive summary export: only approved cards (the working portfolio stays in the app). A one-table overview first,
 * then each approved card with its evidence, team path, rework, people's scores and ticket links.
 */
export function portfolioPageBody(cards: IdeaCard[], meta: PortfolioMeta): string {
  const approved = cards.filter((c) => c.human.status === 'approved');
  const head =
    panel(
      'info',
      p(
        `Published by AI Opportunity Radar on ${esc(meta.publishedAt.slice(0, 10))} from mining run ${esc(meta.runId)} ` +
          `(${meta.ticketsRead} tickets in ${esc(meta.projects.join(', '))}, mined ${esc(meta.minedAt.slice(0, 10))}). ` +
          `Cards are proposals built from ticket text; a person scored and approved them. Every count links back to tickets.`,
      ),
    ) +
    `<h2>Approved for pilot (${approved.length})</h2>` +
    (approved.length
      ? `<table><tbody><tr><th>Opportunity</th><th>Evidence</th><th>Tickets a month</th><th>Teams</th><th>Reopened</th><th>Solution</th><th>Fit / risk</th></tr>${approved
          .map(
            (c) =>
              `<tr><td>${esc(cardTitle(c))}</td><td>${c.evidence.score}</td><td>${c.volume.perMonth}</td><td>${path(c)}</td><td>${c.flow.reworkTickets ? pct(c.flow.reworkShare) : '–'}</td><td>${esc(c.solution.label)}</td><td>${c.human.strategicFit}/5 · ${c.human.risk}/5</td></tr>`,
          )
          .join('')}</tbody></table>`
      : '');
  const full = approved
    .map(
      (c) => `<h3>${esc(cardTitle(c))}</h3>
${p(`${status(`Evidence ${c.evidence.score}`, 'Blue')} ${status(QUADRANT_LABEL[quadrant(c)], 'Green')} ${status(c.solution.label, 'Grey')} ${status(c.level.label + ' level', 'Grey')}${c.crossFunctional ? ' ' + status('Cross-functional', 'Yellow') : ''}`)}
${p(`<strong>${c.volume.tickets} tickets</strong> (${pct(c.volume.share)} of those read) from ${esc(c.volume.first)} to ${esc(c.volume.last)}, about ${c.volume.perMonth} a month; ${esc(effort(c))}.`)}
${p(`Handled in: ${where(c)}. Requested by: ${teams(c)}.`)}
${flowLine(c) ? p(`<strong>${flowLine(c)}.</strong>`) : ''}
${p(`Suggested solution: <strong>${esc(c.solution.label)}</strong>. ${esc(c.solution.reason)}`)}
${p(`People's scores: strategic fit ${c.human.strategicFit}/5, risk ${c.human.risk}/5.${c.human.note ? ' Note: ' + esc(c.human.note) : ''}`)}
${evidenceLines(c)}
<p>Example tickets:</p>${examples(c)}`,
    )
    .join('');
  const others = cards.length - approved.length;
  const rest = others ? p(`<em>${others} other card(s) are still being scored or were rejected; they stay in AI Opportunity Radar.</em>`) : '';
  return head + (full ? `<h2>Approved cards in detail</h2>${full}` : p('No cards are approved yet.')) + rest;
}

/** Draft instructions for a Rovo agent that would handle this kind of work (only for agent/self-service ideas). */
export function draftAgentInstructions(c: IdeaCard): string {
  return [
    `You help ${c.requestingTeams.length > 3 ? 'employees in any team' : c.requestingTeams.map((t) => t.name).join(', ')} with requests like: "${c.typicalRequest}".`,
    `Handled today by: ${c.projects.map((x) => x.name).join(' and ')}.`,
    'Steps: 1) Confirm what the person needs and collect the details listed under "Data needed". 2) Answer from the linked policy or knowledge pages, or prepare the request. 3) If anything is missing or the case is an exception, create a ticket for the handling team with everything collected.',
    'Never invent policy, amounts or dates; quote the source page. Never act on money, access or personal data without a person approving.',
  ].join('\n');
}

/** Pilot brief page for an approved card. The Rovo agent may refine the wording with the person in chat. */
export function pilotBriefBody(c: IdeaCard, meta: { runId: string; createdAt: string }): string {
  const baseline =
    `${c.volume.perMonth} tickets a month` +
    (c.effort ? ` and ${c.effort.hoursPerMonth} h a month of logged handling time` : '') +
    (c.flow.reworkTickets ? `; ${pct(c.flow.reworkShare)} of tickets reopened` : '') +
    (c.flow.chains ? `; ${c.flow.handoffs} hand-offs between teams in ${c.flow.chains} cases` : '');
  return (
    panel('note', p(`Draft pilot brief created by AI Opportunity Radar on ${esc(meta.createdAt.slice(0, 10))} from mining run ${esc(meta.runId)}. A person approved this card; edit this page freely.`)) +
    `<h2>Goal</h2>${p(`Reduce the manual work in "${esc(cardTitle(c))}" with a <strong>${esc(c.solution.label)}</strong>: ${esc(c.solution.description)}`)}` +
    `<h2>Why this one</h2>${p(`${c.volume.tickets} tickets from ${esc(c.volume.first)} to ${esc(c.volume.last)}, handled in ${where(c)}, requested by ${c.requestingTeams.length} teams. Evidence Score ${c.evidence.score}/100; strategic fit ${c.human.strategicFit}/5, risk ${c.human.risk}/5.`)}${flowLine(c) ? p(flowLine(c) + '.') : ''}${evidenceLines(c)}` +
    `<h2>Scope</h2><ul><li>In scope: requests like the example tickets below.</li><li>Out of scope: exceptions a person must judge; keep them with ${where(c)}.</li></ul><p>Example tickets:</p>${examples(c)}` +
    `<h2>Data needed</h2><ul><li>The request details the handling team asks for today (read the example tickets above).</li><li>Policy or knowledge pages that answer the request.</li><li>Access for the solution to the systems it must read or update, under a named owner.</li></ul>` +
    `<h2>Success measures</h2><ul><li>Baseline: ${esc(baseline)}.</li><li>Target after 8 weeks: share of requests completed without a hand-off${c.flow.reworkTickets ? '; share reopened' : ''}; time logged per request; requester satisfaction.</li></ul>` +
    `<h2>Risks and controls</h2>${p(c.human.risk !== null && c.human.risk >= 4 ? 'Risk is scored high: keep a person approving every outcome during the pilot.' : 'Keep a person reviewing a sample of outcomes every week during the pilot.')}` +
    (c.solution.id === 'agent' || c.solution.id === 'self-service' || c.solution.id === 'assistant'
      ? `<h2>Draft instructions for a Rovo agent</h2><ac:structured-macro ac:name="code"><ac:plain-text-body><![CDATA[${draftAgentInstructions(c).replace(/]]>/g, ']]]]><![CDATA[>')}]]></ac:plain-text-body></ac:structured-macro>`
      : '') +
    `<h2>Next steps</h2><ol><li>Name a pilot owner and the handling team contact.</li><li>Confirm scope with ${where(c)}.</li><li>Build, run for 8 weeks, compare with the baseline.</li></ol>`
  );
}
