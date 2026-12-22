/**
 * The English page. Social networks and messengers read the head of the page and run no script, so /en/ is a file of
 * its own: the Italian index.html with title, description, addresses and picture of the preview in English.
 * The program behind it is the same. The build stops if a sentence of index.html has changed and is no longer found.
 */
const PAIRS = [
  ['<html lang="it">', '<html lang="en">'],
  ["Osservatorio educativo sugli effetti di una detonazione nucleare: simulazione, archivio storico, enciclopedia.", "Educational observatory on the effects of a nuclear detonation: simulation, historical archive, encyclopedia."],
  ['property="og:locale" content="it_IT"', 'property="og:locale" content="en_GB"'],
  ['property="og:locale:alternate" content="en_GB"', 'property="og:locale:alternate" content="it_IT"'],
  ["Ground Zero: gli effetti delle armi nucleari", "Ground Zero: the effects of nuclear weapons"],
  ["Simulatore su mappa e in 3D, lezioni, enciclopedia e archivio, con le fonti dichiarate. Stime educative, non previsioni.", "Simulator on a map and in 3D, lessons, encyclopedia and archive, with sources stated. Educational estimates, not predictions."],
  ["Il fungo di Castle Bravo nella scena 3D del simulatore", "The mushroom cloud of Castle Bravo in the 3D scene of the simulator"],
  ["og.jpg", "og-en.jpg"],
  ["Ground Zero è un simulatore interattivo e ha bisogno di JavaScript.", "Ground Zero is an interactive simulator and needs JavaScript."],
];
const ADDRESSES = [/(rel="canonical" href="[^"]*)(")/, /(property="og:url" content="[^"]*)(")/];

export function englishPage(html) {
  const swap = (text, from, to) => {
    if (text.split(from).length !== 2) throw new Error(`pagina inglese: attesa una volta sola in index.html: ${from}`);
    return text.replace(from, () => to);
  };
  let out = html;
  for (const [it, en] of PAIRS) out = swap(out, it, en);
  for (const re of ADDRESSES) out = swap(out, out.match(re)?.[0] ?? String(re), (out.match(re) ?? []).slice(1).join("en/"));
  return out;
}
