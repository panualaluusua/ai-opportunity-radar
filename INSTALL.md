# Install AI Opportunity Radar

**[Install AI Opportunity Radar on your Atlassian site](https://developer.atlassian.com/console/install/3752bdf8-7c5e-48e2-a8c8-d1bbcae391da?signature=AYABeBhihpGAgIKrCh0BUwb1z50AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB5YaJfuJiEqN2ntYvB8I98QAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDEyNnnmo%2F9SKChxEbwIBEIA7I5rSUGw%2BcB0uGTBeDznahCAK3UKfnVH3sBHZQ%2BuM1tTMXoE4mN%2BQmi%2F6DBsQDy2xsJlB%2FTQ7BgId%2BRwAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFNWLLUs7Bn1V2OlsXx0zFFAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMEEKbySZwQ5ZahF9%2BAgEQgDsl3Lik%2BTzm7H8O0lEvE18w8FCu4UpHXhr%2F2sEOr5G6KVQO%2B%2F6roSJxBw3ha1HExyHV1E0FLBL0qDm0SQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAV1etWSO%2BtO1A82LtRcJb0oAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAysHWWkG7ZZPnR9u%2BoCARCAOxbbeDcEJlROsNjgNVfr2AZHyZM1x9yadUhHxOcaT6B05gYPebyPM%2BtcQeRbF6%2Btivz16MllejMCVW%2FrAgAAAAAMAAAQAAAAAAAAAAAAAAAAALMEpLmOSNGm4bNxojQ%2F5hf%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKwZrZG3QV3D9R1s6jLnsrEiZMeZOb%2FRUImVD9HlkUajQvHPAOUUBZxGA28gQq%2BxLLBIN6I%2FDrEmJ4hF%2FeOTYEwMhc%3D&product=jira&product=confluence)**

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
   three teams: open **Recalculate commission for deal** (Sales Operations → Finance → People, 39 tickets, 41 % reopened). Score
   strategic fit and risk, **Approve for pilot**, choose a Confluence space and **Create pilot brief**.
6. **Publish executive summary**: choose a space; the page lists the approved cards with their evidence.
7. Rovo Chat (sites with Rovo): pick the *AI Opportunity Radar* agent and ask "What should we automate first?" or
   "Why does the commission card score so high?".

Your own data: **Mine tickets** and pick any Jira projects you can see. Nothing is written to Jira or Confluence until
you approve a card and press a publish or pilot-brief button.
