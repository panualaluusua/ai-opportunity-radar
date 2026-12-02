// Spike (slice 0): hello resolver + async event consumer writing to Forge Storage.
import Resolver from '@forge/resolver';
import { Queue } from '@forge/events';
import { kvs } from '@forge/kvs';

const queue = new Queue({ key: 'radar-mining' });
const resolver = new Resolver();

resolver.define('ping', async () => ({ ok: true, at: new Date().toISOString() }));
resolver.define('spikeStart', async () => {
  const runId = `spike-${Date.now()}`;
  await kvs.set(`spike:${runId}`, { state: 'queued' });
  const { jobId } = await queue.push({ body: { runId } });
  return { runId, jobId };
});
resolver.define('spikeStatus', async ({ payload }) => (await kvs.get(`spike:${String(payload.runId)}`)) ?? null);

export const portfolioResolver = resolver.getDefinitions();

export async function miningConsumer(event: { body: { runId: string } }) {
  const started = Date.now();
  await new Promise((r) => setTimeout(r, 40_000)); // longer than the 25 s resolver limit on purpose
  await kvs.set(`spike:${event.body.runId}`, { state: 'done', ms: Date.now() - started });
}
