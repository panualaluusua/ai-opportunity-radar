# Install AI Opportunity Radar

**[Install AI Opportunity Radar on your Atlassian site](INSTALL-LINK-COMES-WITH-THE-PRODUCTION-DEPLOY)**

About 10 minutes on an empty site. You need Jira admin rights to create the five sample projects (step 3).

1. Open the link above and choose your site.
2. **Select Confluence as well as Jira** on the install screen (Confluence is optional, so it is not pre-selected).
   Without Confluence the app works, but cannot publish the executive summary or create pilot briefs.
3. **Create five empty Jira projects for the sample data** (Projects > Create project, any business or software
   template). Forge apps cannot create projects for you. Use these keys (or your own; you can type them in step 4):

   | Key | Name |
   |---|---|
   | `BWIT` | IT Service Desk (sample) |
   | `BWHR` | People HR (sample) |
   | `BWFIN` | Finance (sample) |
   | `BWPRC` | Procurement (sample) |
   | `BWSAL` | Sales Operations (sample) |

4. In Jira: **Apps > AI Opportunity Radar**. The first time, press **Allow access** (the app reads and writes only with
   your own permissions). Under *Try it with sample data*, check that all five keys say **ready**, press **Review what
   will be created**, then **Create sample data**. It writes 381 synthetic tickets of a fictional company with logged
   time, reopened tickets and links between teams (about 10 minutes; keep the page open). Mining starts by itself.
5. The **Opportunity Matrix** shows 12 idea cards. The two purple bubbles with a red ring are work that bounces through
   three teams: open **Commission · correct** (Sales Operations → Finance → People, 39 tickets, 41 % reopened). Score
   strategic fit and risk, **Approve for pilot**, choose a Confluence space and **Create pilot brief**.
6. **Publish executive summary**: choose a space; the page lists the approved cards with their evidence.
7. Rovo Chat (sites with Rovo): pick the *AI Opportunity Radar* agent and ask "What should we automate first?" or
   "Why does the commission card score so high?".

Your own data: **Mine tickets** and pick any Jira projects you can see. Nothing is written to Jira or Confluence until
you approve a card and press a publish or pilot-brief button.
