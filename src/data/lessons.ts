import type { Detonation, Environment, Population } from "@/lib/model/types";
import type { ResultsTab } from "@/state/store";

/** A documented case with a few things changed. Every step says it in full, so steps can be taken in any order. */
export type Case = { preset: string; det?: Partial<Detonation>; env?: Partial<Environment>; pop?: Partial<Population> };

export type LessonStep = {
  title: string;
  text: string[];
  a: Case;
  /** Second case, set aside for the comparison. */
  b?: Case & { label: string };
  tab?: ResultsTab;
  stage?: "2d" | "3d" | "split";
  /** Seconds after the burst; "play" starts the animation. */
  time?: number | "play";
  quiz?: { q: string; options: string[]; right: number; why: string };
};

export type Lesson = { id: string; title: string; subtitle: string; minutes: number; chapter: string; steps: LessonStep[] };

const NIGHT = { mix: { outdoor: 0.02, ordinary: 0.96, substantial: 0.02 } };
const SHELTER = { mix: { outdoor: 0.01, ordinary: 0.3, substantial: 0.69 } };
const detroit: Case = { preset: "ota-detroit" };
const ground: Case = { preset: "ota-detroit", det: { burst: "surface", hobM: 0 } };

export const LESSONS: Lesson[] = [
  {
    id: "aria-o-suolo",
    title: "In aria o al suolo?",
    subtitle: "La stessa bomba, due catastrofi diverse",
    minutes: 6,
    chapter: "onda-urto",
    steps: [
      {
        title: "Un megatone a 1 830 metri",
        text: [
          "Partiamo da un caso ufficiale: nel 1979 l'Office of Technology Assessment del Congresso americano calcolò che cosa sarebbe accaduto a Detroit con uno scoppio da 1 Mt in aria.",
          "Guarda l'anello dei 5 psi, la soglia a cui crollano le case: arriva a circa 6 km. La palla di fuoco non tocca terra, quindi non c'è fallout locale.",
        ],
        a: detroit,
        tab: "sintesi",
        stage: "2d",
      },
      {
        title: "Prima di proseguire",
        text: ["Lo stesso ordigno ora scoppia a contatto col terreno. Molta energia scava il cratere e solleva la terra."],
        a: detroit,
        tab: "sintesi",
        stage: "2d",
        quiz: {
          q: "Che cosa succede al raggio dei 5 psi?",
          options: ["Cresce: l'energia è più vicina alla città", "Si accorcia", "Resta uguale: la potenza è la stessa"],
          right: 1,
          why: "In aria l'onda diretta e quella riflessa dal suolo si fondono e si rinforzano (onda di Mach): la distruzione arriva più lontano. A terra questo rinforzo manca.",
        },
      },
      {
        title: "I due casi alla stessa scala",
        text: [
          "A sinistra lo scoppio al suolo, a destra quello in aria. I 5 psi scendono da circa 6 a circa 4,6 km, e i morti immediati calano.",
          "Ma compare una cosa nuova: il pennacchio. La terra vaporizzata si mescola ai prodotti di fissione e ricade per centinaia di chilometri.",
        ],
        a: ground,
        b: { ...detroit, label: "Detroit · in aria" },
        tab: "confronto",
        stage: "split",
      },
      {
        title: "Che cosa portarsi via",
        text: [
          "La quota di scoppio è una scelta: in aria si massimizza l'area distrutta, a terra si colpiscono bersagli interrati e si contamina un territorio.",
          "Lo studio americano arrivò alla stessa conclusione: circa 470 000 morti immediati in aria contro 220 000 a terra, fallout escluso. I nostri numeri sono un po' diversi perché usano la popolazione di oggi, ma il rapporto fra i due casi è simile.",
        ],
        a: ground,
        b: { ...detroit, label: "Detroit · in aria" },
        tab: "confronto",
        stage: "3d",
        time: 90,
      },
    ],
  },
  {
    id: "vento",
    title: "Il vento decide",
    subtitle: "Perché il fallout non è un cerchio",
    minutes: 5,
    chapter: "fallout",
    steps: [
      {
        title: "Un pennacchio, non un cerchio",
        text: [
          "Onda d'urto e calore sono simmetrici. Il fallout no: segue il vento per ore.",
          "Qui il vento viene da ovest e porta la nube verso il lago Erie e l'Ontario. Le fasce verdi sono la dose accumulata in una settimana da chi restasse all'aperto.",
        ],
        a: ground,
        tab: "sintesi",
        stage: "2d",
      },
      {
        title: "Stesso scoppio, vento da sud",
        text: [
          "Abbiamo cambiato solo la direzione del vento. Gli effetti immediati sono identici, ma ora la nube attraversa i sobborghi a nord della città.",
          "Confronta le persone da evacuare nella scheda «A e B»: sono parecchie volte di più.",
        ],
        a: { ...ground, env: { windFrom: 180 } },
        b: { ...ground, label: "Vento da ovest" },
        tab: "confronto",
        stage: "split",
      },
      {
        title: "Quanto tempo c'è",
        text: [
          "La linea tratteggiata mostra dove è arrivata la ricaduta due ore dopo. Chi sta lontano ha ore, non minuti, per mettersi al riparo.",
          "Usa la barra del tempo per far avanzare il fronte.",
        ],
        a: ground,
        tab: "citta",
        stage: "2d",
        time: 7200,
        quiz: {
          q: "La ricaduta avanza a circa 20 km/h. Quando arriva a chi sta a 60 km sottovento?",
          options: ["Dopo pochi secondi, come il lampo", "Dopo circa tre ore", "Dopo una settimana"],
          right: 1,
          why: "Il fallout viaggia col vento: distanza divisa per velocità. È il motivo per cui un avviso tempestivo salva molte vite.",
        },
      },
    ],
  },
  {
    id: "riparo",
    title: "Quanto vale un riparo",
    subtitle: "Mura e tempo contro la radiazione",
    minutes: 5,
    chapter: "sanita",
    steps: [
      {
        title: "Tutti in casa",
        text: [
          "Uno scoppio a terra da 1 Mt, di notte: quasi tutti sono in casa, senza preavviso. Una casa comune riduce la dose da fallout di circa tre volte.",
          "Prendi nota dei morti da fallout nella sintesi.",
        ],
        a: { ...ground, pop: NIGHT },
        tab: "sintesi",
        stage: "2d",
      },
      {
        title: "Due persone su tre in rifugio",
        text: [
          "Ora la maggior parte raggiunge una cantina o un rifugio in cemento, che riduce la dose di circa quaranta volte. Non è cambiato nient'altro.",
          "I morti da fallout si dimezzano, e anche l'onda d'urto fa meno vittime. Chi sta vicino al punto zero, invece, non viene salvato da nessuna cantina.",
        ],
        a: { ...ground, pop: SHELTER },
        b: { ...ground, pop: NIGHT, label: "Tutti in casa" },
        tab: "confronto",
        stage: "2d",
        quiz: {
          q: "Quando conviene uscire dal rifugio, se si può scegliere?",
          options: ["Subito, prima che arrivi altra ricaduta", "Dopo almeno uno o due giorni", "Dopo dieci anni"],
          right: 1,
          why: "La radioattività cala in fretta: dopo sette ore è un decimo, dopo due giorni un centesimo. Il primo giorno è di gran lunga il più pericoloso.",
        },
      },
      {
        title: "Un punto preciso",
        text: ["Apri la scheda «Sonda», premi «Attiva la sonda» e clicca un punto dentro il pennacchio: vedrai la sopravvivenza all'aperto, in casa e in rifugio, e la dose per ogni finestra di tempo."],
        a: { ...ground, pop: NIGHT },
        tab: "sonda",
        stage: "2d",
      },
    ],
  },
  {
    id: "sette-dieci",
    title: "La regola del 7 e 10",
    subtitle: "Come decade la ricaduta",
    minutes: 4,
    chapter: "fallout",
    steps: [
      {
        title: "Ogni sette volte il tempo, un decimo",
        text: [
          "I prodotti di fissione sono una miscela di centinaia di nuclei: quelli più attivi spariscono per primi. Insieme seguono all'incirca t elevato a −1,2.",
          "La tabella in fondo alla scheda «Tempi» mostra il rateo dopo 7, 49 e 343 ore.",
        ],
        a: { preset: "bravo" },
        tab: "tempo",
        stage: "2d",
      },
      {
        title: "Il caso vero: Castle Bravo",
        text: [
          "Nel 1954 uno scoppio da 15 Mt contaminò gli atolli sottovento. Il pennacchio qui disegnato è la ricostruzione del modello, con un solo vento.",
          "Apri il profilo del fallout: la curva della dose e quella dell'ora di arrivo spiegano perché Rongelap, a circa 150 km, fu colpita dopo alcune ore.",
        ],
        a: { preset: "bravo" },
        tab: "profili",
        stage: "2d",
        time: 21_600,
        quiz: {
          q: "Un'ora dopo lo scoppio il rateo è 1 000 rad/h. Quanto vale dopo 49 ore?",
          options: ["Circa 500 rad/h", "Circa 100 rad/h", "Circa 10 rad/h"],
          right: 2,
          why: "49 è 7 × 7: due volte un decimo, cioè un centesimo. Restare al chiuso due giorni toglie la parte peggiore.",
        },
      },
    ],
  },
  {
    id: "potenza",
    title: "Mille volte più potente",
    subtitle: "La legge della radice cubica",
    minutes: 5,
    chapter: "energia",
    steps: [
      {
        title: "Quindici chilotoni",
        text: ["Mettiamo su Detroit la potenza di Hiroshima, alla quota che porta più lontano i 5 psi. Il raggio è di circa 1,6 km."],
        a: { preset: "ota-detroit", det: { yieldKt: 15, burst: "air-opt" } },
        tab: "sintesi",
        stage: "2d",
        quiz: {
          q: "E con 15 megatoni, mille volte tanto?",
          options: ["Circa 1 600 km", "Circa 160 km", "Circa 16 km"],
          right: 2,
          why: "L'onda d'urto riempie un volume: il raggio cresce con la radice cubica dell'energia. Mille volte la potenza, dieci volte la distanza, cento volte l'area.",
        },
      },
      {
        title: "Quindici megatoni",
        text: [
          "Raggio dieci volte più grande, area cento volte più grande. Per questo nella guerra fredda si passò da poche bombe enormi a molte testate più piccole: a parità di energia coprono più superficie.",
          "Il calore cresce più in fretta dell'onda d'urto, la radiazione iniziale molto meno: la scheda «Profili», voce «Scala con Y», li mostra insieme.",
        ],
        a: { preset: "ota-detroit", det: { yieldKt: 15_000, burst: "air-opt" } },
        b: { preset: "ota-detroit", det: { yieldKt: 15, burst: "air-opt" }, label: "Detroit · 15 kt" },
        tab: "confronto",
        stage: "split",
      },
    ],
  },
  {
    id: "quota-ed-emp",
    title: "Dal fungo allo spazio",
    subtitle: "Che cosa cambia salendo di quota",
    minutes: 6,
    chapter: "alta-quota",
    steps: [
      {
        title: "Hiroshima, in tre dimensioni",
        text: [
          "Lo scoppio avvenne a 580 m. Avvia la detonazione: prima il lampo, poi l'onda d'urto che corre sulla città, infine la palla di fuoco che sale e si trasforma in nube.",
          "La palla di fuoco non toccò terra: ci fu radiazione iniziale mortale fino a circa un chilometro, ma pochissima ricaduta sulla città.",
        ],
        a: { preset: "hiroshima" },
        tab: "nube",
        stage: "3d",
        time: "play",
      },
      {
        title: "Quattrocento chilometri più su",
        text: [
          "Nel 1962 Starfish Prime scoppiò a 400 km. Niente aria, quindi niente onda d'urto e niente fungo. I raggi gamma colpirono l'alta atmosfera e ne nacque un impulso elettromagnetico.",
          "Il cerchio è l'orizzonte dell'impulso: oltre 2 000 km. Alle Hawaii, a 1 450 km, si spensero dei lampioni.",
        ],
        a: { preset: "starfish" },
        tab: "sintesi",
        stage: "2d",
        quiz: {
          q: "Perché l'impulso si sente così lontano?",
          options: ["Perché dall'alto si «vede» una parte enorme della Terra", "Perché il vento lo trasporta", "Perché la bomba era la più potente mai costruita"],
          right: 0,
          why: "L'impulso nasce dove i raggi gamma incontrano l'atmosfera e viaggia in linea retta: più alto è lo scoppio, più lontano è l'orizzonte.",
        },
      },
    ],
  },
];
