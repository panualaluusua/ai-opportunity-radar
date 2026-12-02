# Fifteen Days: arkkitehtuuri

Kuvat (englanniksi) on piirretty arkkitehtuurikuvapankin generaattorilla (`../../arkkitehtuurikuvat/01-context-layer/tools/build_diagrams.py`), joten ne vertautuvat pankin ABB:hen ja toimittajien SBB:ihin laatikko laatikolta. Pankkia ei muokata: `build.py` kääntää pankin suomenkieliset kehystekstit ja lisää Atlassian-sinisen tyylin.

**Päivitys:** muokkaa `spec.py` ja aja `python build.py`. Kuvat kirjoitetaan kansioon `kuvat/`.

| Kuva | Mitä näyttää |
|---|---|
| `kuvat/atlassian-overview.svg` | **Pääkuva:** mitkä Atlassian-tuotteet ja Forge-moduulit ovat käytössä ja miten ne kytkeytyvät (sininen = Atlassian, koralli = oma koodi) |
| `kuvat/dynamic-write-path.svg` | **C4 dynamic:** kirjoituspolku numeroituna: ihminen hyväksyy → vain hyväksytyt → Jira asUser → audit. Rovo-polku harmaana |
| `kuvat/sbb-atlassian.svg` | Jokainen context layerin palikka Atlassian-tuotteeksi tai -moduuliksi tiloineen (GA, Preview, oma koodi) |
| `kuvat/abb-fifteen-days.svg` | Mitkä 17 palikasta ratkaisu tarvitsee (ydin, tuki, valinnainen, läpäisevä, ei käytössä), toimittajaneutraali |
| `kuvat/path-workbench.svg` | Pyyntöpolku: kirje Workbenchissa → evidenssi → luonnos → ihminen hyväksyy → tehtävät Jiraan (15 vaihetta) |
| `kuvat/path-mcp.svg` | Pyyntöpolku: ulkoinen agentti kutsuu samaa `sop-version-at`-actionia rovo:mcp:n kautta |
| `kuvat/c2-fifteen-days.svg` | C4 taso 2: containerit ja kutsut |
| `kuvat/data-model.svg` | Käsitteet ja suhteet; bi-temporaalinen SOP-versio ja hakusääntö |

PNG-versiot Devpostin galleriaan: `docs/gallery/*.png` (`cd video; node edit/gallery.mjs`, renderöi 2×).

**Tilat** tarkistettu 30.11.2026 developer.atlassian.comista ja varmistettu viemällä sovellus käyttöön 1.12.2026:
Rovo-agentti, 5 actionia ja Custom UI -globaalisivu toimivat demosaitilla; `rovo:mcp` on Preview.

**Päätetyt kohdat (piikki 1.–3.12.):**
- Teamwork Graph ei ole mukana: omistajat luetaan Confluencen page propertiesista.
- Havaintojen pilkkominen ei käytä LLM:ää: FDA-sääntöpaketti jäsentää kirjeen.
- Actioneita on viisi (split-observations, sop-version-at, gather-evidence, draft-response, create-commitments);
  MCP:n kautta näkyvät kolme lukevaa.

Päivitetty 2.12.2026.
