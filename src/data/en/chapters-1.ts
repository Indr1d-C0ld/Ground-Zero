// English version of the encyclopedia, chapters 1–11 (Foundations and Effects).
// Same ids, blocks and tables as the Italian text in "@/data/encyclopedia".

import type { Chapter } from "@/data/encyclopedia";

export const CHAPTERS_1: Chapter[] = [
  // ───────────────────────────── FOUNDATIONS ─────────────────────────────
  {
    id: "energia",
    part: "Foundations",
    title: "The energy of a detonation",
    kicker: "Kilotons, megatons and where the energy goes",
    summary:
      "What “15 kilotons” means, why the comparison with TNT is a convention, and how the energy is divided between blast wave, heat and radiation.",
    topics: ["diagrammi", "palla-di-fuoco"],
    blocks: [
      {
        t: "p",
        text: "The yield of a nuclear explosion is measured in TNT equivalent. One kiloton (kt) is the energy released by a thousand tonnes of TNT; one megaton (Mt) by a million. It is a convention: the value is fixed by definition, not measured by detonating a thousand tonnes of TNT. Comparison shots with chemical explosives have been fired, however: from about 100 tonnes on 7 May 1945, to calibrate the instruments for Trinity, up to Minor Scale (1985), over 4,000 tonnes of ammonium nitrate and fuel oil, equal to about 4 kt.",
      },
      { t: "formula", tex: "1 kt ≡ 10¹² cal = 4.184 × 10¹² J", caption: "Conventional definition of the kiloton of TNT." },
      {
        t: "p",
        text: "The difference from a chemical explosive is not only one of quantity. A chemical charge releases its energy into a hot gas at a few thousand degrees; a nuclear detonation concentrates an energy millions of times greater in a tiny volume, in less than a microsecond, bringing matter to tens of millions of degrees. At those temperatures much of the energy first leaves as radiation (X-rays), which the air absorbs and turns into the fireball.",
      },
      { t: "h", text: "How the energy is divided" },
      {
        t: "p",
        text: "For an air burst at low or medium altitude (below about 30 km), the Glasstone and Dolan handbook gives a typical breakdown. These are average fractions: they change with yield, with the type of device and above all with altitude.",
      },
      {
        t: "table",
        caption: "Typical distribution of energy in an air burst below 30 km (Glasstone and Dolan 1977, ch. 1).",
        head: ["Form", "Fraction", "Time", "Main effect"],
        rows: [
          ["Blast wave", "≈ 50%", "seconds–tens of seconds", "collapses, flying debris and glass"],
          ["Thermal radiation", "≈ 35%", "fractions of a second–a few seconds", "burns, fires, blindness"],
          ["Initial nuclear radiation", "≈ 5%", "first minute", "acute dose from gamma rays and neutrons"],
          ["Residual radiation", "≈ 10%", "hours–years", "fallout, contamination"],
        ],
      },
      { t: "h", text: "How it changes with altitude" },
      {
        t: "list",
        items: [
          "Surface burst: the fireball touches the ground, and part of the energy excavates the crater and shakes the soil; the effective thermal fraction falls (to about half that of an air burst) and local fallout becomes important.",
          "Air burst at optimum height: maximises the area subjected to a given overpressure; local fallout is negligible because the fireball does not draw up soil.",
          "High altitude (above 30–40 km): the thin air does not hold back the X-rays, which travel far; the blast wave weakens, the fireball expands enormously and the thermal fraction grows.",
          "Space (above about 100 km): almost no blast wave. X-rays, electromagnetic pulse, artificial auroras and radiation belts trapped by the magnetic field dominate.",
          "Underground or underwater: no thermal pulse outside; the energy becomes a seismic or water shock wave, a crater, a column of water and, if the burst is not contained, contamination.",
        ],
      },
      { t: "h", text: "Orders of magnitude" },
      { t: "fact", label: "Hiroshima, 6 August 1945", value: "≈ 15 kt (estimates 13–18 kt)" },
      { t: "fact", label: "Typical modern strategic warhead", value: "100–500 kt" },
      { t: "fact", label: "Tsar Bomba, 1961", value: "≈ 50 Mt: more than three thousand times Hiroshima" },
      {
        t: "p",
        text: "The scale is so wide that yield charts have to be read logarithmically: between the smallest tactical device (fractions of a kiloton) and the largest ever tested there are five orders of magnitude. The effects, however, do not grow in proportion to the energy, as the chapter on scaling laws explains.",
      },
      { t: "figures", topic: "diagrammi" },
    ],
    sources: [
      "S. Glasstone, P. J. Dolan, The Effects of Nuclear Weapons, 3rd ed., U.S. DoD/ERDA, 1977, ch. 1 (§1.20–1.27, distribution of energy).",
      "Office of Technology Assessment, The Effects of Nuclear War, 1979, ch. 2.",
      "Nuclear Weapon Archive (C. Sublette), Nuclear Weapons FAQ, sec. 3 “Effects”.",
    ],
  },
  {
    id: "fissione-fusione",
    part: "Foundations",
    title: "Fission and fusion, in concept",
    kicker: "Where the energy comes from, without entering the workshop",
    summary:
      "Why heavy nuclei that split and light nuclei that join release energy, what a chain reaction is, and why the fission fraction matters for fallout.",
    topics: ["diagrammi", "termonucleari", "manhattan"],
    blocks: [
      {
        t: "p",
        text: "Every atomic nucleus is held together by a binding energy. For nuclei of intermediate mass, such as iron, the binding per nucleon is at its maximum. This is why splitting a very heavy nucleus (fission) or joining two very light nuclei (fusion) leads to more tightly bound configurations, and the difference in energy is released. It is the same physics that powers nuclear power stations and the Sun.",
      },
      { t: "h", text: "Fission" },
      {
        t: "p",
        text: "A heavy nucleus that absorbs a neutron can split into two fragments, emitting on average two or three new neutrons and about 200 MeV of energy, almost all of it as kinetic energy of the fragments. If on average at least one of the neutrons produced causes another fission, the process sustains itself: this is the chain reaction. In a reactor the chain is kept in balance; in an explosion it grows exponentially for a very short time.",
      },
      { t: "formula", tex: "E(fission) ≈ 200 MeV ≈ 3.2 × 10⁻¹¹ J", caption: "Average energy released by a single fission." },
      { t: "fact", label: "Fissions per kiloton", value: "≈ 1.45 × 10²³" },
      { t: "fact", label: "Matter that undergoes fission for 1 kt", value: "≈ 57 grams" },
      {
        t: "p",
        text: "The second number helps to convey the order of magnitude: the Hiroshima bomb drew its energy from the fission of less than one kilogram of material, and the mass actually converted into energy (E = mc²) was about 0.7 grams.",
      },
      { t: "h", text: "Fusion" },
      {
        t: "p",
        text: "The fusion of hydrogen isotopes (deuterium and tritium) releases 17.6 MeV per reaction: less than a fission, but several times more per unit of mass. For the nuclei to come close despite their electrical repulsion, temperatures of tens of millions of degrees are needed: this is why the reactions are called “thermonuclear”. In weapons, those conditions are produced by a first, fission explosion. The design details remain classified and are not a subject of this encyclopedia.",
      },
      { t: "h", text: "Why the distinction matters for the effects" },
      {
        t: "list",
        items: [
          "Blast wave and heat depend on the total energy, not on its origin: a megaton is a megaton.",
          "Fallout depends almost entirely on the share of energy that came from fission, because it is the fission products that are radioactive. Glasstone assumes by convention 50% fission in high-yield weapons.",
          "Fusion neutrons are more energetic: for the same yield, small devices designed to maximise prompt radiation have a relatively larger lethal-dose radius (the so-called enhanced radiation weapons).",
          "The cleanness of a device is always relative: even Tsar Bomba, with about 97% of its energy from fusion according to Soviet sources, produced measurable fallout.",
        ],
      },
      {
        t: "table",
        caption: "Fission fraction in some historical cases (public estimates).",
        head: ["Event", "Yield", "Fission fraction"],
        rows: [
          ["Hiroshima, 1945", "≈ 15 kt", "100%"],
          ["Ivy Mike, 1952", "≈ 10.4 Mt", "≈ 75% (≈ 7.7 Mt)"],
          ["Castle Bravo, 1954", "≈ 15 Mt", "≈ 67% (≈ 10 Mt)"],
          ["Tsar Bomba, 1961", "≈ 50 Mt", "≈ 3%"],
        ],
      },
      { t: "figures", topic: "termonucleari" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 1 (§1.38–1.72, fission, fusion, energy per kiloton).",
      "Nuclear Weapon Archive, Nuclear Weapons FAQ, sec. 2 and 4 (conceptual level).",
      "R. Rhodes, The Making of the Atomic Bomb, Simon & Schuster, 1986.",
      "V. Adamsky, Y. Smirnov, “Moscow's Biggest Bomb”, Cold War International History Project Bulletin 4, 1994.",
    ],
  },
  {
    id: "palla-di-fuoco",
    part: "Foundations",
    title: "The fireball",
    kicker: "The first second",
    summary:
      "From the sphere of plasma to the double flash: how the fireball forms, how large it is and why the thermal pulse has two maxima.",
    topics: ["palla-di-fuoco", "trinity", "diagrammi"],
    blocks: [
      {
        t: "p",
        text: "In the first millionth of a second the residues of the device reach tens of millions of degrees and emit soft X-rays. The air absorbs them within a few metres and becomes incandescent in turn: a luminous sphere is born, the fireball, which grows and cools while emitting visible and infrared light.",
      },
      { t: "h", text: "The double flash" },
      {
        t: "p",
        text: "Seen from afar, the flash has a characteristic signature in two stages. The first maximum lasts a few milliseconds: it is the surface of the newly formed blast wave, extremely hot. Immediately afterwards the compressed, ionised air in front of the sphere becomes opaque and hides the hot interior: the brightness collapses to a minimum. When the blast wave moves away and cools, it becomes transparent again (the “breakaway”) and the fireball reappears: this is the second maximum, much longer, which carries about 99% of the thermal energy.",
      },
      {
        t: "p",
        text: "This signature is so typical that it has been used by the Vela satellites, since the 1960s, to recognise nuclear explosions in the atmosphere: a flash with two maxima and a minimum in between has no known natural causes.",
      },
      { t: "formula", tex: "t_max ≈ 0.0417 · Y^0.44 s   (Y in kt)", caption: "Time of the second thermal maximum for a low-altitude air burst (Glasstone and Dolan, ch. 7)." },
      {
        t: "table",
        caption: "Time of the second maximum and order of magnitude of the fireball (estimates for an air burst near sea level; radius ≈ 55 m × Y^0.4, consistent with the maximum diameter of about 1,740 m given by Glasstone and Dolan, §2.05, for 1 Mt).",
        head: ["Yield", "t_max", "Indicative maximum radius"],
        rows: [
          ["1 kt", "≈ 0.04 s", "≈ 50–60 m"],
          ["15 kt", "≈ 0.14 s", "≈ 160–200 m"],
          ["100 kt", "≈ 0.32 s", "≈ 350–400 m"],
          ["1 Mt", "≈ 0.87 s", "≈ 0.85–1 km"],
          ["10 Mt", "≈ 2.4 s", "≈ 2–2.5 km"],
        ],
      },
      {
        t: "p",
        text: "The maximum radius grows roughly as Y^0.4. Estimates differ between sources by 20–30% because the fireball has no sharp edge: it depends on which brightness threshold is chosen. One practical consequence matters more than the precise number: if the fireball touches the ground, it draws up soil and produces abundant local fallout. This is why the height of burst decides the contamination.",
      },
      { t: "h", text: "After the flash" },
      {
        t: "list",
        items: [
          "Within a few seconds the blast wave detaches from the fireball and continues on its own.",
          "The fireball, lighter than the surrounding air, rises like a hot-air balloon at about 75–100 m/s for the higher yields, drawing in air and, if close to the ground, dust and debris.",
          "After some tens of seconds it stops being luminous and becomes the head of the mushroom cloud.",
          "For one megaton, about 75–80% of the thermal energy is emitted within roughly ten times t_max, so in less than ten seconds: long enough for improvised cover to reduce burns, not long enough for people in the open to react in the first instant.",
        ],
      },
      { t: "fact", label: "Trinity, 16 July 1945", value: "at 25 thousandths of a second the fireball already had a radius of ≈ 130 m, that is, it was ≈ 260 m wide (G. I. Taylor's measurements from the photographs)" },
      { t: "figures", topic: "palla-di-fuoco" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 2 (§2.03–2.33, development of the fireball) and ch. 7 (§7.80–7.89, thermal pulse and t_max).",
      "Nuclear Weapon Archive, Nuclear Weapons FAQ, sec. 5.2.",
      "Los Alamos Scientific Laboratory, Trinity test photographic records (Berlyn Brixner), 1945.",
    ],
  },
  {
    id: "scala",
    part: "Foundations",
    title: "Scaling laws",
    kicker: "Why a thousand times more powerful does not mean a thousand times farther",
    summary:
      "The cube-root law, why areas grow as Y^(2/3), and why many small warheads cover more ground than one large one.",
    topics: ["diagrammi", "onda-urto"],
    blocks: [
      {
        t: "p",
        text: "A blast wave fills a volume. If the energy doubles, other conditions being equal, the same level of overpressure is found at the distance where the enclosed volume has doubled. The volume of a sphere grows as the cube of the radius, so the distance grows as the cube root of the energy. This is the Hopkinson–Cranz law, verified both with chemical explosives and in nuclear tests.",
      },
      { t: "formula", tex: "R(Y) = R(1 kt) · Y^(1/3)", caption: "Cube-root scaling: distance at which a given overpressure occurs." },
      { t: "formula", tex: "A ∝ R² ∝ Y^(2/3)", caption: "The area affected grows only as the yield to the power of two thirds." },
      {
        t: "table",
        caption: "Scaling multipliers relative to 1 kt.",
        head: ["Yield", "Radius (×)", "Area (×)"],
        rows: [
          ["1 kt", "1", "1"],
          ["8 kt", "2", "4"],
          ["15 kt", "2.5", "6.1"],
          ["125 kt", "5", "25"],
          ["1 Mt", "10", "100"],
          ["50 Mt", "36.8", "1,357"],
        ],
      },
      {
        t: "p",
        text: "From this comes a counterintuitive result that has guided arsenals since the 1970s: ten 100 kt warheads, well distributed, destroy more area than a single 1 Mt warhead, because 10 × 100^(2/3) ≈ 215 against 1000^(2/3) = 100. This is why, with more accurate missiles and multiple warheads, the average yield of warheads fell while their number grew.",
      },
      { t: "h", text: "Not everything scales in the same way" },
      {
        t: "list",
        items: [
          "Blast wave: cube root, with corrections for altitude and air pressure (Sachs scaling).",
          "Heat: the fluence decreases with the square of the distance and with absorption by the air, so thermal radii grow faster than the cube root, roughly as Y^0.4, until haze limits them. For high yields, heat is the effect with the largest radius.",
          "Prompt radiation: the air absorbs it exponentially, so the radius grows very slowly. Doubling the yield adds only a few hundred metres.",
          "Fallout: it depends on the fission fraction, the height of burst and the wind, and stretches downwind for hundreds of kilometres: it is not a circle and does not obey a single law.",
        ],
      },
      {
        t: "table",
        caption: "Order of magnitude of the radii for an air burst at optimum height (clear atmosphere; values rounded from Glasstone and Dolan and from the Brode fit).",
        head: ["Effect", "15 kt", "100 kt", "1 Mt"],
        rows: [
          ["5 psi (34 kPa)", "≈ 1.7 km", "≈ 3.1 km", "≈ 6.7 km"],
          ["3rd-degree burns", "≈ 1.9 km", "≈ 4.5 km", "≈ 11 km"],
          ["Prompt dose 5 Gy", "≈ 1.2–1.3 km", "≈ 1.6–1.8 km", "≈ 2.5–3 km"],
        ],
      },
      {
        t: "p",
        text: "The table shows the change of regime. At 15 kt the three circles have comparable radii; at 1 Mt the prompt radiation lies entirely within the area already destroyed by the blast, and the heat reaches twice as far. These are orders of magnitude: humidity, clouds and terrain can shift the values by as much as 30–50%.",
      },
      { t: "figures", topic: "diagrammi" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 3 (§3.60–3.69, scaling laws) and ch. 7 (§7.98).",
      "H. L. Brode, Airblast From Nuclear Bursts — Analytic Approximations, Pacific-Sierra Research, PSR Report 1419-3, 1986.",
      "Office of Technology Assessment 1979, ch. 2 and appendix A.",
    ],
  },

  // ───────────────────────────── EFFECTS ─────────────────────────────
  {
    id: "onda-urto",
    part: "Effects",
    title: "The blast wave",
    kicker: "Overpressure, wind and the wall that arrives after the flash",
    summary:
      "How the blast wave forms, the difference between overpressure and dynamic pressure, the Mach stem, the optimum height of burst and the damage table.",
    topics: ["onda-urto", "hiroshima", "diagrammi"],
    blocks: [
      {
        t: "p",
        text: "The blast wave is a front of compressed air that moves away from the point of burst at supersonic speed and slows down to the speed of sound. Behind the front the pressure rises suddenly above atmospheric pressure (overpressure) and the air moves outwards in a violent wind. Then the pressure falls below its normal value (negative phase) and the wind reverses, more weakly.",
      },
      {
        t: "p",
        text: "For 1 Mt, the front is at about 5 km after 10 seconds and at about 19 km after 50 seconds (Glasstone and Dolan, §2.32). Between the flash and the arrival of the wave there is therefore an interval that grows with distance: in Hiroshima, people 3 km away saw the light a few seconds before the blow, and many of those injured by glass had gone to the window to look.",
      },
      { t: "h", text: "Overpressure and dynamic pressure" },
      {
        t: "p",
        text: "Two quantities are used. Static overpressure crushes: it loads walls and roofs from the outside. Dynamic pressure, linked to the wind, pushes and drags: it overturns vehicles, fells trees and poles, and hurls people and debris. Tall, light structures are sensitive to the second, large closed panels to the first.",
      },
      { t: "formula", tex: "q = 5p² / (2·(7P₀ + p))", caption: "Peak dynamic pressure q as a function of overpressure p (P₀ = ambient pressure; ideal air). At 10 psi, q ≈ 2.2 psi." },
      { t: "h", text: "Reflection and the Mach stem" },
      {
        t: "p",
        text: "In an air burst, the incident wave strikes the ground and is reflected. Beyond a certain distance from ground zero the reflected wave, which travels through air already heated and compressed, catches up with the incident one and the two merge into a single vertical front, stronger than either: the Mach stem. It is because they exploit this reinforcement that air bursts are more destructive, against ordinary structures, than surface bursts of the same yield.",
      },
      {
        t: "p",
        text: "For each level of overpressure there is a height of burst that carries it farthest. For 5 psi, in the Brode fit used by Ground Zero, it is about 276 m × Y^(1/3) (Y in kt): about 680 m for 15 kt, 2.8 km for 1 Mt. Higher levels require lower heights. The Hiroshima bomb exploded at about 580–600 m, the Nagasaki bomb at about 500 m: heights close to the optimum for urban damage.",
      },
      { t: "h", text: "Damage to buildings" },
      {
        t: "table",
        caption: "Peak overpressure and typical damage (Glasstone and Dolan, ch. 5; OTA 1979). The wind shown is the peak value at sea level.",
        head: ["Overpressure", "kPa", "Peak wind", "Typical effects"],
        rows: [
          ["0.5–1 psi", "3.5–7", "≈ 30–60 km/h", "broken windows; injuries from glass fragments"],
          ["2 psi", "14", "≈ 110 km/h", "moderate damage to houses, roofs and window frames torn off"],
          ["3 psi", "21", "≈ 160 km/h", "houses of timber and light masonry severely damaged"],
          ["5 psi", "34", "≈ 260 km/h", "collapse of most dwellings; historical threshold for “urban destruction”"],
          ["10 psi", "69", "≈ 470 km/h", "reinforced concrete buildings severely damaged or destroyed"],
          ["20 psi", "138", "≈ 800 km/h", "even heavy reinforced concrete structures collapse"],
        ],
      },
      { t: "h", text: "Effects on people" },
      {
        t: "p",
        text: "The human body tolerates surprisingly high overpressures: it takes about ten psi for the first direct lung injuries, and about 40 for pressure alone to begin to kill. But in a city the great majority of blast victims do not die from the pressure: they die under collapsing buildings, struck by debris and glass, or thrown against hard surfaces. This is why the mortality curves used in planning (OTA 1979) are much more severe than the physiological ones.",
      },
      {
        t: "table",
        caption: "Direct effects of overpressure on the human body, long-duration wave (Glasstone and Dolan, Table 12.38; indicative values).",
        head: ["Effect", "Overpressure"],
        rows: [
          ["Threshold for eardrum rupture", "≈ 5 psi (35 kPa)"],
          ["Eardrum rupture in 50% of cases", "≈ 15–20 psi (100–140 kPa) above 20 years of age; ≈ 30–35 psi (205–240 kPa) below"],
          ["Threshold for lung injury", "≈ 12 psi, 8–15 (55–100 kPa)"],
          ["50% direct mortality", "≈ 62 psi, 50–75 (345–515 kPa)"],
        ],
      },
      {
        t: "table",
        caption: "Indicative probabilities of death and injury for people in ordinary buildings, according to the Office of Technology Assessment (1979).",
        head: ["Zone", "Deaths", "Injuries"],
        rows: [
          ["Above 12 psi", "≈ 98%", "≈ 2%"],
          ["5–12 psi", "≈ 50%", "≈ 40%"],
          ["2–5 psi", "≈ 5%", "≈ 45%"],
          ["1–2 psi", "≈ 0–1%", "≈ 25%"],
        ],
      },
      { t: "fact", label: "Duration of the positive phase at 5 psi", value: "≈ 0.25–0.3 s for 1 kt; ≈ 2.5–3 s for 1 Mt (Glasstone and Dolan, fig. 3.76, Y^(1/3) scaling)" },
      {
        t: "p",
        text: "Duration matters: a long wave loads a structure more thoroughly than a short one with the same peak. This is why a large warhead is more destructive, for the same overpressure, than a small one, and why tables for structures usually refer to a stated yield.",
      },
      { t: "figures", topic: "onda-urto" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 3 (blast wave phenomena, §3.01–3.80), ch. 5 (damage to structures), ch. 12 (§12.38, overpressure injuries).",
      "H. L. Brode, Airblast From Nuclear Bursts — Analytic Approximations, PSR Report 1419-3, 1986.",
      "Office of Technology Assessment, The Effects of Nuclear War, 1979, ch. 2 (table of damage probabilities).",
      "U.S. Strategic Bombing Survey, The Effects of Atomic Bombs on Hiroshima and Nagasaki, 1946.",
    ],
  },
  {
    id: "termico",
    part: "Effects",
    title: "The thermal pulse",
    kicker: "Burns, fires and firestorm",
    summary:
      "How much energy reaches one square centimetre, why burn thresholds rise with yield, how the atmosphere filters the heat, and the difference between a spreading fire and a firestorm.",
    topics: ["termico", "hiroshima", "nagasaki"],
    blocks: [
      {
        t: "p",
        text: "About a third of the energy of an air burst leaves as visible and infrared light. It travels at the speed of light, in a straight line: everything in view of the fireball receives it, everything in shadow is protected from it. In Hiroshima the “shadows” of people and objects printed on walls and steps are the mark of this geometry.",
      },
      { t: "formula", tex: "Q = f · E · T / (4π D²)", caption: "Thermal fluence Q at distance D: f thermal fraction (≈ 0.35 in air), E total energy, T transmittance of the atmosphere." },
      {
        t: "p",
        text: "Fluence is traditionally expressed in calories per square centimetre (1 cal/cm² ≈ 41.8 kJ/m²). For comparison, the midday summer sun delivers about 0.02 cal/cm² per second: a pulse of 10 cal/cm² concentrated in one second is equivalent to a few hundred suns.",
      },
      { t: "h", text: "Why the thresholds rise with yield" },
      {
        t: "p",
        text: "Skin carries heat away. If the same energy arrives over a longer time, part of it is dissipated and the damage is smaller. Since the pulse of a megaton lasts seconds and that of a kiloton fractions of a second, more calories are needed to cause burns with a large weapon. The same applies to the ignition of materials.",
      },
      {
        t: "table",
        caption: "Indicative fluences for burns to exposed skin (cal/cm²), skin of medium pigmentation. Values rounded from the curves in Glasstone and Dolan (fig. 12.64; burn probability in fig. 12.65): fair skin requires slightly higher values, dark skin about 10–15% less. Variability between individuals is wide.",
        head: ["Yield", "1st degree", "2nd degree", "3rd degree"],
        rows: [
          ["1 kt", "≈ 2", "≈ 4", "≈ 6"],
          ["10–20 kt", "≈ 2.4", "≈ 4.5", "≈ 7"],
          ["100 kt", "≈ 2.7", "≈ 5", "≈ 8.5"],
          ["1 Mt", "≈ 3.3", "≈ 6–6.5", "≈ 10"],
          ["10 Mt", "≈ 4", "≈ 7.5", "≈ 12"],
        ],
      },
      {
        t: "p",
        text: "Third-degree burns over more than 20–25% of the body surface are potentially fatal even with modern care; without specialised care the threshold is lower. “Flash” burns affect the parts that are uncovered and facing the burst; light-coloured clothes reflect part of the light, dark ones absorb it. In Hiroshima the patterns of kimonos remained imprinted on the skin.",
      },
      { t: "h", text: "The atmosphere as a filter" },
      {
        t: "list",
        items: [
          "Visibility: in clear air (visibility above 20–50 km) transmittance stays high for many kilometres; with haze or smog it falls by a factor of two or more.",
          "Clouds: a cloud layer between the burst and the ground can screen out much of the heat; a layer above a low burst can reflect it towards the ground and increase it.",
          "Snow and light-coloured surfaces reflect and can increase exposure; dense vegetation gives shade.",
          "Flash and blindness: even tens of kilometres away, at night, looking at the fireball can cause temporary blindness (minutes) and, if the image falls on the retina, permanent retinal burns.",
        ],
      },
      { t: "h", text: "Fires" },
      {
        t: "p",
        text: "Paper, curtains, dry leaves and light fabrics ignite at as little as 3 to 10 cal/cm². Many fires, however, start indirectly: the blast wave overturns stoves and cookers and breaks power lines and gas pipes. In the cities of 1945, with houses of wood and paper and breakfast on the fire, secondary fires were countless.",
      },
      {
        t: "p",
        text: "Two regimes are distinguished. In a spreading fire (conflagration) the front moves, driven by the wind, and can cover great distances. In a firestorm thousands of separate fires merge into a single convective column that draws in air from every direction, with winds of up to 50–80 km/h towards the centre: inside, the temperature and the lack of oxygen make survival almost impossible even in shelters. It takes a great deal of fuel per square metre, many simultaneous fires and a light wind.",
      },
      {
        t: "table",
        caption: "Fires in the two cities in 1945 (U.S. Strategic Bombing Survey 1946; Glasstone and Dolan, §7.73–7.77).",
        head: ["", "Hiroshima", "Nagasaki"],
        rows: [
          ["Yield", "≈ 15 kt", "≈ 21 kt"],
          ["Start of the firestorm", "≈ 20 minutes later; peak within 2–3 hours", "did not develop"],
          ["Burned area", "≈ 11–13 km²", "≈ 6–7 km² destroyed"],
          ["Reason for the difference", "flat, dense city, light wind", "narrow valleys and hills, more widely spaced buildings, wind"],
        ],
      },
      {
        t: "p",
        text: "The Hiroshima firestorm was not unique in the war: Hamburg (July 1943) and Tokyo (March 1945) had already experienced them under conventional bombing. The difference was that in Hiroshima one aircraft and one instant were enough. Today cities have more concrete but also much more fuel per square metre (furnishings, plastics, motor fuels), and climate studies, such as those by Toon and Robock, assume that large-scale urban fires are likely after a burst over a city.",
      },
      { t: "figures", topic: "termico" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 7 (thermal radiation and its effects, §7.01–7.110) and ch. 12 (§12.13–12.75, burns and eye injuries).",
      "U.S. Strategic Bombing Survey, The Effects of Atomic Bombs on Hiroshima and Nagasaki, 1946.",
      "Office of Technology Assessment 1979, ch. 2 (fires and firestorms).",
      "L. Eden, Whole World on Fire, Cornell University Press, 2004.",
    ],
  },
  {
    id: "radiazione-iniziale",
    part: "Effects",
    title: "Initial radiation",
    kicker: "Gamma rays and neutrons in the first minute",
    summary:
      "What gray, sievert, rad and rem measure; how much dose kills; the three forms of acute radiation syndrome; and why prompt radiation matters more in small weapons.",
    topics: ["radiazione", "medicina", "hiroshima"],
    blocks: [
      {
        t: "p",
        text: "By convention, initial nuclear radiation is that emitted within the first minute, the time in which the cloud rises far enough to carry the radioactive products out of range of the ground. It comprises gamma rays, from fissions and from neutron capture in the air and in the fission products, and fast neutrons. The air attenuates it almost exponentially: every few hundred metres the dose falls by a substantial factor, and this is why its radius grows little with yield.",
      },
      { t: "h", text: "The units" },
      {
        t: "table",
        caption: "Units of dose used in radiation protection and in the historical literature.",
        head: ["Unit", "What it measures", "Equivalences"],
        rows: [
          ["gray (Gy)", "absorbed dose: energy per unit of mass", "1 Gy = 1 J/kg = 100 rad"],
          ["rad", "historical unit of absorbed dose", "1 rad = 0.01 Gy"],
          ["sievert (Sv)", "equivalent/effective dose, weighted by type of radiation and organ", "1 Sv = 100 rem"],
          ["rem", "historical unit of equivalent dose", "1 rem = 0.01 Sv"],
          ["roentgen (R)", "exposure: ionisation produced in air by gamma rays", "for gamma rays, 1 R ≈ 0.0087 Gy in air, ≈ 1 rad in tissue"],
        ],
      },
      {
        t: "p",
        text: "Acute effects are discussed in gray, because the sievert was designed for long-term risks at low doses. For comparison: a resident of Italy receives on average about 3.3 mSv a year from natural background, radon included (ISPRA estimate; the world average is about 2.4), an abdominal CT scan gives about 10 mSv. The doses discussed in this chapter are a hundred to a thousand times greater, received in a few seconds.",
      },
      { t: "fact", label: "LD50/60 without treatment (dose to the bone marrow)", value: "≈ 3.5–4.5 Gy" },
      { t: "fact", label: "LD50/60 with modern intensive care", value: "≈ 6–7 Gy (estimate)" },
      { t: "h", text: "Acute radiation syndrome" },
      {
        t: "p",
        text: "Above about 1 Gy to the whole body, acute radiation syndrome (ARS) appears. It unfolds in four phases: prodromes (nausea, vomiting, fatigue, sometimes fever) in the first hours; a latent phase of apparent well-being; the phase of manifest illness; recovery or death. The higher the dose, the earlier the symptoms and the shorter the latency: the time to onset of vomiting is one of the indicators used to estimate the dose received.",
      },
      {
        t: "table",
        caption: "The forms of acute radiation syndrome (indicative values from UNSCEAR, IAEA and the medical literature; whole-body doses, low-LET radiation).",
        head: ["Form", "Dose", "Critical organ", "Typical course"],
        rows: [
          ["Mild", "≈ 1–2 Gy", "bone marrow", "nausea in some; fall in white blood cells; survival almost certain"],
          ["Haematopoietic", "≈ 2–6(8) Gy", "bone marrow", "latency 1–3 weeks; infections and haemorrhages; deaths between 3 and 8 weeks, many avoidable with treatment"],
          ["Gastrointestinal", "≈ 6(8)–20(30) Gy", "intestinal lining", "vomiting and diarrhoea within hours; dehydration, sepsis; death in 1–2 weeks in most cases"],
          ["Neurovascular", "above ≈ 20–30 Gy", "nervous system and blood vessels", "confusion, shock, collapse in minutes–hours; death in 1–2 days"],
        ],
      },
      {
        t: "p",
        text: "Burns and trauma make the prognosis much worse: these are known as combined injuries. A dose that would be survivable on its own often becomes lethal if an extensive burn is added, because the damaged bone marrow cannot defend the wounds against infection. In Hiroshima and Nagasaki many of the deaths in the following weeks had this origin.",
      },
      { t: "h", text: "How far" },
      {
        t: "table",
        caption: "Indicative distance of the 5 Gy prompt dose in the open, measured from the point of burst (slant range; for a high burst the ground distance is smaller). Estimates rounded from Glasstone and Dolan, fig. 8.33a–b, including neutrons; they depend on altitude, humidity and type of device, with uncertainties of up to a factor of 2.",
        head: ["Yield", "5 Gy radius", "5 psi radius"],
        rows: [
          ["1 kt", "≈ 0.7–0.8 km", "≈ 0.7 km"],
          ["15 kt", "≈ 1.2–1.3 km", "≈ 1.7 km"],
          ["100 kt", "≈ 1.6–1.8 km", "≈ 3.1 km"],
          ["1 Mt", "≈ 2.5–3 km", "≈ 6.7 km"],
        ],
      },
      {
        t: "p",
        text: "Below about ten kilotons, prompt radiation can reach farther than the destructive blast: people who appear unhurt may have received a lethal dose. Above that, the radiation circle almost always stays inside the circle of collapsed buildings. Concrete buildings and earth reduce the dose considerably: a thick wall or a basement can halve it several times over.",
      },
      { t: "figures", topic: "medicina" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 8 (initial nuclear radiation) and ch. 12 (§12.100–12.140, acute biological effects).",
      "UNSCEAR 1988 Report, Annex G “Early effects in man of high doses of radiation”.",
      "IAEA/WHO, Diagnosis and Treatment of Radiation Injuries, Safety Reports Series 2, 1998.",
      "Radiation Effects Research Foundation (RERF), DS02 and DS86 dosimetry.",
    ],
  },
  {
    id: "fallout",
    part: "Effects",
    title: "Fallout",
    kicker: "The dust that comes back down, and the rule of seven and ten",
    summary:
      "Local and global fallout, the t^-1.2 decay of Way and Wigner, the 7:10 rule, integrated dose, the protection factors of buildings and the lesson of Castle Bravo.",
    topics: ["fallout", "difesa-civile", "termonucleari"],
    blocks: [
      {
        t: "p",
        text: "Fallout is radioactive material that falls back from the cloud. When the fireball touches the ground it draws up hundreds of thousands of tonnes of earth and debris; the fission products condense on these particles, which come down within hours along the direction of the wind. This is local fallout, the most dangerous kind. The finest particles, or those from an air burst, rise into the stratosphere and come down over months or years across the whole hemisphere: this is global fallout, at much lower doses.",
      },
      {
        t: "p",
        text: "An air burst high enough to keep the fireball from touching the ground produces little local fallout. Hiroshima and Nagasaki had modest local contamination, concentrated in the “black rain” that fell in the following hours. A surface burst of comparable yield can instead contaminate hundreds of square kilometres to lethal levels.",
      },
      { t: "h", text: "How quickly it decays" },
      {
        t: "p",
        text: "Fallout is a mixture of hundreds of radionuclides with different half-lives. In 1948 Katharine Way and Eugene Wigner showed that, taken together, they decay to a good approximation according to a power law. It is valid between about half an hour and six months after the burst.",
      },
      { t: "formula", tex: "R(t) = R₁ · t^(−1.2)   (t in hours)", caption: "Dose rate at time t, with R₁ the reference dose rate at one hour (H+1)." },
      {
        t: "p",
        text: "From this follows a rule of thumb used in civil defence: every time the elapsed time is multiplied by seven, the dose rate is divided by ten. The one-hour rate, R₁, is a reference quantity: in many places the fallout arrives later, but R₁ is still used to describe the contamination of a location.",
      },
      {
        t: "table",
        caption: "The 7:10 rule starting from a reference dose rate of 1,000 R/h (≈ 10 Gy/h) at H+1.",
        head: ["Time after the burst", "Dose rate", "Fraction of R₁"],
        rows: [
          ["1 hour", "1,000 R/h", "100%"],
          ["7 hours", "≈ 100 R/h", "10%"],
          ["49 hours (≈ 2 days)", "≈ 10 R/h", "1%"],
          ["343 hours (≈ 2 weeks)", "≈ 1 R/h", "0.1%"],
          ["≈ 100 days", "≈ 0.1 R/h", "0.01%"],
        ],
      },
      { t: "formula", tex: "D(t_a → t_b) = 5 · R₁ · (t_a^(−0.2) − t_b^(−0.2))", caption: "Dose accumulated between arrival t_a and exit t_b, integrating the t^(−1.2) law." },
      {
        t: "p",
        text: "The integral has an important consequence: a large part of the dose that would be received by staying in the open for ever arrives in the first hours. From the arrival time t_a to infinity the total dose is 5·R₁·t_a^(−0.2). For fallout that arrives one hour later, the first 6 hours give about 30% of the total dose, the first day and a half about half, the first week about two thirds. Staying sheltered for the first one or two days is therefore the most effective protective measure.",
      },
      { t: "h", text: "Protection factors" },
      {
        t: "p",
        text: "Mass and distance shield. The protection factor (PF) is the ratio between the dose in the open and the dose in shelter. A PF of 10 reduces the dose tenfold; a PF of 40 is considered by US planning to be the minimum for an adequate shelter.",
      },
      {
        t: "table",
        caption: "Indicative protection factors against fallout (Glasstone and Dolan, ch. 9; FEMA, Planning Guidance for Response to a Nuclear Detonation, 2010/2022). Orders of magnitude.",
        head: ["Location", "Typical PF"],
        rows: [
          ["In the open", "1"],
          ["Car", "≈ 1.5–2"],
          ["Single-storey timber house, ground floor", "≈ 2–3"],
          ["Masonry house, ground floor, inner room", "≈ 5–10"],
          ["Basement of a house", "≈ 10–20"],
          ["Large concrete building, middle floors, inner core", "≈ 20–100"],
          ["Basement of a large building", "≈ 50–200"],
          ["Underground shelter or deep tunnel", "≥ 200–1,000"],
        ],
      },
      { t: "h", text: "Castle Bravo, 1 March 1954" },
      {
        t: "p",
        text: "The largest test by the United States, at Bikini Atoll, yielded about 15 Mt instead of the expected 4–8, because of a secondary nuclear reaction that the designers had underestimated. The wind aloft had turned towards the east. The cloud deposited heavy fallout over an area hundreds of kilometres long.",
      },
      {
        t: "list",
        items: [
          "The Japanese fishing boat Daigo Fukuryū Maru, about 130–160 km to the east (sources vary), was covered in white dust. The 23 men on board developed acute radiation syndrome; the radio operator Aikichi Kuboyama died in September 1954 (the precise cause, to which hepatitis from a transfusion also contributed, is debated).",
          "Rongelap, about 180 km away: 64 inhabitants received whole-body doses estimated at around 1.75–1.9 Gy before being evacuated after about two days; other inhabitants, of Ailinginae and Utirik, received lower doses. In the following years thyroid nodules and tumours emerged.",
          "The accident made the word fallout known to the world and gave impetus to the first campaigns against atmospheric testing, leading up to the 1963 treaty.",
        ],
      },
      { t: "figures", topic: "fallout" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 9 (local fallout, §9.01–9.150; 7:10 rule §9.145; protection factors §9.152 ff.).",
      "K. Way, E. P. Wigner, “The Rate of Decay of Fission Products”, Physical Review 73, 1948.",
      "FEMA, Planning Guidance for Response to a Nuclear Detonation, 2nd ed. 2010, 3rd ed. 2022.",
      "R. A. Conard et al., Brookhaven medical reports on the Marshall Islands, 1955–1980.",
      "Nuclear Weapon Archive, “Operation Castle”.",
    ],
  },
  {
    id: "crateri",
    part: "Effects",
    title: "Craters, underground and underwater bursts",
    kicker: "When the energy goes into the ground or the water",
    summary:
      "How a crater forms, the Sedan test, the base surge of Crossroads Baker, contained explosions, and the link between seismic magnitude and yield used in international verification.",
    topics: ["crateri", "sotterranei", "subacquei"],
    blocks: [
      {
        t: "p",
        text: "When a burst takes place on the ground or just below it, part of the energy goes into the soil: it vaporises it, shatters it and ejects it, forming a crater. The apparent crater of a 1 Mt surface burst in dry soil has a diameter of the order of 300–400 m and a depth of some tens of metres. For very hard targets, such as silos, this is what counts, not the overpressure in air.",
      },
      { t: "h", text: "Sedan, 6 July 1962" },
      {
        t: "p",
        text: "As part of the Plowshare programme, which studied civilian uses such as the excavation of canals and harbours, the United States detonated 104 kt at a depth of 194 m in the Nevada desert. The crater is about 390 m wide and about 98 m deep: about 11 million tonnes of earth were moved. The radioactive cloud, which drifted beyond the test site, was one of the largest sources of domestic contamination in the United States from testing. Plowshare was closed down in 1977.",
      },
      { t: "fact", label: "Sedan crater", value: "≈ 390 m in diameter, ≈ 98 m deep" },
      { t: "h", text: "Contained underground bursts" },
      {
        t: "p",
        text: "At sufficient depth (as a guide, more than 100 m × Y^(1/3)) the explosion does not reach the surface. A cavity of molten rock forms and then collapses, often leaving a subsidence crater at the surface. Since 1963 almost all tests have been of this type; some nevertheless vented radioactive gases, such as Baneberry in Nevada in 1970.",
      },
      { t: "h", text: "Seismic magnitude and yield" },
      {
        t: "p",
        text: "An underground explosion generates seismic waves that can be recorded all over the world. The network of the CTBTO's International Monitoring System uses body-wave magnitude (mb) to estimate its yield. The relation depends on geology and depth; for hard, well-coupled rock a typical form is:",
      },
      { t: "formula", tex: "m_b ≈ 4.45 + 0.75 · log₁₀(Y)   (Y in kt)", caption: "Indicative relation for hard rock (Ringdal, Marshall and Alewine 1992, from the Semipalatinsk tests). In dry, porous ground the same yield gives a lower magnitude." },
      {
        t: "table",
        caption: "Magnitude and yield of the North Korean tests (public estimates, wide uncertainties).",
        head: ["Date", "m_b", "Estimated yield"],
        rows: [
          ["9 October 2006", "≈ 4.1–4.3", "≈ 0.5–1 kt"],
          ["25 May 2009", "≈ 4.5–4.7", "≈ 2–5 kt"],
          ["12 February 2013", "≈ 4.9–5.1", "≈ 6–16 kt"],
          ["6 January 2016", "≈ 4.8–5.1", "≈ 7–10 kt"],
          ["9 September 2016", "≈ 5.1–5.3", "≈ 10–25 kt"],
          ["3 September 2017", "≈ 6.1–6.3", "≈ 70–280 kt (central estimate 150–250)"],
        ],
      },
      { t: "h", text: "Underwater" },
      {
        t: "p",
        text: "On 25 July 1946, in the Crossroads Baker test, 23 kt exploded at a depth of about 27 m in Bikini lagoon, beneath a target fleet of decommissioned ships. A column of water about 600 m in diameter and almost 2 km high rose up; as it fell back it generated a base surge: a ring of radioactive mist that slid across the lagoon for kilometres. Eight ships sank, and many of the others remained so contaminated that it was not possible to decontaminate them. The chemist Glenn Seaborg called it “the world's first nuclear disaster”.",
      },
      {
        t: "list",
        items: [
          "In water the shock wave travels faster and is attenuated less than in air: this is the mechanism of the nuclear torpedoes and depth charges of the 1950s and 1960s.",
          "Wigwam (14 May 1955, about 30 kt at a depth of about 600 m in the Pacific) measured the effects on submarines.",
          "Bursts in shallow water can generate surface waves, but estimates of “nuclear tsunamis” capable of flooding distant coasts have been repeatedly scaled down: much of the energy is dissipated close to the point of burst.",
        ],
      },
      { t: "figures", topic: "subacquei" },
      { t: "figures", topic: "crateri" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 6 (ground phenomena and craters) and ch. 2 (§2.47–2.69, underwater bursts and base surge).",
      "U.S. DOE/NV, United States Nuclear Tests July 1945 through September 1992, DOE/NV-209, rev. 16, 2015.",
      "F. Ringdal, P. D. Marshall, R. W. Alewine, “Seismic yield determination of Soviet underground nuclear explosions at the Shagan River test site”, Geophysical Journal International 109, 1992; D. Bowers, N. D. Selby, “Forensic Seismology and the Comprehensive Nuclear-Test-Ban Treaty”, Annual Review of Earth and Planetary Sciences 37, 2009; NORSAR and CTBTO reports on the North Korean tests.",
      "D. Bradley, No Place to Hide, 1948; W. Shurcliff, Bombs at Bikini, 1947.",
    ],
  },
  {
    id: "alta-quota",
    part: "Effects",
    title: "High altitude and electromagnetic pulse",
    kicker: "When the burst touches nothing, but reaches everything",
    summary:
      "The three components of the electromagnetic pulse (E1, E2, E3), Starfish Prime and the street lights of Honolulu, the artificial radiation belts and the geometry of the horizon.",
    topics: ["alta-quota", "diagrammi"],
    blocks: [
      {
        t: "p",
        text: "Above a few tens of kilometres the air is too thin to sustain a powerful blast wave. The gamma rays from the burst, however, reach the upper part of the atmosphere (20–40 km) over an enormous area and strip electrons from the air molecules. These electrons, deflected by the Earth's magnetic field, radiate an electromagnetic pulse (EMP) that strikes everything in view of the burst.",
      },
      { t: "h", text: "The three components" },
      {
        t: "table",
        caption: "Components of the electromagnetic pulse from a high-altitude burst (US Congress EMP Commission, 2004–2008; IEC 61000-2-9).",
        head: ["Component", "Duration", "Origin", "Typical targets"],
        rows: [
          ["E1", "nanoseconds (rise ≈ 2–5 ns)", "Compton electrons from gamma rays", "electronics, solid-state components; fields up to tens of kV/m"],
          ["E2", "microseconds–milliseconds", "scattered gamma rays and neutrons", "similar to lightning; dangerous after E1, which may have damaged the protections"],
          ["E3", "seconds–minutes", "disturbance of the Earth's magnetic field", "power lines and long cables, transformers; similar to a strong geomagnetic storm"],
        ],
      },
      { t: "h", text: "Starfish Prime, 9 July 1962" },
      {
        t: "p",
        text: "The United States detonated 1.4 Mt at an altitude of about 400 km above Johnston Atoll, in the Pacific. In Honolulu, about 1,450 km away, some 300 street lights went out, burglar alarms were set off and a microwave telephone link was damaged. The sky lit up with an artificial aurora visible for minutes as far as Hawaii and Samoa.",
      },
      {
        t: "p",
        text: "The electrons injected into the Van Allen belts formed an artificial radiation belt that persisted for years. In the following months at least six or seven satellites, among them Telstar 1, Ariel 1 and Transit 4B, were damaged or failed: at the time, about a third of the satellites in low orbit. The Soviet Project K tests, in October 1962 over Kazakhstan, also caused damage to power and telephone lines.",
      },
      { t: "fact", label: "Starfish Prime", value: "1.4 Mt at 400 km; effects at 1,450 km" },
      { t: "h", text: "The geometry of the horizon" },
      {
        t: "p",
        text: "E1-type EMP strikes the area from which the burst is visible above the horizon. The ground distance to the horizon, for an altitude h that is small compared with the Earth's radius R, is:",
      },
      { t: "formula", tex: "d ≈ √(2 · R · h)   (R ≈ 6371 km)", caption: "Radius of the area in line of sight of a burst at altitude h." },
      {
        t: "table",
        caption: "Radius of the geometric horizon for some altitudes.",
        head: ["Altitude", "Radius", "Order of magnitude"],
        rows: [
          ["30 km", "≈ 620 km", "almost all of Italy, for a burst above Rome"],
          ["100 km", "≈ 1,130 km", "the whole of Italy and neighbouring countries"],
          ["400 km", "≈ 2,260 km", "much of Europe"],
        ],
      },
      {
        t: "p",
        text: "The field is not uniform within the circle: it depends on the angle to the Earth's magnetic field and decreases towards the edge. The effects on modern civilian systems are uncertain, because there have been no atmospheric tests since 1980: estimates are based on simulators, on geomagnetic storms (such as the one in Quebec in 1989) and on the 1962 data. Assessments range from local, recoverable disruption to serious damage to power grids.",
      },
      { t: "figures", topic: "alta-quota" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 2 (§2.130–2.145, high-altitude bursts) and ch. 11 (electromagnetic pulse).",
      "Report of the Commission to Assess the Threat to the United States from Electromagnetic Pulse (EMP) Attack, 2004 and 2008.",
      "C. N. Vittitoe, Did High-Altitude EMP Cause the Hawaiian Streetlight Incident?, Sandia National Laboratories, SAND88-3341, 1989.",
      "W. N. Hess, The Effects of High Altitude Explosions, NASA TN D-2402, 1964.",
    ],
  },
  {
    id: "nube",
    part: "Effects",
    title: "The mushroom cloud",
    kicker: "Rise, stabilisation and tropopause",
    summary:
      "How the mushroom forms, how high it rises and how long it takes, and why the tropopause separates local fallout from global fallout.",
    topics: ["nube", "trinity", "tsar"],
    blocks: [
      {
        t: "p",
        text: "The fireball, hot and light, rises like a bubble. As it cools it draws up behind it a column of air and, if the burst is close to the ground, dust and debris: the stem. Higher up the bubble slows down, spreads out to form a ring vortex and becomes the head of the mushroom. The cloud stops rising when its density equals that of the surrounding air, usually within 6–10 minutes.",
      },
      {
        t: "p",
        text: "The initial reddish or brown colour comes from the nitrogen oxides produced by the heat; then the water condenses and the cloud turns white. In low-altitude tests over humid terrain a ring of condensation, the “Wilson cloud”, is often seen for an instant around the fireball.",
      },
      {
        t: "table",
        caption: "Height of the top of the stabilised cloud (orders of magnitude, middle latitudes; from Glasstone and Dolan fig. 2.16 and 9.96, §2.17, and test observations). Below about 15 kt the heights are measured from the point of burst. Public estimates vary by 20–30%; in the tropics, where the tropopause is higher, the test clouds rose further.",
        head: ["Yield", "Top", "Base of the head"],
        rows: [
          ["1 kt", "≈ 2.5–3.5 km", "≈ 1.5–2 km"],
          ["10 kt", "≈ 5.5–7 km", "≈ 3–3.5 km"],
          ["20 kt", "≈ 7–9 km", "≈ 4–5 km"],
          ["100 kt", "≈ 12–14 km", "≈ 6–8 km"],
          ["1 Mt", "≈ 20–22 km", "≈ 12–14 km"],
          ["10 Mt", "≈ 29–37 km", "≈ 20–22 km"],
          ["50 Mt (Tsar Bomba)", "≈ 60–67 km (observed)", "≈ 30–40 km"],
        ],
      },
      { t: "h", text: "The tropopause" },
      {
        t: "p",
        text: "The tropopause is the boundary between the troposphere, where rain and vertical mixing take place, and the stratosphere, which is stable and dry. It lies between about 8–10 km at the poles and 16–18 km at the equator; at Italian latitudes around 10–12 km. Above a few hundred kilotons the cloud passes through it and deposits much of the fine material in the stratosphere, where it remains for months or years before coming down across the whole hemisphere.",
      },
      {
        t: "list",
        items: [
          "Cloud in the troposphere (low yields): the fallout is almost entirely local and regional, accelerated by rain.",
          "Cloud in the stratosphere (high yields): a substantial part of the radioactive products becomes global fallout. This is why strontium-90 from the tests of the 1950s and 1960s is found in the teeth of children born in those years all over the world.",
          "Smoke from urban fires can rise into the stratosphere by a different process: solar heating of the black smoke makes it rise further. This is the mechanism underlying nuclear winter scenarios.",
        ],
      },
      { t: "fact", label: "Typical rise time", value: "≈ 6–10 minutes to the final height" },
      { t: "fact", label: "Ivy Mike, 1952", value: "top at ≈ 37–41 km; head ≈ 160 km wide" },
      { t: "figures", topic: "nube" },
    ],
    sources: [
      "Glasstone and Dolan 1977, ch. 2 (§2.06–2.20, radioactive cloud; fig. 2.16 cloud heights) and ch. 9 (§9.50–9.80, worldwide fallout).",
      "Nuclear Weapon Archive, “Operation Ivy” and “The Tsar Bomba”.",
      "L. Z. Reiss, “Strontium-90 absorption by deciduous teeth”, Science 134, 1961 (St. Louis Baby Tooth Survey).",
    ],
  },
];
