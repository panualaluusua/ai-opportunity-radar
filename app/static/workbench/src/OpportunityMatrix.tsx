// Main view: bubble matrix of the idea cards. Horizontal: volume (tickets a month). Vertical: automation potential.
// Bubble area: logged handling hours a month. Purple = crosses team lines (silo path shown), red dashed ring = rework.
import { useMemo, useState } from 'react';
import type { IdeaCard } from '../../../src/core/card';
import { cardTitle } from '../../../src/core/portfolio';

const W = 900;
const H = 520;
const M = { l: 64, r: 24, t: 24, b: 56 };
const REWORK = 0.25;

const short = (s: string, n = 30) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/** Short bubble label: the person's name for the card, else its two most shared terms (preferring a phrase). */
export function bubbleLabel(c: IdeaCard): string {
  if (c.human.title) return short(c.human.title);
  if (c.name && c.name.length <= 34) return c.name;
  const [first, ...rest] = c.core;
  if (!first) return short(c.typicalRequest);
  const used = new Set(first.term.split(' '));
  const free = rest.filter((t) => !t.term.split(' ').some((w) => used.has(w)));
  const second = free.find((t) => t.term.includes(' ') && t.share >= 0.5) ?? free[0];
  const label = second ? `${first.term} · ${second.term}` : first.term;
  return short(label.charAt(0).toUpperCase() + label.slice(1));
}

const niceStep = (max: number) => {
  const raw = max / 5;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw;
};

export function OpportunityMatrix({ cards, selected, onSelect }: { cards: IdeaCard[]; selected: string | null; onSelect: (id: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const shown = cards.filter((c) => c.human.status !== 'rejected');
  const g = useMemo(() => {
    const step = niceStep(Math.max(1, ...shown.map((c) => c.volume.perMonth)) * 1.1);
    const maxX = step * Math.ceil((Math.max(1, ...shown.map((c) => c.volume.perMonth)) * 1.1) / step);
    const minY = Math.max(0, Math.floor((Math.min(100, ...shown.map((c) => c.automationPotential)) - 15) / 10) * 10);
    const maxH = Math.max(1, ...shown.map((c) => c.effort?.hoursPerMonth ?? 0));
    const x = (v: number) => M.l + (v / maxX) * (W - M.l - M.r);
    const y = (v: number) => H - M.b - ((v - minY) / (100 - minY)) * (H - M.t - M.b);
    const r = (c: IdeaCard) => 10 + 26 * Math.sqrt((c.effort?.hoursPerMonth ?? 0) / maxH);
    // Labels: try right, left, above, below each bubble; take the first spot that hits no bubble and no label.
    const circles = shown.map((c) => ({ id: c.id, cx: x(c.volume.perMonth), cy: y(c.automationPotential), r: r(c) }));
    const placed: Array<{ x0: number; x1: number; y0: number; y1: number }> = [];
    const labels = new Map<string, { x: number; y: number; anchor: 'start' | 'middle' | 'end' }>();
    const overlap = (b: { x0: number; x1: number; y0: number; y1: number }, self: string) =>
      placed.filter((p) => b.x0 < p.x1 && b.x1 > p.x0 && b.y0 < p.y1 && b.y1 > p.y0).length * 2 +
      circles.filter((k) => k.id !== self && b.x0 < k.cx + k.r && b.x1 > k.cx - k.r && b.y0 < k.cy + k.r && b.y1 > k.cy - k.r).length +
      (b.x0 < M.l || b.x1 > W - M.r || b.y0 < M.t ? 5 : 0);
    for (const c of [...shown].sort((a, b) => b.evidence.score - a.evidence.score)) {
      const k = circles.find((q) => q.id === c.id)!;
      const w = 6.6 * bubbleLabel(c).length;
      const tries: Array<{ x: number; y: number; anchor: 'start' | 'middle' | 'end'; box: { x0: number; x1: number; y0: number; y1: number } }> = [
        { x: k.cx + k.r + 5, y: k.cy + 4, anchor: 'start', box: { x0: k.cx + k.r + 5, x1: k.cx + k.r + 5 + w, y0: k.cy - 8, y1: k.cy + 6 } },
        { x: k.cx - k.r - 5, y: k.cy + 4, anchor: 'end', box: { x0: k.cx - k.r - 5 - w, x1: k.cx - k.r - 5, y0: k.cy - 8, y1: k.cy + 6 } },
        { x: k.cx, y: k.cy - k.r - 6, anchor: 'middle', box: { x0: k.cx - w / 2, x1: k.cx + w / 2, y0: k.cy - k.r - 20, y1: k.cy - k.r - 4 } },
        { x: k.cx, y: k.cy + k.r + 15, anchor: 'middle', box: { x0: k.cx - w / 2, x1: k.cx + w / 2, y0: k.cy + k.r + 2, y1: k.cy + k.r + 18 } },
      ];
      for (const dy of [-16, 16, -30, 30]) {
        for (const t of tries.slice(0, 2)) tries.push({ ...t, y: t.y + dy, box: { ...t.box, y0: t.box.y0 + dy, y1: t.box.y1 + dy } });
      }
      const best = tries.map((t, i) => ({ t, o: overlap(t.box, c.id) + i * 0.001 })).sort((a, b) => a.o - b.o)[0].t;
      placed.push(best.box);
      labels.set(c.id, { x: best.x, y: best.y, anchor: best.anchor });
    }
    const xTicks = Array.from({ length: Math.round(maxX / step) + 1 }, (_, i) => step * i);
    const vols = shown.map((c) => c.volume.perMonth).sort((a, b) => a - b);
    const median = vols.length ? vols[Math.floor(vols.length / 2)] : maxX / 2;
    const yTicks = Array.from({ length: 1 + (100 - minY) / 10 }, (_, i) => minY + i * 10);
    return { x, y, r, labels, xTicks, yTicks, maxX, minY, median };
  }, [shown]);
  const midX = g.x(g.median);
  const midY = g.y(75);
  const focus = shown.find((c) => c.id === (hover ?? selected));

  return (
    <section className="opp">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Opportunity matrix: volume against automation potential" className="opp-svg">
        <rect x={midX} y={M.t} width={W - M.r - midX} height={midY - M.t} className="q q-first" />
        <text x={W - M.r - 8} y={M.t + 18} textAnchor="end" className="q-label">Automate first</text>
        <text x={M.l + 8} y={M.t + 18} className="q-label">Quick fixes</text>
        <text x={W - M.r - 8} y={H - M.b - 10} textAnchor="end" className="q-label">Redesign the process</text>
        <text x={M.l + 8} y={H - M.b - 10} className="q-label">Watch</text>
        {g.xTicks.map((t) => (
          <g key={`x${t}`}>
            <line x1={g.x(t)} x2={g.x(t)} y1={M.t} y2={H - M.b} className="grid-line" />
            <text x={g.x(t)} y={H - M.b + 18} textAnchor="middle" className="tick">{Number.isInteger(t) ? t : t.toFixed(1)}</text>
          </g>
        ))}
        {g.yTicks.map((t) => (
          <g key={`y${t}`}>
            <line x1={M.l} x2={W - M.r} y1={g.y(t)} y2={g.y(t)} className="grid-line" />
            <text x={M.l - 8} y={g.y(t) + 4} textAnchor="end" className="tick">{t}</text>
          </g>
        ))}
        <line x1={midX} x2={midX} y1={M.t} y2={H - M.b} className="mid-line" />
        <line x1={M.l} x2={W - M.r} y1={midY} y2={midY} className="mid-line" />
        <text x={(M.l + W - M.r) / 2} y={H - 12} textAnchor="middle" className="axis">Volume: tickets a month →</text>
        <text transform={`translate(18 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle" className="axis">Automation potential →</text>
        {[...shown]
          .sort((a, b) => (b.effort?.hoursPerMonth ?? 0) - (a.effort?.hoursPerMonth ?? 0))
          .map((c) => {
            const cx = g.x(c.volume.perMonth);
            const cy = g.y(c.automationPotential);
            const l = g.labels.get(c.id)!;
            const on = c.id === selected || c.id === hover;
            return (
              <g
                key={c.id}
                className={`bubble ${c.crossFunctional ? 'xfn' : ''} ${c.human.status} ${on ? 'on' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${cardTitle(c)}: ${c.volume.perMonth} tickets a month, automation potential ${c.automationPotential}`}
                onClick={() => onSelect(c.id)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(c.id)}
                onMouseEnter={() => setHover(c.id)}
                onMouseLeave={() => setHover(null)}
              >
                {c.flow.reworkShare >= REWORK && <circle cx={cx} cy={cy} r={g.r(c) + 5} className="rework-ring" />}
                <circle cx={cx} cy={cy} r={g.r(c)} />
                {c.projects.length > 1 && (
                  <text x={cx} y={cy + 4} textAnchor="middle" className="silo-count">{c.projects.length}</text>
                )}
                <text x={l.x} y={l.y} textAnchor={l.anchor} className="b-label">{bubbleLabel(c)}</text>
              </g>
            );
          })}
      </svg>
      <div className="legend small">
        <span><i className="dot xfn" /> Crosses team lines (number = handling teams)</span>
        <span><i className="dot" /> One team</span>
        <span><i className="dot ring" /> {Math.round(REWORK * 100)} % or more reopened (rework)</span>
        <span>Bubble size = logged hours a month</span>
        <span>Automation potential = solution-type fit and how alike the tickets are</span>
        <span>Dashed lines: median volume, potential 75</span>
      </div>
      {focus && (
        <div className="focus" aria-live="polite">
          <strong>{cardTitle(focus)}</strong>
          <span className="small">
            {focus.volume.tickets} tickets · {focus.volume.perMonth}/month · potential {focus.automationPotential} · Evidence {focus.evidence.score}
            {focus.effort ? ` · ${focus.effort.hoursPerMonth} h/month` : ''}
          </span>
          <SiloPath card={focus} />
          {focus.flow.reworkTickets > 0 && <span className="tag rework">{Math.round(focus.flow.reworkShare * 100)} % reopened</span>}
        </div>
      )}
    </section>
  );
}

/** Silo badges: the teams a card's work passes through, in the usual order when hand-offs are linked. */
export function SiloPath({ card }: { card: IdeaCard }) {
  const order = card.flow.path.length > 1 ? card.flow.path : card.projects.map((p) => p.key);
  if (order.length < 2) return null;
  const name = (k: string) => card.projects.find((p) => p.key === k)?.name ?? k;
  return (
    <span className="silo" title={card.flow.path.length > 1 ? 'Usual order of the linked hand-offs' : 'Teams handling this work'}>
      {order.map((k, i) => (
        <span key={k}>
          {i > 0 && <span className="arrow">{card.flow.path.length > 1 ? '→' : '·'}</span>}
          <span className="silo-badge">{name(k)}</span>
        </span>
      ))}
    </span>
  );
}
