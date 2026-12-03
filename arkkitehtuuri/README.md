# AI Opportunity Radar: arkkitehtuuri

Kuvat (englanniksi) piirretään arkkitehtuurikuvapankin generaattorilla (`../../arkkitehtuurikuvat/01-context-layer/tools/build_diagrams.py`),
kuten Fifteen Daysissa. Pankkia ei muokata.

**Päivitys:** muokkaa `spec.py` ja aja `python build.py`. Kuvat kirjoitetaan kansioon `kuvat/`.

| Kuva | Mitä näyttää |
|---|---|
| `kuvat/atlassian-overview.svg` | **Pääkuva:** Atlassian-tuotteet ja Forge-moduulit (sininen) ja oma koodi (koralli); louhinta jaettu: luku käyttäjänä, ryhmittely taustalla |
| `kuvat/dynamic-write-path.svg` | **C4 dynamic:** kirjoituspolku: ihminen pisteyttää ja hyväksyy → vain hyväksytyt → Confluence asUser → audit. Rovo-polku harmaana |
| `kuvat/data-model.svg` | Käsitteet: ajo, kortti, flow (siirrot, uudelleentyö), tiketti, linkki, statushistoria, ihmisen päätös, sivu |
| `kuvat/sbb-atlassian.svg` | Context layerin palikat Atlassian-tuotteiksi |
| `kuvat/abb-radar.svg` | Mitkä 17 palikasta ratkaisu tarvitsee, toimittajaneutraali |
| `kuvat/path-portfolio.svg` | Pyyntöpolku: tiketit → kortit → pisteytys → pilot brief |
| `kuvat/path-rovo.svg` | Pyyntöpolku: Rovo-agentti ja CREATE-vahvistus |

Tilat tarkistettu 2.12.2026 developer.atlassian.comista ja varmistettu viemällä appi demosivustolle 3.12.2026.
Livenä opittu: asUser ei toimi async-event-kuluttajassa; appi ei voi luoda Jira-projekteja käyttäjänä.
