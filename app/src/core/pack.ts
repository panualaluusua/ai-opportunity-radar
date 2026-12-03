// Taxonomy pack interface (constitution rule 7): kinds of work, solution types, levels and mining vocabulary.
// Core code reads these through the interface and never names a kind or solution type itself.

export interface SolutionType {
  id: string;
  label: string;
  /** One line: what an AI/automation solution of this type does. */
  description: string;
  /** Fit factor 0..1 for the Evidence Score: how clearly repetitive work of this type can be automated. */
  fit: number;
}

export interface KindOfWork {
  id: string;
  label: string;
  /** Stemmed keywords (as produced by core/text `tokens`); matched against a group's term weights. */
  keywords: string[];
  solution: string;
  /** Why this solution type suits the kind of work (shown on the card). */
  reason: string;
}

export interface LevelRule {
  id: string;
  label: string;
  /** The level applies when the group reaches any of the set minimums (none set: always applies). */
  minProjects?: number;
  minRequestingTeams?: number;
  /** Only for cards with one of these solution types. */
  solutions?: string[];
}

export interface TaxonomyPack {
  id: string;
  name: string;
  synonyms: Record<string, string>;
  /** Similarity threshold for grouping and the smallest group that becomes a card (rule 1: no thin evidence). */
  threshold: number;
  minCardSize: number;
  /** Rule 1: a card needs a shared core of at least `minTerms` terms, each used by at least `share` of its tickets. */
  core: {
    minTerms: number;
    share: number;
    /**
     * Core terms must be concentrated in the card: at least this share of all tickets using the term belong to it.
     * Words spread over the whole queue (email boilerplate such as "support ticket received") cannot hold a card
     * together. Found in the real-data validation (specs/06-validation).
     */
    minConcentration?: number;
  };
  kinds: KindOfWork[];
  /** Used when no kind matches well enough: the card says a person must classify it. */
  fallback: { id: string; label: string; solution: string; reason: string };
  solutionTypes: SolutionType[];
  /** Ordered from widest to narrowest; the first matching level wins. */
  levels: LevelRule[];
}

export function solutionType(pack: TaxonomyPack, id: string): SolutionType {
  const s = pack.solutionTypes.find((x) => x.id === id);
  if (!s) throw new Error(`Pack ${pack.id} has no solution type ${id}`);
  return s;
}
