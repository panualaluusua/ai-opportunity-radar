import { useCallback, useEffect, useMemo, useState } from 'react';
import { invoke, router } from '@forge/bridge';
import type { IdeaCard } from '../../../src/core/card';
import type { CardIndex, MiningRun } from '../../../src/service/miningService';
import { cardTitle, QUADRANT_LABEL, quadrant, type Quadrant } from '../../../src/core/portfolio';

type Outcome<T> = { ok: true; value: T } | { ok: false; error: string };
type Portfolio = { index: CardIndex | null; cards: IdeaCard[]; run: MiningRun | null };
type View = 'cards' | 'matrix' | 'publish';

// invoke() may wrap the body as { body, metadata }; unwrap either form.
async function call<T>(fn: string, payload?: Record<string, unknown>): Promise<T> {
  const r = (await invoke<T>(fn, payload)) as unknown;
  if (r && typeof r === 'object' && !Array.isArray(r) && 'body' in r && Object.keys(r).every((k) => k === 'body' || k === 'metadata')) {
    return (r as { body: T }).body;
  }
  return r as T;
}

const open = (url: string) => router.open(url).catch(() => undefined);
function Link({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} onClick={(e) => (e.preventDefault(), open(href))}>
      {children}
    </a>
  );
}

const ACTIVE = ['queued', 'fetching', 'grouping'];
const pct = (x: number) => `${Math.round(x * 100)} %`;

export function App() {
  const [data, setData] = useState<Portfolio | null>(null);
  const [view, setView] = useState<View>('cards');
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showSample, setShowSample] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await call<Portfolio>('portfolio'));
    } catch (e) {
      setError(String(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const running = !!data?.run && ACTIVE.includes(data.run.status);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [running, load]);

  const updateCard = (c: IdeaCard) => setData((d) => d && { ...d, cards: d.cards.map((x) => (x.id === c.id ? c : x)) });
  const card = data?.cards.find((c) => c.id === selected) ?? null;

  if (!data) return <div className="wb muted">Loading the portfolio…</div>;
  const empty = !data.index;

  return (
    <div className="wb">
      <header className="wb-head">
        <div>
          <h1>AI Opportunity Radar</h1>
          <p className="muted">Recurring work found in your Jira tickets, as AI idea cards with evidence. The app proposes; people score and decide.</p>
        </div>
        <MineControl data={data} running={running} onStarted={load} onError={setError} />
      </header>

      {error && (
        <div className="banner error" role="alert">
          {error} <button className="link" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
      {notice && (
        <div className="banner ok" role="status">
          {notice} <button className="link" onClick={() => setNotice(null)}>Dismiss</button>
        </div>
      )}
      {data.run && <RunStatus run={data.run} />}

      {((empty && !running) || showSample) && (
        <SampleSetup
          onDone={async (keys) => {
            setShowSample(false);
            // Mining only reads tickets and writes the app's own storage, so it starts right away.
            const r = await call<{ ok: boolean; error?: string }>('startMining', { projects: keys });
            if (!r.ok) setError(r.error ?? 'Could not start mining.');
            else setNotice(`Sample tickets are in ${keys.join(', ')}. Mining them now; the cards appear in a moment.`);
            load();
          }}
          onCancel={empty && !running ? undefined : () => setShowSample(false)}
        />
      )}

      {!empty && data.index && (
        <>
          <Summary index={data.index} cards={data.cards} />
          <CrossSilo cards={data.cards} onOpen={(id) => (setSelected(id), setView('cards'))} />
          <nav className="tabs" role="tablist">
            {(['cards', 'matrix', 'publish'] as View[]).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'tab on' : 'tab'} onClick={() => setView(v)}>
                {v === 'cards' ? `Idea cards (${data.cards.length})` : v === 'matrix' ? 'Portfolio matrix' : `Publish (${data.cards.filter((c) => c.human.status === 'approved').length} approved)`}
              </button>
            ))}
            <span className="spacer" />
            <button className="link small" onClick={() => setShowSample(true)}>Sample data…</button>
          </nav>
          {view === 'cards' && (
            <div className={card ? 'split' : ''}>
              <CardGrid cards={data.cards} selected={selected} onSelect={setSelected} />
              {card && <CardDetail key={card.id} card={card} onChange={updateCard} onClose={() => setSelected(null)} onError={setError} onNotice={setNotice} />}
            </div>
          )}
          {view === 'matrix' && <Matrix cards={data.cards} onOpen={(id) => (setSelected(id), setView('cards'))} />}
          {view === 'publish' && <Publish cards={data.cards} onError={setError} onNotice={setNotice} onPublished={load} />}
        </>
      )}
    </div>
  );
}

// ---- mining ------------------------------------------------------------------------------------------------------

function MineControl({ data, running, onStarted, onError }: { data: Portfolio; running: boolean; onStarted: () => void; onError: (e: string) => void }) {
  const [open, setOpen] = useState(false);
  const [projects, setProjects] = useState<Array<{ key: string; name: string }>>([]);
  const [picked, setPicked] = useState<string[]>(data.index?.projects ?? []);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) call<Array<{ key: string; name: string }>>('projects').then(setProjects).catch(() => undefined);
  }, [open]);
  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  async function start() {
    setBusy(true);
    const r = await call<{ ok: boolean; error?: string }>('startMining', { projects: picked });
    setBusy(false);
    if (!r.ok) return onError(r.error ?? 'Could not start mining.');
    setOpen(false);
    onStarted();
  }
  return (
    <div className="mine">
      <button className="primary" disabled={running} onClick={() => setOpen((o) => !o)}>
        {running ? 'Mining…' : 'Mine tickets'}
      </button>
      {open && (
        <div className="popover" role="dialog" aria-label="Choose projects to mine">
          <h4>Which Jira projects?</h4>
          <p className="muted small">The app reads their tickets with your permissions, in the background, and rebuilds the cards. Scores people gave carry over.</p>
          <div className="chips">
            {projects.map((p) => (
              <label key={p.key} className={picked.includes(p.key) ? 'chip on' : 'chip'}>
                <input type="checkbox" checked={picked.includes(p.key)} onChange={() => toggle(p.key)} /> {p.key} <span className="muted">{p.name}</span>
              </label>
            ))}
            {!projects.length && <span className="muted small">Loading projects…</span>}
          </div>
          <div className="row">
            <button className="primary" disabled={!picked.length || busy} onClick={start}>
              Start mining {picked.length ? `(${picked.length})` : ''}
            </button>
            <button onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function RunStatus({ run }: { run: MiningRun }) {
  if (run.status === 'done' && !run.partial) return null;
  if (run.status === 'failed') return <div className="banner error">Mining run failed: {run.error}</div>;
  if (run.status === 'done') return <div className="banner warn">The last run stopped early after {run.fetched} tickets; the cards cover those tickets.</div>;
  const label = run.status === 'queued' ? 'Waiting to start' : run.status === 'fetching' ? `Reading tickets: ${run.fetched} so far` : 'Grouping tickets into cards';
  return (
    <div className="banner info progress" role="status">
      <span className="spinner" aria-hidden /> {label} in {run.projects.join(', ')}. This runs in the background; you can leave the page.
    </div>
  );
}

// ---- sample data -------------------------------------------------------------------------------------------------

type Targets = { setName: string; tickets: number; roles: Array<{ role: string; defaultKey: string; name: string; count: number }>; projects: Array<{ key: string; name: string }> };
type Plan = { setName: string; roles: Array<{ role: string; key: string; name: string; exists: boolean }>; steps: Array<{ id: string; label: string; tickets?: number[]; existing?: number; createProject?: true }>; ticketsToCreate: number };

function SampleSetup({ onDone, onCancel }: { onDone: (keys: string[]) => void; onCancel?: () => void }) {
  const [t, setT] = useState<Targets | null>(null);
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [plan, setPlan] = useState<Plan | null>(null);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    call<Outcome<Targets>>('sampleTargets').then((r) => {
      if (!r.ok) return setErr(r.error);
      setT(r.value);
      setKeys(Object.fromEntries(r.value.roles.map((x) => [x.role, x.defaultKey])));
    });
  }, []);
  const targets = () => t!.roles.map((r) => ({ role: r.role, key: keys[r.role], name: `${r.name} (sample)` }));
  async function review() {
    setBusy(true);
    setErr(null);
    const r = await call<Outcome<Plan>>('samplePlan', { targets: targets() });
    setBusy(false);
    if (r.ok) setPlan(r.value);
    else setErr(r.error);
  }
  async function run() {
    if (!plan) return;
    setBusy(true);
    for (let i = done; i < plan.steps.length; i++) {
      const r = await call<Outcome<unknown>>('sampleStep', { targets: targets(), stepId: plan.steps[i].id });
      if (!r.ok) {
        setErr(`${plan.steps[i].label}: ${r.error} You can retry; finished steps are not repeated.`);
        setBusy(false);
        return;
      }
      setDone(i + 1);
    }
    setBusy(false);
    onDone(plan.roles.map((x) => x.key));
  }
  if (!t) return <section className="card">{err ? <div className="banner error">{err}</div> : <span className="muted">Loading…</span>}</section>;
  return (
    <section className="card sample">
      <h2>Try it with sample data</h2>
      <p>
        No idea cards yet. Load <strong>{t.tickets} synthetic tickets</strong> from <strong>{t.setName}</strong> into four Jira projects (IT, HR, Finance,
        Procurement), then mine them. Use your own projects any time with <em>Mine tickets</em>.
      </p>
      {!plan && (
        <>
          <table>
            <thead>
              <tr><th>Team</th><th>Tickets</th><th>Jira project key</th></tr>
            </thead>
            <tbody>
              {t.roles.map((r) => (
                <tr key={r.role}>
                  <td>{r.name}</td>
                  <td>{r.count}</td>
                  <td>
                    <input className="short" value={keys[r.role] ?? ''} aria-label={`Project key for ${r.name}`} onChange={(e) => setKeys({ ...keys, [r.role]: e.target.value.toUpperCase() })} />
                    {t.projects.some((p) => p.key === keys[r.role]) ? <span className="tag">existing</span> : <span className="tag after">will be created</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="row">
            <button className="primary" disabled={busy} onClick={review}>Review what will be created</button>
            {onCancel && <button onClick={onCancel}>Cancel</button>}
          </div>
        </>
      )}
      {plan && (
        <div className="confirm">
          <p>
            <strong>This writes to your Jira as you:</strong> {plan.steps.filter((s) => s.createProject).length} new project(s) and {plan.ticketsToCreate} tickets with
            logged time. Tickets already there are not created again. Every ticket says it is synthetic.
          </p>
          <ul className="small">
            {plan.roles.map((r) => (
              <li key={r.role}>{r.key} {r.exists ? '(existing project)' : `– new project "${r.name}"`}</li>
            ))}
          </ul>
          <div className="meter" aria-label="Progress"><span style={{ width: `${(100 * done) / plan.steps.length}%` }} /></div>
          <p className="small muted">{done} of {plan.steps.length} steps{busy && done < plan.steps.length ? `: ${plan.steps[done].label}` : ''}</p>
          <div className="row">
            <button className="primary" disabled={busy || done === plan.steps.length} onClick={run}>{done ? 'Continue' : 'Create sample data'}</button>
            <button disabled={busy} onClick={() => (setPlan(null), setDone(0))}>Back</button>
          </div>
        </div>
      )}
      {err && <div className="banner error">{err}</div>}
    </section>
  );
}

// ---- portfolio views ---------------------------------------------------------------------------------------------

function Summary({ index, cards }: { index: CardIndex; cards: IdeaCard[] }) {
  const covered = cards.reduce((n, c) => n + c.volume.tickets, 0);
  const waiting = cards.filter((c) => c.human.status === 'proposed').length;
  const hours = cards.reduce((n, c) => n + (c.effort?.hoursPerMonth ?? 0), 0);
  return (
    <section className="stats" aria-label="Summary">
      <div><strong>{index.ticketsRead}</strong><span>tickets read in {index.projects.join(', ')}</span></div>
      <div><strong>{cards.length}</strong><span>idea cards covering {covered} tickets ({pct(covered / Math.max(1, index.ticketsRead))})</span></div>
      <div><strong>{Math.round(hours)} h</strong><span>logged a month on this work</span></div>
      <div><strong>{waiting}</strong><span>waiting for people to score</span></div>
    </section>
  );
}

function CrossSilo({ cards, onOpen }: { cards: IdeaCard[]; onOpen: (id: string) => void }) {
  const cross = cards.filter((c) => c.crossFunctional);
  if (!cross.length) return null;
  return (
    <section className="cross" aria-label="Cross-functional findings">
      <h3>Work bouncing between teams</h3>
      {cross.map((c) => (
        <button key={c.id} className="cross-item" onClick={() => onOpen(c.id)}>
          <span className="flow">{c.projects.map((p) => p.name).join(' ⇄ ')}</span>
          <span>
            <strong>{c.volume.tickets} tickets</strong> like “{c.typicalRequest}” are handled in {c.projects.length} teams
            {c.effort ? `, ${c.effort.hoursPerMonth} h logged a month` : ''}.
          </span>
        </button>
      ))}
    </section>
  );
}

const STATUS_LABEL = { proposed: 'Proposed', approved: 'Approved for pilot', rejected: 'Rejected' } as const;

function Score({ value, size = 'md' }: { value: number; size?: 'md' | 'lg' }) {
  const band = value >= 75 ? 'high' : value >= 55 ? 'mid' : 'low';
  return (
    <span className={`score ${band} ${size}`} title="Evidence Score (0–100): volume + fit + cross-silo reach">
      {value}
    </span>
  );
}

function CardGrid({ cards, selected, onSelect }: { cards: IdeaCard[]; selected: string | null; onSelect: (id: string) => void }) {
  const [filter, setFilter] = useState<'all' | IdeaCard['human']['status']>('all');
  const shown = cards.filter((c) => filter === 'all' || c.human.status === filter);
  return (
    <section>
      <div className="row filters" role="group" aria-label="Filter by status">
        {(['all', 'proposed', 'approved', 'rejected'] as const).map((f) => (
          <button key={f} className={filter === f ? 'chip on' : 'chip'} onClick={() => setFilter(f)}>
            {f === 'all' ? 'All' : STATUS_LABEL[f]} ({f === 'all' ? cards.length : cards.filter((c) => c.human.status === f).length})
          </button>
        ))}
      </div>
      <div className="grid">
        {shown.map((c) => (
          <button key={c.id} className={`idea ${selected === c.id ? 'sel' : ''} ${c.human.status}`} onClick={() => onSelect(c.id)}>
            <div className="idea-top">
              <Score value={c.evidence.score} />
              <div>
                <div className="kind">{c.kind.label}</div>
                <h4>{c.human.title ?? c.typicalRequest}</h4>
              </div>
            </div>
            <div className="badges">
              <span className="tag">{c.volume.tickets} tickets</span>
              <span className="tag">{c.volume.perMonth}/month</span>
              {c.crossFunctional && <span className="tag cross">Cross-functional</span>}
              <span className="tag sol">{c.solution.label}</span>
              <span className="tag">{c.level.label} level</span>
            </div>
            <div className="small muted">{c.projects.map((p) => `${p.key} ${p.tickets}`).join(' · ')} · {c.requestingTeams.length} requesting teams</div>
            <div className={`state ${c.human.status}`}>{c.human.status === 'proposed' ? QUADRANT_LABEL[quadrant(c)] : STATUS_LABEL[c.human.status]}</div>
          </button>
        ))}
      </div>
    </section>
  );
}

function Factor({ name, f }: { name: string; f: { points: number; max: number; detail: string } }) {
  return (
    <div className="factor">
      <div className="row spread"><strong>{name}</strong><span>{f.points} / {f.max}</span></div>
      <div className="meter"><span style={{ width: `${(100 * f.points) / f.max}%` }} /></div>
      <div className="small muted">{f.detail}</div>
    </div>
  );
}

function Scale({ label, value, onPick, disabled, low, high }: { label: string; value: number | null; onPick: (n: number) => void; disabled: boolean; low: string; high: string }) {
  return (
    <div className="scale">
      <span className="lbl">{label}</span>
      <div role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={value === n} className={value === n ? 'on' : ''} disabled={disabled} onClick={() => onPick(n)}>
            {n}
          </button>
        ))}
      </div>
      <span className="small muted">1 = {low}, 5 = {high}</span>
    </div>
  );
}

function CardDetail({ card, onChange, onClose, onError, onNotice }: {
  card: IdeaCard; onChange: (c: IdeaCard) => void; onClose: () => void; onError: (e: string) => void; onNotice: (n: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(card.human.note);
  const [title, setTitle] = useState(card.human.title ?? '');
  const locked = card.human.status !== 'proposed';
  async function act(fn: string, payload: Record<string, unknown>, ok?: string) {
    setBusy(true);
    const r = await call<Outcome<IdeaCard>>(fn, { cardId: card.id, ...payload });
    setBusy(false);
    if (!r.ok) return onError(r.error);
    onChange(r.value);
    if (ok) onNotice(ok);
  }
  const [spaces, setSpaces] = useState<Array<{ id: string; key: string; name: string }>>([]);
  const [space, setSpace] = useState('');
  const [site, setSite] = useState('');
  useEffect(() => {
    if (card.human.status !== 'approved') return;
    call<string>('siteUrl').then(setSite).catch(() => undefined);
    if (card.human.pilotBriefPageId) return;
    call<Outcome<Array<{ id: string; key: string; name: string }>>>('spaces').then((r) => {
      if (!r.ok) return;
      setSpaces(r.value);
      setSpace((s) => s || r.value[0]?.id || '');
    });
  }, [card.human.status, card.human.pilotBriefPageId]);
  const pageUrl = (id: string) => `${site.replace(/\/$/, '')}/wiki/pages/viewpage.action?pageId=${id}`;
  async function brief() {
    setBusy(true);
    const r = await call<Outcome<{ pageId: string; title: string; created: boolean }>>('pilotBrief', { cardId: card.id, spaceId: space || undefined });
    setBusy(false);
    if (!r.ok) return onError(r.error);
    onChange({ ...card, human: { ...card.human, pilotBriefPageId: r.value.pageId } });
    onNotice(r.value.created ? `Pilot brief "${r.value.title}" created in Confluence.` : 'The pilot brief already exists.');
  }
  return (
    <aside className="detail card" aria-label="Card detail">
      <div className="row spread">
        <span className="kind">{card.kind.label} · {card.level.label} level</span>
        <button className="link" onClick={onClose} aria-label="Close card">Close</button>
      </div>
      <h2>{cardTitle(card)}</h2>
      <p className="muted">Typical request: “{card.typicalRequest}”</p>

      <div className="evidence">
        <Score value={card.evidence.score} size="lg" />
        <div className="factors">
          <Factor name="Volume" f={card.evidence.volume} />
          <Factor name="Fit" f={card.evidence.fit} />
          <Factor name="Cross-silo reach" f={card.evidence.reach} />
        </div>
      </div>

      <h3>Evidence</h3>
      <ul className="plain facts">
        <li><strong>{card.volume.tickets} tickets</strong> ({pct(card.volume.share)} of those read), {card.volume.first} → {card.volume.last}, about {card.volume.perMonth} a month</li>
        <li>Handled in: {card.projects.map((p) => `${p.name} (${p.tickets})`).join(', ')}</li>
        <li>Requested by {card.requestingTeams.length} teams: {card.requestingTeams.slice(0, 5).map((t) => `${t.name} ${t.tickets}`).join(', ')}{card.requestingTeams.length > 5 ? ', …' : ''}</li>
        <li>{card.effort ? `${card.effort.hoursPerMonth} h a month of logged handling time (${card.effort.ticketsWithEffort} of ${card.volume.tickets} tickets have time logged)` : 'No handling time logged'}</li>
        <li>Grouped because most tickets share: {card.core.map((x) => `“${x.term}” ${pct(x.share)}`).join(', ')}</li>
      </ul>
      <h4>Example tickets</h4>
      <ul className="plain examples">
        {card.examples.map((e) => (
          <li key={e.key}><Link href={e.url}>{e.key}</Link> {e.summary}</li>
        ))}
      </ul>

      <h3>Suggested solution: {card.solution.label}</h3>
      <p className="small">{card.solution.reason} <span className="muted">{card.solution.description}</span></p>

      <h3>People’s assessment</h3>
      {locked && <p className="small muted">{STATUS_LABEL[card.human.status]} on {card.human.decidedAt?.slice(0, 10)}. Move it back to Proposed to change the scores.</p>}
      <Scale label="Strategic fit" value={card.human.strategicFit} disabled={busy || locked} low="no link to our goals" high="core to our goals" onPick={(n) => act('score', { strategicFit: n })} />
      <Scale label="Risk" value={card.human.risk} disabled={busy || locked} low="low" high="high (money, personal data, safety)" onPick={(n) => act('score', { risk: n })} />
      <label className="field">
        Note <textarea rows={2} value={note} disabled={busy || locked} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== card.human.note && act('score', { note })} />
      </label>
      <label className="field">
        Card name <input value={title} placeholder={cardTitle({ ...card, human: { ...card.human, title: null } })} disabled={busy} onChange={(e) => setTitle(e.target.value)} onBlur={() => title !== (card.human.title ?? '') && act('rename', { title })} />
      </label>
      <div className="row decision">
        {card.human.status === 'proposed' ? (
          <>
            <button className="primary" disabled={busy || card.human.strategicFit === null || card.human.risk === null} onClick={() => act('decide', { status: 'approved' }, 'Approved for a pilot. Publish it or create its pilot brief.')}>
              Approve for pilot
            </button>
            <button disabled={busy} onClick={() => act('decide', { status: 'rejected' })}>Reject</button>
            {(card.human.strategicFit === null || card.human.risk === null) && <span className="small muted">Score fit and risk to approve.</span>}
          </>
        ) : (
          <>
            {card.human.status === 'approved' && !card.human.pilotBriefPageId && (
              <>
                <select aria-label="Confluence space for the pilot brief" value={space} onChange={(e) => setSpace(e.target.value)}>
                  {spaces.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.key})</option>)}
                </select>
                <button className="primary" disabled={busy || !space} onClick={brief}>Create pilot brief</button>
              </>
            )}
            {!card.human.pilotBriefPageId && <button disabled={busy} onClick={() => act('decide', { status: 'proposed' })}>Back to proposed</button>}
            {card.human.pilotBriefPageId && card.human.status === 'approved' && (
              <span className="small ok">Pilot brief created: {site ? <Link href={pageUrl(card.human.pilotBriefPageId)}>open in Confluence</Link> : 'in Confluence'}</span>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

function Matrix({ cards, onOpen }: { cards: IdeaCard[]; onOpen: (id: string) => void }) {
  const cells: Quadrant[] = ['strategic-bet', 'quick-win', 'not-now', 'nice-to-have'];
  const unscored = cards.filter((c) => quadrant(c) === 'unscored' && c.human.status !== 'rejected');
  const hint: Record<string, string> = {
    'quick-win': 'Strong evidence, people want it',
    'strategic-bet': 'People want it, thinner evidence',
    'nice-to-have': 'Strong evidence, lower priority or higher risk',
    'not-now': 'Thin evidence and lower priority',
  };
  return (
    <section>
      <p className="muted small">Horizontal: Evidence Score from the tickets (70 or more is strong). Vertical: strategic fit minus risk, scored by people.</p>
      <div className="matrix">
        {cells.map((q) => (
          <div key={q} className={`cell ${q}`}>
            <h4>{QUADRANT_LABEL[q]}</h4>
            <div className="small muted">{hint[q]}</div>
            {cards.filter((c) => quadrant(c) === q && c.human.status !== 'rejected').map((c) => (
              <button key={c.id} className="pill" onClick={() => onOpen(c.id)}>
                <Score value={c.evidence.score} /> {cardTitle(c)}
              </button>
            ))}
          </div>
        ))}
      </div>
      {!!unscored.length && (
        <>
          <h3>Waiting for scoring ({unscored.length})</h3>
          <div className="row">
            {unscored.map((c) => (
              <button key={c.id} className="pill" onClick={() => onOpen(c.id)}><Score value={c.evidence.score} /> {c.typicalRequest}</button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Publish({ cards, onError, onNotice, onPublished }: { cards: IdeaCard[]; onError: (e: string) => void; onNotice: (n: string) => void; onPublished: () => void }) {
  const approved = useMemo(() => cards.filter((c) => c.human.status === 'approved'), [cards]);
  const [spaces, setSpaces] = useState<Array<{ id: string; key: string; name: string }> | null>(null);
  const [space, setSpace] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    call<Outcome<Array<{ id: string; key: string; name: string }>>>('spaces').then((r) => {
      if (!r.ok) return onError(r.error);
      setSpaces(r.value);
      if (r.value[0]) setSpace(r.value[0].id);
    });
  }, [onError]);
  async function publish() {
    setBusy(true);
    const r = await call<Outcome<{ pageId: string; created: boolean; approved: number }>>('publish', { spaceId: space });
    setBusy(false);
    setConfirm(false);
    if (!r.ok) return onError(r.error);
    onNotice(`${r.value.created ? 'Created' : 'Updated'} the "AI idea portfolio" page with ${r.value.approved} approved card(s).`);
    onPublished();
  }
  return (
    <section className="card">
      <h2>Publish approved cards to Confluence</h2>
      <p>The page "AI idea portfolio" gets every approved card in full (evidence, scores, ticket links) and a table of the other cards. Publishing again updates the same page.</p>
      {!approved.length ? (
        <div className="banner warn">No approved cards yet. Score a card’s strategic fit and risk, then approve it.</div>
      ) : (
        <ul className="plain">{approved.map((c) => <li key={c.id}><Score value={c.evidence.score} /> {cardTitle(c)}</li>)}</ul>
      )}
      <div className="row">
        <label>
          Space{' '}
          <select value={space} onChange={(e) => setSpace(e.target.value)} disabled={!spaces?.length}>
            {spaces?.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.key})</option>)}
          </select>
        </label>
        <button className="primary" disabled={!approved.length || !space || busy} onClick={() => setConfirm(true)}>Publish…</button>
      </div>
      {confirm && (
        <div className="confirm">
          <p><strong>Write to Confluence as you?</strong> {approved.length} approved card(s) go to "AI idea portfolio" in {spaces?.find((s) => s.id === space)?.name}.</p>
          <div className="row">
            <button className="primary" disabled={busy} onClick={publish}>Publish</button>
            <button onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}
