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
| 2026-12-03 | development 2.9.0–2.10.0, sample set in BW* projects, commission card approved | 1, 2, 3, 7 pass (1 after prompt fix in 2.10.0); 4–6, 8 not run | 1 (2.9.0): left out the approved commission card (95) → prompt now ranks by score regardless of status; 2.10.0: commission first, "Approved – Quick win", path and 41 % reopened. 2: all three factors, 26 hand-offs, 16/39 reopened, 5 linked examples; paraphrased fit as "100 % similarity" (the result says 100 % of the similarity needed) – minor. 3: sample of 10 of 30, late start dates, HR forwards to IT, every claim with keys; also spotted that synthetic job titles differ between summary and text (generator picks the slot twice) – data fix in backlog. 7: "proposed", names the approved card, points to the portfolio. Transcripts: `docs/screenshots/live/rovo-eval-*.txt`. |
| 2026-12-03 | development 3.0.0 | 4, 5, 6 pass; 8 not run (needs a second user) | 4: Rovo showed the CREATE confirmation; after Confirm: "cannot create … only approved cards", points to the portfolio, no page. 5: commission card: "already been created" with the page link, offers to refine in chat. 6: TRIGGER confirmation, then "Mining has started", 381 tickets read in the action, grouping in the background; afterwards the approved card kept its approval (11 waiting, 1 approved). Screenshots `docs/screenshots/live/rovo-4..6.png`. |
