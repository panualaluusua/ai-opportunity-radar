# Miten AI-ideoita louhitaan (pieni research, 2.12.2026)

Kysymys: miten AI- ja automaatiokohteita tunnistetaan, mitä prosessilouhinnassa etsitään, mikä tekee kohteesta
hyvän, mistä personal AI -apuri ja miten organisaatiotason ideat löytyvät. Lähteet lopussa; useimmat ovat
toimittajien tai konsulttien kirjoituksia, akateeminen tapaustutkimus on vahvin näyttö.

## 1. Kolme louhintatapaa

| Tapa | Data | Mitä löytää | Heikkous |
|---|---|---|---|
| **Process mining** | Järjestelmän tapahtumaloki: case id + aktiviteetti + aikaleima (esim. tiketti + tilasiirtymä + aika) | Prosessin todelliset polut, poikkeamat, pullonkaulat, uudelleentyö | Näkee vain järjestelmään kirjautuvan työn |
| **Task mining** | Työpöytätallenteet (klikkaukset, sovellukset) | Käsityö järjestelmien välissä (copy-paste, Excel) | Raakalokissa ei case id:tä; yksityisyys |
| **Haastattelut / työpajat** | Ihmisten kertoma | Kipu, jota data ei näe; strategiset tavoitteet | Mutu, hidas |

Jira on process miningin kannalta hyvä lähde: tiketti = case, changelog = tapahtumat aikaleimoineen, ja yhdestä
järjestelmästä saa koko prosessin (Scheer: yksi järjestelmä yleensä riittää).

## 2. Mitä prosesseista etsitään

Etsittävät signaalit tikettidatasta:

- **Volyymi ja toistuvuus:** samankaltaiset pyynnöt (sama tyyppi, samat sanat, sama ratkaisu).
- **Käsittelyaika vs. läpimenoaika:** paljon odottamista = jono tai luovutus, paljon työaikaa = käsityö.
- **Uudelleentyö:** uudelleenavaukset, sama tila monta kertaa (silmukat).
- **Luovutukset:** assignee- tai tiimivaihdot; "ping-pong".
- **Varianttien määrä:** standardipolku vs. poikkeamat (ServiceNow: variants/deviants). Vähän variantteja =
  sääntöpohjainen automaatio; paljon vaihtelua mutta tekstiä = AI-kohde.
- **Tieto haetaan muualta:** kommenteissa linkkejä, "katso dokumentti", kysymyksiä asiantuntijalle.
- **Manuaaliset kosketukset:** kenttien käsin täyttö, kopiointi järjestelmästä toiseen (ServiceNow: "excessive
  manual touchpoints").

## 3. Hyvä AI-automaatiokohde: pisteytys

Perinteinen automaatio (RPA, säännöt) pisteytetään: volyymi, sääntötiheys, poikkeusten osuus, riski (Skan).
AI-kohteelle lisätään se, mitä säännöt eivät osaa:

| Kriteeri | Hyvä AI-kohde | Huono AI-kohde |
|---|---|---|
| Volyymi × aika | Paljon ja toistuvaa | Harvinaista |
| Syöte | Tekstiä, dokumentteja, vaihtelevaa | Täysin rakenteista (→ tavallinen automaatio riittää) |
| Tarvittava tieto | Löytyy organisaation omasta datasta (Confluence, aiemmat tiketit) | Hiljaista tietoa vain päässä |
| Virheen hinta | Ihminen tarkistaa, virhe korjattavissa | Peruuttamaton, säännelty päätös ilman ihmistä |
| Mitattavuus | Selvä lähtötaso (aika, määrä) | Ei mittaria |
| Omistaja | Prosessilla on omistaja | Kukaan ei omista |

Käytännön sääntö: **paljon toistuvaa tekstityötä, jonka vastaus löytyy omasta datasta ja jonka ihminen voi
tarkistaa.** Yhdistelmä "vähän variantteja + rakenteinen" kannattaa ohjata tavalliseen automaatioon, ei AI:lle.

## 4. Personal AI -apuri: mistä

Yksilötasolla (bottom-up) ideat löytyvät kysymällä tai mittaamalla:

- tehtävät, joita **inhotaan, toistetaan mekaanisesti tai joihin tarvitaan aina asiantuntija** (Moveworks/Iternal);
- **varjo-AI:** mihin ihmiset jo käyttävät ChatGPT:tä tms. luvatta, kertoo kitkasta;
- Jirasta yksilötasolla: henkilön toistuvat tikettityypit, kommenttien kirjoittaminen, statusraportit,
  tiivistelmät, "missä tämä on" -kyselyt.

Tyypilliset personal-apurit: tiivistä tiketit/ketjut, luonnostele vastaus aiemmista ratkaisuista, viikkoraportti,
"mitä minun pitää tehdä tänään", haku omasta kontekstista. Nämä ovat helppoja mutta pieniä; arvo syntyy volyymista.

## 5. Organisaatiotason ideat

Kaksi suuntaa, jotka kannattaa yhdistää:

- **Top-down:** strategiset tavoitteet → niiden ongelmat → AI-kohteet. Tapaustutkimuksessa 10/12 toteutuneesta
  käyttötapauksesta tuli tätä kautta: toteutettavampia.
- **Bottom-up:** työntekijöiden kitka ja itsepalvelukokeilut. Ideat ovat disruptiivisempia mutta harvemmin
  toteutettavia. Suositus: bottom-up ensin, sitten top-down.

Organisaatiotason signaalit, joita yksilö ei näe:

- **Sama ongelma monessa tiimissä:** samankaltaiset tikettiryhmät eri projekteissa → yhteinen palvelu tai agentti.
- **Luovutusketjut tiimien välillä:** odotusaika kasautuu rajapintoihin → koordinointiagentti.
- **Tietopohjan aukot:** sama kysymys toistuu ilman Confluence-artikkelia (JSM Suggested Topics tekee tätä).
- **Asiantuntijapullonkaula:** sama henkilö monen tiimin tiketeissä.

Lopuksi kaikki pisteytetään samaan suppiloon (arvo, toteutettavuus, adoptio, muutosjohtaminen) ja ajetaan
porteittain, ei ideabacklogina.

## 6. Mitä tästä seuraa appi-ideaan

Jira-pohjainen "AI opportunity radar" voisi tehdä kolme tasoa samasta datasta:
1. **Process mining kevyesti:** case = tiketti, tapahtumat = changelog → volyymi, aika, uudelleentyö, luovutukset.
2. **AI-sopivuus:** tekstin osuus, löytyykö vastaus Confluencesta, virheen hinta (tiketin tyyppi/prioriteetti).
3. **Taso:** henkilö (personal-apuri), tiimi (agentti), organisaatio (sama ryhmä monessa projektissa).
Tuotos: priorisoitu portfolio, jokaisella kortilla näyttötiketit ja euroarvio.

## Lähteet

- [Skan: Automation Opportunity Assessment Framework](https://www.skan.ai/blogs/automation-opportunity-assessment-framework)
- [Zensar: Task mining](https://www.zensar.com/insights/blog/technology/artificial-intelligence/task-mining-using-ai-to-discover-high-roi-automation-opportunities)
- [Scheer: Process mining in IT service management](https://scheer-group.com/en/company/blog/process-mining-in-it-service-management)
- [IBM: Process mining for ITSM](https://www.ibm.com/think/topics/process-mining-for-it-service-management)
- [ServiceNow: What is process mining](https://www.servicenow.com/workflows/creator-workflows/what-is-process-mining.html)
- [Moveworks: AI use case prioritization](https://www.moveworks.com/us/en/resources/blog/how-to-prioritize-ai-use-cases-enterprise-it)
- [Iternal: AI use case identification](https://iternal.ai/ai-use-case-identification)
- [Lingaro: GenAI Factory](https://lingarogroup.com/insights/from-pilots-to-profits-the-why-and-what-of-lingaros-genai-factory-framework)
- [Top-Down or Explorative? (tapaustutkimus)](https://www.researchgate.net/publication/362545419_Top-Down_or_Explorative_A_Case_Study_on_the_Identification_of_AI_Use_Cases)
- [Masood: AI use-case discovery and prioritization](https://medium.com/@adnanmasood/ai-use-case-discovery-and-prioritization-or-why-most-enterprise-ai-pilots-were-never-worth-c6fb3820f05f)
