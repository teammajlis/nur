/* NÛR — service worker : fonctionnement hors ligne (cache de l'application, du texte et de la police). */
const VERSION = "nur-v2.28.0";
const SHELL = [
  "./", "./index.html", "./styles.css", "./app.js", "./prayer.js", "./hegire.js", "./translit.js", "./contenus.js", "./chemin.js", "./transfert.js", "./durer.js", "./mentions.js", "./garde.js", "./veille.js", "./coran.js", "./profils.js", "./prieres.js", "./profils.css", "./feuille.css", "./passage.html", "./passage.js", "./presence.js", "./seuil.js", "./seuil.css", "./fonts/kufam.woff2", "./fonts/kufam-ext.woff2", "./fonts/kufam-ar.woff2", "./fonts/manrope.woff2", "./fonts/manrope-ext.woff2", "./manifest.webmanifest",
  "./tafsir/index.json", "./tafsir/01.json", "./tafsir/02.json", "./tafsir/03.json", "./tafsir/04.json", "./tafsir/05.json", "./tafsir/06.json", "./tafsir/07.json", "./tafsir/08.json", "./tafsir/09.json", "./tafsir/10.json", "./tafsir/11.json", "./tafsir/12.json", "./tafsir/hegire.json",
  "./quran.json", "./phonetique.json", "./parcours.json", "./chemin.json", "./quotidien.json", "./voix.json", "./config.json", "./traduction-fr.json", "./KFGQPC-Warsh-Uthmanic.ttf", "./icon-192.png", "./logo.svg", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png", "./img/ill-calendrier.svg", "./img/ill-cartes.svg", "./img/ill-dhikr.svg", "./img/ill-ecoles.svg", "./img/ill-enfant.svg", "./img/ill-femme.svg", "./img/ill-jeune.svg", "./img/ill-kaaba.svg", "./img/ill-lanterne.svg", "./img/ill-mediter.svg", "./img/ill-nouveau.svg", "./img/ill-parcours.svg", "./img/ill-quran.svg", "./img/ill-tafsir.svg", "./img/ill-tidjaniya.svg", "./img/ill-wudu.svg", "./img/ill-zakat.svg", "./img/transfert.svg"
];
/* Mise à jour légère : les fichiers lourds qui ne changent pas (texte du Coran, police, icônes) sont repris du cache précédent
   au lieu d'être retéléchargés ; les fichiers de langue déjà utilisés sur l'appareil sont rafraîchis. */
const KEEP = /\/(quran\.json|KFGQPC-Warsh-Uthmanic\.ttf|icon-[^/]*\.png|apple-touch-icon\.png)$/;
/* v2.19.2 : empreinte (16 premiers caractères du SHA-256) des fichiers repris. Une copie qui ne correspond pas est retéléchargée :
   sans cela, une correction du texte du Coran n'atteindrait jamais les téléphones déjà installés. À recalculer si l'un de ces fichiers change. */
const SUMS = { "quran.json": "129387c1bdf365d6", "KFGQPC-Warsh-Uthmanic.ttf": "e6347a1b4cf0ca32", "icon-192.png": "d6055c1573903810", "icon-512.png": "08bb4f945b1ae79d", "icon-maskable-512.png": "930d07b51dade438", "apple-touch-icon.png": "639448132dbd68f6" };
async function same(res, path) {
  const want = SUMS[path.split("/").pop()]; if (!want) return false;
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", await res.clone().arrayBuffer()));
  return [...d.slice(0, 8)].map((x) => x.toString(16).padStart(2, "0")).join("") === want;
}
/* Le cache est commun à toute l'adresse (teammajlis.github.io) : NÛR ne lit et n'efface que les siens. */
const MINE = /^nur-v/;
const LANGF = /\/(i18n-(en|zh|ar|ar-f)\.json|traduction-(en|zh)\.json|tafsir-ar\.json|hafs\.json)$/;
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const deja = await caches.has(VERSION), c = await caches.open(VERSION), old = (await caches.keys()).filter((k) => k !== VERSION && MINE.test(k));
    const extra = [];
    for (const k of old) for (const r of await (await caches.open(k)).keys()) if (LANGF.test(new URL(r.url).pathname)) extra.push(r.url);
    await Promise.all(SHELL.map(async (u) => {
      const abs = new URL(u, self.registration.scope).href;
      if (KEEP.test(new URL(abs).pathname)) { for (const k of old) { const hit = await (await caches.open(k)).match(abs); if (hit && await same(hit, new URL(abs).pathname)) return c.put(abs, hit); } }
      return c.add(new Request(u, { cache: "no-cache" }));
    }));
    /* v2.24.0 : pendant une mise en ligne, le serveur peut encore donner l'ancienne application. L'installation échoue alors sans rien toucher, et reprend à la visite suivante. */
    const app = await (await c.match(new URL("./app.js", self.registration.scope).href)).text();
    if (!app.includes('var VERSION = "' + VERSION.slice(5) + '"')) { if (!deja) await caches.delete(VERSION); throw new Error("version en cours de mise en ligne"); }
    await Promise.all([...new Set(extra)].map((u) => c.add(new Request(u, { cache: "no-cache" })).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && MINE.test(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
/* Fichiers lourds et stables (texte du Coran, police, icônes) : lus dans le cache.
   v2.11 : application et contenus servis aussitôt depuis le cache, puis rafraîchis en arrière-plan (plus d'attente du réseau au lancement).
   v2.20.5 : ce rafraîchissement est silencieux. L'étiquette (ETag) d'un fichier change à chaque dépôt sur le serveur, même à contenu égal :
   elle ne dit pas qu'une nouvelle version existe. Seul le numéro de version décide du bandeau (message « nur-version », voir app.js). */
/* v2.24.0 : les fichiers d'une version ne sont plus redemandés au serveur à chaque ouverture (une soixantaine de requêtes, données et batterie), et une version
   ne peut plus se mélanger à la suivante. Seuls config.json, que l'on peut régler sans nouvelle version, et les pages hors de la liste sont encore rafraîchis. */
const FIXE = new Set(SHELL.filter((u) => u !== "./config.json").map((u) => new URL(u, self.registration.scope).pathname));
const STABLE = /\/(quran\.json|KFGQPC-Warsh-Uthmanic\.ttf|icon-[^/]*\.png|apple-touch-icon\.png)$/;
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;
  if (STABLE.test(url.pathname)) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); } return res; })));
    return;
  }
  const nav = req.mode === "navigate";
  const key = nav ? new Request(url.origin + url.pathname) : req;
  const fresh = () => fetch(nav ? url.origin + url.pathname : req, { cache: "no-cache", credentials: "same-origin" });
  e.respondWith((async () => {
    const hit = (await (await caches.open(VERSION)).match(key, { ignoreSearch: true })) || (await caches.match(key, { ignoreSearch: true }));
    if (hit) {
      if (!FIXE.has(url.pathname) && !LANGF.test(url.pathname)) e.waitUntil(fresh().then(async (res) => {
        if (!res || !res.ok || res.type === "opaque") return;
        await (await caches.open(VERSION)).put(key, res);
      }).catch(() => {}));
      return hit;
    }
    try {
      const res = await fresh();
      if (res && res.ok) { const cp = res.clone(); caches.open(VERSION).then((c) => c.put(key, cp)); }
      return res;
    } catch (err) {
      return (nav && (await caches.match("./index.html"))) || Response.error();
    }
  })());
});
self.addEventListener("message", (e) => {
  if (e.data === "skipWaiting") self.skipWaiting();
  if (e.data === "nur-version" && e.source) e.source.postMessage({ type: "nur-version", version: VERSION });
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./#/priere";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    for (const c of cs) if ("focus" in c) { c.navigate && c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
