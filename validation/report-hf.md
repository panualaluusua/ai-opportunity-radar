# Held-out check and business impact – HF customer-support-tickets (synthetic)

Run 2026-12-03, radar frozen after the Zenodo run. Plan: `specs/06-validation/plan-heldout.md`. Sample A: 3000 English tickets (seed 2026) of 16338 in the file.

| # | Metric | Result | Criterion | |
|---|---|---|---|---|
| M1 | Weighted queue purity / cards ≥ 0.70 | 0.55 / 21 % | ≥ 0.75 and ≥ 70 % | **fail** |
| M1b | Lift over random groups | 0.17 (chance 0.38) | ≥ 0.20 | **fail** |
| M2 | Coverage | 9 % (280 of 3000) | reported | |
| M3 | Blind "one recurring request" | 75 % | ≥ 70 % | **pass** |
| M4 | Stable (≥ 4 of 5 subsamples) | 32 % | ≥ 70 % | **fail** |
| M5 | Noise cards | 15 % | ≤ 10 % | **fail** |
| B1 | Share of all tickets in the 5 largest cards | 3 % | ≥ 20 % | **fail** |
| B2 | Share of all tickets in cards a manager would act on | 2 % | ≥ 25 % | **fail** |
| B3 | Carded tickets with a concrete solution type | 4 % | ≥ 50 % | **fail** |

## Cards (sample A)

| Blind name | Tickets | Queue (majority) | Purity | Review | Act | Solution (pack) |
|---|---|---|---|---|---|---|
| Billing options and payment plans questions | 26 | Billing and Payments | 1.00 | yes | act | To be decided |
| Digital strategy service inquiries | 24 | Product Support | 0.21 | yes | maybe | To be decided |
| Login difficulties | 10 | Technical Support | 0.50 | yes | act | Self-service |
| UI improvement requests | 9 | Technical Support | 0.33 | yes | maybe | To be decided |
| Zapier integration questions | 9 | Technical Support | 0.44 | yes | act | To be decided |
| Healthcare data security solution inquiries | 9 | Billing and Payments | 0.33 | yes | maybe | To be decided |
| Application crashes (various causes) | 9 | Technical Support | 0.67 | partly | maybe | To be decided |
| Google Nest / connectivity mix | 9 | Product Support | 0.44 | no | no | To be decided |
| Scalability capability questions | 9 | Customer Service | 0.33 | yes | act | To be decided |
| Low campaign engagement | 8 | Product Support | 0.75 | yes | maybe | To be decided |
| Ad campaign underperformance | 7 | General Inquiry | 0.43 | yes | maybe | To be decided |
| API integration questions | 7 | Technical Support | 0.57 | yes | act | To be decided |
| Unauthorized access attempts (healthcare) | 7 | Product Support | 0.43 | yes | maybe | To be decided |
| Project dashboard timeouts | 7 | Technical Support | 1.00 | yes | maybe | To be decided |
| Update billing details requests | 7 | Billing and Payments | 1.00 | yes | act | To be decided |
| Netgear mesh network mix | 7 | Technical Support | 0.57 | partly | no | To be decided |
| Medical data security protocol requests | 7 | Technical Support | 0.43 | yes | maybe | To be decided |
| IBM SPSS help | 7 | Customer Service | 0.43 | partly | maybe | To be decided |
| Integration instruction requests (various tools) | 7 | Customer Service | 1.00 | partly | maybe | To be decided |
| 'Writing to report an issue' boilerplate | 7 | Customer Service | 0.43 | no | no | To be decided |
| Website downtime | 7 | IT Support | 0.86 | yes | maybe | To be decided |
| Zoho CRM mix | 7 | Billing and Payments | 0.29 | no | no | To be decided |
| 'Hope this message reaches you' boilerplate | 7 | Billing and Payments | 0.43 | no | no | To be decided |
| Campaign metrics decline | 7 | Technical Support | 0.57 | yes | maybe | To be decided |
| Investment returns forecast discrepancies | 6 | Returns and Exchanges | 1.00 | yes | maybe | To be decided |
| ASUS Xonar (promotion vs performance) | 6 | Billing and Payments | 0.50 | partly | no | To be decided |
| Monday.com integration issues | 6 | IT Support | 0.50 | partly | maybe | To be decided |
| Connectivity / downtime incidents | 6 | IT Support | 0.67 | partly | no | To be decided |
| Digital campaigns halted | 6 | Technical Support | 0.67 | yes | maybe | To be decided |
| Complaints about digital strategy results | 6 | Customer Service | 0.67 | yes | maybe | To be decided |
| Red Enterprise Linux mix | 6 | IT Support | 0.33 | no | no | To be decided |
| Healthcare data security service inquiries | 6 | Returns and Exchanges | 0.33 | yes | maybe | To be decided |
| Investment optimisation guidance | 6 | Technical Support | 0.17 | yes | maybe | To be decided |
| Online engagement decline | 6 | Technical Support | 0.33 | yes | maybe | To be decided |