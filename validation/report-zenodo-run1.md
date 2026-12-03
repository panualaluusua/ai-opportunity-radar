# Validation on real tickets – Zenodo 7648117

Run 2026-12-03 with the business-teams pack as shipped (threshold 0.15, min 6 tickets, shared core 2 terms ≥ 55.00000000000001 %). Plan and criteria: `specs/06-validation/plan.md` (written before the run).

Data: "Classification of IT Support Tickets", Zenodo record 7648117 (CC BY 4.0), 2,229 real tickets of an IT support company, labelled by three IT professionals into 7 categories. Preparation: anonymisation tags such as [NAME] removed; first sentence used as summary.

## Verdict: does not work

| # | Metric | Result | Criterion | |
|---|---|---|---|---|
| M1 | Weighted card purity / cards ≥ 0.70 | 0.86 / 51 % | ≥ 0.75 and ≥ 70 % | **fail** |
| M1b | Lift over random groups of the same size | 0.49 (chance 0.37) | ≥ 0.20 | **pass** |
| M2 | Coverage | 76 % (1683 of 2229) | reported | |
| M3 | Blind review "one recurring request" | 66 % | ≥ 70 % | **fail** |
| M4 | Stable over 5 subsamples (≥ 4 of 5) | 71 % | ≥ 70 % | **pass** |
| M5 | Noise cards (review "no" and purity < 0.5) | 12 % | ≤ 10 % | **fail** |
| M6 | Counts and examples consistent | yes | 100 % | **pass** |

Language: 1226 tickets detected as English, 1003 other. Coverage English 79 %, other 71 %.

Label distribution: Support general 762, Fileservice 684, Software 222, O365 219, Active Directory 133, Computer-Services 106, EOL 103.

## Cards

| # | Blind name | Tickets | Evidence | Majority label | Purity | Review | Kind (pack) |
|---|---|---|---|---|---|---|---|
| 1 | File share access requests | 567 | 73 | Fileservice | 1.00 | yes | New starter set-up |
| 2 | Shared mailbox create/access | 197 | 72 | Support general | 0.97 | yes | New starter set-up |
| 3 | New user account (Basis/Light user) | 152 | 56 | Support general | 0.93 | yes | Recurring work (needs a closer look) |
| 4 | Install requests (printers and software) | 15 | 56 | Computer-Services | 0.53 | partly | Software and licence requests |
| 5 | Basis user tickets + email boilerplate mix | 116 | 54 | Support general | 0.63 | partly | Recurring work (needs a closer look) |
| 6 | End-of-life system removal (automated) | 104 | 54 | EOL | 0.99 | yes | Recurring work (needs a closer look) |
| 7 | Updates (mixed) | 18 | 54 | Support general | 0.61 | partly | Master data changes |
| 8 | AD directory entry creation | 11 | 52 | Support general | 0.91 | yes | Record set-up requests |
| 9 | Forwarded-ticket boilerplate mix | 93 | 50 | O365 | 0.41 | no | Recurring work (needs a closer look) |
| 10 | Missing security tool connection (automated) | 45 | 50 | Software | 1.00 | yes | Recurring work (needs a closer look) |
| 11 | Installations (mixed) | 7 | 50 | Software | 0.71 | partly | Software and licence requests |
| 12 | Vulnerability alerts | 35 | 49 | Support general | 0.60 | yes | Recurring work (needs a closer look) |
| 13 | Password reset | 6 | 49 | Active Directory | 0.67 | yes | Access and sign-in problems |
| 14 | Locked out | 6 | 49 | Active Directory | 0.50 | yes | Access and sign-in problems |
| 15 | Network folder access (PT) | 25 | 45 | Fileservice | 0.88 | yes | Recurring work (needs a closer look) |
| 16 | Host monitoring alarms | 21 | 44 | Support general | 1.00 | yes | Recurring work (needs a closer look) |
| 17 | New info on closed ticket (boilerplate) | 20 | 44 | Support general | 0.70 | no | Recurring work (needs a closer look) |
| 18 | Access requests (PT, mixed systems) | 20 | 44 | Active Directory | 0.30 | partly | Recurring work (needs a closer look) |
| 19 | Install order decisions | 6 | 44 | Software | 0.67 | yes | Exceptions and blocked work |
| 20 | Installations (PT) | 19 | 42 | Software | 0.53 | partly | Recurring work (needs a closer look) |
| 21 | User cancellation / offboarding (PT) | 14 | 41 | Active Directory | 0.86 | yes | Recurring work (needs a closer look) |
| 22 | Leaving employee | 14 | 41 | Active Directory | 0.64 | yes | Recurring work (needs a closer look) |
| 23 | BlackBerry Work issues | 13 | 40 | Support general | 1.00 | yes | Recurring work (needs a closer look) |
| 24 | Computer set-up and issues (ES) | 12 | 40 | Support general | 0.83 | partly | Recurring work (needs a closer look) |
| 25 | Printer installation (ES) | 16 | 39 | Computer-Services | 0.63 | yes | Recurring work (needs a closer look) |
| 26 | Folder access (ES) | 14 | 39 | Fileservice | 0.79 | yes | Recurring work (needs a closer look) |
| 27 | Install program or printer (PT) | 11 | 39 | Software | 0.64 | partly | Recurring work (needs a closer look) |
| 28 | Printer problems and access | 12 | 38 | Computer-Services | 1.00 | partly | Recurring work (needs a closer look) |
| 29 | 'Problems' mix (ES) | 10 | 38 | Support general | 0.30 | no | Recurring work (needs a closer look) |
| 30 | Phone, email and Okta | 10 | 36 | Support general | 0.60 | partly | Recurring work (needs a closer look) |
| 31 | Mobile devices | 8 | 36 | Support general | 0.88 | partly | Recurring work (needs a closer look) |
| 32 | 'Error' mix | 8 | 35 | Fileservice | 0.25 | no | Recurring work (needs a closer look) |
| 33 | 'Can't access' mix | 7 | 35 | Support general | 0.43 | no | Recurring work (needs a closer look) |
| 34 | 'Computer' mix | 7 | 35 | Support general | 0.29 | no | Recurring work (needs a closer look) |
| 35 | Planned maintenance notices | 7 | 35 | Support general | 1.00 | yes | Recurring work (needs a closer look) |
| 36 | Printer faults (PT) | 7 | 35 | Computer-Services | 1.00 | yes | Recurring work (needs a closer look) |
| 37 | 'Problem' mix | 6 | 34 | Support general | 0.50 | no | Recurring work (needs a closer look) |
| 38 | Power BI install and use | 6 | 34 | O365 | 1.00 | yes | Recurring work (needs a closer look) |
| 39 | Bank security plug-ins (PT) | 6 | 34 | Software | 1.00 | yes | Recurring work (needs a closer look) |
| 40 | Phone issues (ES) | 6 | 34 | Support general | 1.00 | partly | Recurring work (needs a closer look) |
| 41 | 'nicht möglich' mix (DE) | 6 | 31 | Support general | 0.67 | no | Recurring work (needs a closer look) |

## Sensitivity (not used for the verdict)

| Threshold | Cards | Coverage | Weighted purity |
|---|---|---|---|
| 0.1 | 47 | 81 % | 0.83 |
| 0.12 | 44 | 78 % | 0.85 |
| 0.15 | 41 | 76 % | 0.86 |
| 0.18 | 47 | 75 % | 0.87 |
| 0.2 | 47 | 73 % | 0.88 |
| 0.25 | 43 | 69 % | 0.90 |