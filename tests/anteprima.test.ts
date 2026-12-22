/** Anteprima dei link: chi la mostra legge solo la testata della pagina, senza eseguire il programma. */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { englishPage } from "../tools/pagina-inglese.mjs";

const SITE = "https://esempio.test/gz/";
const it = readFileSync("index.html", "utf8").replaceAll("%VITE_SITE_URL%", SITE);
const en = englishPage(it);
const meta = (html: string, name: string) => html.match(new RegExp(`(?:name|property)="${name}" content="([^"]*)"`))?.[1];
const link = (html: string, rel: string) => html.match(new RegExp(`rel="${rel}" href="([^"]*)"`))?.[1];

describe("anteprima dei link", () => {
  test("la pagina inglese si presenta in inglese, con un indirizzo suo", () => {
    assert.match(en, /<html lang="en">/);
    assert.equal(meta(en, "og:locale"), "en_GB");
    assert.equal(meta(en, "og:url"), `${SITE}en/`);
    assert.equal(link(en, "canonical"), `${SITE}en/`);
    for (const m of ["description", "og:title", "og:description", "og:image", "og:image:alt"]) assert.notEqual(meta(en, m), meta(it, m), m);
    assert.doesNotMatch(en, /\b(effetti|armi|fungo|della|nella|bisogno|stime)\b/i);
  });
  test("quella italiana resta in italiano; ognuna indica l'altra", () => {
    assert.equal(meta(it, "og:url"), SITE);
    assert.equal(link(it, "canonical"), SITE);
    for (const page of [it, en]) {
      assert.ok(page.includes(`hreflang="it" href="${SITE}"`));
      assert.ok(page.includes(`hreflang="en" href="${SITE}en/"`));
    }
  });
  test("le due immagini esistono", () => {
    for (const page of [it, en]) assert.ok(existsSync(`public/${meta(page, "og:image")!.slice(SITE.length)}`));
  });
  test("una frase cambiata nella pagina italiana ferma la compilazione", () => {
    assert.throws(() => englishPage(it.replace("gli effetti delle armi nucleari", "altro titolo")), /pagina inglese/);
  });
});
