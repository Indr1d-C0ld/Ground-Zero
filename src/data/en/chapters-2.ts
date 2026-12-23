import type { Chapter } from "@/data/encyclopedia";

export const CHAPTERS_2: Chapter[] = [
  // ───────────────────────────── CONSEQUENCES ─────────────────────────────
  {
    id: "sanita",
    part: "Consequences",
    title: "Health effects and the collapse of services",
    kicker: "When the hospital is inside the circle",
    summary:
      "Why the number of injured matters as much as the number of dead, what happened to the doctors of Hiroshima, the OTA scenarios and the shortage of beds for severe burns.",
    topics: ["medicina", "hiroshima", "difesa-civile"],
    blocks: [
      {
        t: "p",
        text: "Casualty estimates concentrate on the dead, but for those who have to provide help the problem is the injured: hundreds of thousands of people with burns, fractures, glass wounds and radiation doses, in a city where hospitals, roads, water, electricity and communications have all been hit at the same instant.",
      },
      { t: "h", text: "Hiroshima: the health system" },
      {
        t: "p",
        text: "According to data collected after the war, of the city's roughly 300 doctors about 270 were killed or injured, and of its roughly 1,780 nurses about 1,650. Of the 45 civilian hospitals only 3 remained usable. At the Red Cross Hospital, about 1.5 km from ground zero, one of the few uninjured doctors treated thousands of people for days. Dressings ran out within a few hours.",
      },
      { t: "fact", label: "Hiroshima doctors killed or injured", value: "≈ 270 out of ≈ 300 (≈ 90%)" },
      { t: "h", text: "The OTA scenarios (1979)" },
      {
        t: "p",
        text: "In 1979 the Office of Technology Assessment of the United States Congress published a study that has remained a reference. One of its scenarios is a single 1 Mt burst over Detroit, with the population of the time (about 4.3 million in the metropolitan area).",
      },
      {
        t: "table",
        caption: "Detroit, 1 Mt, OTA scenario, 1979 (night-time population, no warning).",
        head: ["Type of burst", "Dead", "Injured"],
        rows: [
          ["Air burst (height ≈ 1.8 km)", "≈ 470,000", "≈ 630,000"],
          ["Surface burst", "≈ 220,000", "≈ 420,000"],
        ],
      },
      {
        t: "p",
        text: "The surface burst kills fewer people immediately because the blast circles are smaller, but it produces lethal fallout downwind, with deaths in the following days that depend on the wind and on shelters. For a large-scale war between the United States and the Soviet Union, the same study estimated between 20 and 165 million American deaths, depending on the scenario, and concluded that the indirect effects (hunger, disease, economic collapse) could have exceeded the direct ones.",
      },
      { t: "h", text: "Beds for burn patients" },
      {
        t: "p",
        text: "A severely burned patient needs weeks of intensive care, transfusions, repeated surgery and specialised staff. The United States has about 1,800–2,000 beds in specialised burn centres, a number that has stayed of the same order since 1979; Italy has about twenty centres for severe burns, with a few hundred beds. A single burst over a city can produce tens of thousands of severe burn cases: more than the beds available in an entire continent.",
      },
      {
        t: "list",
        items: [
          "Triage: in a mass-casualty scenario resources go to those likely to survive with minimal care; many of the severely injured receive only palliative treatment.",
          "Combined injuries: radiation together with burns or trauma greatly increases mortality and the demand for care.",
          "Water and hygiene: the lack of drinking water and working sewers favours epidemics in the following weeks.",
          "Personnel: rescuers themselves are limited by the dose they can receive in contaminated areas.",
          "Mental health: bereavement, displacement and stigma weigh for decades, as studies of the hibakusha show.",
        ],
      },
      {
        t: "quote",
        text: "A nuclear war cannot be won and must never be fought.",
        who: "Reagan–Gorbachev joint statement, Geneva, 1985",
      },
      { t: "figures", topic: "medicina" },
    ],
    sources: [
      "Office of Technology Assessment, The Effects of Nuclear War, 1979, ch. 2 (Detroit and Leningrad) and ch. 4.",
      "Committee for the Compilation of Materials on Damage Caused by the Atomic Bombs in Hiroshima and Nagasaki, Hiroshima and Nagasaki: The Physical, Medical, and Social Effects of the Atomic Bombings, Basic Books, 1981.",
      "International Physicians for the Prevention of Nuclear War (IPPNW), reports on humanitarian consequences, 2013–2022.",
      "American Burn Association, Burn Care Resources in North America.",
    ],
  },
  {
    id: "lungo-termine",
    part: "Consequences",
    title: "Long-term effects",
    kicker: "Seventy years of survivors followed one by one",
    summary:
      "RERF's Life Span Study, the excess of leukaemia and solid cancers, the relative risk per gray, and what the studies have not found.",
    topics: ["medicina", "hiroshima", "nagasaki"],
    blocks: [
      {
        t: "p",
        text: "Since 1950 the Radiation Effects Research Foundation (RERF, formerly the Atomic Bomb Casualty Commission), a joint Japanese–American institution, has followed a cohort of about 120,000 people: about 94,000 survivors who were in the cities at the time of the bombings and about 27,000 residents who were elsewhere. This is the Life Span Study, the main source on the risks of radiation to human beings and the basis of international radiation protection standards.",
      },
      { t: "h", text: "Leukaemia" },
      {
        t: "p",
        text: "Leukaemia was the first late effect to appear. The excess became visible after about two years, peaked between five and ten years after exposure, and then declined. Among survivors with significant doses, about half of the deaths from leukaemia are attributable to radiation; in absolute numbers, the excess cases range from a few dozen to about a hundred in the entire cohort.",
      },
      { t: "h", text: "Solid cancers" },
      {
        t: "p",
        text: "Solid cancers increase more slowly and the risk persists throughout life. The increase is approximately proportional to the dose. It is expressed as excess relative risk (ERR): the additional fraction compared with the normal rate.",
      },
      { t: "fact", label: "ERR for solid cancers (incidence)", value: "≈ 0.47 per Gy, sex-averaged (exposed at age 30, at attained age 70; Preston et al. 2007)" },
      {
        t: "p",
        text: "Put another way: a dose of 1 Gy increases the risk of solid cancer by about 50% compared with someone who was not exposed. In the cohort, of about 17,400 first solid cancers diagnosed between 1958 and 1998, about 850 are attributed to radiation (Preston et al. 2007): about 5% of the total, about 11% among those who had received an appreciable dose, and about half among those who had received more than 1 Gy. The update to 2009 (Grant et al. 2017) counts about 22,500 solid cancers, of which about 990 are attributable to radiation. The risk is greater for those who were children at the time of exposure and for women.",
      },
      {
        t: "table",
        caption: "Late effects observed and not observed in the Life Span Study (summary from RERF and UNSCEAR).",
        head: ["Effect", "Finding"],
        rows: [
          ["Leukaemia", "clear increase, peak at 5–10 years"],
          ["Solid cancers (stomach, lung, breast, thyroid, colon…)", "increase proportional to dose, throughout life"],
          ["Cardiovascular disease", "probable increase above ≈ 0.5 Gy, debated at lower doses"],
          ["Cataract", "increase, low threshold (≈ 0.5 Gy or less)"],
          ["Exposure in utero", "microcephaly and intellectual disability, especially between 8 and 15 weeks of gestation"],
          ["Hereditary effects in the children of survivors", "no statistically detectable increase so far"],
        ],
      },
      {
        t: "p",
        text: "The absence of detectable hereditary effects does not mean that they do not exist: in mice radiation causes hereditary mutations, and the statistical limits of the study are known. But the result contradicted the most widespread fears of the 1950s, and it has a bearing on the social stigma that the hibakusha and their children suffered, for example in marriage.",
      },
      { t: "h", text: "Low doses" },
      {
        t: "p",
        text: "Below about 100 mSv the excess risk is too small to be measured directly in a population. As a precaution, radiation protection assumes the linear no-threshold (LNT) model, which extrapolates the risk downwards: about a 5% risk of death from cancer per sievert of effective dose (ICRP 103). It is a convention useful for protection, not a precise measurement of low doses.",
      },
      { t: "figures", topic: "medicina" },
    ],
    sources: [
      "D. L. Preston et al., “Solid cancer incidence in atomic bomb survivors: 1958–1998”, Radiation Research 168, 2007.",
      "K. Ozasa et al., “Studies of the mortality of atomic bomb survivors, Report 14, 1950–2003”, Radiation Research 177, 2012.",
      "E. J. Grant et al., “Solid Cancer Incidence among the Life Span Study of Atomic Bomb Survivors: 1958–2009”, Radiation Research 187, 2017.",
      "Radiation Effects Research Foundation, www.rerf.or.jp, public information pages on the Life Span Study.",
      "UNSCEAR 2006 Report, Annex A “Epidemiological studies of radiation and cancer”.",
      "ICRP Publication 103, 2007.",
    ],
  },
  {
    id: "clima",
    part: "Consequences",
    title: "Climate and nuclear winter",
    kicker: "The smoke of cities in the stratosphere",
    summary:
      "From the 1983 TTAPS study to the climate models of Robock and Toon, the amount of soot in the different scenarios, the collapse of harvests and the criticisms of the model.",
    topics: ["diagrammi", "termico"],
    blocks: [
      {
        t: "p",
        text: "In 1983 Richard Turco, Owen Toon, Thomas Ackerman, James Pollack and Carl Sagan (the TTAPS study, from their initials) published in Science a calculation that changed the debate: the smoke of hundreds of burning cities, carried into the upper atmosphere, could have darkened the sun for weeks and cooled the continents by tens of degrees. The expression “nuclear winter” was born.",
      },
      {
        t: "p",
        text: "The mechanism is not the dust raised by the explosions but the black soot from urban and industrial fires. Black smoke absorbs sunlight, heats up and rises further, into the stratosphere, where it does not rain and the particles remain for years. Below, the surface cools and precipitation decreases.",
      },
      { t: "h", text: "Recent models" },
      {
        t: "p",
        text: "The first models were simple and were criticised, and in the 1980s there was talk of a “nuclear autumn”. Since 2007 Alan Robock, Owen Toon and colleagues have returned to the question with modern climate models: the cooling is somewhat smaller than in the first calculations but lasts longer, because the soot stays in the stratosphere for years.",
      },
      {
        t: "table",
        caption: "Scenarios of soot in the stratosphere and global mean surface cooling (Robock et al. 2007; Toon et al. 2019; Coupe et al. 2019). Over land and in agricultural areas the cooling is greater: from about 1.5 °C (5 Tg) to about 15 °C (150 Tg) according to Xia et al. 2022. 1 Tg = one million tonnes. Indicative values.",
        head: ["Scenario", "Soot", "Global cooling"],
        rows: [
          ["Regional war, 100 weapons of 15 kt on cities", "≈ 5 Tg", "≈ 1–1.5 °C for a few years"],
          ["India–Pakistan, 250 weapons of 15–100 kt (up to 500 in the larger scenarios)", "≈ 16–36 Tg (up to 47 Tg)", "≈ 2–5 °C"],
          ["United States–Russia, a fraction of the arsenals", "≈ 50 Tg", "≈ 3.5–4 °C"],
          ["United States–Russia, all-out war", "≈ 150 Tg", "≈ 7–10 °C, more than a decade to recover"],
        ],
      },
      { t: "h", text: "Harvests and hunger" },
      {
        t: "p",
        text: "In 2022 Lili Xia and colleagues, in Nature Food, linked the climate scenarios to models of crops and fisheries. The result is that famine, not the explosions, would be the main cause of death in a nuclear war.",
      },
      {
        t: "table",
        caption: "Average worldwide fall in calories produced by major crops and fisheries in the second year, and people without food at the end of the second year, assuming that international trade is interrupted and that half of animal feed is diverted to human consumption (Xia et al. 2022, Table 1 and Table S1). Estimates with large uncertainties.",
        head: ["Soot", "Average worldwide fall in calories (year 2)", "People without food at the end of year 2"],
        rows: [
          ["5 Tg", "≈ 7%", "≈ 255 million"],
          ["16 Tg", "≈ 23%", "≈ 0.9 billion"],
          ["27 Tg", "≈ 33%", "≈ 1.4 billion"],
          ["37 Tg", "≈ 41%", "≈ 2.1 billion"],
          ["47 Tg", "≈ 48%", "≈ 2.5 billion"],
          ["150 Tg", "≈ 82% (≈ 90% for crops alone after 3–4 years)", "≈ 5.3 billion"],
        ],
      },
      { t: "h", text: "The debate" },
      {
        t: "list",
        items: [
          "How much soot a burning city produces depends on the fuel per square metre and on the type of fire: it is the most uncertain parameter.",
          "A study by Los Alamos National Laboratory (Reisner et al. 2018) obtained, for the regional scenario, much less soot in the stratosphere because in its simulations the fires did not become firestorms. Toon and Robock have disputed its assumptions about fuel.",
          "The Canadian fires of 2017 and the Australian fires of 2019–2020 showed smoke rising into the stratosphere through self-heating, confirming the mechanism on a smaller scale.",
          "The report of the US National Academies “Potential Environmental Effects of Nuclear War” (June 2025), which did not produce new simulations, considers the darkening and cooling physically plausible, but concludes that the uncertainties are large, above all on fires and on the altitude of the soot, and accumulate along the chain from scenarios to social effects; it recommends systematic comparisons between models.",
        ],
      },
      {
        t: "p",
        text: "Ground Zero does not calculate the climate. It scales the soot, with a wide factor, to the urban area that can burn, and below a few hundredths of a teragram it simply says that a nuclear winter does not arise from a single burst.",
      },
      { t: "figures", topic: "diagrammi" },
    ],
    sources: [
      "R. P. Turco, O. B. Toon, T. P. Ackerman, J. B. Pollack, C. Sagan, “Nuclear Winter: Global Consequences of Multiple Nuclear Explosions”, Science 222, 1983.",
      "A. Robock, L. Oman, G. L. Stenchikov, “Nuclear winter revisited with a modern climate model”, J. Geophys. Res. 112, 2007.",
      "O. B. Toon et al., “Rapidly expanding nuclear arsenals in Pakistan and India portend regional and global catastrophe”, Science Advances 5, 2019.",
      "J. Coupe et al., “Nuclear winter responses to nuclear war between the United States and Russia”, J. Geophys. Res. Atmospheres 124, 2019.",
      "L. Xia et al., “Global food insecurity and famine from reduced crop, marine fishery and livestock production due to climate disruption from nuclear war soot injection”, Nature Food 3, 2022.",
      "J. Reisner et al., “Climate impact of a regional nuclear weapons exchange”, J. Geophys. Res. Atmospheres 123, 2018.",
      "National Academies of Sciences, Engineering, and Medicine, Potential Environmental Effects of Nuclear War, 2025.",
    ],
  },
  {
    id: "ambiente",
    part: "Consequences",
    title: "Environment and contamination",
    kicker: "Isotopes, half-lives and bomb carbon",
    summary:
      "Which radionuclides matter and for how long, what half a century of testing has left in the environment and how it is still measured today.",
    topics: ["fallout", "radiazione"],
    blocks: [
      {
        t: "p",
        text: "After the first few weeks most of the radioactivity of fallout has decayed. A few longer-lived isotopes remain, which enter the soil, the water and the food chain and determine the risk for years or decades.",
      },
      {
        t: "table",
        caption: "Main radionuclides in fallout and their environmental behaviour (standard nuclear data; UNSCEAR 2000).",
        head: ["Isotope", "Half-life", "Behaviour and target organ"],
        rows: [
          ["Iodine-131", "8.0 days", "fresh milk; concentrates in the thyroid, especially in children"],
          ["Barium-140 / Lanthanum-140", "12.8 days", "contributes to the external dose in the first weeks"],
          ["Zirconium-95", "64 days", "external dose in the first months"],
          ["Strontium-90", "28.8 years", "behaves like calcium: bones and teeth"],
          ["Caesium-137", "30.1 years", "behaves like potassium: muscles; external dose from the ground for decades"],
          ["Tritium (hydrogen-3)", "12.3 years", "water; low energy"],
          ["Carbon-14", "≈ 5,700 years", "enters every living being"],
          ["Plutonium-239", "≈ 24,100 years", "not very mobile; dangerous if inhaled"],
        ],
      },
      { t: "h", text: "The legacy of testing" },
      {
        t: "p",
        text: "Between 1945 and 1980, 543 atmospheric tests were carried out (by the UNSCEAR count, which includes some safety tests), with a total yield of about 440 Mt, of which about 189 Mt from fission. This was the main source of artificial radioactive contamination of the planet, far more than Chernobyl for the northern hemisphere as a whole.",
      },
      { t: "fact", label: "World average effective dose from testing, 1963 peak", value: "≈ 0.11 mSv per year" },
      {
        t: "p",
        text: "The average value is small compared with the natural background (about 2.4 mSv per year worldwide), but the distribution was very unequal: populations near the test sites (Nevada and Utah, Semipalatinsk, the Marshall Islands, Polynesia, Maralinga) received much higher doses. In 1990 the United States set up a compensation programme for the “downwinders”; Kazakhstan and the Marshall Islands live with the health and social consequences.",
      },
      { t: "h", text: "Bomb carbon" },
      {
        t: "p",
        text: "The tests almost doubled the concentration of carbon-14 in the atmosphere of the northern hemisphere between 1955 and 1963. After the 1963 treaty the peak fell slowly, absorbed by the oceans and the biosphere. This signal, the “bomb curve”, has become a scientific tool: it makes it possible to date human tissue, ivory and wine, and to measure the renewal of brain cells. Plutonium and carbon-14 from the tests are among the candidates for marking the beginning of the Anthropocene in sediments.",
      },
      { t: "figures", topic: "fallout" },
    ],
    sources: [
      "UNSCEAR 2000 Report, Annex C “Exposures from man-made sources of radiation” (atmospheric tests).",
      "Glasstone and Dolan 1977, ch. 9 (§9.50–9.120, worldwide fallout and long-lived radionuclides).",
      "National Cancer Institute, Estimated Exposures and Thyroid Doses Received by the American People from Iodine-131 in Fallout Following Nevada Atmospheric Nuclear Bomb Tests, 1997.",
      "Q. Hua, M. Barbetti, A. Z. Rakowski, “Atmospheric radiocarbon for the period 1950–2010”, Radiocarbon 55, 2013.",
    ],
  },

  // ───────────────────────────── HISTORY ─────────────────────────────
  {
    id: "manhattan",
    part: "History",
    title: "The Manhattan Project",
    kicker: "From fission discovered in the laboratory to the Alamogordo desert",
    summary:
      "From the discovery of fission in 1938 to the Trinity test: Einstein's letter, Fermi's first pile, Los Alamos, the costs and the people.",
    topics: ["manhattan", "trinity"],
    blocks: [
      {
        t: "p",
        text: "In December 1938 Otto Hahn and Fritz Strassmann, in Berlin, found barium in uranium bombarded with neutrons. Lise Meitner and Otto Frisch, in exile, understood that the nucleus had split and calculated the energy released. Within a few months physicists in half the world realised that a chain reaction was possible, and that Nazi Germany might get there first.",
      },
      {
        t: "p",
        text: "On 2 August 1939 Albert Einstein signed a letter, written with Leó Szilárd, to President Roosevelt. A committee and modest funding followed. On 2 December 1942, beneath the stands of the University of Chicago stadium, Enrico Fermi's group achieved the first controlled chain reaction with the CP-1 pile. Other leading Italian figures in the project included Emilio Segrè and Bruno Rossi.",
      },
      { t: "h", text: "A secret industry" },
      {
        t: "p",
        text: "From September 1942, under General Leslie Groves, the Manhattan Engineer District became an industrial enterprise: plants at Oak Ridge, Tennessee, and Hanford, Washington State, to produce the materials; a design laboratory at Los Alamos, New Mexico, directed by J. Robert Oppenheimer from 1943. The United Kingdom and Canada collaborated.",
      },
      { t: "fact", label: "Cost of the project (1942–1946)", value: "≈ 2 billion dollars at the time" },
      { t: "fact", label: "People employed at the peak", value: "≈ 125,000–130,000" },
      {
        t: "p",
        text: "Almost all of them worked without knowing on what. The secret cities of Oak Ridge and Hanford rose on land expropriated from farming and Native communities; at Hanford the waste from those years is still one of the largest clean-up problems in the United States.",
      },
      { t: "h", text: "Trinity, 16 July 1945" },
      {
        t: "p",
        text: "At 5:29:45 local time, on the Alamogordo range, the first nuclear device exploded, placed on a 30 m steel tower. The yield, long estimated at about 21 kt, was reassessed in 2021 at about 25 kt. The flash was seen hundreds of kilometres away; the melted sand formed a greenish glass, trinitite. The fallout came down on ranches and villages in New Mexico whose inhabitants were not warned, nor compensated for decades.",
      },
      {
        t: "quote",
        text: "Now I am become Death, the destroyer of worlds.",
        who: "J. R. Oppenheimer, recalling the Bhagavad Gita, NBC interview, 1965",
      },
      {
        t: "p",
        text: "The final version of the petition promoted by Szilárd in Chicago is dated 17 July, the day after the test: 70 signatures, his own included, asking the president that the bomb not be used without first giving Japan the chance to surrender. In June the Franck Report had proposed a demonstration in an uninhabited place. Neither document reached Truman's desk in time.",
      },
      { t: "figures", topic: "manhattan" },
      { t: "figures", topic: "trinity" },
    ],
    sources: [
      "R. Rhodes, The Making of the Atomic Bomb, Simon & Schuster, 1986.",
      "U.S. Department of Energy, The Manhattan Project: An Interactive History, Office of History and Heritage Resources.",
      "H. D. Smyth, Atomic Energy for Military Purposes (Smyth Report), 1945.",
      "A. Selby et al., “A new yield assessment for the Trinity nuclear test, 75 years later”, Nuclear Technology 207, 2021.",
    ],
  },
  {
    id: "hiroshima-nagasaki",
    part: "History",
    title: "Hiroshima and Nagasaki",
    kicker: "The only two times",
    summary:
      "The chronology of the two days, the yields, the heights of burst and the casualty estimates with their uncertainty.",
    topics: ["hiroshima", "nagasaki"],
    blocks: [
      {
        t: "p",
        text: "These are the only two nuclear weapons ever used in war. Everything we know about the effects on people comes, ultimately, from those two days and from the years that followed.",
      },
      { t: "h", text: "Hiroshima, Monday 6 August 1945" },
      {
        t: "table",
        caption: "Essential chronology (local time).",
        head: ["Time", "Event"],
        rows: [
          ["7:09", "air-raid alert: the weather aircraft Straight Flush passes over"],
          ["7:31", "all-clear; the city resumes its day, many students are outdoors for demolition work to create firebreaks"],
          ["8:15", "the B-29 Enola Gay releases Little Boy; burst after about 43 seconds at about 580–600 m above the Shima hospital"],
          ["8:15–8:30", "buildings collapse throughout the centre; thousands of fires start"],
          ["≈ 8:40", "the firestorm begins to form, reaching its maximum in 2–3 hours"],
          ["≈ 9:00–16:00", "to the north-west the “black rain” falls, laden with soot and radioactivity"],
          ["evening", "the first reports reach Tokyo; 16 hours after the bombing Truman announces the bomb"],
        ],
      },
      { t: "fact", label: "Hiroshima", value: "≈ 15 kt (13–18) at a height of ≈ 600 m" },
      { t: "h", text: "Nagasaki, Thursday 9 August 1945" },
      {
        t: "p",
        text: "The primary target was Kokura, which was covered by cloud and smoke. The B-29 Bockscar diverted to Nagasaki, also under cloud; the aircraft released Fat Man at 11:02 through a gap, about 2–3 km north of the intended point, over the Urakami valley. The hills shielded the historic centre: the yield was greater than at Hiroshima, the deaths fewer. The Urakami district, the heart of the Japanese Catholic community, with its cathedral, was destroyed.",
      },
      { t: "fact", label: "Nagasaki", value: "≈ 21 kt (19–23) at a height of ≈ 500 m" },
      { t: "h", text: "How many died" },
      {
        t: "p",
        text: "There is no exact number. The registers were destroyed, many soldiers, Korean labourers and displaced people were not recorded, and entire households disappeared without witnesses. The estimates depend on the reference date and on the method.",
      },
      {
        t: "table",
        caption: "Estimates of population and casualties (RERF; Committee for the Compilation 1981; cities of Hiroshima and Nagasaki).",
        head: ["", "Hiroshima", "Nagasaki"],
        rows: [
          ["Population present", "≈ 340,000–350,000", "≈ 250,000–270,000"],
          ["Deaths by the end of 1945", "≈ 90,000–166,000 (most cited estimate ≈ 140,000)", "≈ 60,000–80,000 (most cited estimate ≈ 74,000)"],
          ["Deaths on the first day", "≈ half of the 1945 total", "≈ half of the 1945 total"],
          ["Buildings destroyed or damaged", "≈ 90% of ≈ 76,000", "≈ 36% of ≈ 51,000 (centre protected by the hills)"],
        ],
      },
      {
        t: "p",
        text: "Among the victims were tens of thousands of Korean labourers, Allied prisoners of war and United States citizens of Japanese origin: how many of the latter were in Hiroshima is not established, and estimates range from about 4,000 (Sodei) to about 11,000 (Wake). The number who died is uncertain too: Sodei gives about 3,000, for Wake it is not known. The survivors, the hibakusha, recognised under Japanese law, numbered over 370,000 in the 1980s; in 2025 there were fewer than 100,000, with an average age of over 85. In 2024 their organisation, Nihon Hidankyo, received the Nobel Peace Prize.",
      },
      { t: "h", text: "The debate" },
      {
        t: "p",
        text: "Whether the bombings were necessary for the surrender of Japan, announced on 15 August, is one of the most debated questions in the historiography of the twentieth century. The Soviet declaration of war of 8 August and the invasion of Manchuria also carried weight. Ground Zero does not take a position: it shows what similar weapons did, and what they would do today, on a contemporary map.",
      },
      { t: "figures", topic: "hiroshima" },
      { t: "figures", topic: "nagasaki" },
    ],
    sources: [
      "U.S. Strategic Bombing Survey, The Effects of Atomic Bombs on Hiroshima and Nagasaki, 1946.",
      "Committee for the Compilation of Materials on Damage Caused by the Atomic Bombs in Hiroshima and Nagasaki, Hiroshima and Nagasaki: The Physical, Medical, and Social Effects of the Atomic Bombings, Basic Books, 1981.",
      "Radiation Effects Research Foundation, “Frequently Asked Questions” on the number of victims.",
      "Rinjiro Sodei, Were We the Enemy? American Survivors of Hiroshima, Westview Press, 1998; Naoko Wake, “Japanese American Hibakusha”, Densho Encyclopedia.",
      "Glasstone and Dolan 1977, ch. 12 (§12.08–12.12).",
      "Hiroshima Peace Memorial Museum; Nagasaki Atomic Bomb Museum.",
    ],
  },
  {
    id: "test",
    part: "History",
    title: "The era of testing",
    kicker: "2,056 explosions in half a century",
    summary:
      "How many tests, where and by whom; from atmospheric to underground testing; the test sites and the populations that lived there.",
    topics: ["termonucleari", "tsar", "sotterranei", "nube"],
    blocks: [
      {
        t: "p",
        text: "From 1945 to 2017 about 2,056 nuclear tests were carried out. About a quarter took place in the atmosphere, under water or in space, the others underground. The highest rate was reached in 1962, with 178 tests in a single year, shortly before the treaty that would ban atmospheric ones.",
      },
      {
        t: "table",
        caption: "Nuclear tests by country (Arms Control Association; CTBTO). Counts vary slightly between sources depending on how simultaneous explosions are counted.",
        head: ["Country", "First test", "Atmospheric", "Underground", "Total"],
        rows: [
          ["United States", "1945", "215", "815", "1,030"],
          ["USSR", "1949", "219", "496", "715"],
          ["United Kingdom", "1952", "21", "24", "45"],
          ["France", "1960", "50", "160", "210"],
          ["China", "1964", "23", "22", "45"],
          ["India", "1974", "–", "3", "3"],
          ["Pakistan", "1998", "–", "2", "2"],
          ["North Korea", "2006", "–", "6", "6"],
          ["Total", "", "528", "1,528", "2,056"],
        ],
      },
      { t: "h", text: "The test sites" },
      {
        t: "list",
        items: [
          "United States: Nevada Test Site (928 tests), Marshall Islands (Bikini and Enewetak, 67 tests between 1946 and 1958), Johnston Atoll and Christmas Island in the Pacific.",
          "USSR: Semipalatinsk in Kazakhstan (456 tests, over 100 of them atmospheric, with villages a few tens of kilometres away) and Novaya Zemlya in the Arctic, where Tsar Bomba was detonated.",
          "United Kingdom: Monte Bello, Emu Field and Maralinga in Australia, on Aboriginal land; Christmas Island and Malden in the Pacific; then in Nevada with the United States.",
          "France: Reggane and In Ekker in the Algerian Sahara (1960–1966), then Moruroa and Fangataufa in French Polynesia (1966–1996).",
          "China: Lop Nur, in Xinjiang.",
          "India: Pokhran, in Rajasthan. Pakistan: Ras Koh and Kharan, in Balochistan. North Korea: Punggye-ri.",
        ],
      },
      { t: "h", text: "The race to the megaton" },
      {
        t: "p",
        text: "In the 1950s the two superpowers moved from kilotons to megatons. Ivy Mike (1952) erased the islet of Elugelab; Castle Bravo (1954) contaminated the Marshall Islands; on 30 October 1961 the Soviet Union detonated Tsar Bomba over Novaya Zemlya, about 50 Mt, the most powerful explosion ever produced by human beings. It had been deliberately reduced to about half of its possible yield to limit fallout. The flash was seen 1,000 km away, and the pressure wave travelled around the Earth several times.",
      },
      { t: "fact", label: "Year with the most tests", value: "1962: 178 explosions" },
      { t: "fact", label: "Total yield of atmospheric tests", value: "≈ 440 Mt (UNSCEAR)" },
      {
        t: "p",
        text: "After the 1963 treaty the United States, the USSR and the United Kingdom moved to underground testing. France and China, which did not sign it, continued in the atmosphere until 1974 and 1980. Since 1996, the year of the Comprehensive Nuclear-Test-Ban Treaty, only India, Pakistan (1998) and North Korea (2006–2017) have conducted explosive tests.",
      },
      { t: "figures", topic: "tsar" },
      { t: "figures", topic: "sotterranei" },
    ],
    sources: [
      "Arms Control Association, “The Nuclear Testing Tally”, 2023 update.",
      "CTBTO Preparatory Commission, “General Overview of the Effects of Nuclear Testing” and country pages.",
      "UNSCEAR 2000 Report, Annex C.",
      "U.S. DOE/NV, United States Nuclear Tests, DOE/NV-209, 2015.",
      "Nuclear Weapon Archive, country sections.",
    ],
  },
  {
    id: "dottrine",
    part: "History",
    title: "The arms race and doctrines",
    kicker: "Deterrence, the triad and mutual assured destruction",
    summary:
      "How the arsenals grew to their 1986 peak, the doctrines that were meant to make them unusable and the delivery systems that carry them.",
    topics: ["vettori", "termonucleari"],
    blocks: [
      {
        t: "p",
        text: "In 1945 there were two bombs. In 1986 there were about 64,500 warheads in military stockpiles, over 70,000 counting retired warheads awaiting dismantlement. The growth was the product of a competition in which each side feared being overtaken, of gigantic military budgets and of doctrines that assigned thousands of targets to nuclear weapons.",
      },
      {
        t: "table",
        caption: "Military stockpiles of warheads in some key years, excluding retired warheads awaiting dismantlement (FAS 2026 historical series, which revises Norris and Kristensen 2013; rounded). In brackets, the world total including retired warheads.",
        head: ["Year", "United States", "USSR/Russia", "Others", "Total"],
        rows: [
          ["1950", "≈ 300", "≈ 5", "–", "≈ 300"],
          ["1967 (US peak)", "≈ 31,250", "≈ 8,400", "≈ 400", "≈ 40,000"],
          ["1986 (world peak)", "≈ 23,300", "≈ 40,200", "≈ 1,000", "≈ 64,500 (≈ 70,400)"],
          ["2000", "≈ 10,600", "≈ 12,200", "≈ 1,100", "≈ 23,800 (≈ 34,000)"],
          ["2025", "≈ 3,700", "≈ 4,300", "≈ 1,600", "≈ 9,600 (≈ 12,200)"],
          ["2026", "≈ 3,700", "≈ 4,400", "≈ 1,650", "≈ 9,750 (≈ 12,200)"],
        ],
      },
      { t: "h", text: "The doctrines" },
      {
        t: "list",
        items: [
          "Massive retaliation (Dulles, 1954): responding to any aggression with an all-out nuclear attack. Not very credible for minor crises.",
          "Flexible response (Kennedy, 1961; NATO from 1967): a ladder of options, conventional and nuclear, to avoid having to choose between surrender and apocalypse.",
          "Mutual assured destruction, MAD (formulated by McNamara in the 1960s): if each side can destroy the other even after absorbing the first strike, neither has an interest in starting.",
          "Counterforce: striking the adversary's nuclear forces instead of cities. It promises to limit damage, but makes a crisis more unstable, because it rewards whoever strikes first.",
          "Launch on warning: launching one's own missiles on news of an incoming attack, before it strikes. It leaves decision-makers a few minutes and multiplies the weight of false alarms.",
          "No first use: a commitment not to be the first to use nuclear weapons. Declared by China in 1964 and by India in 1998–2003, with reservations; not adopted by the United States, Russia and NATO.",
        ],
      },
      { t: "h", text: "The triad" },
      {
        t: "table",
        caption: "The three strategic delivery systems and their general characteristics.",
        head: ["Delivery system", "Typical flight time", "Strengths", "Limitations"],
        rows: [
          ["Intercontinental ballistic missiles (ICBMs) in silos", "≈ 30 minutes", "readiness, secure communications", "known position, therefore vulnerable"],
          ["Submarine-launched missiles (SLBMs)", "≈ 10–30 minutes", "difficult to locate: they guarantee the second strike", "communication with submarines more difficult"],
          ["Bombers and cruise missiles", "hours", "recallable, political signal", "slower, can be intercepted"],
        ],
      },
      {
        t: "p",
        text: "From 1970 missiles with multiple independently targetable warheads (MIRVs) multiplied the number of warheads without multiplying the missiles. The arms control of the 1970s and 1980s tried to limit them because they rewarded the first strike: a single missile could threaten several enemy silos.",
      },
      {
        t: "p",
        text: "After the Cold War the arsenals fell by more than 80%. Since about 2018 the trend has stopped: China is rapidly increasing its warheads, the United States and Russia are modernising all three legs of the triad, and bilateral arms control has been almost entirely dismantled.",
      },
      { t: "figures", topic: "vettori" },
    ],
    sources: [
      "H. M. Kristensen, M. Korda et al., Nuclear Notebook, Bulletin of the Atomic Scientists, 1987–2025 series.",
      "Federation of American Scientists, Status of World Nuclear Forces, 2026 edition.",
      "H. M. Kristensen, R. S. Norris, “Global nuclear weapons inventories, 1945–2013”, Bulletin of the Atomic Scientists 69(5), 2013.",
      "Federation of American Scientists, “Estimated Global Nuclear Warhead Inventories”, historical series 1945–2026 (also in Our World in Data).",
      "L. Freedman, The Evolution of Nuclear Strategy, 3rd ed., Palgrave, 2003.",
      "SIPRI Yearbook 2025, ch. 6.",
    ],
  },
  {
    id: "trattati",
    part: "History",
    title: "Treaties and arms control",
    kicker: "Sixty years of limits, verification and withdrawals",
    summary:
      "From the 1963 test treaty to the TPNW: what each agreement prohibits, who has signed it and which are still in force.",
    topics: ["trattati"],
    blocks: [
      {
        t: "p",
        text: "Nuclear arms control was born of the fear of fallout and of the Cuban crisis. The agreements are of three types: they limit testing, prevent the spread of weapons to new countries, or reduce the number of weapons and delivery systems. Some are multilateral and universal, others bilateral between Washington and Moscow.",
      },
      {
        t: "table",
        caption: "Main nuclear treaties.",
        head: ["Treaty", "Signed", "Content", "Status"],
        rows: [
          ["Partial Test Ban Treaty (PTBT)", "1963", "bans tests in the atmosphere, in space and under water", "in force; not signed by France and China"],
          ["Outer Space Treaty", "1967", "bans nuclear weapons in orbit and on celestial bodies", "in force"],
          ["Treaty of Tlatelolco", "1967", "Latin America a nuclear-weapon-free zone", "in force"],
          ["Non-Proliferation Treaty (NPT)", "1968", "only 5 states recognised as nuclear; commitment to disarmament (Art. VI); IAEA safeguards", "in force since 1970, extended indefinitely in 1995; 191 parties"],
          ["SALT I and ABM Treaty", "1972", "freezes launchers; limits missile defences", "ABM abandoned by the US in 2002"],
          ["SALT II", "1979", "ceilings on launchers and MIRVs", "never ratified, observed until 1986"],
          ["INF Treaty", "1987", "eliminates ground-based missiles with a range of 500–5,500 km", "2,692 missiles destroyed by 1991; terminated in 2019"],
          ["START I", "1991", "6,000 accountable warheads, 1,600 delivery vehicles", "expired in 2009"],
          ["Comprehensive Nuclear-Test-Ban Treaty (CTBT)", "1996", "bans any nuclear explosion", "not in force: ratifications by key states are missing; Russia revoked its ratification in 2023"],
          ["SORT (Moscow)", "2002", "1,700–2,200 deployed strategic warheads", "replaced by New START"],
          ["New START", "2010", "1,550 deployed warheads, 700 deployed delivery vehicles, 800 in total; inspections", "Russia suspends participation in 2023; expired on 5 February 2026 with no extension or replacement"],
          ["Treaty on the Prohibition of Nuclear Weapons (TPNW)", "2017", "bans development, possession, use and threat of use", "in force since 2021; no nuclear state or NATO member has signed it"],
        ],
      },
      { t: "h", text: "Verification" },
      {
        t: "p",
        text: "A treaty is worth as much as the ability to verify it. Reconnaissance satellites made the SALT agreements possible; on-site inspections were the innovation of the INF and START treaties. The CTBT, although not in force, has built a nearly complete International Monitoring System, planned to have 321 seismic, hydroacoustic, infrasound and radionuclide stations, which has detected all the North Korean tests.",
      },
      { t: "fact", label: "Facilities of the CTBTO monitoring system (planned)", value: "337: 321 stations and 16 laboratories. In February 2026, 307 were certified" },
      {
        t: "quote",
        text: "Every man, woman and child lives under a nuclear sword of Damocles, hanging by the slenderest of threads.",
        who: "John F. Kennedy, United Nations General Assembly, 1961",
      },
      {
        t: "p",
        text: "In 2017 the International Campaign to Abolish Nuclear Weapons (ICAN) received the Nobel Peace Prize for the work that led to the TPNW. The nuclear states maintain that disarmament must proceed through the NPT and gradual agreements; supporters of the TPNW reply that the NPT has been calling for disarmament for over fifty years.",
      },
      { t: "figures", topic: "trattati" },
    ],
    sources: [
      "United Nations Office for Disarmament Affairs (UNODA), Treaties Database.",
      "Arms Control Association, Fact Sheets on the individual treaties.",
      "CTBTO Preparatory Commission, “Overview of the verification regime”; Annual Report 2025 (293 certified stations at the end of 2025); statement by the Executive Secretary, 6 February 2026.",
      "U.S. Department of State, Bureau of Arms Control, texts and protocols of INF, START, New START.",
      "Arms Control Association, “New START Expires As U.S. Urges 'Modernized' Treaty”, Arms Control Today, March 2026.",
    ],
  },
  {
    id: "quasi-incidenti",
    part: "History",
    title: "Near misses",
    kicker: "The times it turned out well",
    summary:
      "Goldsboro 1961, the submarine B-59 during the Cuban crisis, Stanislav Petrov and Able Archer in 1983, the Norwegian rocket of 1995: false alarms, errors and individual decisions.",
    topics: ["vettori", "trattati"],
    blocks: [
      {
        t: "p",
        text: "Deterrence presupposes rational actors, correct information and systems that work. The history of the Cold War contains dozens of episodes in which one of these conditions was missing. The best known are documented by declassified archives; many others, probably, are not.",
      },
      { t: "h", text: "Goldsboro, 24 January 1961" },
      {
        t: "p",
        text: "A B-52 broke up in flight over North Carolina and lost two thermonuclear bombs of a few megatons. The parachute of one of them opened; according to an analysis declassified in 2013, on that bomb several safety devices had been overcome by the sequence of the accident, and only one, a low-voltage switch, prevented detonation. Parts of the other bomb were never recovered from the marshy ground.",
      },
      { t: "h", text: "Cuban missile crisis, 16–28 October 1962" },
      {
        t: "p",
        text: "On 27 October, the most dangerous day, a U-2 was shot down over Cuba and US naval units forced the Soviet submarine B-59 to surface using signalling depth charges. The crew, without contact with Moscow for days, feared that war had begun. On board was a torpedo with a nuclear warhead; its use required the agreement of three officers. The commander, Valentin Savitsky, was in favour; the chief of staff of the flotilla, Vasily Arkhipov, objected. The submarine surfaced.",
      },
      { t: "h", text: "Stanislav Petrov, 26 September 1983" },
      {
        t: "p",
        text: "Shortly after midnight, in the Serpukhov-15 bunker near Moscow, the Oko early-warning satellite system reported the launch of one missile from the United States, then of four more. Lieutenant Colonel Petrov, the duty officer, judged an attack with so few missiles unlikely and reported a malfunction. Petrov was right: the satellites had mistaken reflections of the sun on high-altitude clouds for launches. Three weeks had passed since the shooting down of Korean Air flight 007.",
      },
      { t: "h", text: "Able Archer 83, 7–11 November 1983" },
      {
        t: "p",
        text: "A NATO exercise simulated the transition to a nuclear attack with more realistic procedures and communications than usual. Part of the Soviet leadership, already convinced that the United States was preparing a first strike (intelligence operation RYaN), placed some forces on alert. A report by the President's Foreign Intelligence Advisory Board, declassified in 2015, concluded that the United States might have “inadvertently placed our relations with the Soviet Union on a hair trigger”.",
      },
      { t: "h", text: "The Norwegian rocket, 25 January 1995" },
      {
        t: "p",
        text: "A Norwegian–American Black Brant XII scientific rocket, launched from the island of Andøya to study the aurora borealis, was interpreted by Russian radars as a possible submarine-launched missile. For the first time the nuclear briefcase (Cheget) of President Boris Yeltsin was activated. Notification of the launch had been sent weeks earlier, but had not reached the operators.",
      },
      {
        t: "table",
        caption: "Other documented episodes.",
        head: ["Date", "Episode"],
        rows: [
          ["5 October 1960", "a warning radar in Greenland mistakes the rising Moon for a missile attack"],
          ["17 January 1966", "Palomares, Spain: mid-air collision between a B-52 and a tanker aircraft; four bombs fall, two disperse plutonium"],
          ["21 January 1968", "Thule, Greenland: a B-52 crashes on the ice; plutonium contamination"],
          ["9 November 1979", "a training tape loaded by mistake into the NORAD computers simulates a Soviet attack"],
          ["3 June 1980", "a faulty 46-cent chip generates false alarms at NORAD"],
          ["18–19 September 1980", "Damascus, Arkansas: the fuel of a Titan II missile explodes in its silo; the warhead is thrown clear without detonating"],
        ],
      },
      {
        t: "p",
        text: "None of these episodes led to a detonation. But in several cases the difference was made by one person, one component, one coincidence. This is one of the reasons why many experts consider the risk of a war by error or misunderstanding no less serious than that of a deliberate war.",
      },
      { t: "figures", topic: "vettori" },
    ],
    sources: [
      "E. Schlosser, Command and Control, Penguin, 2013.",
      "National Security Archive (George Washington University), dossiers on B-59, Able Archer 83 and Goldsboro.",
      "S. Savranskaya, “New Sources on the Role of Soviet Submarines in the Cuban Missile Crisis”, Journal of Strategic Studies 28, 2005.",
      "President's Foreign Intelligence Advisory Board, The Soviet “War Scare”, 1990 (declassified 2015).",
      "P. Lewis, H. Williams, B. Pelopidas, S. Aghlani, Too Close for Comfort: Cases of Near Nuclear Use and Options for Policy, Chatham House, 2014.",
    ],
  },

  // ───────────────────────────── THE MODEL ─────────────────────────────
  {
    id: "modello",
    part: "The model",
    title: "How to read Ground Zero",
    kicker: "What the map calculates, and with what approximations",
    summary:
      "The models behind the circles: Brode for the blast wave, Glasstone for heat, the prompt dose, the fallout plume, the mortality curves, the cloud, the EMP horizon and the uncertainty band.",
    topics: ["diagrammi"],
    blocks: [
      {
        t: "p",
        text: "Ground Zero puts on a map the orders of magnitude found in public handbooks. It is not a forecast and it is not a plan: it is a way of seeing, over familiar places, the scale of phenomena that otherwise remain abstract numbers. This chapter lists the models and their limits.",
      },
      { t: "h", text: "Blast wave" },
      {
        t: "p",
        text: "The overpressure at the ground comes from the analytic approximation by Harold Brode (1986), which reproduces the curves of Glasstone and Dolan with a stated error of around 10% at sea level, including the effect of the height of burst and of the Mach stem. Distances scale with Y^(1/3); the ambient pressure of the location corrects the values according to Sachs scaling.",
      },
      { t: "h", text: "Heat" },
      {
        t: "formula",
        tex: "Q(D) = f · E · T(D, V) / (4π D²)",
        caption: "Thermal fluence with transmissivity T dependent on distance and visibility V; f ≈ 0.35 for an air burst, about half for a surface burst.",
      },
      {
        t: "p",
        text: "The burn thresholds rise with yield because the pulse lasts longer. Visibility and clouds reduce the radii: they come from the current weather or from values chosen by hand; the historical cases always use fixed values. The model does not know the shadows of buildings; those of hills only with real terrain.",
      },
      { t: "h", text: "Prompt radiation" },
      {
        t: "p",
        text: "The 5 Gy dose in the open is scaled from Glasstone's curves for gamma rays and neutrons, with exponential attenuation in air. It grows very slowly with yield. It does not take account of shielding by buildings.",
      },
      { t: "h", text: "Fallout" },
      {
        t: "p",
        text: "Local fallout is drawn for surface bursts, for uncontained underground bursts and for air bursts below Glasstone's limiting height, about 55 m · Y^0.4. The contours are the idealised ones of Table 9.93: for eight values of the dose rate at one hour they give length and width as a function of total yield, with a wind of 24 km/h. The dose rate at a point is the value of the contour that passes through it.",
      },
      { t: "formula", tex: "L(100 rad/h) = 14.3 km · W^0.45 · F(wind)", caption: "Example from Table 9.93: length of the 100 rad/h contour at H+1 for a surface burst of W kilotons. The dose rates are multiplied by the fission fraction and by 0.7, because the roughness of real ground, even level, hides part of the radiation (§9.95)." },
      { t: "formula", tex: "D = 5 · R₁ · (t_a^(−0.2) − t_b^(−0.2)) / PF", caption: "Dose accumulated between arrival t_a and exit t_b (hours), divided by the protection factor of the chosen shelter." },
      {
        t: "p",
        text: "The wind can be handled in two ways. The simpler is Glasstone's \"effective\" wind (§9.84): the mean of the average wind below the base of the cloud and the average wind below its top, taken from Open-Meteo winds aloft or chosen by hand. The fallout arrives after a time equal to the distance, less the radius of the cloud, divided by the wind speed. Rain shortens and concentrates the deposit. An automatic check verifies that the contours match the table and that more radioactivity is never deposited than exists. It is not a particle model and knows nothing of relief.",
      },
      {
        t: "p",
        text: "With \"Layered\" the cloud is cut by height. A particle falling at constant speed always lands along the direction of the mean wind between its starting height and the ground, whatever its size: each layer therefore draws Glasstone's contours along its own direction, and the dose rates add up. Nine tenths of the radioactivity sit in the mushroom head and one in the stem (§9.61), spread evenly with height: a simplification, because at megaton yields the concentration is higher in the lower third of the head. The table already contains a 15° turning of the wind (§9.93), which is taken out so as not to count it twice. If the wind does not turn, the table comes back; if it does, the plume becomes wider and shorter, as the manual describes (§9.99). The winds stay those of the moment, the same along the whole path, while in reality they change during the hours of the fall. Further down the method is compared with measurements from six real tests.",
      },
      { t: "h", text: "Fallout put to the test" },
      {
        t: "p",
        text: "For many tests the United States government has published the winds measured at the time of the burst and the fallout contours surveyed on the ground. Here the model is given only the yield, the fission fraction and the winds of six tests, from the half kiloton of Johnie Boy to the 15 megatons of Castle Bravo, and has to find the contours. No parameter was adjusted on these data.",
      },
      { t: "prova" },
      {
        t: "p",
        text: "The layered method reproduces the lengths better than the mean wind, which stretches them too far when the wind turns. The agreement is of the same order as that of the military models of the time, tried on the same cases: with six tests, small differences between one model and another do not tell which is best. Being off by a factor of 2 is normal, on a single case even more, and the direction is off by some twenty degrees on average.",
      },
      {
        t: "p",
        text: "The measurements have limits of their own. The authors of the comparison consider the published winds for Small Boy and Bravo not representative; the official yield of Small Boy is only \"less than 20 kt\". At Zuni the contours come from imprecise surveys at sea. For Bravo almost everything fell into the ocean and the \"observed\" pattern is a reconstruction: here every model gives far smaller areas. The instruments of the time read about three quarters of the true rate: for this reason, in the comparison, computed values are multiplied by 0.5 (ground and instrument together), except for Zuni.",
      },
      {
        t: "p",
        text: "One error lay in the measurements themselves. The 1979 map of Koon gives distances in miles, but the coast of Bikini drawn on it matches the real one only if they are read as kilometres. The comparison of the time had converted the miles, stretching the measured contours by 1.6 times; here they are corrected. The maps of Bravo and Zuni, checked in the same way, have the right scale.",
      },
      { t: "h", text: "Hills and valleys" },
      {
        t: "p",
        text: "To begin with the ground is flat. With \"Real terrain\" the model reads the true heights around the burst and handles the three effects differently, because they travel differently. Heat goes in a straight line: a point receives only the part of the fireball it can see above the ridges, plus a little light scattered by the air. Prompt radiation also needs a line of sight, but the air deflects part of it over the ridge: behind a hill the dose falls, by a factor of five at most, depending on the angles under which burst and target see the ridge.",
      },
      {
        t: "p",
        text: "The blast wave goes round obstacles. Glasstone and Dolan warn that being out of sight of the burst behind a hill does not mean being sheltered from it (§3.36). What counts is the slope of the ground the wave runs on: pressure rises on slopes facing the burst, drops on those facing away and is almost back to normal at the foot of the hill. This is the \"local slope\" method of the military manual EM-1, which neglects slopes below 10 degrees. A single formula reproduces its worked table:",
      },
      { t: "formula", tex: "acosh M' = acosh M + θ / 2", caption: "M is the speed of the wave on flat ground relative to sound, M' the one on the slope, θ the slope in radians: positive if it faces the burst, negative if it faces away. Pressure follows from speed." },
      {
        t: "table",
        caption: "Pressure on flat ground that becomes 10 psi on the slope shown according to the EM-1 manual (Table 2-5), and what the formula gives. The gentler slopes are hillsides taken at an angle.",
        head: ["Slope", "Flat ground", "Manual", "Formula"],
        rows: [
          ["facing the burst, 30°", "3.5 psi", "10 psi", "9.8 psi"],
          ["facing the burst, 26°", "4.1 psi", "10 psi", "9.8 psi"],
          ["facing the burst, 15°", "6.0 psi", "10 psi", "9.6 psi"],
          ["facing away, 15°", "15 psi", "10 psi", "10.0 psi"],
          ["facing away, 26°", "18.5 psi", "10 psi", "9.3 psi"],
          ["facing away, 30°", "20 psi", "10 psi", "9.1 psi"],
        ],
      },
      {
        t: "p",
        text: "The test is Nagasaki. The report of the Manhattan Engineer District (1946) describes very different damage at the same distance, 8,000 feet: light to the south-east, behind a steep hill, heavy to the south-south-east, along the valley. The model, with nothing adjusted, gives less than 1 psi in the first case and 2.6 in the second. The shadow of Mount Konpira comes out 1 to 1.5 km long depending on the direction; those who reconstructed the doses of the survivors (the DS02 system) give 900 metres for that mountain and 800 to 1,300 for the nearby peaks.",
      },
      {
        t: "p",
        text: "On the total number of casualties the terrain weighs little: at Nagasaki the calculation goes from about 39,000 to about 42,000 deaths, against the 38,000 of Glasstone's table (later estimates are higher). Slopes facing the burst, where pressure rises, make up for sheltered ones. With real terrain, moreover, nobody lives on the sea or on slopes above 22 degrees: coastal cities stretch along the land, and there the total can change by as much as a quarter. Terrain helps to see where one is sheltered, not to count better. Reflections between hillsides, the channelling of the wave along valleys and the effects on fallout are left out. The 3D scene uses the same calculation: on the hidden side of Mount Konpira fires do not start, while of today's buildings, about 75,000 of them drawn, 2,600 more fall on the slopes facing the burst and only 200 fewer on the sheltered ones. In the Smoky test of 1957, behind an 85-metre ridge, pressure dropped less than the method says, while the wind of the blast fell to a quarter or less.",
      },
      { t: "h", text: "People" },
      {
        t: "p",
        text: "The population is a grid built from the GeoNames cities with more than 15,000 inhabitants, distributed as uniform discs or as profiles that thin out from the centre, plus a rural density on land only. For Hiroshima and Nagasaki the civilian population of 1945 by distance from ground zero is used instead (Glasstone, Table 12.09). For each cell the probability of death from each effect follows a lognormal (probit) curve:",
      },
      { t: "formula", tex: "P(x) = Φ( ln(x / x₅₀) / σ )", caption: "Probability of death for an effect of intensity x; x₅₀ is the value that kills half of those exposed, σ the dispersion." },
      { t: "formula", tex: "P_tot = 1 − Π (1 − P_i)", caption: "Combination of the effects, treated as independent." },
      {
        t: "p",
        text: "At night everyone is where they live. With \"Working day\" part of the people move towards the centres. The model follows a study by the European Joint Research Centre on the 34 cities of the Union with more than a million inhabitants: by day the centre holds on average 1.9 times the people of the night; the ratio falls quickly within 5 km and then stays just above 1. The city as a whole gains 9.7% on average, with wide differences: more than 30% in Budapest and Warsaw, slightly fewer people than at night in Madrid, Barcelona and Valencia. Those who arrive in the centre are taken from the commuting belt and, where that is not enough, from the rest of the city: the total does not change. Over 14 large European cities the model gives on average 1.8 times the people in the centre and 7% more in the city as a whole: slightly less than the study.",
      },
      {
        t: "table",
        caption: "How much places change between night and day, according to the sources. The European figure counts workers, students and tourists; those of the US census only people who go to work.",
        head: ["Where", "By day", "Source"],
        rows: [
          ["Centre of large European cities", "× 1.9", "Batista e Silva 2020"],
          ["34 European cities as a whole", "+9.7% (from −6 to +32%)", "Batista e Silva 2020"],
          ["Manhattan", "+95%: from 1.58 to 3.08 million", "US Census, 2006–2010"],
          ["Washington, within the city limits", "+79%", "US Census, 2006–2010"],
          ["Boston, within the city limits", "+40%", "US Census, 2006–2010"],
        ],
      },
      {
        t: "p",
        text: "It is a European average applied to the whole world, and for many American centres it is cautious. Below a million inhabitants the effect shrinks until it vanishes at 100,000: that is our assumption, because the study does not cover smaller cities. Rush hours, weekends and holidays are missing. The hour also changes how many people are outdoors: for the OTA fewer than 1% exposed to the flash on a winter night, more than 25% on a summer weekend afternoon. That is why shelter is set separately.",
      },
      {
        t: "p",
        text: "Shelters shift the curves in the direction described by the OTA in 1979, but do not cancel the risk inside the 20 psi circle. The result is shown with a band from about 0.4 to about 2.5 times the central value, because no round number should be read as a census: time of day, season, warning, building structure and rescue change the results more than any physical parameter.",
      },
      { t: "fact", label: "Uncertainty band on casualties", value: "× 0.4 – × 2.5" },
      { t: "h", text: "Cloud and EMP" },
      {
        t: "list",
        items: [
          "Cloud height: interpolated on a logarithmic scale from a table of top and base heights as a function of yield, like the one in the chapter on the mushroom cloud.",
          "EMP: for bursts above a few tens of kilometres the horizon circle is drawn, d ≈ √(2Rh). It is an area of exposure, not a map of damage.",
          "Climate: the soot is estimated from the urban area that can burn, with a wide factor, on the scale of the work of Toon and Robock.",
        ],
      },
      { t: "h", text: "What is not there" },
      {
        t: "list",
        items: [
          "Real buildings: height, materials, distance between blocks.",
          "Fires that spread in the following days, damage to infrastructure and the collapse of services.",
          "Any information on the internal workings of weapons: the silhouettes in the library are external outlines by category.",
        ],
      },
      { t: "figures", topic: "diagrammi" },
    ],
    sources: [
      "H. L. Brode, Airblast From Nuclear Bursts — Analytic Approximations, PSR Report 1419-3, 1986.",
      "Glasstone and Dolan 1977, ch. 3, 6, 7, 8, 9 and 12.",
      "Office of Technology Assessment, The Effects of Nuclear War, 1979.",
      "Defense Nuclear Agency, Capabilities of Nuclear Weapons, EM-1, ch. 2, §2-37 – 2-41 (blast on slopes).",
      "Defense Nuclear Agency, Collateral Damage, ADA071371, figs. 3.8 and 3.9 (radiation behind ridges).",
      "Manhattan Engineer District, The Atomic Bombings of Hiroshima and Nagasaki, 1946, ch. 16.",
      "L. M. Swift and D. C. Sachs, Air-Blast Phenomena as Affected by Terrain, Operation Plumbbob, ITR-1409, 1957.",
      "Reassessment of the Atomic Bomb Radiation Dosimetry, DS02, Radiation Effects Research Foundation, executive summary.",
      "GeoNames, cities15000 (CC-BY 4.0); Open-Meteo; Natural Earth (public domain); heights from AWS Terrain Tiles.",
      "F. Batista e Silva et al., Uncovering temporal changes in Europe's population density patterns using a data fusion approach, Nature Communications 11, 4631, 2020.",
      "B. McKenzie et al., Commuter-Adjusted Population Estimates: ACS 2006–10, U.S. Census Bureau.",
      "A. Wellerstein, NUKEMAP, Stevens Institute of Technology: documentation of the models, as a term of comparison.",
    ],
  },
];
