import type { Detonation, Environment, Population } from "@/lib/model/types";
import type { ResultsTab } from "@/state/store";
import type { WindLevel } from "@/lib/physics/wind";
import { PROVE } from "@/data/ricadute";
import { TEST_DEVICE } from "@/data/weapons";
import { trialWinds } from "@/lib/model/confronto";

/** A documented case with a few things changed. Every step says it in full, so steps can be taken in any order. */
export type Case = { preset: string; det?: Partial<Detonation>; env?: Partial<Environment>; pop?: Partial<Population>; /** Measured winds, used instead of today's. */ aloft?: WindLevel[] };

export type LessonStep = {
  title: string;
  text: string[];
  a: Case;
  /** Second case, set aside for the comparison. */
  b?: Case & { label: string };
  tab?: ResultsTab;
  stage?: "2d" | "3d" | "split";
  /** Shows the winds aloft of the case next to the text. */
  winds?: boolean;
  /** What the terrain layer shows. */
  relief?: "calore" | "onda";
  /** Point to read with the probe. */
  probe?: { lat: number; lon: number };
  /** Seconds after the burst; "play" starts the animation. */
  time?: number | "play";
  quiz?: { q: string; options: string[]; right: number; why: string };
};

export type Lesson = { id: string; title: string; subtitle: string; minutes: number; chapter: string; steps: LessonStep[] };

const NIGHT = { mix: { outdoor: 0.02, ordinary: 0.96, substantial: 0.02 } };
const SHELTER = { mix: { outdoor: 0.01, ordinary: 0.3, substantial: 0.69 } };
const detroit: Case = { preset: "ota-detroit" };
const ground: Case = { preset: "ota-detroit", det: { burst: "surface", hobM: 0 } };

/** A real test at Bikini with the winds measured at the time of the burst. */
const bikini = (id: string, place: string): Case => {
  const t = PROVE.find((p) => p.id === id)!;
  return { preset: "bravo", det: { lat: 11.497, lon: 165.368, place, weaponId: TEST_DEVICE, yieldKt: t.kt, fission: t.fissione }, aloft: trialWinds(t) };
};
const koon = bikini("koon", "Castle Koon, Bikini");
const zuni = bikini("zuni", "Redwing Zuni, Bikini");
const hills: Case = { preset: "nagasaki", env: { terrain: "reale" } };
const MEAN = { windMode: "quota" } as const;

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
          "Nella mappa A lo scoppio al suolo, nella B quello in aria. I 5 psi scendono da circa 6 a circa 4,6 km, e i morti immediati calano.",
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
    id: "venti-in-quota",
    title: "Un vento per ogni quota",
    subtitle: "Perché il pennacchio si apre a ventaglio",
    minutes: 6,
    chapter: "modello",
    steps: [
      {
        title: "Il vento cambia salendo",
        text: [
          "Bikini, 7 aprile 1954: è il test Castle Koon, 110 kt. All'ora dello scoppio una nave misurò il vento quota per quota. Vicino al mare soffiava da nord-est, a 2 km da sud, dentro la nube da sud-ovest.",
          "Le frecce del grafico mostrano la direzione a ogni altezza; la fascia arancione è la nube, che qui sta fra circa 8 e 13 km.",
        ],
        a: koon,
        winds: true,
        tab: "sintesi",
        stage: "2d",
        quiz: {
          q: "Un granello radioattivo parte da 10 km. Quale vento decide dove cade?",
          options: ["Quello a 10 km, dove nasce", "Quello vicino al suolo, dove arriva", "La media di tutti quelli che attraversa"],
          right: 2,
          why: "Scendendo passa in ogni strato e ogni strato lo sposta un po'. Granelli partiti da quote diverse cadono quindi in direzioni diverse, anche se vengono dallo stesso fungo: è il ventaglio del quadrante.",
        },
      },
      {
        title: "Un vento solo o uno per strato",
        text: [
          "Nella mappa A ogni strato della nube cade lungo il proprio vento; nella B tutto segue un solo vento medio, come nei calcoli a mano. La radioattività è la stessa, ma in A si allarga e arriva meno lontano.",
          "Le misure sul posto danno ragione alla A, che però esagera ancora. La curva dei 250 R/h a un'ora arrivò a 11 km: gli strati ne calcolano 17, il vento medio 35. Quella dei 100 R/h arrivò a 26 km: gli strati dicono 31, il vento medio 68. I valori calcolati sono ridotti a come li avrebbero letti gli strumenti di allora.",
        ],
        a: koon,
        b: { ...koon, env: MEAN, label: "Koon · vento medio" },
        tab: "confronto",
        stage: "split",
      },
      {
        title: "Quando i venti si contraddicono",
        text: [
          "Due anni dopo, stesso atollo: Redwing Zuni, 3,5 Mt. Il vento soffiava da est nei primi chilometri, da sud-ovest fra 11 e 16 km e di nuovo da est più in alto.",
          "Il vento medio manda tutto a nord-ovest. Con gli strati il pennacchio si apre e la parte più lunga punta a nord. Le misure, prese in mare e poco precise, la trovarono ancora più a est, fra nord e nord-est: gli strati si avvicinano al vero, senza raggiungerlo.",
        ],
        a: zuni,
        b: { ...zuni, env: MEAN, label: "Zuni · vento medio" },
        winds: true,
        tab: "confronto",
        stage: "split",
        quiz: {
          q: "Guarda il quadrante. Quale parte della nube spiega meglio le misure?",
          options: ["La base del cappello", "La sommità", "Il gambo"],
          right: 0,
          why: "Dalla base del cappello si cade verso nord, dalla sommità verso nord-ovest, dal gambo verso ovest. Il manuale di Glasstone riporta indizi che negli scoppi da megaton la radioattività si concentri nel terzo inferiore del cappello; il modello invece la distribuisce in modo uniforme. È una ragione possibile dello scarto.",
        },
      },
      {
        title: "Quanto fidarsi",
        text: [
          "La linea tratteggiata è il fronte della ricaduta tre ore dopo Koon. Nelle ore successive i venti veri cambiarono; il modello invece tiene fermi quelli dello scoppio.",
          "Su sei test reali la lunghezza calcolata sbaglia in genere di un fattore 1,8 con gli strati e di 2,1 con il vento medio. Leggi quindi la direzione come un'indicazione e il bordo come una sfumatura, non come un confine. Il grafico con tutti i test è nell'enciclopedia.",
          "Per provare i venti di oggi esci dalla lezione, scegli un luogo e apri «Ambiente»: «A strati» e «Medio» sono uno accanto all'altro.",
        ],
        a: koon,
        tab: "tempo",
        stage: "2d",
        time: 10_800,
      },
    ],
  },
  {
    id: "colline",
    title: "Le colline di Nagasaki",
    subtitle: "Che cosa ferma un rilievo, e che cosa no",
    minutes: 6,
    chapter: "modello",
    steps: [
      {
        title: "Più potente, meno distruzione",
        text: [
          "La bomba di Nagasaki era più potente di quella di Hiroshima: circa 21 kt contro 15. Eppure l'area devastata fu più piccola. I tecnici americani che esaminarono la città nel 1945 lo attribuirono alle colline.",
          "Qui il terreno è quello dei manuali, piatto: ogni effetto è un cerchio attorno al punto zero, nella valle di Urakami.",
        ],
        a: { preset: "nagasaki" },
        tab: "sintesi",
        stage: "2d",
      },
      {
        title: "Dove il lampo non arrivò",
        text: [
          "La mappa A ha il terreno vero, la B quello piatto. In colore le zone da cui una cresta nasconde la palla di fuoco, in parte o del tutto: dove il colore è pieno il calore quasi non arriva.",
          "L'ombra più grande è a est e a sud-est, dietro il monte Konpira: comincia sulla cresta e scende nella valle successiva per circa un chilometro. È la stessa ombra che chi ricostruisce le dosi dei sopravvissuti ha dovuto calcolare.",
        ],
        a: hills,
        b: { preset: "nagasaki", label: "Terreno piatto" },
        relief: "calore",
        tab: "confronto",
        stage: "split",
      },
      {
        title: "E l'onda d'urto?",
        text: ["Chi sta dietro la collina non vede la palla di fuoco. L'onda arriva qualche secondo dopo."],
        a: hills,
        relief: "calore",
        tab: "sintesi",
        stage: "2d",
        quiz: {
          q: "Dietro la collina l'onda d'urto…",
          options: ["Non arriva, come il lampo", "Arriva, aggirando la cresta", "Arriva più forte che in pianura"],
          right: 1,
          why: "Un'onda d'urto si piega attorno agli ostacoli. Non conta se lo scoppio si vede, conta la pendenza: sul versante opposto la pressione cala, su quello rivolto allo scoppio aumenta, ai piedi della collina torna quasi quella di prima.",
        },
      },
      {
        title: "Dietro il monte Konpira",
        text: [
          "La sonda è a 2,4 km dallo scoppio, verso sud-est, sul versante opposto. In piano arriverebbero 2,6 psi, abbastanza per danneggiare gravemente le case. Qui il modello ne dà meno di 1.",
          "Nel 1945 gli edifici in questa posizione avevano danni leggeri agli intonaci e circa metà dei vetri rotti: proprio ciò che fa una pressione così bassa.",
        ],
        a: hills,
        relief: "onda",
        probe: { lat: 32.7662, lon: 129.8879 },
        tab: "sonda",
        stage: "2d",
      },
      {
        title: "Stessa distanza, nessuna collina",
        text: [
          "Ora la sonda è sempre a 2,4 km, ma verso sud-sud-est, lungo la valle aperta. La pressione è quella del terreno piatto.",
          "Qui i rilevatori trovarono porte, finestre e telai distrutti, intonaci crollati e crepe nei muri. Due luoghi alla stessa distanza, due destini: un cerchio sulla mappa non può dirlo.",
        ],
        a: hills,
        relief: "onda",
        probe: { lat: 32.7531, lon: 129.8723 },
        tab: "sonda",
        stage: "2d",
      },
      {
        title: "Quanto fidarsi",
        text: [
          "Il totale delle vittime cambia poco: qualche punto in più, non in meno. Le colline proteggono chi sta dietro, ma i versanti rivolti allo scoppio ricevono di più, e gli abitanti stanno nelle valli.",
          "Il rilievo dice bene dove si è più riparati, molto meno quante persone si salvano. Prova la tua città: scheda Ambiente, «Rilievo reale».",
        ],
        a: hills,
        relief: "onda",
        tab: "sintesi",
        stage: "2d",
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
