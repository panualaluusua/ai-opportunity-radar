# Slice 6 – plan

Checked 1 Dec 2026 (developer.atlassian.com via Forge MCP): POST /wiki/api/v2/pages and PUT /wiki/api/v2/pages/{id}
need `write:page:confluence`; GET /wiki/api/v2/spaces needs `read:space:confluence`; Jira project search and
transitions are covered by `read:jira-work` / `write:jira-work`. UI resolver runtime limit is 25 s.

- `src/core/sampleData.ts` (pure): `SampleSet` types, `planSampleSteps`, `sopPageBody`, `remainingRevisions`,
  `recordIssueFields`, `letterPageBody`. No FDA names.
- `src/rulepacks/fda/sampleData.ts`: the FDA sample set (data only, no imports, so the seed scripts can import it
  with `node --experimental-strip-types`). `RulePack.sampleData?: SampleSet`.
- `src/service/sampleService.ts`: `sampleTargets`, `samplePlan`, `runSampleStep` on injected writer clients
  (`ConfluenceWriter`, Jira client extended with project list, transitions). Re-checks existence inside each step.
- Forge adapters in `src/platform/forgePlatform.ts` (asUser). Audit via `appendAudit`-style KVS record
  `audit:<at>:<rand>` with action `sample-data`.
- Resolver: `sampleTargets`, `samplePlan`, `sampleStep`.
- Workbench: card on the start screen: selects, "Review" → confirmation box with counts → step loop with progress →
  open the letter case, record projects prefilled. Note that Confluence search may need a minute to index new pages.
- Seed scripts import the data module instead of their own copies.
- Known: SOP pages are recorded "now", so they show `EFFECTIVE_BEFORE_RECORDED` (backlog item, decided separately).
