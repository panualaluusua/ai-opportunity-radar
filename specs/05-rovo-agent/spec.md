# Slice 5 – Rovo agent (bonus: Rovo agents)

Agent "AI Opportunity Radar" (`prompts/agent.md`), five actions, all asUser:
| Action | Verb | Does |
|---|---|---|
| list-idea-cards | GET | ranked cards from storage (no Jira call; fast) |
| explain-card-score | GET | one card: factors, why grouped, period, effort, people's scores, example links |
| summarise-card-tickets | GET | text of up to 12 of the card's own tickets (examples first) for the agent to summarise exceptions/hand-offs |
| start-mining | TRIGGER | queues a background run (never mines inside the 55 s action) |
| create-pilot-brief | CREATE | Confluence page for an approved card only; idempotent |

Cards are found by id or a few words (`findCard`). The agent never claims approval; approval is only in the UI.
Eval set: `evals/rovo-chat.md` (run on one-atlas-qtdv after deploy).
