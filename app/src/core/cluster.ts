// Deterministic grouping of tickets into recurring kinds of work (slice 2, decision in specs/00-spike/plan.md):
// TF-IDF weighted unigram+bigram vectors, cosine similarity, average-linkage agglomerative clustering with a
// similarity threshold. No LLM. Same input → same clusters.

export type Vec = Map<string, number>;

export interface Doc {
  id: string;
  features: Map<string, number>;
}

/** Sublinear TF × smoothed IDF, L2-normalised. Terms seen in only one document are dropped (they cannot link docs). */
export function tfidf(docs: Doc[]): Map<string, Vec> {
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.features.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const n = docs.length;
  const out = new Map<string, Vec>();
  for (const d of docs) {
    const v: Vec = new Map();
    let norm = 0;
    for (const [t, c] of d.features) {
      const f = df.get(t)!;
      if (f < 2) continue;
      const w = (1 + Math.log(c)) * Math.log((1 + n) / (1 + f));
      if (w <= 0) continue;
      v.set(t, w);
      norm += w * w;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [t, w] of v) v.set(t, w / norm);
    out.set(d.id, v);
  }
  return out;
}

export function cosine(a: Vec, b: Vec): number {
  if (a.size > b.size) [a, b] = [b, a];
  let s = 0;
  for (const [t, w] of a) {
    const x = b.get(t);
    if (x) s += w * x;
  }
  return s;
}

export interface ClusterOptions {
  /** Merge while the average similarity between two groups is at least this. */
  threshold: number;
}

/**
 * Average-linkage agglomerative clustering. Returns groups of doc ids (largest first, ties by first id).
 * O(n²) memory; fine for the few thousand tickets one mining run handles.
 */
export function agglomerate(ids: string[], vecs: Map<string, Vec>, o: ClusterOptions): string[][] {
  const n = ids.length;
  const sim: Float64Array[] = ids.map(() => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    const vi = vecs.get(ids[i])!;
    for (let j = i + 1; j < n; j++) {
      const s = cosine(vi, vecs.get(ids[j])!);
      sim[i][j] = s;
      sim[j][i] = s;
    }
  }
  const size = new Array<number>(n).fill(1);
  const alive = new Array<boolean>(n).fill(true);
  const members: number[][] = ids.map((_, i) => [i]);
  const best = new Array<number>(n).fill(-1);
  const bestSim = new Float64Array(n).fill(-1);
  const refresh = (i: number) => {
    best[i] = -1;
    bestSim[i] = -1;
    for (let j = 0; j < n; j++) {
      if (j !== i && alive[j] && sim[i][j] > bestSim[i]) {
        bestSim[i] = sim[i][j];
        best[i] = j;
      }
    }
  };
  for (let i = 0; i < n; i++) refresh(i);
  for (;;) {
    let a = -1;
    for (let i = 0; i < n; i++) if (alive[i] && best[i] >= 0 && (a < 0 || bestSim[i] > bestSim[a])) a = i;
    if (a < 0 || bestSim[a] < o.threshold) break;
    const b = best[a];
    // Lance–Williams update for average linkage: merged row is the size-weighted mean.
    for (let k = 0; k < n; k++) {
      if (!alive[k] || k === a || k === b) continue;
      const s = (sim[a][k] * size[a] + sim[b][k] * size[b]) / (size[a] + size[b]);
      sim[a][k] = s;
      sim[k][a] = s;
    }
    size[a] += size[b];
    members[a].push(...members[b]);
    alive[b] = false;
    refresh(a);
    for (let k = 0; k < n; k++) {
      if (!alive[k] || k === a) continue;
      if (best[k] === a || best[k] === b) refresh(k);
      else if (sim[k][a] > bestSim[k]) {
        bestSim[k] = sim[k][a];
        best[k] = a;
      }
    }
  }
  return members
    .filter((_, i) => alive[i])
    .map((m) => m.sort((x, y) => x - y).map((i) => ids[i]))
    .sort((x, y) => y.length - x.length || x[0].localeCompare(y[0]));
}

/** Mean vector of a group, then the members ranked by similarity to it (most typical first). */
export function centralMembers(group: string[], vecs: Map<string, Vec>): Array<{ id: string; sim: number }> {
  const c: Vec = new Map();
  for (const id of group) for (const [t, w] of vecs.get(id)!) c.set(t, (c.get(t) ?? 0) + w / group.length);
  return group.map((id) => ({ id, sim: cosine(vecs.get(id)!, c) })).sort((a, b) => b.sim - a.sim || a.id.localeCompare(b.id));
}

/** Highest-weight terms of a group's mean vector (labels, kind-of-work matching). */
export function topTerms(group: string[], vecs: Map<string, Vec>, k = 8): string[] {
  const c = new Map<string, number>();
  for (const id of group) for (const [t, w] of vecs.get(id)!) c.set(t, (c.get(t) ?? 0) + w);
  return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, k).map(([t]) => t);
}

/** Cohesion: mean pairwise similarity inside the group (0..1). Used by the Evidence Score "fit" factor. */
export function cohesion(group: string[], vecs: Map<string, Vec>): number {
  if (group.length < 2) return 1;
  let s = 0;
  let c = 0;
  for (let i = 0; i < group.length; i++)
    for (let j = i + 1; j < group.length; j++) {
      s += cosine(vecs.get(group[i])!, vecs.get(group[j])!);
      c++;
    }
  return s / c;
}

/** Terms present in at least `share` of the group's tickets, most shared first (the group's "shared core"). */
export function coreTerms(group: string[], vecs: Map<string, Vec>, share: number): Array<{ term: string; share: number }> {
  const c = new Map<string, number>();
  for (const id of group) for (const t of vecs.get(id)!.keys()) c.set(t, (c.get(t) ?? 0) + 1);
  return [...c.entries()]
    .map(([term, n]) => ({ term, share: n / group.length }))
    .filter((x) => x.share >= share)
    .sort((a, b) => b.share - a.share || a.term.localeCompare(b.term));
}
