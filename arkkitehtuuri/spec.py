"""AI Opportunity Radar: architecture models drawn with the bank's generator (arkkitehtuurikuvat/01-context-layer/tools).

Status of Atlassian modules checked 2 Dec 2026 on developer.atlassian.com and verified by deploying the app to the Rovo
demo site (3 Dec 2026): Rovo agent with 5 actions, jira:globalPage Custom UI, async events consumer, Forge Storage.
Lessons from the live run: asUser is not available in async event consumers; apps cannot create Jira projects as the
user. No Forge LLM, no Teamwork Graph, no rovo:mcp.
"""

# ---------------------------------------------------------------- ABB: what the solution needs
ABB_USE = {
    "name": "AI Opportunity Radar – building blocks used (ABB)",
    "subtitle": "Which of the 17 context layer building blocks an AI opportunity portfolio needs · vendor-neutral",
    "consumers": "Leadership / AI and operations team · Portfolio workspace · AI agent",
    "sources": "Work tickets of business teams (IT, HR, finance, procurement, sales) · their links and status history · "
               "logged handling time",
    "map": {
        "01": ("gap", ["Not needed (no external agents)"]),
        "13": ("ga", ["Approved cards become a pilot brief and an executive summary page"]),
        "02": ("ga", ["Tickets grouped into recurring kinds of work, each card with counted evidence"]),
        "16": ("partial", ["Reads and writes with the user's permissions; a person approves"]),
        "03": ("ga", ["Agent explains scores and summarises tickets", "Never invents numbers"]),
        "04": ("ga", ["List cards", "Explain score", "Summarise tickets", "Start mining", "Create pilot brief"]),
        "05": ("gap", ["Not needed"]),
        "06": ("gap", ["Not needed"]),
        "07": ("ga", ["Kinds of work, solution types, levels (swappable pack)"]),
        "14": ("preview", ["Linked tickets across teams = hand-offs"]),
        "08": ("gap", ["Not needed"]),
        "09": ("ga", ["Ticket text read with source permissions"]),
        "17": ("ga", ["Status history (reopened = rework), logged time"]),
        "10": ("preview", ["Request date and requesting team from ticket fields"]),
        "15": ("preview", ["Period and tickets a month per card"]),
        "11": ("partial", ["Teams and counts, not people", "Audit log of runs, scores, approvals"]),
        "12": ("ga", ["Every count links to tickets", "Evidence Score factors shown", "Planted-pattern tests"]),
    },
}

# ---------------------------------------------------------------- SBB: Atlassian / Forge
SBB = {
    "name": "AI Opportunity Radar",
    "subtitle": "Which Atlassian product delivers each building block · Forge app with a Rovo agent, 5 Rovo actions, async events and Custom UI",
    "consumers": "Jira: AI Opportunity Radar (Apps) · Rovo Chat: AI Opportunity Radar agent · Confluence: executive summary and pilot briefs",
    "sources": "Jira: tickets of the chosen projects (summary, description, status history, issue links, worklogs)",
    "map": {
        "01": ("gap", ["Not used"]),
        "13": ("ga", ["CONFLUENCE REST API v2 creates pages", "only after a person approves (UI button or CREATE action)"]),
        "02": ("partial", ["FORGE function (our code): TF-IDF + average-linkage grouping, shared-core rule, cards with counted evidence"]),
        "16": ("ga", ["FORGE · api.asUser()", "UI reads tickets in steps as the user", "A person approves every write"]),
        "03": ("ga", ["ROVO · rovo:agent prompt", "Rank by Evidence Score", "No invented numbers"]),
        "04": ("ga", ["ROVO · 5 action modules:", "list-idea-cards", "explain-card-score", "summarise-card-tickets", "start-mining (TRIGGER)", "create-pilot-brief (CREATE)"]),
        "05": ("gap", ["Not used"]),
        "06": ("gap", ["Not used"]),
        "07": ("partial", ["Taxonomy pack: kinds of work, solution types, levels, synonyms"]),
        "14": ("ga", ["JIRA issue links between projects = hand-offs"]),
        "08": ("gap", ["Not used"]),
        "09": ("ga", ["JIRA REST API: search/jql with token paging", "Source permissions"]),
        "17": ("ga", ["JIRA changelog + status categories: reopened tickets", "Worklogs: handling time"]),
        "10": ("partial", ["Request date and requesting team from the ticket text"]),
        "15": ("partial", ["Months spanned, tickets a month"]),
        "11": ("ga", ["Runs on FORGE (Runs on Atlassian eligible)", "Audit log in FORGE STORAGE"]),
        "12": ("partial", ["Evidence Score 0–100 with three explained factors", "Tests: 12/12 planted patterns, 0 noise cards"]),
    },
}

# ---------------------------------------------------------------- request paths (on the SBB layout)
PATHS = {
    "path-portfolio.svg": {
        "title": "AI Opportunity Radar – request path: from tickets to an approved pilot",
        "subtitle": "Leader opens the radar (Jira > Apps), mines projects, scores and approves a card; the pilot brief goes to Confluence",
        "steps": [
            ("consumers", "Leader opens AI Opportunity Radar (Jira > Apps) and picks projects to mine"),
            ("platform", "Same service code as the Rovo actions (the page calls it through a Forge resolver)"),
            ("16", "Tickets are read in short steps as the signed-in user (api.asUser)"),
            ("09", "Jira search/jql, 100 tickets a page, token paging"),
            ("17", "Status history and worklogs: reopened tickets, logged time"),
            ("14", "Issue links across projects: hand-offs between teams"),
            ("02", "Async event consumer groups the staged tickets into cards (no LLM)"),
            ("07", "Taxonomy pack names the kind of work and suggests a solution type"),
            ("12", "Evidence Score: volume, fit, cross-silo reach; every count links to tickets"),
            ("11", "Cards show teams and counts, not people; audit log in Forge Storage"),
            ("consumers", "Leader scores strategic fit and risk, approves for a pilot"),
            ("13", "Pilot brief and executive summary written to Confluence as the user"),
        ],
        "notes": [
            "Faded blocks take no part. Mining is split: reading as the user (resolver steps), grouping in the background (async events, no user context needed).",
        ],
    },
    "path-rovo.svg": {
        "title": "AI Opportunity Radar – request path: Rovo agent",
        "subtitle": "Leader asks in Rovo Chat; the agent reads cards and tickets through actions and creates a pilot brief only for an approved card",
        "steps": [
            ("consumers", "Leader asks: what should we automate first? why does this card score so high?"),
            ("03", "Agent prompt: rank by Evidence Score, cite ticket keys, never invent numbers"),
            ("04", "list-idea-cards, explain-card-score, summarise-card-tickets"),
            ("16", "Every action runs with the user's permissions"),
            ("09", "summarise-card-tickets reads up to 12 of the card's own tickets"),
            ("12", "Answer quotes counts, factors and ticket links"),
            ("consumers", "Leader asks for a pilot brief; Rovo asks to confirm (CREATE)"),
            ("13", "create-pilot-brief: only for approved cards, idempotent"),
        ],
        "notes": [
            "Eval on the demo site 3 Dec 2026: rows 1–7 of evals/rovo-chat.md pass.",
        ],
    },
}

# ---------------------------------------------------------------- C4 level 2 and data model (build_c2 format)
C2 = {
    "atlassian-overview.svg": {
        "title": "AI Opportunity Radar – Atlassian solution overview",
        "subtitle": "Blue = Atlassian product or Forge module we use. Coral = our own code inside the Forge app. Updated 3 Dec 2026.",
        "height": 1090,
        "boundaries": [
            (60, 175, 1480, 180, "ATLASSIAN CLOUD · WHERE USERS WORK", "atl"),
            (60, 400, 1480, 330, "FORGE APP: AI OPPORTUNITY RADAR · hosted and run by Atlassian Forge", "ctx"),
            (60, 775, 1480, 175, "ATLASSIAN PLATFORM APIs · always called as the signed-in user (api.asUser)", "atl"),
        ],
        "person": ("lead", 640, 120, "Leader / AI team"),
        "containers": {
            "jira_page": (140, 225, "Opportunity Matrix", "[Jira > Apps]", "JIRA", "atl"),
            "rovo_chat": (500, 225, "Rovo Chat", "[talk to the agent]", "ROVO", "atl"),
            "conf_pages": (860, 225, "Summary + pilot briefs", "[Confluence pages]", "CONFLUENCE", "atl"),
            "m_ui": (140, 450, "Portfolio UI", "[Custom UI · jira:globalPage]", "FORGE MODULE", "atl"),
            "m_agent": (500, 450, "Radar agent", "[rovo:agent module]", "FORGE MODULE", "atl"),
            "m_action": (860, 450, "Rovo actions × 5", "[action modules]", "FORGE MODULE", "atl"),
            "m_queue": (1220, 450, "Grouping job", "[async events consumer]", "FORGE MODULE", "atl"),
            "f_resolver": (140, 610, "Portfolio backend", "[Forge resolver]", "OUR CODE", "ctx"),
            "f_score": (500, 610, "Evidence Score + rules", "[score, approve, pages]", "OUR CODE", "ctx"),
            "f_mine": (860, 610, "Miner", "[TF-IDF, grouping, cards]", "OUR CODE", "ctx"),
            "f_store": (1220, 610, "Cards & audit log", "[Forge Storage]", "FORGE", "atl"),
            "api_jira": (140, 825, "Jira REST API", "[search/jql, changelog, links]", "JIRA", "atl"),
            "api_conf": (860, 825, "Confluence REST API v2", "[create / update pages]", "CONFLUENCE", "atl"),
        },
        "arrows": [
            ("lead", "jira_page", "mines, scores", "call"),
            ("lead", "rovo_chat", "asks", "call"),
            ("lead", "conf_pages", "reads", "call"),
            ("jira_page", "m_ui", "renders", "call"),
            ("rovo_chat", "m_agent", "invokes", "call"),
            ("m_agent", "m_action", "calls", "key"),
            ("m_ui", "f_resolver", "invoke", "call"),
            ("f_resolver", "api_jira", "read as user", "key"),
            ("f_resolver", "m_queue", "queue grouping", "call"),
            ("m_queue", "f_mine", "", "call"),
            ("f_mine", "f_store", "cards", "call"),
            ("m_action", "f_score", "", "call"),
            ("f_score", "api_conf", "approved only", "key"),
        ],
        "notes": [
            "Atlassian products used: Jira (tickets, links, status history, worklogs, the app page), Confluence (summary and pilot briefs), Rovo (agent, actions, Chat), Forge (hosting, Custom UI, async events, Storage).",
            "Mining is split on purpose: async event consumers have no user context, so tickets are read as the user from the page (or the Rovo action) and only the CPU work runs in the background.",
            "No external servers, no LLM in the grouping (deterministic, explainable); Rovo does the language work on demand.",
        ],
    },
    "dynamic-write-path.svg": {
        "title": "AI Opportunity Radar – dynamic view: nothing is written until a person approves",
        "subtitle": "C4 dynamic diagram of the write path. Numbers give the order. Blue = Atlassian, coral = our code.",
        "height": 1080,
        "boundaries": [
            (60, 175, 1480, 170, "WHERE THE PERSON ACTS · JIRA AND ROVO", "atl"),
            (60, 390, 1480, 350, "FORGE APP", "ctx"),
            (60, 785, 1480, 160, "ATLASSIAN PLATFORM API · always as the signed-in user (api.asUser)", "atl"),
        ],
        "person": ("lead", 800, 120, "Leader"),
        "containers": {
            "ui": (180, 225, "Card detail", "[Opportunity Matrix, Custom UI]", "JIRA", "atl"),
            "rovo": (1180, 225, "Rovo Chat", "[radar agent]", "ROVO", "atl"),
            "resolver": (180, 450, "Portfolio backend", "[Forge resolver]", "OUR CODE", "ctx"),
            "rules": (680, 450, "Portfolio rules", "[approved only, idempotent]", "OUR CODE", "ctx"),
            "action": (1180, 450, "create-pilot-brief", "[action, CREATE verb]", "FORGE MODULE", "atl"),
            "store": (1180, 620, "Card + audit trail", "[Forge Storage]", "FORGE", "atl"),
            "conf": (680, 825, "Confluence REST API", "[create page]", "CONFLUENCE", "atl"),
        },
        "arrows": [
            ("lead", "ui", "1 scores fit + risk, approves, presses Create pilot brief", "key"),
            ("ui", "resolver", "2 invoke", "key"),
            ("resolver", "rules", "3 create brief for this card", "key"),
            ("rules", "store", "4 read card · 6 save page id + audit", "key"),
            ("rules", "conf", "5 create page as the user", "key"),
            ("lead", "rovo", "or asks in Rovo", "gov"),
            ("rovo", "action", "Rovo asks to confirm", "gov"),
            ("action", "rules", "same rules", "gov"),
        ],
        "notes": [
            "Step 4 refuses cards that are not approved; approval needs both people's scores (strategic fit, risk) and records who and when.",
            "Step 5 runs with the signed-in user's Confluence permissions: the app cannot write where the user could not.",
            "Step 6 makes it idempotent: a second request returns the existing page; a deleted page is created again. Rovo (grey) reaches the same rules and asks before a CREATE action.",
        ],
    },
    "data-model.svg": {
        "title": "AI Opportunity Radar – data model",
        "subtitle": "Concepts and relations. Core: an idea card is built only from tickets it can cite, and a person decides on it.",
        "height": 830,
        "boundaries": [
            (60, 190, 1480, 150, "PORTFOLIO (created and stored by the app in Forge Storage)", "ctx"),
            (60, 390, 1480, 150, "SOURCE DATA: JIRA (read by the app)", "ext"),
            (60, 600, 780, 150, "DECISIONS AND OUTPUTS", "ctx"),
        ],
        "person": ("lead", 1370, 140, "Leader"),
        "containers": {
            "run": (180, 230, "Mining run", "[projects, who, when]", "Forge Storage", "ctx"),
            "card": (520, 230, "Idea card", "[kind, solution, score]", "Forge Storage", "ctx"),
            "flow": (860, 230, "Flow", "[hand-offs, cases, path, rework]", "Forge Storage", "ctx"),
            "pack": (1250, 230, "Taxonomy pack", "[kinds, solution types, levels]", "code", "ctx"),
            "ticket": (180, 430, "Ticket", "[summary, text, request date]", "Jira issue", "ext"),
            "link": (520, 430, "Issue link", "[ticket in another project]", "Jira", "ext"),
            "history": (860, 430, "Status history", "[done → reopened]", "Jira changelog", "ext"),
            "worklog": (1250, 430, "Worklog", "[handling time]", "Jira", "ext"),
            "decision": (180, 640, "People's decision", "[fit, risk, status, who, when]", "Forge Storage", "ctx"),
            "page": (520, 640, "Pilot brief / summary", "[Confluence page]", "Confluence", "ext"),
        },
        "arrows": [
            ("lead", "decision", "scores, approves", "key"),
            ("run", "card", "builds 0..n", "call"),
            ("card", "ticket", "cites 6..n", "key"),
            ("card", "flow", "", "call"),
            ("pack", "card", "classifies", "call"),
            ("flow", "link", "counts", "call"),
            ("flow", "history", "counts", "call"),
            ("card", "worklog", "sums", "call"),
            ("card", "decision", "carried over on re-run", "call"),
            ("decision", "page", "approved → written", "key"),
        ],
        "notes": [
            "A group of tickets becomes a card only with at least 6 tickets and a shared core of 2 terms used by ≥ 55 % of them (no invented evidence).",
            "Re-runs keep people's decisions on the card that shares most of its tickets (Jaccard ≥ 0.5).",
            "Ticket text is staged only while grouping and then deleted; cards keep keys, counts and up to five example summaries.",
        ],
    },
}
