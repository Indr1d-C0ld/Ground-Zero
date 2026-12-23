<div align="center">

# Ground Zero

**An educational observatory on the effects of nuclear weapons**

Map simulator · 3D scene · Encyclopedia · Historical archive · Data

*Order-of-magnitude estimates, for study. Not a prediction, not a planning tool.*

[![License: GPL v3](https://img.shields.io/badge/license-GPLv3-blue.svg)](LICENSE)
[![Test](https://github.com/Indr1d-C0ld/Ground-Zero/actions/workflows/test.yml/badge.svg)](https://github.com/Indr1d-C0ld/Ground-Zero/actions/workflows/test.yml)
![Languages: Italian, English](https://img.shields.io/badge/languages-italiano%20%7C%20English-009246)
![three.js](https://img.shields.io/badge/three.js-3D%20scene-black)

[Italiano](README.md) · **English** · [Open the site](https://timrouter.dns.army/ground-zero/en/)

![Castle Bravo in the three-dimensional scene](docs/screenshots/13-scena-3d-bravo.jpg)

</div>

---

## What it is

Ground Zero puts on a map the orders of magnitude published in half a century of open literature on the effects of nuclear weapons: the Glasstone and Dolan manual, Brode's approximations, the 1979 report of the Office of Technology Assessment, the dosimetry of Hiroshima and Nagasaki, the climate studies by Robock, Toon and Xia.

It is made for study: to understand **why** an air burst and a surface burst have such different consequences, why the radius grows only with the cube root of the yield, why fallout depends on the wind more than on the bomb, and why a shelter changes survival so much. Every panel links to the encyclopedia chapter that explains the physics behind it.

Each section has its own address: `#/simulatore/bravo`, `#/simulatore/bravo/3d`, `#/lezioni/vento`, `#/rapporto`, `#/enciclopedia/fallout`, `#/archivio/tsar`, `#/storia/arsenali`, `#/immagini/nube`.

The application runs entirely in the browser. External requests are only for maps and weather: tiles and satellite imagery (Esri), relief (AWS Terrain Tiles) for the map and the 3D scene, buildings (OpenFreeMap) for the 3D scene, weather and winds (Open-Meteo). The city catalogue, weapons, texts and photographs travel with the page.

It grew out of an earlier study made with Grok, then called “Atlante”, kept untouched in [`pre_asssets/grok-workspace/`](pre_asssets/grok-workspace/).

## The simulator

![The simulator in English, on the Nagasaki case](docs/screenshots/16-english.jpg)

- **Scenarios**: one or more detonations, with a weapon from the archive or any yield from 1 t to 100 Mt, fission fraction and delay; six types of burst; eleven documented cases, from Hiroshima to Starfish Prime; 34,000 cities; undo and redo; scenarios saved in the browser or shared with a link.
- **Environment**: current weather at the point or manual values. Fallout uses **layered winds**: the cloud is cut by height and each layer falls along its own mean wind, from current winds between the ground and 24 km, so the plume fans out where the winds turn. Glasstone's single “effective wind” (§9.84), the surface wind and a manual one are also available. Historic cases never use today's weather.
- **Flat ground or real terrain**: with the true heights around the burst, hills hide the flash, reduce prompt radiation and alter the blast. The map shows the areas in shadow, or the slopes where pressure rises or falls; a vertical section, to be turned at will, shows burst, ridges and shadows; the probe compares a point with the same point on flat ground.

![Nagasaki with real terrain: slopes facing the burst in red, sheltered ones in blue; on the left the section of the ground, on the right the probe behind Mount Konpira](docs/screenshots/27-real-terrain-nagasaki.jpg)

- **People**: night or working day (centres fill up, commuting belts empty out), with the two maps side by side; split between outdoors, ordinary buildings and shelters; urban density models; medical care available or overwhelmed; firestorm.

![The OTA study on Detroit with the population of a working day and with that of the night](docs/screenshots/25-night-and-day.jpg)

- **Results**: deaths with an uncertainty range, injured, homeless, people to evacuate; a point probe with the sequence of what arrives and the chance of survival; radial profiles; timeline; cities; limits of the model.
- **Map**: seven base maps, labelled rings, fallout by dose or rate, casualty map, animated timeline, light and dark themes, a layout made for phones too. Fields, panels and markers are named for screen readers; the main sections have been through the automatic axe check (WCAG 2.1 AA).

![The same hypothetical burst with layered winds and with the mean wind](docs/screenshots/18-layered-winds.jpg)

## The three-dimensional scene

![Hiroshima in the three-dimensional scene, 45 seconds after the burst](docs/screenshots/12-scena-3d-hiroshima.jpg)

The **3D** button rebuilds the real place, with relief, satellite imagery and buildings, and puts the computed effects in it:

- flash, fireball, blast wave racing over the ground, fires, stem and mushroom cloud, fallout downwind, each with the size and timing given by the model (the rise of the cloud follows Glasstone fig. 2.12);
- a volumetric cloud computed in real time on the graphics card, with an exposure that closes at the flash as a film camera would;
- an automatic director or a free camera, with views from the ground, from above, near ground zero, wide, and from the probe;
- with **real terrain** the hills count here too: before the burst the ground is coloured by what they change, then fires do not start where the fireball cannot be seen, and buildings fall or stand according to the pressure on their slope;
- day, sunset and night, three quality levels, rings and fallout laid on the terrain, image export.

It needs a browser with WebGL 2. It is a scale representation of the computed quantities, not a fluid dynamics simulation: buildings drop above the pressure threshold of their type, with no structural calculation.

![Nagasaki three hours later, seen from behind Mount Konpira: on the left, on flat ground, fires cover the hidden slope; on the right, with real terrain, they do not start](docs/screenshots/28-incendi-in-piano-e-con-rilievo.jpg)

*Today's Nagasaki with the bomb of 1945, three hours later, seen from behind Mount Konpira. On the left the flat-ground calculation, on the right with real terrain.*

![The same view before the burst: in blue the areas that will not see the fireball](docs/screenshots/30-real-terrain-3d.jpg)

## Lessons, comparison, report

![A guided lesson with two scenarios side by side](docs/screenshots/14-lezioni-confronto.jpg)

- **Guided lessons**: eight short paths (air or ground, the wind, winds aloft, the hills of Nagasaki, shelter, the 7–10 rule, the cube root, height and EMP). Each step sets up the simulator and says what to look at, with questions and explanations; on leaving, your own scenario comes back. The lesson on winds aloft uses the winds measured at Bikini during the Koon and Zuni tests: its numbers are therefore always the same, and can be compared with the fallout surveyed on the spot.

  ![The lesson on winds aloft: Redwing Zuni with layered winds and with the mean wind](docs/screenshots/22-lesson-winds-aloft.jpg)

- **Comparison**: set a scenario aside and compare it with the next, number by number, with two maps at the same scale.
- **Report**: an A4 page with map, parameters, zones, cloud, casualties, cities, limits and sources, to print or save as PDF; all the results in CSV; the scenario in a JSON file that can be reopened.

![The printable report](docs/screenshots/15-rapporto.jpg)

## Encyclopedia, history, archive

- **Encyclopedia**: 22 chapters with tables, formulas, sources and figures; a glossary of 79 entries; text search.
- **History and data**: about a hundred events from 1896 to December 2026; arsenals by country 1945–2026 (FAS series); 61 notable detonations.
- **Archive**: 134 weapon entries from open sources, each with the reliability of its figures. The British entries follow the archive-based history of the WE.177 by J. R. Walker (BASIC, 2018) and Hansard; the Thule accident follows the Danish inquiry (DIIS Report 2009:18).
- **Images**: 101 photographs and documents in the public domain or under a free licence, with author, licence and source.

The material covers effects, history, politics and medicine. **It contains no information on the design, materials or assembly of weapons**; no image shows injured people or victims.

## The model

All formulas are approximations of published curves.

| Effect | Model | Reference |
|---|---|---|
| Overpressure | Brode's analytic approximation, ±10% on Glasstone's curves; Sachs scaling | Brode 1986 |
| Dynamic pressure, wind, front speed | Rankine–Hugoniot relations, γ = 1.4 | Glasstone ch. 3 |
| Fireball | R ≈ 55 m · Y^0.4 (air), ≈ 70 m · Y^0.4 (surface) | Glasstone §2.05 |
| Heat | Q = f · Y · τ / 4πR², with visibility, humidity and clouds; burn thresholds that grow with pulse length | Glasstone ch. 7 |
| Prompt radiation | Gamma plus neutrons with exponential attenuation in air | Glasstone fig. 8.33 |
| Terrain (if on) | Heat: share of the fireball visible above the ridges, plus some light scattered by the air. Prompt radiation: reduced by up to 5 times, from the angles of the ridge. Blast: acosh M' = acosh M + θ/2 on the local slope, none below 5° and full above 12° | DNA EM-1 §2-37 – 2-41; ADA071371 fig. 3.9; Glasstone §3.35–3.38 |
| Fallout | Idealised curves for eight H+1 rates, reduced to 0.7 for the roughness of level ground (§9.95); decay t^−1.2; dose over a time window | Glasstone table 9.93, §9.94–9.98 |
| Effective wind | Mean of the average wind below the cloud base and below its top | Glasstone §9.84 |
| Layered winds | Sum of the same curves, one per layer, each along the mean wind between that layer and the ground; 90% of the activity in the head, 10% in the stem; the 15° of turning already in the table is taken out. With no turning the table comes back | Glasstone §9.61, §9.93, §9.99 |
| Craters | Curves for dry and wet soil, coral reef fitted to Ivy Mike and Castle Bravo | Glasstone fig. 6.72 |
| Mushroom cloud | Top, base, diameter and rise as a function of yield | Glasstone fig. 2.12, 2.16, 9.96 |
| EMP (high altitude) | Line-of-sight horizon R ≈ √(2 · Rₑ · h) | Glasstone ch. 11 |

Casualties combine probit curves for each shelter condition, fitted to the OTA 1979 bands for blast, to Glasstone for burns and to the Hiroshima and Nagasaki dosimetry for radiation. The central estimate always comes with a range from ×0.4 to ×2.5.

| Case | Ground Zero | Reference |
|---|---|---|
| 15 kt at 580 m, 5 psi radius | 1.61 km | ≈ 1.6 km (Hiroshima) |
| 1 Mt at optimum height, 5 psi radius | 6.7 km | ≈ 7 km (Glasstone) |
| Hiroshima, civilian deaths | ≈ 86,000 | 68,000 in early estimates; 90,000–140,000 by December 1945, military and workers included |
| Nagasaki, civilian deaths | ≈ 39,000 | 38,000 in early estimates; 60,000–80,000 by December 1945 |
| Sedan, crater | 390 × 111 m | 390 × 98 m |
| OTA Detroit, 1 Mt air burst | ≈ 370,000 | ≈ 470,000 (OTA 1979) |
| OTA Leningrad, 1 Mt air burst | ≈ 1.4 million | ≈ 890,000 (OTA 1979) |

The two OTA studies use today's population. The full table is in the [Italian README](README.md#verifiche-sui-casi-storici).

### Fallout against six real tests

![Length of the fallout contours in six tests: measured, computed with layered winds, computed with the mean wind](docs/screenshots/20-fallout-real-tests.jpg)

The model is given only the yield, the fission fraction and the winds measured at the time of the burst, and has to find the contours surveyed on the spot. No parameter is adjusted on these data. Over the 23 contours given for every model:

| Model | Length, typical error | within a factor of 2 | Area, typical error | within a factor of 2 | Direction |
|---|---|---|---|---|---|
| **Ground Zero, layered** | × 1.8 | 17 of 23 | × 2.2 | 12 of 23 | 18° |
| Ground Zero, mean wind | × 2.1 | 12 of 23 | × 2.5 | 11 of 23 | 21° |
| DNAF-1 (1981) | × 2.0 | 14 of 23 | × 2.9 | 12 of 23 | 17° |
| DELFIC | × 2.0 | 15 of 23 | × 2.6 | 12 of 23 | 14° |

The agreement is of the same order as that of the military models of the time: with six tests, small differences do not tell which is best. The comparison showed that the site was too high, because it used the rates over a perfectly smooth plane: since 3.2.0 it applies the reduction to 0.7 given by the manual (§9.95). In the comparison computed values are multiplied by 0.5 (ground and response of the instruments of the time, as in the report), except for Zuni, surveyed at sea.

**Correction in 3.3.0.** The map of the Castle Koon measurements (DNA 1251-2-EX, fig. 48) is labelled "statute miles", but the coast of Bikini drawn on it matches the real one only if the axes are read as kilometres. The table in report DNA 6168F had converted the miles: lengths 1.6 times and areas 2.6 times too large. Up to 3.2.0 the site carried those values; the three contours now reach 6.3, 10.7 and 25.5 km. The maps of Bravo and Zuni, checked against the positions of the atolls, have the right scale; those of Nevada show no landmarks to check them against.

![The Koon map with the real coast of Bikini in red: it matches when the axes are read as kilometres, on the left, and not as miles, on the right](docs/screenshots/23-koon-scala.jpg)

Cautions: the authors of the report consider the published winds for Small Boy and Bravo not representative; the yield of Small Boy (1.65 kt) is not official; the "observed" pattern of Bravo is largely a reconstruction. Sources: [DNA 1251-1-EX, vol. I](https://apps.dtic.mil/sti/tr/pdf/ADA079309.pdf) and [vol. II](https://archive.org/details/DTIC_ADA079310) for winds and test sheets; DNA 6168F (DTIC ADA130291) for measured contours and models. The data are in `src/data/ricadute.ts`.

### Night and day

The reference is the study by the European Joint Research Centre on the 34 cities of the Union with more than a million inhabitants ([Batista e Silva et al. 2020](https://doi.org/10.1038/s41467-020-18344-5)). The comparison uses 14 large European cities:

| People by day compared with the night | Study | Ground Zero |
|---|---|---|
| In the centre | × 1.9 | × 1.8 |
| At 5 km | just above 1 | × 1.05 |
| City as a whole | × 1.10 (standard deviation 0.10) | × 1.07 |

The smaller the weapon, the more the hour matters. In the OTA case of Detroit, with an air burst over the centre and the same share of people sheltered:

| Yield | Deaths at night | Deaths by day | Ratio |
|---|---|---|---|
| 15 kt | ≈ 41,000 | ≈ 69,000 | × 1.7 |
| 100 kt | ≈ 120,000 | ≈ 180,000 | × 1.4 |
| 300 kt | ≈ 220,000 | ≈ 280,000 | × 1.3 |
| 1 Mt | ≈ 370,000 | ≈ 440,000 | × 1.2 |

Night remains the default, so documented cases and old links give the same numbers as before. The historical populations of Hiroshima and Nagasaki are known by residence only and do not change.

### Hills and valleys

Since version 3.5.0 "Real terrain" can be chosen in the Environment tab. Heights come from AWS Terrain Tiles, with a detail of about 20 m for kiloton yields and of 100 m or more for megaton ones. On some coasts the source holds non-existent spikes thousands of metres high: since 3.6.0 they are recognised and removed (4,109 m at Rio, 2,412 m at Hong Kong, 4,954 m near Nagasaki), leaving true summits untouched. The ground is flat by default, so documented cases and old links give the same numbers as before.

The slope formula was compared with Table 2-5 of the EM-1 manual, which gives the pressure on flat ground needed for 10 psi on the slope:

| Slope | Flat ground | Manual | Ground Zero |
|---|---|---|---|
| facing the burst, 30° / 26° / 15° | 3.5 / 4.1 / 6.0 psi | 10 psi | 9.8 / 9.8 / 9.6 psi |
| facing away, 15° / 26° / 30° | 15 / 18.5 / 20 psi | 10 psi | 10.0 / 9.3 / 9.1 psi |

The test is Nagasaki, with no parameter adjusted:

| Nagasaki 1945 | Reference | Ground Zero |
|---|---|---|
| 8,000 feet to the south-east, behind the hill | light plaster damage, half the windows broken (MED 1946) | 0.5 psi instead of 2.6; fireball hidden |
| 8,000 feet to the south-south-east, along the valley | doors, windows and frames destroyed, cracked walls (MED 1946) | 2.6 psi, as on flat ground |
| Shadow of Mount Konpira | 900 m; 800–1,300 m for the nearby peaks (DS02) | 1,000–1,500 m |
| Area where heat can start fires | — | from 22.9 to 18.8 km² |
| Deaths | 38,000 (Glasstone Table 12.09) | from ≈ 39,000 on flat ground to ≈ 42,000 |

Terrain tells **where** one is sheltered; it does not improve the count of casualties: slopes facing the burst receive more pressure (the area above 5 psi goes from 8.6 to 11.4 km²) and make up for the protected ones. The 3D scene shows it well: of the roughly 75,000 buildings of today drawn at Nagasaki, 2,600 more fall on exposed slopes and about 200 fewer on sheltered ones, while fires vanish from the hidden side of Konpira. With terrain on, people are only where one can live, neither on the sea nor on slopes above 22°: in coastal cities this, more than the shadow, can shift the total by as much as a quarter.

Sources: Defense Nuclear Agency, *Capabilities of Nuclear Weapons*, EM-1, ch. 2, and *Collateral Damage*, ADA071371; L. M. Swift and D. C. Sachs, ITR-1409 (test Smoky, 1957); Manhattan Engineer District, [*The Atomic Bombings of Hiroshima and Nagasaki*](https://avalon.law.yale.edu/20th_century/mp16.asp), 1946; Radiation Effects Research Foundation, DS02 executive summary.

**Limits.** The ground is flat by default; with real terrain, reflections between hillsides, channelling along valleys and any effect on fallout are missing (the 3D scene uses the same calculation), and in the Smoky test pressure behind an 85 m ridge dropped less than the method says; buildings never shield. Layered winds stay those of the moment, the same along the whole path, and against six real tests lengths are typically off by a factor of 2, areas by slightly more; today's population. The working day follows a European average applied to the whole world: for many American centres it is cautious (Manhattan goes from 1.58 to 3.08 million people present, according to the census), while some Spanish cities lose a few people by day; below a million inhabitants the effect shrinks until it vanishes at 100,000, by our assumption; rush hours, weekends and holidays are missing. Outside the model: the real collapse of health care, fires in the following days, effects on climate and food, social and psychological consequences.

## Languages, installation, offline use

- **Italian and English**, long texts included: the site follows the browser's language, the button at the top changes it. The English version has an address of its own, [`/en/`](https://timrouter.dns.army/ground-zero/en/): whoever receives a link copied from there sees title, description and picture of the preview in English. `?lang=en` and `?lang=it` still work.
- **Installable** as an application from Chrome, Edge, Safari and Android.
- **Offline** you still have the simulator, lessons, encyclopedia and archive, with coastlines in place of the map and the photographs already seen. The 3D scene and the weather need the network.

The code is written in Italian: at build time `tools/i18n.mjs` recognises the sentences listed in `src/data/en/ui.json` and links them to their translation. `node tools/i18n.mjs` lists those still to translate, and a test fails if one is missing.

## Running it

Requires Node.js 20 or later.

```bash
git clone https://github.com/Indr1d-C0ld/Ground-Zero.git
cd Ground-Zero
npm install
npm run dev        # http://127.0.0.1:5187
npm test           # the model against Glasstone's tables, the historic cases, slopes and measured fallout
npm run build      # static site in dist/
```

## Licences and credits

- **Code and texts**: © the authors of Ground Zero, [GNU General Public License v3.0 or later](LICENSE).
- **Images** (`public/media/`): not covered by the GPL. Each keeps its own licence, shown under every image and in [`src/data/gallery.json`](src/data/gallery.json).
- **Data**: Natural Earth (public domain); GeoNames cities15000 and Open-Meteo (CC BY 4.0); map tiles and satellite imagery © Esri and suppliers, under Esri's terms; relief from Terrain Tiles on AWS; buildings © OpenStreetMap, OpenMapTiles, OpenFreeMap.
- **three.js**: MIT. **Fonts**: Outfit, Newsreader, JetBrains Mono, SIL Open Font License.
