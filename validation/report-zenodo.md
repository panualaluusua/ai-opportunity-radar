# Validation on real tickets – Zenodo 7648117

Run 2026-12-03 with the business-teams pack (threshold 0.15, min 6 tickets, shared core 2 terms ≥ 55 %, concentration ≥ 0.5). Plan and criteria: `specs/06-validation/plan.md` (written before the run).

Data: "Classification of IT Support Tickets", Zenodo record 7648117 (CC BY 4.0), 2,229 real tickets of an IT support company, labelled by three IT professionals into 7 categories. Preparation: anonymisation tags such as [NAME] removed; first sentence used as summary.

## Verdict: does not work

| # | Metric | Result | Criterion | |
|---|---|---|---|---|
| M1 | Weighted card purity / cards ≥ 0.70 | 0.94 / 68 % | ≥ 0.75 and ≥ 70 % | **fail** |
| M1b | Lift over random groups of the same size | 0.58 (chance 0.36) | ≥ 0.20 | **pass** |
| M2 | Coverage | 58 % (1296 of 2229) | reported | |
| M3 | Blind review "one recurring request" | 86 % | ≥ 70 % | **pass** |
| M4 | Stable over 5 subsamples (≥ 4 of 5) | 73 % | ≥ 70 % | **pass** |
| M5 | Noise cards (review "no" and purity < 0.5) | 5 % | ≤ 10 % | **pass** |
| M6 | Counts and examples consistent | yes | 100 % | **pass** |

Language: 1226 tickets detected as English, 1003 other. Coverage English 66 %, other 48 %.

Label distribution: Support general 762, Fileservice 684, Software 222, O365 219, Active Directory 133, Computer-Services 106, EOL 103.

## Cards

| # | Blind name | Tickets | Evidence | Majority label | Purity | Review | Kind (pack) |
|---|---|---|---|---|---|---|---|
| 1 | File share access requests | 567 | 73 | Fileservice | 1.00 | yes | New starter set-up |
| 2 | Shared mailbox create/access | 197 | 72 | Support general | 0.97 | yes | New starter set-up |
| 3 | New user account (Basis/Light user) | 152 | 56 | Support general | 0.93 | yes | Recurring work (needs a closer look) |
| 4 | Install requests (printers and software) | 15 | 56 | Computer-Services | 0.53 | partly | Software and licence requests |
| 5 | End-of-life system removal (automated) | 104 | 54 | EOL | 0.99 | yes | Recurring work (needs a closer look) |
| 6 | AD directory entry creation | 11 | 52 | Support general | 0.91 | yes | Record set-up requests |
| 7 | Missing security tool connection (automated) | 45 | 50 | Software | 1.00 | yes | Recurring work (needs a closer look) |
| 8 | Vulnerability alerts | 35 | 49 | Support general | 0.60 | yes | Recurring work (needs a closer look) |
| 9 | Locked out | 6 | 49 | Active Directory | 0.50 | yes | Access and sign-in problems |
| 10 | Network folder access (PT) | 25 | 45 | Fileservice | 0.88 | yes | Recurring work (needs a closer look) |
| 11 | Host monitoring alarms | 21 | 44 | Support general | 1.00 | yes | Recurring work (needs a closer look) |
| 12 | New info on closed ticket (boilerplate) | 20 | 44 | Support general | 0.70 | no | Recurring work (needs a closer look) |
| 13 | Install order decisions | 6 | 44 | Software | 0.67 | yes | Exceptions and blocked work |
| 14 | User cancellation / offboarding (PT) | 14 | 41 | Active Directory | 0.86 | yes | Recurring work (needs a closer look) |
| 15 | Leaving employee | 14 | 41 | Active Directory | 0.64 | yes | Recurring work (needs a closer look) |
| 16 | BlackBerry Work issues | 13 | 40 | Support general | 1.00 | yes | Recurring work (needs a closer look) |
| 17 | Folder access (ES) | 14 | 39 | Fileservice | 0.79 | yes | Recurring work (needs a closer look) |
| 18 | Install program or printer (PT) | 11 | 39 | Software | 0.64 | partly | Recurring work (needs a closer look) |
| 19 | 'Can't access' mix | 7 | 35 | Support general | 0.43 | no | Recurring work (needs a closer look) |
| 20 | Planned maintenance notices | 7 | 35 | Support general | 1.00 | yes | Recurring work (needs a closer look) |
| 21 | Power BI install and use | 6 | 34 | O365 | 1.00 | yes | Recurring work (needs a closer look) |
| 22 | Bank security plug-ins (PT) | 6 | 34 | Software | 1.00 | yes | Recurring work (needs a closer look) |

## Sensitivity (not used for the verdict)

| Threshold | Cards | Coverage | Weighted purity |
|---|---|---|---|
| 0.1 | 23 | 63 % | 0.89 |
| 0.12 | 23 | 58 % | 0.94 |
| 0.15 | 22 | 58 % | 0.94 |
| 0.18 | 25 | 58 % | 0.94 |
| 0.2 | 24 | 58 % | 0.94 |
| 0.25 | 24 | 56 % | 0.95 |