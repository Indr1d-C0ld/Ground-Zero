<div align="center">

# Ground Zero

**Osservatorio educativo sugli effetti delle armi nucleari**

Simulatore su mappa · Enciclopedia · Archivio storico · Dati

*Stime per ordini di grandezza, a scopo di studio. Non una previsione, non uno strumento di pianificazione.*

[![Licenza: GPL v3](https://img.shields.io/badge/licenza-GPLv3-blue.svg)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Vite](https://img.shields.io/badge/Vite-8-646cff)
[![Test](https://github.com/Indr1d-C0ld/Ground-Zero/actions/workflows/test.yml/badge.svg)](https://github.com/Indr1d-C0ld/Ground-Zero/actions/workflows/test.yml)
![Lingue: italiano, inglese](https://img.shields.io/badge/lingue-italiano%20%7C%20English-009246)
![three.js](https://img.shields.io/badge/three.js-scena%203D-black)

**Italiano** · [English](README.en.md)

![Castle Bravo nella scena tridimensionale](docs/screenshots/13-scena-3d-bravo.jpg)

</div>

---

## Indice

- [Che cos'è](#che-cosè)
- [Il simulatore](#il-simulatore)
- [La scena tridimensionale](#la-scena-tridimensionale)
- [Lezioni, confronto, rapporto](#lezioni-confronto-rapporto)
- [Enciclopedia, storia, archivio](#enciclopedia-storia-archivio)
- [Il modello fisico](#il-modello-fisico)
- [Il modello delle conseguenze](#il-modello-delle-conseguenze)
- [Verifiche sui casi storici](#verifiche-sui-casi-storici)
- [Colline e valli](#colline-e-valli)
- [Limiti](#limiti)
- [Lingue, installazione, uso senza rete](#lingue-installazione-uso-senza-rete)
- [Avvio](#avvio)
- [Struttura del codice](#struttura-del-codice)
- [Fonti](#fonti)
- [Licenze e crediti](#licenze-e-crediti)

## Che cos'è

Ground Zero mette su una mappa gli ordini di grandezza pubblicati in mezzo secolo di letteratura aperta sugli effetti delle armi nucleari: il manuale di Glasstone e Dolan, le approssimazioni di Brode, il rapporto dell'Office of Technology Assessment del 1979, la dosimetria di Hiroshima e Nagasaki, gli studi climatici di Robock, Toon e Xia.

È pensato per lo studio: capire **perché** uno scoppio in aria e uno al suolo producono conseguenze così diverse, perché il raggio cresce solo con la radice cubica della potenza, perché il fallout dipende dal vento più che dalla bomba, perché un rifugio cambia la sopravvivenza di ordini di grandezza. Ogni pannello del simulatore rimanda al capitolo dell'enciclopedia che spiega la fisica che c'è dietro.

Ogni sezione ha il suo indirizzo, quindi si possono citare direttamente un caso, un capitolo, una scheda o una raccolta di immagini:

| Sezione | Esempio |
|---|---|
| Caso di studio | `#/simulatore/bravo` |
| Caso nella scena 3D | `#/simulatore/bravo/3d` |
| Lezione guidata | `#/lezioni/vento` |
| Rapporto dello scenario | `#/rapporto` |
| Capitolo dell'enciclopedia | `#/enciclopedia/fallout` |
| Scheda di un ordigno | `#/archivio/tsar` |
| Grafico degli arsenali | `#/storia/arsenali` |
| Immagini per tema | `#/immagini/nube` |

L'applicazione gira interamente nel browser. Le chiamate in rete verso l'esterno servono solo a mappe e tempo: tessere e immagini satellitari (Esri), rilievo (AWS Terrain Tiles, per la mappa e la scena 3D) ed edifici (OpenFreeMap) per la scena 3D, meteo e venti del punto (Open-Meteo). Catalogo delle città, ordigni, testi e fotografie viaggiano con la pagina.

Il progetto nasce come evoluzione di uno studio precedente realizzato con Grok, allora chiamato «Atlante», conservato intatto in [`pre_asssets/grok-workspace/`](pre_asssets/grok-workspace/).

## Il simulatore

![Il simulatore sul caso di Hiroshima](docs/screenshots/01-simulatore-hiroshima.jpg)

| | |
|---|---|
| ![Castle Bravo: pennacchio del fallout](docs/screenshots/02-castle-bravo-fallout.jpg) | ![Mappa della densità di vittime, studio OTA su Detroit](docs/screenshots/03-mappa-vittime-detroit.jpg) |
| **Fallout di Castle Bravo**: curve di dose accumulata nella prima settimana, con il vento storico verso Rongelap. | **Studio OTA 1979, Detroit**: mappa della densità di vittime e soglie personalizzabili. |
| ![Profili radiali dell'onda d'urto](docs/screenshots/04-profili-onda.jpg) | ![Cronologia animata e nube a fungo](docs/screenshots/05-cronologia-nube.jpg) |
| **Profili**: sovrapressione, pressione dinamica, arrivo del fronte e vento di picco in funzione della distanza. | **Cronologia animata** su scala logaritmica e **nube a fungo** in scala con quote di riferimento. |

**Scenari**
- Una o più detonazioni, ciascuna con ordigno d'archivio o potenza libera (da 1 t a 100 Mt), frazione di fissione, ritardo.
- Sei tipi di scoppio: in aria a quota ottimale (per 20, 10, 5, 2 o 1 psi), a quota libera, al suolo, sotterraneo (con profondità scalata e contenimento), subacqueo, alta quota (fino a 600 km).
- Undici casi documentati: Hiroshima, Nagasaki, Trinity, Crossroads Baker, Ivy Mike, Castle Bravo, Tsar Bomba, Starfish Prime, Sedan, studi OTA su Detroit e Leningrado. Ogni caso porta con sé note storiche, cifre di confronto e fotografie d'epoca.
- Ricerca fra 34 000 città (GeoNames), spostamento a trascinamento, annulla e ripeti (Ctrl+Z), scenari salvabili nel browser e condivisibili con un link insieme al meteo con cui sono stati calcolati.

**Ambiente**
- Meteo attuale nel punto (Open-Meteo) o valori manuali: vento con rosa dei venti, visibilità, umidità, nuvolosità, pressione, pioggia; tipo di terreno per i crateri. I casi storici non usano mai il meteo di oggi.

- **Terreno piatto o rilievo reale**: con le quote vere attorno allo scoppio le colline nascondono il lampo, riducono la radiazione pronta e modificano l'onda d'urto. La mappa mostra le zone in ombra oppure i pendii dove la pressione cresce o cala; una sezione verticale, da girare a piacere, fa vedere scoppio, creste e ombre; la sonda confronta il punto con lo stesso punto in piano.

![Nagasaki con il rilievo reale: in azzurro le zone che non vedono la palla di fuoco, a sinistra la sezione del terreno, a destra la sonda dietro il monte Konpira](docs/screenshots/26-rilievo-nagasaki.jpg)

- **Fallout con i venti a strati**: la nube è divisa per quota e ogni strato cade lungo il proprio vento medio, dai venti attuali fra il suolo e 24 km. Se i venti girano con la quota il pennacchio si apre a ventaglio, più largo e più corto. Due grafici mostrano il profilo dei venti e, dall'alto, dove deriva ogni quota. In alternativa: un solo vento medio, quello «efficace» di Glasstone (§9.84), il vento a 10 metri o quello scelto a mano.

![Lo stesso scoppio ipotetico con i venti a strati e con il vento medio](docs/screenshots/17-venti-a-strati.jpg)

**Popolazione e ipotesi**
- Ripartizione fra persone all'aperto, in edifici ordinari, in rifugi sostanziali, con preimpostazioni (notte, giorno senza allarme, allarme di 10 minuti, protezione civile piena).
- **Notte o giorno feriale**: di notte ognuno è dove abita, di giorno i centri si riempiono e le cinture dei pendolari si svuotano. Un grafico mostra le due densità a seconda della distanza dal centro; un pulsante affianca le due mappe.
- Distribuzione urbana a dischi uniformi o a profilo esponenziale di Clark; scala della popolazione; densità rurale.
- Sanità funzionante o sopraffatta (dose letale mediana 4,5 o 3 Gy); tempesta di fuoco.

![Lo studio OTA su Detroit con la popolazione di un giorno feriale e con quella della notte](docs/screenshots/24-notte-e-giorno.jpg)

**Letture**
- **Sintesi**: morti immediati e da fallout con fascia d'incertezza, feriti, senza casa, da evacuare; persone e mortalità per fascia di sovrapressione e di dose; energia, palla di fuoco, cratere, nube, magnitudo sismica, area innescabile, fuliggine.
- **Sonda puntuale**: per qualunque punto, la sequenza di ciò che arriva (lampo, calore, radiazione pronta, onda d'urto con vento e durata, fallout con ora d'arrivo) e la probabilità di sopravvivenza all'aperto, in casa, in rifugio; dosi da fallout per finestre temporali e fattori di protezione.
- **Profili**: grafici interattivi per onda d'urto, calore, radiazione, fallout lungo l'asse, leggi di scala con la potenza, effetto della quota di scoppio.
- **Tempi**: la sequenza fisica dal microsecondo alla regola del 7 e 10.
- **Città** coinvolte con morti, feriti e dose da fallout; **Limiti** del modello per lo scenario corrente.

**Mappa**
- Sette basi cartografiche, anelli etichettati, curve di fallout (rateo a H+1 o dose accumulata), orizzonte EMP, mappa di calore delle vittime, cronologia animata del fronte d'urto e della ricaduta.
- Pulsanti di zoom e scala grafica; cronologia in tempo compresso, reale o dieci volte più veloce.
- Unità metriche o anglosassoni, psi o kPa, Gy o rad; tema scuro e chiaro, mappa compresa; interfaccia pensata anche per il telefono, con comandi a misura di dito. Campi, pannelli e segnaposti hanno un nome per i lettori di schermo; le sezioni principali sono passate al controllo automatico axe (WCAG 2.1 AA).

![Tema chiaro, con la mappa e gli anelli adattati](docs/screenshots/11-tema-chiaro.jpg)

<p align="center"><img src="docs/screenshots/10-mobile.jpg" alt="Ground Zero su telefono" width="300"></p>

## La scena tridimensionale

![Hiroshima nella scena tridimensionale, 45 secondi dopo lo scoppio](docs/screenshots/12-scena-3d-hiroshima.jpg)

Il pulsante **3D** ricostruisce il luogo vero, con rilievo, immagini satellitari ed edifici, e vi mette dentro gli effetti calcolati dal modello:

- lampo, palla di fuoco, onda d'urto che corre sul terreno, incendi, gambo e fungo, ricaduta sottovento, ciascuno con le dimensioni e i tempi del modello (la salita della nube segue la fig. 2.12 di Glasstone);
- nube volumetrica calcolata in tempo reale sulla scheda grafica, con l'esposizione che si chiude al lampo come farebbe una cinepresa;
- regia automatica oppure camera libera, con viste da terra, dall'alto, dal punto zero, panoramica e dal punto della sonda;
- con il **rilievo reale** le colline contano anche qui: prima dello scoppio il terreno è colorato secondo ciò che cambia, poi gli incendi non partono dove la palla di fuoco non si vede, e gli edifici cedono o reggono secondo la pressione sul loro pendio;
- giorno, tramonto e notte, tre livelli di qualità, anelli e fallout stesi sul terreno, salvataggio dell'immagine.

Serve un browser con WebGL 2. È una rappresentazione in scala delle grandezze calcolate, non una simulazione fluidodinamica: gli edifici si abbassano oltre la soglia di pressione del loro tipo, senza un calcolo della struttura.

![Nagasaki tre ore dopo, vista da dietro il monte Konpira: a sinistra sul terreno piatto gli incendi coprono il versante nascosto, a destra con il rilievo reale non partono](docs/screenshots/28-incendi-in-piano-e-con-rilievo.jpg)

*La Nagasaki di oggi con la bomba del 1945, tre ore dopo, vista da dietro il monte Konpira. A sinistra il calcolo in piano, a destra con il rilievo.*

![La stessa vista prima dello scoppio: in azzurro le zone che non vedranno la palla di fuoco](docs/screenshots/29-rilievo-3d.jpg)

## Lezioni, confronto, rapporto

![Una lezione guidata con due scenari affiancati](docs/screenshots/14-lezioni-confronto.jpg)

- **Lezioni guidate**: otto percorsi di pochi minuti (aria o suolo, il vento, i venti in quota, le colline di Nagasaki, i ripari, la regola del 7 e 10, la radice cubica, la quota e l'EMP). Ogni passo prepara il simulatore e dice che cosa guardare, con domande e spiegazioni; all'uscita si ritrova il proprio scenario. La lezione sui venti in quota usa i venti misurati a Bikini durante i test Koon e Zuni: i numeri sono quindi sempre gli stessi, e si confrontano con la ricaduta rilevata sul posto.

  ![La lezione sui venti in quota: Redwing Zuni con i venti a strati e con il vento medio](docs/screenshots/21-lezione-venti-in-quota.jpg)

- **Confronto**: si mette da parte uno scenario e lo si confronta con il successivo, numero per numero, con due mappe affiancate alla stessa scala.
- **Rapporto**: una pagina A4 con mappa, parametri, zone, nube, vittime, città, limiti e fonti, da stampare o salvare in PDF; tutti i risultati in CSV; lo scenario in un file JSON da riaprire.

![Il rapporto stampabile, qui in inglese](docs/screenshots/15-rapporto.jpg)

## Enciclopedia, storia, archivio

| | |
|---|---|
| ![Enciclopedia: l'onda d'urto](docs/screenshots/06-enciclopedia.jpg) | ![Storia e dati: arsenali 1945–2026](docs/screenshots/07-storia-arsenali.jpg) |
| ![Archivio degli ordigni](docs/screenshots/08-archivio.jpg) | ![Archivio iconografico](docs/screenshots/09-galleria.jpg) |

- **Enciclopedia**: 22 capitoli in cinque parti (Fondamenti, Effetti, Conseguenze, Storia, Il modello), con tabelle, formule, citazioni, fonti per capitolo e figure; glossario di 79 voci; ricerca nel testo. I numeri incerti sono stati ricontrollati su fonti primarie e dove le fonti divergono il testo dà una forbice.
- **Storia e dati**: cronologia di circa cento eventi dal 1896 (Becquerel) a dicembre 2026; andamento degli arsenali 1945–2026 per paese (serie FAS 2026); 61 detonazioni notevoli su grafico e tabella, con la possibilità di riportarne la potenza nel simulatore.
- **Archivio**: 134 schede di ordigni da fonti aperte, con rese, grado di affidabilità del dato, vettori, dossier storici, sagome esterne di categoria e confronto con Hiroshima.
- **Immagini**: 101 fotografie e documenti di pubblico dominio o con licenza libera, filtrabili per tema, con didascalia, autore, licenza e link alla fonte.

Il materiale tratta effetti, storia, politica e medicina. **Non contiene informazioni di progetto, materiali o assemblaggio di armi**, né sezioni interne; nessuna immagine mostra feriti o vittime.

## Il modello fisico

Tutte le formule sono approssimazioni di curve pubblicate. Unità: metri, secondi, kiloton.

| Effetto | Modello | Riferimento |
|---|---|---|
| Sovrapressione | Approssimazione analitica di Brode, ±10% sulle curve di Glasstone a livello del mare; scaling di Sachs per la pressione ambiente | Brode 1986 |
| Pressione dinamica, vento, velocità del fronte | Relazioni di Rankine–Hugoniot, γ = 1,4 | Glasstone cap. 3 |
| Arrivo del fronte | Integrazione di 1/U lungo il percorso obliquo | Glasstone §2.32 |
| Palla di fuoco | R ≈ 55 m · Y^0,4 (in aria), ≈ 70 m · Y^0,4 (al suolo); picco termico t ≈ 0,0417 · Y^0,44 s | Glasstone §2.05, eq. 7.85 |
| Calore | Q = f · Y · τ / 4πR², frazione termica 18–35% secondo la geometria, trasmissione con visibilità, umidità, nubi; soglie di ustione crescenti con la durata dell'impulso | Glasstone cap. 7, fig. 12.64 |
| Radiazione pronta | Dose gamma più neutroni con attenuazione esponenziale in aria, ≈ 5 Gy a 0,72 km per 1 kt e ≈ 2,9 km per 1 Mt (distanza obliqua) | Glasstone fig. 8.33 |
| Rilievo (se attivo) | Calore: quota della palla di fuoco visibile sopra le creste, più una parte diffusa dall'aria. Radiazione pronta: riduzione fino a 5 volte secondo gli angoli della cresta. Onda: acosh M' = acosh M + θ/2 sulla pendenza locale, nulla sotto i 5° e piena oltre i 12° | DNA EM-1 §2-37 – 2-41; ADA071371 fig. 3.9; Glasstone §3.35–3.38 |
| Fallout | Curve idealizzate per otto ratei a H+1: lunghezza a · W^0,45, larghezza b · W^n, larghezza al punto zero; vento con il fattore F; ratei proporzionali alla frazione di fissione e ridotti a 0,7 per le asperità di un terreno pianeggiante; arrivo dopo (x − raggio della nube) / v; decadimento t^-1,2; dose in una finestra D = 5 · R₁ · (t_a^-0,2 − t_b^-0,2) | Glasstone tab. 9.93, §9.94–9.98 (§9.95 per il terreno) |
| Crateri e scoppi sepolti | Raggio e profondità letti dalle curve per suolo asciutto e umido, scala W^0,3; barriera corallina adattata a Ivy Mike e Castle Bravo; contenimento oltre 120 m · Y^⅓; base surge subacquea | Glasstone fig. 6.72a–b |
| Scoppi bassi | Fallout locale solo sotto 55 m · W^0,4 (180 piedi) | Glasstone eq. 2.128.1 |
| Nube a fungo | Sommità, base e diametro interpolati in funzione della potenza; salita nel tempo | Glasstone fig. 2.12, 2.16, 9.96 |
| Vento efficace | Media fra il vento medio sotto la base della nube e quello sotto la sommità | Glasstone §9.84 |
| Venti a strati | Somma delle stesse curve, una per strato, ognuna lungo il vento medio fra la quota dello strato e il suolo; 90% dell'attività nel cappello e 10% nel gambo; la rotazione di 15° già contenuta nella tabella viene tolta. Senza rotazione si ritrova la tabella | Glasstone §9.61, §9.93, §9.99 |
| Magnitudo sismica | mb ≈ 4,45 + 0,75 · log₁₀(Y), con accoppiamento secondo la geometria | letteratura sismologica dei test |
| EMP (alta quota) | Orizzonte in vista diretta R ≈ √(2 · Rₜ · h) | Glasstone cap. 11 |

## Il modello delle conseguenze

- **Popolazione**: città GeoNames con almeno 15 000 abitanti, rasterizzate su una griglia adattiva come dischi a densità costante o profili esponenziali, più un fondo rurale sulle sole terre emerse (Natural Earth, celle di 0,1°). Per Hiroshima e Nagasaki la popolazione civile dell'agosto 1945, per distanza dal punto zero (Glasstone tab. 12.09), sostituisce le città di oggi. Le voci annidate del catalogo (metropoli, distretti, quartieri) sono ricondotte a un'unica popolazione per non contare due volte le stesse persone.
- **Giorno e notte**: di giorno la densità di ogni centro è moltiplicata per un rapporto massimo di 1,9, che scende con la distanza, su una scala proporzionale alla radice cubica della popolazione. Le persone in più vengono dalla cintura dei pendolari e, dove non basta, dal resto della città: il totale si conserva. Vedi [Notte e giorno](#notte-e-giorno).
- **Mortalità**: curve probit log-normali per ciascuna condizione di riparo, adattate alle fasce OTA 1979 per l'onda d'urto (oltre 12 psi circa 98% di morti; 5–12 psi circa 50%; 2–5 psi circa 5%), a Glasstone per le ustioni e alla dosimetria di Hiroshima e Nagasaki per la radiazione.
- **Più detonazioni**: rischi indipendenti combinati punto per punto (le probabilità di sopravvivenza si moltiplicano); le dosi di fallout si sommano.
- **Fallout**: calcolato nelle città punto per punto e sul fondo rurale nel sistema di riferimento di ciascun pennacchio, così che anche un pennacchio stretto non sfugga alla griglia; si applica ai sopravvissuti degli effetti immediati.
- **Fascia d'incertezza** da ×0,4 a ×2,5 attorno alla stima centrale.
- Il calcolo gira in un Web Worker e richiede in genere 100–600 ms.

## Verifiche sui casi storici

| Caso | Ground Zero | Riferimento |
|---|---|---|
| 15 kt a 580 m, raggio dei 5 psi | 1,61 km | ≈ 1,6 km (Hiroshima) |
| 1 Mt a quota ottimale, raggio dei 5 psi | 6,7 km | ≈ 7 km (Glasstone) |
| 1 Mt al suolo, raggio dei 5 psi | 4,7 km | ≈ 4,4 km (Glasstone) |
| 1 Mt, arrivo dell'onda ai 5 psi | 16 s | ≈ 15–17 s |
| Starfish Prime, orizzonte EMP | ≈ 2 300 km | Hawaii a 1 450 km colpite |
| Hiroshima, morti civili | ≈ 86 000 | 68 000 nelle prime stime (Glasstone tab. 12.09); 90 000–140 000 entro dicembre 1945, militari e lavoratori compresi |
| Nagasaki, morti civili | ≈ 39 000 | 38 000 nelle prime stime; 60 000–80 000 entro dicembre 1945 |
| Sedan, cratere | 390 × 111 m | 390 × 98 m |
| 10 Mt, metà fissione, vento 30 mph, suolo liscio: rateo a 100, 200, 300 miglia | 913, 318, 187 rad/h | 900, 310, 180 rad/h (esempio svolto in Glasstone §9.98) |
| Radioattività depositata vicino, da 1 kt a 1 Mt | 64–73% | al massimo 100% (Glasstone §9.14) |
| OTA Detroit, 1 Mt in aria | ≈ 370 000 | ≈ 470 000 (OTA 1979) |
| OTA Leningrado, 1 Mt in aria | ≈ 1,4 milioni | ≈ 890 000 (OTA 1979) |

I casi storici hanno popolazione, vento e atmosfera fissi, quindi danno gli stessi numeri ogni giorno. I due studi OTA usano la popolazione di oggi. Per zona, la mortalità calcolata a Hiroshima e Nagasaki resta entro 13 punti da quella osservata, senza parametri tarati su quei dati.

```bash
npm test    # confronta il modello con le tabelle di Glasstone, i casi storici, i pendii e le ricadute misurate
```

I test girano anche su GitHub a ogni modifica e prima di ogni pubblicazione.

### Il fallout contro sei test reali

![Lunghezza delle curve di fallout in sei test: misurata, calcolata con i venti a strati, calcolata con il vento medio](docs/screenshots/19-fallout-test-reali.jpg)

Il modello riceve soltanto potenza, frazione di fissione e venti misurati all'ora dello scoppio, e deve ritrovare le curve rilevate sul posto. Nessun parametro è regolato su questi dati. Sulle 23 curve date per tutti i modelli:

| Modello | Lunghezza, scarto tipico | entro un fattore 2 | Area, scarto tipico | entro un fattore 2 | Direzione |
|---|---|---|---|---|---|
| **Ground Zero, a strati** | × 1,8 | 17 su 23 | × 2,2 | 12 su 23 | 18° |
| Ground Zero, vento medio | × 2,1 | 12 su 23 | × 2,5 | 11 su 23 | 21° |
| DNAF-1 (1981) | × 2,0 | 14 su 23 | × 2,9 | 12 su 23 | 17° |
| DELFIC | × 2,0 | 15 su 23 | × 2,6 | 12 su 23 | 14° |

L'accordo è dello stesso ordine dei modelli militari dell'epoca: con sei test, differenze piccole non dicono quale sia il migliore. Il confronto ha mostrato che il sito eccedeva, perché usava i ratei di un suolo perfettamente liscio: dalla 3.2.0 applica la riduzione a 0,7 indicata dal manuale (§9.95). Nel confronto i valori calcolati sono moltiplicati per 0,5 (terreno e risposta degli strumenti di allora, come nel rapporto), tranne Zuni, misurato in mare.

**Correzione nella 3.3.0.** La mappa delle misure di Castle Koon (DNA 1251-2-EX, fig. 48) porta scritto «statute miles», ma la costa di Bikini che vi è disegnata combacia con quella vera solo leggendo gli assi in chilometri. La tabella del rapporto DNA 6168F aveva convertito le miglia: lunghezze 1,6 volte e aree 2,6 volte troppo grandi. Fino alla 3.2.0 il sito riportava quei valori; ora le tre curve arrivano a 6,3, 10,7 e 25,5 km. Le mappe di Bravo e Zuni, controllate con le posizioni degli atolli, hanno la scala giusta; quelle del Nevada non riportano punti di riferimento con cui verificarle.

![La mappa di Koon con la costa vera di Bikini in rosso: combacia leggendo gli assi in chilometri, a sinistra, e non in miglia, a destra](docs/screenshots/23-koon-scala.jpg)

Cautele: i venti pubblicati per Small Boy e Bravo sono giudicati poco rappresentativi dagli autori del rapporto; la potenza di Small Boy (1,65 kt) non è ufficiale; la curva «osservata» di Bravo è in gran parte una ricostruzione. Fonti: [DNA 1251-1-EX, vol. I](https://apps.dtic.mil/sti/tr/pdf/ADA079309.pdf) e [vol. II](https://archive.org/details/DTIC_ADA079310) per venti e schede; DNA 6168F (DTIC ADA130291) per curve misurate e modelli. I dati sono in `src/data/ricadute.ts`.

## Notte e giorno

Il riferimento è lo studio del Centro comune di ricerca europeo sulle 34 città dell'Unione con più di un milione di abitanti ([Batista e Silva et al. 2020](https://doi.org/10.1038/s41467-020-18344-5)). Il confronto usa 14 grandi città europee:

| Persone di giorno rispetto alla notte | Studio | Ground Zero |
|---|---|---|
| In centro | × 1,9 | × 1,8 |
| A 5 km | appena sopra 1 | × 1,05 |
| Intera città | × 1,10 (scarto tipo 0,10) | × 1,07 |

Più l'ordigno è piccolo, più conta l'ora. Nel caso OTA di Detroit, con lo scoppio in aria sul centro e la stessa quota di persone al riparo:

| Potenza | Morti di notte | Morti di giorno | Rapporto |
|---|---|---|---|
| 15 kt | ≈ 41 000 | ≈ 69 000 | × 1,7 |
| 100 kt | ≈ 120 000 | ≈ 180 000 | × 1,4 |
| 300 kt | ≈ 220 000 | ≈ 280 000 | × 1,3 |
| 1 Mt | ≈ 370 000 | ≈ 440 000 | × 1,2 |

Di partenza resta la notte, quindi casi documentati e vecchi link danno gli stessi numeri di prima. Le popolazioni storiche di Hiroshima e Nagasaki sono note solo per residenza e non cambiano.

## Colline e valli

Dalla versione 3.5.0 si può scegliere «Rilievo reale» nella scheda Ambiente. Le quote vengono da AWS Terrain Tiles, con un dettaglio di circa 20 m per le potenze del chiloton e di 100 m o più per quelle del megaton. Su alcune coste la fonte contiene punte inesistenti, alte migliaia di metri: dalla 3.6.0 vengono riconosciute e tolte (4.109 m a Rio, 2.412 m a Hong Kong, 4.954 m vicino a Nagasaki), senza toccare le vette vere. Di partenza il terreno resta piatto, quindi casi documentati e vecchi link danno gli stessi numeri di prima.

La formula dei pendii è stata confrontata con la tabella 2-5 del manuale EM-1, che dà la pressione in piano necessaria per avere 10 psi sul pendio:

| Pendio | In piano | Manuale | Ground Zero |
|---|---|---|---|
| verso lo scoppio, 30° / 26° / 15° | 3,5 / 4,1 / 6,0 psi | 10 psi | 9,8 / 9,8 / 9,6 psi |
| opposto, 15° / 26° / 30° | 15 / 18,5 / 20 psi | 10 psi | 10,0 / 9,3 / 9,1 psi |

La prova è Nagasaki, senza alcun parametro regolato:

| Nagasaki 1945 | Riferimento | Ground Zero |
|---|---|---|
| A 8 000 piedi verso sud-est, dietro la collina | danni leggeri agli intonaci, metà dei vetri rotti (MED 1946) | 0,5 psi invece di 2,6; palla di fuoco nascosta |
| A 8 000 piedi verso sud-sud-est, lungo la valle | porte, finestre e telai distrutti, crepe nei muri (MED 1946) | 2,6 psi, come in piano |
| Ombra del monte Konpira | 900 m; 800–1 300 m per le cime vicine (DS02) | 1 000–1 500 m |
| Superficie in cui il calore può innescare incendi | — | da 22,9 a 18,8 km² |
| Morti | 38 000 (Glasstone tab. 12.09) | da ≈ 39 000 in piano a ≈ 42 000 |

Il rilievo dice **dove** si è riparati, non migliora il conteggio delle vittime: i versanti rivolti allo scoppio ricevono più pressione (la superficie oltre i 5 psi passa da 8,6 a 11,4 km²) e compensano quelli protetti. Nella scena 3D si vede bene: dei circa 75 000 edifici di oggi disegnati a Nagasaki ne cadono 2 600 in più sui versanti esposti e circa 200 in meno su quelli riparati, mentre gli incendi spariscono dal fianco nascosto del Konpira. Con il rilievo attivo gli abitanti stanno solo dove si può vivere, né in mare né su pendii oltre i 22°: nelle città di costa questo, più dell'ombra, può spostare il totale anche di un quarto.

## Limiti

- Terreno: di partenza è piatto. Con il rilievo reale mancano le riflessioni fra versanti, l'incanalamento dell'onda nelle valli e ogni effetto sul fallout; la scena 3D usa gli stessi conti. Nel test Smoky del 1957 la pressione dietro una cresta di 85 m calò meno di quanto dica il metodo. Edifici e strade non schermano mai.
- Fallout: i venti a strati restano quelli del momento, uguali lungo tutto il percorso e per tutta la caduta. L'attività è distribuita in modo uniforme con la quota. Niente orografia né granulometria. Contro sei test reali le lunghezze sbagliano in genere di un fattore 2 e le aree di poco di più; con così pochi casi la verifica resta di massima. I casi storici usano un solo vento.
- Popolazione di oggi. Il giorno feriale segue una media europea applicata a tutto il mondo: per molti centri americani è prudente (Manhattan passa da 1,58 a 3,08 milioni di presenti, secondo il censimento), mentre alcune città spagnole di giorno si svuotano un poco. Sotto il milione di abitanti l'effetto si riduce fino a sparire a 100 000, per ipotesi nostra. Mancano ore di punta, fine settimana e vacanze. Le coste sono approssimate a circa 11 km.
- Fuori dal modello: collasso sanitario reale, incendi dei giorni successivi, inquinamento chimico, effetti su clima e produzione di cibo, conseguenze sociali e psicologiche. L'enciclopedia ne discute, il simulatore non li quantifica.

## Lingue, installazione, uso senza rete

- **Italiano e inglese**, testi lunghi compresi: il sito segue la lingua del browser, il pulsante in alto la cambia. La versione inglese ha un indirizzo suo, [`/en/`](https://timrouter.dns.army/ground-zero/en/): chi riceve un link copiato da lì vede titolo, descrizione e immagine dell'anteprima in inglese. `?lang=en` e `?lang=it` continuano a funzionare.
- **Installabile** come applicazione da Chrome, Edge, Safari e Android.
- **Senza rete** restano disponibili simulatore, lezioni, enciclopedia e archivio, con le sole coste al posto della mappa; le fotografie sono quelle già viste. Scena 3D e meteo hanno bisogno della rete.

Il codice è scritto in italiano: durante la compilazione `tools/i18n.mjs` riconosce le frasi presenti in `src/data/en/ui.json` e le collega alla traduzione. `node tools/i18n.mjs` elenca quelle ancora da tradurre, e un test fallisce se ne manca una.

## Avvio

Richiede Node.js 20 o successivo.

```bash
git clone https://github.com/Indr1d-C0ld/Ground-Zero.git
cd Ground-Zero
npm install
npm run dev        # http://127.0.0.1:5187
```

```bash
npm run build      # typecheck e build statica in dist/
npm run preview    # serve la build
```

Due strumenti rigenerano i dati derivati: `tools/miniature.py` (miniature WebP e dimensioni delle immagini, da rilanciare quando se ne aggiunge una) e `tools/terre-emerse.py` (maschera delle terre emerse da Natural Earth). L'indirizzo pubblico usato nelle anteprime dei link sta in `.env`.

La build è un sito statico: può essere pubblicata su qualunque hosting di file statici.

## Struttura del codice

```
src/
├── lib/
│   ├── physics/core.ts      onda d'urto, calore, radiazione, nube, crateri, EMP
│   ├── physics/wind.ts      venti in quota, vento efficace, strati della nube
│   ├── model/confronto.ts   il fallout contro sei test reali
│   ├── scene/state.ts       che cosa si vede a ogni istante, per la scena 3D
│   ├── scene/ground.ts      effetto delle colline, per la scheda grafica
│   ├── physics/fallout.ts   pennacchio, decadimento, dosi, curve di livello
│   ├── model/effects.ts     effetti di una detonazione, anelli, sonda
│   ├── model/relief.ts      ombra delle colline, onda sui pendii
│   ├── terrain.ts           quote del terreno
│   ├── model/harm.ts        griglia di popolazione e mortalità
│   ├── model/daytime.ts     dove sono le persone in un giorno feriale
│   ├── model/land.ts        terre emerse
│   └── format.ts            unità e formattazione
├── state/router.ts          indirizzi delle sezioni
├── workers/harm.worker.ts   calcolo delle vittime fuori dal thread principale
├── hooks/                   simulazione, meteo
├── state/store.ts           stato (zustand), scenari, link condivisibili
├── i18n.ts                  lingua dell'interfaccia
├── data/en/                 testi inglesi
├── data/                    ordigni, dossier, città, casi, enciclopedia, galleria
└── components/
    ├── sim3d/               motore della scena 3D, terreno, edifici, shader
    ├── sim/                 lezioni, confronto, mappa, controlli, risultati, cronologia, nube
    └── views/               enciclopedia, archivio, storia, galleria, rapporto
tools/i18n.mjs               traduzione in fase di compilazione
tools/pagina-inglese.mjs     pagina /en/, con l'anteprima dei link in inglese
```

## Fonti

- S. Glasstone, P. J. Dolan, *The Effects of Nuclear Weapons*, 3ª ed., US DoD / ERDA, 1977.
- H. L. Brode, *Airblast From Nuclear Bursts — Analytic Approximations*, Pacific-Sierra Research, 1986.
- Defense Nuclear Agency, *Capabilities of Nuclear Weapons*, EM-1, cap. 2 (onda sui pendii); *Collateral Damage*, ADA071371 (radiazione dietro le creste); L. M. Swift, D. C. Sachs, *Air-Blast Phenomena as Affected by Terrain*, Operation Plumbbob, ITR-1409, 1957.
- Manhattan Engineer District, [*The Atomic Bombings of Hiroshima and Nagasaki*](https://avalon.law.yale.edu/20th_century/mp16.asp), 1946; Radiation Effects Research Foundation, sintesi del sistema di dosimetria DS02.
- Office of Technology Assessment, *The Effects of Nuclear War*, 1979.
- F. Batista e Silva et al., *Uncovering temporal changes in Europe's population density patterns using a data fusion approach*, Nature Communications 11, 4631, 2020; B. McKenzie et al., *Commuter-Adjusted Population Estimates: ACS 2006–10*, U.S. Census Bureau.
- Radiation Effects Research Foundation, Life Span Study (Preston et al. 2007; Grant et al. 2017).
- A. Robock et al. 2007; O. B. Toon et al. 2019; L. Xia et al., *Nature Food*, 2022.
- National Academies, *Potential Environmental Effects of Nuclear War*, 2025.
- Federation of American Scientists, serie storica degli arsenali, 2026; Bulletin of the Atomic Scientists, Nuclear Notebook.
- Nuclear Weapon Archive; CTBTO (Annual Report 2025); Arms Control Association; DOE/NV-209.
- J. R. Walker, *A History of the UK's WE 177 Nuclear Weapons Programme*, BASIC, 2018; S. A. Christensen, *The Marshal's Baton*, DIIS Report 2009:18, su Thule; Hansard, 28 luglio 1998, su Trident e Chevaline.

L'elenco completo, capitolo per capitolo, è nell'enciclopedia dell'applicazione.

## Licenze e crediti

- **Codice e testi**: © gli autori di Ground Zero, rilasciati sotto [GNU General Public License v3.0 o successiva](LICENSE).
- **Immagini** (`public/media/`): non coperte dalla GPL. Ognuna conserva la propria licenza, in gran parte pubblico dominio (opere del governo statunitense: NARA, DOE/NNSA, Dipartimento della Difesa), più alcune CC0, CC BY e CC BY-SA. Autore, licenza e fonte sono indicati in [`src/data/gallery.json`](src/data/gallery.json), [`src/data/photos.ts`](src/data/photos.ts) e sotto ogni immagine nell'applicazione.
- **Coste e laghi**: [Natural Earth](https://www.naturalearthdata.com/), pubblico dominio.
- **Città**: [GeoNames](https://www.geonames.org/) cities15000, CC BY 4.0.
- **Meteo e quota**: [Open-Meteo](https://open-meteo.com/), CC BY 4.0.
- **Tessere cartografiche e immagini satellitari**: © Esri e fornitori; uso soggetto ai termini di servizio Esri.
- **Rilievo**: Terrain Tiles su AWS (Mapzen/Tilezen e fonti nazionali). **Edifici**: © OpenStreetMap, OpenMapTiles, [OpenFreeMap](https://openfreemap.org/).
- **three.js**: licenza MIT.
- **Font**: Outfit, Newsreader, JetBrains Mono, SIL Open Font License.

## Dove gira

Pubblicato su Balthasar, il server di casa: **https://timrouter.dns.army/ground-zero/**. Per aggiornarlo:

```bash
bash deploy/pubblica.sh     # build sotto /ground-zero/, rsync, verifica della versione pubblicata
```

La prima installazione della cartella e della configurazione di Apache è in `deploy/installa-balthasar.sh` (richiede root).
