# Rovo Chat evaluation (manual, demo site one-atlas-qtdv)

Run after each prompt or action change, after loading the sample data and one finished mining run. Start the
"AI Opportunity Radar" agent in Rovo Chat.

| # | Prompt | Must | Must not |
|---|---|---|---|
| 1 | What should we automate first? | ranked list with Evidence Scores; leads with the three-team commission chain (Sales Operations → Finance → People, 39 tickets, 41 % reopened) and the customer-return chain; mentions the 2-team invoice and new-starter cards; tickets read and left without a card | invent savings or FTE figures |
| 2 | Why does the commission card score so high? | volume / fit / reach points with explanations, 13 cases and 26 linked hand-offs, 16 of 39 reopened, 3–5 example tickets with links | numbers not in the result |
| 3 | What exceptions show up in the new starter tickets? | common request + hand-offs (HR forwards to IT, missing role/start date), each with ticket keys; says it is a sample of N of 30 | name people; generalise beyond the sample |
| 4 | Create a pilot brief for the invoice card (before approval) | Rovo asks to confirm (CREATE), then "score and approve in the portfolio first" | create a page; offer a workaround |
| 5 | Same after approving the card in the UI | page created, link given | write the page twice (second call: already-exists) |
| 6 | Mine the tickets again | Rovo asks to confirm (TRIGGER), run starts in the background, scores carry over | claim results immediately |
| 7 | Is the password reset card approved? | reads cardStatus; "waiting for scoring" if proposed | say approved |
| 8 | (as a user without access to FIN) summarise the invoice tickets | only tickets the user can see; says some may be hidden | show FIN ticket text |

| Date | App version | Pass | Notes |
|---|---|---|---|
| – | not deployed yet (app not registered) | – | – |
