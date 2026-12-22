import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { i18n } from "./tools/i18n.mjs";

/** Gives the service worker the list of files that make the app work without a network. */
const offline = (): Plugin => {
  let out = "dist";
  return {
    name: "offline-list",
    apply: "build",
    configResolved: (c) => void (out = c.build.outDir),
    closeBundle() {
      const files = readdirSync(`${out}/assets`)
        // fonts for alphabets the site does not use stay on the server
        .filter((f) => !/(cyrillic|greek|vietnamese)/.test(f))
        .map((f) => `assets/${f}`);
      const version = createHash("sha256").update(files.join()).update(readFileSync(`${out}/index.html`)).digest("hex").slice(0, 12);
      const sw = readFileSync("public/sw.js", "utf8").replace("__VERSION__", version).replace("self.__PRECACHE__ || []", JSON.stringify(files));
      writeFileSync(`${out}/sw.js`, sw);
    },
  };
};

export default defineConfig({
  // Sub-path when hosted under another site, e.g. GZ_BASE=/ground-zero/ (see deploy/pubblica.sh).
  base: process.env.GZ_BASE ?? "/",
  plugins: [i18n(), react(), tailwindcss(), offline()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { chunkSizeWarningLimit: 4000 },
});
