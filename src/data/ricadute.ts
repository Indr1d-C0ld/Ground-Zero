/**
 * Fallout osservato in sei test, per confrontarlo con il modello.
 *
 * Venti all'ora dello scoppio, potenza e quota del sito: DNA 1251-1-EX «Compilation of Local Fallout Data from
 * Test Detonations 1945-1962», vol. I (DTIC ADA079309) e II (ADA079310).
 * Curve osservate e modelli dell'epoca (DNAF-1, DELFIC, WSEG-10): DNA 6168F «DNAF-1, An Analytical Fallout Prediction
 * Model and Code» (DTIC ADA130291), tabella 3. Zuni e Koon: fissione da nuclearweaponarchive.org.
 */
export type Curva = {
  /** R/h a H+1. */
  rate: number;
  /** osservato, DNAF-1, DELFIC, WSEG-10; null = non dato. */
  km2: (number | null)[];
  km: (number | null)[];
  deg: (number | null)[];
};
export type Prova = {
  id: string;
  nome: string;
  kt: number;
  fissione: number;
  sitoFt: number;
  /** Fattore fra rateo ideale e lettura dello strumento sul terreno (DNA 6168F, app. B): 0,5; 1 per Zuni, misurato in mare. */
  terreno: number;
  /** Sommità e base osservate della nube, piedi sul livello del mare. */
  nubeFt: [number | null, number | null];
  /** piedi sul livello del mare, gradi di provenienza, miglia all'ora. */
  venti: [number, number, number][];
  curve: Curva[];
};
const c = (rate: number, km2: Curva["km2"], km: Curva["km"], deg: Curva["deg"]): Curva => ({ rate, km2, km, deg });

export const PROVE: Prova[] = [
  {
    id: "johnie-boy", nome: "Johnie Boy, 1962", kt: 0.5, fissione: 1, sitoFt: 5153, terreno: 0.5, nubeFt: [17_000, 12_500],
    venti: [[5153, 195, 8.1], [6000, 170, 8.1], [7000, 160, 8.1], [8000, 160, 12.7], [9000, 160, 18.4], [10_000, 170, 17.3], [11_000, 180, 13.8], [12_000, 180, 17.3], [13_000, 190, 20], [14_000, 200, 24.2], [15_000, 200, 25.3], [16_000, 200, 25.3], [17_000, 200, 31.1], [18_000, 200, 31.1], [19_000, 210, 29.9], [20_000, 200, 26.5]],
    curve: [c(1000, [0.278, 0.038, 0.029, null], [1.38, 0.38, 0.032, null], [359, 351, 0, null]), c(100, [0.539, 1, 0.77, 1.17], [2.73, 2.18, 2.58, 3.7], [345, 351, 344, 344]), c(50, [1.27, 1.9, 1.79, 4.57], [4.1, 3.21, 4.13, 8.9], [343, 351, 343, 344])],
    // carica interrata di 58 cm
  },
  {
    id: "sugar", nome: "Jangle Sugar, 1951", kt: 1.2, fissione: 1, sitoFt: 4215, terreno: 0.5, nubeFt: [15_000, 11_000],
    venti: [[4215, 190, 2], [6000, 170, 15], [8000, 180, 30], [10_000, 200, 37], [12_000, 200, 42], [14_000, 210, 46], [16_000, 210, 51], [18_000, 200, 72], [20_000, 200, 62], [25_000, 210, 71], [30_000, 210, 80], [35_000, 210, 90]],
    curve: [c(500, [0.117, 0.39, 0.144, null], [0.69, 1.64, 1, null], [342, 15, 353, null]), c(300, [0.386, 0.821, 0.316, null], [1.5, 2.49, 1.23, null], [346, 15, 354, null]), c(100, [1.44, 2.64, 2.24, 0.55], [3.74, 4.97, 5.87, 2.8], [1, 15, 355, 10]), c(35, [3.11, 6.99, 5.08, 5.45], [5.06, 9.07, 7.68, 10.2], [6, 15, 355, 10])],
  },
  {
    id: "small-boy", nome: "Small Boy, 1962", kt: 1.65, fissione: 1, sitoFt: 3078, terreno: 0.5, nubeFt: [19_000, null],
    venti: [[3078, 135, 2.3], [4000, 300, 1.2], [5000, 310, 1.2], [6000, 330, 2.3], [7000, 280, 2.3], [8000, 250, 6.9], [9000, 240, 13.8], [10_000, 240, 18.4], [12_000, 240, 9.2], [14_000, 240, 9.2], [16_000, 240, 9.2], [18_000, 280, 16.1], [20_000, 280, 28.8]],
    curve: [c(1000, [0.216, 0.302, 0.047, null], [1, 0.92, 0.25, null], [71, 64, 66, null]), c(500, [0.528, 0.703, 0.135, null], [1.62, 1.49, 0.56, null], [73, 64, 80, null]), c(200, [0.942, 1.75, 0.564, null], [2.22, 2.62, 1.69, null], [72, 64, 73, null]), c(100, [3.75, 3.35, 1.1, null], [5.66, 3.9, 3.72, null], [72, 64, 74, null]), c(50, [9.03, 6.45, 4.38, null], [8.1, 5.69, 6.47, null], [75, 64, 72, null])],
    // potenza ufficiale solo «meno di 20 kt»: 1,65 è un valore non ufficiale; gli autori del rapporto giudicano i venti pubblicati non rappresentativi
  },
  {
    id: "koon", nome: "Castle Koon, 1954", kt: 110, fissione: 100 / 110, sitoFt: 0, terreno: 0.5, nubeFt: [53_000, null],
    venti: [[0, 40, 23], [1000, 70, 20], [2000, 60, 18], [3000, 90, 9], [4000, 120, 8], [5000, 140, 10], [6000, 170, 14], [7000, 170, 20], [8000, 190, 16], [9000, 200, 16], [10_000, 200, 16], [12_000, 180, 20], [14_000, 200, 9], [15_000, 200, 10], [16_000, 190, 12], [18_000, 200, 12], [20_000, 220, 5], [25_000, 190, 23], [30_000, 210, 25], [35_000, 210, 32], [40_000, 230, 39], [45_000, 280, 28], [50_000, 240, 40], [52_000, 230, 45]],
    curve: [c(500, [12.4, 55.9, 26, 5.7], [6.3, 14.8, 12.5, 5], [18, 11.3, 0, 9]), c(250, [47, 138, 87, 70], [10.7, 22.7, 24.2, 18.4], [15, 11.3, 4, 9]), c(100, [212, 387, 261, 384], [25.5, 39.8, 39.5, 45.6], [17, 11.3, 3, 9])],
    // osservati corretti: la mappa del 1251 (fig. 48) è in chilometri ma porta scritto «statute miles», e la tabella del 6168F ha convertito le miglia. La costa vera di Bikini combacia solo in chilometri; valori della tabella: 32, 122, 550 km² e 10,2, 17,3, 41 km
  },
  {
    id: "zuni", nome: "Redwing Zuni, 1956", kt: 3500, fissione: 0.15, sitoFt: 0, terreno: 1, nubeFt: [79_000, 49_000],
    venti: [[0, 50, 22], [1000, 80, 26], [2000, 70, 25], [3000, 70, 28], [4000, 90, 28], [5000, 90, 24], [6000, 100, 22], [7000, 100, 22], [8000, 100, 22], [9000, 100, 22], [10_000, 100, 23], [12_000, 90, 24], [14_000, 90, 17], [15_000, 100, 15], [16_000, 110, 12], [18_000, 100, 12], [20_000, 140, 12], [25_000, 160, 18], [30_000, 170, 14], [35_000, 220, 29], [40_000, 220, 46], [45_000, 210, 40], [50_000, 240, 29], [51_000, 250, 29], [55_000, 240, 3], [60_000, 80, 17], [65_000, 90, 30], [70_000, 90, 30], [75_000, 90, 40], [80_000, 100, 48], [85_000, 100, 48], [90_000, 100, 48]],
    curve: [c(150, [474, 537, 2239, 2659], [98, 32, 78, 82], [12, 340, 337, 349]), c(100, [2761, 1088, 3619, 4684], [125, 44, 96, 110], [17, 340, 337, 349]), c(50, [6187, 3055, 6660, 10_760], [138, 74, 121, 168], [27, 340, 338, 349]), c(30, [10_950, 5791, 9913, 18_200], [177, 103, 153, 216], [33, 340, 340, 349])],
    // curve osservate solo sottovento all'atollo, da rilievi in mare poco precisi
  },
  {
    id: "bravo", nome: "Castle Bravo, 1954", kt: 15_000, fissione: 2 / 3, sitoFt: 0, terreno: 0.5, nubeFt: [114_000, 55_300],
    venti: [[0, 60, 14], [1000, 70, 20], [2000, 90, 21], [3000, 90, 20], [4000, 90, 16], [5000, 100, 10], [6000, 120, 5], [7000, 310, 5], [8000, 310, 5], [9000, 320, 8], [10_000, 310, 6], [12_000, 310, 12], [14_000, 290, 16], [15_000, 290, 15], [16_000, 290, 15], [18_000, 290, 15], [20_000, 280, 15], [25_000, 260, 22], [30_000, 250, 30], [35_000, 240, 40], [40_000, 230, 40], [45_000, 250, 52], [50_000, 250, 36], [55_000, 200, 18], [57_000, 340, 31]],
    curve: [c(3000, [5373, null, 188, null], [177, null, 31, null], [72, null, 90, null]), c(2000, [13_520, 122, 413, 219], [198, 24, 43, 30], [69, 94, 90, 89]), c(1000, [23_660, 1074, 1798, 2613], [237, 46, 73, 121], [78, 94, 90, 89]), c(500, [40_480, 4113, 5444, 9056], [298, 103, 112, 259], [75, 94, 90, 89]), c(100, [76_320, 41_590, 27_550, 41_620], [559, 445, 268, 597], [90, 94, 92, null])],
    // la curva «osservata» è una ricostruzione del laboratorio NRDL: quasi tutto cadde in mare; venti non misurati sopra 17 km
  },
];
