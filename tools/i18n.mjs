/**
 * Translation at build time. The source is written in Italian; this finds the sentences in the code and,
 * for those that src/data/en/ui.json translates, wraps them in a call that looks them up at run time.
 *   node tools/i18n.mjs          lists the sentences still without a translation
 */
import { readFileSync, readdirSync } from "node:fs";
import { parseAst } from "rolldown/parseAst";

const DICT = "src/data/en/ui.json";
const IGNORE = "tools/i18n-ignore.json";
// long texts with an English file of their own, and files without any text for the reader
const SKIP = /src\/(i18n\.ts|data\/(en\/|encyclopedia|weapons|dossiers|photos|landmask|cities)|components\/sim3d\/(shaders|buildings))/;
const NOT_TEXT = /^(className|d|viewBox|fill|stroke\w*|color|id|type|key|href|src|rel|target|role|transform|style|textAnchor|shapeRendering|size|variant|accept|filter|mask|offset|stopColor|in2?|result|values|mode|xChannelSelector|yChannelSelector|loading|decoding|sizes|name|points|data-\w+|lang|preserveAspectRatio)$/;

/** Text of a JSX node as React sees it. */
const jsx = (s) => {
  const lines = s.split("\n");
  return lines
    .map((l, i) => {
      l = l.replace(/\t/g, " ");
      if (i) l = l.trimStart();
      if (i < lines.length - 1) l = l.trimEnd();
      return l;
    })
    .filter(Boolean)
    .join(" ");
};
const split = (s) => /^(\s*)([\s\S]*?)(\s*)$/.exec(s).slice(1);

/** Every piece of text in a module: { key, kind, … } with the positions needed to replace it. */
export function sentences(code, file) {
  const ast = parseAst(code, { lang: file.endsWith("x") ? "tsx" : "ts" });
  const out = [];
  const walk = (n, parent, field, attr) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach((x) => walk(x, parent, field, attr));
    if (typeof n.type !== "string") return;
    if (/^(Import|ExportAll|TSLiteralType|TSType|TSInterface|TaggedTemplate|TSUnion)/.test(n.type)) return;
    if (n.type === "JSXText") {
      const [a, key, b] = split(jsx(n.value));
      if (key) out.push({ kind: "jsx", key, a, b, start: n.start, end: n.end });
      return;
    }
    if (n.type === "Literal" && typeof n.value === "string") {
      if ((field === "key" && !parent.computed) || field === "source") return;
      const [a, key, b] = split(n.value);
      if (key) out.push({ kind: parent.type === "JSXAttribute" ? "attr" : "str", key, a, b, start: n.start, end: n.end, attr });
      return;
    }
    if (n.type === "TemplateLiteral") {
      if (n.expressions.length === 0) {
        const [a, key, b] = split(n.quasis[0].value.cooked);
        if (key) out.push({ kind: "str", key, a, b, start: n.start, end: n.end, attr });
        return;
      }
      const raw = n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : "")).join("");
      const [a, key, b] = split(raw);
      out.push({ kind: "tpl", key, a, b, start: n.start, end: n.end, expr: n.expressions.map((e) => [e.start, e.end]), attr });
      n.expressions.forEach((e) => walk(e, n, "expressions", attr));
      return;
    }
    const at = n.type === "JSXAttribute" ? String(n.name.name) : attr;
    for (const k of Object.keys(n)) if (k !== "type" && k !== "start" && k !== "end" && k !== "typeAnnotation" && k !== "typeArguments") walk(n[k], n, k, at);
  };
  walk(ast.body, null, "", undefined);
  return out;
}

/** The module with the translatable sentences wrapped, or null if there are none. */
export function wrap(code, file, has) {
  const edits = [];
  for (const s of sentences(code, file)) {
    if (!has(s.key)) continue;
    if (s.kind === "tpl") {
      const lead = JSON.stringify(s.a + s.key + s.b);
      s.expr.forEach(([x], i) => edits.push([i ? s.expr[i - 1][1] : s.start, x, i ? ", " : `__f(${lead}, `]));
      edits.push([s.expr.at(-1)[1], s.end, ")"]);
    } else {
      const call = `__t(${JSON.stringify(s.key)})`;
      const full = s.a || s.b ? `${JSON.stringify(s.a)} + ${call} + ${JSON.stringify(s.b)}` : call;
      edits.push([s.start, s.end, s.kind === "str" ? `(${full})` : `{${full}}`]);
    }
  }
  if (!edits.length) return null;
  edits.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let out = 'import { __t, __f } from "@/i18n";';
  let at = 0;
  for (const [from, to, text] of edits) {
    out += code.slice(at, from) + text;
    at = to;
  }
  return out + code.slice(at);
}

export const dictionary = () => JSON.parse(readFileSync(DICT, "utf8"));

/** Vite plugin. Entries that start with "@" are codes used by the program: only an explicit t() translates them. */
export function i18n() {
  let dict = {};
  return {
    name: "i18n",
    enforce: "pre",
    buildStart() {
      dict = dictionary();
      this.addWatchFile(DICT);
    },
    handleHotUpdate({ file, server }) {
      if (!file.endsWith(DICT)) return;
      dict = dictionary();
      server.moduleGraph.invalidateAll();
      server.ws.send({ type: "full-reload" });
    },
    transform(code, id) {
      const file = id.split("?")[0];
      if (!/\/src\/.*\.tsx?$/.test(file) || SKIP.test(file)) return null;
      const out = wrap(code, file, (k) => Object.hasOwn(dict, k));
      return out ? { code: out, map: null } : null;
    },
  };
}

const PROSE = (s) => /[A-Za-zÀ-ÿ]{2}/.test(s.replace(/\{\d+\}/g, ""));

/** Sentences that are neither translated nor listed as "not text". */
export function missing() {
  const dict = dictionary();
  const ignore = new Set(JSON.parse(readFileSync(IGNORE, "utf8")));
  const out = new Map();
  const files = readdirSync("src", { recursive: true }).map((f) => `src/${f}`).filter((f) => /\.tsx?$/.test(f) && !SKIP.test(f));
  for (const f of files)
    for (const s of sentences(readFileSync(f, "utf8"), f))
      if (PROSE(s.key) && !Object.hasOwn(dict, s.key) && !Object.hasOwn(dict, `@${s.key}`) && !ignore.has(s.key) && (s.kind === "jsx" || !s.attr || !NOT_TEXT.test(s.attr))) out.set(s.key, f);
  return out;
}

if (process.argv[1]?.endsWith("i18n.mjs")) for (const [k, f] of missing()) console.log(`${f}\t${JSON.stringify(k)}`);
