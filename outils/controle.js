/* NÛR : contrôle avant mise en ligne. Aucune dépendance, aucun accès au réseau.
   Usage : node outils/controle.js [dossier du site] [--base <commit>]
   S'il manque un seul fichier de la liste SHELL de sw.js, la mise à jour ne s'installe pas et un téléphone peut mélanger deux versions.
   Avec --base, vérifie aussi que le numéro de version a changé si l'application a changé. Code de sortie : 0 si tout est en ordre, 1 sinon. */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const args = process.argv.slice(2), ib = args.indexOf("--base"), base = ib >= 0 ? args.splice(ib, 2)[1] : null;
const ROOT = path.resolve(args[0] || path.join(__dirname, ".."));
const errors = [];
const bad = (m) => { if (!errors.includes(m)) errors.push(m); };

/* Tous les fichiers du site, avec leur casse exacte : le serveur distingue les majuscules, pas tous les ordinateurs. */
const files = new Set();
(function walk(dir) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name === "node_modules") continue;
    const p = path.posix.join(dir, e.name);
    if (e.isDirectory()) walk(p); else files.add(p);
  }
})("");
const read = (f) => { if (!files.has(f)) { bad("Fichier manquant : " + f); return ""; } return fs.readFileSync(path.join(ROOT, f), "utf8"); };
function need(ref, from) {
  if (/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref)) return;
  let p = path.posix.join(path.posix.dirname(from), decodeURIComponent(ref.split(/[?#]/)[0]));
  if (p === "." || p.endsWith("/")) p = path.posix.join(p, "index.html");
  if (!files.has(p)) bad("Fichier manquant : " + p + " (cité par " + from + ")");
  else if (!fs.statSync(path.join(ROOT, p)).size) bad("Fichier vide : " + p);
}

/* 1. Liste SHELL et empreintes de sw.js */
const sw = read("sw.js"), app = read("app.js"), index = read("index.html");
const block = (re, what) => { const m = sw.match(re); if (!m) { bad("Introuvable dans sw.js : " + what); return ""; } return m[1]; };
const shell = [...block(/const SHELL = \[([\s\S]*?)\];/, "SHELL").matchAll(/"([^"]+)"/g)].map((m) => m[1]);
if (!shell.length) bad("La liste SHELL de sw.js est vide");
shell.forEach((f, i) => { need(f, "sw.js"); if (shell.indexOf(f) !== i) bad("En double dans SHELL : " + f); });
const sums = [...block(/const SUMS = \{([\s\S]*?)\};/, "SUMS").matchAll(/"([^"]+)":\s*"([0-9a-f]+)"/g)];
if (!sums.length) bad("La liste SUMS de sw.js est vide");
/* Fichiers de langue et numérotation de Ḥafṣ : chargés à la demande, donc hors de SHELL (LANGF dans sw.js) */
["en", "zh", "ar", "ar-f"].forEach((l) => need("i18n-" + l + ".json", "app.js"));
["traduction-en.json", "traduction-zh.json", "tafsir-ar.json", "hafs.json"].forEach((f) => need(f, "app.js"));
for (const [, f, want] of sums) {
  if (!files.has(f)) { bad("Fichier manquant : " + f + " (cité par SUMS dans sw.js)"); continue; }
  const got = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex").slice(0, 16);
  if (got !== want) bad("Empreinte à recalculer dans sw.js pour " + f + " : " + got);
}

/* 2. Fichiers cités par les pages, les styles, le manifeste et le code */
for (const f of files) {
  if (f.startsWith("outils/")) continue;
  const t = /\.(html|css|js|json|webmanifest)$/.test(f) ? read(f) : "";
  if (f.endsWith(".html")) for (const m of t.matchAll(/\b(?:src|href)="([^"]+)"/g)) need(m[1], f);
  if (f.endsWith(".css")) for (const m of t.matchAll(/url\(\s*["']?([^"')]+)/g)) need(m[1], f);
  if (/\.(json|webmanifest)$/.test(f)) {
    try {
      const j = JSON.parse(t);
      if (f.endsWith(".webmanifest")) JSON.stringify(j, (k, v) => { if (k === "src" && typeof v === "string") need(v, f); return v; });
    } catch (e) { bad("Fichier illisible : " + f + " (" + e.message + ")"); }
  }
  if (f.endsWith(".js")) {
    const r = cp.spawnSync(process.execPath, ["--check", path.join(ROOT, f)], { encoding: "utf8" });
    if (r.status !== 0) bad("Erreur d'écriture dans " + f + " : " + (r.stderr.match(/SyntaxError.*/) || [r.stderr.trim()])[0]);
    if (f.includes("/")) continue;
    for (const m of t.matchAll(/["'(]((?:img|tafsir|fonts)\/[\w./-]+\.\w+|(?:logo|icon-[\w-]+|quran|hafs|config|parcours|quotidien|phonetique|traduction-\w+|tafsir-ar|i18n-\w+)\.(?:json|png|svg))["')]/g)) need(m[1], f);
  }
}
/* Les scripts et styles chargés par la page d'accueil doivent aussi être gardés hors ligne. */
for (const m of index.matchAll(/<(?:script[^>]*\bsrc|link[^>]*rel="stylesheet"[^>]*\bhref)="([^":]+)"/g))
  if (!shell.includes("./" + m[1])) bad("Absent de la liste SHELL de sw.js : " + m[1]);

/* Bonnes lectures de NÛR : chaque coquille citée doit exister, une seule fois, dans le texte de l'éditeur */
if (files.has("traduction-fr.json")) {
  const fr = JSON.parse(read("traduction-fr.json")), L = (fr.lectures_nur || {}).versets || {};
  for (const k in L) { const [s, a] = k.split(":"), t = (fr.suras[s] || [])[a - 1] || "";
    for (const [faux, juste] of L[k]) if (t.split(faux).length !== 2 || !juste || juste === faux) bad("Bonne lecture à revoir en " + k + " : « " + faux + " » (si l'éditeur a corrigé, la retirer de lectures_nur)"); }
}

/* 3. Un seul numéro de version partout */
const va = (app.match(/var VERSION = "([\d.]+)"/) || [])[1], vs = (sw.match(/const VERSION = "nur-v([\d.]+)"/) || [])[1];
if (!va || !vs) bad("Numéro de version introuvable dans app.js ou sw.js");
else if (va !== vs) bad("Numéros de version différents : app.js " + va + ", sw.js " + vs);
if (va && files.has("LISEZ-MOI.md") && !read("LISEZ-MOI.md").includes("**" + va + "**")) bad("La version " + va + " n'est pas décrite dans LISEZ-MOI.md");
if (base) {
  const git = (...a) => cp.execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 1 << 28 });
  const changed = git("diff", "--name-only", base, "--", ".").split("\n").filter((f) => f && !/^(\.|outils\/|decouvrir\/|.*\.(md|txt)$)/.test(f));
  const before = (git("show", base + ":sw.js").match(/nur-v([\d.]+)/) || [])[1];
  if (changed.length && before === vs) bad("L'application a changé (" + changed.slice(0, 5).join(", ") + ") mais la version est restée " + vs);
}

/* 4. Ce qui arrive à échéance : un avertissement dix-huit mois avant, sans bloquer la mise en ligne */
{
  const w = {}; new Function("window", read("hegire.js"))(w);
  const an = 365.25 * 864e5, dates = [["la table du calendrier musulman (outils/hegire.py la prolonge)", w.NurHegire.FIN * 864e5], ["les dates officielles Umm al-Qourâ (reprendre la table publiée depuis)", w.NurHegire.OFFICIEL * 864e5], ["le modèle magnétique WMM de prayer.js (nouvelle édition tous les cinq ans)", Date.UTC(2030, 0, 1)]];
  for (const [nom, fin] of dates) if (fin - Date.now() < 1.5 * an) console.log((process.env.GITHUB_ACTIONS ? "::warning::" : "À prévoir : ") + "échéance le " + new Date(fin).toISOString().slice(0, 10) + " pour " + nom);
}

if (errors.length) {
  console.error("NÛR " + (va || "?") + " : " + errors.length + " problème(s), à corriger avant la mise en ligne.");
  errors.forEach((e) => console.error((process.env.GITHUB_ACTIONS ? "::error::" : "- ") + e));
  process.exit(1);
}
console.log("NÛR " + va + " : tout est en ordre (" + files.size + " fichiers, dont " + shell.length + " gardés hors ligne).");
