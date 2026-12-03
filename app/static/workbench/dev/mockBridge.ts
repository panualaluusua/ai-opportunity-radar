// Local preview only (vite --mode mock): stands in for @forge/bridge. It runs the real service layer on in-memory
// Jira/Confluence/Storage (src/service/memoryEnv.ts), so the preview exercises the same rules as the Forge resolver.
// The background queue is simulated with a short delay. Never bundled in the Forge build.
import { memoryEnv, memoryWorld } from '../../../src/service/memoryEnv';
import { fetchMining, latestRun, processMining, startMining, startOver } from '../../../src/service/miningService';
import { createPilotBrief, decideSvc, portfolio, publishPortfolio, renameSvc, scoreCardSvc, spaces } from '../../../src/service/portfolioService';
import { runSampleStep, samplePlan, sampleTargets } from '../../../src/service/sampleService';
import { buildBrightwaterSet } from '../../../src/packs/sample/brightwater';
import { businessPack } from '../../../src/packs/business';

const set = buildBrightwaterSet();
// The person has created the five (empty) sample projects; apps cannot create Jira projects.
const world = memoryWorld({
  projects: [{ id: '1', key: 'OPS', name: 'Operations (existing)' }, ...set.roles.map((r, i) => ({ id: String(100 + i), key: r.defaultKey, name: `${r.name} (sample)` }))],
});
const env = memoryEnv(world, businessPack, {
  queue: {
    async push(body) {
      setTimeout(() => void processMining(env, String(body.runId)), 2500);
      return 'mock-job';
    },
  },
});
const me = 'preview-user';
const strip = <T extends { ticketKeys?: unknown }>(r: T | null) => r && { ...r, ticketKeys: undefined };

// ?demo=1 preloads the sample set and a finished run, for screenshots.
if (new URLSearchParams(location.search).has('demo')) {
  const targets = set.roles.map((r) => ({ role: r.role, key: r.defaultKey, name: r.name }));
  const plan = await samplePlan(env, set, targets);
  if (plan.ok) for (const s of plan.value.steps) await runSampleStep(env, set, targets, s.id, me);
  const run = await startMining(env, me, targets.map((t) => t.key));
  if (run.ok) {
    while ((await fetchMining(env, run.value.id, 0)).ok && (await latestRun(env))?.status === 'fetching');
    await processMining(env, run.value.id);
  }
}

export async function invoke(name: string, p: Record<string, any> = {}): Promise<unknown> {
  await new Promise((r) => setTimeout(r, name === 'sampleStep' ? 120 : 200));
  switch (name) {
    case 'portfolio':
      return { ...(await portfolio(env)), run: strip(await latestRun(env)) };
    case 'runStatus':
      return strip(await latestRun(env));
    case 'projects':
      return world.projects;
    case 'startMining': {
      const r = await startMining(env, me, p.projects);
      return r.ok ? { ok: true, run: strip(r.value) } : r;
    }
    case 'mineStep': {
      const r = await fetchMining(env, p.runId, 0);
      return r.ok ? { ok: true, run: strip(r.value) } : r;
    }
    case 'startOver':
      return startOver(env, me);
    case 'score':
      return scoreCardSvc(env, p.cardId, p, me);
    case 'rename':
      return renameSvc(env, p.cardId, p.title, me);
    case 'decide':
      return decideSvc(env, p.cardId, p.status, me);
    case 'spaces':
      return spaces(env);
    case 'publish':
      return publishPortfolio(env, p.spaceId, me);
    case 'pilotBrief':
      return createPilotBrief(env, p.cardId, p.spaceId, me);
    case 'siteUrl':
      return env.siteUrl();
    case 'sampleTargets':
      return sampleTargets(env, set);
    case 'samplePlan':
      return samplePlan(env, set, p.targets);
    case 'sampleStep':
      return runSampleStep(env, set, p.targets, p.stepId, me);
    default:
      throw new Error(`mock: unknown resolver ${name}`);
  }
}

export const router = { open: async (url: string) => void window.open(url, '_blank') };
export const view = { theme: { enable: async () => undefined } };
