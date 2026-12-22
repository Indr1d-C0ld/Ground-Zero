import "@/styles.css";
import { loadLanguage } from "@/i18n";

// the texts of the chosen language first: the modules read them while they load
loadLanguage()
  .catch(() => undefined)
  .then(() => import("@/start"))
  .then((m) => m.start());

if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () => void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined));
