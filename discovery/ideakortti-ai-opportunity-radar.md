# Ideakortti arvioitavaksi: AI Opportunity Radar (työnimi)

Laadittu 2.12.2026 Codegeist 2026 -hackathonin toiseksi lähetykseksi. Ensimmäinen lähetys *Fifteen Days* (FDA-tarkastusvastaus,
Specialized Industries, MCP-bonus) on jo lähetetty. Tämä dokumentti on itsenäinen: arvioija ei tarvitse muuta kontekstia.

> **Päivitetty 2.12.2026 ulkoisen arvion jälkeen** (`review-2026-12-02.md`): bonus Rovo agents (ei Teamwork Graph, ei MCP), louhinta taustalla Forge async events -jonossa, automaattinen Evidence Score 0–100 + ihmisen arvio, "Create pilot brief" hyväksytylle kortille, oma portfolio-UI, poikkitoiminnallinen löydös demon aha-hetkenä. Ajantasainen suunnitelma: `../specs/backlog.md`.

## 1. Idea yhdellä lauseella

Forge-appi, joka louhii organisaation Jira-tiketeistä toistuvat työtyypit ja tekee niistä **AI-ideakortteja**
Confluencen **AI-ideaportfolioon**, jossa ne odottavat ihmisen pisteytystä. Jokaisella kortilla on näyttö:
volyymi, mukana olevat tiimit ja linkit esimerkkitiketteihin.

## 2. Ongelma ja kenelle

- Organisaatiot tietävät, että "AI:ta pitäisi käyttää", mutta eivät tiedä **mihin ensin**. Käyttötapaukset
  keksitään työpajoissa mutulla.
- Jira sisältää jo mitattua työtä: toistuvia pyyntöjä, käsityötä, luovutuksia tiimien välillä.
- **Käyttäjä:** operatiivinen johto, AI- tai kehitystiimi, liiketoimintatiimien vetäjät (tuki, HR, talous). Toissijaisesti
  AI-konsultti, joka tekee asiakkaalle discovery-työtä.

## 3. Mitä appi tekee (rajattu MVP)

1. Lukee valittujen Jira-projektien tiketit käyttäjän oikeuksin (`asUser`).
2. Ryhmittelee tiketit toistuviksi työtyypeiksi tekstin perusteella (Rovo-agentti + actionit).
3. Luo jokaisesta ryhmästä **ideakortin**: kuvaus, volyymi (esim. "42 tikettiä 6 kk:ssa"), tiimit, 3–5 esimerkkitikettiä
   linkkeineen, ehdotettu ratkaisutyyppi (automaatio / itsepalvelu / agentti / personal-apuri) ja taso
   (henkilö / tiimi / organisaatio).
4. Kirjoittaa kortit Confluencen portfoliosivulle tilassa **"odottaa pisteytystä"**. Pisteytys ja päätös ovat
   ihmisen. Mitään ei kirjoiteta ilman hyväksyntää.
5. Valinnainen: samat työkalut MCP:n kautta konsultin omalle agentille.

**Rajaus:** ei aikaleimapohjaista process miningia (läpimenoajat, odotusajat). Syy kohdassa 7.

## 4. Hackathon-sopivuus

- **Teema** ("Build with context. Ship with confidence"): haasteteksti mainitsee suoraan *"connecting work across silos, or
  turning organizational data into a decision that actually moves work forward"*.
- **Kategoria:** Apps for Business Teams (ei Software Teams, joka on täynnä tiketti-triage-agentteja).
- **Bonus:** Teamwork Graph (kuka tekee mitä, missä tiimissä) tai Rovo agents. Yksi työ voi voittaa yhden bonuksen.
- **Arviointikriteerit (20 % kukin):** tekninen toteutus vahva, design hyvä jos ensimmäinen näkymä on portfolio, impact
  hyvä jos kortit näyttävät näytön, innovaatio keskitasoa, esitys riippuu demodatasta.
- **Säännöt:** useampi lähetys sallittu, kunhan se on "unique and substantially different". Käyttäjä, data, ongelma,
  kategoria ja bonus ovat kaikki eri kuin Fifteen Daysissa.

## 5. Kilpailu ja uniikkius

| Kuka | Mitä tekee | Ero |
|---|---|---|
| **ServiceNow AI Agent Advisor** (+ edeltäjä Automation Discovery) | Louhii ServiceNow-incidentit ja tunnistaa toistuvat automaatiokohteet AI-agenteille; edeltäjä pisteytti 180+ automaatioaikeen taksonomiaa vasten, arvioi deflektiot ja aikasäästöt. Vaatii 500+ suljettua tikettiä ja Now Assist -lisenssin. | **Lähin vastine, mutta vain ServiceNow ja IT-palvelu.** Atlassianilla ei vastaavaa. |
| Marketplace: Process Advisor / AI Process Optimizer, AI Workflow Intelligence for Jira | Process mining Jira-historiasta, pullonkaulat, automaatiosääntöehdotukset | Optimoi työnkulkua ja Jira Automation -sääntöjä, ei AI-käyttötapausportfoliota |
| Atlassian JSM AI | Suggested Playbooks, Suggested Topics (tietopohjan aukot), pyyntötyyppiehdotukset | Yksittäisten tikettien/jonojen taso, ei organisaatiotason ideaportfoliota |
| **Jira Product Discovery** (+ AI insights) | Kerää palautteet ja tiketit, tiivistää teemoja AI:lla, pisteytetty mahdollisuusportfolio (impact vs. effort) | Tuotepäälliköille: mitä ominaisuutta rakennetaan asiakkaille. Ei louhi sisäisiä operatiivisia projekteja eikä luokittele toteutusmallin mukaan |
| **UiPath Automation Hub** + task/process mining, **Microsoft Process Advisor** | Louhii toistuvaa työtä, syöttää kandidaatit automaatioportfolioon ROI-pisteytettäväksi | Raskas ulkoinen RPA-alusta ja työpöytäagentit vs. nollakonfiguraation Atlassian-natiivi appi olemassa olevan Jira-datan päällä |
| JSM virtual service agent: topic/intent discovery | Yhden palvelupisteen deflektio ja tietopohja | Me katamme myös ei-JSM-liiketoimintaprojektit ja tiimirajat ylittävät siirrot |
| Codegeist 2026 -työt | Paljon tiketti-triage-agentteja (Context Triage, Jira Triage Agent, Gatekeeper); 2025 CrewSync (tuplatiketit) | Triage, ei discovery |

**Saturaatioarvio:** ydinmekaniikka (tikettianalyysi) noin 6/10; kulma "AI-ideaportfolio Atlassianille" vapaa.

**Pitch:** "ServiceNow-asiakkailla on AI Agent Advisor. Atlassian-asiakkailla ei. Tuomme sen Jiraan ja Rovoon,
liiketoimintatiimeille ja yli tiimirajojen."

## 6. Miksi tätä ei ole jo tehty (hypoteesit)

1. Alustatoimittajat rakentavat tämän omille alustoilleen myydäkseen omaa AI:taan (ServiceNow → Now Assist).
2. Tikettidata on rakenteetonta tekstiä; ryhmittely oli vaikeaa ennen LLM:iä (PwC).
3. Pelkkä data ohittaa strategisen kontekstin; tarvitaan ihmisen arvio (ServiceNow itse suosittelee työpajoja rinnalle).
   → Siksi appi tuottaa kortteja pisteytettäväksi, ei päätöksiä.
4. Pienillä tiimeillä volyymi ei riitä toistuvien kuvioiden tunnistamiseen (ServiceNow vaatii 500+ tikettiä).

## 7. Toteutettavuus ja riskit

- **Aika:** noin 10 päivää; määräaika 22.12.2026. Fifteen Daysin malli on uudelleenkäytettävissä (speksisiivut,
  "Set up sample data" -nappi, videoputki).
- **Demodatan aika-ansa:** Jira API ei salli luontiajan tai changelog-aikaleimojen asettamista jälkikäteen, joten
  synteettinen historia näyttäisi syntyneen samana päivänä. Ratkaisu: MVP perustuu toistuvuuteen ja volyymiin (tekstistä),
  ei läpimenoaikoihin; työaika tarvittaessa worklogeista (menneen alkupäivän voi asettaa).
- **Teamwork Graph -riski:** uudet appit saavat vain kuratoituja kyselyjä; testattava päivässä tai bonus vaihdetaan.
- **Laaturiski:** ryhmittely voi tuottaa epämääräisiä ryhmiä; tarvitaan tunnetut kuviot demodatassa ja validointi.
- **Fokusriski:** kaksi lähetystä voi heikentää kumpaakin.

## 8. Demodata

- **Demoon ja tuomareille:** itse tehty synteettinen aineisto, noin 300–500 tikettiä keksityn yrityksen tuki-, HR- ja
  talousprojekteihin, 8–12 tarkoituksella istutettua toistuvaa kuviota + kohinaa. Ladataan "Set up sample data" -napilla.
- **Validointi oikealla datalla (ei ladata appiin):** The Public Jira Dataset (Zenodo, 16 julkista Jiraa, 2,7 M tikettiä,
  lisenssi tarkistamatta), BPI Challenge 2014 (Rabobank ITIL-loki, 4TU:n käyttöehdot), IT-tukitiketit (Zenodo, 2 229
  tekstiä, lisenssi tarkistamatta).

## 9. Kysymykset arvioijalle

1. Onko idea tarpeeksi erottuva Codegeist-tuomareille, kun tiketti-agentteja on paljon? Mikä kehystys erottaa sen parhaiten?
2. Onko "ideakortit odottavat ihmisen pisteytystä" riittävän vaikuttava tuotos, vai tarvitaanko kevyt pisteytys (esim.
   volyymi × ratkaisutyyppi) jo MVP:hen?
3. Kumpi bonus: Teamwork Graph vai Rovo agents?
4. Onko 10 päivää realistinen yhdelle henkilölle AI-koodausagentin kanssa?
5. Kannattaako tehdä lainkaan, vai käyttää aika Fifteen Daysin viimeistelyyn?
6. Puuttuuko kilpailija, jota emme löytäneet?

## Lähteet

- Codegeist 2026: https://codegeist2026.devpost.com/ ja säännöt https://codegeist2026.devpost.com/rules
- ServiceNow AI Agent Advisor: https://www.servicenow.com/docs/r/intelligent-experiences/enable-ai-experiences/ai-agent-advisor-landing-page.html
- ServiceNow Automation Discovery: https://www.servicenow.com/docs/r/yokohama/now-intelligence/platform-analytics/automation-discovery.html
- ServiceNow, AI-agenttien käyttötapausten valinta: https://www.servicenow.com/community/now-assist-articles/finding-the-right-jobs-for-ai-agents-a-strategic-approach-to-use/ta-p/3337768
- PwC, ticket intelligence: https://www.pwc.com/us/en/tech-effect/ai-analytics/ai-ticket-intelligence-support-operations.html
- Marketplace: https://marketplace.atlassian.com/apps/1230330/ai-process-optimizer
- JSM AI -ominaisuudet: https://support.atlassian.com/organization-administration/docs/atlassian-intelligence-features-in-jira-service-management
- Codegeist 2026 -triage-työt: https://github.com/Arif201501/context-triage, https://github.com/Lux-agentt/codegeist-jira-triage, https://github.com/Rizwankhalid675/gatekeeper-codegeist-2026
- Public Jira Dataset: https://zenodo.org/records/5901804 · BPI Challenge 2014: https://data.4tu.nl/datasets/657fb1d6-b4c2-4adc-ba48-ed25bf313025 · IT-tukitiketit: https://zenodo.org/records/7648117
- AI-ideoiden louhinnan taustaselvitys: `discovery/ai-idealouhinta.md`
