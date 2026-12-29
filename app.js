/* NÛR — application installable (PWA). Aucun traceur, aucune publicité, aucune donnée envoyée à un serveur.
 * Toutes les données de l'utilisateur restent sur son appareil (stockage local). */
(function () {
  "use strict";
  var P = window.NurPrayer;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var VERSION = "2.21.0";
  var KEY = "nur:v1", KEY2 = "nur:v2";
  var TF = window.NurTransfert, tfReady = false;

  /* ------------------------------------------------------------ état persistant */
  function DEF() {
    return {
      settings: { method: "MWL", theme: "dark", look: 20, fs: 1, hijriOffset: 0, loc: null, offsets: {}, dhuhrMin: 0, customFajr: 18, customIsha: 17, pin: null, notif: false, layers: { phon: true, fr: true }, speed: 1, prayerTrack: false, dose: 5, lecture: "debutant" },
      last: null, bookmarks: [], hifz: {}, journal: [], gratitudes: [], intentions: [], stars: 0, kidStars: 0,
      tidj: { items: [], log: {} },
      days: {}, pts: { pratique: 0, prieres: 0 }, khatm: { read: {}, since: null },
      parcours: { lecons: {}, quiz: {}, opened: null, declared: {}, base: 0 }, temps: 0
    };
  }
  function merge(d, r) {
    for (var k in r) {
      if (r[k] && typeof r[k] === "object" && !Array.isArray(r[k]) && d[k] && typeof d[k] === "object" && !Array.isArray(d[k])) merge(d[k], r[k]);
      else d[k] = r[k];
    }
    return d;
  }
  /* ------------------------------------------------------------ profils (cinq au plus par appareil) */
  /* Chaque profil a ses propres données. Le code parental est commun à l'appareil. */
  var MAXP = 5;
  function loadStore() {
    var st = null, old = null;
    try { st = JSON.parse(localStorage.getItem(KEY2)); } catch (e) { st = null; }
    if (st && st.profiles && st.data) return st;
    try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e2) { old = null; }
    if (old) {
      var d = merge(DEF(), old), pin = d.settings.pin || null; d.settings.pin = null;
      return { v: 2, active: "p1", profiles: [{ id: "p1", nom: "", type: "adulte", age: null, cree: Date.now() }], data: { p1: d }, pin: pin, onboarded: true };
    }
    return { v: 2, active: null, profiles: [], data: {}, pin: null, onboarded: false };
  }
  var STORE = loadStore();
  /* v2.20 : l'apparence Astrolabe s'ouvre en nuit lapis. « Clair » était la valeur posée d'office sur tous les profils : elle passe une seule fois à « Sombre »,
     avec un mot d'explication sur l'accueil ; le choix fait ensuite dans les réglages est toujours gardé. Rien d'autre n'est modifié dans les données. */
  function curData() {
    var o = STORE.active && STORE.data[STORE.active]; if (!o) return DEF();
    var d = merge(DEF(), o);
    var os = o.settings || {};
    if (!os.look) { d.settings.look = 20; if (!os.theme || os.theme === "light") d.settings.theme = "dark"; if (STORE.onboarded) d.settings.lookNote = 1; }
    return d;
  }
  var S = curData(), lastRaw = null;
  try { lastRaw = localStorage.getItem(KEY2); } catch (e) {}
  function save() {
    try { if (STORE.active) STORE.data[STORE.active] = S; var raw = JSON.stringify(STORE); localStorage.setItem(KEY2, raw); lastRaw = raw; }
    catch (e) { toast("Enregistrement local impossible (stockage plein ou désactivé)."); }
  }
  /* v2.19.1 : NÛR ouverte à la fois dans le navigateur et depuis l'icône : chaque fenêtre reprend ce que l'autre vient d'enregistrer au lieu de l'écraser */
  function syncStore() {
    var raw = null; try { raw = localStorage.getItem(KEY2); } catch (e) { return; }
    if (raw === lastRaw) return;
    var f = document.activeElement; if (raw !== null && f && /^(INPUT|TEXTAREA)$/.test(f.tagName) && !/^(checkbox|radio|range|file)$/.test(f.type) && f.value) return; // une saisie en cours n'est pas perdue
    lastRaw = raw; STORE = loadStore(); S = curData(); OPT = null; TABCACHE = {}; applyTheme(); applyLang(); scheduleNotifs(); render();
  }
  function toast(msg) { var t = $("#toast"); t.textContent = typeof tr === "function" ? tr(msg) : msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("show"); }, 2600); }
  var TYPES = { homme: "Homme", femme: "Femme", garcon: "Enfant (garçon)", fille: "Enfant (fille)", adulte: "Adulte" };
  function prof() { for (var i = 0; i < STORE.profiles.length; i++) if (STORE.profiles[i].id === STORE.active) return STORE.profiles[i]; return null; }
  function isChild(p) { p = p || prof(); return !!p && (p.type === "garcon" || p.type === "fille"); }
  function addProfile(o) {
    var id = "p" + Date.now().toString(36), d = DEF(), cur = STORE.active ? S.settings : null;
    if (cur) { d.settings.loc = cur.loc; d.settings.method = cur.method; d.settings.offsets = cur.offsets; d.settings.hijriOffset = cur.hijriOffset; d.settings.theme = cur.theme; d.settings.look = 20; d.settings.customFajr = cur.customFajr; d.settings.customIsha = cur.customIsha; }
    STORE.profiles.push({ id: id, nom: o.nom || "", type: o.type || "adulte", age: o.age || null, cree: Date.now() });
    STORE.data[id] = d;
    return id;
  }
  /* v2.20.2 : « Tout effacer » efface aussi les récitations téléchargées, leur liste, les notifications affichées et la mémoire de navigation */
  async function wipeAll() {
    plStop(); recOff(); clearTimeout(preT); notifTimers.forEach(clearTimeout); notifTimers = [];
    [localStorage, sessionStorage].forEach(function (st) { Object.keys(st).forEach(function (k) { if (/^nur[:-]/.test(k) || k === KEY || k === KEY2) st.removeItem(k); }); });
    Object.keys(RECS).forEach(function (k) { URL.revokeObjectURL(RECS[k]); delete RECS[k]; });
    TABCACHE = {}; OPT = null; parentOK = 0; NAV.stack = []; NAV.mem = {}; prevHash = "#/bienvenue";
    STORE = loadStore(); S = curData(); lastRaw = null;
    try { await caches.delete(AUDC); } catch (e) {}
    try { var rg = await navigator.serviceWorker.getRegistration(); if (rg) (await rg.getNotifications()).forEach(function (n) { n.close(); }); } catch (e) {}
  }
  function switchProfile(id) {
    if (STORE.active) STORE.data[STORE.active] = S;
    STORE.active = id; S = curData(); parentOK = 0; OPT = null; TABCACHE = {}; save(); applyTheme(); if (typeof applyLang === "function") applyLang(); scheduleNotifs();
  }
  /* Code parental : demandé pour sortir d'un profil enfant, ouvrir ses réglages ou déclarer son palier. */
  var parentOK = 0;
  function askPin(msg) {
    if (!STORE.pin) return Promise.resolve(true);
    /* v2.20.2 : après cinq codes faux, une attente qui double à chaque nouvel échec (de 1 à 15 minutes) ; elle survit à la fermeture de l'application */
    if (STORE.pinWait && Date.now() < STORE.pinWait && STORE.pinWait - Date.now() <= 9e5) { toast("Trop d'essais : patiente quelques minutes avant de recommencer."); return Promise.resolve(false); }
    return ask({ title: msg || "Code parental", input: true, yes: "Valider" }).then(function (c) {
      if (c == null || c === "") return false;
      return pinHash(c).then(function (h) {
        if (h === STORE.pin) { if (STORE.pinBad) { STORE.pinBad = 0; STORE.pinWait = 0; save(); } return true; }
        STORE.pinBad = (STORE.pinBad || 0) + 1; if (STORE.pinBad >= 5) STORE.pinWait = Date.now() + Math.min(15, Math.pow(2, STORE.pinBad - 5)) * 6e4;
        save(); toast("Code incorrect."); return false;
      });
    });
  }
  /* v2.11 : fenêtres intégrées à NÛR à la place des boîtes du navigateur (confirmation, code parental) */
  function ask(o) {
    return new Promise(function (res) {
      var old = document.getElementById("nurAsk"); if (old) old.remove();
      var w = document.createElement("div"); w.className = "mwrap askw"; w.id = "nurAsk";
      w.innerHTML = '<div class="msheet ask" role="alertdialog" aria-modal="true" aria-labelledby="askT"' + (o.text ? ' aria-describedby="askD"' : '') + '><h3 id="askT">' + esc(o.title) + '</h3>' + (o.text ? '<p id="askD">' + esc(o.text) + '</p>' : '') +
        (o.input ? '<input id="askI" type="password" inputmode="numeric" autocomplete="off" aria-labelledby="askT">' : '') +
        '<div class="askb"><button type="button" class="btn alt" id="askN">' + esc(o.no || "Annuler") + '</button><button type="button" class="btn' + (o.danger ? ' askd' : '') + '" id="askY">' + esc(o.yes || "Confirmer") + '</button></div></div>';
      document.body.appendChild(w); i18n(w);
      var prev = document.activeElement, inp = $("#askI", w), yes = $("#askY", w), no = $("#askN", w), over = false;
      function done(v) {
        if (over) return; over = true; document.removeEventListener("keydown", key, true);
        w.classList.add("out"); setTimeout(function () { w.remove(); }, 200);
        try { if (prev && prev.focus) prev.focus({ preventScroll: true }); } catch (e) {}
        res(v);
      }
      function ok() { done(o.input ? inp.value : true); }
      function ko() { done(o.input ? null : false); }
      function key(e) {
        if (e.key === "Escape") { e.preventDefault(); ko(); }
        else if (e.key === "Enter" && e.target !== no) { e.preventDefault(); ok(); }
        else if (e.key === "Tab") { var f = [inp, no, yes].filter(Boolean), k = f.indexOf(document.activeElement); e.preventDefault(); f[(k + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
      }
      document.addEventListener("keydown", key, true);
      yes.onclick = ok; no.onclick = ko; w.addEventListener("click", function (e) { if (e.target === w) ko(); });
      setTimeout(function () { (inp || (o.danger ? no : yes)).focus({ preventScroll: true }); }, 60);
    });
  }
  function askOk(text) { return ask({ title: text, yes: /Supprimer|Effacer/.test(text) ? (/Supprimer/.test(text) ? "Supprimer" : "Effacer") : "Confirmer", danger: /Supprimer|Effacer|zéro/.test(text) }); }
  /* v2.20.2 : l'espace enfant ouvert depuis un profil adulte se quitte avec le code, quel que soit le chemin (onglet, retour du téléphone, adresse) */
  function kidZone(v) { try { if (v === undefined) return sessionStorage.getItem("nur:enfant") === "1"; if (v) sessionStorage.setItem("nur:enfant", "1"); else sessionStorage.removeItem("nur:enfant"); } catch (e) {} return false; }
  function guardParent(fn) {
    if (!(isChild() && STORE.pin && Date.now() > parentOK)) return fn();
    return askPin("Code parental (page réservée à l'adulte)").then(function (ok) {
      if (ok) { parentOK = Date.now() + 5 * 60000; return fn(); }
      return { title: "Réservé à l'adulte", html: '<div class="callout">Cette page est réservée à l\'adulte responsable du profil.</div><p><a class="btn" href="#/">Retour à l\'accueil</a></p>', back: "#/" };
    });
  }

  /* ------------------------------------------------------------ points, objectifs du jour, khatm */
  /* Barème validé : leçon 10, quiz 30, pratique quotidienne plafonnée à 15, prière déclarée 2 (10 par jour). */
  var PTS = { lecture: 5, verset: 3, dhikr: 4, hadith: 3 }, CAP = 15, PRI = 2;
  var OBJ = [["lecture", "Lecture du jour"], ["verset", "Verset du jour"], ["dhikr", "Dhikr du jour"], ["hadith", "Hadith du jour"]];
  function today() { return dayKey(ymd(Date.now(), loc().tz)); }
  function dayIndex() { var t = ymd(Date.now(), loc().tz); return Math.floor(Date.UTC(t.y, t.m - 1, t.d) / 864e5); }
  function dayRec(k) { k = k || today(); if (!S.days[k]) S.days[k] = { f: {}, pr: {}, p: 0 }; return S.days[k]; }
  function pruneDays() { var ks = Object.keys(S.days).sort(); while (ks.length > 60) delete S.days[ks.shift()]; }
  /* v2.19.1 : l'espace enfant ajoutait son compte à cette liste de dates et l'abîmait ; elle est réparée ici, et l'enfant a son propre compteur (kidStars) */
  function stars() {
    if (!Array.isArray(S.stars)) {
      var L = typeof S.stars === "string" ? S.stars.match(/\d{4}-\d{2}-\d{2}/g) || [] : [];
      Object.keys(S.days).forEach(function (k) { if (Object.keys(S.days[k].f || {}).length && L.indexOf(k) < 0) L.push(k); });
      S.stars = L.sort();
    }
    return S.stars;
  }
  function addStar() { var L = stars(), k = today(); if (L.indexOf(k) < 0) L.push(k); }
  function award(kind) {
    var d = dayRec(); if (d.f[kind]) return 0;
    var add = Math.max(0, Math.min(PTS[kind] || 0, CAP - d.p));
    d.f[kind] = 1; d.p += add; S.pts.pratique = (S.pts.pratique || 0) + add; addStar(); pruneDays(); save();
    return add;
  }
  function togglePrayer(k, dk) {
    var d = dayRec(dk);
    if (d.pr[k]) { delete d.pr[k]; S.pts.prieres = Math.max(0, (S.pts.prieres || 0) - PRI); }
    else { d.pr[k] = 1; S.pts.prieres = (S.pts.prieres || 0) + PRI; }
    save();
  }
  
  function weekHTML() {
    var L = loc(), t0 = ymd(Date.now(), L.tz), out = '<div class="week" aria-label="Régularité des sept derniers jours">';
    for (var i = 6; i >= 0; i--) {
      var o = addDays(t0, -i), k = dayKey(o), on = S.days[k] && S.days[k].p > 0;
      var lab = new Intl.DateTimeFormat(UIL(), { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(o.y, o.m - 1, o.d))).replace(".", "");
      out += '<span class="' + (on ? "on" : "") + (i === 0 ? " today" : "") + '" title="' + k + (on ? " : pratique faite" : "") + '">' + esc(lab) + '</span>';
    }
    return out + '</div>';
  }
  function kRead(sn) { return S.khatm.read[sn] || []; }
  function kMark(sn, a, on) {
    var m = S.khatm.read[sn] || [], i = m.indexOf(a);
    if (on === undefined) on = i < 0;
    if (on && i < 0) m.push(a);
    if (!on && i >= 0) m.splice(i, 1);
    S.khatm.read[sn] = m; if (!S.khatm.since) S.khatm.since = today();
    if (on && i < 0) { var d = dayRec(); d.lu = (d.lu || 0) + 1; }
  }
  /* Les versets marqués comme lus dans « Réciter » valident la lecture du jour une fois la dose atteinte. */
  function creditReading() {
    var d = dayRec(), dose = S.settings.dose || 5;
    if (d.f.lecture || (d.lu || 0) < dose) return;
    var p = award("lecture"); toast(p ? "Lecture du jour validée : +" + p + " points" : "Lecture du jour validée.");
  }
  function readingLine() {
    var d = dayRec(), dose = S.settings.dose || 5, n = Math.min(d.lu || 0, dose);
    return '<p class="ptsline"><strong>Lecture du jour</strong> : ' + (d.f.lecture ? 'validée aujourd\'hui (+' + PTS.lecture + ' points).' : n + ' / ' + dose + ' versets marqués « lu » aujourd\'hui ; à ' + dose + ', +' + PTS.lecture + ' points.') + '</p>';
  }
  function kStats(q) {
    var v = 0, su = 0, tot = 0;
    q.suras.forEach(function (s) { var n = kRead(s.n).length; tot += s.v.length; v += Math.min(n, s.v.length); if (n >= s.v.length) su++; });
    return { v: v, s: su, tot: tot, pct: tot ? Math.floor(1000 * v / tot) / 10 : 0 };
  }
  /* Ordre de la lecture du jour : « débutant » commence par Al-Fâtiha et les sourates courtes. */
  function kOrder(q) {
    var o = [], n;
    if ((S.settings.lecture || "debutant") === "debutant") { o.push(1); for (n = 114; n >= 99; n--) o.push(n); for (n = 2; n <= 98; n++) o.push(n); }
    else for (n = 1; n <= 114; n++) o.push(n);
    return o;
  }
  function kNext(q, n) {
    var order = kOrder(q), out = [];
    for (var i = 0; i < order.length; i++) {
      var s = q.byN[order[i]], rd = kRead(s.n);
      if (rd.length >= s.v.length) continue;
      for (var j = 0; j < s.v.length && out.length < n; j++) if (rd.indexOf(s.v[j][0]) < 0) out.push({ s: s, a: s.v[j][0], t: s.v[j][1], i: j });
      if (out.length) break;
    }
    return out;
  }
  function dailyVerse(q) {
    var pool = versePool(q), idx = dayIndex() % pool.length;
    return { sn: pool[idx][0], a: pool[idx][1] };
  }
  function phonOf(opt, sn, a, q) {
    var s = q.byN[sn], ph = opt && opt.phon && opt.phon.suras && opt.phon.suras[sn], i;
    if (!s) return null;
    for (i = 0; i < s.v.length; i++) if (s.v[i][0] === a) {
      if (ph && ph[i] && ph[i][0]) return ph[i][0];
      return window.NUR_PHON ? window.NUR_PHON(s.v[i][1], sn, a) : null;
    }
    return null;
  }
  function basmalaHTML(q, sn) {
    if (sn === 9) return "";
    var p = phonOn() && window.NUR_PHON ? window.NUR_PHON(q.basmala, 0, 0) : "";
    return '<div class="basmala">' + esc(q.basmala) + '</div>' + (p ? '<div class="ph basmalaPh" lang="ar-Latn">' + esc(p) + '</div>' : '');
  }
  function phonOn() { return !S.settings.layers || S.settings.layers.phon !== false; }
  function phonLine(sn, a, q) { var o = ""; if (phonOn()) { var p = phonOf(OPT, sn, a, q); if (p) o = '<div class="ph" lang="ar-Latn">' + esc(p) + '</div>'; } return o + (typeof frLine === "function" ? frLine(sn, a, q) : ""); }
  function arSeulHTML() { return '<div class="laychk"><label class="chk"><input type="checkbox" class="lyp"' + (phonOn() ? " checked" : "") + '> Phonétique</label><label class="chk"><input type="checkbox" class="lyf"' + (frOn() ? " checked" : "") + '> ' + (LK() === "fr" ? "Français" : (LK() === "ar" ? "Tafsir" : "Traduction")) + '</label></div>'; }
  function bindArSeul(r) {
    $$(".lyp", r).forEach(function (c) { c.onchange = function () { S.settings.layers = S.settings.layers || {}; S.settings.layers.phon = c.checked; save(); NAV.verse = verseTop($("#main")); render(); }; });
    $$(".lyf", r).forEach(function (c) { c.onchange = function () { S.settings.layers = S.settings.layers || {}; S.settings.layers.fr = c.checked; save(); NAV.verse = verseTop($("#main")); render(); }; });
  }
  var NOTE_PHON = 'Phonétique : aide à la lecture produite automatiquement à partir du texte Warsh, avec la forme de pause en fin de verset. Elle ne remplace pas l\'écoute d\'un enseignant.';

  /* ------------------------------------------------------------ parcours : paliers, étapes, leçons, quiz */
  function bareme(opt) { return (opt.parcours && opt.parcours.bareme) || { lecon: 10, quiz: 30, quiz_seuil: 80 }; }
  function paliers(opt) { return (opt.parcours && opt.parcours.paliers) || []; }
  function palById(opt, id) { var P = paliers(opt); for (var i = 0; i < P.length; i++) if (P[i].id === id) return P[i]; return null; }
  function curPalier(opt) { var P = paliers(opt); for (var i = 0; i < P.length; i++) if (!S.parcours.declared[P[i].id]) return P[i]; return P[P.length - 1] || null; }
  function etapeState(pid, et) {
    var done = 0; et.lecons.forEach(function (x, i) { if (S.parcours.lecons[pid + "." + et.n + "." + (i + 1)]) done++; });
    var qz = S.parcours.quiz[pid + "." + et.n];
    return { lec: done, tot: et.lecons.length, quiz: !!(qz && qz.ok), best: qz ? qz.best : null, complete: done === et.lecons.length && !!(qz && qz.ok) };
  }
  function etapeOpen() { return true; }
  function etapeConseil(pal, n) {
    if (n <= 1) return true;
    for (var i = 0; i < pal.etapes.length; i++) if (pal.etapes[i].n === n - 1) return etapeState(pal.id, pal.etapes[i]).complete;
    return false;
  }
  function lessonPts(opt) {
    var B = bareme(opt), qz = 0;
    Object.keys(S.parcours.quiz).forEach(function (k) { if (S.parcours.quiz[k].ok) qz++; });
    return Object.keys(S.parcours.lecons).length * B.lecon + qz * B.quiz;
  }
  function totalPts(opt) { return (S.pts.pratique || 0) + (S.pts.prieres || 0) + lessonPts(opt); }
  function palierPts(opt) { return Math.max(0, totalPts(opt) - (S.parcours.base || 0)); }
  function parcoursNow(opt) {
    var pal = curPalier(opt); if (!pal) return null;
    var done = 0, cur = null;
    (pal.etapes || []).forEach(function (et) { if (etapeState(pal.id, et).complete) done++; else if (!cur) cur = et; });
    return { pal: pal, done: done, tot: (pal.etapes || []).length, cur: cur, pts: palierPts(opt) };
  }
  function durTxt(sec) { var m = Math.round((sec || 0) / 60); return Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0"); }
  function motsHTML(mots) {
    if (!mots || !mots.length) return "";
    return '<h3>Les mots à connaître</h3><table class="mots"><tbody>' + mots.map(function (w) {
      return '<tr><td class="a" lang="ar">' + esc(w.ar) + '</td><td><strong class="ph">' + esc(w.ph) + '</strong><small>translittération : ' + esc(w.tr) + '</small></td><td>' + esc(w.fr) + '</td></tr>';
    }).join("") + '</tbody></table><p class="muted">Pour chaque mot : l\'arabe, la prononciation à la française, la translittération, puis le sens.</p>';
  }

  /* ------------------------------------------------------------ données du Coran */
  var Q = null, OPT = null;
  function loadOpt() {
    if (OPT) return Promise.resolve(OPT);
    function get(f) { return fetch(f).then(function (r) { return r && r.ok ? r.json() : null; }).catch(function () { return null; }); }
    return Promise.all([get("phonetique.json"), get(TRF()), Promise.resolve(null), get("parcours.json"), get("quotidien.json"), get("config.json")]).then(function (a) {
      OPT = { phon: a[0], fr: a[1], audio: a[2], parcours: a[3], quot: a[4], conf: a[5] || {} }; return OPT;
    });
  }
  /* Nom de sourate écrit avec les conventions de la phonétique (â, î, oû, ou, ch, dj, ʿ). */
  function nomFr(s) {
    if (s.n === 22) return "Al-Ḥadj";
    var n = String(s.en).replace(/[‘`]/g, "ʿ").replace(/’/g, "'").replace(/au/g, "aw").replace(/ai/g, "ay")
      .replace(/ā/g, "â").replace(/Ā/g, "Â").replace(/ī/g, "î").replace(/Ī/g, "Î").replace(/ū/g, "oû").replace(/Ū/g, "Oû")
      .replace(/([^oO])u/g, "$1ou").replace(/^u/, "ou").replace(/\bU/g, "Ou").replace(/sh/g, "ch").replace(/Sh/g, "Ch").replace(/j/g, "dj").replace(/J/g, "Dj")
      .replace(/ah$/, "a");
    return n;
  }
  function loadQ() {
    if (Q) return Promise.resolve(Q);
    return fetch("quran.json").then(function (r) { if (!r.ok) throw new Error("data"); return r.json(); }).then(function (j) {
      j.byN = {}; j.suras.forEach(function (s) { j.byN[s.n] = s; s.fr = nomFr(s); }); Q = j; return Q;
    });
  }

  /* ------------------------------------------------------------ dates, lieu, prières */
  var CITIES = [
    ["Paris", 48.8566, 2.3522, "Europe/Paris"], ["Marseille", 43.2965, 5.3698, "Europe/Paris"], ["Lyon", 45.764, 4.8357, "Europe/Paris"],
    ["Nantes", 47.2184, -1.5536, "Europe/Paris"], ["Lille", 50.6292, 3.0573, "Europe/Paris"], ["Bordeaux", 44.8378, -0.5792, "Europe/Paris"],
    ["Toulouse", 43.6047, 1.4442, "Europe/Paris"], ["Strasbourg", 48.5734, 7.7521, "Europe/Paris"], ["Bruxelles", 50.8503, 4.3517, "Europe/Brussels"],
    ["Dakar", 14.7167, -17.4677, "Africa/Dakar"], ["Abidjan", 5.36, -4.0083, "Africa/Abidjan"], ["Bamako", 12.6392, -8.0029, "Africa/Bamako"],
    ["Conakry", 9.6412, -13.5784, "Africa/Conakry"], ["Nouakchott", 18.0735, -15.9582, "Africa/Nouakchott"], ["Niamey", 13.5117, 2.1251, "Africa/Niamey"],
    ["Ouagadougou", 12.3714, -1.5197, "Africa/Ouagadougou"], ["Lomé", 6.1725, 1.2314, "Africa/Lome"], ["Cotonou", 6.3703, 2.3912, "Africa/Porto-Novo"],
    ["Libreville", 0.4162, 9.4673, "Africa/Libreville"], ["Douala", 4.0511, 9.7679, "Africa/Douala"], ["Casablanca", 33.5731, -7.5898, "Africa/Casablanca"],
    ["Rabat", 34.0209, -6.8416, "Africa/Casablanca"], ["Alger", 36.7538, 3.0588, "Africa/Algiers"], ["Tunis", 36.8065, 10.1815, "Africa/Tunis"],
    ["Mamoudzou (Mayotte)", -12.7809, 45.2279, "Indian/Mayotte"], ["Moroni (Comores)", -11.7022, 43.2551, "Indian/Comoro"],
    ["Saint-Denis (La Réunion)", -20.8789, 55.4481, "Indian/Reunion"], ["Antananarivo", -18.8792, 47.5079, "Indian/Antananarivo"], ["Montréal", 45.5017, -73.5673, "America/Toronto"]
  ];
  /* v2.19.2 : un fuseau que l'appareil ne connaît pas (téléphone ancien, nom récent) rendait tous les écrans d'horaires inutilisables */
  var TZOK = {}, TZALT = { "Europe/Kyiv": "Europe/Kiev", "America/Nuuk": "America/Godthab", "America/Ciudad_Juarez": "America/Ojinaga", "Asia/Qostanay": "Asia/Almaty", "Pacific/Kanton": "Pacific/Enderbury" };
  function tzOk(z) { if (TZOK[z] === undefined) { try { new Intl.DateTimeFormat("fr", { timeZone: z }); TZOK[z] = !!z; } catch (e) { TZOK[z] = false; } } return TZOK[z]; }
  /* le Maroc est resté à l'heure GMT toute l'année depuis le 20 septembre 2026 : un téléphone non mis à jour ajoute encore une heure.
     v2.20.7 : reconnu à une date passée (15 octobre 2026), pour ne pas prendre un futur changement de règle au Maroc pour un téléphone en retard. */
  var MAROC = { "Africa/Casablanca": 1, "Africa/El_Aaiun": 1 }, marocVieux = null;
  function marocFaux() { if (marocVieux === null) marocVieux = tzOk("Africa/Casablanca") && new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Casablanca", hour: "2-digit", hourCycle: "h23" }).format(new Date(Date.UTC(2026, 9, 15, 12))) !== "12"; return marocVieux; }
  function tzFor(z) { return MAROC[z] && marocFaux() ? "Africa/Abidjan" : tzOk(z) ? z : tzOk(TZALT[z]) ? TZALT[z] : null; }
  function loc() { var l = S.settings.loc, z; if (l && (z = tzFor(l.tz)) !== l.tz) l = Object.assign({}, l, { tz: z || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" }); return l || { name: "Paris (lieu par défaut)", lat: 48.8566, lng: 2.3522, tz: "Europe/Paris", def: true }; }
  function ymd(ts, tz) {
    var p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(ts));
    var g = function (t) { return +p.filter(function (x) { return x.type === t; })[0].value; };
    return { y: g("year"), m: g("month"), d: g("day") };
  }
  function addDays(o, n) { var t = new Date(Date.UTC(o.y, o.m - 1, o.d + n)); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  function dayKey(o) { return o.y + "-" + String(o.m).padStart(2, "0") + "-" + String(o.d).padStart(2, "0"); }
  function fmtT(ts, tz) { if (!(ts === ts)) return "—"; return new Intl.DateTimeFormat(UIL(), { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(new Date(ts)); }
  function timesFor(L, o) { return P.compute(o.y, o.m, o.d, L.lat, L.lng, S.settings); }
  var ORDER = [["fajr", "Fajr"], ["dhuhr", "Dhuhr"], ["asr", "ʿAsr"], ["maghrib", "Maghrib"], ["isha", "ʿIshâʾ"]];
  function nextPrayer(now) {
    now = now || Date.now();
    var L = loc(), t0 = ymd(now, L.tz);
    for (var off = -1; off < 2; off++) { // la veille d'abord : en été, ʿIshâʾ peut tomber après minuit
      var T = timesFor(L, addDays(t0, off));
      for (var i = 0; i < ORDER.length; i++) if (T[ORDER[i][0]] > now) return { k: ORDER[i][0], name: ORDER[i][1], ts: T[ORDER[i][0]], tz: L.tz };
    }
    return null;
  }
  function countdown(ts) { var m = Math.max(0, Math.round((ts - Date.now()) / 60000)); return Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0"); }
  var HMOIS = {
    fr: ["Mouharram", "Safar", "Rabîʿ al-awwal", "Rabîʿ ath-thânî", "Joumâdâ al-oûlâ", "Joumâdâ al-âkhira", "Rajab", "Chaʿbân", "Ramadân", "Chawwâl", "Dhoû al-qaʿda", "Dhoû al-hijja"],
    en: ["Muharram", "Safar", "Rabiʿ al-Awwal", "Rabiʿ al-Thani", "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Shaʿban", "Ramadan", "Shawwal", "Dhu al-Qaʿdah", "Dhu al-Hijjah"],
    zh: ["穆哈兰姆月", "色法尔月", "赖比尔·敖外鲁月", "赖比尔·阿色尼月", "主马达·敖外鲁月", "主马达·阿色尼月", "赖哲卜月", "舍尔邦月", "莱麦丹月", "闪瓦鲁月", "都尔喀尔德月", "都尔黑哲月"],
    ar: ["مُحَرَّم", "صَفَر", "رَبِيع الأَوَّل", "رَبِيع الآخِر", "جُمَادَى الأُولَى", "جُمَادَى الآخِرَة", "رَجَب", "شَعْبَان", "رَمَضَان", "شَوَّال", "ذُو القَعْدَة", "ذُو الحِجَّة"]
  };
  /* v2.19 : date hégirienne d'un jour UTC ; la table de hegire.js d'abord, le calendrier du navigateur seulement hors de 1979-2106 */
  function hegDe(t) {
    var h = window.NurHegire && NurHegire(+t); if (h) return h;
    try {
      var p = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { timeZone: "UTC", day: "numeric", month: "numeric", year: "numeric" }).formatToParts(t);
      var g = function (k) { var x = p.filter(function (z) { return z.type === k; })[0]; return x ? parseInt(x.value, 10) : 0; };
      return { d: g("day"), m: g("month"), y: g("year") || g("relatedYear") };
    } catch (e) { return { d: 0, m: 0, y: 0 }; }
  }
  function hFmt(t) {
    var h = hegDe(t), d = h.d, m = h.m, y = h.y, lg = (UIL() || "fr").slice(0, 2), N = (HMOIS[lg] || HMOIS.fr)[m - 1];
    if (!d || !m || !y || !N) return "";
    if (lg === "ar") return d + " " + N + " " + y + " هـ";
    if (lg === "zh") return "伊斯兰历 " + y + " 年 " + N + " " + d + " 日";
    return d + " " + N + " " + y + (lg === "en" ? " AH" : " H");
  }
  function hijriStr() {
    var L = loc(), now = Date.now(), shift = S.settings.hijriOffset || 0;
    try {
      var T = timesFor(L, ymd(now, L.tz));
      if (T.maghrib === T.maghrib && now >= T.maghrib) shift += 1; // le jour hégirien commence au coucher du soleil
      var o = ymd(now + shift * 864e5, L.tz); return hFmt(new Date(Date.UTC(o.y, o.m - 1, o.d, 12)));
    } catch (e) { return ""; }
  }
  

  /* ------------------------------------------------------------ outils d'interface */
  var cleanups = [];
  function onLeave(fn) { cleanups.push(fn); }
  function surahLabel(s) { return s.n + ". " + s.fr; }
  function pinHash(pin) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode("nur:" + pin)).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, "0"); }).join("");
      });
    }
    return Promise.resolve("b64:" + btoa("nur:" + pin));
  }
  function download(name, text, type) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "application/json" }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function share(title, text) {
    var url = TF.home;
    if (navigator.share) return navigator.share({ title: title, text: text, url: url }).catch(function () {});
    var all = text + " " + url;
    if (navigator.clipboard) return navigator.clipboard.writeText(all).then(function () { toast("Texte copié."); }, function () { toast("Copie impossible."); });
    toast("Partage non disponible sur cet appareil.");
  }
  var NOTE_VALIDATION = '<p class="muted">Contenu validé par l\'imam garant.</p>';

  /* ------------------------------------------------------------ vues */
  var routes = [];
  function route(re, fn) { routes.push([re, fn]); }
  /* ================================================================ v1.6 : lots 1 et 2 (guides, hors ligne, mémorisation, enfant, converti, femme, jeûne, zakât) */
  function NC() { return window.NUR_C || {}; }
  var STATL = { obligatoire: "obligatoire", sunna: "sunna", "recommandé": "recommandé" };
  function statPill(s) { return s ? '<span class="pill st-' + (s === "obligatoire" ? "ob" : (s === "sunna" ? "su" : "re")) + '">' + STATL[s] + '</span>' : ''; }
  function formule(ar, ph, sens, src) {
    return '<div class="formule">' + (ar ? '<div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(ar) + '</div>' : '') + (ph ? '<div class="ph" lang="ar-Latn">' + esc(ph) + '</div>' : '') +
      (sens ? '<div class="sens">' + esc(sens) + '</div>' : '') + (src ? '<div class="muted small">' + esc(src) + '</div>' : '') + '</div>';
  }
  function srcList(L) { return L && L.length ? '<p class="muted small">Sources : ' + L.map(esc).join(" ; ") + '</p>' : ''; }
  function ulist(L) { return '<ul class="plain dots">' + L.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul>'; }

  /* ---------------------------------------------------------------- phonétique : forme internationale pour l'anglais, le chinois et l'arabe */
  function phIntl(s) {
    return String(s).replace(/oû/g, "ū").replace(/Oû/g, "Ū").replace(/ou/g, "u").replace(/Ou/g, "U").replace(/â/g, "ā").replace(/Â/g, "Ā")
      .replace(/î/g, "ī").replace(/Î/g, "Ī").replace(/dj/g, "j").replace(/Dj/g, "J").replace(/ch/g, "sh").replace(/Ch/g, "Sh");
  }

  /* ---------------------------------------------------------------- voix de l'appareil (lecture à voix haute, son des lettres) */
  function voiceLang() { var l = LANG(); return l === "ar" ? "ar-SA" : (l === "zh" ? "zh-CN" : (l === "en-GB" ? "en-GB" : (l === "en-US" ? "en-US" : "fr-FR"))); }
  function pickVoice(lang) {
    if (!window.speechSynthesis) return null;
    var V = speechSynthesis.getVoices() || [], p = lang.slice(0, 2).toLowerCase();
    return V.filter(function (v) { return v.lang && v.lang.replace("_", "-").toLowerCase() === lang.toLowerCase(); })[0] || V.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(p) === 0; })[0] || null;
  }
  function speak(text, lang, rate) {
    if (!window.speechSynthesis) { toast("La lecture à voix haute n'est pas disponible sur cet appareil."); return false; }
    var v = pickVoice(lang);
    if (!v && lang.indexOf("ar") === 0) { toast("Aucune voix arabe sur cet appareil : ajoutez-la dans les réglages de synthèse vocale du téléphone ou de l'ordinateur."); return false; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text); u.lang = v ? v.lang : lang; if (v) u.voice = v; u.rate = rate || .9;
    speechSynthesis.speak(u); return true;
  }
  if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", function () {});
  function pageText() {
    var main = $("#main"), out = [];
    $$("h2, h3, h4, p, li, .lead2, .sens, label, summary, .tcard b, .tcard small, .fcard b, .fcard span", main).forEach(function (e) {
      if (e.closest(".mushaf, .ar-line, .ph, [lang='ar'], #pbar")) return;
      var t = (e.innerText || "").trim(); if (t && out.indexOf(t) < 0) out.push(t);
    });
    return out.join(". ").replace(/\s+/g, " ").slice(0, 4000);
  }
  function sayBtn() {
    var top = $("#top"), b = document.getElementById("say"), on = isChild() || !!S.settings.voix;
    if (!on) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("button"); b.id = "say"; b.className = "iconbtn"; b.type = "button"; top.insertBefore(b, $("#pts")); }
    b.setAttribute("aria-label", tr("Lire l'écran à voix haute")); b.innerHTML = ICO.speaker;
    b.onclick = function () { if (window.speechSynthesis && speechSynthesis.speaking) { speechSynthesis.cancel(); return; } speak(pageText(), voiceLang(), isChild() ? .85 : 1); };
  }
  function sayLetter(i) { var L = NC().lettresAr || []; if (L[i]) speak(L[i], "ar-SA", .7); }

  /* ---------------------------------------------------------------- audio hors ligne (cache « nur-audio ») */
  var AUDC = "nur-audio", AUDK = "nur:audio";
  function audIdx() {
    var x; try { x = JSON.parse(localStorage.getItem(AUDK)) || {}; } catch (e) { return {}; }
    if (!x.w) { x.w = 1; if (x[RECW]) { delete x[RECW]; audSave(x); } } // v2.19.1 : listes de fichiers établies avec la mauvaise numérotation ; les fichiers déjà là sont réutilisés
    return x;
  }
  function audSave(x) { try { localStorage.setItem(AUDK, JSON.stringify(x)); } catch (e) {} }
  function audHas(sn, rec) { var x = audIdx(), r = x[rec || reciter()[0]]; return !!(r && r[sn]); }
  function audUrls(sn) { return loadHafs().then(function () { var n = audMap(sn).length, out = []; for (var h = 1; h <= n; h++) out.push(plUrl(sn, h)); return out; }); }
  var audBusy = {};
  function audDownload(sn, onp) {
    if (!window.caches) { toast("Téléchargement impossible : ce navigateur ne permet pas le stockage hors ligne."); return Promise.resolve(false); }
    var rec = reciter()[0]; if (audBusy[sn]) return audBusy[sn];
    audBusy[sn] = Promise.all([audUrls(sn), caches.open(AUDC)]).then(function (a) {
      var U = a[0], c = a[1], done = 0, fail = 0, i = 0;
      function next() {
        if (i >= U.length) return Promise.resolve();
        var u = U[i++];
        return c.match(u).then(function (hit) {
          if (hit) return;
          return fetch(u, { mode: "cors" }).then(function (r) { if (!r.ok) throw new Error(r.status); return c.put(u, r); });
        }).catch(function () { fail++; }).then(function () { done++; if (onp) onp(done, U.length); return next(); });
      }
      return Promise.all([next(), next(), next(), next()]).then(function () {
        delete audBusy[sn];
        if (fail) { toast("Téléchargement incomplet : vérifie la connexion et réessaie."); return false; }
        var x = audIdx(); x[rec] = x[rec] || {}; x[rec][sn] = U.length; audSave(x); return true;
      });
    }).catch(function () { delete audBusy[sn]; toast("Téléchargement impossible."); return false; });
    return audBusy[sn];
  }
  function audDelete(sn, rec) {
    rec = rec || reciter()[0];
    var x = audIdx(); if (x[rec]) delete x[rec][sn]; audSave(x);
    if (!window.caches) return Promise.resolve();
    return caches.open(AUDC).then(function (c) {
      return loadHafs().then(function () {
        var n = audMap(sn, rec).length, P2 = [];
        for (var h = 1; h <= n; h++) P2.push(c.delete("https://everyayah.com/data/warsh/" + rec + "/" + p3(sn) + p3(h) + ".mp3"));
        return Promise.all(P2);
      });
    });
  }
  var plObj = null;
  function plSrc(u) {
    if (!window.caches) return Promise.resolve(u);
    return caches.open(AUDC).then(function (c) { return c.match(u); }).then(function (r) {
      if (!r) return u;
      return r.blob().then(function (b) { if (plObj) URL.revokeObjectURL(plObj); plObj = URL.createObjectURL(b); return plObj; });
    }).catch(function () { return u; });
  }
  function audRowHTML(sn) {
    return '<div class="card audrow" id="audrow"><div class="row between" style="margin:0"><span><b>Écoute hors ligne</b><small class="muted" id="audst">' + (audHas(sn) ? "Récitation enregistrée sur cet appareil." : "Récitation à télécharger pour l'écouter sans connexion.") + '</small></span>' +
      (audHas(sn) ? '<button class="btn alt small" id="auddel">Supprimer</button>' : '<button class="btn alt small" id="auddl">Télécharger</button>') + '</div></div>';
  }
  function bindAudRow(r, sn) {
    var d = $("#auddl", r), x = $("#auddel", r);
    if (d) d.onclick = function () {
      d.disabled = true;
      audDownload(sn, function (k, n) { var s2 = $("#audst", r); if (s2) s2.textContent = tr("Téléchargement : ") + k + " / " + n; }).then(function (ok) { if (ok) toast("Sourate disponible hors ligne."); render(); });
    };
    if (x) x.onclick = function () { audDelete(sn).then(function () { toast("Récitation supprimée de l'appareil."); render(); }); };
  }
  route(/^\/audio$/, function () {
    return loadQ().then(function (q) {
      var x = audIdx(), rows = [];
      RECITERS.forEach(function (rc) { var m = x[rc[0]] || {}; Object.keys(m).sort(function (a, b) { return a - b; }).forEach(function (sn) { var s = q.byN[+sn]; if (s) rows.push([rc, s]); }); });
      var html = '<h2>Récitations hors ligne</h2><p class="muted">Les sourates téléchargées s\'écoutent sans connexion. Pour en ajouter une, ouvre-la dans « Réciter » et touche « Télécharger ».</p>' +
        (rows.length ? '<ul class="list">' + rows.map(function (z) { return '<li><a href="#/reciter/' + z[1].n + '"><span class="badge">' + z[1].n + '</span><span class="nm">' + esc(z[1].fr) + '<small>' + esc(z[0][1]) + '</small></span></a><button class="btn alt small" data-adel="' + z[1].n + '" data-arec="' + z[0][0] + '">Supprimer</button></li>'; }).join("") + '</ul>' : '<div class="callout">Aucune récitation téléchargée pour l\'instant.</div>');
      return { title: "Hors ligne", html: html, back: "#/reglages", bind: function (r) {
        $$("[data-adel]", r).forEach(function (b) { b.onclick = function () { audDelete(+b.dataset.adel, b.dataset.arec).then(function () { toast("Récitation supprimée de l'appareil."); render(); }); }; });
      } };
    });
  });

  /* ---------------------------------------------------------------- écoute en boucle (verset répété, passage répété) */
  function playLoop(sn, a1, a2, rep, loops) {
    return loadHafs().then(function () {
      var A = audMap(sn); PL.sn = sn; PL.q = [];
      A.forEach(function (fl, i) { if (fl[1] >= a1 && fl[0] <= a2) PL.q.push([i + 1, Math.max(fl[0], a1)]); });
      PL.rep = Math.max(1, rep || 1); PL.cnt = 0; PL.loops = loops || 0; PL.loopN = 1; PL.range = [a1, a2];
      plGo(0);
    });
  }
  function loopSheet(sn, N, a0) {
    var a1 = a0 || 1, a2 = a0 || N;
    function opts(v) { var o = ""; for (var i = 1; i <= N; i++) o += '<option value="' + i + '"' + (i === v ? " selected" : "") + '>' + i + '</option>'; return o; }
    openSheet("Écouter en boucle", '<label class="f" for="lpa">Du verset</label><select id="lpa">' + opts(a1) + '</select><label class="f" for="lpb">Au verset</label><select id="lpb">' + opts(a2) + '</select>' +
      '<label class="f" for="lpr">Répéter chaque verset</label><select id="lpr"><option value="1">1 fois</option><option value="3" selected>3 fois</option><option value="5">5 fois</option><option value="7">7 fois</option><option value="10">10 fois</option></select>' +
      '<label class="f" for="lpl">Répéter le passage</label><select id="lpl"><option value="1">1 fois</option><option value="3">3 fois</option><option value="5">5 fois</option><option value="0">Sans fin</option></select>' +
      '<p><button class="btn" id="lpgo">▶ Lancer la boucle</button></p><p class="muted">Écouter, répéter, puis réciter sans regarder : c\'est la méthode de mémorisation la plus sûre.</p>', function (w) {
      $("#lpgo", w).onclick = function () {
        var x = +$("#lpa", w).value, y = +$("#lpb", w).value; if (y < x) { var t = x; x = y; y = t; }
        closeSheet(); playLoop(sn, x, y, +$("#lpr", w).value, +$("#lpl", w).value);
      };
    });
  }

  /* ---------------------------------------------------------------- enregistrer sa récitation (reste sur l'appareil, le temps de la session) */
  var RECS = {}, recMR = null, recN = 0;
  /* v2.20.2 : le micro se coupe dès que la fenêtre d'enregistrement se ferme ou que la page change */
  function recOff() { recN++; if (recMR && recMR.state !== "inactive") recMR.stop(); }
  function recSheet(sn, a) {
    var key = sn + ":" + a;
    function body() {
      return '<p class="muted">Récite le verset, puis compare avec le récitateur. L\'enregistrement reste sur cet appareil et s\'efface à la fermeture de l\'application.</p>' +
        '<p class="row">' + (recMR ? '<button class="btn" id="rstop">■ Arrêter</button>' : '<button class="btn" id="rgo">● M\'enregistrer</button>') +
        '<button class="btn alt" id="rref">▶ Récitateur</button>' + (RECS[key] ? '<button class="btn alt" id="rme">▶ Mon enregistrement</button>' : '') + '</p>';
    }
    var w = openSheet("Ma récitation", '<div id="recb">' + body() + '</div>', bindR);
    function refresh() { var b = $("#recb", w); if (!b) return; b.innerHTML = body(); i18n(b); bindR(w); }
    function bindR(w2) {
      var g = $("#rgo", w2), s2 = $("#rstop", w2), rf = $("#rref", w2), me = $("#rme", w2);
      if (g) g.onclick = function () {
        if (!navigator.mediaDevices || !window.MediaRecorder) return toast("L'enregistrement n'est pas disponible sur cet appareil.");
        var n0 = ++recN;
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
          if (n0 !== recN) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
          var ch = []; recMR = new MediaRecorder(stream);
          recMR.ondataavailable = function (e) { if (e.data && e.data.size) ch.push(e.data); };
          recMR.onstop = function () { stream.getTracks().forEach(function (t) { t.stop(); }); if (RECS[key]) URL.revokeObjectURL(RECS[key]); RECS[key] = URL.createObjectURL(new Blob(ch, { type: recMR.mimeType || "audio/webm" })); recMR = null; refresh(); };
          recMR.start(); refresh();
        }).catch(function () { toast("Accès au micro refusé."); });
      };
      if (s2) s2.onclick = function () { if (recMR) recMR.stop(); };
      if (rf) rf.onclick = function () { playVerse(sn, a); };
      if (me) me.onclick = function () { plStop(); new Audio(RECS[key]).play().catch(function () {}); };
    }
  }

  /* ---------------------------------------------------------------- révision programmée des versets mémorisés */
  var REVI = [1, 3, 7, 14, 30, 60, 120];
  function revSync() {
    S.rev = S.rev || {}; var keep = {}, t = today();
    Object.keys(S.hifz || {}).forEach(function (sn) { (S.hifz[sn] || []).forEach(function (a) { var k = sn + ":" + a; keep[k] = 1; if (!S.rev[k]) S.rev[k] = { e: 0, d: dayKey(addDays(ymd(Date.now(), loc().tz), 1)) }; }); });
    Object.keys(S.rev).forEach(function (k) { if (!keep[k]) delete S.rev[k]; });
    return t;
  }
  function revDue() { var t = revSync(); return Object.keys(S.rev).filter(function (k) { return S.rev[k].d <= t; }).sort(function (a, b) { var x = a.split(":"), y = b.split(":"); return (+x[0] - +y[0]) || (+x[1] - +y[1]); }); }
  function revMark(k, ok) {
    var r = S.rev[k]; if (!r) return;
    r.e = ok ? Math.min(REVI.length - 1, r.e + 1) : 0;
    r.d = dayKey(addDays(ymd(Date.now(), loc().tz), REVI[ok ? r.e : 0]));
    save();
  }
  var revShow = {};
  route(/^\/revision$/, function () {
    return Promise.all([loadQ(), loadOpt()]).then(function (res) {
      var q = res[0], due = revDue(), tot = Object.keys(S.rev).length; save();
      var html = '<h2>Révision du jour</h2><p class="muted">Chaque verset mémorisé revient à intervalles croissants : 1, 3, 7, 14, 30, 60 puis 120 jours. Récite-le de mémoire, puis vérifie.</p>' +
        '<div class="row between"><span class="pill">' + due.length + ' à réviser</span><span class="muted">' + tot + ' versets suivis</span></div>';
      if (!tot) html += '<div class="callout">Aucun verset mémorisé pour l\'instant. Dans « Réciter », touche « ⋯ » sur un verset puis « Marquer comme mémorisé ».</div>';
      else if (!due.length) html += '<div class="callout">Tout est révisé pour aujourd\'hui. Reviens demain.</div>';
      html += due.slice(0, 30).map(function (k) {
        var p = k.split(":"), sn = +p[0], a = +p[1], s = q.byN[sn], v = s && s.v.filter(function (x) { return x[0] === a; })[0];
        if (!v) return '';
        return '<article class="vcard rev" data-k="' + k + '"><div class="row between" style="margin:0"><b>' + esc(s.fr) + ' · ' + a + '</b><button class="ib" data-rp="' + k + '" aria-label="Écouter le verset">▶</button></div>' +
          (revShow[k] ? '<div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v[1]) + '</div>' + phonLine(sn, a, q) : '<p class="muted">Récite le verset de mémoire, puis affiche-le.</p><button class="btn alt small" data-rs="' + k + '">Afficher le verset</button>') +
          '<div class="row"><button class="btn small" data-ok="' + k + '">Je l\'ai su</button><button class="btn alt small" data-ko="' + k + '">À revoir</button></div></article>';
      }).join("");
      return { title: "Révision", html: html, back: "#/apprendre", tab: "#/apprendre", bind: function (r) {
        $$("[data-rs]", r).forEach(function (b) { b.onclick = function () { revShow[b.dataset.rs] = 1; render(); }; });
        $$("[data-rp]", r).forEach(function (b) { b.onclick = function () { var p = b.dataset.rp.split(":"); playVerse(+p[0], +p[1]); }; });
        $$("[data-ok]", r).forEach(function (b) { b.onclick = function () { revMark(b.dataset.ok, true); delete revShow[b.dataset.ok]; toast("Bien. Prochaine révision plus tard."); render(); }; });
        $$("[data-ko]", r).forEach(function (b) { b.onclick = function () { revMark(b.dataset.ko, false); delete revShow[b.dataset.ko]; toast("Ce verset reviendra demain."); render(); }; });
        onLeave(function () { if (location.hash !== "#/revision") plStop(); });
      } };
    });
  });

  /* ---------------------------------------------------------------- guide des ablutions et de la prière */
  var guideTab = "wudu";
  route(/^\/guide$/, function (m, params) {
    if (params.t) guideTab = params.t === "salat" ? "salat" : "wudu";
    var c = NC(), W = c.wudu, P2 = c.salat;
    if (!W || !P2) return { title: "Guide", html: '<div class="callout warn">Contenu indisponible. Recharge l\'application.</div>', back: "#/apprendre" };
    function steps(L) {
      return '<ol class="guide">' + L.map(function (e, i) {
        return '<li><div class="row between" style="margin:0"><b>' + (i + 1) + '. ' + esc(e[0]) + '</b>' + statPill(e[2]) + '</div><p>' + esc(e[1]) + '</p>' + (e[3] ? formule(e[3], e[4], e[5]) : '') + (e[6] ? '<p class="muted small">' + esc(e[6]) + '</p>' : '') + '</li>';
      }).join("") + '</ol>';
    }
    function steps3(L) {
      return '<ol class="guide">' + L.map(function (e, i) {
        return '<li><div class="row between" style="margin:0"><b>' + (i + 1) + '. ' + esc(e[0]) + '</b>' + statPill(e[3]) + '</div>' +
          '<p><b>Position :</b> ' + esc(e[1]) + '</p>' +
          '<p><b>Ce que l\'on dit :</b> ' + esc(e[7]) + '</p>' + (e[4] ? formule(e[4], e[5], e[6]) : '') +
          '<p><b>Gestes et regard :</b> ' + esc(e[2]) + '</p></li>';
      }).join("") + '</ol>';
    }
    var html = '<h2>Ablutions et prière, pas à pas</h2>' + ECOLE() + '<div class="seg2" role="tablist"><button role="tab" data-gt="wudu" aria-selected="' + (guideTab === "wudu") + '">Ablutions</button><button role="tab" data-gt="salat" aria-selected="' + (guideTab === "salat") + '">Prière</button></div>';
    if (guideTab === "wudu") {
      html += kidList(NC().enfantWudu, "Les ablutions expliquées simplement") + '<p>' + esc(W.intro) + '</p>' + steps(W.etapes) + '<div class="callout">' + esc(W.tout) + '</div>' +
        '<h3>Après les ablutions</h3>' + formule(W.apres[0], W.apres[1], W.apres[2], W.apres[3]) +
        '<div class="grid2"><div class="card"><h3>Les 7 obligations</h3>' + ulist(W.fard) + '</div><div class="card"><h3>Les 8 sunna</h3>' + ulist(W.sunan) + '</div></div>' +
        '<div class="card"><h3>Ce qui annule les ablutions</h3>' + ulist(W.annule) + '</div>' +
        '<div class="card"><h3>Le grand lavage</h3><p>' + esc(W.ghusl) + '</p><h3>Sans eau</h3><p>' + esc(W.tayammum) + '</p></div>' +
        '<p><button class="btn" data-gt="salat">Continuer avec la prière ' + ICO.arrow + '</button></p>' + srcList(W.sources);
    } else {
      html += kidList(NC().enfantPriere, "La prière expliquée simplement") + '<p>' + esc(P2.intro) + '</p><h3>Nombre de rakʿa</h3><table class="month rk5"><thead><tr><th>Prière</th><th>Rakʿa</th><th>Récitation</th></tr></thead><tbody>' +
        P2.tableau.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td><td>' + esc(x[2]) + '</td></tr>'; }).join("") + '</tbody></table>' +
        '<h3>La prière du Soubḥ (Fajr), de A à Z</h3><p class="muted">' + esc(P2.ecole) + '</p>' + steps3(P2.fajr) +
        '<div class="card"><h3>Pour les autres prières</h3><ol class="plain">' + P2.ajout.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ol></div>' +
        '<h3>Al-Fâtiḥa</h3><p class="row"><button class="btn alt" id="gfat">▶ Écouter Al-Fâtiḥa</button><a class="btn alt" href="#/reciter/1">Lire avec la phonétique</a></p>' +
        '<h3>Le tachahhoud</h3>' + formule(P2.tachahhoud[0], P2.tachahhoud[1], P2.tachahhoud[2], P2.tachahhoud[3]) +
        '<h3>La prière sur le Prophète</h3>' + formule(P2.ibrahimiyya[0], P2.ibrahimiyya[1], P2.ibrahimiyya[2], P2.ibrahimiyya[3]) +
        '<p><a class="btn alt" href="#/priere/apres">Après la prière : les invocations</a></p>' + srcList(P2.sources);
    }
    return { title: "Guide", html: html, back: "#/apprendre", tab: "#/apprendre", bind: function (r) {
      $$("[data-gt]", r).forEach(function (b) { b.onclick = function () { guideTab = b.dataset.gt; if (location.hash === "#/guide?t=" + guideTab) render(); else location.hash = "#/guide?t=" + guideTab; }; });
      var f = $("#gfat", r); if (f) f.onclick = function () { playFrom(1, 1); };
      onLeave(function () { if (location.hash.indexOf("#/guide") !== 0) plStop(); });
    } };
  });

  function kidList(L, t) { return L ? '<div class="card kidbox"><h3>' + t + '</h3><ol class="kid">' + L.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ol><p class="muted small">Puis, pour aller plus loin, le détail ci-dessous.</p></div>' : ''; }
  /* ---------------------------------------------------------------- glossaire */
  route(/^\/glossaire$/, function () {
    var G = NC().glossaire || [];
    var html = '<h2>Glossaire</h2><p class="muted">Les mots de l\'islam employés dans NÛR, expliqués simplement.</p><label class="f" for="gq">Rechercher</label><input id="gq" type="search" autocomplete="off">' +
      '<dl class="gloss" id="gl">' + G.map(function (g) { return '<div class="gi"><dt><b>' + esc(g[0]) + '</b> <span class="ar" lang="ar">' + esc(g[1]) + '</span></dt><dd>' + esc(g[2]) + '</dd></div>'; }).join("") + '</dl>';
    return { title: "Glossaire", html: html, back: "#/apprendre", tab: "#/apprendre", bind: function (r) {
      var inp = $("#gq", r);
      inp.oninput = function () {
        var v = inp.value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
        $$(".gi", r).forEach(function (e) { e.hidden = v && e.textContent.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").indexOf(v) < 0; });
      };
    } };
  });

  /* ---------------------------------------------------------------- parcours du converti */
  route(/^\/converti$/, function () {
    var C2 = NC().converti; if (!C2) return { title: "Converti", html: "", back: "#/apprendre" };
    S.conv = S.conv || {}; var done = 0, tot = 0;
    C2.semaines.forEach(function (w, i) { w[1].forEach(function (t, j) { tot++; if (S.conv[i + "." + j]) done++; }); });
    return loadQ().then(function (q) {
      var html = '<h2>Nouveau musulman : mes 30 premiers jours</h2><p>' + esc(C2.intro) + '</p>' +
        '<div class="card"><h3>La shahâda</h3>' + formule(C2.chahada[0], C2.chahada[1], C2.chahada[2]) + '<p>' + esc(C2.chahadaNote) + '</p></div>' +
        '<div class="card"><h3>Le grand lavage</h3><p>' + esc(C2.ghusl) + '</p><p class="muted small">' + esc(C2.ghuslSrc) + '</p><p><a href="#/guide?t=wudu">Voir le guide des ablutions ' + ICO.arrow + '</a></p></div>' +
        '<div class="callout">' + esc(C2.efface) + ' <span class="muted small">(' + esc(C2.effaceSrc) + ')</span></div>' +
        '<div class="row between"><h3>Mon programme</h3><span class="pill">' + done + ' / ' + tot + '</span></div><div class="bar"><i style="width:' + Math.round(100 * done / Math.max(1, tot)) + '%"></i></div>' +
        C2.semaines.map(function (w, i) {
          return '<div class="card"><h3>' + esc(w[0]) + '</h3>' + w[1].map(function (t, j) { var k = i + "." + j; return '<label class="tcard"><span>' + esc(t) + '</span><input type="checkbox" class="sw" data-cv="' + k + '"' + (S.conv[k] ? " checked" : "") + '></label>'; }).join("") + '</div>';
        }).join("") +
        '<div class="card"><h3>En attendant de connaître la Fâtiḥa</h3><p>' + esc(C2.minimale) + '</p><p class="muted small">' + esc(C2.minimaleSrc) + '</p><p><a class="btn alt" href="#/guide?t=salat">Guide de la prière</a></p></div>' +
        '<h3>Les quatre sourates à apprendre en premier</h3><ul class="list">' + C2.sourates.map(function (n) { var s = q.byN[n]; return '<li><a href="#/reciter/' + n + '"><span class="badge">' + n + '</span><span class="nm">' + esc(s.fr) + '<small>' + s.v.length + ' versets</small></span></a></li>'; }).join("") + '</ul>' +
        '<div class="grid2"><div class="card"><h3>Obligatoire</h3>' + ulist(C2.obligatoire) + '</div><div class="card"><h3>Recommandé</h3>' + ulist(C2.recommande) + '</div></div>' +
        '<div class="card"><h3>Ce qui n\'est pas obligatoire</h3>' + ulist(C2.pasOblige) + '</div>' +
        '<label class="tcard"><span><b>Afficher ce parcours sur l\'accueil</b></span><input type="checkbox" class="sw" id="cvh"' + (S.settings.converti ? " checked" : "") + '></label>' +
        '<p class="row"><a class="btn alt" href="#/glossaire">Glossaire</a><a class="btn alt" href="#/parcours">Parcours Étincelle</a></p>' + srcList(C2.sources);
      return { title: "Converti", html: html, back: "#/apprendre", tab: "#/apprendre", bind: function (r) {
        $$("[data-cv]", r).forEach(function (b) { b.onchange = function () { if (b.checked) S.conv[b.dataset.cv] = 1; else delete S.conv[b.dataset.cv]; save(); render(); }; });
        $("#cvh", r).onchange = function (e) { S.settings.converti = e.target.checked; save(); toast(e.target.checked ? "Parcours affiché sur l'accueil." : "Parcours retiré de l'accueil."); };
      } };
    });
  });

  /* ---------------------------------------------------------------- espace femme : règles malikites et pause */
  function fPause() { return !!(S.femme && S.femme.pause); }
  function femmeVisible() { var p = prof(); return !!p && (p.type === "femme" || p.type === "adulte"); }
  function daysBetween(k1, k2) { var a = k1.split("-"), b = k2.split("-"); return Math.round((Date.UTC(+b[0], b[1] - 1, +b[2]) - Date.UTC(+a[0], a[1] - 1, +a[2])) / 864e5); }
  route(/^\/femme$/, function () {
    var F = NC().femme; if (!F) return { title: "Femme", html: "", back: "#/aimer", tab: "#/aimer" };
    S.femme = S.femme || { pause: false, type: "hayd", debut: null, hist: [] };
    var f = S.femme, t = today(), jours = f.pause && f.debut ? daysBetween(f.debut, t) + 1 : 0, max = f.type === "nifas" ? 60 : 15;
    var html = '<h2>Espace femme</h2>' + ECOLE() + '<p>' + esc(F.intro) + '</p>' +
      '<div class="card' + (f.pause ? ' gold' : '') + '"><h3>Pause : règles ou lochies</h3>' +
      (f.pause ? '<p><b>Pause en cours</b> · ' + (f.type === "nifas" ? "lochies" : "règles") + ' · jour ' + jours + '</p><p class="muted">Le suivi des prières est suspendu, sans perte de points ni de régularité. La lecture et l\'écoute du Coran restent disponibles.</p>' +
        (jours > max ? '<div class="callout warn">La durée maximale (' + max + ' jours) est dépassée : le sang qui continue n\'est plus celui des ' + (f.type === "nifas" ? "lochies" : "règles") + ' ; la prière et le jeûne reprennent (voir « saignements hors des règles »).</div>' : '') +
        '<p><button class="btn" id="fend">Fin de la pause</button></p>' :
        '<p class="muted">Pendant la pause, NÛR ne demande pas de marquer les prières et ne compte aucun manque.</p><div class="seg3"><button data-ft="hayd" aria-pressed="' + (f.type !== "nifas") + '">Règles</button><button data-ft="nifas" aria-pressed="' + (f.type === "nifas") + '">Lochies</button></div><p><button class="btn" id="fgo">Commencer la pause</button></p>') +
      '<p class="muted small">' + esc(F.confid) + '</p>' +
      (f.hist && f.hist.length ? '<details><summary>Historique (' + f.hist.length + ')</summary><ul class="plain">' + f.hist.slice(-12).reverse().map(function (h) { return '<li>' + esc(h.d1) + ' → ' + esc(h.d2) + ' · ' + (daysBetween(h.d1, h.d2) + 1) + ' j · ' + (h.t === "nifas" ? "lochies" : "règles") + '</li>'; }).join("") + '</ul><button class="btn alt small" id="fclr">Effacer l\'historique</button></details>' : '') +
      '</div>' +
      F.sections.map(function (s) { return '<details class="card"><summary><strong>' + esc(s[0]) + '</strong></summary>' + s[1].map(function (p) { return '<p>' + esc(p) + '</p>'; }).join("") + '</details>'; }).join("") +
      '<p><a class="btn alt" href="#/guide?t=wudu">Guide du grand lavage et des ablutions</a></p>' + srcList(F.sources);
    return { title: "Espace femme", html: html, back: "#/aimer", tab: "#/aimer", bind: function (r) {
      $$("[data-ft]", r).forEach(function (b) { b.onclick = function () { f.type = b.dataset.ft; save(); render(); }; });
      var g = $("#fgo", r); if (g) g.onclick = function () { f.pause = true; f.debut = t; save(); toast("Pause commencée."); render(); };
      var e = $("#fend", r); if (e) e.onclick = function () { f.hist = f.hist || []; f.hist.push({ d1: f.debut || t, d2: t, t: f.type }); f.pause = false; f.debut = null; save(); toast("Pause terminée : pense au grand lavage avant de reprendre la prière."); render(); };
      var c = $("#fclr", r); if (c) c.onclick = async function () { if (!(await askOk(tr("Effacer l'historique des pauses ?")))) return; f.hist = []; save(); render(); };
    } };
  });

  /* ---------------------------------------------------------------- jeûne */
  function hNum(o) { return hegDe(Date.UTC(o.y, o.m - 1, o.d + (S.settings.hijriOffset || 0), 12)); }
  /* v2.20.1 : jours où aucun jeûne recommandé n'est proposé. Ramaḍân (déjà obligatoire), les deux Aïds, le 2 chawwâl (l'Aïd peut tomber un jour plus tard selon le croissant)
     les 11, 12 et 13 dhoû l-ḥidjdja (tachrîq) et la fin de chaʿbân (Bukhârî 1914 : ni un ni deux jours avant le Ramaḍân ; dès le 28, le mois pouvant compter 29 jours). Toute proposition de jeûne passe par ce filtre. */
  function jeuneLibre(h) { return h.m !== 9 && !(h.m === 8 && h.d >= 28) && !(h.m === 10 && h.d <= 2) && !(h.m === 12 && h.d >= 10 && h.d <= 13); }
  function nextHijri(test, max) {
    var L = loc(), b = ymd(Date.now(), L.tz);
    for (var i = 0; i < (max || 400); i++) { var o = addDays(b, i), h = hNum(o); if (test(h, o, i)) return { o: o, i: i, h: h }; }
    return null;
  }
  function dLabel(x) { if (!x) return "—"; var s = new Intl.DateTimeFormat(UIL(), { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(Date.UTC(x.o.y, x.o.m - 1, x.o.d, 12))); return x.i === 0 ? tr("aujourd'hui") + " (" + s + ")" : s; }
  function dSpan(x) { return '<span data-noi18n>' + esc(dLabel(x)) + '</span>'; }
  route(/^\/jeune$/, function () {
    var J = NC().jeune; if (!J) return { title: "Jeûne", html: "", back: "#/apprendre", tab: "#/apprendre" };
    S.jeune = S.jeune || { r: {}, qada: 0 };
    var L = loc(), b = ymd(Date.now(), L.tz), T = timesFor(L, b), h = hNum(b), ram = h.m === 9, yk = String(h.y), R = S.jeune.r[yk] = S.jeune.r[yk] || {};
    var nR = 0; Object.keys(R).forEach(function (k) { if (R[k]) nR++; });
    var html = '<h2>Le jeûne</h2>' + ECOLE() + '<p>' + esc(J.intro) + '</p>' +
      '<div class="card"><h3>Aujourd\'hui</h3><div class="rk"><b>' + fmtT(T.fajr, L.tz) + '</b><span>Fin du souḥoûr (heure du Fadjr)</span></div><div class="rk"><b>' + fmtT(T.maghrib, L.tz) + '</b><span>Ifṭâr (heure du Maghrib)</span></div><p class="muted small">' + esc(L.name) + '</p></div>';
    if (ram) html += '<div class="card"><div class="row between"><h3>Ramaḍân ' + h.y + '</h3><span class="pill">' + nR + ' jours jeûnés</span></div><div class="jgrid">' +
      (function () { var o = ""; for (var d = 1; d <= 30; d++) o += '<button class="jd' + (R[d] ? " on" : "") + (d === h.d ? " today" : "") + '" data-jd="' + d + '" aria-pressed="' + !!R[d] + '">' + d + '</button>'; return o; })() + '</div><p class="muted small">Touche un jour pour le marquer comme jeûné.</p></div>';
    else { var nx = nextHijri(function (x) { return x.m === 9 && x.d === 1; }, 400); html += '<div class="callout"><span>Prochain Ramaḍân :</span> <span data-noi18n>' + esc(dLabel(nx)) + '</span>' + (nx ? ' <span>(dans ' + nx.i + ' jours).</span>' : '') + '</div>'; }
    html += '<div class="card"><h3>Jours à rattraper</h3><div class="row"><button class="btn alt" id="qm" aria-label="Retirer un jour">−</button><span class="pill big">' + (S.jeune.qada || 0) + '</span><button class="btn alt" id="qp" aria-label="Ajouter un jour">+</button></div><p class="muted small">Jours de Ramaḍân non jeûnés (maladie, voyage, règles…) à rattraper avant le Ramaḍân suivant.</p></div>' +
      '<h3>Les règles du jeûne</h3>' + J.regles.map(function (x) { return '<details class="card"><summary><strong>' + esc(x[0]) + '</strong></summary><p>' + esc(x[1]) + '</p></details>'; }).join("") +
      '<h3>À la rupture du jeûne</h3>' + formule(J.iftar[0], J.iftar[1], J.iftar[2], J.iftar[3]);
    var lun = nextHijri(function (x, o) { var wd = new Date(Date.UTC(o.y, o.m - 1, o.d)).getUTCDay(); return (wd === 1 || wd === 4) && jeuneLibre(x); }, 50),
      bl = nextHijri(function (x) { return x.d >= 13 && x.d <= 15 && jeuneLibre(x); }, 70), ar = nextHijri(function (x) { return x.m === 12 && x.d === 9; }, 400), ach = nextHijri(function (x) { return x.m === 1 && x.d === 10; }, 400);
    html += '<h3>Les jeûnes recommandés</h3><div class="card">' + ulist(J.suregatoires) + '<p class="muted small">' + esc(J.reserve) + '</p>' +
      '<div class="rk"><b>' + dSpan(lun) + '</b><span>Prochain lundi ou jeudi</span></div><div class="rk"><b>' + dSpan(bl) + '</b><span>Prochain jour blanc</span></div>' +
      '<div class="rk"><b>' + dSpan(ar) + '</b><span>Jour de ʿArafa</span></div><div class="rk"><b>' + dSpan(ach) + '</b><span>ʿÂchoûrâʾ</span></div><p class="muted small">Dates du calendrier Umm al-Qurâ ; elles peuvent différer d\'un jour selon l\'observation locale du croissant.</p></div>' +
      '<h3>Zakât al-fiṭr</h3><div class="card">' + ulist(J.fitr) + '</div><p><a class="btn alt" href="#/zakat">Calculer la zakât sur les biens</a></p>' + srcList(J.sources);
    return { title: "Jeûne", html: html, back: "#/apprendre", tab: "#/apprendre", bind: function (r) {
      $$("[data-jd]", r).forEach(function (b2) { b2.onclick = function () { var d = b2.dataset.jd; if (R[d]) delete R[d]; else R[d] = 1; save(); render(); }; });
      $("#qm", r).onclick = function () { S.jeune.qada = Math.max(0, (S.jeune.qada || 0) - 1); save(); render(); };
      $("#qp", r).onclick = function () { S.jeune.qada = (S.jeune.qada || 0) + 1; save(); render(); };
    } };
  });

  /* ---------------------------------------------------------------- zakât sur les biens (calculateur) */
  var XOF = 655.957;
  /* v2.19.1 : « 10 000,50 », « 10,000.50 », « 10.000 » et les chiffres arabes sont lus correctement ; un séparateur seul suivi de trois chiffres sépare les milliers */
  function num(v) {
    var t = String(v || "").replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 0x6F0; })
      .replace(/\u066B/g, ",").replace(/[\u066C\u060C]/g, " ").replace(/[^\d.,-]/g, "");
    var i = Math.max(t.lastIndexOf(","), t.lastIndexOf(".")), two = t.indexOf(",") >= 0 && t.indexOf(".") >= 0;
    if (i >= 0) {
      var sep = t.charAt(i), one = t.indexOf(sep) === i, mil = !two && (!one || (/^-?[1-9]\d{0,2}$/.test(t.slice(0, i)) && t.length - i === 4));
      t = mil ? t.replace(/[.,]/g, "") : t.slice(0, i).replace(/[.,]/g, "") + "." + t.slice(i + 1);
    }
    var x = parseFloat(t); return isFinite(x) && x > 0 ? x : 0;
  }
  function money(x, cur) { return new Intl.NumberFormat(UIL(), { maximumFractionDigits: 2 }).format(Math.round(x * 100) / 100) + " " + cur; }
  route(/^\/zakat$/, function () {
    var Z = NC().zakat; if (!Z) return { title: "Zakât", html: "", back: "#/apprendre", tab: "#/apprendre" };
    S.zakat = S.zakat || { cur: "€", base: "or", pg: "", ps: "", ep: "", met: "", mar: "", cre: "", det: "", hawl: false };
    var z = S.zakat;
    function f(id, lab, val, help) { return '<label class="f" for="' + id + '">' + lab + '</label><input id="' + id + '" inputmode="decimal" value="' + esc(val || "") + '">' + (help ? '<small class="muted">' + help + '</small>' : ''); }
    var html = '<h2>Zakât sur les biens</h2><p>' + esc(Z.intro) + '</p><div class="card">' +
      '<label class="f" for="zcur">Devise</label><select id="zcur">' + ["€", "FCFA", "$", "£", "DH", "DA", "DT", "KMF", "CHF", "CAD"].map(function (c) { return '<option' + (z.cur === c ? " selected" : "") + '>' + c + '</option>'; }).join("") + '</select>' +
      '<div class="seg3" style="margin-top:.6rem"><button data-zb="or" aria-pressed="' + (z.base !== "argent") + '">Seuil sur l\'or (85 g)</button><button data-zb="argent" aria-pressed="' + (z.base === "argent") + '">Seuil sur l\'argent (595 g)</button></div>' +
      (z.base === "argent" ? f("zps", "Prix d'un gramme d'argent métal", z.ps, "Cours du jour, auprès d'une banque ou d'un bijoutier.") : f("zpg", "Prix d'un gramme d'or", z.pg, "Cours du jour, auprès d'une banque ou d'un bijoutier.")) +
      f("zep", "Épargne et liquidités", z.ep) + f("zmet", "Valeur de l'or et de l'argent possédés", z.met) + f("zmar", "Marchandises destinées à la vente", z.mar) + f("zcre", "Créances que l'on est sûr de recouvrer", z.cre) + f("zdet", "Dettes à payer immédiatement", z.det) +
      '<label class="tcard"><span><b>Ces biens sont possédés depuis une année lunaire complète</b></span><input type="checkbox" class="sw" id="zhawl"' + (z.hawl ? " checked" : "") + '></label>' +
      '<div id="zres" class="zres"></div></div>' + '<h3>À savoir</h3><div class="card">' + ulist(Z.regles) + '</div><div class="callout">' + esc(Z.note) + '</div>' + srcList(Z.sources);
    return { title: "Zakât", html: html, back: "#/apprendre", tab: "#/apprendre", bind: function (r) {
      function calc() {
        ["pg", "ps", "ep", "met", "mar", "cre", "det"].forEach(function (k) { var e = $("#z" + k, r); if (e) z[k] = e.value; });
        z.cur = $("#zcur", r).value; z.hawl = $("#zhawl", r).checked; save();
        var tot = num(z.ep) + num(z.met) + num(z.mar) + num(z.cre) - num(z.det), pr = z.base === "argent" ? num(z.ps) : num(z.pg), nis = pr * (z.base === "argent" ? 595 : 85), cur = z.cur, out;
        var eur = function (x) { return cur === "FCFA" ? ' <span class="muted">(≈ ' + money(x / XOF, "€") + ')</span>' : ''; };
        if (!pr) out = '<p class="muted">' + tr("Indique le prix du gramme pour calculer le seuil.") + '</p>';
        else {
          out = '<div class="rk"><b>' + money(Math.max(0, tot), cur) + eur(Math.max(0, tot)) + '</b><span>' + tr("Total soumis") + '</span></div><div class="rk"><b>' + money(nis, cur) + eur(nis) + '</b><span>' + tr("Seuil (niṣâb)") + '</span></div>';
          if (tot < nis) out += '<p>' + tr("Le total est sous le seuil : la zakât n'est pas due.") + '</p>';
          else if (!z.hawl) out += '<p>' + tr("Le total atteint le seuil. La zakât sera due quand ces biens auront été possédés une année lunaire complète.") + '</p>';
          else out += '<div class="rk big"><b>' + money(tot * .025, cur) + eur(tot * .025) + '</b><span>' + tr("Zakât due (2,5 %)") + '</span></div>';
          if (cur === "FCFA") out += '<p class="muted small">' + tr("Conversion à la parité fixe : 1 € = 655,957 FCFA.") + '</p>';
        }
        $("#zres", r).innerHTML = out;
      }
      $$("input,select", r).forEach(function (e) { e.addEventListener("input", calc); e.addEventListener("change", calc); });
      $$("[data-zb]", r).forEach(function (b) { b.onclick = function () { z.base = b.dataset.zb; save(); render(); }; });
      calc();
    } };
  });

  /* ---------------------------------------------------------------- temps d'écran du profil enfant (fixé par l'adulte) */
  var kidUnlock = 0;
  function kidUsed() { var t = today(); if (!S.kidDay || S.kidDay.d !== t) S.kidDay = { d: t, s: 0 }; return S.kidDay.s; }
  function kidLocked() { var mx = S.settings.kidMax || 0; return isChild() && mx > 0 && Date.now() > kidUnlock && kidUsed() >= mx * 60; }
  function kidLockView() {
    return { title: "À demain", bare: true, html: '<div class="card center"><h2>Le temps de NÛR est terminé pour aujourd\'hui</h2><p>Bravo pour tes efforts. Tu pourras continuer demain.</p>' +
      '<p class="row" style="justify-content:center"><button class="btn" id="kunl">Code parental : 15 minutes de plus</button><a class="btn alt" href="#/profils">Changer de profil</a></p></div>', bind: function (r) {
        $("#kunl", r).onclick = function () { askPin("Code parental").then(function (ok) { if (ok) { kidUnlock = Date.now() + 15 * 60000; render(); } }); };
      } };
  }

  /* ---------------------------------------------------------------- réglages des lots (temps d'écran, voix, vendredi) */
  function lotsSettingsHTML() {
    var kid = isChild(), mx = S.settings.kidMax || 0;
    return '<h3>Accessibilité et rappels</h3>' +
      (kid ? '<div class="card"><strong>Temps d\'écran par jour</strong><p class="muted">Réglage réservé à l\'adulte (code parental).</p><div class="seg3">' + [0, 15, 30, 45, 60].map(function (v) { return '<button data-km="' + v + '" aria-pressed="' + (mx === v) + '">' + (v ? v + " min" : "Sans limite") + '</button>'; }).join("") + '</div><p class="muted small">Utilisé aujourd\'hui : ' + Math.round(kidUsed() / 60) + ' min</p></div>' :
        '<label class="tcard"><span><b>Lire l\'écran à voix haute</b><small>Ajoute un bouton en haut de l\'écran ; utile pour qui ne lit pas encore facilement.</small></span><input type="checkbox" class="sw" id="voix"' + (S.settings.voix ? " checked" : "") + '></label>') +
      '<label class="tcard"><span><b>Écran d\'accueil à l\'ouverture</b><small>Un écran de lumière accueille chaque ouverture ; « Ouvrir NÛR » mène au Quotidien.</small></span><input type="checkbox" class="sw" id="seuilsw"' + (S.settings.seuil !== false ? " checked" : "") + '></label>' +
      '<a class="lcardM" href="#/audio"><span>Récitations hors ligne</span>' + ICO.arrow + '</a>';
  }
  function bindLotsSettings(r) {
    $$("[data-km]", r).forEach(function (b) { b.onclick = function () { askPin("Code parental").then(function (ok) { if (!ok) return; S.settings.kidMax = +b.dataset.km; save(); toast("Temps d'écran enregistré."); render(); }); }; });
    var v = $("#voix", r); if (v) v.onchange = function () { S.settings.voix = v.checked; save(); sayBtn(); };
    var sw = $("#seuilsw", r); if (sw) sw.onchange = function () { S.settings.seuil = sw.checked; save(); toast(sw.checked ? "Écran d'accueil activé." : "Écran d'accueil désactivé."); };
  }
  /* ================================================================ fin v1.6 */
  /* ================================================================ v2.8 : écran d'accueil (seuil) à chaque lancement */
  function seuilStandalone() { try { return matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true; } catch (e) { return false; } }
  function seuilIOS() { var u = navigator.userAgent || ""; return /iphone|ipad|ipod/i.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1); }
  /* v2.20.4 : dans Safari, la progression s'efface après 7 jours sans visite (webkit.org/tracking-prevention) ; l'icône de l'écran d'accueil y échappe */
  function iosWeb() { return seuilIOS() && !seuilStandalone(); }
  var IOS_PAS = '<li>Dans Safari, touche Partager, le carré surmonté d\'une flèche. S\'il n\'apparaît pas, touche d\'abord les trois points près de l\'adresse.</li><li>Choisis « Sur l\'écran d\'accueil ».</li>';
  function seuilBoot() {
    try {
      var force = /[?&]seuil=1/.test(location.search);
      if (!force && (navigator.webdriver || location.hash.replace(/^#/, "") !== "" || (S && S.settings && S.settings.seuil === false))) return;
      if (!window.NurEmblem) return;
      var L = loc(), T = timesFor(L, ymd(Date.now(), L.tz)), mo = moment0(), M = MOM[mo] || MOM.jour, last = "", done = false, svgE, pn, pt, cdv;
      var el = document.createElement("div"); el.id = "seuil"; el.dataset.m = mo; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", tr("Accueil de NÛR"));
      el.innerHTML = '<div class="s-top"><span><span class="ar" lang="ar">نور</span> · NÛR</span><span class="s-hij" data-noi18n>' + esc(hijriStr()) + '</span></div>' +
        '<div class="s-mid"><div class="s-emb">' + NurEmblem.svg({}) + '</div><h1 class="s-name" data-noi18n>NÛR</h1><p class="s-tag">La lumière du Coran, à chaque heure du jour.</p>' +
        '<p class="s-mom" data-noi18n>' + esc(tr(M[0]) + " · " + tr(isChild() ? MOMK[mo] : M[1])) + '</p></div>' +
        '<div class="s-bot"><div class="s-pr"><div><small>Prochaine prière</small>' + (L.def ? '<small data-noi18n> · ' + esc(court(tr(L.name))) + '</small>' : '') + '<b class="s-pn" data-noi18n></b></div><div class="s-cd" data-noi18n><span class="s-cdv">--:--:--</span><small class="s-pt"></small></div></div>' +
        '<button class="s-go" type="button"><span>Ouvrir NÛR</span>' + ICO.arrow + '</button>' +
        (seuilStandalone() ? '' : '<button class="s-inst" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Installer NÛR sur ce téléphone</span></button>' +
          '<div class="s-how" hidden><strong>' + (seuilIOS() ? 'Sur iPhone et iPad' : 'Depuis ton navigateur') + '</strong><ol>' + (seuilIOS() ?
            IOS_PAS + '<li>Touche « Ajouter » : NÛR rejoint tes applications.</li>' :
            '<li>Ouvre le menu du navigateur (les trois points).</li><li>Choisis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ».</li><li>Confirme : NÛR rejoint tes applications.</li>') + '</ol></div>') +
        '<p class="s-foot">Gratuit · Sans publicité · Hors ligne</p></div>';
      svgE = el.querySelector(".nemb"); pn = el.querySelector(".s-pn"); pt = el.querySelector(".s-pt"); cdv = el.querySelector(".s-cdv");
      document.body.appendChild(el); document.body.classList.add("seuil-on"); setBar("#0F2140"); i18n(el);
      loadDict().then(function () { if (done) return; i18n(el); el.setAttribute("aria-label", tr("Accueil de NÛR")); var mm = el.querySelector(".s-mom"); if (mm) mm.textContent = tr(isChild() ? MOMK[mo] : M[1]); last = ""; tick(); }).catch(function () {});
      function p2(n) { return String(n).padStart(2, "0"); }
      function tick() {
        var np = nextPrayer(); if (!np) return;
        if (np.k + np.ts !== last) { last = np.k + np.ts; pn.textContent = tr(np.name); pt.textContent = fmtT(np.ts, np.tz); T = timesFor(L, ymd(Date.now(), L.tz)); }
        NurEmblem.place(svgE, T, L.tz, np.k);
        var sec = Math.max(0, Math.floor((np.ts - Date.now()) / 1000)); cdv.textContent = p2(Math.floor(sec / 3600)) + ":" + p2(Math.floor(sec / 60) % 60) + ":" + p2(sec % 60);
      }
      tick(); var iv = setInterval(tick, 1000);
      function go() {
        if (done) return; done = true; clearInterval(iv);
        if (STORE.onboarded && location.hash !== "#/" && location.hash !== "") location.hash = "#/";
        el.classList.add("out"); document.body.classList.remove("seuil-on"); barFromTop(); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
      }
      var ib = el.querySelector(".s-inst"), how = el.querySelector(".s-how");
      if (ib) ib.onclick = function (ev) {
        ev.stopPropagation();
        if (deferredPrompt) { var dp = deferredPrompt; deferredPrompt = null; dp.prompt(); (dp.userChoice || Promise.resolve({})).then(function (c) { if (c && c.outcome === "accepted") { ib.hidden = true; how.hidden = true; toast("NÛR s'installe sur ton téléphone."); } }).catch(function () {}); }
        else { how.hidden = !how.hidden; el.classList.toggle("how-on", !how.hidden); if (!how.hidden) setTimeout(function () { try { how.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {} }, 80); }
      };
      window.addEventListener("appinstalled", function () { if (ib) ib.hidden = true; if (how) how.hidden = true; });
      var btn = el.querySelector(".s-go"); btn.onclick = go; setTimeout(function () { try { btn.focus({ preventScroll: true }); } catch (e) {} }, 400);
      el.addEventListener("keydown", function (e) { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); go(); } });
      var y0 = null; el.addEventListener("touchstart", function (e) { y0 = e.touches[0].clientY; }, { passive: true });
      el.addEventListener("touchend", function (e) { if (y0 != null && e.changedTouches[0].clientY - y0 < -70) go(); y0 = null; }, { passive: true });
    } catch (e) { var x = document.getElementById("seuil"); if (x) x.parentNode.removeChild(x); document.body.classList.remove("seuil-on"); }
  }


  /* ================================================================
     Structure reprise de MAARIFA (version Android 1.55.02, captures du commanditaire du 16 novembre 2026).
     Reprise fonctionnelle uniquement : textes, visuels et code sont propres à NÛR.
     Écartés : chat de questions et abonnement (décisions du commanditaire). Points à la place du Premium.
     ================================================================ */
  var NOMS_FR = ["Prologue", "La Vache", "La Famille d'Imrân", "Les Femmes", "La Table servie", "Les Bestiaux", "Les Murailles", "Le Butin", "Le Repentir", "Jonas",
    "Houd", "Joseph", "Le Tonnerre", "Abraham", "Al-Hijr", "Les Abeilles", "Le Voyage nocturne", "La Caverne", "Marie", "Ṭâ-Hâ",
    "Les Prophètes", "Le Pèlerinage", "Les Croyants", "La Lumière", "Le Discernement", "Les Poètes", "Les Fourmis", "Le Récit", "L'Araignée", "Les Romains",
    "Louqmân", "La Prosternation", "Les Coalisés", "Saba", "Le Créateur", "Yâ-Sîn", "Les Rangés", "Ṣâd", "Les Groupes", "Le Pardonneur",
    "Les Versets détaillés", "La Consultation", "L'Ornement", "La Fumée", "L'Agenouillée", "Al-Aḥqâf", "Mouḥammad", "La Victoire éclatante", "Les Appartements", "Qâf",
    "Qui éparpillent", "Le Mont", "L'Étoile", "La Lune", "Le Tout Miséricordieux", "L'Événement", "Le Fer", "La Discussion", "L'Exode", "L'Éprouvée",
    "Le Rang", "Le Vendredi", "Les Hypocrites", "La Grande Perte", "Le Divorce", "L'Interdiction", "La Royauté", "La Plume", "Celle qui montre la vérité", "Les Voies d'ascension",
    "Noé", "Les Djinns", "L'Enveloppé", "Le Revêtu d'un manteau", "La Résurrection", "L'Homme", "Les Envoyés", "La Nouvelle", "Les Anges qui arrachent les âmes", "Il s'est renfrogné",
    "L'Obscurcissement", "La Rupture", "Les Fraudeurs", "La Déchirure", "Les Constellations", "L'Astre nocturne", "Le Très-Haut", "L'Enveloppante", "L'Aube", "La Cité",
    "Le Soleil", "La Nuit", "Le Jour montant", "Le Réconfort", "Le Figuier", "L'Adhérence", "La Destinée", "La Preuve", "La Secousse", "Les Coursiers",
    "Le Fracas", "La Course aux richesses", "Le Temps", "Les Calomniateurs", "L'Éléphant", "Qouraych", "L'Ustensile", "L'Abondance", "Les Infidèles", "Le Secours",
    "Les Fibres", "Le Monothéisme pur", "L'Aube naissante", "Les Hommes"];
  function nomSens(n) { return NOMS_FR[n - 1] || ""; }
  function setDef(o, k, v) { if (o[k] === undefined || o[k] === null) o[k] = v; }
  function stt() {
    var s = S.settings;
    setDef(s, "routine", { hadith: true, dhikr: true, lecture: true });
    setDef(s, "alerts", { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true });
    setDef(s, "rappels", { prieres: false, routine: false, verset: false });
    setDef(s, "layers", { phon: true, fr: true });
    return s;
  }
  function appId() {
    if (!STORE.appId) {
      var u = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
      STORE.appId = u; save();
    }
    return STORE.appId;
  }
  /* jeu d'icônes cohérent (24 × 24, traits de 1,5 px) : [trait principal, accent doré]. Aucune figure d'être vivant. */
  var IP = {
    book: ["M12 6.5C10 5 7 4.5 3.5 4.75v13.5C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.75V4.75C17 4.5 14 5 12 6.5z", "M12 6.5V20M6.5 9c1.2 0 2.2.2 3 .6M17.5 9c-1.2 0-2.2.2-3 .6"],
    mosque: ["M3 20.5h18M5 20.5v-7h14v7M7 13.5C5.8 10 8.5 8.2 12 5.75c3.5 2.45 6.2 4.25 5 7.75", "M12 5.75V3M10 20.5V18a2 2 0 0 1 4 0v2.5"],
    moon: ["M20.2 14.2A8.5 8.5 0 1 1 9.8 3.8a6.8 6.8 0 0 0 10.4 10.4z", "M17.5 4v4.5M15.25 6.25h4.5"],
    quran: ["M5 5.5a2 2 0 0 1 2-2h12V17H7a2 2 0 0 0-2 1.75zM5 18.75a1.8 1.8 0 0 0 2 1.75h12V17", "M12.2 6.9L15.5 10.2L12.2 13.5L8.9 10.2ZM14.5 7.9L14.5 12.5L9.9 12.5L9.9 7.9Z"],
    grid: ["M5 3.8h4.1a1.2 1.2 0 0 1 1.2 1.2v4.1a1.2 1.2 0 0 1-1.2 1.2h-4.1a1.2 1.2 0 0 1-1.2-1.2v-4.1a1.2 1.2 0 0 1 1.2-1.2zM14.9 3.8h4.1a1.2 1.2 0 0 1 1.2 1.2v4.1a1.2 1.2 0 0 1-1.2 1.2h-4.1a1.2 1.2 0 0 1-1.2-1.2v-4.1a1.2 1.2 0 0 1 1.2-1.2zM5 13.8h4.1a1.2 1.2 0 0 1 1.2 1.2v4.1a1.2 1.2 0 0 1-1.2 1.2h-4.1a1.2 1.2 0 0 1-1.2-1.2v-4.1a1.2 1.2 0 0 1 1.2-1.2z", "M17 13l4 4-4 4-4-4z"],
    coin: ["M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0ZM12 6.25A5.75 5.75 0 0 1 17.75 12", "M12 8.5Q12 12 15.5 12Q12 12 12 15.5Q12 12 8.5 12Q12 12 12 8.5z"],
    beads: ["M12.6 3.8a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0ZM15.6 6a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0ZM16.8 9.5a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0ZM15.6 13a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0ZM5.9 13a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0ZM4.8 9.5a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0ZM5.9 6a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0ZM8.9 3.8a1.2 1.2 0 1 0 2.5 0a1.2 1.2 0 1 0 -2.5 0Z", "M12 14.5v2.5M10.25 21l.75-4h2l.75 4M12 17v4"],
    compass: ["M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0ZM12 3.5v1.5M12 19v1.5M3.5 12H5M19 12h1.5", "M15.5 8.5l-2.2 4.8-4.8 2.2 2.2-4.8z"],
    pen: ["M4 20l1-4.5L16 4.5a1.8 1.8 0 0 1 2.6 0l.9.9a1.8 1.8 0 0 1 0 2.6L8.5 19z", "M14 6.5l3.5 3.5M13 20h7"],
    doc: ["M7 3.5h7.5L18.5 7.5V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5zM14.5 3.5v4h4", "M8.75 11.5h6.5M8.75 14.25h6.5M8.75 17h3.5"],
    lantern: ["M8.5 8h7M9 8l-1.75 4.75L9 18h6l1.75-5.25L15 8M8.5 18h7M10 20.75h4V18h-4zM9 8c.3-2 1.6-3 3-3.5 1.4.5 2.7 1.5 3 3.5M12 4.5V2.75", "M12 10.25c1.4 1.6 1.4 3.2 0 4.75-1.4-1.55-1.4-3.15 0-4.75z"],
    refresh: ["M19.75 10.5A8 8 0 0 0 5.3 7.5L4 9.25M4.25 13.5A8 8 0 0 0 18.7 16.5L20 14.75", "M4 5v4.25h4.25M20 19v-4.25h-4.25"],
    mail: ["M5 5.5h14A1.5 1.5 0 0 1 20.5 7v10a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17V7A1.5 1.5 0 0 1 5 5.5z", "M4 6.25l8 6.5 8-6.5"],
    onde: ["M4 14v-4M8 17V7M16 17V7M20 14v-4", "M12 20V4"],
    eclat: ["M12 3L14.6 9.4L21 12L14.6 14.6L12 21L9.4 14.6L3 12L9.4 9.4Z", "M12 10.5L13.5 12L12 13.5L10.5 12Z"],
    heart: ["M12 20S4 15.3 4 9.4A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 20 9.4C20 15.3 12 20 12 20z", "M7 9.75A1.9 1.9 0 0 1 8.9 7.85"],
    layers: ["M12 3.5L20.5 8 12 12.5 3.5 8z", "M3.5 12l8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5"],
    cal: ["M5.5 5h13A1.5 1.5 0 0 1 20 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V6.5A1.5 1.5 0 0 1 5.5 5zM4 9.5h16M8 3v3.5M16 3v3.5", "M14.5 16.3a3 3 0 1 1-2.3-4.3 2.5 2.5 0 0 0 2.3 4.3z"],
    star: ["M11 4.5Q11 13 19.5 13Q11 13 11 21.5Q11 13 2.5 13Q11 13 11 4.5Z", "M18.5 3.5v4M16.5 5.5h4M19 18.5v2M18 19.5h2"],
    glossary: ["M6 3.5h9a3 3 0 0 1 3 3v14H9a3 3 0 0 1-3-3z", "M9.25 8.5h5.5M9.25 12h3.5"],
    audio: ["M4.5 15v-3a7.5 7.5 0 0 1 15 0v3M4.5 14h2a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1zM19.5 14h-2a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1z", "M10.25 12v3M12 10.75v5.5M13.75 12v3"],
    path: ["M7 19h4.5a3.5 3.5 0 0 0 0-7h-1a3.5 3.5 0 0 1 0-7H16", "M3.2 19a1.8 1.8 0 1 0 3.5 0a1.8 1.8 0 1 0 -3.5 0ZM19 2.25l2.75 2.75L19 7.75 16.25 5z"],
    drop: ["M12 3.5c3.5 4.3 6 7.3 6 10.5a6 6 0 0 1-12 0c0-3.2 2.5-6.2 6-10.5z", "M9 14.25a3 3 0 0 0 2.75 2.75"],
    flower: ["M12 12Q14.8 7.2 12 3Q9.2 7.2 12 12zM12 12Q17.4 10.6 18.4 5.6Q13.4 6.6 12 12zM12 12Q16.8 14.8 21 12Q16.8 9.2 12 12zM12 12Q13.4 17.4 18.4 18.4Q17.4 13.4 12 12zM12 12Q9.2 16.8 12 21Q14.8 16.8 12 12zM12 12Q6.6 13.4 5.6 18.4Q10.6 17.4 12 12zM12 12Q7.2 9.2 3 12Q7.2 14.8 12 12zM12 12Q10.6 6.6 5.6 5.6Q6.6 10.6 12 12z", "M10.4 12a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0Z"],
    user: ["M12 3C13.5 7.5 18.5 9.5 18.5 14.5A6.5 6.5 0 0 1 5.5 14.5C5.5 11 9.5 9 12 3z", "M12 11.5C12.6 13.5 14.5 14.25 14.5 16A2.5 2.5 0 0 1 9.5 16C9.5 14.5 11 13.75 12 11.5z"],
    school: ["M3.25 20.5h17.5M4.75 20.5v-10h14.5v10M3.5 10.5h17M8 10.5c0-3 2.2-4.5 4-5.75 1.8 1.25 4 2.75 4 5.75M12 4.75V3", "M7 20.5v-4a2 2 0 0 1 4 0v4M13 20.5v-4a2 2 0 0 1 4 0v4"],
    download: ["M4.5 16.5V19a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2.5", "M12 4v11M7.5 10.75L12 15l4.5-4.25"]
  };
  function ic(n, sz) { return '<svg class="ic" viewBox="0 0 24 24" width="' + (sz || 24) + '" height="' + (sz || 24) + '" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="' + IP[n][0] + '"/><path class="a" d="' + IP[n][1] + '"/></g></svg>'; }
  var ICO = {
    speaker: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/></svg>',
    belloff: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M6 16V11a6 6 0 0 1 9.5-4.9M18 11v5l1.5 2h-15M10 20a2 2 0 0 0 4 0M4 4l16 16"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="10" cy="17" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    bm: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M7 4h10v16l-5-4-5 4z"/></svg>',
    bmon: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M7 4h10v16l-5-4-5 4z"/></svg>',
    share: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M14 5l6 6-6 6M20 11H10a6 6 0 0 0-6 6v1"/></svg>',
    note: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M4 5h16v11H9l-5 4z"/></svg>',
    more: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/></svg>',
    list: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6" y="4" width="12" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9 9h6M9 13h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.5 12 6zM12 6v14.5"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M12 21s-6-5.5-6-10a6 6 0 1 1 12 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2" fill="currentColor"/></svg>',
    arrow: '<span class="arr" aria-hidden="true">→</span>'
  };

  /* ---------------------------------------------------------------- feuille modale (paramètres, actions) */
  function openSheet(title, html, bind) {
    closeSheet();
    var w = document.createElement("div"); w.className = "mwrap"; w.id = "mwrap";
    w.innerHTML = '<div class="msheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="row between"><h3 style="margin:0">' + esc(title) + '</h3><button class="iconbtn" id="mclose" aria-label="Fermer">×</button></div>' + html + '</div>';
    document.body.appendChild(w);
    w.addEventListener("click", function (e) { if (e.target === w) closeSheet(); });
    $("#mclose", w).onclick = function () { closeSheet(); };
    if (bind) bind(w);
    i18n(w);
    onLeave(function () { closeSheet(true); });
    return w;
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.getElementById("mwrap")) closeSheet(); });
  var sheetDirty = false;
  function closeSheet(silent) { var w = document.getElementById("mwrap"); if (w) w.remove(); recOff(); if (sheetDirty && silent !== true) { sheetDirty = false; render(); } else if (silent === true) sheetDirty = false; }

  /* ---------------------------------------------------------------- routine du jour, dans l'ordre de MAARIFA */
  var STEPS = [["verset", "Un verset à méditer", 2], ["dhikr", "Un dhikr à répéter", 3], ["hadith", "Un hadith à comprendre", 4], ["lecture", "Quelques versets à lire", 1]];
  function activeSteps() { var r = stt().routine; return STEPS.filter(function (s) { return s[0] === "verset" || r[s[0]] !== false; }); }
  function firstPos(d) { var A = activeSteps(); for (var i = 0; i < A.length; i++) if (!d.f[A[i][0]]) return i + 1; return A.length + 1; }
  function posOf(k) { var A = activeSteps(); for (var i = 0; i < A.length; i++) if (A[i][0] === k) return i + 1; return 1; }

  function chips3(T, L) {
    var b = ymd(Date.now(), L.tz); T = timesFor(L, b);
    if (T.maghrib === T.maghrib && Date.now() >= T.maghrib) T = timesFor(L, addDays(b, 1)); // après le Maghrib : horaires du lendemain
    return '<div class="chips3"><div><span>Imsak</span><b>' + fmtT(T.fajr - 6e5, L.tz) + '</b></div><div><span>Chourouq</span><b>' + fmtT(T.sunrise, L.tz) + '</b></div><div><span>Iftar</span><b>' + fmtT(T.maghrib, L.tz) + '</b></div></div>';
  }
  function initiale() { var p = prof(); return p && p.nom ? p.nom.charAt(0).toUpperCase() : ""; }
  function ECOLE() { return '<div class="ecole">' + ic("school", 18) + '<span>Présenté selon l\'école malikite ; les écoles hanafite, chafiite et hanbalite peuvent différer. <a href="#/ecoles">Les 4 écoles</a></span></div>'; }
  function avat() { var i = initiale(); return i ? esc(i) : ic("user", 20); }

  /* v1.9 : ambiance selon le moment, le jour et le profil */
  function moment(T) {
    var n = Date.now();
    if (!(T.fajr === T.fajr)) return "jour";
    if (n >= T.fajr && n < T.sunrise) return "aube";
    if (n >= T.sunrise && n < T.dhuhr) return "matin";
    if (n >= T.dhuhr && n < T.maghrib) return "jour";
    if (n >= T.maghrib && n < T.isha) return "soir";
    return "nuit";
  }
  var MOM = {
    aube: ["L'aube se lève", "Commence par le Fajr, puis un verset court.", "#/reciter/112", "Lire une sourate courte"],
    matin: ["Belle matinée", "Le bon moment pour apprendre une leçon.", "#/apprendre", "Ouvrir mon parcours"],
    jour: ["Au cœur de la journée", "Une pause brève : un dhikr, puis tu reprends.", "#/dhikr", "Faire mon dhikr"],
    soir: ["Le soleil se couche", "Le temps de la gratitude et du bilan du jour.", "#/aimer", "Gratitude et invocations"],
    nuit: ["Douce nuit", "Lis Âyat al-Koursî avant de dormir, puis repose-toi.", "#/reciter/2?a=253", "Lire Âyat al-Koursî"]
  };
  var MOMK = {
    aube: "La lanterne s'allume avec le jour !", matin: "Prêt pour une petite leçon ?", jour: "Une étoile t'attend aujourd'hui.", soir: "Raconte ce qui t'a rendu heureux aujourd'hui.", nuit: "Récite Al-Ikhlâṣ avant de dormir."
  };
  function jourSpecial(L) {
    var b = ymd(Date.now(), L.tz), h = hNum(b), wd = new Intl.DateTimeFormat("en-US", { timeZone: L.tz, weekday: "short" }).format(new Date()), p = prof(), t = p && p.type;
    if (h.m === 10 && h.d === 1) return ["Aïd al-Fiṭr moubârak", "Le jour de la fête de la rupture du jeûne.", "Bukhârî 956", 1];
    if (h.m === 12 && h.d === 10) return ["Aïd al-Aḍḥâ moubârak", "Le jour de la fête du sacrifice.", "Bukhârî 956", 1];
    if (h.m === 9) return ["Ramadân, jour " + h.d, "Le mois où le Coran a été révélé.", "Coran 2:185", 1];
    if (h.m === 12 && h.d === 9) return ["Jour de ʿArafa", "Pour celui qui n'est pas en pèlerinage, le jeûne de ce jour efface les fautes de l'année passée et de l'année à venir.", "Muslim 1162b", 1];
    if (h.m === 1 && h.d === 9) return ["Tâsoûʿâʾ", "Il est recommandé de jeûner aujourd'hui et demain, jour de ʿÂchoûrâʾ.", "Muslim 1134a", 1];
    if (h.m === 1 && h.d === 10) return ["ʿÂchoûrâʾ", "Il est recommandé de jeûner aujourd'hui : ce jeûne efface les fautes de l'année précédente.", "Muslim 1162b", 1];
    if (h.m === 12 && h.d <= 9) return ["Les dix jours de Dhoû al-hijja", "Les œuvres pieuses y sont les plus aimées de Dieu.", "Bukhârî 969", 1];
    if (wd === "Fri") return ["Djoumouʿa moubâraka", t === "femme" || t === "fille" ? "La prière du vendredi n'est pas obligatoire pour la femme ; elle peut y assister. Lis Al-Kahf." : "Pense à la prière du vendredi à la mosquée et à la sourate Al-Kahf.", "Coran 62:9"];
    if (h.m === 12 && h.d >= 11 && h.d <= 13) return ["Les jours de Tachrîq", "La fête se prolonge : on mange, on boit et on ne jeûne pas.", "Muslim 1141a", 1];
    if (!jeuneLibre(h)) return null;
    if (h.d >= 13 && h.d <= 15) return ["Les jours blancs", "Il est recommandé de jeûner les 13, 14 et 15 du mois hégirien.", "Tirmidhî 761", 1];
    if (wd === "Mon" || wd === "Thu") return [wd === "Mon" ? "Lundi" : "Jeudi", "Un jour où le jeûne est recommandé, si tu le peux.", "Tirmidhî 747"];
    if (h.m === 10) return ["Les six jours de chawwâl", "Il est recommandé de jeûner six jours de ce mois, à la suite ou séparément.", "Muslim 1164a", 1];
    return null;
  }
  function momBar() {
    if (document.getElementById("momline")) return;
    var ml = document.createElement("div"); ml.id = "momline"; ml.setAttribute("role", "note"); document.body.appendChild(ml);
    setInterval(function () { document.body.dataset.moment = moment0(); momLine(); }, 60000);
  }
  function momLine() { var m = document.getElementById("momline"); if (!m) return; var mo = document.body.dataset.moment || "jour", M = MOM[mo]; m.textContent = tr(isChild() ? MOMK[mo] : M[1]); }
  function moment0() { var L = loc(); try { return moment(timesFor(L, ymd(Date.now(), L.tz))); } catch (e) { return "jour"; } }

  /* ================================================================ v2.0 : constellation, 99 noms, jeux, quêtes */
  function rnd(i) { var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
  /* sept étoiles dessinent une figure (croissant, lanterne, arche, chemin) ; celles qui restent à allumer sont esquissées */
  var FIG = [
    [[.64, -.77], [-.42, -.91], [-1, 0], [-.42, .91], [.64, .77], [-.1, .42], [-.1, -.42]],
    [[0, -1], [.5, -.42], [.66, .2], [.34, .92], [-.34, .92], [-.66, .2], [-.5, -.42]],
    [[-.66, .92], [-.66, .05], [-.42, -.6], [0, -1], [.42, -.6], [.66, .05], [.66, .92]],
    [[-1, .82], [-.58, .34], [-.24, .5], [.06, -.08], [.4, .08], [.62, -.46], [1, -.88]]
  ];
  function constSVG(n, big) {
    var W = 320, H = big ? 110 * Math.max(1, Math.min(3, Math.ceil(n / 21))) : 150, R = big ? 36 : 44, line = "", ghost = "", dots = "", tw = "", bg = "", i, k;
    function f(v) { return +v.toFixed(1); }
    function at(i) { var g = Math.floor(i / 7), p = FIG[g % 4][i % 7]; return [f(55 + (g % 3) * 105 + p[0] * R), f((big ? 55 + Math.floor(g / 3) % 3 * 110 : 75) + p[1] * R)]; }
    function c(p, r) { return "M" + f(p[0] - r) + " " + p[1] + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0z"; }
    var end = n && n % 21 === 0 ? n : Math.floor(n / 7) * 7 + 7;
    for (i = 0; i < end; i++) {
      var p = at(i), j = i % 7, seg = j ? "M" + at(i - 1) + "L" + p : "";
      if (j === 6 && Math.floor(i / 7) % 4 < 2) seg += "L" + at(i - 6);
      if (i >= n) { ghost += seg + c(p, 1.6); continue; }
      line += seg;
      if (j === 6) tw += '<path class="tw" d="M' + p[0] + " " + f(p[1] - 8) + "Q" + p + " " + f(p[0] + 8) + " " + p[1] + "Q" + p + " " + p[0] + " " + f(p[1] + 8) + "Q" + p + " " + f(p[0] - 8) + " " + p[1] + "Q" + p + " " + p[0] + " " + f(p[1] - 8) + 'z"/>';
      else dots += c(p, 2.2);
    }
    for (k = 0; k < 46; k++) bg += c([Math.round(rnd(k + 500) * W), Math.round(rnd(k + 900) * H)], k % 5 ? .5 : .9);
    return '<svg class="constel" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><rect width="' + W + '" height="' + H + '" rx="10" fill="#234A86"/>' +
      '<path d="' + bg + '" fill="#D5DFEA" opacity=".4"/><path d="' + ghost + '" fill="none" stroke="#D5DFEA" stroke-width=".7" stroke-dasharray="1.5 2.5" opacity=".75"/>' +
      '<path d="' + line + '" fill="none" stroke="#E6BE6A" stroke-opacity=".7" stroke-width=".8" stroke-linejoin="round"/><path d="' + dots + '" fill="#FAF6EC"/><g fill="#E6BE6A">' + tw + '</g></svg>';
  }
  route(/^\/constellation$/, function () {
    var n = stars().length, nc = Math.floor(n / 7);
    var html = '<h2>Ma constellation</h2><p class="muted">Chaque jour où tu accomplis au moins un objectif allume une étoile. Sept étoiles forment une constellation.</p>' + constSVG(Math.min(n, 63), true) +
      '<div class="projG" style="margin-top:.8rem"><div><b>' + n + '</b><span>étoiles allumées</span></div><div><b>' + nc + '</b><span>constellations</span></div></div>' +
      (n > 63 ? '<p class="muted small">Les 63 dernières étoiles sont affichées.</p>' : '') +
      '<p class="muted small" style="margin-top:.8rem">Une étoile manquée ne s\'éteint jamais : ton ciel ne fait que grandir.</p><button class="btn alt" id="csh">Partager mon ciel</button>';
    return { title: "Constellation", html: html, back: "#/", tab: "#/", bind: function (r) {
      $("#csh", r).onclick = function () { var t = tr("J'ai allumé {0} étoiles avec NÛR.").replace("{0}", n); if (navigator.share) navigator.share({ text: t }).catch(function () {}); else { try { navigator.clipboard.writeText(t); toast("Texte copié."); } catch (e) {} } };
    } };
  });
  route(/^\/noms$/, function () {
    var N = NC().noms || [], k = Math.min(99, stars().length + 1);
    var html = '<h2>Les 99 noms de Dieu</h2><p class="muted">Un nom se dévoile pour chaque jour de régularité. Médite-le, puis invoque Dieu par ce nom.</p><p class="muted small">« Dieu a quatre-vingt-dix-neuf noms. » Source : Bukhârî 2736. Liste rapportée par at-Tirmidhî (3507).</p>' +
      '<div class="pill gold" style="display:inline-block;margin:.3rem 0 .8rem">' + k + ' / 99</div><div class="ngrid">' + N.map(function (x, i) {
        return i < k ? '<details class="ncard"><summary><span class="nn">' + (i + 1) + '</span><span class="nar" lang="ar" dir="rtl">' + esc(x[0]) + '</span><span class="ph">' + esc(x[1]) + '</span></summary><p>' + esc(x[2]) + '</p></details>' : '<div class="ncard locked"><span class="nn">' + (i + 1) + '</span><span class="nar" aria-hidden="true">✧</span></div>';
      }).join("") + '</div>';
    return { title: "99 noms", html: html, back: "#/mediter", tab: "#/mediter" };
  });
  var GLY = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي".split(""), jeu = null;
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function jeuWin() { S.jeux = S.jeux || {}; var k = today(); S.jeux[k] = (S.jeux[k] || 0) + 1; save(); }
  route(/^\/jeux$/, function () {
    var html = '<h2>Jeux d\'apprentissage</h2><p class="muted">Pour apprendre en jouant, quelques minutes. Pas de classement, pas de chrono.</p>' +
      '<a class="card plain-link hcard" href="#/jeux/lettre"><span class="oi">' + ic("glossary", 22) + '</span><div><strong>Reconnais la lettre</strong><div class="muted">Trouve le nom de la lettre arabe.</div></div></a>' +
      '<a class="card plain-link hcard" href="#/jeux/ordre"><span class="oi">' + ic("quran", 22) + '</span><div><strong>Remets la sourate dans l\'ordre</strong><div class="muted">Touche les versets du premier au dernier.</div></div></a>';
    return { title: "Jeux", html: html, back: "#/apprendre", tab: "#/apprendre" };
  });
  route(/^\/jeux\/lettre$/, function () {
    var Nm = NC().lettresAr || [];
    if (!jeu || jeu.t !== "l") { var i = Math.floor(Math.random() * 28), oth = shuf(GLY.map(function (_, k) { return k; }).filter(function (k) { return k !== i; })).slice(0, 3); jeu = { t: "l", i: i, op: shuf([i].concat(oth)), ok: null }; }
    var html = '<h2>Reconnais la lettre</h2><div class="glyph" lang="ar">' + GLY[jeu.i] + '</div><div class="ogrid">' + jeu.op.map(function (k) {
      return '<button class="ocell gopt' + (jeu.ok !== null && k === jeu.i ? " done" : "") + (jeu.ok === false && k === jeu.pick ? " bad" : "") + '" data-g="' + k + '"><span class="nar" lang="ar" dir="rtl">' + esc(Nm[k] || "") + '</span></button>';
    }).join("") + '</div>' + (jeu.ok === null ? '' : '<p>' + (jeu.ok ? "Bravo, c'est juste !" : "Ce n'est pas celle-là : la bonne réponse est mise en évidence.") + '</p><button class="btn" id="gn">Lettre suivante</button>');
    return { title: "Jeux", html: html, back: "#/jeux", tab: "#/apprendre", bind: function (r) {
      $$("[data-g]", r).forEach(function (b) { b.onclick = function () { if (jeu.ok !== null) return; jeu.pick = +b.dataset.g; jeu.ok = jeu.pick === jeu.i; if (jeu.ok) jeuWin(); render(); }; });
      var gn = $("#gn", r); if (gn) gn.onclick = function () { jeu = null; render(); };
    } };
  });
  route(/^\/jeux\/ordre$/, function () {
    return loadQ().then(function (q) {
      var P = [112, 113, 114, 103, 108, 110, 111, 106, 107, 109];
      if (!jeu || jeu.t !== "o") { var n = P[Math.floor(Math.random() * P.length)]; jeu = { t: "o", n: n, ord: shuf(q.byN[n].v.map(function (_, k) { return k; })), got: 0, err: -1 }; }
      var su = q.byN[jeu.n], fin = jeu.got >= su.v.length;
      var html = '<h2>Remets la sourate dans l\'ordre</h2><p><b>' + esc(su.fr) + '</b> <span class="ar" lang="ar">' + esc(su.ar) + '</span></p>' + (fin ? '' : '<p class="muted">Touche le verset ' + (jeu.got + 1) + '.</p>') + '<div class="vord">' + jeu.ord.map(function (k) {
        var done = k < jeu.got, v = su.v[k];
        return '<button class="vo' + (done ? " done" : "") + (jeu.err === k ? " bad" : "") + '" data-o="' + k + '"' + (done ? ' disabled' : '') + '><span class="nn">' + (done ? k + 1 : "?") + '</span><span class="ar" lang="ar" dir="rtl">' + esc(String(Array.isArray(v) ? v[1] : (typeof v === "string" ? v : (v.ar || v.t || ""))).replace(/[\s\u00a0]*[\u0660-\u0669\u06F0-\u06F9]+\s*$/, "")) + '</span></button>';
      }).join("") + '</div>' + (fin ? '<p>Bravo, la sourate est complète !</p><button class="btn" id="gn">Une autre sourate</button>' : '');
      return { title: "Jeux", html: html, back: "#/jeux", tab: "#/apprendre", bind: function (r) {
        $$("[data-o]", r).forEach(function (b) { b.onclick = function () { var k = +b.dataset.o; if (k === jeu.got) { jeu.got++; jeu.err = -1; if (jeu.got >= su.v.length) jeuWin(); } else jeu.err = k; render(); }; });
        var gn = $("#gn", r); if (gn) gn.onclick = function () { jeu = null; render(); };
      } };
    });
  });
  function quete() {
    var L = loc(), b = ymd(Date.now(), L.tz), h = hNum(b), last = function (n, f) { var c = 0; for (var i = 0; i < n; i++) { var d = S.days[dayKey(addDays(b, -i))]; if (d && f(d)) c++; } return c; };
    if (h.m === 9) return ["Quête du Ramadân", "Lire le Coran chaque jour du mois", last(h.d, function (d) { return d.f.lecture; }), 30];
    if (h.m === 12 && h.d <= 10) return ["Quête de Dhoû al-hijja", "Un dhikr chaque jour des dix premiers jours", last(h.d, function (d) { return d.f.dhikr; }), 10];
    var g = 0; S.jeux = S.jeux || {}; for (var i = 0; i < 7; i++) g += Math.min(1, S.jeux[dayKey(addDays(b, -i))] || 0);
    return ["Quête de la semaine", "5 jours d'objectifs et 3 jours de jeux", Math.min(5, last(7, function (d) { return d.p > 0; })) + Math.min(3, g), 8];
  }

  /* v2.17 : pages fixes. Une page longue se divise en sous-onglets ; chaque partie tient dans l'écran, seule une liste ou une lecture défile. */
  var SEG = {};
  function segs(key, parts) {
    parts = parts.filter(function (p) { return p[1]; });
    var on = Math.min(SEG[key] || 0, parts.length - 1);
    return '<div class="segs" role="tablist" data-seg="' + key + '">' + parts.map(function (p, i) { return '<button type="button" role="tab" id="sg-' + key + i + '" aria-controls="pn-' + key + i + '" aria-selected="' + (i === on) + '"' + (i === on ? '' : ' tabindex="-1"') + '>' + p[0] + '</button>'; }).join("") + '</div>' +
      parts.map(function (p, i) { return '<section class="pane" role="tabpanel" id="pn-' + key + i + '" aria-labelledby="sg-' + key + i + '"' + (i === on ? '' : ' hidden') + '>' + p[1] + '</section>'; }).join("");
  }
  function segGo(b) {
    var bar = b.parentNode, i = [].indexOf.call(bar.children, b), key = bar.dataset.seg, main = $("#main");
    if (b.getAttribute("aria-selected") === "true") { pageTop(); return; }
    SEG[key] = i;
    [].forEach.call(bar.children, function (x, j) { x.setAttribute("aria-selected", String(j === i)); x.tabIndex = j === i ? 0 : -1; });
    $$(".pane", main).forEach(function (p, j) { p.hidden = j !== i; });
    main.scrollTop = 0; fitPage();
    main.dispatchEvent(new CustomEvent("nur:seg", { detail: { key: key, i: i } }));
  }
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("#main .segs button"); if (b) segGo(b); });
  document.addEventListener("keydown", function (e) {
    var b = e.target.closest && e.target.closest(".segs button"); if (!b || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    var fwd = (e.key === "ArrowRight") !== (document.documentElement.dir === "rtl"), n = fwd ? b.nextElementSibling : b.previousElementSibling;
    if (n) { e.preventDefault(); segGo(n); n.focus({ preventScroll: true }); }
  });
  function pageTop() { $("#main").scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" }); }
  /* Page à peine plus haute que l'écran : on resserre les espacements, jamais le texte. Si cela ne suffit pas, elle garde son aération et défile. */
  function fitPage() {
    var m = $("#main"); if (!m) return;
    m.classList.remove("serre", "dense");
    function over() { return m.scrollHeight - m.clientHeight; }
    var o = over(); document.documentElement.classList.toggle("longue", o > m.clientHeight * .45);
    if (o >= 2 && o <= m.clientHeight * .45) { m.classList.add("serre"); if (over() >= 2) { m.classList.add("dense"); if (over() > 1) m.classList.remove("serre", "dense"); } }
    cadran();
  }
  /* Taille de l'écran : une forte baisse de hauteur, champ actif, signale le clavier ; les onglets lui laissent la place. */
  var fitT, fitW = innerWidth, fitH = innerHeight;
  addEventListener("resize", function () {
    if (innerWidth !== fitW) { fitW = innerWidth; fitH = innerHeight; }
    fitH = Math.max(fitH, innerHeight);
    var a = document.activeElement, kb = matchMedia("(pointer: coarse)").matches && fitH - innerHeight > 150 && !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName);
    document.documentElement.classList.toggle("clavier", kb);
    clearTimeout(fitT); if (!kb) fitT = setTimeout(fitPage, 120);
  });
  /* ---------------------------------------------------------------- QUOTIDIEN (accueil) */
  /* v2.10 : chaque minute, seul le compte à rebours change ; la page n'est reconstruite que si la prière, le moment ou le jour changent. */
  var HOMESIG = "";
  function homeSig() { var L = loc(), np = nextPrayer(), T = timesFor(L, ymd(Date.now(), L.tz)); return JSON.stringify(ymd(Date.now(), L.tz)) + moment(T) + (np ? np.k + np.ts : "") + (isChild() ? "k" : ""); }
  function homeTick() {
    if (homeSig() !== HOMESIG || !$("#main .cadran")) { render(); return; }
    cadran(true);
  }
  /* v2.20 : le cadran du jour. Vingt-quatre heures, midi en haut ; les cinq prières y sont à leur heure réelle, l'arc doré va du lever au coucher du soleil
     et l'aiguille dit l'heure qu'il est. Dessin fixe, retracé une fois par minute ; ses dimensions suivent la place laissée par l'écran. */
  var CAD = { w: 0, h: 0 };
  function octo(x, y, R) { var d = ""; for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, q = i % 2 ? R * .765 : R; d += (i ? "L" : "M") + (x + Math.sin(a) * q).toFixed(1) + " " + (y - Math.cos(a) * q).toFixed(1); } return d + "Z"; }
  function court(n) { return n.replace(/\s*[（(].*$/, ""); }
  function suivi() { return !fPause() && (isChild() ? !!stt().prayerTrack : !stt().prayerOff); }
  function dansT(ts) { var m = Math.max(0, Math.round((ts - Date.now()) / 60000)); return tr(m < 60 ? "dans " + m + " min" : "dans " + countdown(ts)); }
  function cadranHTML(W, H) {
    var L = loc(), T = timesFor(L, ymd(Date.now(), L.tz)), np = nextPrayer(), d = dayRec(), on = suivi(), now = Date.now();
    function hd(ts) { return (NurEmblem.hourIn(ts, L.tz) - 12) * 15; }
    var PR = ORDER.filter(function (o) { return T[o[0]] === T[o[0]]; }).map(function (o) { var nx = !!np && np.k === o[0], ts = nx ? np.ts : T[o[0]]; return { k: o[0], n: court(tr(o[1])), ts: ts, nx: nx, past: !nx && ts <= now, ok: !!d.pr[o[0]], a: hd(ts) }; });
    var low = PR.some(function (p) { return Math.cos(p.a * Math.PI / 180) < -.8; }), up = 46, dn = low ? 44 : 16;
    var r = Math.max(72, Math.min(W / 2 - (PR.some(function (p) { return fmtT(p.ts, L.tz).length > 5; }) ? 90 : 78), (H - up - dn) / 2, 150)), cx = W / 2, cy = up + r + Math.max(0, (H - up - dn - 2 * r) / 2), ri = r * (r < 105 ? .62 : .57);
    function pt(a, q) { a = a * Math.PI / 180; return [cx + Math.sin(a) * q, cy - Math.cos(a) * q]; }
    function P2(p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }
    function arc(a, b, q) { return "M" + P2(pt(a, q)) + "A" + q.toFixed(1) + " " + q.toFixed(1) + " 0 " + (((b - a) % 360 + 360) % 360 > 180 ? 1 : 0) + " 1 " + P2(pt(b, q)); }
    var fin = "", gros = "", i, g = '<g fill="none" stroke="var(--line)">';
    [0, 45, 22.5, 67.5].forEach(function (k) { g += '<path' + (k % 45 ? ' opacity=".5"' : '') + ' d="M' + [0, 90, 180, 270].map(function (q) { return P2(pt(k + q, r - 14)); }).join("L") + 'Z"/>'; });
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 14) + '"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 6) + '"/></g>';
    for (i = 0; i < 96; i++) { var seg = "M" + P2(pt(i * 3.75, r + 6)) + "L" + P2(pt(i * 3.75, i % 4 ? r : r - 6)); if (i % 4) fin += seg; else gros += seg; }
    g += '<path d="' + fin + '" stroke="var(--mist)" opacity=".7"/><path d="' + gros + '" stroke="var(--muted)" stroke-width="1.25"/>';
    if (T.sunrise === T.sunrise && T.maghrib === T.maghrib) g += '<path d="' + arc(hd(T.sunrise), hd(T.maghrib), r - 14) + '" fill="none" stroke="var(--gold)" stroke-width="2.5"/>';
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ri.toFixed(1) + '" fill="var(--bg)" stroke="var(--gold)"/>';
    var h0 = hd(now), t1 = pt(h0, r + 6); g += '<path d="M' + P2(pt(h0, ri)) + "L" + P2(t1) + '" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/><circle cx="' + t1[0].toFixed(1) + '" cy="' + t1[1].toFixed(1) + '" r="3.5" fill="var(--ink)"/>';
    var btn = "";
    PR.forEach(function (p) {
      var q = pt(p.a, r), c = Math.sin(p.a * Math.PI / 180), haut = Math.cos(p.a * Math.PI / 180) > 0, mid = Math.abs(c) < .34;
      var full = p.nx ? "var(--or)" : p.ok ? "var(--ink)" : p.past ? (on ? "var(--mist)" : "var(--ink)") : "var(--bg)";
      g += '<path d="' + octo(q[0], q[1], p.nx ? 11 : 9) + '" fill="' + full + '" stroke="' + (p.nx ? "var(--gold)" : "var(--ink)") + '" stroke-width="1.5"/>';
      if (p.ok) g += '<path d="M' + (q[0] - 4) + " " + q[1] + 'l3 3l5.5 -6" fill="none" stroke="' + (p.nx ? "var(--onor)" : "var(--bg)") + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
      var t = pt(p.a, r + 19), y = mid ? (haut ? t[1] - 15 : t[1] + 9) : t[1] - 2, an = mid ? "middle" : c > 0 ? "start" : "end", f = p.nx ? "var(--gold)" : "var(--ink)";
      g += '<text class="kf" x="' + t[0].toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + an + '" font-size="13" fill="' + f + '">' + esc(p.n) + '</text><text x="' + t[0].toFixed(1) + '" y="' + (y + 15).toFixed(1) + '" text-anchor="' + an + '" font-size="13" fill="var(--muted)">' + fmtT(p.ts, L.tz) + '</text>';
      if (on) btn += '<button type="button" class="pstar" data-pr="' + p.k + '" aria-pressed="' + p.ok + '" aria-label="' + esc(p.n + ", " + tr("accomplie")) + '" style="left:' + (q[0] - 23).toFixed(0) + 'px;top:' + (q[1] - 23).toFixed(0) + 'px"></button>';
    });
    if (np) {
      var big = Math.max(24, Math.min(40, ri * .54)), nm = court(tr(np.name)), small = Math.max(12, Math.min(14, ri * .22)), hm = fmtT(np.ts, np.tz); if (hm.length > 5) big *= .72;
      g += '<text class="kf" x="' + cx + '" y="' + (cy - big * .62).toFixed(1) + '" text-anchor="middle" font-size="' + Math.max(14, Math.min(20, ri * .28)).toFixed(1) + '" fill="var(--ink)">' + esc(nm) + '</text><text class="kf" x="' + cx + '" y="' + (cy + big * .36).toFixed(1) + '" text-anchor="middle" font-size="' + big.toFixed(1) + '" fill="var(--gold)">' + hm + '</text><text x="' + cx + '" y="' + (cy + big * .36 + small * 1.5).toFixed(1) + '" text-anchor="middle" font-size="' + small.toFixed(1) + '" fill="var(--ink)">' + esc(dansT(np.ts)) + '</text>';
    }
    return '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + g + '</svg><a class="pcent" href="#/priere" style="left:' + (cx - ri).toFixed(0) + 'px;top:' + (cy - ri).toFixed(0) + 'px;width:' + (2 * ri).toFixed(0) + 'px;height:' + (2 * ri).toFixed(0) + 'px" aria-label="' + (np ? esc(tr("Prochaine prière") + " : " + tr(np.name) + ", " + fmtT(np.ts, np.tz) + ", " + dansT(np.ts)) : esc(tr("Prière"))) + '"></a>' + btn;
  }
  function cadran(force) {
    var c = $("#main .cadran"); if (!c || !c.clientWidth) return;
    var w = c.clientWidth, h = c.clientHeight; if (!force && c.dataset.d === w + "x" + h) return;
    CAD.w = w; CAD.h = h; c.dataset.d = w + "x" + h;
    var a = document.activeElement, k = a && a.dataset && a.dataset.pr; c.innerHTML = cadranHTML(w, h);
    $$("[data-pr]", c).forEach(function (b) { b.onclick = function () { togglePrayer(b.dataset.pr); if (navigator.vibrate) navigator.vibrate(10); cadran(true); var n5 = $("#npr"); if (n5) n5.textContent = nPr() + " / 5"; }; if (b.dataset.pr === k) b.focus({ preventScroll: true }); });
  }
  function nPr() { var d = dayRec(), n = 0; ORDER.forEach(function (o) { if (d.pr[o[0]]) n++; }); return n; }
  route(/^\/?$/, function () {
    return Promise.all([loadOpt(), loadTaf()]).then(function (res) {
      var opt = res[0], st = stt(), p = prof(), L = loc(), np = nextPrayer(), d = dayRec(), T = timesFor(L, ymd(Date.now(), L.tz));
      var obj = "", prog = "", mo = moment(T), M = MOM[mo], kidP = isChild(), js = jourSpecial(L), tj = ymd(Date.now(), L.tz), tf0 = tafDe(tj)[0], tfr = LK() === "fr"; HOMESIG = homeSig();
      var track = suivi(), ls = S.last;
      var html = '<div class="accq"><div><div class="salutM">Assalâmou ʿalaykoum' + (p && p.nom ? ', ' + esc(p.nom) : '') + '</div>' +
        '<a class="date" href="#/evenements" data-noi18n>' + esc(maj1(jourFmt(tj, { weekday: "long", day: "numeric", month: "long" }))) + ' · ' + esc(hijriStr()) + '</a></div><a class="avatar" href="#/profil" aria-label="Mon profil">' + avat() + '</a></div>';
      if (L.def) html += '<a class="callout warn plain-link" id="lieuDef" href="#/priere/reglages">Lieu par défaut. Pour des horaires exacts, indique ta position ou ta ville.</a>'; // sans lieu choisi, le cadran donne les heures de Paris : l'accueil doit le dire
      else if (iosWeb() && !TF.old && !kidP && (STORE.installSnooze || 0) < Date.now()) html += '<a class="callout warn plain-link" id="iosDef" href="#/transfert">Protège ta progression : installe NÛR sur l\'écran d\'accueil.</a>';
      if (st.lookNote) html += '<div class="card gold" id="lookN"><strong>NÛR change de visage</strong><p>Tes points, tes lectures et tes prières cochées sont intacts. L\'onglet « Plus » s\'appelle maintenant « Tout NÛR ».</p><div class="row between"><button class="btn" id="lookOk">Compris</button><button class="lnk" id="lookClair">Revenir au thème clair</button></div></div>';
      html += '<div class="cadran">' + cadranHTML(CAD.w || Math.min(innerWidth, 480), CAD.h || 320) + '</div>' +
        '<div class="acces"><a href="#/priere">' + ic("mosque", 18) + '<span>Horaires</span></a><a href="#/qibla">' + ic("compass", 18) + '<span>Qibla</span></a>' + (track ? '<button type="button" id="phelp" aria-label="Prières cochées aujourd\'hui">' + ic("star", 18) + '<span id="npr">' + nPr() + ' / 5</span></button>' : '') + '<a href="#/plus">' + ic("grid", 18) + '<span>Tout NÛR</span></a></div>';
      obj += '<div class="moment"><b>' + M[0] + '</b><span>' + (kidP ? MOMK[mo] : M[1]) + '</span><a class="lnk" href="' + M[2] + '">' + M[3] + '</a></div>';
      if (fPause() && (!isChild() || st.prayerTrack)) html += '<a class="card plain-link gold" href="#/femme"><strong>Pause en cours</strong><div class="muted">Le suivi des prières est suspendu, sans perte de points.</div></a>';
      var A = activeSteps(), fp = firstPos(d), alldone = fp > A.length, SI = { verset: "doc", dhikr: "beads", hadith: "glossary", lecture: "quran" };
      var pc = Math.min(100, Math.round(d.p * 100 / CAP));
      if (tfReady && (STORE.moveSnooze || 0) < Date.now()) html += '<div class="card bkp"><strong>NÛR a une nouvelle adresse</strong><p>L\'application s\'ouvre désormais sur nur-app.org. Emporte tes profils et ta progression avec toi.</p><div class="row between"><a class="btn" href="#/transfert">Emporter ma progression</a><button class="lnk" id="mvLater">Plus tard</button></div></div>';
      obj += '<div class="card objM"><div class="row between"><div><strong>Objectifs du jour</strong><div class="muted small">Avec une intention sincère, pour Dieu.</div></div><span class="astro" style="--p:' + pc + '" aria-label="' + d.p + ' / ' + CAP + ' pts"><b>' + d.p + '</b><small>/ ' + CAP + '</small></span></div>' +
        '<div class="ogrid">' + A.map(function (s, i) {
          return '<a class="ocell' + (d.f[s[0]] ? " done" : "") + '" href="#/jour?e=' + (i + 1) + '"><span class="oi">' + (d.f[s[0]] ? ic("star", 18) : ic(SI[s[0]] || "doc", 18)) + '</span><span>' + s[1] + '</span></a>';
        }).join("") + '</div><div class="row between" style="margin-top:.5rem"><a class="btn" href="#/jour?e=' + Math.min(fp, A.length + 1) + '">' + (alldone ? "Voir mon bilan" : (fp > 1 ? "Continuer" : "Commencer")) + '</a><a class="lnk" href="#/routine">Personnaliser</a></div></div>';
      var nowD = Date.now(), lastB = STORE.lastBackup || STORE.firstUse || 0; if (!STORE.firstUse) { STORE.firstUse = nowD; save(); }
      if (!tfReady && !kidP && nowD - lastB > 30 * 864e5 && (STORE.backupSnooze || 0) < nowD) prog += '<div class="card bkp"><strong>Sauvegarde du mois</strong><p>Tes données restent sur ce téléphone. Garde-en une copie, au cas où tu changerais d\'appareil.</p><div class="row between"><button class="btn" id="bkNow">Sauvegarder maintenant</button><button class="lnk" id="bkLater">Plus tard</button></div></div>';
      var standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
      if (!TF.old && !kidP && iosWeb()) {
        if ((STORE.installSnooze || 0) < nowD) obj += '<div class="card inst" id="iosw"><strong>Protège ta progression</strong><p>Sur iPhone et iPad, Safari peut effacer ta progression après 7 jours sans visite. Installée sur l\'écran d\'accueil, NÛR n\'est pas concernée.</p><div class="row between"><a class="btn" href="#/transfert">Installer et tout garder</a><button class="lnk" id="iosLater">Plus tard</button></div></div>'; }
      else if (!tfReady && !standalone && !kidP && (STORE.visits || 0) >= 2 && !STORE.installHide) { var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
        obj += '<div class="card inst"><strong>Installe NÛR sur ton téléphone</strong><p>' + (ios ? "Touche le bouton Partager de Safari, puis « Sur l\'écran d\'accueil ». NÛR s\'ouvrira comme une application, même hors ligne." : "Une icône sur ton écran d\'accueil, l\'ouverture en plein écran et le fonctionnement hors ligne.") + '</p><div class="row between">' + (!ios && deferredPrompt ? '<button class="btn" id="instNow">Installer</button>' : '<span></span>') + '<button class="lnk" id="instHide">Plus tard</button></div></div>'; }
      var Qq = quete(), ns = stars().length;
      prog = '<a class="card plain-link qcard" href="#/constellation"><div class="row between"><div><strong>' + Qq[0] + '</strong><div class="muted small">' + Qq[1] + '</div></div><span class="pill gold">' + Math.min(Qq[2], Qq[3]) + ' / ' + Qq[3] + '</span></div><div class="bar"><i style="width:' + Math.round(100 * Math.min(Qq[2], Qq[3]) / Qq[3]) + '%"></i></div>' + constSVG(Math.min(ns, 21), false) + '<div class="muted small dots"><span>' + ns + ' étoiles allumées</span><span>Voir ma constellation</span></div></a>' + prog;
      if (alldone) obj += '<div class="card assez"><strong>C\'est assez pour aujourd\'hui</strong><p>' + (kidP ? "Bravo, ta lanterne brille ! Va jouer et aide tes parents." : "Tes objectifs sont atteints. Ferme NÛR et vis ta journée : appelle un proche, prie à la mosquée, rends un service.") + '</p></div>';
      else if (d.p === 0 && mo !== "aube") obj += '<p class="muted small grace">Pas de série à perdre ici : reprends quand tu veux, à ton rythme.</p>';
      var nev = nextEvents(2);
      function rang(href, k, t, id) { return '<a class="rang" href="' + href + '"' + (id ? ' id="' + id + '"' : '') + '><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="' + octo(13, 13, 11.5) + '" fill="none" stroke="var(--gold)" stroke-width="1.4"/></svg><span><small>' + k + '</small>' + t + '</span><svg class="fl" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg></a>'; }
      html += DUR.merci(); // v2.21 : le merci qui revient, seulement les jours où il y en a un
      html += rang("#/reciter/" + (ls ? ls.s + "?a=" + ls.a : 1), "Réciter", ls ? '<b class="dots"><span id="lsn">' + esc(Q ? Q.byN[ls.s].fr : nomSens(ls.s)) + '</span><span>Verset ' + ls.a + '</span></b>' : '<b>Al-Fâtiḥa</b>') +
        (tf0 ? rang("#/tafsir", "Méditer", tfr ? '<b data-noi18n>' + esc(tf0.x[0]) + '</b>' : '<b>Un passage du Coran, expliqué</b>', "tafj") : '');
      if (js) html += '<details class="card fold jspec"><summary><span class="oi">' + ic("moon", 20) + '</span><strong>' + js[0] + '</strong></summary><div class="jtxt"><div>' + js[1] + '</div><div class="muted small"><span>Source :</span> <span>' + js[2] + '</span></div>' + (js[3] ? '<div class="muted small">La date peut varier d\'un jour selon l\'observation du croissant dans ta mosquée.</div>' : '') + '</div></details>';
      if (nev[0]) prog += '<a class="card plain-link hcard" href="#/evenements"><span class="oi">' + ic("cal", 22) + '</span><div><strong>' + esc(nev[0][1]) + '</strong><div class="muted">' + (nev[0][2] === 0 ? "aujourd'hui" : "dans " + nev[0][2] + " jours") + '</div></div></a>';
      prog += '<a class="card plain-link hcard" href="#/khatm"><span class="oi">' + ic("quran", 22) + '</span><div><strong>Ma lecture complète du Coran</strong><div class="muted">' + Object.keys(S.khatm.read).length + ' / 114 sourates</div></div></a>';
      var wd = new Intl.DateTimeFormat("en-US", { timeZone: L.tz, weekday: "short" }).format(new Date());
      if (wd === "Fri" && NC().djoumoua) { var DJ = NC().djoumoua; obj += '<div class="card gold"><strong>Djoumouʿa</strong><p>' + esc(DJ.texte) + ' <span class="muted small">(' + esc(DJ.src) + ')</span></p><p>' + esc(DJ.kahf) + ' <span class="muted small">(' + esc(DJ.kahfSrc) + ')</span></p><a class="btn alt" href="#/reciter/18">Lire la sourate Al-Kahf</a></div>'; }
      else if (wd === "Fri" && opt.quot && opt.quot.vendredi) obj += '<div class="callout">' + esc(opt.quot.vendredi) + '</div>';
      if (S.settings.converti) obj += '<a class="card plain-link" href="#/converti"><strong>Mes 30 premiers jours</strong><div class="muted">Le programme du nouveau musulman</div></a>';
      var rd0 = revDue().length; if (rd0) obj += '<a class="card plain-link" href="#/revision"><strong>Révision du jour</strong><div class="muted">' + rd0 + ' versets à réviser</div></a>';

      html = segs("jour", [["Aujourd'hui", '<div class="jour1">' + html + '</div>'], ["Objectifs", obj], ["Progression", prog]]);
      return { title: "NÛR", html: html, tab: "#/", bind: function (r) {
        var tb = $("#tafj", r); if (tb) tb.onclick = function () { tafOff = 0; tafAlt = false; };
        cadran(true); if (ls && !Q) loadQ().then(function (q) { var e = $("#lsn", r); if (e && q.byN[ls.s]) e.textContent = q.byN[ls.s].fr; }).catch(function () {});
        var lo = $("#lookOk", r); if (lo) { lo.onclick = function () { delete st.lookNote; save(); render(); }; $("#lookClair", r).onclick = function () { delete st.lookNote; st.theme = "light"; save(); applyTheme(); render(); }; }
        var bn = $("#bkNow", r); if (bn) bn.onclick = function () { save(); download("nur-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify({ nur: VERSION, store: STORE }, null, 1)); STORE.lastBackup = Date.now(); save(); toast("Sauvegarde enregistrée dans tes téléchargements."); render(); };
        var ml = $("#mvLater", r); if (ml) ml.onclick = function () { STORE.moveSnooze = Date.now() + 7 * 864e5; save(); render(); };
        var bl = $("#bkLater", r); if (bl) bl.onclick = function () { STORE.backupSnooze = Date.now() + 7 * 864e5; save(); render(); };
        var il = $("#iosLater", r); if (il) il.onclick = function () { STORE.installSnooze = Date.now() + 7 * 864e5; save(); render(); };
        var ih = $("#instHide", r); if (ih) ih.onclick = function () { STORE.installHide = true; save(); render(); };
        var inn = $("#instNow", r); if (inn) inn.onclick = function () { if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; } STORE.installHide = true; save(); render(); };
        var ph = $("#phelp", r); if (ph) ph.onclick = function () { toast("Touche une prière pour la cocher quand tu l'as accomplie. Suivi privé, sur cet appareil."); };
      } };
    });
  });

  /* ---------------------------------------------------------------- personnalisation de la routine */
  route(/^\/routine$/, function () {
    var st = stt(), R = st.routine;
    function row(k, t, sub) { return '<label class="tcard"><span><b>' + t + '</b><small>' + sub + '</small></span><input type="checkbox" class="sw" data-rt="' + k + '"' + (R[k] !== false ? " checked" : "") + '></label>'; }
    var html = '<h2>Personnalisation de la routine</h2>' +
      '<div class="tcard fixed"><span><b>Verset du jour</b><small>Toujours présent : c\'est le cœur de la routine.</small></span><span class="pill">actif</span></div>' +
      row("hadith", "Hadith du jour", "Un hadith des Quarante d\'an-Nawawî, avec sa source.") +
      row("dhikr", "Dhikr du jour", "Une formule à répéter, avec compteur.") +
      row("lecture", "Lecture du Coran (khatm)", "Quelques versets chaque jour, jusqu\'à la lecture complète.") +
      '<label class="f" for="dose">Versets par jour</label><select id="dose">' + [3, 5, 10, 20].map(function (n) { return '<option value="' + n + '"' + ((st.dose || 5) === n ? " selected" : "") + '>' + n + ' versets</option>'; }).join("") + '</select>' +
      '<div class="tcard soon"><span><b>Journal religieux</b><small>Disponible bientôt dans la routine. Le journal existe déjà dans « Méditer ».</small></span></div>' +
      '<div class="tcard soon"><span><b>Quiz</b><small>Disponible bientôt dans la routine. Les quiz existent déjà dans « Apprendre ».</small></span></div>' +
      '<label class="tcard"><span><b>Rappel de la routine</b><small>Une notification à 9 h, si l\'application est ouverte.</small></span><input type="checkbox" class="sw" id="rapr"' + (st.rappels.routine ? " checked" : "") + '></label>';
    return { title: "Routine", html: html, back: "#/", tab: "#/", bind: function (r) {
      $$("[data-rt]", r).forEach(function (c) { c.onchange = function () { st.routine[c.dataset.rt] = c.checked; save(); }; });
      $("#dose", r).onchange = function (e) { st.dose = +e.target.value; save(); toast("Enregistré."); };
      $("#rapr", r).onchange = function (e) { st.rappels.routine = e.target.checked; save(); if (e.target.checked) askNotif(); scheduleNotifs(); };
    } };
  });
  function askNotif(ok) {
    if (!("Notification" in window)) { toast("Notifications indisponibles sur ce navigateur."); return; }
    if (Notification.permission === "default") Notification.requestPermission().then(function (p) { scheduleNotifs(); if (ok && p === "granted") ok(); });
    else if (Notification.permission === "denied") toast("Notifications refusées dans le navigateur.");
    else if (ok) ok();
  }
  /* une cloche n'est montrée allumée que si le téléphone peut vraiment prévenir */
  function notifOK() { return !!S.settings.notif && "Notification" in window && Notification.permission === "granted"; }
  function alertOn(k) { return notifOK() && (S.settings.alerts || {})[k] !== false; }

  /* ---------------------------------------------------------------- PRIÈRE */
  var FICHES = {
    fajr: { d: "La prière du Fajr s'accomplit entre l'apparition de l'aube véritable et le lever du soleil.", rec: "Les 2 rakʿa à voix haute.", fard: "2 rakʿa", sun: [["2 rakʿa (Raghîbat al-fajr)", "Avant la prière"]] },
    dhuhr: { d: "La prière du Dhuhr s'accomplit après le passage du soleil au zénith, jusqu'à ce que l'ombre d'un objet égale sa hauteur.", rec: "Les 4 rakʿa à voix basse.", fard: "4 rakʿa", sun: [["Nâfila : 2 rakʿa ou plus", "Avant et après la prière"]] },
    asr: { d: "La prière du ʿAsr commence quand l'ombre d'un objet égale sa hauteur ; elle s'accomplit avant le coucher du soleil, de préférence avant que sa lumière ne jaunisse.", rec: "Les 4 rakʿa à voix basse.", fard: "4 rakʿa", sun: [["Nâfila : 2 rakʿa ou plus", "Avant la prière"]] },
    maghrib: { d: "La prière du Maghrib s'accomplit juste après le coucher du soleil.", rec: "Les 2 premières rakʿa à voix haute, la 3e à voix basse.", fard: "3 rakʿa", sun: [["Nâfila : 2 rakʿa ou plus", "Après la prière"]] },
    isha: { d: "La prière du ʿIshâʾ s'accomplit après la disparition complète du crépuscule rougeâtre à l'ouest, au début de la nuit.", rec: "Les 2 premières rakʿa à voix haute, les 2 dernières à voix basse.", fard: "4 rakʿa", sun: [["2 rakʿa (Chafʿ)", "Après la prière"], ["1 rakʿa (Witr)", "Après le Chafʿ"]] }
  };
  var dayOffP = 0, prTab = null;
  function hijriOf(o) {
    try { return hFmt(new Date(Date.UTC(o.y, o.m - 1, o.d, 12) + (S.settings.hijriOffset || 0) * 864e5)); } catch (e) { return ""; }
  }
  route(/^\/priere$/, function () {
    var st = stt(), L = loc(), base = ymd(Date.now(), L.tz), t0 = addDays(base, dayOffP), T = timesFor(L, t0), Tt = timesFor(L, base), np = nextPrayer();
    var dl = new Intl.DateTimeFormat(UIL(), { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(Date.UTC(t0.y, t0.m - 1, t0.d, 12)));
    if (dayOffP === 0) dl = "Aujourd'hui, " + dl.replace(/^\S+\s/, "");
    var html = '<div class="hero heroP"><div><div class="hl">Prochaine prière</div><div class="hn">' + (np ? np.name : "—") + '</div><div class="hbig">' + (np ? fmtT(np.ts, np.tz) : "") + '</div></div>' +
      '<div class="hpr"><span class="hdans">' + (np ? dansT(np.ts) : "—") + '</span><a class="hchip" href="#/qibla">' + ic("compass", 18) + '<span>Direction de la qibla</span></a><a class="hchip" href="#/priere/reglages">' + ICO.gear + '<span>Réglages</span></a></div></div>' + chips3(Tt, L);
    if (L.def) html += '<div class="callout warn">Lieu par défaut. Pour des horaires exacts, indique ta position ou ta ville.</div>';
    html += '<div class="datenav"><button class="iconbtn" id="dm" aria-label="Jour précédent">‹</button><div><strong>' + esc(dl) + '</strong><div class="muted">' + esc(hijriOf(t0)) + '</div></div><button class="iconbtn" id="dp" aria-label="Jour suivant">›</button></div>';
    if (dayOffP < 0 && dayOffP >= -30 && (isChild() ? st.prayerTrack : !st.prayerOff)) html += '<p class="muted small">Tu as oublié de cocher une prière ce jour-là ? Coche-la ici. Ce suivi est entre toi et Dieu.</p>';
    html += '<div class="plist">' + ORDER.map(function (p) {
      var on = alertOn(p[0]), nx = dayOffP === 0 && np && np.k === p[0] && np.ts === T[p[0]];
      var dk0 = dayKey(t0), dd0 = S.days[dk0], done0 = dd0 && dd0.pr[p[0]], ck = dayOffP < 0 && dayOffP >= -30 && (isChild() ? st.prayerTrack : !st.prayerOff) ? '<button class="pck' + (done0 ? " on" : "") + '" data-pk="' + p[0] + '" aria-pressed="' + !!done0 + '" aria-label="' + p[1] + ', accomplie"><i aria-hidden="true"></i></button>' : '';
      return '<div class="prow' + (nx ? " next" : "") + '">' + ck + '<button class="bell' + (on ? " on" : "") + '" data-al="' + p[0] + '" aria-pressed="' + on + '" aria-label="Alerte pour ' + p[1] + (on ? ' : activée' : ' : désactivée') + '">' + (on ? ICO.bell : ICO.belloff) + '</button><span class="pn">' + p[1] + '<small class="bst">' + (on ? "alerte activée" : "alerte désactivée") + '</small></span><span class="t">' + fmtT(T[p[0]], L.tz) + '</span></div>';
    }).join("") + '</div>';
    if (ORDER.some(function (p) { return alertOn(p[0]); })) html += '<p class="muted small">Rappels de prière (uniquement lorsque l\'application est ouverte)</p>';
    var more = '<a class="card linkcard" href="#/priere/reglages"><span>Ta mosquée affiche d\'autres heures ?</span><b>Explications ' + ICO.arrow + '</b></a>';
    var k = prTab || (np ? np.k : "fajr"), F = FICHES[k], nm = ORDER.filter(function (o) { return o[0] === k; })[0][1];
    more = '<details class="card fold" open><summary><strong>Les cinq prières en détail</strong></summary><div class="seg" role="tablist">' + ORDER.map(function (o) { return '<button role="tab" data-tab="' + o[0] + '" aria-selected="' + (o[0] === k) + '">' + o[1] + '</button>'; }).join("") + '</div>' +
      '<div class="fiche"><p>' + esc(F.d) + '</p><h4>Fardh (obligatoire)</h4><div class="rk"><b>' + F.fard + '</b><span>Pendant la prière</span></div>' +
      '<h4>Récitation</h4><p>' + esc(F.rec) + '</p><h4>Sunna (recommandé)</h4>' + F.sun.map(function (x) { return '<div class="rk"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join("") + '</div>' + ECOLE() + '</details>' +
      '<div class="card reco"><strong>Après la prière</strong><p>Une fois la prière du ' + nm + ' terminée, prends le temps de rester à ta place et de te souvenir de Dieu quelques instants.</p><a href="#/priere/apres">Suivre les recommandations ' + ICO.arrow + '</a></div>' +
      '<details class="card fold"><summary><strong>Hadiths sur la prière du ' + nm + '</strong></summary>' + hadithCard(HADP[k]) + hadithCard(HADP.tous) + '</details>' + more;
    html = segs("priere", [["Horaires", html], ["Comprendre", more], ["30 jours", '<div class="card" id="mt"></div>']]);
    return { title: "Prière", html: html, back: "#/", tab: "#/", bind: function (r) {
      $("#dm", r).onclick = function () { dayOffP--; render(); };
      $$("[data-pk]", r).forEach(function (b) { b.onclick = function () { togglePrayer(b.dataset.pk, dayKey(t0)); render(); }; });
      $("#dp", r).onclick = function () { dayOffP++; render(); };
      $$("[data-al]", r).forEach(function (b) { b.onclick = function () {
        var k = b.dataset.al;
        if (alertOn(k)) { st.alerts[k] = false; save(); scheduleNotifs(); return render(); }
        askNotif(function () {
          if (!st.notif) ORDER.forEach(function (o) { st.alerts[o[0]] = false; }); // les alertes étaient toutes coupées : seule celle-ci s'allume
          st.alerts[k] = true; st.rappels.prieres = true; st.notif = true; save(); scheduleNotifs(); render();
        });
      }; });
      $$("[data-tab]", r).forEach(function (b) { b.onclick = function () { prTab = b.dataset.tab; render(); }; });
      function mois() {
        if ($("#mt", r).firstChild) return;
        var rows = "";
        for (var i = 0; i < 30; i++) {
          var dd = addDays(base, i), X = timesFor(L, dd);
          rows += '<tr' + (i === 0 ? ' class="today"' : "") + '><td>' + String(dd.d).padStart(2, "0") + '/' + String(dd.m).padStart(2, "0") + '</td>' + ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].map(function (kk) { return '<td>' + fmtT(X[kk], L.tz) + '</td>'; }).join("") + '</tr>';
        }
        $("#mt", r).innerHTML = '<table class="month"><thead><tr><th>Jour</th><th>Fajr</th><th>Chrq</th><th>Dhr</th><th>ʿAsr</th><th>Mgb</th><th>ʿIchâʾ</th></tr></thead><tbody>' + rows + '</tbody></table>';
      }
      if (SEG.priere === 2) mois();
      function onSeg(e) { if (e.detail.key === "priere" && e.detail.i === 2) { mois(); i18n($("#mt", r)); fitPage(); } }
      r.addEventListener("nur:seg", onSeg); onLeave(function () { r.removeEventListener("nur:seg", onSeg); });
    } };
  });
  route(/^\/prieres$/, function () { navReplace("#/priere"); return { title: "Prière", html: "" }; });

  /* après la prière : invocations et Âyat al-Koursî */
  var aCount = {};
  route(/^\/priere\/apres$/, function () {
    return Promise.all([loadQ(), loadOpt()]).then(function (res) {
      var q = res[0], opt = res[1], D = (opt.quot && opt.quot.dhikr) || [];
      var INV = [[D[1], 100], [D[0], 100], [D[2], 100], [D[3], 3]].filter(function (x) { return x[0]; });
      var html = '<h2>Recommandations</h2><p>Après chaque prière, il est recommandé de faire quelques invocations et de lire Âyat al-Koursî.</p><h3>Invocations</h3>' +
        INV.map(function (x, i) {
          var c = aCount[i] || 0, pct = Math.min(100, Math.round(100 * c / x[1]));
          return '<div class="invrow"><div><b class="ph">' + esc(x[0].ph) + '</b> <span class="muted">' + x[1] + ' fois</span><div class="ar small" lang="ar" dir="rtl">' + esc(x[0].ar) + '</div><div class="muted">' + esc(x[0].fr) + '</div></div>' +
            '<button class="ring" data-inv="' + i + '" style="--p:' + pct + '" aria-label="Compter ' + esc(x[0].ph) + '"><span>' + (c ? c + '/' + Math.max(c, x[1]) : 'Toucher') + '</span></button></div>';
        }).join("") +
        '<p><button class="btn alt" id="raz">Remettre les compteurs à zéro</button></p>';
      var s2 = q.byN[2], ak = s2.v.filter(function (v) { return v[0] === 253 || v[0] === 254; });
      html += '<h3>Âyat al-Koursî</h3><div class="card">' + ak.map(function (v) { return '<div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v[1]) + '</div>' + phonLine(2, v[0], q); }).join("") +
        '<p class="muted">Sourate Al-Baqara, versets 253 et 254 dans la numérotation de Warsh (verset 255 dans la numérotation de Ḥafṣ).</p><p class="row"><button class="btn" id="akp">▶ Écouter</button><a class="btn alt" href="#/reciter/2?a=253">Ouvrir dans le Coran</a></p></div>';
      return { title: "Après la prière", html: html, back: "#/priere", tab: "#/", bind: function (r) {
        $$("[data-inv]", r).forEach(function (b) { b.onclick = function () { var i = +b.dataset.inv; aCount[i] = (aCount[i] || 0) + 1; if (navigator.vibrate) navigator.vibrate(10); render(); }; });
        $("#raz", r).onclick = function () { aCount = {}; render(); };
        $("#akp", r).onclick = function () { playVerse(2, 254); };
        onLeave(function () { if (location.hash !== "#/priere/apres") plStop(); });
      } };
    });
  });

  /* réglages des horaires (doute, calcul, localisation) */
  route(/^\/priere\/reglages$/, function () {
    var st = stt(), L = loc();
    var html = '<div class="card soft"><strong>Tu as un doute sur les horaires ?</strong><p>Les horaires varient souvent d\'une mosquée à l\'autre, même dans une ville : chaque mosquée retient sa méthode de calcul et ses ajustements. NÛR calcule les horaires sur ton appareil, selon la méthode choisie ci-dessous et le ʿAsr malikite.</p><a href="#/reglages">Ajuster les minutes prière par prière ' + ICO.arrow + '</a></div>' +
      '<h3>Calcul des horaires de prière</h3><label class="f" for="meth">Méthode de calcul</label><select id="meth">' + Object.keys(P.METHODS).map(function (k) { return '<option value="' + k + '"' + (st.method === k ? " selected" : "") + '>' + esc(P.METHODS[k].name) + '</option>'; }).join("") + '</select>' +
      '<label class="tcard"><span><b>Rappel du vendredi</b><small>Une heure avant le Dhouhr : Djoumouʿa, grand lavage, sourate Al-Kahf.</small></span><input type="checkbox" class="sw" id="rvend"' + (st.rappels.vendredi ? " checked" : "") + '></label>' +
      '<h3>Localisation</h3>' + lieuHTML() +
      '<h3>Ma mosquée sur Mawaqit</h3><div class="card"><p style="margin-top:0">Pour prier aux horaires exacts de ta mosquée, enregistre sa page Mawaqit : NÛR l\'ouvre en un geste. Les ajustements à la minute (« Tous les réglages ») alignent ensuite les horaires calculés sur ceux de la mosquée.</p>' +
      '<label class="f" for="mwq">Adresse de la page de la mosquée</label><input type="url" id="mwq" placeholder="https://mawaqit.net/fr/…" value="' + esc(st.mawaqit || "https://mawaqit.net/fr/") + '">' +
      '<p class="row"><button class="btn alt" id="mwqs">Enregistrer</button>' + '<a class="btn" href="' + esc(st.mawaqit || "https://mawaqit.net/fr/") + '" target="_blank" rel="noopener">Ouvrir ma mosquée</a>' + '<a class="btn alt" href="https://mawaqit.net/fr" target="_blank" rel="noopener">Trouver une mosquée</a></p></div>';
    return { title: "Horaires", html: html, back: "#/priere", tab: "#/", bind: function (r) {
      $("#meth", r).onchange = function (e) { st.method = e.target.value; save(); scheduleNotifs(); toast("Méthode enregistrée."); };
      bindLieu(r);
      $("#rvend", r).onchange = function (e) { st.rappels.vendredi = e.target.checked; save(); if (e.target.checked) { st.notif = true; save(); askNotif(); } scheduleNotifs(); };
      $("#mwqs", r).onclick = function () { var u = $("#mwq", r).value.trim(); if (u && !/^https?:\/\/\S+\.\S+/.test(u)) return toast("Saisis une adresse internet complète (https://…)."); st.mawaqit = u || null; save(); toast(u ? "Mosquée enregistrée." : "Mosquée retirée."); render(); };
    } };
  });

  function sLen(x) { if (x._len == null) { x._len = 0; x.v.forEach(function (v) { x._len += v[1].length; }); } return x._len; }
  function qVilles() {
    var V = NC().qiblaVilles || [], k = LANG(), pick = { "en-US": ["New York", "Londres", "Paris"], "en-GB": ["Londres", "New York", "Paris"], zh: ["Pékin", "Paris", "New York"], ar: ["Le Caire", "Beyrouth", "Casablanca", "Alger"] }[k];
    var L = V.filter(function (v) { return !pick || pick.indexOf(v[0]) >= 0; });
    return '<p class="muted"><span>La qibla change selon la ville :</span></p><ul class="plain qv">' + L.map(function (v) { return '<li><span>' + esc(v[0]) + '</span> : ' + v[1] + '°</li>'; }).join("") + '</ul>';
  }
  /* qibla : boussole */
  route(/^\/qibla$/, function () {
    var L = loc(), qb = P.qibla(L.lat, L.lng), b = qb.bearing, sun = sunAzEl(L.lat, L.lng, Date.now()), rel = ((b - sun.az + 540) % 360) - 180;
    var ticks = ""; for (var t = 0; t < 360; t += 30) ticks += '<span class="tk" style="transform:rotate(' + t + 'deg)"><i>' + ({ 0: "N", 90: "E", 180: "S", 270: "O" }[t] || t) + '</i></span>';
    var html = '<h2>Direction de la qibla</h2><div class="card center"><div class="qdeg">' + b.toFixed(0) + '°</div><p style="margin:.2rem 0">depuis le nord, vers ' + versC(b) + '</p><p class="muted" style="margin:0"><span data-v="1">' + esc(L.name) + '</span> · <span data-v="1">Kaaba à ' + Math.round(qb.distanceKm) + ' km</span> · <a href="#/priere/reglages">changer de lieu</a></p>' +
      '<div class="rose" id="rose" aria-label="Boussole de la qibla">' + ticks + '<svg class="dial" viewBox="-120 -120 240 240" aria-hidden="true"><g fill="none" stroke="var(--gold)" stroke-linecap="round"><path stroke-width=".7" d="M9.8 -111.6L10.2 -116.6M19.4 -110.3L20.3 -115.2M29 -108.2L30.3 -113M38.3 -105.2L40 -109.9M47.3 -101.5L49.4 -106M64.2 -91.7L67.1 -95.8M72 -85.8L75.2 -89.6M79.2 -79.2L82.7 -82.7M85.8 -72L89.6 -75.2M91.7 -64.2L95.8 -67.1M101.5 -47.3L106 -49.4M105.2 -38.3L109.9 -40M108.2 -29L113 -30.3M110.3 -19.4L115.2 -20.3M111.6 -9.8L116.6 -10.2M111.6 9.8L116.6 10.2M110.3 19.4L115.2 20.3M108.2 29L113 30.3M105.2 38.3L109.9 40M101.5 47.3L106 49.4M91.7 64.2L95.8 67.1M85.8 72L89.6 75.2M79.2 79.2L82.7 82.7M72 85.8L75.2 89.6M64.2 91.7L67.1 95.8M47.3 101.5L49.4 106M38.3 105.2L40 109.9M29 108.2L30.3 113M19.4 110.3L20.3 115.2M9.8 111.6L10.2 116.6M-9.8 111.6L-10.2 116.6M-19.4 110.3L-20.3 115.2M-29 108.2L-30.3 113M-38.3 105.2L-40 109.9M-47.3 101.5L-49.4 106M-64.2 91.7L-67.1 95.8M-72 85.8L-75.2 89.6M-79.2 79.2L-82.7 82.7M-85.8 72L-89.6 75.2M-91.7 64.2L-95.8 67.1M-101.5 47.3L-106 49.4M-105.2 38.3L-109.9 40M-108.2 29L-113 30.3M-110.3 19.4L-115.2 20.3M-111.6 9.8L-116.6 10.2M-111.6 -9.8L-116.6 -10.2M-110.3 -19.4L-115.2 -20.3M-108.2 -29L-113 -30.3M-105.2 -38.3L-109.9 -40M-101.5 -47.3L-106 -49.4M-91.7 -64.2L-95.8 -67.1M-85.8 -72L-89.6 -75.2M-79.2 -79.2L-82.7 -82.7M-72 -85.8L-75.2 -89.6M-64.2 -91.7L-67.1 -95.8M-47.3 -101.5L-49.4 -106M-38.3 -105.2L-40 -109.9M-29 -108.2L-30.3 -113M-19.4 -110.3L-20.3 -115.2M-9.8 -111.6L-10.2 -116.6"/><path stroke-width="1.4" d="M0 -109L0 -117M54.5 -94.4L58.5 -101.3M94.4 -54.5L101.3 -58.5M109 0L117 0M94.4 54.5L101.3 58.5M54.5 94.4L58.5 101.3M0 109L0 117M-54.5 94.4L-58.5 101.3M-94.4 54.5L-101.3 58.5M-109 0L-117 0M-94.4 -54.5L-101.3 -58.5M-54.5 -94.4L-58.5 -101.3"/><path stroke-width=".7" opacity=".55" d="M-90 0a90 90 0 1 0 180 0a90 90 0 1 0 -180 0ZM0 -56L56 0L0 56L-56 0ZM39.6 -39.6L39.6 39.6L-39.6 39.6L-39.6 -39.6ZM19.1 -46.2L46.2 19.1L-19.1 46.2L-46.2 -19.1ZM46.2 -19.1L19.1 46.2L-46.2 19.1L-19.1 -46.2Z"/></g><g transform="rotate(' + b + ')"><path fill="var(--accent)" d="M0-58L5 0H-5z"/><path fill="#C9D2FF" d="M0 34L4 0H-4z"/><g transform="translate(0 -72)" stroke="#E9C46A" stroke-width=".8" stroke-linejoin="round"><path fill="#141833" d="M0 11L-10 6V-7L0-3zM0 11L10 6V-7L0-3z"/><path fill="#2B3160" d="M-10-7L0-11 10-7 0-3z"/><path fill="#E9C46A" d="M-10-3.5L0 .5 10-3.5V-.8L0 3.2-10-.8z"/></g></g><path fill="#E9C46A" d="M0 -9L2.6 -6.4L6.4 -6.4L6.4 -2.6L9 0L6.4 2.6L6.4 6.4L2.6 6.4L0 9L-2.6 6.4L-6.4 6.4L-6.4 2.6L-9 0L-6.4 -2.6L-6.4 -6.4L-2.6 -6.4Z"/><path fill="#1C2566" d="M-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z"/></svg>' + '</div>' +
      '<p class="row" style="justify-content:center"><button class="btn" id="cb">Activer la boussole</button></p><p class="muted" id="cs">Tiens le téléphone à plat, loin des objets métalliques.</p></div>' +
      '<div class="card"><h3>Sur ordinateur ou sans boussole</h3>' + (sun.el > 0 ? '<p>Le soleil est en ce moment à <b>' + Math.round(sun.az) + '°</b> (' + cardinal(sun.az) + '). Place-toi face au soleil, puis tourne de <b>' + Math.abs(Math.round(rel)) + '°</b> vers la ' + (rel > 0 ? "droite" : "gauche") + ' : tu fais face à la qibla.</p>' :
        '<p>Le soleil est couché. Repère le nord (étoile Polaire, plan ou boussole) : la qibla est à <b>' + b.toFixed(0) + '°</b> dans le sens des aiguilles d\'une montre depuis le nord.</p>') +
      '<p class="muted">Sur un plan orienté nord en haut, la qibla part de ta position vers ' + versC(b) + '.</p>' + qVilles() + '</div>';
    return { title: "Qibla", html: html, back: "#/priere", tab: "#/", bind: function (r) {
      var rose = $("#rose", r), got = false;
      function onOrient(e) {
        var h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null);
        if (h == null) return; got = true;
        rose.style.transform = "rotate(" + (-h) + "deg)";
        var off = ((b - h + 540) % 360) - 180;
        if (!$("#cs", r)) return; $("#cs", r).textContent = Math.abs(off) < 5 ? "Tu fais face à la qibla." : "Tourne de " + Math.abs(Math.round(off)) + "° vers la " + (off > 0 ? "droite" : "gauche") + ".";
      }
      function start() {
        window.addEventListener("deviceorientationabsolute", onOrient, true); window.addEventListener("deviceorientation", onOrient, true);
        setTimeout(function () { if (!got && $("#cs", r)) $("#cs", r).textContent = "Aucune boussole détectée sur cet appareil (cas des ordinateurs) : utilisez la méthode du soleil ci-dessous, ou orientez le haut de l'écran vers le nord."; }, 3000);
      }
      $("#cb", r).onclick = function () {
        if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") DeviceOrientationEvent.requestPermission().then(function (st) { if (st === "granted") start(); else toast("Accès aux capteurs refusé."); }).catch(function () { toast("Capteur indisponible."); });
        else start();
      };
      start();
      onLeave(function () { window.removeEventListener("deviceorientationabsolute", onOrient, true); window.removeEventListener("deviceorientation", onOrient, true); });
    } };
  });

  /* ---------------------------------------------------------------- CORAN : liste des 114 sourates */
  var coranQ = "", coranSearch = false;
  route(/^\/reciter$/, function () {
    return loadQ().then(function (q) {
      var last = S.last && q.byN[S.last.s] ? S.last : { s: 1, a: 1 }, s0 = q.byN[last.s], st = kStats(q);
      var nr = Math.min(kRead(s0.n).length, s0.v.length);
      var html = '<div class="row between phead"><h2 style="margin:0">Le Saint Coran</h2><div class="row" style="margin:0"><button class="iconbtn" id="srch" aria-label="Rechercher une sourate" aria-pressed="' + coranSearch + '">' + ICO.search + '</button><a class="iconbtn" href="#/signets" aria-label="Mes signets">' + ICO.bm + '</a><button class="iconbtn" id="cset" aria-label="Paramètres de lecture">' + ICO.gear + '</button></div></div>';
      if (coranSearch) html += '<input type="search" id="q" placeholder="Nom ou numéro de sourate" value="' + esc(coranQ) + '" aria-label="Rechercher une sourate" style="margin:.5rem 0">';
      html += '<a class="hero cont" href="#/reciter/' + s0.n + '?a=' + last.a + '"><div class="row between"><b>' + esc(s0.fr) + '</b><span class="ar">' + esc(s0.ar) + '</span></div><div class="hl">Continuer la lecture ' + ICO.arrow + '</div>' +
        '<div class="two"><div><b>' + nr + '</b> / ' + s0.v.length + ' versets<div class="bar"><i style="width:' + Math.round(100 * nr / s0.v.length) + '%"></i></div></div><div><b>' + st.s + '</b> / 114 sourates<div class="bar"><i style="width:' + Math.round(100 * st.s / 114) + '%"></i></div></div></div></a>';
      html += '<div class="acces"><a href="#/khatm">' + ic("quran", 18) + '<span>Khatm</span></a><a href="#/audio">' + ic("audio", 18) + '<span>Hors ligne</span></a><a href="#/revision">' + ic("refresh", 18) + '<span>Révision</span></a></div>';
      var so = S.settings.sOrd || "len";
      var ordre = so === "n" ? q.suras.slice() : [q.byN[1]].concat(q.suras.filter(function (x) { return x.n !== 1; }).sort(function (x, y) { return sLen(x) - sLen(y); }));
      html += '<div class="seg2 sord colle" role="group" aria-label="Ordre des sourates"><button data-so="len" aria-pressed="' + (so === "len") + '">Plus courtes d\'abord</button><button data-so="n" aria-pressed="' + (so === "n") + '">Ordre du Coran</button></div>';
      html += '<ul class="slist" id="sg">' + ordre.map(function (s) {
        var n = Math.min(kRead(s.n).length, s.v.length), full = n >= s.v.length;
        return '<li><a class="srow' + (full ? " done" : "") + '" href="#/reciter/' + s.n + '" data-k="' + esc((s.n + " " + s.en + " " + s.fr + " " + nomSens(s.n) + " " + s.ar).toLowerCase()) + '"><span class="badge">' + s.n + '</span><span class="nm"><b>' + esc(s.fr) + '</b><small class="dots"><span>' + esc(nomSens(s.n)) + '</span><span>' + s.v.length + (s.v.length > 1 ? ' versets' : ' verset') + '</span>' + (n && !full ? '<span>' + n + ' lus</span>' : '') + '</small></span><span class="ar" lang="ar" dir="rtl">' + esc(s.ar) + '</span><span class="ck" aria-label="' + (full ? "lue" : "") + '">' + (full ? ic("star", 16) : "") + '</span></a></li>';
      }).join("") + '</ul>';
      return { title: "Coran", html: html, tab: "#/reciter", bind: function (r) {
        $("#srch", r).onclick = function () { coranSearch = !coranSearch; render(); setTimeout(function () { var i = $("#q"); if (i) i.focus(); }, 50); };
        $("#cset", r).onclick = function () { coranSettings(q, null); };
        $$("[data-so]", r).forEach(function (b) { b.onclick = function () { S.settings.sOrd = b.dataset.so; save(); render(); }; });
        var inp = $("#q", r);
        function filt() { var v = inp.value.trim().toLowerCase(); coranQ = inp.value; $$(".srow", r).forEach(function (a) { a.parentNode.hidden = v && a.dataset.k.indexOf(v) < 0; }); }
        if (inp) { inp.oninput = filt; filt(); }
      } };
    });
  });
  route(/^\/signets$/, function () {
    return loadQ().then(function (q) {
      var L = S.bookmarks.slice().reverse();
      var html = '<h2>Mes signets</h2>' + (L.length ? '<ul class="list">' + L.map(function (k) { var p = k.split(":"), s = q.byN[+p[0]]; return s ? '<li><a href="#/reciter/' + s.n + '?a=' + p[1] + '"><span class="badge">' + s.n + '</span><span class="nm">' + esc(s.fr) + '<small>Verset ' + p[1] + '</small></span></a></li>' : ''; }).join("") + '</ul>' : '<p class="muted">Aucun signet. Dans le lecteur, touche l\'icône du signet sous un verset.</p>');
      return { title: "Signets", html: html, back: "#/reciter", tab: "#/reciter" };
    });
  });

  /* paramètres de lecture : onglets Récitateur et Khatm (affichage, taille, remise à zéro) */
  var setTab = "khatm";
  function coranSettings(q, sn) {
    var st = stt(), Lr = st.layers;
    function body() {
      var b = '<div class="seg2"><button data-st="recit" aria-selected="' + (setTab === "recit") + '">Récitateur</button><button data-st="khatm" aria-selected="' + (setTab === "khatm") + '">Khatm</button></div>';
      if (setTab === "recit") b += RECITERS.map(function (x) { var on = reciter()[0] === x[0]; return '<button class="tcard" data-rec="' + x[0] + '" aria-pressed="' + on + '"><span><b>' + esc(x[1]) + '</b><small>Arabe · riwaya de Warsh · lecture guidée verset par verset</small></span>' + (on ? '<span class="pill">choisi</span>' : '') + '</button>'; }).join("") +
        '<p class="muted">Lecture guidée : le verset récité est mis en évidence et suivi à l\'écran. Récitations : EveryAyah.com.</p>';
      else b += '<button class="tcard" id="kraz"><span><b>Réinitialiser la progression du khatm</b></span>' + ICO.arrow + '</button>' +
        '<label class="tcard"><span><b>Arabe</b></span><input type="checkbox" class="sw" id="lar"' + (Lr.ar !== false ? " checked" : "") + '></label>' +
        '<label class="tcard"><span><b>Phonétique</b></span><input type="checkbox" class="sw" id="lph"' + (Lr.phon !== false ? " checked" : "") + '></label>' +
        '<label class="tcard"><span><b>Traduction</b><small>' + (LK() === "fr" || !(OPT && OPT.fr && OPT.fr.source) ? "Français, Muhammad Hamidullah (QuranEnc.com)" : '<span data-noi18n>' + esc(OPT.fr.source) + '</span>') + '</small></span><input type="checkbox" class="sw" id="lfr"' + (Lr.fr !== false ? " checked" : "") + '></label>' +
        '<div class="tcard"><span><b>Taille de la police</b></span><span class="seg3"><button data-fs="1" aria-pressed="' + ((S.settings.fs || 1) < 1.15) + '">Petit</button><button data-fs="1.3" aria-pressed="' + ((S.settings.fs || 1) >= 1.15) + '">Grand</button></span></div>';
      return b;
    }
    function bind(w) {
      $$("[data-st]", w).forEach(function (b) { b.onclick = function () { setTab = b.dataset.st; $(".msheet", w).lastChild.remove(); refresh(w); }; });
      var kr = $("#kraz", w); if (kr) kr.onclick = async function () {
        if (!(await askOk("Remettre la progression du khatm à zéro ? Les points acquis sont conservés."))) return;
        (isChild() ? askPin("Code parental") : Promise.resolve(true)).then(function (ok) { if (!ok) return; S.khatm = { read: {}, since: null }; save(); toast("Progression remise à zéro."); closeSheet(); render(); });
      };
      var la = $("#lar", w), lp = $("#lph", w);
      if (la) la.onchange = function () { if (!la.checked && lp && !lp.checked) { la.checked = true; return toast("Gardez au moins l'arabe ou la phonétique."); } Lr.ar = la.checked; save(); sheetDirty = true; };
      if (lp) lp.onchange = function () { if (!lp.checked && la && !la.checked) { lp.checked = true; return toast("Gardez au moins l'arabe ou la phonétique."); } Lr.phon = lp.checked; save(); sheetDirty = true; };
      var lf = $("#lfr", w); if (lf) lf.onchange = function () { Lr.fr = lf.checked; save(); sheetDirty = true; };
      $$("[data-rec]", w).forEach(function (b) { b.onclick = function () { S.settings.reciter = b.dataset.rec; save(); if (PL.q.length) plBar(); $(".msheet", w).lastChild.remove(); refresh(w); }; });
      $$("[data-fs]", w).forEach(function (b) { b.onclick = function () { S.settings.fs = +b.dataset.fs; save(); applyTheme(); $$("[data-fs]", w).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }; });
    }
    function refresh(w) { var d = document.createElement("div"); d.innerHTML = body(); $(".msheet", w).appendChild(d); bind(w); i18n(d); }
    var w = openSheet("Paramètres", "", null); refresh(w);
  }

  /* ---------------------------------------------------------------- lecteur de sourate */
  var readView = "liste";
  var LOT = 10, LOTS = null; /* lecteur : versets par lot, et de quoi compléter les lots en attente */
  /* Premier verset visible sous l'en-tête, dans l'un ou l'autre affichage. */
  var shown = null; /* dernier verset amené en haut par l'application, tant que la page n'a pas bougé */
  function verseTop(r) {
    if (shown && r.contains(shown.el) && Math.abs(r.scrollTop - shown.y) < 4) return shown.a;
    var top = r.getBoundingClientRect().top + 72, L = $$(".vcard[data-a], .mushaf .v[data-a]", r);
    if (!L.length || r.scrollTop < 40) return null;
    for (var i = 0; i < L.length; i++) if (L[i].getBoundingClientRect().bottom > top) return L[i].dataset.a;
    return null;
  }
  function showVerse(a) {
    if (LOTS) LOTS.verse(a);
    var el = document.getElementById("v" + a) || $('#main .mushaf .v[data-a="' + a + '"]'); if (!el) return;
    el.scrollIntoView({ block: "start" }); shown = { a: a, el: el, y: $("#main").scrollTop };
  }
  route(/^\/reciter\/(\d+)$/, function (m, params) {
    var sn = +m[1];
    return Promise.all([loadQ(), loadOpt()]).then(function (res) {
      var q = res[0], s = q.byN[sn]; if (!s) return { title: "Introuvable", html: '<p>Sourate introuvable.</p>', back: "#/reciter" };
      var st = stt(), showAr = st.layers.ar !== false, N = s.v.length;
      function countHTML() { return '<p class="muted" style="margin:.2rem 0 .4rem">' + esc(nomSens(sn)) + ' · ' + N + ' versets · ' + Math.min(kRead(sn).length, N) + ' lus</p>'; }
      var html = '<div class="row between phead"><h2 style="margin:0">' + sn + '. ' + esc(s.fr) + '</h2><button class="iconbtn" id="rset" aria-label="Paramètres de lecture">' + ICO.gear + '</button></div>' +
        '<div id="rcount">' + countHTML() + '</div>' +
        '<div class="row between" style="margin:0 0 .4rem">' + arSeulHTML() + '<span class="row" style="margin:0"><button class="btn alt small" id="loopb">Boucle</button><button class="btn alt small" id="plays">▶ Écouter la sourate</button></span></div>' + audRowHTML(sn) + '<div id="rline">' + readingLine() + '</div>';
      if (readView === "page") {
        html += '<div class="row" style="justify-content:flex-end;margin:.4rem 0"><button class="btn alt" id="fm" aria-label="Réduire la taille du texte">A−</button><button class="btn alt" id="fp" aria-label="Augmenter la taille du texte">A+</button></div>' + readerHTML(s, q, "lecture", false);
      } else {
        html += '<div id="vers">' + (sn !== 9 ? '<article class="vcard bsm">' + (showAr ? '<div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(q.basmala) + '</div>' : '') + (phonOn() && window.NUR_PHON ? '<div class="ph" lang="ar-Latn">' + esc(window.NUR_PHON(q.basmala, 0, 0)) + '</div>' : '') + (frOn() && OPT.fr && OPT.fr.basmala ? '<div class="trfr" lang="fr">' + esc(OPT.fr.basmala) + '</div>' : '') + (sn === 1 ? '<div class="vrow"><span class="sp"></span><button class="ib" data-play="0" aria-label="Écouter la basmala">▶</button></div>' : '') + '</article>' : '');
        /* v2.18 : les versets arrivent par lots, le premier tout de suite, les suivants pendant les temps morts : une longue sourate s'ouvre
           sans attendre. Pas de content-visibility ici : à l'essai, l'élan du doigt s'en trouve raccourci. */
        html += '<div class="lot">' + s.v.slice(0, LOT).map(verseHTML).join("") + '</div>';
        for (var l0 = LOT; l0 < N; l0 += LOT) html += '<div class="lot"></div>';
        html += '</div>';
      }
      function verseHTML(v) {
          var a = v[0], lu = kRead(sn).indexOf(a) >= 0, bm = S.bookmarks.indexOf(sn + ":" + a) >= 0, mm = (S.hifz[sn] || []).indexOf(a) >= 0;
          return '<article class="vcard' + (lu ? " lu" : "") + '" id="v' + a + '" data-a="' + a + '">' + (showAr ? '<div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v[1]) + '</div>' : '') + phonLine(sn, a, q) +
            '<div class="vrow"><button class="vpill' + (lu ? " on" : "") + '" data-read="' + a + '" aria-pressed="' + lu + '" aria-label="Verset ' + a + ' sur ' + N + ', marquer comme lu">' + a + '/' + N + ' <span aria-hidden="true">✓</span></button>' + '<button class="pill mem' + (mm ? " on" : "") + '" data-mm="' + a + '" aria-pressed="' + mm + '">mémorisé</button><span class="vact">' +
            '<button class="ib" data-play="' + a + '" aria-label="Écouter le verset ' + a + '">▶</button>' +
            '<a class="ib" href="#/mediter/' + sn + '/' + a + '" aria-label="Méditer ce verset">' + ICO.note + '</a>' +
            '<button class="ib" data-bm="' + a + '" aria-pressed="' + bm + '" aria-label="' + (bm ? "Retirer le signet" : "Poser un signet") + '">' + (bm ? ICO.bmon : ICO.bm) + '</button>' +
            '<button class="ib" data-sh="' + a + '" aria-label="Partager ce verset">' + ICO.share + '</button>' +
            '<button class="ib" data-more="' + a + '" aria-label="Mémoriser, répéter">' + ICO.more + '</button></span></div></article>';
      }
      html += '<div class="viewtog" role="group" aria-label="Affichage"><button data-view="liste" aria-pressed="' + (readView === "liste") + '" aria-label="Verset par verset">' + ICO.list + '</button><button data-view="page" aria-pressed="' + (readView === "page") + '" aria-label="Page en arabe">' + ICO.book + '</button></div>';
      html += '<div class="row between" style="margin-top:1rem">' + (sn > 1 ? '<a class="btn alt" href="#/reciter/' + (sn - 1) + '">Sourate précédente</a>' : '<span></span>') + (sn < 114 ? '<a class="btn alt" href="#/reciter/' + (sn + 1) + '">Sourate suivante</a>' : '<span></span>') + '</div>' +
        '<p class="muted"><span>Texte : complexe du Roi Fahd (KFGQPC), riwaya de Warsh ʿan Nâfiʿ.</span> <span>' + NOTE_PHON + '</span> <span data-noi18n>' + noteFr() + '</span> <span>Récitation : ' + esc(reciter()[1]) + ', riwaya de Warsh, EveryAyah.com.</span></p>';
      return { title: s.fr, html: html, back: "#/reciter", tab: "#/reciter", bind: function (r) {
        bindArSeul(r);
        var vers = $("#vers", r); if (vers) bindVers(vers);
        $("#plays", r).onclick = function () { playFrom(sn, 1); };
        $("#loopb", r).onclick = function () { loopSheet(sn, N, 0); }; bindAudRow(r, sn);
        onLeave(function () { if (!/^#\/reciter\/\d+/.test(location.hash)) plStop(); });
        if (PL.sn === sn) setTimeout(plMark, 50);
        $("#rset", r).onclick = function () { coranSettings(q, sn); };
        /* changer d'affichage garde le verset en cours de lecture sous les yeux */
        $$("[data-view]", r).forEach(function (b) { b.onclick = function () { if (readView === b.dataset.view) return; NAV.verse = verseTop(r); readView = b.dataset.view; render(); }; });
        var fm = $("#fm", r), fp = $("#fp", r);
        if (fm) fm.onclick = function () { S.settings.fs = Math.max(.8, +((S.settings.fs || 1) - .1).toFixed(1)); save(); applyTheme(); };
        if (fp) fp.onclick = function () { S.settings.fs = Math.min(1.8, +((S.settings.fs || 1) + .1).toFixed(1)); save(); applyTheme(); };
        if (+params.a) NAV.goto = +params.a;
      } };
      /* Un toucher ne met à jour que le verset concerné et les compteurs, jamais toute la page. */
      function refresh(a) {
        var c = document.getElementById("v" + a); if (!c) return;
        var lu = kRead(sn).indexOf(a) >= 0, mm = (S.hifz[sn] || []).indexOf(a) >= 0, bm = S.bookmarks.indexOf(sn + ":" + a) >= 0;
        var x = $("[data-read]", c), y = $("[data-mm]", c), w = $("[data-bm]", c);
        c.classList.toggle("lu", lu); x.classList.toggle("on", lu); x.setAttribute("aria-pressed", lu);
        y.classList.toggle("on", mm); y.setAttribute("aria-pressed", mm);
        w.setAttribute("aria-pressed", bm); w.setAttribute("aria-label", tr(bm ? "Retirer le signet" : "Poser un signet")); w.innerHTML = bm ? ICO.bmon : ICO.bm;
      }
      function refreshHead() { var c = $("#rcount"), l = $("#rline"); if (c) { c.innerHTML = countHTML(); i18n(c); } if (l) { l.innerHTML = readingLine(); i18n(l); } drawPts(false); }
      function toggleMem(a) { var L2 = S.hifz[sn] || [], i = L2.indexOf(a); if (i >= 0) L2.splice(i, 1); else L2.push(a); S.hifz[sn] = L2; revSync(); save(); toast(i >= 0 ? "Verset retiré de la révision." : "Verset mémorisé : il reviendra en révision demain."); refresh(a); }
      function verseSheet(a) {
        var mm = (S.hifz[sn] || []).indexOf(a) >= 0, rep = 0;
        openSheet("Verset " + a, '<button class="tcard" id="mmem"><span><b>' + (mm ? "Retirer de mes versets mémorisés" : "Marquer comme mémorisé") + '</b></span></button>' +
          '<button class="tcard" id="mrep"><span><b>Répéter</b><small>Compte tes répétitions avant de réciter de mémoire.</small></span><span class="pill" id="rc">0 / 3</span></button>' +
          '<button class="tcard" id="mloop"><span><b>Écouter en boucle</b><small>Répéter ce verset ou un passage pour le mémoriser.</small></span></button>' +
          '<button class="tcard" id="mrec"><span><b>M\'enregistrer</b><small>Réciter, puis comparer avec le récitateur.</small></span></button>' +
          '<button class="tcard" id="mlu"><span><b>Marquer lus les versets 1 à ' + a + '</b></span></button>', function (w) {
          $("#mloop", w).onclick = function () { closeSheet(true); loopSheet(sn, N, a); };
          $("#mrec", w).onclick = function () { closeSheet(true); recSheet(sn, a); };
          $("#mmem", w).onclick = function () { closeSheet(); toggleMem(a); };
          $("#mrep", w).onclick = function () { rep++; $("#rc", w).textContent = rep + " / 3"; if (rep === 3) toast("Trois répétitions : essayez de mémoire."); };
          $("#mlu", w).onclick = function () { s.v.forEach(function (v) { if (v[0] <= a) kMark(sn, v[0], true); }); S.last = { s: sn, a: a }; save(); creditReading(); closeSheet(); s.v.forEach(function (v) { if (v[0] <= a) refresh(v[0]); }); refreshHead(); };
        });
      }
      function bindVers(box) {
        var lots = $$(".lot", box), next = 1, off = false;
        function fill() { if (off || next >= lots.length) return false; lots[next].innerHTML = s.v.slice(next * LOT, (next + 1) * LOT).map(verseHTML).join(""); next++; return next < lots.length; }
        /* doigt posé ou élan en cours : on attend, sauf si la fin des versets déjà prêts approche */
        var main = $("#main"), moved = 0; function seen() { moved = performance.now(); }
        ["touchstart", "touchmove", "scroll"].forEach(function (n) { main.addEventListener(n, seen, { passive: true }); });
        function stopSeen() { ["touchstart", "touchmove", "scroll"].forEach(function (n) { main.removeEventListener(n, seen); }); }
        function idle() {
          if (off) return; if (next >= lots.length) { stopSeen(); return; }
          if (performance.now() - moved < 160 && main.scrollHeight - main.scrollTop > main.clientHeight * 9) { setTimeout(idle, 80); return; }
          var go = function () { fill(); idle(); }; if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 150 }); else setTimeout(go, 24);
        }
        LOTS = { fill: fill, verse: function (a) { while (!document.getElementById("v" + a) && fill()) { /* jusqu'au verset demandé */ } } };
        var t = setTimeout(idle, 150);
        onLeave(function () { off = true; clearTimeout(t); stopSeen(); LOTS = null; });
        box.onclick = function (e) {
          var b = e.target.closest("button"); if (!b || !box.contains(b)) return; var d = b.dataset, a;
          if (d.play !== undefined) playVerse(sn, +d.play);
          else if (d.read) { a = +d.read; kMark(sn, a); S.last = { s: sn, a: a }; save(); creditReading(); refresh(a); refreshHead(); }
          else if (d.mm) toggleMem(+d.mm);
          else if (d.bm) { var k = sn + ":" + d.bm, i = S.bookmarks.indexOf(k); if (i >= 0) S.bookmarks.splice(i, 1); else S.bookmarks.push(k); save(); toast(i >= 0 ? "Signet retiré." : "Signet posé."); refresh(+d.bm); }
          else if (d.sh) { a = +d.sh; var v = s.v.filter(function (x) { return x[0] === a; })[0]; share("NÛR", tr("Sourate " + s.fr + " (" + sn + "), verset " + a) + "\n" + (v ? v[1] : "") + "\n" + (phonOf(OPT, sn, a, q) || "")); }
          else if (d.more) verseSheet(+d.more);
        };
      }
    });
  });

  /* ---------------------------------------------------------------- APPRENDRE (catalogue) */
  function dureeEtape(et) {
    var w = 0; et.lecons.forEach(function (l) { w += (l.texte || []).join(" ").split(/\s+/).length + 40; }); w += et.quiz.length * 30;
    return Math.max(5, Math.round(w / 120 / 5) * 5);
  }
  var apPal = null;
  route(/^\/apprendre$/, function (m, params) {
    return loadOpt().then(function (opt) {
      if (params && params.p) apPal = params.p;
      var PL = opt.parcours ? paliers(opt) : [], pal = opt.parcours ? (palById(opt, apPal || "") || curPalier(opt) || palById(opt, "initie")) : null, E = pal && pal.etapes ? pal.etapes : [];
      var cur = null; E.forEach(function (et) { if (!cur && etapeOpen(pal, et.n) && !etapeState(pal.id, et).complete) cur = et; });
      var html = '<div class="palsel" role="group" aria-label="Paliers">' + PL.map(function (p) { var on = pal && p.id === pal.id; return '<a class="chip' + (on ? " on" : "") + '" href="#/apprendre?p=' + p.id + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(p.nom.replace(/ \(.*\)$/, "")) + '</a>'; }).join("") + '</div>' +
        '<div class="lhead"><img src="img/ill-parcours.svg" alt=""><div><strong>Mon parcours : ' + esc(pal ? pal.nom : "") + '</strong><div class="muted">De l\'Étincelle à l\'Étoile, une étape après l\'autre.</div></div><a class="pill gold" href="#/parcours">' + (opt.parcours ? totalPts(opt) : 0) + ' pts</a></div>';
      if (cur) html += '<a class="ccard cbig" href="#/parcours/' + pal.id + '/' + cur.n + '"><span class="dur">≈ ' + dureeEtape(cur) + ' min</span><b>' + esc(cur.titre) + '</b><span>' + esc(cur.resume || "") + '</span><span class="muted2">Étape ' + cur.n + ' · ' + etapeState(pal.id, cur).lec + ' / ' + cur.lecons.length + ' leçons ' + ICO.arrow + '</span></a>';
      html += '<ol class="etl">' + E.map(function (et) {
        var stt2 = etapeState(pal.id, et);
        return '<li><a class="' + (stt2.complete ? "done" : "") + '" href="#/parcours/' + pal.id + '/' + et.n + '"><span class="badge">' + (stt2.complete ? "✓" : et.n) + '</span><span class="nm"><b>' + esc(et.titre) + '</b><small>' + (stt2.complete ? "Terminé" : stt2.lec + " / " + stt2.tot + " leçons · ≈ " + dureeEtape(et) + " min") + '</small></span></a></li>';
      }).join("") + '</ol>' + (!E.length ? '<div class="callout">' + esc(pal && pal.etat || "Contenu en préparation.") + '</div>' + (pal && pal.titres ? '<ol class="plainol">' + pal.titres.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ol>' : '') : '') + '<a class="lnk" href="#/parcours">Voir tous les paliers</a>';
      var lib = '<div class="ggrid">' + gi("#/alphabet", "glossary", "Alphabet et lecture") + gi("#/tajwid", "audio", "Tajwid") + gi("#/niveaux", "path", "Repères de mémorisation") + gi("#/revision", "refresh", "Révision du jour") +
        gi("#/guide", "drop", "Ablutions et prière") + gi("#/jeune", "moon", "Jeûne") + gi("#/zakat", "coin", "Zakât") + gi("#/glossaire", "book", "Glossaire") + gi("#/converti", "lantern", "Nouveau musulman") + gi("#/ecoles", "school", "Les 4 écoles") + gi("#/jeux", "path", "Jeux") + '</div>';
      return { title: "Apprendre", html: segs("apprendre", [["Mon parcours", html], ["Bibliothèque", lib]]), tab: "#/apprendre" };
    });
  });
  route(/^\/tajwid$/, function () {
    var html = '<h2>Tajwid</h2>' + NOTE_VALIDATION + TAJWID.map(function (t) { return '<details class="card"><summary><strong>' + esc(t[0]) + '</strong></summary>' + t[1] + '</details>'; }).join("");
    return { title: "Tajwid", html: html, back: "#/apprendre", tab: "#/apprendre" };
  });

  /* ---------------------------------------------------------------- TOUT NÛR : ancien onglet « Plus » ; l'adresse #/plus reste valable */
  function gi(href, n, t) { return '<a class="gico" href="' + href + '"><span>' + ic(n, 26) + '</span><b>' + t + '</b></a>'; }
  route(/^\/plus$/, function () {
    var kid = isChild();
    var app = '<div class="ggrid">' + gi("#/parcours", "path", "Mon parcours") + gi("#/alphabet", "glossary", "Alphabet et lecture") + gi("#/tajwid", "audio", "Tajwid") + gi("#/guide", "drop", "Ablutions et prière") + gi("#/jeune", "moon", "Jeûne") + gi("#/zakat", "coin", "Zakât") + gi("#/ecoles", "school", "Les 4 écoles") + gi("#/glossaire", "glossary", "Glossaire") + gi("#/converti", "lantern", "Nouveau musulman") + gi("#/jeux", "star", "Jeux") + '</div>',
      rec = '<h3>Réciter</h3><div class="ggrid">' + gi("#/reciter", "quran", "Coran") + gi("#/khatm", "book", "Khatm") + gi("#/revision", "refresh", "Révision") + gi("#/audio", "audio", "Récitations hors ligne") + '</div><h3>Prière</h3><div class="ggrid">' + gi("#/priere", "mosque", "Horaires") + gi("#/qibla", "compass", "Qibla") + gi("#/priere/apres", "beads", "Après la prière") + '</div>',
      med = '<h3>Méditer</h3><div class="ggrid">' + gi("#/tafsir", "book", "Tafsir du jour") + gi("#/mediter", "pen", "Verset du jour") + gi("#/dhikr", "beads", "Dhikr") + gi("#/noms", "flower", "Les 99 noms") + gi("#/evenements", "cal", "Événements") + (kid ? '' : gi("#/tidjaniya", "layers", "Tariqas")) + '</div>' +
        '<h3>Aimer</h3><div class="ggrid">' + gi("#/aimer", "heart", "Gratitude et invocations") + DUR.icones() + gi("#/cartes", "mail", "Cartes de vœux") + gi("#/enfant", "star", "Espace enfant") + (!kid && femmeVisible() ? gi("#/femme", "flower", "Espace femme") : '') + gi("#/constellation", "star", "Ma constellation") + gi("#/profil", "user", "Profil") + '</div>';
    return { title: "Tout NÛR", html: segs("plus", [["Apprendre", app], ["Réciter, prier", rec], ["Méditer, aimer", med]]), back: "#/", tab: "#/" };
  });

  /* ---------------------------------------------------------------- PROFIL */
  route(/^\/profil$/, function () {
    return loadOpt().then(function (opt) {
      var p = prof(), L = loc(), st2 = opt.parcours ? parcoursNow(opt) : null;
      function lc(href, t, id) { return '<a class="lcardM" href="' + href + '"' + (id ? ' id="' + id + '"' : '') + '><span>' + t + '</span>' + ICO.arrow + '</a>'; }
      var html = '<div class="qhead"><span class="avatar big">' + avat() + '</span><div><div class="salutM">' + esc(p && p.nom ? p.nom : "Mon profil") + '</div><a class="hchip light" href="#/priere/reglages">' + ICO.pin + ' ' + esc(L.name) + '</a></div></div>' +
        '<div class="card gold"><strong>Fais connaître NÛR</strong><p>Un proche veut apprendre le Coran ? Envoie-lui NÛR, gratuite et sans publicité.</p><button class="btn alt" id="shapp">Partager à un proche ' + ICO.arrow + '</button></div>' +
        lc("#/plus", "Tout NÛR") + '<h3>Mes points</h3><a class="card plain-link" href="#/parcours"><div class="row between"><strong>' + (opt.parcours ? totalPts(opt) : 0) + ' points</strong><span class="pill">' + esc(st2 ? st2.pal.nom : "") + '</span></div>' + (st2 && st2.pal.seuil ? '<div class="bar"><i style="width:' + Math.min(100, Math.round(100 * st2.pts / st2.pal.seuil)) + '%"></i></div><div class="muted">' + st2.pts + ' / ' + st2.pal.seuil + ' pour le palier suivant</div>' : '') + '</a>',
        regl = lc("#/priere/reglages", "Horaires de prière") + '<div class="card"><strong>Langue</strong>' + langChips() + '</div>' +
        lotsSettingsHTML() + lc("#/profils", "Profils de l\'appareil") + lc("#/reglages", "Tous les réglages"),
        prop = '<a class="lcardM" href="#" id="shapp2"><span>Partager NÛR</span>' + ICO.arrow + '</a>' +
        '<div class="lcardM"><span>Nous contacter</span><span class="muted">en construction</span></div>' +
        lc("#/conditions", "Conditions d\'utilisation") + lc("#/confidentialite", "Politique de confidentialité") + lc("#/apropos", "Sources et licences") +
        '<a class="lcardM danger" href="#/reglages"><span>Supprimer mes données</span>' + ICO.arrow + '</a>' +
        '<p class="muted center">Version : ' + VERSION + '</p><p class="muted center appid">Identifiant d\'installation<br><code id="aid">' + esc(appId()) + '</code> <button class="btn alt" id="cpid">Copier</button></p>';
      return { title: "Profil", html: segs("profil", [["Profil", html], ["Paramètres", regl], ["À propos", prop]]), back: "#/", tab: "#/", bind: function (r) {
        bindLang(r); bindLotsSettings(r);
        function sh(e) { if (e) e.preventDefault(); share("NÛR", tr("NÛR : apprendre le Coran et les bases de la foi, pas à pas. Gratuit, sans publicité.") + " " + TF.home); }
        $("#shapp", r).onclick = sh; $("#shapp2", r).onclick = sh;
        $("#cpid", r).onclick = function () { var t = appId(); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast("Identifiant copié."); }, function () { toast(t); }); else toast(t); };
      } };
    });
  });
  route(/^\/conditions$/, function () {
    var html = '<h2>Conditions d\'utilisation</h2><div class="card"><p>NÛR est une application gratuite, sans publicité et sans abonnement, destinée à l\'apprentissage du Coran et des bases de la foi.</p><p>Le texte du Coran est celui du complexe du Roi Fahd (KFGQPC), riwaya de Warsh ʿan Nâfiʿ. Les contenus pédagogiques sont validés par l\'imam garant du projet ; la phonétique est une aide à la lecture qui ne remplace pas un enseignant.</p><p>Les horaires de prière sont calculés sur l\'appareil ; ils peuvent différer de ceux de ta mosquée.</p><p>Les profils enfants sont créés et contrôlés par un adulte responsable.</p></div>';
    return { title: "Conditions", html: html, back: "#/profil" };
  });
  route(/^\/confidentialite$/, function () {
    var html = '<h2>Politique de confidentialité</h2><p class="muted">Mise à jour : 28 décembre 2026.</p>' +
      '<div class="card"><h3>Ce qui reste sur ton appareil</h3><p>NÛR ne crée pas de compte et n\'a pas de serveur qui reçoit tes données. Prénoms, profils, points, prières cochées, lecture, mémorisation et journal sont enregistrés dans le stockage de ton navigateur, sur cet appareil seulement.</p></div>' +
      '<div class="card"><h3>Ce qui est envoyé à des services tiers</h3><ul>' +
      '<li><b>Position (OpenStreetMap Nominatim)</b> : si tu utilises « Me localiser » ou la localisation automatique, ta position arrondie à environ un kilomètre est envoyée à nominatim.openstreetmap.org pour trouver le nom de ta ville. Les heures de prière et la qibla, elles, sont calculées sur l\'appareil.</li>' +
      '<li><b>Recherche de ville (Open-Meteo)</b> : le nom que tu tapes est envoyé à geocoding-api.open-meteo.com pour proposer des villes.</li>' +
      '<li><b>Récitations (EveryAyah)</b> : écouter ou télécharger une sourate demande le fichier audio à everyayah.com.</li>' +
      (OPT && OPT.conf && OPT.conf.presence ? '<li><b>Compteur de présence (Supabase)</b> : pour afficher le nombre de personnes connectées, l\'application envoie à un serveur Supabase un identifiant aléatoire de connexion et l\'endroit où tu te trouves (application ou page de présentation), ainsi qu\'un identifiant aléatoire d\'installation compté une seule fois. Aucun prénom, aucune position, aucune donnée de pratique.</li>' : '') +
      '<li><b>Hébergement</b> : le serveur qui fournit les pages de NÛR reçoit, comme pour tout site, ton adresse IP. Sur teammajlis.github.io, c\'est celui de GitHub.</li>' +
      '<li><b>Transfert de ta progression</b> : pour passer d\'une adresse de NÛR à une autre, tes données voyagent dans un lien que tu ouvres ou copies toi-même. Elles y sont placées dans une partie que le navigateur n\'envoie à aucun serveur.</li>' +
      '<li><b>Liens que tu ouvres</b> : Mawaqit et WhatsApp ne sont contactés que si tu touches le lien correspondant.</li></ul>' +
      '<p>Ces services reçoivent, comme tout site, ton adresse IP et la requête. NÛR ne leur transmet ni prénom ni identifiant. Leurs propres politiques s\'appliquent : <a href="https://osmfoundation.org/wiki/Privacy_Policy" target="_blank" rel="noopener">OpenStreetMap</a>, <a href="https://open-meteo.com/en/terms" target="_blank" rel="noopener">Open-Meteo</a>.</p></div>' +
      '<div class="card"><h3>Tes droits</h3><p>« Exporter mes données » (dans Réglages) te donne une copie de tout ce que NÛR a enregistré ; « Tout effacer » supprime tout ce que NÛR a gardé sur cet appareil. Les fichiers exportés et l\'historique du navigateur restent à effacer par toi-même. Aucune publicité, aucun traceur, aucune mesure d\'audience.</p></div>';
    return { title: "Confidentialité", html: html, back: "#/profil" };
  });

  /* ---------------------------------------------------------------- Les dhikr */
  route(/^\/dhikr$/, function () {
    return loadOpt().then(function (opt) {
      var D = (opt.quot && opt.quot.dhikr) || [], k = today();
      if (!S.dhk || S.dhk.k !== k) S.dhk = { k: k, c: {} };
      var html = '<h2>Les dhikr</h2><p class="muted">Touche la formule pour compter. Les compteurs repartent à zéro chaque jour.</p>' + D.map(function (x, i) {
        var c = S.dhk.c[i] || 0, pct = Math.min(100, Math.round(100 * c / x.cible));
        return '<div class="invrow"><div><b class="ph">' + esc(x.ph) + '</b> <span class="muted">' + x.cible + ' fois</span><div class="ar small" lang="ar" dir="rtl">' + esc(x.ar) + '</div><div class="muted">' + esc(x.fr) + '</div></div><button class="ring" data-dk="' + i + '" style="--p:' + pct + '" aria-label="Compter"><span>' + c + '/' + Math.max(c, x.cible) + '</span></button></div>';
      }).join("") + NOTE_VALIDATION;
      return { title: "Dhikr", html: html, back: "#/mediter", tab: "#/mediter", bind: function (r) {
        $$("[data-dk]", r).forEach(function (b) { b.onclick = function () { var i = +b.dataset.dk; S.dhk.c[i] = (S.dhk.c[i] || 0) + 1; save(); if (navigator.vibrate) navigator.vibrate(10); render(); }; });
      } };
    });
  });

  /* ---------------------------------------------------------------- Événements à venir (calendrier Umm al-Qurâ) */
  var EVTS = [[1, 1, "Nouvel an de l'hégire"], [1, 10, "ʿÂchoûrâʾ"], [3, 12, "Mawlid, naissance du Prophète"], [7, 27, "Isrâʾ et Miʿrâj"], [8, 15, "Nuit du milieu de Chaʿbân"], [9, 1, "Début du Ramadân"],
    [9, 27, "Laylat al-Qadr (27e nuit)"], [10, 1, "ʿÎd al-Fitr"], [12, 9, "Jour de ʿArafa"], [12, 10, "ʿÎd al-Adhâ"]];
  function nextEvents(n) {
    var L = loc(), base = ymd(Date.now(), L.tz), out = [];
    for (var i = 0; i < 400 && out.length < n; i++) {
      var d = addDays(base, i), h = hNum(d);
      EVTS.forEach(function (e) { if (e[0] === h.m && e[1] === h.d && out.length < n) out.push([d, e[2], i, new Intl.DateTimeFormat(UIL(), { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(Date.UTC(d.y, d.m - 1, d.d, 12)))]); });
    }
    return out;
  }
  route(/^\/evenements$/, function () {
    var L = loc(), base = ymd(Date.now(), L.tz), out = [];
    for (var i = 0; i < 400 && out.length < 12; i++) {
      var d = addDays(base, i), h = hNum(d);
      EVTS.forEach(function (e) { if (e[0] === h.m && e[1] === h.d) out.push([d, e[2], i, e[0] + "." + e[1]]); });
    }
    var html = '<h2>Événements à venir</h2>' + (out.length ? '<ul class="list">' + out.map(function (x) {
      var dl = new Intl.DateTimeFormat(UIL(), { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(Date.UTC(x[0].y, x[0].m - 1, x[0].d, 12)));
      var ex = (NC().evts || {})[x[3]];
      return '<li><details class="card evt" style="margin:0"><summary><strong>' + esc(x[1]) + '</strong><div class="muted"><span data-noi18n>' + esc(dl) + ' · ' + esc(hijriOf(x[0])) + '</span> · <span>' + (x[2] === 0 ? "aujourd'hui" : "dans " + x[2] + " jours") + '</span></div></summary>' + (ex ? '<p>' + esc(ex[0]) + '</p><p>' + esc(ex[1]) + '</p><p class="muted small">Sources : ' + esc(ex[2]) + '</p>' : '') + '</details></li>';
    }).join("") + '</ul>' : '<p>Calendrier hégirien indisponible sur ce navigateur.</p>') +
      '<p class="muted">Dates calculées selon le calendrier Umm al-Qurâ ; elles peuvent varier d\'un jour selon l\'observation de la lune et les annonces de ta mosquée. Le décalage se règle dans les réglages. Les nuits commencent au coucher du soleil de la veille.</p>';
    return { title: "Événements", html: html, back: "#/mediter", tab: "#/mediter" };
  });

  /* ---------------------------------------------------------------- Tafsir au quotidien (v2.19)
     Un sujet par jour civil (366) et 40 sujets liés au calendrier hégirien, prioritaires à leur date. Textes : dossier tafsir/.
     Le sujet suit la journée, de minuit à minuit, avec la date hégirienne de cette journée (hNum, comme la page Prière). */
  var TAF = null, TAFM = {}, tafOff = 0, tafAlt = false, tafJour = "";
  function loadTaf() { if (TAF) return Promise.resolve(TAF); return fetch("tafsir/index.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { TAF = j; return j; }).catch(function () { return null; }); }
  function loadTafM(f) { if (TAFM[f]) return Promise.resolve(TAFM[f]); return fetch("tafsir/" + f + ".json").then(function (r) { if (!r.ok) throw new Error("tafsir"); return r.json(); }).then(function (j) { TAFM[f] = j; return j; }); }
  function mj(o) { return dayKey(o).slice(5); }
  /* Sujets du jour o : le temps fort hégirien d'abord, puis le sujet du jour civil. Entrée : [titre, sourate, verset début, verset fin (Warsh), temps fort] */
  function tafDe(o) {
    if (!TAF) return [];
    var h = hNum(o), a = TAF.hegire[h.m + "." + h.d], c = TAF.jours[mj(o)], out = [];
    if (a) out.push({ h: 1, k: h.m + "." + h.d, f: "hegire", x: a });
    if (c) out.push({ h: 0, k: mj(o), f: mj(o).slice(0, 2), x: c });
    return out;
  }
  function jourFmt(o, opt) { opt.timeZone = "UTC"; return new Intl.DateTimeFormat(UIL(), opt).format(new Date(Date.UTC(o.y, o.m - 1, o.d, 12))); }
  function maj1(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function tafTick() { if (tafJour && tafJour !== today()) render(); }
  var TAFS = { q: ["Al-Qourtoubî", "m. 671 H / 1273", "al-Jâmiʿ li-ahkâm al-Qourʾân"], j: ["Ibn Jouzayy", "m. 741 H / 1340", "at-Tashîl li-ʿouloûm at-tanzîl"], a: ["Ibn ʿÂchoûr", "m. 1973", "at-Tahrîr wa t-tanwîr"] };
  function tafCorps(t, q, tx) {
    var x = t.x, sn = x[1], s = q.byN[sn], fr = LK() === "fr", vs = s.v.filter(function (v) { return v[0] >= x[2] && v[0] <= x[3]; }), last = "";
    var tr0 = vs.map(function (v) { return frOf(sn, v[0], q) || ""; }).filter(Boolean).map(function (x) { return "<div>" + esc(x) + "</div>"; }).join("");
    var F = 'data-noi18n lang="fr" dir="ltr"';
    return '<h3 class="taft" ' + F + '>' + esc(x[0]) + '</h3>' +
      '<div class="card tafv"><div class="ar-line mushaf" lang="ar" dir="rtl">' + vs.map(function (v) { return esc(v[1]); }).join(" ") + '</div>' + (tr0 ? '<div class="trfr">' + tr0 + '</div>' : '') +
      '<a class="lnk small" href="#/reciter/' + sn + '?a=' + x[2] + '"><span data-noi18n>' + esc(s.fr) + ' · ' + x[2] + (x[3] > x[2] ? '-' + x[3] : '') + '</span></a></div>' +
      (fr ? '' : '<p class="muted small">Le commentaire est rédigé en français ; les extraits des savants sont donnés en arabe.</p>') +
      '<p class="tafe" ' + F + '>' + esc(tx.e) + '</p>' +
      '<div class="callout"><b>À vivre aujourd\'hui</b><div ' + F + '>' + esc(tx.g) + '</div></div>' +
      '<details class="card fold tafa"><summary><strong>Approfondir</strong></summary>' + tx.c.map(function (c) {
        var A = TAFS[c[0]], hd = c[0] + c[1], o = '';
        if (hd !== last) o = '<div class="tafs" ' + F + '><b>' + A[0] + '</b> <span class="muted">(' + A[1] + ')</span><div class="muted small">' + A[2] + ', sur ' + c[1] + '</div></div>';
        last = hd;
        return o + '<div class="ar-line tafx" lang="ar" dir="rtl">' + esc(c[2]) + '</div><p ' + F + '>' + esc(c[3]) + '</p>';
      }).join("") + (tx.n ? '<p class="tafn" ' + F + '>' + esc(tx.n) + '</p>' : '') +
      '<p class="muted small">Extraits repris mot pour mot de l\'édition numérique Quranic Universal Library (Tarteel), avec la numérotation des versets de cette édition (Hafs). Traductions et explications rédigées pour NÛR. Pour une situation personnelle, interroge ton imam.</p>' + (t.h ? '<p class="muted small">Le jour musulman commence au coucher du soleil, et la nuit précède la journée qui porte sa date.</p>' : '') + '<p class="muted small" data-noi18n>' + noteFr() + '</p></details>';
  }
  route(/^\/tafsir$/, function (m, params) {
    return Promise.all([loadQ(), loadOpt(), loadTaf()]).then(function (res) {
      var q = res[0]; if (!TAF) throw new Error("tafsir");
      var choix = params.h && TAF.hegire[params.h] ? { h: 1, k: params.h, f: "hegire", x: TAF.hegire[params.h] } : params.j && TAF.jours[params.j] ? { h: 0, k: params.j, f: params.j.slice(0, 2), x: TAF.jours[params.j] } : null;
      var o = addDays(ymd(Date.now(), loc().tz), tafOff), L = choix ? [choix] : tafDe(o), t = L[tafAlt && L[1] ? 1 : 0], autre = L[1] ? L[tafAlt ? 0 : 1] : null;
      tafJour = choix ? "" : today();
      return loadTafM(t.f).then(function (M) {
        var html = choix ? '<p class="muted center tafq" data-noi18n>' + esc(tafQuand(t)) + '</p>' :
          '<div class="datenav"><button class="iconbtn" id="tm" aria-label="Jour précédent">‹</button><div><strong data-noi18n>' + esc(maj1(jourFmt(o, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))) + '</strong><div class="muted" data-noi18n>' + esc(hijriOf(o)) + (t.h && t.x[4] !== "Ramadân" && LK() === "fr" ? ' · ' + esc(t.x[4]) : '') + '</div></div><button class="iconbtn" id="tp" aria-label="Jour suivant">›</button></div>';
        html += tafCorps(t, q, M[t.k]);
        if (autre) html += '<p class="center"><button class="lnk" id="talt">' + (autre.h ? "Revenir au sujet du calendrier musulman" : "Lire aussi le sujet du calendrier civil") + '</button></p>';
        html += '<p class="row between tafp">' + (!choix && tafOff ? '<button class="lnk" id="tj">Revenir à aujourd\'hui</button>' : '<span></span>') + '<a class="lnk" href="#/tafsir/sujets">Tous les sujets</a></p>';
        return { title: "Tafsir du jour", html: html, back: choix ? "#/tafsir/sujets" : "#/mediter", tab: "#/mediter", bind: function (r) {
          function b(id, fn) { var e = $(id, r); if (e) e.onclick = function () { fn(); render(); }; }
          b("#tm", function () { tafOff--; tafAlt = false; }); b("#tp", function () { tafOff++; tafAlt = false; }); b("#tj", function () { tafOff = 0; tafAlt = false; }); b("#talt", function () { tafAlt = !tafAlt; });
        } };
      });
    }).catch(function () { return { title: "Tafsir du jour", html: '<p>Le tafsir n\'a pas pu être chargé. Réessaie une fois connecté.</p>', back: "#/mediter", tab: "#/mediter" }; });
  });
  function tafQuand(t) {
    var a = t.k.split(t.h ? "." : "-"), lg = (UIL() || "fr").slice(0, 2);
    return t.h ? a[1] + " " + (HMOIS[lg] || HMOIS.fr)[a[0] - 1] : jourFmt({ y: 2028, m: +a[0], d: +a[1] }, { day: "numeric", month: "long" });
  }
  route(/^\/tafsir\/sujets$/, function () {
    return loadTaf().then(function (T) {
      if (!T) return { title: "Tous les sujets", html: '<p>Le tafsir n\'a pas pu être chargé. Réessaie une fois connecté.</p>', back: "#/tafsir", tab: "#/mediter" };
      function li(t) { return '<li><a href="#/tafsir?' + (t.h ? "h=" : "j=") + t.k + '"><span class="muted small" data-noi18n>' + esc(tafQuand(t)) + '</span><span data-noi18n lang="fr" dir="ltr">' + esc(t.x[0]) + '</span></a></li>'; }
      var n = +mj(ymd(Date.now(), loc().tz)).slice(0, 2), H = Object.keys(T.hegire).map(function (k) { return { h: 1, k: k, x: T.hegire[k] }; }).sort(function (a, b) { var x = a.k.split("."), y = b.k.split("."); return x[0] - y[0] || x[1] - y[1]; });
      var html = '<details class="card fold"><summary><strong>Calendrier musulman</strong></summary><ul class="tafl">' + H.map(li).join("") + '</ul></details>' +
        T.themes.map(function (th, i) {
          var mm = String(i + 1).padStart(2, "0"), J = Object.keys(T.jours).filter(function (k) { return k.slice(0, 2) === mm; }).sort();
          return '<details class="card fold"' + (i + 1 === n ? ' open' : '') + '><summary><span><strong data-noi18n>' + esc(maj1(jourFmt({ y: 2028, m: i + 1, d: 1 }, { month: "long" }))) + '</strong><span class="muted small tafth" data-noi18n lang="fr" dir="ltr">' + esc(th[0]) + '</span></span></summary><ul class="tafl">' + J.map(function (k) { return li({ h: 0, k: k, x: T.jours[k] }); }).join("") + '</ul></details>';
        }).join("");
      return { title: "Tous les sujets", html: html, back: "#/tafsir", tab: "#/mediter" };
    });
  });

  /* ---------------------------------------------------------------- Cartes de vœux (texte seul, sans représentation d'être vivant) */
  var CARTES = [["ʿÎd moubârak", "عيد مبارك"], ["Ramadân moubârak", "رمضان مبارك"], ["Djoumouʿa moubâraka", "جمعة مباركة"], ["Bârak Allâhou fîk", "بارك الله فيك"], ["Jazâk Allâhou khayran", "جزاك الله خيرا"]];
  route(/^\/cartes$/, function () {
    var html = '<h2>Cartes de vœux</h2><label class="f" for="cv">Formule</label><select id="cv">' + CARTES.map(function (c, i) { return '<option value="' + i + '">' + esc(c[0]) + '</option>'; }).join("") + '</select>' +
      '<label class="f" for="cm">Message (facultatif)</label><textarea id="cm" rows="3" maxlength="160" placeholder="Que Dieu accepte nos prières."></textarea>' +
      '<label class="f" for="cs2">Signature (facultatif)</label><input type="text" id="cs2" maxlength="40">' +
      '<canvas id="cvs" width="1080" height="1080" class="cardprev" aria-label="Aperçu de la carte"></canvas><p class="row"><button class="btn" id="cwa">Envoyer par WhatsApp</button><button class="btn alt" id="csh">Partager l\'image</button><button class="btn alt" id="clk">Copier le lien</button><button class="btn alt" id="cdl">Télécharger</button></p><p class="muted">WhatsApp s\'ouvre sur le téléphone, ou sur l\'ordinateur avec WhatsApp Web : le destinataire reçoit un lien qui affiche la carte.</p>';
    return { title: "Cartes", html: html, back: "#/aimer", tab: "#/aimer", bind: function (r) {
      var cv = $("#cvs", r);
      function cur() { return [+$("#cv", r).value, $("#cm", r).value.trim(), $("#cs2", r).value.trim()]; }
      function draw() { var c = cur(); drawCard(cv, CARTES[c[0]], c[1], c[2]); }
      ["#cv", "#cm", "#cs2"].forEach(function (s2) { $(s2, r).oninput = draw; $(s2, r).onchange = draw; });
      draw();
      $("#cwa", r).onclick = function () { var c = cur(), url = cardLink(c[0], c[1], c[2]); window.open("https://wa.me/?text=" + encodeURIComponent(CARTES[c[0]][0] + (c[1] ? "\n" + c[1] : "") + "\n" + url), "_blank", "noopener"); };
      $("#clk", r).onclick = function () { var c = cur(), url = cardLink(c[0], c[1], c[2]); if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast("Lien de la carte copié."); }, function () { toast(url); }); else toast(url); };
      $("#cdl", r).onclick = function () { var a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = "carte-nur.png"; a.click(); };
      $("#csh", r).onclick = function () {
        cv.toBlob(function (b) {
          var f = window.File ? new File([b], "carte-nur.png", { type: "image/png" }) : null;
          if (f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: "NÛR" }).catch(function () {});
          else $("#cdl", r).click();
        }, "image/png");
      };
    } };
  });

  /* ---------------------------------------------------------------- ancien lien du scanner, redirigé vers Plus */
  route(/^\/scanner$/, function () { navReplace("#/plus"); return { title: "Plus", html: "" };
  });
  

  /* ---------------------------------------------------------------- premier lancement, sur le modèle de MAARIFA */
  var obR = { prieres: true, routine: true, verset: true };
  var obDose = 5, obTrack = true;
  function autoLang() { if (STORE.lang) return; var n = (navigator.language || "fr").toLowerCase(), l = n.indexOf("ar") === 0 ? "ar" : n.indexOf("zh") === 0 ? "zh" : n === "en-gb" ? "en-GB" : n.indexOf("en") === 0 ? "en-US" : "fr"; STORE.lang = l; if (l !== "fr") { save(); applyLang(); prefetchLang(); } }
  function langChipsOb() {
    var L0 = LANG(), en = L0.indexOf("en") === 0, enV = (navigator.language || "").toLowerCase() === "en-gb" ? "en-GB" : "en-US";
    return '<div class="chipsH langs nt" role="group" aria-label="Langue">' + [["fr", "Français"], [en ? L0 : enV, "English"], ["zh", "中文"], ["ar", "العربية"]].map(function (l) { var on = l[0] === L0; return '<button class="chip' + (on ? " on" : "") + '" data-lang="' + l[0] + '" aria-pressed="' + on + '">' + l[1] + '</button>'; }).join("") + '</div>';
  }
  route(/^\/bienvenue$/, function (m, params) {
    var e = Math.max(1, Math.min(10, +params.e || 1)), html, N = 10;
    if (e >= 7 && STORE.profiles.length) e = 10;
    var bar = '<div class="prog"><div class="bar"><i style="width:' + Math.round(e * 100 / N) + '%"></i></div>' + (e > 6 && e < 10 ? '<a class="lnk" href="#/bienvenue?e=' + (e + 1) + '" id="pass">Passer cette étape</a>' : '') + '</div>';
    function slide(t, s, glyph) { return '<div class="obGlyph" aria-hidden="true">' + glyph + '</div><h2>' + t + '</h2><p class="lead">' + s + '</p><p><a class="btn big" href="#/bienvenue?e=' + (e + 1) + '">Suivant</a></p>'; }
    if (e === 1) { autoLang(); html = '<img class="oblogo" src="logo.svg" alt="NÛR"><h2>Ton compagnon pour apprendre le Coran</h2><p class="lead">Apprends, prie et progresse dans la foi, pas à pas.</p>' +
      (iosWeb() ? '<div class="card gold iosw" id="iosw"><strong>Installe NÛR avant de commencer</strong><p>Sur iPhone et iPad, Safari peut effacer ta progression après 7 jours sans visite. Installée sur l\'écran d\'accueil, NÛR n\'est pas concernée.</p>' +
        '<details><summary>Comment l\'installer</summary><ol>' + IOS_PAS + '<li>Touche « Ajouter », puis ouvre NÛR depuis sa nouvelle icône.</li></ol></details></div>' : '') +
      '<p><a class="btn big" href="#/bienvenue?e=5">Commencer</a></p><p class="muted small" style="margin:.8rem 0 .2rem">Langue</p>' + langChipsOb() + '<p><a class="lnk" href="#" id="skip">Passer l\'introduction</a></p><p><a class="lnk" href="#/transfert">J\'ai déjà une progression NÛR</a></p>'; }
    else if (e === 2) html = slide("Construis ta routine", "Quelques minutes par jour : un verset, un dhikr, un hadith et ta lecture du Coran.", "☾");
    else if (e === 3) html = slide("Suivi des prières", "Les horaires selon ton lieu, la qibla, et tes prières marquées chaque jour.", "◎");
    else if (e === 4) html = slide("Apprendre pas à pas", "Des leçons courtes, des quiz et des points, de l\'Étincelle à l\'Étoile.", "✦");
    else if (e === 5) html = '<h2>Ton objectif</h2><p class="muted">Combien de versets veux-tu lire chaque jour ?</p><div class="chipsH" role="group" aria-label="Versets par jour">' + [3, 5, 10, 20].map(function (n) { return '<button class="chip' + (obDose === n ? " on" : "") + '" data-dose="' + n + '" aria-pressed="' + (obDose === n) + '">' + n + ' versets</button>'; }).join("") + '</div>' +
      '<label class="tcard" style="text-align:left"><span><b>Suivre mes prières</b><small>Cocher chaque prière accomplie, en privé.</small></span><input type="checkbox" class="sw" id="obtr"' + (obTrack ? " checked" : "") + '></label>' +
      '<h3>En trois semaines</h3><div class="projG">' + (obTrack ? '<div><b>' + (21 * 5) + '</b><span>prières cochées</span></div>' : '') + '<div><b>' + (21 * obDose) + '</b><span>versets lus</span></div><div><b>21</b><span>dhikr du jour</span></div><div><b>21</b><span>hadiths médités</span></div></div><p class="muted small">Si tu suis ta routine chaque jour.</p><p><a class="btn big" href="#/bienvenue?e=7">C\'est parti</a></p>';
    else if (e === 6) html = '<div class="obGlyph" aria-hidden="true">◌</div><h2>Choisis tes rappels</h2><div style="text-align:left">' +
      [["prieres", "Heures des prières", "Une alerte pour chaque prière"], ["routine", "Routine quotidienne", "Un rappel pour tes objectifs du jour"], ["verset", "Verset du jour", "Un verset chaque jour"]].map(function (x) {
        return '<label class="tcard"><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span><input type="checkbox" class="sw" data-rp="' + x[0] + '"' + (obR[x[0]] ? " checked" : "") + '></label>';
      }).join("") + '<p class="muted">Sur une application web, les notifications arrivent lorsque NÛR est ouverte ou installée.</p></div><p><button class="btn big" id="go6">Continuer</button></p>';
    else if (e === 7) html = '<h2>Quel est ton prénom ?</h2><input type="text" id="pn" maxlength="24" autocomplete="off" placeholder="Prénom" value="' + esc(pf.nom) + '" class="bigin"><p><button class="btn big" id="go7">Continuer</button></p>';
    else if (e === 8) html = '<h2>Qui utilise ce profil ?</h2><div class="who" role="group" aria-label="Qui utilise ce profil">' +
      '<button type="button" data-t="homme" aria-pressed="' + (pf.type === "homme") + '">Homme</button><button type="button" data-t="femme" aria-pressed="' + (pf.type === "femme") + '">Femme</button>' +
      '<button type="button" class="sub" data-t="garcon" aria-pressed="' + (pf.type === "garcon") + '">Enfant (garçon)</button><button type="button" class="sub" data-t="fille" aria-pressed="' + (pf.type === "fille") + '">Enfant (fille)</button></div><p class="muted">Un profil enfant reste sous la responsabilité d\'un adulte.</p><p><button class="btn big" id="go8">Continuer</button></p>';
    else if (e === 9) {
      var kid = pf.type === "garcon" || pf.type === "fille";
      html = '<h2>Indique ton âge</h2><p class="muted">Cela permet de proposer un contenu adapté.</p><input type="number" id="pa" min="7" max="120" inputmode="numeric" placeholder="Âge" value="' + esc(pf.age) + '" class="bigin">' +
        (kid ? '<div class="card" style="text-align:left"><h3>Profil enfant : accord de l\'adulte</h3><p class="muted">Un profil enfant se crée sous la responsabilité d\'un adulte, à partir de 7 ans.</p><label class="chk"><input type="checkbox" id="pok"> Je suis l\'adulte responsable de cet enfant et j\'autorise ce profil.</label>' +
          '<label class="f" for="pc">' + (STORE.pin ? "Code parental" : "Choisir un code parental (4 chiffres)") + '</label><input type="password" id="pc" inputmode="numeric" maxlength="4" pattern="[0-9]*" autocomplete="off"><p class="muted">Ce code sera demandé pour quitter le profil enfant, ouvrir ses réglages et valider ses paliers.</p></div>' : '') +
        '<p><button class="btn big" id="go9">Continuer</button></p>';
    } else html = '<h2>Ton lieu</h2><p>Le lieu sert à calculer les heures de prière et la qibla, partout dans le monde. Il est gardé sur ton appareil ; « Me localiser » demande seulement le nom de la ville à OpenStreetMap.</p><div style="text-align:left">' + lieuHTML() + '</div><p style="margin-top:1rem"><button class="btn alt" id="later">Plus tard</button></p>';
    return { title: "", html: '<div class="ob">' + bar + html + '</div>', bare: true, tab: null, bind: function (r) {
      var sk = $("#skip", r); if (sk) sk.onclick = function (ev) { ev.preventDefault(); finishOb(); };
      $$("[data-dose]", r).forEach(function (b) { b.onclick = function () { obDose = +b.dataset.dose; render(); }; });
      var otr = $("#obtr", r); if (otr) otr.onchange = function () { obTrack = otr.checked; render(); };
      if (typeof bindLang === "function") bindLang(r);
      var ps = $("#pass", r);
      if (ps && e === 9) ps.onclick = function (ev) { ev.preventDefault(); if (pf.type === "garcon" || pf.type === "fille") return toast("Pour un profil enfant, l'âge et l'accord de l'adulte sont nécessaires."); createAndGo(); };
      if (ps && e === 8) ps.onclick = function (ev) { ev.preventDefault(); pf.type = "adulte"; location.hash = "#/bienvenue?e=9"; };
      $$("[data-rp]", r).forEach(function (c) { c.onchange = function () { obR[c.dataset.rp] = c.checked; }; });
      var g6 = $("#go6", r); if (g6) g6.onclick = function () { location.hash = "#/bienvenue?e=7"; if (obR.prieres || obR.routine || obR.verset) askNotif(); };
      var g7 = $("#go7", r); if (g7) g7.onclick = function () { pf.nom = $("#pn", r).value.trim().slice(0, 24); location.hash = "#/bienvenue?e=8"; };
      $$(".who button", r).forEach(function (b) { b.onclick = function () { pf.type = b.dataset.t; $$(".who button", r).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }; });
      var g8 = $("#go8", r); if (g8) g8.onclick = function () { if (!pf.type) pf.type = "adulte"; location.hash = "#/bienvenue?e=9"; };
      function createAndGo() {
        var kid = pf.type === "garcon" || pf.type === "fille", age = Math.round(+($("#pa", r) && $("#pa", r).value)), pr;
        if (kid) {
          var code = $("#pc", r).value;
          if (!(age >= 7 && age <= 17)) return toast("L'âge d'un enfant doit être compris entre 7 et 17 ans.");
          if (!$("#pok", r).checked) return toast("L'accord de l'adulte responsable est nécessaire.");
          if (!/^\d{4}$/.test(code)) return toast("Le code parental doit comporter 4 chiffres.");
          pr = pinHash(code).then(function (h) { if (STORE.pin && STORE.pin !== h) { toast("Code parental incorrect."); return null; } STORE.pin = h; return addProfile({ nom: pf.nom, type: pf.type, age: age }); });
        } else pr = Promise.resolve(addProfile({ nom: pf.nom, type: pf.type || "adulte", age: age >= 7 ? age : undefined }));
        pr.then(function (id) {
          if (!id) return; switchProfile(id); var s2 = stt(); s2.lang = STORE.lang || "fr";
          s2.rappels = { prieres: !!obR.prieres, routine: !!obR.routine, verset: !!obR.verset }; s2.notif = !!obR.prieres;
          s2.dose = obDose; if (!obTrack) s2.prayerOff = true; if (kid) s2.prayerTrack = false; save(); location.hash = "#/bienvenue?e=10";
        });
      }
      var g9 = $("#go9", r); if (g9) g9.onclick = createAndGo;
      if (e === 10) {
        if (!STORE.profiles.length) switchProfile(addProfile({ nom: pf.nom, type: "adulte" }));
        bindLieu(r, function () { finishOb(); });
        $("#later", r).onclick = finishOb;
      }
    } };
  });
  /* ================================================================ fin de la structure MAARIFA */
  /* ================================================================ v1.4 : audio, traduction, qibla, lieu mondial, cartes */
  function frOn() { var L = S.settings.layers; return !L || L.fr !== false; }
  function frOf(sn, a, q) {
    var F = OPT && OPT.fr && OPT.fr.suras && OPT.fr.suras[sn], s = q.byN[sn]; if (!F || !s) return null;
    for (var i = 0; i < s.v.length; i++) if (s.v[i][0] === a) return F[i] || "";
    return null;
  }
  function frLine(sn, a, q) {
    if (!frOn()) return "";
    var t = frOf(sn, a, q); if (t === null) return "";
    return t ? '<div class="trfr" lang="fr">' + esc(t) + '</div>' : '<div class="trfr muted">' + esc(tr("Le sens de ce verset est donné avec le verset suivant.")) + '</div>';
  }
  var NOTE_FR = 'Traduction du sens : Muhammad Hamidullah, QuranEnc.com (french_hameedullah v1.0.0), reproduite sans modification.';

  /* ---------------------------------------------------------------- audio verset par verset (Warsh, EveryAyah.com) */
  var RECITERS = [["warsh_ibrahim_aldosary_128kbps", "Ibrahim Al-Dosary"], ["warsh_yassin_al_jazaery_64kbps", "Yassin Al-Jazaery"], ["warsh_Abdul_Basit_128kbps", "Abdul Basit Abdul Samad"]];
  function reciter() { var k = S.settings.reciter, r = RECITERS.filter(function (x) { return x[0] === k; })[0]; return r || RECITERS[0]; }
  var HAFS = null;
  function loadHafs() { if (HAFS) return Promise.resolve(HAFS); return fetch("hafs.json").then(function (r) { return r.json(); }).then(function (j) { HAFS = j.suras; return HAFS; }); }
  function p3(n) { return String(n).padStart(3, "0"); }
  /* v2.19.1 : chez EveryAyah, les fichiers d'Abdul Basit suivent la numérotation de Warsh, les autres celle de Ḥafṣ (contrôlé sur les 114 sourates).
     Exceptions d'Abdul Basit : 67 suit Ḥafṣ ; dans 26, le verset 210 occupe deux fichiers. Rend, pour chaque fichier, [premier, dernier] verset de Warsh. */
  var RECW = "warsh_Abdul_Basit_128kbps";
  function audMap(sn, rec) {
    var A = HAFS[sn] || [], n = 0, out = [];
    if ((rec || reciter()[0]) !== RECW || sn === 67) return A;
    A.forEach(function (f) { n = Math.max(n, f[1]); });
    for (var w = 1; w <= n; w++) { out.push([w, w]); if (sn === 26 && w === 210) out.push([w, w]); }
    return out;
  }
  function hafsCover(sn, w) { var A = audMap(sn), out = []; A.forEach(function (fl, i) { if (fl[0] <= w && w <= fl[1]) out.push(i + 1); }); return out; }
  var PL = { a: null, sn: 0, q: [], i: 0, on: false };
  function plUrl(sn, h) { return "https://everyayah.com/data/warsh/" + reciter()[0] + "/" + p3(sn) + p3(h) + ".mp3"; }
  function plMark() {
    $$(".vcard.playing").forEach(function (e) { e.classList.remove("playing"); });
    var it = PL.q[PL.i]; if (!it || !PL.on) return;
    if (LOTS && it[1]) LOTS.verse(it[1]);
    var el = it[1] === 0 ? document.querySelector(".vcard.bsm") : document.getElementById("v" + it[1]);
    if (el) { el.classList.add("playing"); el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }
  function plBar() {
    var b = document.getElementById("pbar");
    if (!PL.q.length) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "pbar"; b.className = "pbar"; document.body.appendChild(b); }
    var it = PL.q[PL.i] || PL.q[0];
    b.innerHTML = '<div class="pinfo"><b>' + esc(reciter()[1]) + '</b><span>Sourate ' + PL.sn + (it ? (it[1] ? ', verset ' + it[1] : ', basmala') : '') + ((PL.rep || 1) > 1 ? ' · ' + (PL.cnt + 1) + ' / ' + PL.rep : '') + (PL.loops !== 1 && PL.loops != null ? ' · boucle ' + PL.loopN + (PL.loops ? ' / ' + PL.loops : '') : '') + '</span></div>' +
      '<button class="ib" id="pprev" aria-label="Verset précédent">⏮</button><button class="ib big" id="pplay" aria-label="' + (PL.on ? "Pause" : "Lecture") + '">' + (PL.on ? "❚❚" : "▶") + '</button><button class="ib" id="pnext" aria-label="Verset suivant">⏭</button><button class="ib" id="pstop" aria-label="Fermer le lecteur">×</button>';
    $("#pprev", b).onclick = function () { plGo(Math.max(0, PL.i - 1)); };
    $("#pnext", b).onclick = function () { plGo(Math.min(PL.q.length - 1, PL.i + 1)); };
    $("#pplay", b).onclick = function () { if (PL.on) { PL.a.pause(); PL.on = false; plBar(); plMark(); } else plGo(PL.i); };
    $("#pstop", b).onclick = plStop;
    i18n(b);
  }
  function plGo(i) {
    PL.i = i; var it = PL.q[i]; if (!it) return plStop();
    if (!PL.a) { PL.a = new Audio(); PL.a.onended = function () {
      if ((PL.rep || 1) > 1 && ++PL.cnt < PL.rep) return plGo(PL.i);
      PL.cnt = 0;
      if (PL.i + 1 < PL.q.length) plGo(PL.i + 1);
      else if (PL.loops === 0 || (PL.loops > 1 && PL.loopN < PL.loops)) { PL.loopN++; plGo(0); }
      else { PL.on = false; plBar(); plMark(); }
    }; PL.a.onerror = function () { toast("Récitation indisponible : vérifie la connexion ou télécharge la sourate pour l'écoute hors ligne."); PL.on = false; plBar(); }; }
    var tok = PL.tok = (PL.tok || 0) + 1;
    plSrc(plUrl(PL.sn, it[0])).then(function (src) {
      if (tok !== PL.tok) return;
      PL.a.src = src; PL.a.playbackRate = S.settings.speed || 1;
      PL.a.play().then(function () { PL.on = true; plBar(); plMark(); }).catch(function () { PL.on = false; plBar(); });
    });
  }
  function plStop() { if (PL.a) PL.a.pause(); PL.on = false; PL.q = []; plBar(); plMark(); }
  function playVerse(sn, w) { return loadHafs().then(function () { if (w === 0 && reciter()[0] === RECW) return toast("Ce récitateur n'a pas d'enregistrement séparé pour la basmala."); PL.rep = 1; PL.cnt = 0; PL.loops = 1; PL.loopN = 1; PL.sn = sn; PL.q = (w === 0 ? [1] : hafsCover(sn, w)).map(function (h) { return [h, w]; }); plGo(0); }); }
  function playFrom(sn, w) {
    return loadHafs().then(function () {
      var A = audMap(sn); PL.rep = 1; PL.cnt = 0; PL.loops = 1; PL.loopN = 1; PL.sn = sn; PL.q = [];
      A.forEach(function (fl, i) { if (fl[0] >= w || (fl[1] >= w && fl[0] < w)) PL.q.push([i + 1, Math.max(fl[0], w)]); });
      plGo(0);
    });
  }

  /* ---------------------------------------------------------------- hadiths sur la prière (vérifiés sur sunnah.com le 18 novembre 2026) */
  var HADP = {
    fajr: ["Les deux rakʿa de l'aube valent mieux que ce monde et tout ce qu'il contient.", "ʿÂʾicha", "Ṣaḥîḥ Muslim, n° 725a"],
    dhuhr: ["Si les gens savaient la récompense de la prière du Dhuhr accomplie au début de son temps, ils s'y précipiteraient.", "Abû Hurayra", "Ṣaḥîḥ al-Boukhârî, n° 615 (extrait)"],
    asr: ["Celui qui manque la prière du ʿAsr, c'est comme s'il avait perdu sa famille et ses biens.", "Ibn ʿOmar", "Ṣaḥîḥ al-Boukhârî, n° 552"],
    maghrib: ["Ma communauté restera dans le bien tant qu'elle ne retardera pas la prière du Maghrib jusqu'à ce que les étoiles apparaissent en nombre.", "Abû Ayyoûb", "Sunan Abî Dâwoud, n° 418, jugé ḥasan ṣaḥîḥ par al-Albânî"],
    isha: ["Celui qui accomplit la prière du ʿIshâʾ en groupe, c'est comme s'il avait prié la moitié de la nuit ; et celui qui accomplit la prière de l'aube en groupe, c'est comme s'il avait prié toute la nuit.", "ʿOthmân ibn ʿAffân", "Ṣaḥîḥ Muslim, n° 656a"],
    tous: ["Les cinq prières sont comme une rivière à la porte de l'un de vous, où il se laverait cinq fois par jour : il ne lui resterait aucune saleté. Ainsi Dieu efface par elles les fautes.", "Abû Hurayra", "Ṣaḥîḥ al-Boukhârî, n° 528"]
  };
  function hadithCard(h) { return '<div class="card hadp"><blockquote class="hq">' + esc(h[0]) + '</blockquote><p class="muted" style="margin:0">Sens rapporté par ' + esc(h[1]) + '. ' + esc(h[2]) + '.</p></div>'; }

  /* ---------------------------------------------------------------- lieu : recherche mondiale, GPS précis, mise à jour automatique */
  function geoSearch(qs) {
    return fetch("https://geocoding-api.open-meteo.com/v1/search?count=8&language=" + (LK() === "fr" ? "fr" : LK()) + "&format=json&name=" + encodeURIComponent(qs)).then(function (r) { return r.json(); }).then(function (j) {
      return (j.results || []).map(function (x) { return { name: x.name + (x.admin1 && x.admin1 !== x.name ? ", " + x.admin1 : "") + (x.country ? ", " + x.country : ""), lat: +x.latitude.toFixed(4), lng: +x.longitude.toFixed(4), tz: tzFor(x.timezone) }; }).filter(function (x) { return x.tz; });
    });
  }
  /* deux décimales (environ un kilomètre) suffisent pour nommer la ville : la position précise ne quitte pas l'appareil */
  function revGeo(lat, lng) {
    return fetch("https://nominatim.openstreetmap.org/reverse?format=json&zoom=12&accept-language=" + (LK() === "fr" ? "fr" : LK()) + "&lat=" + lat.toFixed(2) + "&lon=" + lng.toFixed(2)).then(function (r) { return r.json(); }).then(function (j) {
      var a = j.address || {}; return [a.city || a.town || a.village || a.municipality || a.suburb || a.county, a.country].filter(Boolean).join(", ");
    }).catch(function () { return ""; });
  }
  function distKm(a, b) { var R = 6371, t = Math.PI / 180, dl = (b.lat - a.lat) * t, dg = (b.lng - a.lng) * t, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dg / 2) * Math.sin(dg / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function gpsLocate(silent) {
    return new Promise(function (res) {
      if (!navigator.geolocation) { if (!silent) toast("Géolocalisation indisponible sur cet appareil."); return res(null); }
      navigator.geolocation.getCurrentPosition(function (p) {
        var l = { name: "Ma position", lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, gps: true, acc: Math.round(p.coords.accuracy) };
        var cur = S.settings.loc; if (silent && cur && !cur.def && distKm(cur, l) <= 3) { l.name = cur.name; return res(l); } // pas de requête inutile à Nominatim
        revGeo(l.lat, l.lng).then(function (n) { if (n) l.name = n; res(l); });
      }, function () { if (!silent) toast("Position refusée ou indisponible."); res(null); }, silent ? { enableHighAccuracy: false, timeout: 20000, maximumAge: 1800000 } : { enableHighAccuracy: true, timeout: 20000, maximumAge: 300000 });
    });
  }
  function autoLocate() {
    if (!STORE.active || !S.settings.autoLoc || !navigator.geolocation) return;
    var go = function () { gpsLocate(true).then(function (l) { if (!l) return; var cur = S.settings.loc; if (!cur || distKm(cur, l) > 3) { S.settings.loc = l; save(); scheduleNotifs(); toast("Lieu mis à jour : " + l.name); render(); } }); };
    if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: "geolocation" }).then(function (st) { if (st.state === "granted") go(); }).catch(function () {});
  }
  function lieuHTML() {
    var L = loc(), st = S.settings;
    return '<div class="card"><p style="margin-top:0"><strong>' + esc(L.name) + '</strong><br><span class="muted">' + L.lat.toFixed(4) + ', ' + L.lng.toFixed(4) + ' · ' + esc(L.tz) + (L.acc ? ' · précision ' + L.acc + ' m' : '') + '</span></p>' +
      '<label class="tcard"><span><b>Localisation automatique</b><small>NÛR suit ta position à chaque ouverture, dans n\'importe quelle ville du monde.</small></span><input type="checkbox" class="sw" id="autol"' + (st.autoLoc ? " checked" : "") + '></label>' +
      '<p class="row" style="margin:0"><button class="btn" id="gps">Me localiser maintenant</button></p>' +
      '<label class="f" for="gq">Rechercher une ville, partout dans le monde</label><div class="row" style="margin:0"><input type="search" id="gq" placeholder="Ex. Dzaoudzi, Dakar, Lyon" style="flex:1"><button class="btn alt" id="gqb">Rechercher</button></div><ul class="list" id="gres"></ul><p class="muted small">Noms de lieux : © contributeurs OpenStreetMap, Open-Meteo et GeoNames.</p></div>';
  }
  function bindLieu(r, done) {
    var st = S.settings;
    function set(l) { st.loc = l; save(); scheduleNotifs(); toast("Lieu enregistré : " + l.name); if (done) done(l); else render(); }
    $("#autol", r).onchange = function (e) { st.autoLoc = e.target.checked; save(); if (st.autoLoc) gpsLocate(false).then(function (l) { if (l) set(l); }); };
    $("#gps", r).onclick = function () { gpsLocate(false).then(function (l) { if (l) { st.autoLoc = true; set(l); } }); };
    function search() {
      var v = $("#gq", r).value.trim(); if (v.length < 2) return;
      $("#gres", r).innerHTML = '<li class="muted">Recherche…</li>';
      geoSearch(v).then(function (L2) {
        $("#gres", r).innerHTML = L2.length ? L2.map(function (l, i) { return '<li><a href="#" data-gi="' + i + '"><span class="nm">' + esc(l.name) + '<small>' + esc(l.tz) + '</small></span></a></li>'; }).join("") : '<li class="muted">Aucune ville trouvée.</li>';
        $$("[data-gi]", r).forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); st.autoLoc = false; set(L2[+a.dataset.gi]); }; });
      }).catch(function () { $("#gres", r).innerHTML = '<li class="callout warn">Connexion nécessaire pour la recherche.</li>'; });
    }
    $("#gqb", r).onclick = search; $("#gq", r).onkeydown = function (e) { if (e.key === "Enter") search(); };
  }

  /* ---------------------------------------------------------------- qibla : direction, soleil, boussole */
  function cardinal(b) { var N = ["nord", "nord-nord-est", "nord-est", "est-nord-est", "est", "est-sud-est", "sud-est", "sud-sud-est", "sud", "sud-sud-ouest", "sud-ouest", "ouest-sud-ouest", "ouest", "ouest-nord-ouest", "nord-ouest", "nord-nord-ouest"]; return N[Math.round(((b % 360) + 360) % 360 / 22.5) % 16]; }
  function versC(b) { var c = cardinal(b); return (/^[eo]/.test(c) ? "l'" : "le ") + c; }
  function sunAzEl(lat, lng, t) {
    var jd = t / 864e5 + 2440587.5, sp = P.sunPosition(jd), R = Math.PI / 180;
    var d = new Date(t), utcMin = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
    var H = ((utcMin + sp.eqt * 60 + 4 * lng) / 4 - 180) * R, la = lat * R, de = sp.decl * R;
    var el = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H));
    var az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(de) * Math.cos(la)) / R + 180;
    return { az: (az + 360) % 360, el: el / R };
  }

  /* ---------------------------------------------------------------- cartes de vœux : rendu partagé */
  function drawCard(cv, c, msg, sg) {
    var x = cv.getContext("2d");
    function wrap(t, maxW) { var w = t.split(" "), L = [], cur = ""; w.forEach(function (s) { var tt = cur ? cur + " " + s : s; if (x.measureText(tt).width > maxW && cur) { L.push(cur); cur = s; } else cur = tt; }); if (cur) L.push(cur); return L; }
    var OR = "#E6BE6A", AR = "'KFGQPC Warsh', 'Amiri', 'Traditional Arabic', serif", TI = "'NurDisplay', 'NurText', sans-serif", TX = "'NurText', system-ui, sans-serif";
    /* polices de l'application : la carte est redessinée une fois quand elles sont prêtes */
    var job = cv._job = (cv._job || 0) + 1;
    if (document.fonts && !cv._fonts) Promise.all(["104px 'KFGQPC Warsh'", "68px 'NurDisplay'", "44px 'NurText'"].map(function (f, i) { return document.fonts.load(f, i ? "ʿÎâ" : c[1]); })).then(function () { cv._fonts = true; if (cv._job === job) drawCard(cv, c, msg, sg); }).catch(function () {});
    function star8(cx, cy, r, rot, fill) { x.beginPath(); for (var i = 0; i < 16; i++) { var a = (rot + i * 22.5) * Math.PI / 180, q = i % 2 ? r * .7654 : r; x[i ? "lineTo" : "moveTo"](cx + Math.sin(a) * q, cy - Math.cos(a) * q); } x.closePath(); if (fill) x.fill(); else x.stroke(); }
    function ring(cx, cy, r) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
    x.fillStyle = "#0F2140"; x.fillRect(0, 0, 1080, 1080); x.lineJoin = "round"; x.lineCap = "round";
    /* fond : étoiles et croix, à peine visibles */
    x.strokeStyle = "rgba(213,223,234,.07)"; x.lineWidth = 1.5; for (var i = 0; i < 7; i++) for (var j = 0; j < 7; j++) star8(90 + i * 150, 90 + j * 150, 75, 0);
    /* cadre : deux filets et une étoile à chaque angle */
    x.strokeStyle = OR; x.lineWidth = 2.5; x.strokeRect(48, 48, 984, 984); x.lineWidth = 1; x.strokeRect(66, 66, 948, 948);
    [[57, 57], [1023, 57], [57, 1023], [1023, 1023]].forEach(function (p) { x.fillStyle = "#0F2140"; star8(p[0], p[1], 34, 0, true); x.lineWidth = 2; star8(p[0], p[1], 34, 0); x.fillStyle = OR; star8(p[0], p[1], 13, 0, true); });
    /* rosace d'astrolabe et croissant */
    x.lineWidth = 1.5; ring(540, 232, 126); for (i = 0; i < 72; i++) { var a = i * Math.PI / 36, r0 = i % 6 ? 119 : 112; x.beginPath(); x.moveTo(540 + Math.sin(a) * r0, 232 - Math.cos(a) * r0); x.lineTo(540 + Math.sin(a) * 126, 232 - Math.cos(a) * 126); x.stroke(); }
    x.lineWidth = 2.5; star8(540, 232, 102, 0); x.lineWidth = 1.2; star8(540, 232, 88, 22.5);
    x.fillStyle = OR; x.beginPath(); x.arc(540, 232, 46, -1.05, .98, true); x.arc(559, 232, 38, .92, -.98, false); x.closePath(); x.fill();
    x.textAlign = "center"; x.fillStyle = "#FAF6EC"; x.direction = "rtl"; x.font = "104px " + AR; x.fillText(c[1], 540, 510, 900); x.direction = "ltr";
    x.fillStyle = OR; x.font = "68px " + TI; x.fillText(c[0], 540, 640, 900);
    x.strokeStyle = OR; x.lineWidth = 1.2; x.beginPath(); x.moveTo(330, 690); x.lineTo(510, 690); x.moveTo(570, 690); x.lineTo(750, 690); x.stroke(); star8(540, 690, 11, 0, true);
    x.fillStyle = "#FAF6EC"; x.font = "400 40px " + TX; wrap(msg || "", 800).slice(0, 4).forEach(function (l, i) { x.fillText(l, 540, 760 + i * 54); });
    if (sg) { x.fillStyle = OR; x.font = "38px " + TI; x.fillText(sg, 540, 976); }
    x.fillStyle = "rgba(250,246,236,.7)"; x.font = "24px " + TI; x.fillText("N Û R", 540, 1008);
  }
  function cardLink(f, m, s) { return TF.home + "#/carte?f=" + f + "&m=" + encodeURIComponent(m || "") + "&s=" + encodeURIComponent(s || ""); }
  route(/^\/carte$/, function (m, params) {
    var f = Math.max(0, Math.min(CARTES.length - 1, +params.f || 0)), msg = (params.m || "").slice(0, 160), sg = (params.s || "").slice(0, 40);
    var html = '<h2>Une carte pour toi</h2><canvas id="cvs" width="1080" height="1080" class="cardprev" aria-label="' + esc(CARTES[f][0] + (msg ? ". " + msg : "")) + '"></canvas>' +
      (msg || sg ? '<p class="muted small">Message écrit par la personne qui t\'a envoyé ce lien, pas par NÛR. NÛR ne demande jamais d\'argent ni de code par une carte.</p>' : '') +
      '<p class="row"><a class="btn" href="#/cartes">Créer ma carte</a><a class="btn alt" href="#/">Découvrir NÛR</a></p>';
    return { title: "Carte de vœux", html: html, back: STORE.onboarded ? "#/" : null, tab: STORE.onboarded ? "#/" : null, bare: !STORE.onboarded, bind: function (r) { drawCard($("#cvs", r), CARTES[f], msg, sg); } };
  });
  /* ================================================================ fin v1.4 */
  /* ================================================================ v1.5 : langue de l'interface (fr, en-US, en-GB, zh, ar) */
  var LANGS = [["fr", "Français"], ["en-US", "English (US)"], ["en-GB", "English (UK)"], ["zh", "中文"], ["ar", "العربية"]];
  function LANG() { return (STORE.active && S.settings.lang) || STORE.lang || "fr"; }
  function LK() { var l = LANG(); return l.indexOf("en") === 0 ? "en" : l; }
  function UIL() { var l = LANG(); return l === "fr" ? "fr-FR" : l === "zh" ? "zh-CN" : l === "ar" ? "ar" : l; }
  function TRF() { var k = LK(); return k === "en" ? "traduction-en.json" : k === "zh" ? "traduction-zh.json" : k === "ar" ? "tafsir-ar.json" : "traduction-fr.json"; }
  function noteFr() { var f = OPT && OPT.fr; return f ? (LK() === "ar" ? "التفسير : " : LK() === "fr" ? "Traduction du sens : " : LK() === "zh" ? "译文：" : "Translation: ") + f.source + "." : ""; }
  /* hors ligne : le dictionnaire et la traduction du Coran de la langue choisie sont chargés une fois, puis gardés par le service worker */
  function prefetchLang() { if (LK() === "fr") return; try { fetch("i18n-" + LK() + ".json").catch(function () {}); fetch(TRF()).catch(function () {}); } catch (e) {} }
  function setLang(l) { if (STORE.active) S.settings.lang = l; STORE.lang = l; OPT = null; save(); applyLang(); prefetchLang(); }
  function applyLang() { var k = LK(); document.documentElement.lang = k === "zh" ? "zh-CN" : LANG(); document.documentElement.dir = k === "ar" ? "rtl" : "ltr"; }
  var D = [
    ["Apprendre", "Learn", "学习", "تعلّم"], ["Prière", "Prayer", "礼拜", "الصلاة"], ["Quotidien", "Daily", "每日", "يومي"], ["Coran", "Quran", "古兰经", "القرآن"], ["Plus", "More", "更多", "المزيد"],
    ["Le Saint Coran", "The Holy Quran", "尊贵的古兰经", "القرآن الكريم"], ["Plus de fonctionnalités", "More features", "更多功能", "مزيد من الميزات"], ["Profil", "Profile", "个人资料", "الملف الشخصي"], ["Bienvenue", "Welcome", "欢迎", "مرحبًا"],
    ["Imsak", "Imsak", "斋戒开始", "الإمساك"], ["Chourouq", "Sunrise", "日出", "الشروق"], ["Iftar", "Iftar", "开斋", "الإفطار"],
    ["Horaires de prière", "Prayer times", "礼拜时间", "مواقيت الصلاة"], ["Explorer NÛR", "Explore NÛR", "探索 NÛR", "استكشف نور"], ["Rapproche-toi de Dieu, pas à pas", "Draw closer to God, step by step", "一步一步接近真主", "تقرّب إلى الله خطوة بخطوة"],
    ["Cours / Quiz", "Lessons / Quiz", "课程 / 测验", "دروس / اختبار"], ["Tafsir", "Tafsir", "经注", "التفسير"], ["Khatm Coran", "Quran khatm", "通读古兰经", "ختم القرآن"], ["Lancer", "Open", "进入", "افتح"],
    ["Objectifs du jour", "Today's goals", "今日目标", "أهداف اليوم"], ["Quelques minutes pour te rapprocher de Dieu", "A few minutes to draw closer to God", "几分钟，接近真主", "دقائق قليلة للتقرّب إلى الله"],
   
   
    ["Commencer", "Start", "开始", "ابدأ"], ["Continuer", "Continue", "继续", "متابعة"], ["Personnaliser", "Customize", "自定义", "تخصيص"], ["Voir mon bilan", "See my summary", "查看总结", "عرض الحصيلة"],
    ["Fil d'actualités", "News feed", "动态", "آخر الأخبار"], ["Cartes de vœux", "Greeting cards", "贺卡", "بطاقات التهنئة"], ["Envoie une carte à tes proches, par WhatsApp ou par lien.", "Send a card to your loved ones, by WhatsApp or by link.", "通过 WhatsApp 或链接给亲人发送贺卡。", "أرسل بطاقة إلى أحبّائك عبر واتساب أو برابط."],
    ["Explications", "Explanations", "说明", "توضيحات"],
    ["Fardh (obligatoire)", "Fard (obligatory)", "主命", "الفرض"], ["Sunna (recommandé)", "Sunna (recommended)", "圣行", "السنة"],
    ["Pendant la prière", "During the prayer", "礼拜中", "في الصلاة"], ["Avant la prière", "Before the prayer", "礼拜前", "قبل الصلاة"], ["Après la prière", "After the prayer", "礼拜后", "بعد الصلاة"], ["Avant et après la prière", "Before and after the prayer", "礼拜前后", "قبل الصلاة وبعدها"],
    ["Après le Chafʿ", "After the Shafʿ", "双拜之后", "بعد الشفع"], ["Selon le rite malikite.", "According to the Maliki school.", "依据马立克学派。", "وفق المذهب المالكي."],
    ["Suivre les recommandations", "Follow the recommendations", "遵循建议", "اتّبع التوصيات"], ["Les 30 prochains jours", "The next 30 days", "未来 30 天", "الأيام الثلاثون القادمة"], ["Recommandations", "Recommendations", "建议", "التوصيات"],
    ["Invocations", "Invocations", "祈祷词", "الأذكار"], ["Remettre les compteurs à zéro", "Reset the counters", "计数归零", "تصفير العدّادات"], ["Âyat al-Koursî", "Ayat al-Kursi", "宝座经文", "آية الكرسي"], ["▶ Écouter", "▶ Listen", "▶ 收听", "▶ استمع"],
    ["Ouvrir dans le Coran", "Open in the Quran", "在古兰经中打开", "افتح في المصحف"], ["Toucher", "Tap", "点击", "اضغط"], ["Activer la boussole", "Enable the compass", "启用指南针", "تفعيل البوصلة"], ["Sur ordinateur ou sans boussole", "On a computer or without a compass", "电脑或无指南针时", "على الحاسوب أو بدون بوصلة"],
    ["changer de lieu", "change location", "更改地点", "غيّر الموقع"], ["Calcul des horaires de prière", "Prayer time calculation", "礼拜时间计算", "حساب مواقيت الصلاة"], ["Méthode de calcul", "Calculation method", "计算方法", "طريقة الحساب"], ["Localisation", "Location", "位置", "الموقع"],
    ["Localisation automatique", "Automatic location", "自动定位", "تحديد الموقع تلقائيًا"], ["Me localiser maintenant", "Locate me now", "立即定位", "حدّد موقعي الآن"], ["Rechercher une ville, partout dans le monde", "Search for a city anywhere in the world", "搜索世界任何城市", "ابحث عن مدينة في أي مكان من العالم"],
    ["Rechercher", "Search", "搜索", "بحث"], ["Ma mosquée sur Mawaqit", "My mosque on Mawaqit", "我的清真寺（Mawaqit）", "مسجدي على مواقيت"], ["Enregistrer", "Save", "保存", "حفظ"], ["Ouvrir ma mosquée", "Open my mosque", "打开我的清真寺", "افتح مسجدي"],
    ["Trouver une mosquée", "Find a mosque", "查找清真寺", "ابحث عن مسجد"], ["Tu as un doute sur les horaires ?", "Unsure about the times?", "对时间有疑问？", "هل لديك شك في المواقيت؟"], ["Continuer la lecture", "Continue reading", "继续阅读", "متابعة القراءة"],
    ["Mes signets", "My bookmarks", "我的书签", "علاماتي"], ["Signets", "Bookmarks", "书签", "العلامات"], ["Paramètres", "Settings", "设置", "الإعدادات"], ["Récitateur", "Reciter", "诵读者", "القارئ"], ["Khatm", "Khatm", "通读", "الختم"],
    ["Réinitialiser la progression du khatm", "Reset khatm progress", "重置通读进度", "إعادة ضبط تقدّم الختم"], ["Arabe", "Arabic", "阿拉伯语", "العربية"], ["Phonétique", "Phonetics", "音译", "النطق اللاتيني"], ["Traduction", "Translation", "译文", "التفسير"],
    ["Taille de la police", "Font size", "字体大小", "حجم الخط"], ["Petit", "Small", "小", "صغير"], ["Grand", "Large", "大", "كبير"], ["Français", "Translation", "译文", "التفسير"], ["▶ Écouter la sourate", "▶ Listen to the surah", "▶ 收听本章", "▶ استمع إلى السورة"],
    ["Sourate précédente", "Previous surah", "上一章", "السورة السابقة"], ["Sourate suivante", "Next surah", "下一章", "السورة التالية"], ["Lecture du jour", "Daily reading", "每日诵读", "ورد اليوم"],
    ["Le sens de ce verset est donné avec le verset suivant.", "The meaning of this verse is given with the next verse.", "本节经文的意义与下一节一并给出。", "معنى هذه الآية مذكور مع الآية التالية."],
    ["Marquer comme mémorisé", "Mark as memorized", "标记为已背诵", "تحديد كمحفوظة"], ["Répéter", "Repeat", "重复", "كرّر"], ["Je souhaite étudier…", "I want to study…", "我想学习……", "أريد أن أتعلّم…"], ["Pour continuer", "To continue", "继续学习", "للمتابعة"],
    ["Tout afficher", "Show all", "全部显示", "عرض الكل"], ["Lire et réciter", "Read and recite", "阅读与诵读", "القراءة والتلاوة"], ["Alphabet et lecture", "Alphabet and reading", "字母与阅读", "الحروف والقراءة"], ["Tajwid", "Tajwid", "诵读规则", "التجويد"],
    ["Repères de mémorisation", "Memorization milestones", "背诵进度", "مراحل الحفظ"], ["Les règles de la récitation", "The rules of recitation", "诵读规则", "أحكام التلاوة"], ["Sourate par sourate", "Surah by surah", "逐章", "سورة سورة"],
    ["Les lettres, les voyelles, la phonétique", "Letters, vowels, phonetics", "字母、元音、音译", "الحروف والحركات والنطق"], ["Tafsir (exégèse du Coran)", "Tafsir (Quran exegesis)", "经注（古兰经注释）", "التفسير"], ["Les dhikr", "Dhikr", "记主词", "الأذكار"],
    ["Scanner halal", "Halal scanner", "清真扫描", "ماسح الحلال"], ["Événements à venir", "Upcoming events", "即将到来的节日", "المناسبات القادمة"], ["Mon parcours et mes points", "My path and points", "我的学习路径与积分", "مساري ونقاطي"],
    ["Ma lecture complète du Coran", "My complete Quran reading", "我的古兰经通读", "ختمتي للقرآن"], ["Méditer", "Meditate", "沉思", "تدبّر"], ["Aimer", "Love", "爱", "المحبّة"], ["Espace enfant", "Children's area", "儿童空间", "ركن الأطفال"],
    ["Profil et paramètres", "Profile and settings", "个人资料与设置", "الملف والإعدادات"], ["Partager à un proche", "Share with a loved one", "分享给亲人", "شاركه مع قريب"],
    ["Mes points", "My points", "我的积分", "نقاطي"], ["Langue", "Language", "语言", "اللغة"], ["Profils de l'appareil", "Device profiles", "设备上的个人资料", "ملفات الجهاز"], ["Tous les réglages", "All settings", "全部设置", "كل الإعدادات"], ["À propos", "About", "关于", "حول"],
    ["Partager NÛR", "Share NÛR", "分享 NÛR", "شارك نور"], ["Nous contacter", "Contact us", "联系我们", "اتصل بنا"], ["en construction", "under construction", "建设中", "قيد الإنشاء"], ["Conditions d'utilisation", "Terms of use", "使用条款", "شروط الاستخدام"],
    ["Politique de confidentialité", "Privacy policy", "隐私政策", "سياسة الخصوصية"], ["Sources et licences", "Sources and licences", "来源与许可", "المصادر والتراخيص"], ["Supprimer mes données", "Delete my data", "删除我的数据", "حذف بياناتي"], ["Copier", "Copy", "复制", "نسخ"],
    ["Personnalisation de la routine", "Customize the routine", "自定义日常", "تخصيص الروتين"], ["Verset du jour", "Verse of the day", "今日经文", "آية اليوم"], ["Hadith du jour", "Hadith of the day", "今日圣训", "حديث اليوم"], ["Dhikr du jour", "Dhikr of the day", "今日记主", "ذكر اليوم"],
    ["Lecture du Coran (khatm)", "Quran reading (khatm)", "诵读古兰经（通读）", "قراءة القرآن (الختم)"], ["Versets par jour", "Verses per day", "每日经文数", "آيات في اليوم"], ["Journal religieux", "Religious journal", "宗教日记", "اليوميات الإيمانية"], ["Quiz", "Quiz", "测验", "اختبار"],
    ["Rappel de la routine", "Routine reminder", "日常提醒", "تذكير الروتين"], ["actif", "active", "已启用", "مفعّل"], ["Ton compagnon pour apprendre le Coran", "Your companion for learning the Quran", "学习古兰经的伙伴", "رفيقك لتعلّم القرآن"],
    ["Apprends, prie et progresse dans la foi, pas à pas.", "Learn, pray and grow in faith, step by step.", "学习、礼拜，在信仰中一步步成长。", "تعلّم، وصلِّ، وتقدّم في الإيمان خطوة بخطوة."], ["Plus d'options : passer l'introduction", "More options: skip the introduction", "更多选项：跳过介绍", "خيارات أخرى: تخطَّ المقدمة"],
    ["Passer", "Skip", "跳过", "تخطَّ"], ["Suivant", "Next", "下一步", "التالي"], ["Construis ta routine", "Build your routine", "建立你的日常", "ابنِ روتينك"], ["Suivi des prières", "Prayer tracking", "礼拜记录", "متابعة الصلوات"], ["Apprendre pas à pas", "Learn step by step", "循序渐进地学习", "تعلّم خطوة بخطوة"],
    ["Quelques minutes par jour : un verset, un dhikr, un hadith et ta lecture du Coran.", "A few minutes a day: a verse, a dhikr, a hadith and your Quran reading.", "每天几分钟：一节经文、一句记主词、一段圣训和你的古兰经诵读。", "دقائق كل يوم: آية وذكر وحديث وورد من القرآن."],
    ["Les horaires selon ton lieu, la qibla, et tes prières marquées chaque jour.", "Prayer times for your location, the qibla, and your prayers marked every day.", "依据你所在地的礼拜时间、朝向，以及每天的礼拜记录。", "مواقيت مدينتك، والقبلة، وتسجيل صلواتك كل يوم."],
    ["Des leçons courtes, des quiz et des points, de l'Étincelle à l'Étoile.", "Short lessons, quizzes and points, from Spark to Star.", "简短的课程、测验和积分，从火花到星辰。", "دروس قصيرة واختبارات ونقاط، من الشرارة إلى النجمة."],
    ["C'est parti !", "Let's go!", "出发！", "هيا بنا!"],
    ["Heures des prières", "Prayer times", "礼拜时间", "مواقيت الصلاة"], ["Une alerte pour chaque prière", "An alert for each prayer", "每次礼拜提醒", "تنبيه لكل صلاة"], ["Routine quotidienne", "Daily routine", "日常", "الروتين اليومي"],
    ["Un rappel pour tes objectifs du jour", "A reminder for today's goals", "今日目标提醒", "تذكير بأهداف اليوم"], ["Un verset chaque jour", "A verse every day", "每日一节经文", "آية كل يوم"],
    ["Qui utilise ce profil ?", "Who uses this profile?", "谁使用此个人资料？", "من يستخدم هذا الملف؟"], ["Homme", "Man", "男", "رجل"], ["Femme", "Woman", "女", "امرأة"], ["Enfant (garçon)", "Child (boy)", "儿童（男孩）", "طفل (ولد)"], ["Enfant (fille)", "Child (girl)", "儿童（女孩）", "طفلة (بنت)"],
    ["Un profil enfant reste sous la responsabilité d'un adulte.", "A child profile remains under an adult's responsibility.", "儿童资料由成年人负责。", "يبقى ملف الطفل تحت مسؤولية شخص بالغ."], ["Indique ton âge", "Enter your age", "输入你的年龄", "أدخل عمرك"],
    ["Cela permet de proposer un contenu adapté.", "This helps us suggest suitable content.", "以便提供合适的内容。", "يساعدنا ذلك على اقتراح محتوى مناسب."], ["Ton lieu", "Your location", "你的位置", "موقعك"], ["Plus tard", "Later", "稍后", "لاحقًا"], ["Choisis ta langue", "Choose your language", "选择语言", "اختر لغتك"],
    ["Mon parcours", "My path", "我的学习路径", "مساري"], ["Les étapes", "Steps", "步骤", "المراحل"], ["Les paliers", "Levels", "等级", "المستويات"], ["Les leçons", "Lessons", "课程", "الدروس"], ["Le quiz", "The quiz", "测验", "الاختبار"], ["Fiches de révision", "Flashcards", "复习卡片", "بطاقات المراجعة"],
    ["Bilan du jour", "Today's summary", "今日总结", "حصيلة اليوم"], ["Retour à l'accueil", "Back to home", "返回首页", "العودة إلى الرئيسية"], ["Continuer mon parcours", "Continue my path", "继续我的学习路径", "تابع مساري"], ["Suivant ", "Next", "下一步", "التالي"],
    ["Créer ma carte", "Create my card", "制作我的贺卡", "أنشئ بطاقتي"], ["Découvrir NÛR", "Discover NÛR", "了解 NÛR", "اكتشف نور"], ["Envoyer par WhatsApp", "Send by WhatsApp", "通过 WhatsApp 发送", "أرسل عبر واتساب"], ["Copier le lien", "Copy link", "复制链接", "انسخ الرابط"],
    ["Télécharger", "Download", "下载", "تنزيل"], ["Formule", "Greeting", "祝福语", "العبارة"], ["Soutenir NÛR (en construction)", "Support NÛR (under construction)", "支持 NÛR（建设中）", "ادعم نور (قيد الإنشاء)"], ["Une carte pour toi", "A card for you", "给你的贺卡", "بطاقة لك"]
  ];
  var DI = { en: {}, zh: {}, ar: {} };
  D.forEach(function (r) { DI.en[r[0]] = r[1]; DI.zh[r[0]] = r[2]; DI.ar[r[0]] = r[3]; });
  var DP = [
    [/^Assalâmou ʿalaykoum(.*)$/, ["As-salamu alaykum$1", "愿你平安$1", "السلام عليكم$1"]],
    [/^Marque tes prières (\d+) \/ 5$/, ["Mark your prayers $1 / 5", "记录礼拜 $1 / 5", "سجّل صلواتك $1 / 5"]],
    [/^dans (\d+) h (\d+)$/, ["in $1 h $2", "$1 小时 $2 分后", "بعد $1 س $2 د"]],
    [/^(\d+) \/ (\d+) pts$/, ["$1 / $2 pts", "$1 / $2 分", "$1 / $2 نقطة"]],
    [/^(\d+) pts · (.+)$/, ["$1 pts · $2", "$1 分 · $2", "$1 نقطة · $2"]], [/^(\d+) pts$/, ["$1 pts", "$1 分", "$1 نقطة"]],
    [/^Aujourd'hui, (.+)$/, ["Today, $1", "今天，$1", "اليوم، $1"]],
    [/^Hadiths sur la prière du (.+)$/, ["Hadiths on the $1 prayer", "关于$1礼拜的圣训", "أحاديث عن صلاة $1"]],
    [/^Mon parcours : (.+)$/, ["My path: $1", "我的学习路径：$1", "مساري: $1"]],
    [/^(.+) · (\d+) versets · (\d+) lus$/, ["$1 · $2 verses · $3 read", "$1 · $2 节 · 已读 $3", "$1 · $2 آية · قُرئ $3"]],
    [/^: (\d+) \/ (\d+) versets marqués « lu » aujourd'hui ; à (\d+), \+(\d+) points\.$/, [": $1 / $2 verses marked as read today; at $3, +$4 points.", "：今天已标记 $1 / $2 节；满 $3 节得 +$4 分。", ": $1 / $2 آيات مقروءة اليوم؛ عند $3 تحصل على +$4 نقاط."]],
    [/^: validée aujourd'hui \(\+(\d+) points\)\.$/, [": done today (+$1 points).", "：今日已完成（+$1 分）。", ": أُنجز اليوم (+$1 نقاط)."]],
    [/^translittération : (.+)$/, ["transliteration: $1", "转写：$1", "النقحرة: $1"]],
    [/^Sens du hadith, dans une formulation simplifiée\. Les Quarante hadiths de l'imam an-Nawawî, n° (\d+)\. Rapporté par (.+?) ; recueils : (.+)\.$/, ["Meaning of the hadith, in a simplified wording. Imam an-Nawawī's Forty Hadiths, no. $1. Reported by $2; collections: $3.", "圣训大意（简化表述）。伊玛目努威《四十段圣训》第 $1 段。$2 传述；辑录于 $3。", "معنى الحديث بصياغة مبسَّطة. الأربعون النووية، رقم $1. رواه $2؛ أخرجه $3."]],
    [/^Lieu enregistré : (.+)$/, ["Location saved: $1", "地点已保存：$1", "تم حفظ الموقع: $1"]],
    [/^Lieu mis à jour : (.+)$/, ["Location updated: $1", "地点已更新：$1", "تم تحديث الموقع: $1"]],
    [/^Ajouter un à (.+)$/, ["Add one to $1", "为 $1 加一", "إضافة واحد إلى $1"]],
    [/^(.+) \(lieu par défaut\)$/, ["$1 (default location)", "$1（默认地点）", "$1 (الموقع الافتراضي)"]],
    [/^(\d+) points par prière marquée\. Suivi privé, sur cet appareil\.$/, ["$1 points per prayer marked. Private, on this device.", "每记录一次礼拜得 $1 分。仅保存在本设备。", "$1 نقاط لكل صلاة مسجّلة. متابعة خاصة على هذا الجهاز."]],
    [/^C'est l'heure de la prière\.$/, ["It is time for prayer.", "礼拜时间到了。", "حان وقت الصلاة."]],
    [/^Tes objectifs du jour t'attendent\.$/, ["Today's goals are waiting for you.", "今日目标在等你。", "أهداف اليوم في انتظارك."]],
    [/^Ton verset du jour t'attend\.$/, ["Your verse of the day is waiting.", "今日经文在等你。", "آية اليوم في انتظارك."]],
    [/^(\d+) \/ (\d+) versets$/, ["$1 / $2 verses", "$1 / $2 节", "$1 / $2 آية"]], [/^(\d+) \/ 114 sourates$/, ["$1 / 114 surahs", "$1 / 114 章", "$1 / 114 سورة"]]
  ];
  /* ---------------------------------------------------------------- traduction intégrale (v1.6) : dictionnaires i18n-en.json, i18n-zh.json, i18n-ar.json */
  /* Clé = texte français normalisé ; les nombres deviennent {0}, {1}… ; une clé commençant par « < » est un fragment HTML (texte avec mise en forme). */
  var DX = {};
  function loadDict() {
    var k = LK(); if (k === "fr" || DX[k]) return Promise.resolve();
    return fetch("i18n-" + k + ".json").then(function (r) { return r && r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (j) { DX[k] = Object.assign({}, (window.NurDurer && NurDurer.TEXTES[k]) || {}, j || {}); });
  }
  function nk(s) { return String(s).replace(/[\s\u00a0]+/g, " ").trim(); }
  function tpl(s) { var n = []; return [s.replace(/\d+(?:[.,]\d+)*/g, function (m) { n.push(m); return "{" + (n.length - 1) + "}"; }), n]; }
  function fill(t, n) { var dot = LK() !== "fr"; return t.replace(/\{(\d+)\}/g, function (m, i) { var v = n[+i]; if (v === undefined) return m; return dot && /^\d+,\d+$/.test(v) ? v.replace(",", ".") : v; }); }
  var GB = [[/\b([Cc]olo)r(s?)\b/g, "$1ur$2"], [/\b([Ff]avo)r(ites?)\b/g, "$1ur$2"], [/\b([Cc]ent)er(s?)\b/g, "$1re$2"], [/\b([Pp]rogram)(s?)\b/g, "$1me$2"],
    [/\b([Mm]emori|[Rr]ecogni|[Oo]rgani|[Rr]eali|[Pp]ersonali|[Cc]ustomi|[Aa]pologi|[Pp]rioriti|[Ss]ummari|[Ff]amiliari|[Ss]tandardi|[Ll]ocali|[Aa]uthori)z(e|es|ed|ing|ation|ations)\b/g, "$1s$2"],
    [/\b([Aa]naly)z(e|es|ed|ing)\b/g, "$1s$2"], [/\b([Bb]ehavi|[Hh]on|[Nn]eighb|[Ff]lav|[Hh]um|[Ll]ab)or(s?|ed|ing)\b/g, "$1our$2"], [/\b([Gg])ray\b/g, "$1rey"],
    [/\b([Tt]rave|[Cc]ance|[Ll]abe)l(ed|ing|er|ers)\b/g, "$1ll$2"], [/\b([Ff]ulfi)ll\b/g, "$1l"], [/\b([Cc]atalo)g\b/g, "$1gue"], [/\b([Pp]ractic)e(s?)\b(?= (?:the|it|this|your|a|an|daily|regularly|every)\b)/g, "$1se$2"]];
  function gb(t) { if (LANG() !== "en-GB") return t; GB.forEach(function (r) { t = t.replace(r[0], r[1]); }); return t; }
  var COL = window.__NUR_COL_ON ? {} : null;
  function collect(k) { if (COL && k && /[A-Za-zÀ-ÿ]/.test(k)) COL[k] = 1; }
  function look(s) {
    var k = LK(), d = DX[k] || {}, hit = d[s];
    if (hit === undefined && DI[k]) hit = DI[k][s];
    if (hit === undefined) { var t = tpl(s); if (t[1].length) { var h2 = d[t[0]]; if (h2 !== undefined) hit = fill(h2, t[1]); } }
    if (hit === undefined) for (var i = 0; i < DP.length; i++) { var m = DP[i][0]; if (m.test(s)) { var T0 = DP[i][1][k === "en" ? 0 : k === "zh" ? 1 : 2]; hit = s.replace(m, function () { var g = Array.prototype.slice.call(arguments, 1); return T0.replace(/\$(\d)/g, function (z, n) { var v = g[+n - 1]; if (typeof v !== "string") return ""; var t = /^[\d\s]+$/.test(v) || !/[A-Za-zÀ-ÿ]/.test(v) ? undefined : look(nk(v)); return t !== undefined ? t : v; }); }); break; } }
    return hit === undefined ? undefined : gb(hit);
  }
  function tr(t) {
    if (t == null) return t; t = String(t);
    var s = nk(t); if (!s) return t;
    if (COL) collect(tpl(s)[0]);
    if (LK() === "fr") return t;
    var hit = look(s); if (hit === undefined) { if (window.__NUR_MISS) window.__NUR_MISS[s] = 1; return t; }
    var a = t.match(/^[\s\u00a0]*/)[0], z = t.match(/[\s\u00a0]*$/)[0];
    return a + hit + z;
  }
  var SKIP = ".mushaf,.ar-line,.trfr,[lang='ar']:not(html),code,script,style,[data-noi18n],.langs,.ph";
  var INL = { B: 1, STRONG: 1, EM: 1, I: 1, A: 1, SPAN: 1, BR: 1, SMALL: 1, SUP: 1, SUB: 1, Q: 1, ABBR: 1 };
  function inlineOnly(e) {
    var hasText = false, ok = true;
    for (var c = e.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { if (/\S/.test(c.nodeValue)) hasText = true; }
      else if (c.nodeType === 1) {
        if (!INL[c.tagName] || c.id || c.hasAttribute("onclick") || c.matches(SKIP)) { ok = false; break; }
        for (var i = 0; i < c.attributes.length; i++) if (/^data-/.test(c.attributes[i].name)) { ok = false; break; }
        if (!ok || !inlineOnly2(c)) { ok = false; break; }
      }
    }
    if (!ok || !hasText || !e.firstElementChild) return false;
    var dt = ""; for (var c2 = e.firstChild; c2; c2 = c2.nextSibling) if (c2.nodeType === 3) dt += c2.nodeValue;
    return /[A-Za-zÀ-ÿ]{2,}.*\s.*[A-Za-zÀ-ÿ]{2,}/.test(dt);
  }
  function inlineOnly2(e) { for (var c = e.firstElementChild; c; c = c.nextElementSibling) { if (!INL[c.tagName] || c.id || c.matches(SKIP)) return false; if (!inlineOnly2(c)) return false; } return true; }
  function i18n(root) {
    if (!root) return;
    var k = LK(); if (k === "fr" && !COL) return;
    var done = [];
    /* 1. phrases avec mise en forme : traduites d'un bloc */
    $$("p, li, dd, dt, td, th, h2, h3, h4, label, summary, blockquote, .callout, .sens, div.muted", root).forEach(function (e) {
      if (!e.isConnected || e.closest(SKIP) || done.some(function (d) { return d.contains(e); })) return;
      if (!inlineOnly(e)) return;
      var key = nk(e.innerHTML); if (!key || !/[A-Za-zÀ-ÿ]/.test(e.textContent)) return;
      var t = tpl(key); if (COL) collect(t[0]);
      if (k === "fr") { done.push(e); return; }
      var d = DX[k] || {}, h = d[key] !== undefined ? d[key] : (d[t[0]] !== undefined ? fill(d[t[0]], t[1]) : undefined);
      if (h !== undefined) { e.innerHTML = gb(h); done.push(e); }
    });
    /* 2. textes simples */
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, L = [];
    while ((n = w.nextNode())) L.push(n);
    L.forEach(function (x) {
      var p = x.parentNode; if (!p || p.nodeType !== 1) return;
      if (p.closest(".ph")) { if (k !== "fr") { if (x.__ph == null) x.__ph = x.nodeValue; x.nodeValue = phIntl(x.__ph); } return; }
      if (p.closest(SKIP) || done.some(function (d) { return d.contains(p); })) return;
      var v = tr(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v;
    });
    /* 3. attributs */
    [root].concat($$("[aria-label],[placeholder],[title],[alt]", root)).forEach(function (e) { if (!e.getAttribute) return; ["aria-label", "placeholder", "title", "alt"].forEach(function (a) { var v = e.getAttribute(a); if (v && !/^\d{4}-\d\d-\d\d/.test(v)) { var t2 = tr(v); if (t2 !== v) e.setAttribute(a, t2); } }); });
  }
  (function () {
    var oc = window.confirm, op = window.prompt, oa = window.alert;
    if (oc) window.confirm = function (m) { return oc.call(window, tr(m)); };
    if (op) window.prompt = function (m, d) { return op.call(window, tr(m), d); };
    if (oa) window.alert = function (m) { return oa.call(window, tr(m)); };
  })();
  /* textes ajoutés après l'affichage (résultats, compteurs, boussole…) : traduits à la volée */
  var MO = null, MOO = { childList: true, subtree: true, characterData: true };
  function startMO() {
    if (MO || !window.MutationObserver) return;
    MO = new MutationObserver(function (ms) {
      if (LK() === "fr" && !COL) return;
      var set = [];
      ms.forEach(function (m) { var t = m.type === "characterData" ? m.target.parentNode : m.target; if (t && t.nodeType === 1 && set.indexOf(t) < 0) set.push(t); });
      MO.disconnect();
      try { set.forEach(function (e) { if (e.isConnected && !e.closest(".mushaf,.ar-line,.trfr")) i18n(e); }); } finally { MO.observe(document.body, MOO); }
    });
    MO.observe(document.body, MOO);
  }
  window.__NUR_COLLECT = function (on) { COL = on ? (COL || {}) : null; return COL ? Object.keys(COL) : []; };
  function langChips() {
    return '<div class="chipsH langs nt" role="group" aria-label="Langue">' + LANGS.map(function (l) { return '<button class="chip' + (LANG() === l[0] ? " on" : "") + '" data-lang="' + l[0] + '" aria-pressed="' + (LANG() === l[0]) + '">' + l[1] + '</button>'; }).join("") + '</div>';
  }
  function bindLang(r) { $$("[data-lang]", r).forEach(function (b) { b.onclick = function () { setLang(b.dataset.lang); render(); }; }); }
  /* ================================================================ fin v1.5 */




  // Accueil
  
  
  

  // Plus (menu secondaire)
  

  // Réciter : liste
  

  // Lecteur (Réciter / Apprendre)
  var readMode = null;
  function readerHTML(s, q, mode, withPh) {
    var mem = S.hifz[s.n] || [], bms = S.bookmarks;
    var out = '<div class="suraHead">' + esc(s.ar) + '</div>';
    out += basmalaHTML(q, s.n);
    out += '<div class="mushaf" id="mush">';
    var lastPage = null;
    s.v.forEach(function (v) {
      if (v[2] !== lastPage) { out += '<span class="pageTag">Page ' + v[2] + '</span>'; lastPage = v[2]; }
      var cls = "v" + (mem.indexOf(v[0]) >= 0 ? " mem" : "") + (bms.indexOf(s.n + ":" + v[0]) >= 0 ? " bm" : "");
      var txt = esc(v[1]);
      if (mode === "premier" || mode === "masque") {
        var words = v[1].split(" "), first = esc(words[0]), rest = esc(words.slice(1).join(" "));
        txt = mode === "premier" ? '<span class="first">' + first + '</span> <span class="hide">' + rest + '</span>' : '<span class="hide">' + txt + '</span>';
      }
      out += '<span class="' + cls + '" role="button" tabindex="0" data-a="' + v[0] + '" aria-label="Verset ' + v[0] + '">' + txt + '</span> ' + (withPh ? '<span class="ph phx" lang="ar-Latn">' + esc(phonOf(OPT, s.n, v[0], q) || "") + '</span>' : '');
    });
    return out + '</div>';
  }

  function layersHTML(opt) {
    var L = S.settings.layers || {};
    return '<div class="row" style="margin:.2rem 0 .6rem">' + arSeulHTML() +
      (opt.audio ? '<label class="f" for="spd" style="margin:0">Vitesse</label><select id="spd" style="max-width:110px">' + [0.75, 1, 1.25].map(function (x) { return '<option value="' + x + '"' + ((S.settings.speed || 1) === x ? " selected" : "") + '>' + x + '×</option>'; }).join("") + '</select>' : "") + '</div>';
  }
  function audioUrl(opt, kind, sn, a) {
    var t = opt.audio && opt.audio[kind]; if (!t) return null;
    var p3 = function (n) { return String(n).padStart(3, "0"); };
    return t.replace("{n3}", p3(sn)).replace("{n}", sn).replace("{a3}", p3(a || 0)).replace("{a}", a || 0);
  }
  function versesHTML(s, q, opt) {
    var ph = opt.phon && opt.phon.suras && opt.phon.suras[s.n], fr = opt.fr && opt.fr.suras && opt.fr.suras[s.n], L = S.settings.layers || {};
    var mem = S.hifz[s.n] || [], out = '';
    out += basmalaHTML(q, s.n);
    if (opt.audio && audioUrl(opt, "sura", s.n)) out += '<p><button class="btn" id="playS">Écouter la sourate</button> <button class="btn alt" id="stopA">Arrêter</button></p>';
    var pg0 = null;
    s.v.forEach(function (v, i) {
      var isMem = mem.indexOf(v[0]) >= 0, isBm = S.bookmarks.indexOf(s.n + ":" + v[0]) >= 0, isRead = kRead(s.n).indexOf(v[0]) >= 0;
      if (v[2] !== pg0) { out += '<span class="pageTag">Page ' + v[2] + ' du moushaf</span>'; pg0 = v[2]; }
      out += '<article class="vcard' + (isMem ? " done" : "") + (isRead ? " lu" : "") + '" data-a="' + v[0] + '"><div class="row between"><span class="badge">' + v[0] + '</span>' + (isRead ? '<span class="pill">lu</span>' : '') + '</div>' +
        '<div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v[1]) + '</div>';
      out += phonLine(s.n, v[0], q);
      if (L.fr && fr && fr[i]) out += '<div class="trfr">' + esc(fr[i]) + '</div>';
      out += '<div class="row">' + (opt.audio && audioUrl(opt, "verse", s.n, v[0]) ? '<button class="btn alt" data-play="' + v[0] + '">Écouter</button>' : '') +
        '<button class="btn alt" data-rep="' + v[0] + '">Répéter <span class="rc">0</span>/3</button>' +
        '<button class="btn alt" data-read="' + v[0] + '" aria-pressed="' + isRead + '">' + (isRead ? "Lu ✓" : "Marquer lu") + '</button>' +
        '<button class="btn alt" data-mem="' + v[0] + '" aria-pressed="' + isMem + '">' + (isMem ? "Mémorisé" : "Marquer mémorisé") + '</button>' +
        '<button class="btn alt" data-bm="' + v[0] + '" aria-pressed="' + isBm + '">' + (isBm ? "Signet posé" : "Signet") + '</button></div></article>';
    });
    return out;
  }
  var curAudio = null;
  function bindVerses(r, s, opt) {
    var lp = $("#lp", r), lt = $("#lt", r), spd = $("#spd", r);
    bindArSeul(r);
    if (lt) lt.onchange = function () { S.settings.layers.fr = lt.checked; save(); render(); };
    if (spd) spd.onchange = function () { S.settings.speed = +spd.value; save(); if (curAudio) curAudio.playbackRate = S.settings.speed; };
    function play(url) {
      if (curAudio) { curAudio.pause(); }
      curAudio = new Audio(url); curAudio.playbackRate = S.settings.speed || 1;
      curAudio.play().catch(function () { toast("Lecture audio impossible (connexion ou fichier indisponible)."); });
    }
    onLeave(function () { if (curAudio) { curAudio.pause(); curAudio = null; } });
    var ps = $("#playS", r); if (ps) ps.onclick = function () { play(audioUrl(opt, "sura", s.n)); };
    var sa = $("#stopA", r); if (sa) sa.onclick = function () { if (curAudio) curAudio.pause(); };
    $$("[data-play]", r).forEach(function (b) { b.onclick = function () { play(audioUrl(opt, "verse", s.n, +b.dataset.play)); }; });
    $$("[data-rep]", r).forEach(function (b) { b.onclick = function () {
      var rc = $(".rc", b), n = (+rc.textContent + 1); rc.textContent = n > 3 ? 1 : n; if (n === 3) toast("Bien : verset répété trois fois."); S.last = { s: s.n, a: +b.dataset.rep }; save();
    }; });
    $$("[data-mem]", r).forEach(function (b) { b.onclick = function () {
      var a = +b.dataset.mem, m = S.hifz[s.n] || [], i = m.indexOf(a); if (i >= 0) m.splice(i, 1); else m.push(a); S.hifz[s.n] = m; save(); render();
    }; });
    $$("[data-read]", r).forEach(function (b) { b.onclick = function () { kMark(s.n, +b.dataset.read); S.last = { s: s.n, a: +b.dataset.read }; save(); creditReading(); render(); }; });
    $$("[data-bm]", r).forEach(function (b) { b.onclick = function () {
      var k = s.n + ":" + b.dataset.bm, i = S.bookmarks.indexOf(k); if (i >= 0) S.bookmarks.splice(i, 1); else S.bookmarks.push(k); save(); render();
    }; });
  }
  function readerView(sn, params, kid) {
    return Promise.all([loadQ(), loadOpt()]).then(function (res) {
      var q = res[0], opt = res[1];
      var s = q.byN[sn]; if (!s) return { title: "Introuvable", html: '<p>Sourate introuvable.</p>', back: "#/reciter" };
      var mode = kid ? "lecture" : (readMode || (phonOn() || s.v.length <= 30 ? "verset" : "lecture"));
      var mem = (S.hifz[sn] || []).length;
      var html = '<div class="row between"><h2 style="margin:0">' + esc(surahLabel(s)) + '</h2><span class="pill">' + s.v.length + ' versets</span></div>';
      if (!kid) {
        var nLus = Math.min(kRead(sn).length, s.v.length);
        html += '<div class="modeRow"><select id="mode" aria-label="Mode de lecture">' +
          '<option value="verset"' + (mode === "verset" ? " selected" : "") + '>Verset par verset</option>' +
          '<option value="lecture"' + (mode === "lecture" ? " selected" : "") + '>Lecture continue</option>' +
          '<option value="premier"' + (mode === "premier" ? " selected" : "") + '>Réciter : premier mot visible</option>' +
          '<option value="masque"' + (mode === "masque" ? " selected" : "") + '>Réciter : texte masqué</option></select>' +
          '<button class="btn alt" id="fm" aria-label="Réduire la taille du texte">A−</button><button class="btn alt" id="fp" aria-label="Augmenter la taille du texte">A+</button></div>' +
          (mode === "verset" ? layersHTML(opt) : (mode === "lecture" ? arSeulHTML() : '<p class="muted">Mode récitation : la phonétique est masquée avec le texte ; touchez un verset pour le révéler.</p>')) +
          '<div class="card prog2"><div class="row between"><span><strong>' + nLus + ' / ' + s.v.length + '</strong> versets lus · <strong>' + mem + ' / ' + s.v.length + '</strong> mémorisés</span></div>' +
          '<div class="bar"><i style="width:' + Math.round(100 * nLus / s.v.length) + '%"></i></div>' + readingLine() +
          '<p style="margin:.6rem 0 0"><button class="btn alt" id="readAll">' + (nLus >= s.v.length ? "Marquer la sourate non lue" : "Marquer toute la sourate comme lue") + '</button></p></div>';
      } else html += '<p class="muted">Touche un verset après l\'avoir répété pour gagner une étoile.</p>' + arSeulHTML();
      html += (mode === "verset" && !kid ? versesHTML(s, q, opt) : readerHTML(s, q, mode, phonOn() && (kid || mode === "lecture"))) + '<div id="sheetBox"></div>';
      if (!kid) {
        html += '<div class="row between" style="margin-top:1rem">' + (sn > 1 ? '<a class="btn alt" href="#/reciter/' + (sn - 1) + '">Sourate précédente</a>' : '<span></span>') +
          (sn < 114 ? '<a class="btn alt" href="#/reciter/' + (sn + 1) + '">Sourate suivante</a>' : '<span></span>') + '</div>';
        html += '<p class="muted"><span>Texte : complexe du Roi Fahd (KFGQPC), riwaya de Warsh ʿan Nâfiʿ.</span> <span>' + NOTE_PHON + '</span></p>';
      }
      return { title: s.fr, html: html, back: kid ? "#/enfant" : "#/reciter", tab: kid ? null : "#/reciter", kid: kid, bind: function (r) {
        var sel = null; bindArSeul(r);
        if (!kid) {
          $("#mode", r).onchange = function (e) { readMode = e.target.value; render(); };
          $("#fm", r).onclick = function () { S.settings.fs = Math.max(.8, +(S.settings.fs - .1).toFixed(1)); save(); applyTheme(); };
          $("#fp", r).onclick = function () { S.settings.fs = Math.min(1.8, +(S.settings.fs + .1).toFixed(1)); save(); applyTheme(); };
          $("#readAll", r).onclick = function () { var all = kRead(sn).length >= s.v.length; s.v.forEach(function (v) { kMark(sn, v[0], !all); }); save(); creditReading(); render(); };
        }
        if (kid) { document.body.classList.add("kid"); onLeave(function () { document.body.classList.remove("kid"); }); }
        if (mode === "verset" && !kid) bindVerses(r, s, opt);
        var startA = params && +params.a;
        function pick(el) {
          var a = +el.dataset.a;
          if (sel) sel.classList.remove("sel");
          sel = el; el.classList.add("sel");
          if (!kid) { S.last = { s: sn, a: a }; save(); }
          $$(".hide", el).forEach(function (h) { h.classList.toggle("first"); });
          var box = $("#sheetBox", r);
          if (kid) {
            S.kidStars = (S.kidStars || 0) + 1; save(); toast("Une étoile de plus : " + S.kidStars);
            box.innerHTML = '<div class="stars" aria-live="polite">' + "★".repeat(Math.min(S.kidStars || 0, 20)) + '</div>';
            return;
          }
          var isMem = (S.hifz[sn] || []).indexOf(a) >= 0, isBm = S.bookmarks.indexOf(sn + ":" + a) >= 0;
          box.innerHTML = '<div class="sheet"><strong>' + esc(s.fr) + ', verset ' + a + '</strong>' +
            '<button class="btn alt" id="aMem">' + (isMem ? "Retirer des mémorisés" : "Marquer mémorisé") + '</button>' +
            '<button class="btn alt" id="aBm">' + (isBm ? "Retirer le signet" : "Signet") + '</button>' +
            '<button class="btn alt" id="aRd">Lu jusqu\'ici</button>' +
            '<a class="btn alt" href="#/mediter/' + sn + '/' + a + '">Méditer</a>' +
            '<button class="btn alt" id="aSh">Partager la référence</button></div>';
          $("#aMem", box).onclick = function () {
            var m = S.hifz[sn] || []; var i = m.indexOf(a); if (i >= 0) m.splice(i, 1); else m.push(a); S.hifz[sn] = m; save(); render();
          };
          $("#aBm", box).onclick = function () { var i = S.bookmarks.indexOf(sn + ":" + a); if (i >= 0) S.bookmarks.splice(i, 1); else S.bookmarks.push(sn + ":" + a); save(); render(); };
          $("#aRd", box).onclick = function () { s.v.forEach(function (v) { if (v[0] <= a) kMark(sn, v[0], true); }); save(); toast("Versets 1 à " + a + " marqués comme lus."); creditReading(); render(); };
          $("#aSh", box).onclick = function () { share("NÛR", tr("Sourate " + s.fr + " (" + sn + "), verset " + a) + " — " + tr("à lire dans NÛR.")); };
        }
        $$(".v", r).forEach(function (el) {
          el.addEventListener("click", function () { pick(el); });
          el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(el); } });
        });
        if (startA) { var t = $('.v[data-a="' + startA + '"], .vcard[data-a="' + startA + '"]', r); if (t) { if (t.scrollIntoView) t.scrollIntoView({ block: "center" }); t.classList.add("sel"); } }
      } };
    });
  }
  

  // Apprendre
  var TAJWID = [
    ["Les points d'articulation (makhârij)", "<p>Les lettres sortent de cinq zones générales : la cavité de la bouche et de la gorge (<em>al-jawf</em>, siège des prolongations), la gorge (<em>al-halq</em>), la langue (<em>al-lisân</em>), les lèvres (<em>ash-shafatân</em>) et la cavité nasale (<em>al-khayshûm</em>, siège de la <em>ghunna</em>).</p>"],
    ["Nûn sâkina et tanwîn", "<p>Cinq règles selon la lettre qui suit : <strong>izhâr</strong> (net) devant les lettres de la gorge ء ه ع ح غ خ ; <strong>idghâm avec ghunna</strong> devant ي ن م و ; <strong>idghâm sans ghunna</strong> devant ل ر ; <strong>iqlâb</strong> (changement en mîm) devant ب ; <strong>ikhfâʾ</strong> (dissimulation) devant les quinze lettres restantes.</p>"],
    ["Mîm sâkina", "<p><strong>Ikhfâʾ shafawî</strong> devant ب ; <strong>idghâm mithlayn</strong> devant م ; <strong>izhâr shafawî</strong> devant toutes les autres lettres.</p>"],
    ["Les prolongations (madd)", "<p>Le <em>madd ṭabîʿî</em> (naturel) dure deux temps. Les prolongations secondaires (<em>muttasil</em>, <em>munfasil</em>, <em>lâzim</em>, <em>ʿâriḍ lil-sukûn</em>, <em>lîn</em>, <em>badal</em>) allongent selon la cause. <strong>Les mesures varient d'une riwaya à l'autre : on n'applique pas à Warsh les mesures de Hafs.</strong></p>"],
    ["La qalqala et la ghunna", "<p>La <em>qalqala</em> est un léger rebondissement sur les lettres ق ط ب ج د lorsqu'elles sont muettes. La <em>ghunna</em> est la nasalisation de la nûn et de la mîm portant une chadda.</p>"],
    ["Particularités de la riwaya de Warsh", "<p>La riwaya de Warsh ʿan Nâfiʿ comporte des règles propres (mesure des prolongations, transfert de la hamza, prononciation pleine ou amincie de certaines lettres, lecture de la mîm du pluriel). Ces points doivent être enseignés <strong>avec l'imam garant</strong> ; ils ne sont pas détaillés ici pour éviter toute approximation.</p>"]
  ];
  

  // Méditer
  function versePool(q) {
    var pool = []; q.suras.forEach(function (s) { if (s.n >= 91) s.v.forEach(function (v) { pool.push([s.n, v[0]]); }); }); return pool;
  }
  function verseHTML(q, sn, a) {
    var s = q.byN[sn], v = s.v.filter(function (x) { return x[0] === a; })[0];
    if (!v) return "";
    return '<div class="card"><div class="muted">' + esc(s.fr) + ', verset ' + a + '</div><div class="mushaf" style="margin-top:.5rem">' + esc(v[1]) + '</div>' + phonLine(sn, a, q) + '</div>';
  }
  route(/^\/mediter(?:\/(\d+)\/(\d+))?$/, function (m) {
    return Promise.all([loadQ(), loadOpt()]).then(function (res0) {
      var q = res0[0], sn, a, daily = false;
      if (m[1]) { sn = +m[1]; a = +m[2]; }
      else { var pool = versePool(q), L = loc(), t = ymd(Date.now(), L.tz); var idx = Math.floor(Date.UTC(t.y, t.m - 1, t.d) / 864e5) % pool.length; sn = pool[idx][0]; a = pool[idx][1]; daily = true; }
      var html = (daily ? '' : '<h3 style="margin-top:0">Verset choisi</h3>') + verseHTML(q, sn, a) + arSeulHTML() +
        '<p class="muted">Ce verset est tiré des sourates courtes (91 à 114). Pour méditer un autre verset, ouvre-le dans « Réciter » puis touche « Méditer ».</p>' +
        '<label class="f" for="note">Ma méditation (enregistrée sur cet appareil)</label><textarea id="note" rows="5"></textarea>' +
        '<p><button class="btn" id="saveNote">Enregistrer</button></p>', jn = '<ul class="list" id="jl"></ul>';
      var ex = '<a class="card plain-link gold" href="#/tafsir"><strong>Tafsir du jour</strong><div class="muted">Un passage du Coran, expliqué</div></a><div class="ggrid">' + gi("#/dhikr", "beads", "Dhikr") + gi("#/noms", "flower", "Les 99 noms") + gi("#/evenements", "cal", "Événements") + gi("#/constellation", "star", "Ma constellation") + (isChild() ? '' : gi("#/tidjaniya", "layers", "Tariqas")) + '</div>';
      html = daily ? segs("mediter", [["Verset", html], ["Mon journal", jn], ["Explorer", ex]]) : html + '<h3>Mon journal</h3>' + jn;
      return { title: "Méditer", html: html, back: daily ? null : "#/reciter", tab: "#/mediter", bind: function (r) {
        bindArSeul(r);
        function drawJ() {
          $("#jl", r).innerHTML = S.journal.slice().reverse().slice(0, 30).map(function (e) {
            var s = q.byN[e.s];
            return '<li><div class="card"><div class="muted">' + esc(e.date) + ' — ' + esc(s ? s.fr : "") + ', verset ' + e.a + '</div><div>' + esc(e.text).replace(/\n/g, "<br>") + '</div><button class="btn danger" data-id="' + e.id + '" style="margin-top:.5rem">Supprimer</button></div></li>';
          }).join("") || '<li class="muted">Aucune entrée.</li>';
          $$("button[data-id]", r).forEach(function (b) { b.onclick = function () { S.journal = S.journal.filter(function (x) { return String(x.id) !== b.dataset.id; }); save(); drawJ(); }; });
        }
        $("#saveNote", r).onclick = function () {
          var v = $("#note", r).value.trim(); if (!v) return toast("Écrivez d'abord quelques mots.");
          S.journal.push({ id: Date.now(), date: dayKey(ymd(Date.now(), loc().tz)), s: sn, a: a, text: v }); save(); $("#note", r).value = ""; toast("Enregistré."); drawJ();
        };
        drawJ();
      } };
    });
  });

  /* v2.21 : ce qui doit durer (durer.js) : le merci qui revient, le carnet de transmission, NÛR sur papier, la copie qui dure */
  var DUR = window.NurDurer({ VERSION: VERSION, S: function () { return S; }, $: $, $$: $$, esc: esc, tr: tr, ic: ic, route: route, save: save, toast: toast, askOk: askOk, download: download, prof: prof, isChild: isChild, loc: loc, ymd: ymd, addDays: addDays, dayKey: dayKey,
    fmtT: fmtT, timesFor: timesFor, hNum: hNum, hijriOf: hijriOf, loadQ: loadQ, loadOpt: loadOpt, frOf: frOf, phonOf: function (sn, a, q) { return phonOf(OPT, sn, a, q); }, ph: function (t) { return LK() === "fr" ? t : phIntl(t); }, noteFr: noteFr, UIL: UIL, i18n: i18n, txtDe: txtDe,
    methode: function () { return tr((P.METHODS[S.settings.method] || P.METHODS.MWL).name); } });
  /* v2.20.7 : une gratitude garde désormais son jour ({ t: texte, d: "2026-12-29" }), pour pouvoir la relire des années plus tard.
     Les anciennes, de simples textes, restent telles quelles, sans date. Toute gratitude s'ajoute par addGrat. */
  function addGrat(v) { S.gratitudes.push({ t: v, d: today() }); save(); }
  function txtDe(x) { return typeof x === "string" ? x : (x && typeof x.t === "string" ? x.t : ""); }
  // Aimer
  route(/^\/aimer$/, function () {
    var kid = isChild(), don = OPT && OPT.conf && OPT.conf.don_url;
    var html = DUR.merci() + '<div class="card"><h3>Carnet de gratitude</h3><div class="row"><input type="text" id="gi" placeholder="Une gratitude…" style="flex:1;min-width:180px"><button class="btn" id="ga">Ajouter</button></div><ul class="list" id="gl" style="margin-top:.8rem"></ul></div>' +
      '<div class="card"><h3>Mes invocations et intentions</h3><p class="muted">Écris tes propres invocations pour tes proches ou tes intentions. Elles restent privées sur ton appareil.</p><div class="row"><input type="text" id="ii" placeholder="Une invocation, une intention…" style="flex:1;min-width:180px"><button class="btn" id="ia">Ajouter</button></div><ul class="list" id="il" style="margin-top:.8rem"></ul></div>',
      par = '<div class="ggrid">' + gi("#/cartes", "mail", "Cartes de vœux") + gi(window.__NUR_COPIE ? "https://nur-app.org/decouvrir/" : "./decouvrir/", "lantern", "Présenter NÛR") + DUR.icones() + '</div>' +
      '<div class="card"><h3>Transmettre</h3><p>Invite un proche à découvrir NÛR : sans publicité, hors ligne, en Warsh.</p><button class="btn" id="sh">Partager NÛR</button></div>' +
      (kid ? '' : '<div class="card"><h3>Soutenir NÛR</h3><p>NÛR est gratuite et le restera. Un don libre aidera à la faire vivre ; aucun accès ne dépend d\'un don.</p>' + (don ? '<a class="btn alt" href="' + esc(don) + '" target="_blank" rel="noopener">Faire un don</a>' : '') + '</div>') +
      '<div id="install" class="card" hidden><p>Installe NÛR sur cet appareil pour l\'utiliser hors ligne.</p><button class="btn" id="doInstall">Installer l\'application</button></div>',
      fam = '<div class="ggrid">' + gi("#/enfant", "star", "Espace enfant") + (!kid && femmeVisible() ? gi("#/femme", "flower", "Espace femme") : '') + gi("#/profils", "user", "Profils") + gi("#/jeux", "path", "Jeux") + '</div>';
    return { title: "Aimer", html: segs("aimer", [["Carnet", html], ["Partager", par], ["Famille", fam]]), tab: "#/aimer", bind: function (r) {
      function list(key, ul) {
        $(ul, r).innerHTML = S[key].slice().reverse().map(function (t, i) { return '<li><div class="card durl"><div><span data-noi18n>' + esc(txtDe(t)) + '</span>' + DUR.dateDe(t) + '</div> <button class="btn danger" data-k="' + key + '" data-i="' + (S[key].length - 1 - i) + '">Supprimer</button></div></li>'; }).join("") || '<li class="muted">Aucune entrée.</li>';
        $$('button[data-k="' + key + '"]', r).forEach(function (b) { b.onclick = function () { S[key].splice(+b.dataset.i, 1); save(); list(key, ul); }; });
      }
      function add(inp, key, ul) { var v = $(inp, r).value.trim(); if (!v) return; if (key === "gratitudes") addGrat(v); else { S[key].push(v); save(); } $(inp, r).value = ""; list(key, ul); }
      $("#ga", r).onclick = function () { add("#gi", "gratitudes", "#gl"); };
      $("#ia", r).onclick = function () { add("#ii", "intentions", "#il"); };
      $("#sh", r).onclick = function () { share("NÛR", tr("Je vous invite à découvrir NÛR, une application sans publicité pour lire le Coran et suivre les heures de prière.")); };
      if (deferredPrompt) { $("#install", r).hidden = false; $("#doInstall", r).onclick = function () { deferredPrompt.prompt(); deferredPrompt = null; $("#install", r).hidden = true; }; }
      list("gratitudes", "#gl"); list("intentions", "#il");
    } };
  });

  // Prières et qibla
  var monthOpen = false, dayOff = 0, compassOn = false;
  

  // Tidjaniya : compteurs
  route(/^\/ecoles$/, function () {
    var E4 = [["École hanafite", "Abû Ḥanîfa an-Nuʿmân (mort en 150 H / 767), Koufa. Majoritaire en Turquie, en Asie centrale et dans le sous-continent indien."], ["École malikite", "Mâlik ibn Anas (mort en 179 H / 795), Médine, auteur d\'al-Muwaṭṭaʾ. Majoritaire au Maghreb et en Afrique de l\'Ouest. C\'est l\'école suivie par NÛR."], ["École chafiite", "Muḥammad ibn Idrîs ach-Châfiʿî (mort en 204 H / 820), Le Caire. Répandue en Égypte, en Afrique de l\'Est, aux Comores et en Asie du Sud-Est."], ["École hanbalite", "Aḥmad ibn Ḥanbal (mort en 241 H / 855), Bagdad. Majoritaire dans la péninsule Arabique."]];
    var html = '<div class="lhead"><img src="img/ill-ecoles.svg" alt=""><div><strong>Les 4 écoles sunnites</strong><div class="muted">Quatre lectures reconnues de la pratique</div></div></div>' +
      '<div class="card"><p>Les quatre écoles juridiques (madhhab) sunnites partagent les mêmes fondements : le Coran, la Sunna, le consensus et le raisonnement par analogie. Elles diffèrent sur des détails de pratique, par exemple la position des mains pendant la prière. Toutes sont reconnues comme valides.</p>' +
      E4.map(function (t) { return '<details><summary><b>' + t[0] + '</b></summary><p>' + t[1] + '</p></details>'; }).join("") +
      '<p>NÛR présente la pratique selon l\'école malikite, la plus suivie dans la diaspora africaine francophone. Si tu suis une autre école, demande l\'avis d\'un savant de ta mosquée.</p><p class="muted small">Sources : Encyclopædia Britannica, articles « Ḥanafī school », « Mālikī school », « Shāfiʿī school » et « Ḥanbalī school ».</p></div>';
    return { title: "Les 4 écoles", html: html, back: "#/apprendre", tab: "#/apprendre" };
  });
  route(/^\/tidjaniya$/, function () {
    var L = loc(), today = dayKey(ymd(Date.now(), L.tz));
    var log = S.tidj.log[today] || {};
    var TQ = [["Qadiriya", "Fondée sur l\'enseignement de ʿAbd al-Qâdir al-Jîlânî (mort en 561 H / 1166), à Bagdad. Très présente en Afrique de l\'Ouest."], ["Shadhiliya", "Fondée par Abû al-Ḥasan ach-Châdhilî (mort en 656 H / 1258), au Maghreb et en Égypte."], ["Naqshbandiya", "Rattachée à Bahâʾ ad-Dîn Naqshband (mort en 791 H / 1389), à Boukhara ; répandue en Asie centrale et en Turquie."], ["Tidjaniya", "Fondée par Aḥmad at-Tidjânî (mort en 1230 H / 1815), à Fès ; très répandue au Maghreb et en Afrique de l\'Ouest."]];
    var html = '<div class="lhead"><img src="img/ill-tidjaniya.svg" alt=""><div><strong>Les tariqas</strong><div class="muted">Les voies spirituelles du soufisme sunnite</div></div></div>' +
      '<div class="card"><p>Une tariqa est une voie d\'éducation spirituelle transmise de maître à disciple. Y entrer est un choix personnel, qui n\'est pas une obligation religieuse. Voici quatre grandes tariqas, par ordre chronologique :</p>' +
      TQ.map(function (t) { return '<details><summary><b>' + t[0] + '</b></summary><p>' + t[1] + '</p></details>'; }).join("") + '<p class="muted small">Sources : Encyclopædia Britannica, articles « Qādiriyyah », « Shādhiliyyah », « Naqshbandiyyah » et « Tijāniyyah ».</p></div>' +
      '<h3>Mes compteurs de wird</h3><div class="callout warn">Compteurs pour ton wird et tes dhikr. Cet espace ne contient <strong>aucun texte de wird</strong> : le wird est transmis par un mouqaddam ou un cheikh autorisé de ta voie. Crée ici tes compteurs, avec les noms et les quantités qui t\'ont été prescrits.</div>' +
      '<div class="card"><h3>Ajouter un compteur</h3><label class="f" for="tn">Nom</label><input type="text" id="tn" placeholder="Ex. Lazim du matin">' +
      '<label class="f" for="tt">Quantité visée (facultatif)</label><input type="number" id="tt" min="0" inputmode="numeric"><p class="row" style="margin-top:.8rem"><button class="btn" id="ta">Ajouter</button></p>' +
      '<p class="muted">Modèles de noms : <button class="btn alt" data-tpl="Wird du matin">Wird du matin</button> <button class="btn alt" data-tpl="Wird du soir">Wird du soir</button> <button class="btn alt" data-tpl="Dhikr du vendredi">Dhikr du vendredi</button></p></div><div id="tl"></div>' +
      '<p class="muted">Les compteurs se remettent à zéro chaque jour (date de ton lieu). L\'historique des 7 derniers jours est conservé sur l\'appareil.</p>';
    return { title: "Tariqas", html: html, back: "#/mediter", tab: "#/mediter", bind: function (r) {
      function draw() {
        var lg = S.tidj.log[today] || {};
        $("#tl", r).innerHTML = S.tidj.items.map(function (it) {
          var n = lg[it.id] || 0, pct = it.target ? Math.min(100, Math.round(100 * n / it.target)) : 0;
          return '<div class="card counter"><div class="row between"><strong>' + esc(it.name) + '</strong><span class="pill">' + (it.target ? "objectif " + it.target : "libre") + '</span></div>' +
            '<div class="num" aria-live="polite">' + n + '</div>' + (it.target ? '<div class="bar"><i style="width:' + pct + '%"></i></div>' : "") +
            '<p><button class="tap" data-c="' + it.id + '" aria-label="Ajouter un à ' + esc(it.name) + '">+1</button></p>' +
            '<div class="row" style="justify-content:center"><button class="btn alt" data-u="' + it.id + '">−1</button><button class="btn alt" data-z="' + it.id + '">Remettre à zéro</button><button class="btn danger" data-d="' + it.id + '">Supprimer</button></div></div>';
        }).join("") || '<p class="muted">Aucun compteur pour le moment.</p>';
        $$("[data-c]", r).forEach(function (b) { b.onclick = function () { var id = b.dataset.c; S.tidj.log[today] = S.tidj.log[today] || {}; S.tidj.log[today][id] = (S.tidj.log[today][id] || 0) + 1; prune(); save(); if (navigator.vibrate) navigator.vibrate(15); draw(); }; });
        $$("[data-u]", r).forEach(function (b) { b.onclick = function () { var id = b.dataset.u; S.tidj.log[today] = S.tidj.log[today] || {}; S.tidj.log[today][id] = Math.max(0, (S.tidj.log[today][id] || 0) - 1); save(); draw(); }; });
        $$("[data-z]", r).forEach(function (b) { b.onclick = function () { S.tidj.log[today] = S.tidj.log[today] || {}; S.tidj.log[today][b.dataset.z] = 0; save(); draw(); }; });
        $$("[data-d]", r).forEach(function (b) { b.onclick = async function () { if ((await askOk("Supprimer ce compteur ?"))) { S.tidj.items = S.tidj.items.filter(function (x) { return String(x.id) !== b.dataset.d; }); save(); draw(); } }; });
      }
      function prune() { var keys = Object.keys(S.tidj.log).sort(); while (keys.length > 7) delete S.tidj.log[keys.shift()]; }
      $("#ta", r).onclick = function () {
        var n = $("#tn", r).value.trim(); if (!n) return toast("Donne un nom au compteur.");
        S.tidj.items.push({ id: Date.now(), name: n, target: +$("#tt", r).value || 0 }); save(); $("#tn", r).value = ""; $("#tt", r).value = ""; draw();
      };
      $$("[data-tpl]", r).forEach(function (b) { b.onclick = function () { $("#tn", r).value = b.dataset.tpl; $("#tt", r).focus(); }; });
      draw();
    } };
  });

  // Espace enfant
  route(/^\/enfant$/, function () {
    return loadQ().then(function (q) {
      var html = '<div class="kid"><h2>Espace enfant</h2><p>Choisis une sourate, lis-la, puis touche chaque verset après l\'avoir répété.</p><div class="stars">' + "★".repeat(Math.min(S.kidStars || 0, 20)) + '</div><ul class="list">' +
        [112, 108, 103, 110, 113, 114, 109, 111, 105, 107].map(function (n) { var s = q.byN[n]; return '<li><a href="#/enfant/' + n + '"><span class="badge">' + n + '</span><span class="nm">' + esc(s.fr) + '</span><span class="ar">' + esc(s.ar) + '</span></a></li>'; }).join("") + '</ul></div>' +
        '<p class="muted">Un code parental (dans les réglages) protège la sortie de cet espace.</p>';
      return { title: "Espace enfant", html: html, back: "#/aimer", tab: "#/aimer", bind: function () { document.body.classList.add("kid"); onLeave(function () { document.body.classList.remove("kid"); }); } };
    });
  });
  route(/^\/enfant\/(\d+)$/, function (m, params) { return readerView(+m[1], params, true); });

  // Réglages
  route(/^\/reglages$/, function () { return guardParent(reglagesView); });
  function reglagesView() {
    var L = loc(), st = S.settings;
    var html = '<h2>Réglages</h2><div class="card"><h3>Lieu</h3><p><strong>' + esc(L.name) + '</strong></p><div class="row"><button class="btn" id="gps">Utiliser ma position</button></div>' +
      '<label class="f" for="city">Ou choisir une ville</label><select id="city"><option value="">—</option>' + CITIES.map(function (c, i) { return '<option value="' + i + '">' + esc(c[0]) + '</option>'; }).join("") + '</select>' +
      '<details style="margin-top:.7rem"><summary>Saisie manuelle</summary><label class="f" for="mla">Latitude</label><input type="number" step="0.0001" id="mla"><label class="f" for="mln">Longitude</label><input type="number" step="0.0001" id="mln"><label class="f" for="mtz">Fuseau horaire (ex. Europe/Paris)</label><input type="text" id="mtz" value="' + esc(Intl.DateTimeFormat().resolvedOptions().timeZone) + '"><p><button class="btn alt" id="mset">Enregistrer ce lieu</button></p></details></div>' +
      '<div class="card"><h3>Calcul des prières</h3><label class="f" for="meth">Méthode (angles du Fajr et de l\'Ichâʾ)</label><select id="meth">' + Object.keys(P.METHODS).map(function (k) { return '<option value="' + k + '"' + (st.method === k ? " selected" : "") + '>' + esc(P.METHODS[k].name) + '</option>'; }).join("") + '</select>' +
      '<div id="cust" ' + (st.method === "CUSTOM" ? "" : "hidden") + '><label class="f" for="cf">Angle du Fajr (°)</label><input type="number" step="0.5" id="cf" value="' + st.customFajr + '"><label class="f" for="ci">Angle de l\'Ichâʾ (°)</label><input type="number" step="0.5" id="ci" value="' + st.customIsha + '"></div>' +
      '<details style="margin-top:.7rem"><summary>Ajustements en minutes (pour s\'aligner sur la mosquée locale)</summary>' + [["fajr", "Fajr"], ["sunrise", "Chourouq"], ["dhuhr", "Dhuhr"], ["asr", "ʿAsr"], ["maghrib", "Maghrib"], ["isha", "ʿIshâʾ"]].map(function (p) { return '<label class="f" for="o_' + p[0] + '">' + p[1] + '</label><input type="number" step="1" id="o_' + p[0] + '" data-o="' + p[0] + '" value="' + ((st.offsets && st.offsets[p[0]]) || 0) + '">'; }).join("") + '</details>' +
      '<label class="f" for="hj">Ajustement de la date hégirienne (jours)</label><select id="hj">' + [-2, -1, 0, 1, 2].map(function (n) { return '<option value="' + n + '"' + ((st.hijriOffset || 0) === n ? " selected" : "") + '>' + (n > 0 ? "+" + n : n) + '</option>'; }).join("") + '</select><p class="muted">La date hégirienne affichée suit le calendrier civil d\'Oumm al-Qourâ ; elle peut différer d\'un jour de l\'observation locale.</p>' +
      '<p><label><input type="checkbox" id="nt"' + (notifOK() ? " checked" : "") + '> Rappels de prière (uniquement lorsque l\'application est ouverte)</label></p></div>' +
      '<div class="card"><h3>Ma pratique</h3><p><label><input type="checkbox" id="ptk"' + ((isChild() ? st.prayerTrack : !st.prayerOff) ? " checked" : "") + '> Suivre mes cinq prières (privé, ' + PRI + ' points par prière)</label></p><p class="muted">Tu peux l\'arrêter à tout moment. Les prières cochées restent sur cet appareil.</p><p class="row"><a class="btn alt" href="#/khatm">Lecture du jour et khatm</a><a class="btn alt" href="#/profils">Profils</a></p></div>' +
      '<div class="card"><h3>Affichage</h3><label class="f" for="th">Thème</label><select id="th">' + [["dark", "Sombre"], ["light", "Clair"], ["auto", "Automatique"], ["contrast", "Contraste élevé"]].map(function (t) { return '<option value="' + t[0] + '"' + (st.theme === t[0] ? " selected" : "") + '>' + t[1] + '</option>'; }).join("") + '</select><label class="f" for="fs">Taille du texte</label><input type="range" id="fs" min="0.8" max="1.8" step="0.1" value="' + st.fs + '"></div>' +
      '<div class="card"><h3>Code parental</h3><p class="muted">Protège les profils enfants : sortie du profil, réglages, validation des paliers. Le code reste sur l\'appareil.</p><label class="f" for="pin">Nouveau code (4 chiffres)</label><input type="password" id="pin" inputmode="numeric" maxlength="4" pattern="[0-9]*"><p class="row"><button class="btn alt" id="pset">Enregistrer</button>' + (STORE.pin ? '<button class="btn danger" id="pclr">Supprimer le code</button>' : "") + '</p></div>' +
      '<div class="card"><h3>Mes données</h3><p class="muted">Signets, mémorisation, journal, compteurs, points et parcours du profil actif : stockés uniquement sur cet appareil.</p><p class="muted small">Le fichier exporté se lit sans mot de passe et contient tous les profils, journal compris : ne l\'envoie à personne.</p><div class="row"><button class="btn alt" id="exp">Exporter mes données</button><label class="btn alt" for="imp" style="margin:0">Importer</label><input type="file" id="imp" accept="application/json" hidden><button class="btn danger" id="rst">Tout effacer</button></div>' + (!TF.old || tfReady ? '<p><a class="lnk" href="#/transfert">Transférer ma progression</a></p>' : '') + '</div>' +
      '<div class="card"><h3>Hors ligne</h3><p id="offl" class="muted">Vérification…</p></div>';
    return { title: "Réglages", html: html, back: "#/profil", tab: "#/", bind: function (r) {
      function setLoc(l) { S.settings.loc = l; save(); toast("Lieu enregistré : " + l.name); render(); }
      $("#gps", r).onclick = function () {
        if (!navigator.geolocation) return toast("Géolocalisation indisponible.");
        navigator.geolocation.getCurrentPosition(function (p) { setLoc({ name: "Ma position (GPS)", lat: +p.coords.latitude.toFixed(4), lng: +p.coords.longitude.toFixed(4), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); },
          function () { toast("Position refusée ou indisponible. Choisis une ville."); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
      };
      $("#city", r).onchange = function (e) { if (e.target.value === "") return; var c = CITIES[+e.target.value]; setLoc({ name: c[0], lat: c[1], lng: c[2], tz: c[3] }); };
      $("#mset", r).onclick = function () {
        var la = +$("#mla", r).value, ln = +$("#mln", r).value, tz = $("#mtz", r).value.trim();
        if (!(la >= -66 && la <= 66) || !(ln >= -180 && ln <= 180)) return toast("Coordonnées invalides (latitude entre -66 et 66).");
        try { new Intl.DateTimeFormat("fr", { timeZone: tz }); } catch (e) { return toast("Fuseau horaire invalide."); }
        setLoc({ name: "Lieu personnalisé", lat: la, lng: ln, tz: tz });
      };
      $("#meth", r).onchange = function (e) { st.method = e.target.value; save(); $("#cust", r).hidden = st.method !== "CUSTOM"; };
      $("#cf", r).onchange = function (e) { st.customFajr = +e.target.value; save(); };
      $("#ci", r).onchange = function (e) { st.customIsha = +e.target.value; save(); };
      $$("[data-o]", r).forEach(function (i) { i.onchange = function () { st.offsets = st.offsets || {}; st.offsets[i.dataset.o] = Math.max(-60, Math.min(60, Math.round(+i.value || 0))); save(); }; });
      $("#hj", r).onchange = function (e) { st.hijriOffset = +e.target.value; save(); };
      $("#nt", r).onchange = function (e) {
        if (e.target.checked && "Notification" in window) { Notification.requestPermission().then(function (p) { st.notif = p === "granted"; e.target.checked = st.notif; save(); scheduleNotifs(); if (!st.notif) toast("Notifications refusées."); }); }
        else { st.notif = false; save(); scheduleNotifs(); }
      };
      $("#ptk", r).onchange = function (e) { st.prayerTrack = e.target.checked; st.prayerOff = !e.target.checked; save(); toast(st.prayerTrack ? "Suivi des prières activé." : "Suivi des prières désactivé."); };
      $("#th", r).onchange = function (e) { st.theme = e.target.value; save(); applyTheme(); barFromTop(); setTimeout(barFromTop, 1300); };
      $("#fs", r).oninput = function (e) { st.fs = +e.target.value; save(); applyTheme(); };
      $("#pset", r).onclick = function () { var v = $("#pin", r).value; if (!/^\d{4}$/.test(v)) return toast("Le code doit comporter 4 chiffres."); askPin("Code parental actuel").then(function (ok) { if (!ok) return; pinHash(v).then(function (h) { STORE.pin = h; save(); toast("Code enregistré."); render(); }); }); };
      if ($("#pclr", r)) $("#pclr", r).onclick = function () {
        if (STORE.profiles.some(function (p) { return isChild(p); })) return toast("Un profil enfant existe : le code parental ne peut pas être supprimé.");
        askPin("Code parental actuel").then(function (ok) { if (!ok) return; STORE.pin = null; save(); toast("Code supprimé."); render(); });
      };
      $("#exp", r).onclick = function () { STORE.lastBackup = Date.now(); save(); download("nur-sauvegarde-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify({ nur: VERSION, store: STORE }, null, 1)); };
      $("#imp", r).onchange = function (e) {
        var f = e.target.files[0]; if (!f) return; var fr = new FileReader();
        fr.onload = function () { try { var j = JSON.parse(fr.result), st2 = j && j.store ? TF.clean(j.store, DEF, TYPES) : null; } catch (x) { st2 = null; }
          e.target.value = ""; if (!st2) return toast("Fichier invalide.");
          askOk("Remplacer tous les profils de cet appareil par ceux de cette sauvegarde ?").then(function (ok) {
            if (!ok) return; var pin = STORE.pin;
            STORE = { v: 2, active: st2.active, profiles: st2.profiles, data: st2.data, pin: st2.pin || pin, lang: st2.lang || STORE.lang, onboarded: true };
            S = curData(); OPT = null; TABCACHE = {}; save(); applyTheme(); applyLang(); scheduleNotifs(); toast("Données importées."); render();
          });
        };
        fr.readAsText(f);
      };
      $("#rst", r).onclick = async function () { if ((await askOk("Effacer tous les profils et toutes les données de NÛR sur cet appareil ?"))) { await wipeAll(); applyTheme(); toast("Données effacées."); location.hash = "#/bienvenue"; } };
      var off = $("#offl", r);
      if (window.__NUR_COPIE) off.textContent = "Cette copie contient toute l'application et le texte du Coran : elle s'ouvre sans internet.";
      else if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistration().then(function (reg) { off.textContent = reg && reg.active ? "L'application et le texte du Coran sont disponibles hors ligne sur cet appareil." : "Le mode hors ligne s'active après le premier chargement complet (connexion requise une fois)."; });
      else off.textContent = "Ce navigateur ne permet pas le mode hors ligne.";
    } };
  }

  /* ================================================================ v2.12 : transfert de la progression (ancienne adresse, icône iPhone, sauvegarde) */
  function tfStat(d) {
    var n = Array.isArray(d.stars) ? d.stars.length : Object.keys(d.days || {}).filter(function (k) { return Object.keys(d.days[k].f).length; }).length;
    var m = Object.keys(d.hifz || {}).reduce(function (t, k) { return t + d.hifz[k].length; }, 0);
    return '<span>Étoiles : ' + n + '</span><span>Versets mémorisés : ' + m + '</span>';
  }
  route(/^\/transfert$/, function () {
    return guardParent(function () {
      if (!TF.old && !STORE.active) autoLang();
      var raw = TF.old ? null : TF.get(), back = STORE.onboarded ? "#/reglages" : "#/bienvenue";
      return Promise.all([loadDict(), TF.old ? TF.ready() : false, raw ? TF.decode(raw).then(function (s) { return TF.clean(s, DEF, TYPES); }).catch(function () { return null; }) : null]).then(function (a) {
        var ok = a[1], inc = a[2], ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), html;
        if (raw && !inc) TF.drop();
        if (inc) {
          html = '<h2>Progression reçue</h2>' + inc.profiles.map(function (p, i) {
            return '<div class="card"><strong data-noi18n>' + esc(p.nom || tr("Profil " + (i + 1))) + '</strong><div class="muted">' + esc(TYPES[p.type]) + '</div><div class="muted dots">' + tfStat(inc.data[p.id]) + '</div></div>';
          }).join("") + '<p>Les profils déjà présents sur cet appareil sont conservés. N\'ajoute que ta propre progression.</p>' +
            '<p class="row"><button class="btn" id="tfOk">Ajouter à cet appareil</button><button class="btn alt" id="tfNo">Ignorer</button></p>' +
            '<p class="muted small">Les notifications et les récitations téléchargées seront à réactiver ici.</p>';
        } else if (TF.old && !ok) {
          html = '<h2>Transférer ma progression</h2><div class="callout">La nouvelle adresse ne répond pas pour le moment. Tes données restent ici : réessaie plus tard.</div>';
        } else {
          html = '<h2>Transférer ma progression</h2>';
          if (raw) html += '<div class="callout warn">Cette progression est illisible. Recommence la copie depuis ton ancienne application.</div>';
          if (TF.old && !(ios && seuilStandalone())) html += '<div class="card" id="tfGoC"><h3>Continuer sur nur-app.org</h3><p>Tes profils, tes points, ta lecture et ton journal te suivent. Rien n\'est effacé ici.</p><p><a class="btn" id="tfGo" href="' + esc(TF.home) + '">Ouvrir nur-app.org avec ma progression</a></p></div>';
          if (!TF.old) html += '<div class="card"><h3>Retrouver ma progression</h3><p>Colle ici le lien copié dans ton ancienne application, ou choisis un fichier de sauvegarde NÛR.</p><label class="f" for="tfIn">Lien copié</label><textarea id="tfIn" rows="3" autocomplete="off" spellcheck="false"></textarea>' +
            '<p class="row"><button class="btn" id="tfRd">Continuer</button><label class="btn alt" for="tfF" style="margin:0">Choisir un fichier</label><input type="file" id="tfF" accept="application/json,.json" hidden></p></div>';
          if (STORE.profiles.length) html += '<div class="card"><h3>Copier ma progression</h3><p>' + (ios || !TF.old ? 'Sur iPhone, l\'icône de l\'écran d\'accueil garde sa propre mémoire, séparée de Safari.' : 'Utile si NÛR est déjà installée depuis nur-app.org.') + '</p><ol class="plainol">' + (TF.old ? '<li>Copie ta progression avec le bouton ci-dessous.</li><li>Ouvre nur-app.org dans ton navigateur et ajoute NÛR à ton écran d\'accueil.</li><li>Ouvre NÛR depuis cette nouvelle icône, touche « J\'ai déjà une progression NÛR » et colle.</li>' : '<li>Copie ta progression avec le bouton ci-dessous.</li>' + (iosWeb() ? IOS_PAS : '') + '<li>Ouvre NÛR depuis l\'icône, touche « J\'ai déjà une progression NÛR » et colle.</li>') + '</ol>' +
            '<p><button class="btn alt" id="tfCp">Copier ma progression</button></p><p class="muted small">Ce lien contient tes données, journal compris : ne l\'envoie à personne.</p></div>';
        }
        return { title: "Transfert", html: html, back: back, tab: null, bind: function (r) {
          function read(t) { try { TF.put(t); } catch (e) { return toast("Contenu trop volumineux pour cet appareil."); } render(); }
          var link = null, go = $("#tfGo", r), cp = $("#tfCp", r);
          if (go || cp) { save(); TF.encode(STORE).then(function (c) { link = TF.link(c); if (go) { if (c.length <= TF.maxLink) go.href = link; else $("#tfGoC", r).remove(); } }).catch(function () { if (go) $("#tfGoC", r).remove(); }); }
          if (go) go.onclick = function (e) { if (!link) { e.preventDefault(); toast("Un instant, ta progression se prépare."); } };
          if (cp) cp.onclick = function () {
            if (!link) return toast("Un instant, ta progression se prépare.");
            if (!navigator.clipboard) return toast("Copie impossible.");
            navigator.clipboard.writeText(link).then(function () { toast("Progression copiée."); }, function () { toast("Copie impossible."); });
          };
          var rd = $("#tfRd", r); if (rd) rd.onclick = function () { var v = $("#tfIn", r).value.trim(); if (!v) return toast("Colle d'abord le lien copié."); read(v); };
          var fi = $("#tfF", r); if (fi) fi.onchange = function () { var f = fi.files[0]; if (!f) return; if (f.size > 6e6) return toast("Fichier invalide."); f.text().then(read, function () { toast("Fichier invalide."); }); };
          var no = $("#tfNo", r); if (no) no.onclick = function () { TF.drop(); navReplace(STORE.onboarded ? "#/" : "#/bienvenue"); };
          var yes = $("#tfOk", r); if (yes) yes.onclick = function () {
            if (STORE.active) STORE.data[STORE.active] = S;
            var m = TF.merge(STORE, inc, MAXP);
            if (m.state === "same") { TF.drop(); toast("Cette progression est déjà sur cet appareil."); return navReplace("#/"); }
            if (m.state === "full") return toast("Cinq profils au plus par appareil : supprime d'abord un profil.");
            try { localStorage.setItem(KEY2, JSON.stringify(m.store)); } catch (e) { return toast("Enregistrement local impossible (stockage plein ou désactivé)."); }
            TF.drop(); STORE = loadStore(); S = curData(); parentOK = 0; OPT = null; TABCACHE = {};
            applyTheme(); applyLang(); prefetchLang(); scheduleNotifs(); toast("Ta progression est là."); navReplace("#/");
          };
        } };
      });
    });
  });

  // À propos
  route(/^\/apropos$/, function () {
    var html = '<h2>À propos</h2><p>NÛR (نور) est une application islamique francophone, sans publicité, sans représentation d\'être vivant, conçue pour les croyants de tous niveaux, avec une attention particulière à la diaspora africaine de rite malikite.</p>' +
      '<div class="card"><h3>Riwaya</h3><p>Le texte est celui de la riwaya de Warsh ʿan Nâfiʿ, selon les données et la police du Complexe du Roi Fahd d\'impression du Noble Coran (KFGQPC), version 0.10 (5 août 2021).</p></div>' +
      '<div class="card"><h3>Sources et licences</h3><ul><li>Données du texte : KFGQPC, relayées par le dépôt public « thetruetruth/quran-data-kfgqpc » (github.com/thetruetruth/quran-data-kfgqpc).</li><li>Police « KFGQPC Warsh Uthmanic Script » : © KFGQPC. Usage, copie et distribution gratuits ; vente, modification et ingénierie inverse interdites. Licence complète : <a href="LICENCE-KFGQPC.txt">LICENCE-KFGQPC.txt</a>.</li><li>Calcul des prières : algorithme astronomique de position solaire, validé à moins d\'une minute contre une bibliothèque indépendante.</li><li>Traduction française du Coran : Muhammad Hamidullah, QuranEnc.com.</li><li>Récitations audio : diffusées depuis EveryAyah.com.</li></ul></div>' +
      '<div class="card"><h3>Points en attente</h3><ul><li>Texte Warsh, tajwid, leçons et quiz des paliers Étincelle, Flamme et Lanterne, dhikr, hadiths et phonétique : validés par l\'imam garant.</li><li>Phonétique : produite automatiquement pour tout le Coran à partir du texte Warsh ; d\'éventuelles corrections s\'ajoutent dans le fichier phonetique.json (fiche d\'export ci-dessous).</li><li>Application gratuite, sans abonnement ni publicité.</li><li>Enregistrements des lettres et des leçons : à produire.</li><li>Notifications de prière : envoyées tant que l\'application est ouverte ou installée et active ; application fermée, le téléphone peut les retenir.</li></ul></div>' +
      '<p class="row"><button class="btn alt" id="expPh">Exporter la phonétique (6 214 versets)</button><button class="btn alt" id="expPc">Exporter le parcours et le quotidien</button></p><p class="muted">Version : ' + VERSION + '</p><p><a class="lnk" href="#/confidentialite">Politique de confidentialité</a></p>';
    return { title: "À propos", html: html, back: "#/profil", tab: "#/", bind: function (r) {
      $("#expPh", r).onclick = function () {
        Promise.all([loadQ(), loadOpt()]).then(function (res) {
          var q = res[0], o = res[1];
          var rows = ["Sourate;Verset;Texte Warsh;Phonétique proposée;Décision de l'imam;Correction"];
          q.suras.forEach(function (su) { su.v.forEach(function (v) {
            rows.push([su.n, v[0], '"' + v[1].replace(/\u00a0/g, " ").replace(/"/g, '""') + '"', '"' + (phonOf(o, su.n, v[0], q) || "") + '"', "", ""].join(";"));
          }); });
          download("fiche-validation-phonetique.csv", "\ufeff" + rows.join("\n"), "text/csv;charset=utf-8");
        });
      };
      $("#expPc", r).onclick = function () {
        loadOpt().then(function (o) {
          if (!o.parcours) return toast("Aucun contenu à exporter.");
          var rows = ["Partie;Repère;Élément;Texte;Décision de l'imam;Correction"], cell = function (t) { return '"' + String(t == null ? "" : t).replace(/"/g, '""') + '"'; };
          var add = function (a, b, c, t) { rows.push([cell(a), cell(b), cell(c), cell(t), "", ""].join(";")); };
          paliers(o).forEach(function (p) { (p.etapes || []).forEach(function (et) {
            et.lecons.forEach(function (l, i) {
              var rp = p.nom + " " + et.n + "." + (i + 1);
              add("Leçon", rp, "Titre", l.titre); l.texte.forEach(function (t) { add("Leçon", rp, "Texte", t); });
              (l.mots || []).forEach(function (w) { add("Leçon", rp, "Mot", w.ar + " | " + w.tr + " | " + w.ph + " | " + w.fr); });
              if (l.versets) l.versets.sens.forEach(function (t, k) { add("Leçon", rp, "Sens du verset " + l.versets.s + ":" + l.versets.a[k], t); });
              add("Leçon", rp, "À retenir", l.retenir);
            });
            et.quiz.forEach(function (qq, i) { add("Quiz", p.nom + " " + et.n + ", question " + (i + 1), qq.q, qq.c.map(function (c, j) { return (j === qq.r ? "[x] " : "[ ] ") + c; }).join(" / ")); });
          }); });
          var qt = o.quot || {};
          (qt.dhikr || []).forEach(function (w, i) { add("Dhikr du jour", String(i + 1), w.ar, w.tr + " | " + w.ph + " | " + w.fr + " | cible " + w.cible); });
          (qt.hadiths || []).forEach(function (h) { add("Hadith du jour", "an-Nawawî n° " + h.n, h.rapporteur + " ; " + h.recueils, h.sens); });
          if (qt.vendredi) add("Vendredi", "", "Suggestion", qt.vendredi);
          download("fiche-validation-parcours.csv", "\ufeff" + rows.join("\n"), "text/csv;charset=utf-8");
        });
      };
    } };
  });

  /* ------------------------------------------------------------ alphabet, repères de mémorisation */
  var LETTERS = [
    ["ا", "Alif", "â", "Support de la voyelle longue « â » ; porte aussi la hamza (ء)."],
    ["ب", "Bâʾ", "b", "Comme le « b » de « bateau »."],
    ["ت", "Tâʾ", "t", "Comme le « t » de « table »."],
    ["ث", "Thâʾ", "th", "Comme le « th » de l'anglais « think » (langue entre les dents)."],
    ["ج", "Jîm", "dj", "Comme « dj » dans « djembé »."],
    ["ح", "Ḥâʾ", "ḥ", "« h » soufflé, du fond de la gorge, sans équivalent en français."],
    ["خ", "Khâʾ", "kh", "Comme la « jota » espagnole ou le « ch » allemand de « Bach »."],
    ["د", "Dâl", "d", "Comme le « d » de « dent »."],
    ["ذ", "Dhâl", "dh", "Comme le « th » de l'anglais « this »."],
    ["ر", "Râʾ", "r", "« r » roulé du bout de la langue."],
    ["ز", "Zây", "z", "Comme le « z » de « zèbre »."],
    ["س", "Sîn", "s", "Comme le « s » de « soleil »."],
    ["ش", "Chîn", "ch", "Comme le « ch » de « chat »."],
    ["ص", "Ṣâd", "ṣ", "« s » emphatique : prononcé lourd, la langue plaquée au palais."],
    ["ض", "Ḍâd", "ḍ", "« d » emphatique : prononcé lourd."],
    ["ط", "Ṭâʾ", "ṭ", "« t » emphatique : prononcé lourd."],
    ["ظ", "Ẓâʾ", "ẓ", "« dh » emphatique : « dh » prononcé lourd."],
    ["ع", "ʿAyn", "ʿ", "Son guttural de la gorge, sans équivalent en français."],
    ["غ", "Ghayn", "gh", "« r » grasseyé, proche du « r » parisien."],
    ["ف", "Fâʾ", "f", "Comme le « f » de « feu »."],
    ["ق", "Qâf", "q", "« k » prononcé tout au fond de la gorge."],
    ["ك", "Kâf", "k", "Comme le « k » de « kilo »."],
    ["ل", "Lâm", "l", "Comme le « l » de « lune »."],
    ["م", "Mîm", "m", "Comme le « m » de « main »."],
    ["ن", "Noûn", "n", "Comme le « n » de « nuit »."],
    ["ه", "Hâʾ", "h", "« h » expiré, comme dans l'anglais « hat »."],
    ["و", "Wâw", "w / oû", "Consonne « w » (« oui ») ou voyelle longue « oû »."],
    ["ي", "Yâʾ", "y / î", "Consonne « y » (« yeux ») ou voyelle longue « î »."]
  ];
  var SHAMSI = "ت ث د ذ ر ز س ش ص ض ط ظ ل ن", QAMARI = "ا ب ج ح خ ع غ ف ق ك م ه و ي";
  route(/^\/alphabet$/, function () {
    var html = '<h2>Alphabet et lecture</h2>' + NOTE_VALIDATION +
      '<p>L\'arabe s\'écrit de droite à gauche. Il compte 28 lettres, toutes des consonnes ; les voyelles brèves s\'écrivent par de petits signes placés au-dessus ou au-dessous des lettres. Les approximations ci-dessous aident à démarrer, mais <strong>seule l\'écoute d\'un enseignant</strong> permet de bien prononcer.</p>' +
      '<h3>Les 28 lettres</h3><p class="muted">Touche ▶ pour entendre le nom de la lettre avec la voix arabe de l\'appareil.</p><div class="lgrid">' + LETTERS.map(function (l, i) {
        return '<div class="lcard"><div class="lg ar" lang="ar">' + l[0] + '</div><div><strong>' + esc(l[1]) + '</strong> <span class="pill">' + esc(l[2]) + '</span><div class="muted">' + esc(l[3]) + '</div></div><button class="ib" data-say="' + i + '" aria-label="Écouter la lettre ' + esc(l[1]) + '">▶</button></div>';
      }).join("") + '</div>' +
      '<h3>Les voyelles brèves</h3><div class="card"><ul class="plain"><li><span class="ar big2">بَ</span> fatha : « a » (ba)</li><li><span class="ar big2">بُ</span> damma : « ou » (bou)</li><li><span class="ar big2">بِ</span> kasra : « i » (bi)</li></ul></div>' +
      '<h3>Les voyelles longues</h3><div class="card"><ul class="plain"><li><span class="ar big2">بَا</span> fatha + alif : « â » (bâ)</li><li><span class="ar big2">بُو</span> damma + wâw : « oû » (boû)</li><li><span class="ar big2">بِي</span> kasra + yâʾ : « î » (bî)</li><li><span class="ar big2">بَٰ</span> petit alif suscrit (alif-poignard) : « â », très fréquent en Warsh.</li></ul><p class="muted">Une voyelle longue dure environ deux fois plus longtemps qu\'une brève.</p></div>' +
      '<h3>Les autres signes</h3><div class="card"><ul class="plain"><li><span class="ar big2">بْ</span> soukoun : pas de voyelle ; la consonne est prononcée seule.</li><li><span class="ar big2">بَّ</span> chadda : la consonne est doublée (bba).</li><li><span class="ar big2">ءَ</span> hamza : coup de glotte, noté « \' » dans la phonétique.</li><li><span class="ar big2">بٗ ـ بٞ ـ بٖ</span> tanwîn : « an », « oun », « in » à la fin d\'un mot. Dans les mushafs maghrébins, comme celui de Warsh, ces trois signes s\'écrivent ainsi (et non ً ٌ ٍ).</li></ul></div>' +
      '<h3>Le « l » de l\'article (al-)</h3><div class="card"><p>Devant les <strong>lettres lunaires</strong>, le « l » se prononce : <em>al-qamar</em>. Devant les <strong>lettres solaires</strong>, il s\'assimile et la lettre est doublée : <em>ach-chams</em>, <em>ar-raḥmân</em>.</p><p class="ar" style="font-size:var(--t-ar1);direction:rtl;text-align:right" lang="ar">' + SHAMSI + '</p><p class="muted">Lettres solaires (ci-dessus) et lunaires :</p><p class="ar" style="font-size:var(--t-ar1);direction:rtl;text-align:right" lang="ar">' + QAMARI + '</p></div>' +
      '<h3>Comment lire la phonétique de l\'application</h3><div class="card"><p>La phonétique est écrite pour un lecteur francophone : <strong>ou</strong> se lit comme dans « loup », <strong>â, î, oû</strong> sont des voyelles longues, <strong>dj, ch, kh, dh, th, gh</strong> sont des sons simples, <strong>ḥ, ṣ, ḍ, ṭ, ẓ, ʿ</strong> sont des sons propres à l\'arabe, et <strong>\'</strong> marque un coup de glotte. Un trait d\'union relie l\'article à son mot (« al-ḥamdou », « ar-raḥmâni »).</p><p class="muted">La phonétique ne note pas les règles de tajwid (idghâm, ikhfâʾ, prolongations). Elle ne remplace pas l\'écoute de la récitation.</p></div>' +
      '<p><a class="btn" href="#/reciter/1">Lire la Fâtiha</a></p>';
    return { title: "Alphabet", html: html, back: "#/apprendre", tab: "#/apprendre" };
  });

  var LEVELS = [
    { id: "initie", nom: "Étincelle (débutant)", but: "Découvrir : alphabet, voyelles, lecture guidée verset par verset avec phonétique, traduction et audio.", cible: [1, 112, 113, 114], detail: "Mémoriser la Fâtiha (sourate 1) et les trois dernières sourates (112, 113, 114)." },
    { id: "intermediaire", nom: "Flamme", but: "Lire avec aisance, mémoriser les sourates courtes et acquérir les bases du tajwid.", cible: [99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111], detail: "Mémoriser les sourates 99 à 111." },
    { id: "disciple", nom: "Lanterne", but: "Mémoriser par parties, réviser régulièrement, étudier les règles propres à la riwaya de Warsh avec l'imam garant.", cible: null, detail: "Parcours à définir avec l'imam garant (partie du Coran, révision espacée)." },
    { id: "cheikh", nom: "Étoile", but: "Outils de transmission : suivi d'élèves, annotations validées, accompagnement.", cible: null, detail: "Fonctions de transmission et de validation à définir avec l'imam garant." }
  ];
  function levelProgress(l, q) {
    if (!l.cible) return null;
    var tot = 0, mem = 0;
    l.cible.forEach(function (n) { var s = q.byN[n]; tot += s.v.length; mem += (S.hifz[n] || []).length; });
    return { mem: mem, tot: tot, pct: Math.round(100 * mem / tot) };
  }
  route(/^\/niveaux$/, function () {
    return loadQ().then(function (q) {
      var html = '<h2>Repères de mémorisation</h2><div class="callout">Repères de mémorisation validés par l\'imam garant. Ils se calculent à partir des versets marqués comme mémorisés. Les points et les paliers se trouvent dans « Mon parcours ».</div>';
      var current = null;
      LEVELS.forEach(function (l) { var p = levelProgress(l, q); if (!current && (!p || p.pct < 100)) current = l.id; });
      html += LEVELS.map(function (l, i) {
        var p = levelProgress(l, q);
        return '<div class="card"><div class="row between"><h3 style="margin:0">' + (i + 1) + '. ' + esc(l.nom) + '</h3>' + (l.id === current ? '<span class="pill" style="border-color:var(--gold);color:var(--gold)">Niveau actuel</span>' : (p && p.pct === 100 ? '<span class="pill">Acquis</span>' : '')) + '</div>' +
          '<p>' + esc(l.but) + '</p><p class="muted">' + esc(l.detail) + '</p>' +
          (p ? '<div class="muted">' + p.mem + ' / ' + p.tot + ' versets mémorisés (' + p.pct + ' %)</div><div class="bar"><i style="width:' + p.pct + '%"></i></div>' : '') + '</div>';
      }).join("") + '<p class="row"><a class="btn" href="#/alphabet">Alphabet et lecture</a><a class="btn alt" href="#/parcours">Mon parcours</a></p>';
      return { title: "Mémorisation", html: html, back: "#/apprendre", tab: "#/apprendre" };
    });
  });

  /* ------------------------------------------------------------ bienvenue (premier lancement) et profils */
  var pf = { nom: "", type: null, age: "" };
  function profilFormHTML() {
    var kidSel = pf.type === "garcon" || pf.type === "fille";
    return '<label class="f" for="pn">Prénom (facultatif)</label><input type="text" id="pn" maxlength="24" autocomplete="off" value="' + esc(pf.nom) + '">' +
      '<p id="whoL" class="muted" style="margin:.9rem 0 .25rem">Qui utilise ce profil ?</p>' +
      '<div class="who" role="group" aria-labelledby="whoL">' +
      '<button type="button" data-t="homme" aria-pressed="' + (pf.type === "homme") + '">Homme</button>' +
      '<button type="button" data-t="femme" aria-pressed="' + (pf.type === "femme") + '">Femme</button>' +
      '<button type="button" class="sub" data-t="garcon" aria-pressed="' + (pf.type === "garcon") + '">Enfant (garçon)</button>' +
      '<button type="button" class="sub" data-t="fille" aria-pressed="' + (pf.type === "fille") + '">Enfant (fille)</button></div>' +
      '<div id="kidBox" class="card" style="text-align:left"' + (kidSel ? "" : " hidden") + '><h3>Profil enfant : accord de l\'adulte</h3>' +
      '<p class="muted">Un profil enfant se crée sous la responsabilité d\'un adulte, à partir de 7 ans.</p>' +
      '<label class="f" for="pa">Âge de l\'enfant</label><input type="number" id="pa" min="7" max="17" inputmode="numeric" value="' + esc(pf.age) + '">' +
      '<label class="chk" style="margin-top:.6rem"><input type="checkbox" id="pok"> Je suis l\'adulte responsable de cet enfant et j\'autorise ce profil.</label>' +
      '<label class="f" for="pc">' + (STORE.pin ? "Code parental" : "Choisir un code parental (4 chiffres)") + '</label><input type="password" id="pc" inputmode="numeric" maxlength="4" pattern="[0-9]*" autocomplete="off">' +
      '<p class="muted">Ce code sera demandé pour quitter le profil enfant, ouvrir ses réglages et valider ses paliers.</p></div>';
  }
  function bindProfilForm(r) {
    $$(".who button", r).forEach(function (b) { b.onclick = function () {
      pf.type = b.dataset.t; pf.nom = $("#pn", r).value;
      $$(".who button", r).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      $("#kidBox", r).hidden = !(pf.type === "garcon" || pf.type === "fille");
    }; });
  }
  function submitProfil(r) {
    var nom = $("#pn", r).value.trim().slice(0, 24), type = pf.type || "adulte";
    if (STORE.profiles.length >= MAXP) { toast("Cinq profils au plus sur cet appareil."); return Promise.resolve(null); }
    if (type === "garcon" || type === "fille") {
      var age = Math.round(+$("#pa", r).value), code = $("#pc", r).value;
      if (!(age >= 7 && age <= 17)) { toast("L'âge doit être compris entre 7 et 17 ans."); return Promise.resolve(null); }
      if (!$("#pok", r).checked) { toast("L'accord de l'adulte responsable est nécessaire."); return Promise.resolve(null); }
      if (!/^\d{4}$/.test(code)) { toast("Le code parental doit comporter 4 chiffres."); return Promise.resolve(null); }
      return pinHash(code).then(function (h) {
        if (STORE.pin && STORE.pin !== h) { toast("Code parental incorrect."); return null; }
        STORE.pin = h; return addProfile({ nom: nom, type: type, age: age });
      });
    }
    return Promise.resolve(addProfile({ nom: nom, type: type }));
  }
  function finishOb() {
    if (!STORE.profiles.length) switchProfile(addProfile({ nom: "", type: "adulte" }));
    STORE.onboarded = true; save(); pf = { nom: "", type: null, age: "" };
    var nxt = null; try { nxt = sessionStorage.getItem("nur:next"); sessionStorage.removeItem("nur:next"); } catch (e) {}
    location.hash = nxt && nxt.indexOf("#/") === 0 && nxt.indexOf("bienvenue") < 0 ? nxt : "#/";
  }
  

  route(/^\/profils$/, function () {
    return guardParent(function () {
      var html = '<h2>Profils</h2><p class="muted">Jusqu\'à ' + MAXP + ' profils sur cet appareil. Chacun garde ses points, sa lecture et son parcours.</p>';
      html += STORE.profiles.map(function (p, i) {
        var act = p.id === STORE.active;
        return '<div class="card"><div class="row between"><div><strong>' + esc(p.nom || ("Profil " + (i + 1))) + '</strong><div class="muted">' + esc(TYPES[p.type] || "Adulte") + (p.age ? ", " + p.age + " ans" : "") + '</div></div>' +
          (act ? '<span class="pill" style="border-color:var(--gold);color:var(--gold)">Profil actif</span>' : '') + '</div><p class="row" style="margin:.7rem 0 0">' +
          (act ? '' : '<button class="btn" data-use="' + p.id + '">Utiliser ce profil</button>') + (STORE.profiles.length > 1 ? '<button class="btn danger" data-del="' + p.id + '">Supprimer</button>' : '') + '</p></div>';
      }).join("");
      html += STORE.profiles.length < MAXP ? '<p><a class="btn alt" href="#/profils/nouveau">Ajouter un profil</a></p>' : '<p class="muted">Le nombre maximal de profils est atteint.</p>';
      html += '<p class="muted">Quitter un profil enfant, ouvrir ses réglages ou valider ses paliers demande le code parental.</p>';
      return { title: "Profils", html: html, back: "#/profil", tab: "#/", bind: function (r) {
        $$("[data-use]", r).forEach(function (b) { b.onclick = function () { switchProfile(b.dataset.use); toast("Profil changé."); location.hash = "#/"; }; });
        $$("[data-del]", r).forEach(function (b) { b.onclick = async function () {
          if (!(await askOk("Supprimer ce profil et toutes ses données ?"))) return;
          askPin("Code parental").then(function (ok) {
            if (!ok) return;
            var id = b.dataset.del;
            STORE.profiles = STORE.profiles.filter(function (x) { return x.id !== id; }); delete STORE.data[id];
            if (STORE.active === id) { STORE.active = STORE.profiles[0].id; S = curData(); OPT = null; } TABCACHE = {};
            save(); applyTheme(); toast("Profil supprimé."); render();
          });
        }; });
      } };
    });
  });
  route(/^\/profils\/nouveau$/, function () {
    return guardParent(function () {
      var html = '<h2>Nouveau profil</h2>' + profilFormHTML() + '<p class="row" style="margin-top:1rem"><button class="btn" id="go">Créer le profil</button><a class="btn alt" href="#/profils">Annuler</a></p>';
      return { title: "Nouveau profil", html: html, back: "#/profils", bind: function (r) {
        bindProfilForm(r);
        $("#go", r).onclick = function () { submitProfil(r).then(function (id) { if (!id) return; pf = { nom: "", type: null, age: "" }; switchProfile(id); toast("Profil créé."); location.hash = "#/"; }); };
      } };
    });
  });

  /* ------------------------------------------------------------ objectifs du jour */
  var dz = { k: null, n: 0 };
  route(/^\/jour$/, function (m, params) {
    return Promise.all([loadQ(), loadOpt()]).then(function (res) {
      var q = res[0], opt = res[1], qt = opt.quot || {}, d = dayRec();
      var AS = activeSteps(), pos = params.k ? posOf(params.k) : Math.max(1, Math.min(AS.length + 1, +params.e || firstPos(d)));
      var e = pos <= AS.length ? AS[pos - 1][2] : 5;
      var key = e <= 4 ? OBJ[e - 1][0] : null, done = !!(key && d.f[key]), nextHref = "#/jour?e=" + (pos + 1), bind = null;
      var html = e <= 4 ? '<div class="prog"><div class="bar"><i style="width:' + Math.round(pos * 100 / AS.length) + '%"></i></div><span class="muted">' + pos + ' / ' + AS.length + '</span></div>' : '';
      var doneNote = done ? '<div class="callout">Objectif déjà validé aujourd\'hui.</div>' : '';
      function nav(lbl) { return '<p class="row">' + (done ? '<a class="btn" href="' + nextHref + '">Suivant</a>' : '<button class="btn" id="ok">' + lbl + '</button><a class="btn alt" href="' + nextHref + '">Passer</a>') + '</p>'; }
      function give() { var p = award(key); toast(p ? "+" + p + " points" : "Objectif validé."); location.hash = nextHref; }
      function validate(r, before) { var b = $("#ok", r); if (b) b.onclick = function () { if (before) before(); give(); }; }
      if (e === 1) {
        var nx = done ? [] : kNext(q, S.settings.dose || 5);
        html += '<h2>Lecture du jour</h2>' + doneNote;
        if (nx.length) {
          var s0 = nx[0].s;
          html += '<p class="muted">' + esc(surahLabel(s0)) + (nx.length > 1 ? ', versets ' + nx[0].a + ' à ' + nx[nx.length - 1].a : ', verset ' + nx[0].a) + '. Lire lentement, à voix haute si possible.</p>';
          if (nx[0].i === 0) html += basmalaHTML(q, s0.n);
          html += '<div class="card">' + nx.map(function (v) {
            return '<div class="vline"><div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v.t) + '</div>' + phonLine(v.s.n, v.a, q) + '</div>';
          }).join("") + '</div>' + arSeulHTML() + '<p class="muted"><span>Texte : riwaya de Warsh ʿan Nâfiʿ.</span> <span>' + NOTE_PHON + '</span></p>' + nav("J'ai lu ces versets");
        } else if (!done) html += '<div class="callout">Toutes les sourates sont marquées comme lues. Le khatm peut être recommencé depuis « Ma lecture complète du Coran ».</div>' + nav("J'ai fait ma lecture du jour");
        else html += '<p class="row"><a class="btn" href="' + nextHref + '">Suivant</a><a class="btn alt" href="#/reciter">Lire encore</a></p>';
        bind = function (r) { bindArSeul(r); validate(r, function () { nx.forEach(function (v) { kMark(v.s.n, v.a, true); }); if (nx.length) { var l = nx[nx.length - 1]; S.last = { s: l.s.n, a: l.a }; } }); };
      } else if (e === 2) {
        var dv = dailyVerse(q);
        html += '<h2>Verset du jour</h2>' + doneNote + verseHTML(q, dv.sn, dv.a) + arSeulHTML() +
          '<p>Lire ce verset, puis garder un instant de silence pour y réfléchir.</p><p class="row"><a class="btn alt" href="#/mediter">Écrire dans mon journal</a></p>' + nav("J'ai médité ce verset");
        bind = function (r) { bindArSeul(r); validate(r); };
      } else if (e === 3) {
        var L3 = qt.dhikr || [], it = L3.length ? L3[dayIndex() % L3.length] : null, cible = it ? (isChild() ? Math.min(11, it.cible) : it.cible) : 0;
        if (dz.k !== today()) dz = { k: today(), n: 0 };
        html += '<h2>Dhikr du jour</h2>' + doneNote;
        if (!it) html += '<div class="callout warn">Contenu indisponible : une connexion est nécessaire au premier chargement.</div>';
        else html += '<div class="card counter"><div class="flashA ar" lang="ar" dir="rtl">' + esc(it.ar) + '</div><p><strong class="ph">' + esc(it.ph) + '</strong><br><span class="muted">translittération : ' + esc(it.tr) + '</span></p><p>' + esc(it.fr) + '</p>' +
          '<div class="num" id="dn" aria-live="polite">' + dz.n + ' / ' + Math.max(dz.n, cible) + '</div><div class="bar"><i id="db" style="width:' + Math.min(100, Math.round(100 * dz.n / cible)) + '%"></i></div>' +
          '<p><button class="tap" id="dt">Toucher pour compter</button></p></div>' + NOTE_VALIDATION;
        html += done ? '<p class="row"><a class="btn" href="' + nextHref + '">Suivant</a></p>' :
          '<p class="row"><button class="btn" id="ok"' + (it && dz.n >= cible ? "" : " disabled") + '>J\'ai terminé ce dhikr</button><button class="btn alt" id="okAlt">Déjà fait sans compter</button><a class="btn alt" href="' + nextHref + '">Passer</a></p>';
        bind = function (r) {
          var t = $("#dt", r);
          if (t) t.onclick = function () {
            dz.n++; if (navigator.vibrate) navigator.vibrate(12);
            $("#dn", r).textContent = dz.n + " / " + Math.max(dz.n, cible); $("#db", r).style.width = Math.min(100, Math.round(100 * dz.n / cible)) + "%";
            var ok = $("#ok", r); if (ok && dz.n >= cible) ok.disabled = false;
          };
          validate(r); var alt = $("#okAlt", r); if (alt) alt.onclick = give;
        };
      } else if (e === 4) {
        var H = qt.hadiths || [], hd = H.length ? H[dayIndex() % H.length] : null;
        html += '<h2>Hadith du jour</h2>' + doneNote;
        if (!hd) html += '<div class="callout warn">Contenu indisponible : une connexion est nécessaire au premier chargement.</div>';
        else html += '<div class="card"><blockquote class="hq">' + esc(hd.sens) + '</blockquote><p class="muted">Sens du hadith, dans une formulation simplifiée. ' + esc(qt.hadith_source || "") + ', n° ' + hd.n + '. Rapporté par ' + esc(hd.rapporteur) + ' ; recueils : ' + esc(hd.recueils) + '.</p></div>' + NOTE_VALIDATION +
          '<p>Une question à se poser : comment mettre cette parole en pratique aujourd\'hui ?</p>';
        html += nav("J'ai lu et médité");
        bind = function (r) { validate(r); };
      } else {
        var n5 = 0, NA = AS.length; AS.forEach(function (o) { if (d.f[o[0]]) n5++; });
        html += '<h2>Bilan du jour</h2><div class="card"><p class="big" style="font-size:var(--t-2xl)">' + n5 + ' objectif' + (n5 > 1 ? "s" : "") + ' sur ' + NA + '</p><p>' + d.p + ' points de pratique aujourd\'hui (plafond quotidien : ' + CAP + ').</p>' + weekHTML() +
          '<p class="muted" style="margin-top:.8rem">Les points sont privés : ni classement, ni pénalité. Ce qui compte, c\'est la régularité.</p></div>' +
          (n5 < NA ? '<p class="row"><a class="btn" href="#/jour?e=' + firstPos(d) + '">Reprendre mes objectifs</a></p>' : '<p>À demain, si Dieu le veut.</p>') +
          '<p class="row"><a class="btn' + (n5 < NA ? " alt" : "") + '" href="#/parcours">Continuer mon parcours</a><a class="btn alt" href="#/">Retour à l\'accueil</a></p>';
      }
      return { title: "Objectifs du jour", html: html, back: "#/", tab: "#/", bind: bind };
    });
  });

  /* ------------------------------------------------------------ khatm : lecture complète */
  route(/^\/khatm$/, function () {
    return loadQ().then(function (q) {
      var st = kStats(q), dose = S.settings.dose || 5, mode = S.settings.lecture || "debutant";
      var html = '<h2>Ma lecture complète du Coran</h2><div class="card"><p class="big" style="font-size:var(--t-2xl)">' + st.v.toLocaleString("fr-FR") + ' / ' + st.tot.toLocaleString("fr-FR") + ' versets lus</p>' +
        '<div class="bar"><i style="width:' + st.pct + '%"></i></div><p class="muted" style="margin-top:.5rem">' + String(st.pct).replace(".", ",") + ' % · ' + st.s + ' / 114 sourates terminées' + (S.khatm.since ? ' · commencé le ' + esc(S.khatm.since.split("-").reverse().join("/")) : '') + '</p>' +
        '<p class="row"><a class="btn" href="#/jour?k=lecture">Lecture du jour</a><a class="btn alt" href="#/reciter">Choisir une sourate</a></p></div>' +
        '<div class="card"><h3>Réglage de la lecture du jour</h3><label class="f" for="kd">Nombre de versets par jour</label><select id="kd">' + [3, 5, 10, 20].map(function (n) { return '<option value="' + n + '"' + (dose === n ? " selected" : "") + '>' + n + ' versets</option>'; }).join("") + '</select>' +
        '<label class="f" for="km">Ordre de lecture</label><select id="km"><option value="debutant"' + (mode === "debutant" ? " selected" : "") + '>Débutant : Al-Fâtiha et sourates courtes d\'abord</option><option value="mushaf"' + (mode === "mushaf" ? " selected" : "") + '>Ordre du Coran, de la sourate 1 à la sourate 114</option></select>' +
        '<p class="muted">La lecture du jour rapporte ' + PTS.lecture + ' points, une fois par jour. Dans le lecteur, le bouton « Marquer lu » fait aussi avancer le khatm.</p></div>';
      var prog = q.suras.filter(function (s) { return kRead(s.n).length > 0; });
      html += '<h3>Sourates commencées</h3><ul class="list">' + (prog.map(function (s) {
        var n = Math.min(kRead(s.n).length, s.v.length);
        return '<li><a href="#/reciter/' + s.n + '"><span class="badge">' + s.n + '</span><span class="nm">' + esc(s.fr) + '<small>' + n + ' / ' + s.v.length + ' versets lus' + (n >= s.v.length ? " · terminée" : "") + '</small></span><span class="ar">' + esc(s.ar) + '</span></a></li>';
      }).join("") || '<li class="muted">Aucune sourate commencée.</li>') + '</ul><p style="margin-top:1rem"><button class="btn danger" id="kr">Recommencer le khatm à zéro</button></p>';
      return { title: "Khatm", html: html, back: "#/reciter", tab: "#/reciter", bind: function (r) {
        $("#kd", r).onchange = function (ev) { S.settings.dose = +ev.target.value; save(); toast("Réglage enregistré."); };
        $("#km", r).onchange = function (ev) { S.settings.lecture = ev.target.value; save(); toast("Réglage enregistré."); };
        $("#kr", r).onclick = async function () {
          if (!(await askOk("Remettre la progression du khatm à zéro ? Les points acquis sont conservés."))) return;
          (isChild() ? askPin("Code parental") : Promise.resolve(true)).then(function (ok) { if (!ok) return; S.khatm = { read: {}, since: null }; save(); toast("Khatm remis à zéro."); render(); });
        };
      } };
    });
  });

  /* ------------------------------------------------------------ parcours : paliers, étapes, leçons, quiz, fiches */
  function etapeOf(opt, pid, n) {
    var pal = palById(opt, pid); if (!pal || !pal.etapes) return null;
    for (var i = 0; i < pal.etapes.length; i++) if (pal.etapes[i].n === n) return { pal: pal, et: pal.etapes[i] };
    return null;
  }
  var NO_PARCOURS = { title: "Mon parcours", html: '<div class="callout warn">Le parcours n\'a pas pu être chargé : une connexion est nécessaire au premier chargement.</div><p><a class="btn" href="#/">Retour à l\'accueil</a></p>', back: "#/apprendre", tab: "#/apprendre" };
  function lockedView(back) { return { title: "Mon parcours", html: '<div class="callout">Cette partie s\'ouvrira quand la précédente sera terminée. Rien ne presse.</div><p><a class="btn" href="' + back + '">Retour</a></p>', back: back, tab: "#/apprendre" }; }

  route(/^\/parcours$/, function () {
    return loadOpt().then(function (opt) {
      if (!opt.parcours) return NO_PARCOURS;
      if (!S.parcours.opened) { S.parcours.opened = today(); save(); }
      var st = parcoursNow(opt), pal = st.pal, kid = isChild(), seuil = pal.seuil || 0, pct = seuil ? Math.min(100, Math.round(100 * st.pts / seuil)) : 0;
      var html = '<h2>Mon parcours</h2><div class="card"><div class="row between"><h3 style="margin:0">Palier : ' + esc(pal.nom) + '</h3>' + (seuil ? '<span class="pill">' + st.pts + ' / ' + seuil + ' points</span>' : '') + '</div>' +
        (pal.but ? '<p>' + esc(pal.but) + '</p>' : '') + (seuil ? '<div class="bar"><i style="width:' + pct + '%"></i></div>' : '') +
        '<p class="muted" style="margin-top:.6rem">Leçons et quiz : ' + lessonPts(opt) + ' · Objectifs du jour : ' + (S.pts.pratique || 0) + ' · Prières : ' + (S.pts.prieres || 0) + '</p>' +
        (kid ? '' : '<p class="muted">Parcours ouvert le ' + esc(S.parcours.opened.split("-").reverse().join("/")) + ' · temps passé dans NÛR : ' + durTxt(S.temps) + ' (pour information seulement).</p>') + '</div>';
      if (pal.etapes) {
        html += '<h3>Les étapes</h3><ul class="list">' + pal.etapes.map(function (et) {
          var s = etapeState(pal.id, et), open = true, cs = etapeConseil(pal, et.n);
          var sub = s.complete ? "Étape terminée" : (s.lec + " / " + s.tot + " leçons · quiz " + (s.quiz ? "réussi" : "à faire"));
          return '<li class="' + (open ? "" : "locked") + '"><a href="#/parcours/' + pal.id + '/' + et.n + '"><span class="badge">' + (s.complete ? "✓" : et.n) + '</span><span class="nm">' + esc(et.titre) + '<small>' + esc(sub) + '</small>' + (!s.complete && !cs ? '<small class="cons">Conseillée après l\'étape ' + (et.n - 1) + '</small>' : '') + '</span></a></li>';
        }).join("") + '</ul>';
        var c1 = st.done === st.tot, c2 = st.pts >= seuil;
        html += '<div class="card"><h3>Passer au palier suivant</h3><ul class="plain"><li>' + (c1 ? "✓" : "○") + ' Toutes les étapes terminées : ' + st.done + ' / ' + st.tot + '</li><li>' + (c2 ? "✓" : "○") + ' Seuil de points atteint : ' + st.pts + ' / ' + seuil + '</li><li>○ Validation orale auprès d\'un imam ou d\'un cheikh, déclarée ci-dessous</li></ul>';
        if (c1 && c2) html += '<label class="chk" style="margin-top:.6rem"><input type="checkbox" id="dcl"> Je déclare avoir validé ce palier oralement auprès d\'un imam ou d\'un cheikh.</label>' +
          '<label class="f" for="dim">Nom de l\'imam ou du cheikh (facultatif)</label><input type="text" id="dim" maxlength="60" autocomplete="off"><p class="row" style="margin-top:.8rem"><button class="btn" id="dgo">Déclarer le palier</button></p>' +
          (kid ? '<p class="muted">Pour un profil enfant, le code parental est demandé.</p>' : '');
        else html += '<p class="muted">La déclaration s\'ouvrira lorsque les deux premières conditions seront remplies. Les points manquants se gagnent avec les objectifs du jour.</p>';
        html += '</div>';
      } else html += '<div class="callout">' + esc(pal.etat || "Contenu en préparation.") + '</div>';
      html += '<h3>Les paliers</h3>' + paliers(opt).map(function (p) {
        var dc = S.parcours.declared[p.id], cur = p.id === pal.id, titres = p.titres || (p.etapes || []).map(function (x) { return x.titre; });
        return '<details class="card"' + (cur ? " open" : "") + '><summary><strong>' + esc(p.nom) + '</strong>' + (p.repere ? ' <span class="muted">(' + esc(p.repere) + ')</span>' : '') + ' <span class="pill">' + (dc ? "déclaré le " + esc(dc.date.split("-").reverse().join("/")) : (cur ? "en cours" : (p.seuil ? p.seuil + " points" : "à venir"))) + '</span></summary>' +
          (p.etat ? '<p class="muted">' + esc(p.etat) + '</p>' : '') + (p.etapes && p.etapes.length ? '<ol class="etl">' + p.etapes.map(function (e) { var se = etapeState(p.id, e); return '<li><a class="' + (se.complete ? "done" : "") + '" href="#/parcours/' + p.id + '/' + e.n + '"><span class="badge">' + (se.complete ? "✓" : e.n) + '</span><span class="nm"><b>' + esc(e.titre) + '</b><small>' + se.lec + ' / ' + se.tot + ' leçons</small></span></a></li>'; }).join("") + '</ol>' : (titres.length ? '<ol>' + titres.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join("") + '</ol><p class="muted small">Contenu en préparation.</p>' : '')) + '</details>';
      }).join("");
      html += '<div class="callout">Les points sont privés : ni classement, ni pénalité. Les quiz se reprennent à volonté. ' + esc(opt.parcours.note || "") + '</div>';
      return { title: "Mon parcours", html: html, back: "#/apprendre", tab: "#/apprendre", bind: function (r) {
        var go = $("#dgo", r);
        if (go) go.onclick = function () {
          if (!$("#dcl", r).checked) return toast("Coche d'abord la déclaration.");
          var nom = $("#dim", r).value.trim().slice(0, 60);
          (kid ? askPin("Code parental (validation par l'adulte)") : Promise.resolve(true)).then(function (ok) {
            if (!ok) return;
            S.parcours.declared[pal.id] = { date: today(), imam: nom }; S.parcours.base = totalPts(opt); save();
            toast("Palier " + pal.nom + " déclaré."); render();
          });
        };
      } };
    });
  });

  var lastQuiz = null;
  route(/^\/parcours\/([a-z]+)\/(\d+)\/quiz$/, function (m) {
    return loadOpt().then(function (opt) {
      var x = opt.parcours && etapeOf(opt, m[1], +m[2]); if (!x) return NO_PARCOURS;
      var pal = x.pal, et = x.et, back = "#/parcours/" + pal.id + "/" + et.n, key = pal.id + "." + et.n, B = bareme(opt), s = etapeState(pal.id, et);
      if (!etapeOpen(pal, et.n) || s.lec < s.tot) return lockedView(back);
      var res = lastQuiz && lastQuiz.key === key ? lastQuiz : null;
      var html = '<h2>Quiz : ' + esc(et.titre) + '</h2>';
      if (res) html += '<div class="callout' + (res.ok ? "" : " warn") + '"><strong>' + res.good + ' bonne' + (res.good > 1 ? "s" : "") + ' réponse' + (res.good > 1 ? "s" : "") + ' sur ' + et.quiz.length + ' (' + res.pct + ' %).</strong> ' +
        (res.ok ? "Quiz réussi." + (res.gain ? " +" + res.gain + " points." : "") : "Il faut " + B.quiz_seuil + " % pour valider. Le quiz se reprend à volonté, sans pénalité.") + '</div>';
      else html += '<p class="muted">' + et.quiz.length + ' questions. Il faut ' + B.quiz_seuil + ' % de bonnes réponses. Le quiz se reprend à volonté, sans pénalité.</p>';
      html += '<form class="qz" id="qf">' + et.quiz.map(function (qq, i) {
        return '<fieldset><legend>' + (i + 1) + '. ' + esc(qq.q) + '</legend>' + qq.c.map(function (c, j) {
          var mark = "";
          if (res) { if (j === qq.r) mark = ' <span class="ok">bonne réponse</span>'; else if (res.ans[i] === j) mark = ' <span class="ko">ta réponse</span>'; }
          return '<label><input type="radio" name="q' + i + '" value="' + j + '"' + (res ? (res.ans[i] === j ? " checked" : "") + " disabled" : "") + '> <span>' + esc(c) + mark + '</span></label>';
        }).join("") + '</fieldset>';
      }).join("") + '</form>';
      var nxt = (pal.etapes || []).filter(function (e) { return e.n === et.n + 1; })[0];
      if (res && res.good === et.quiz.length) html += '<p><a class="btn big" id="qnext" href="' + (nxt ? "#/parcours/" + pal.id + "/" + nxt.n : "#/parcours") + '">Suivant ' + ICO.arrow + '</a></p>';
      html += res ? '<p class="row">' + (res.ok ? '<a class="btn" href="#/parcours">Retour au parcours</a>' : '<button class="btn" id="again">Recommencer le quiz</button>') + '<a class="btn alt" href="' + back + '">Retour à l\'étape</a>' + (res.ok ? '<button class="btn alt" id="again">Refaire le quiz</button>' : '') + '</p>' :
        '<p class="row"><button class="btn" id="send">Valider mes réponses</button><a class="btn alt" href="' + back + '">Retour à l\'étape</a></p>';
      return { title: "Quiz", html: html, back: back, tab: "#/apprendre", bind: function (r) {
        var ag = $("#again", r); if (ag) ag.onclick = function () { lastQuiz = null; render(); $("#main").scrollTop = 0; };
        var sd = $("#send", r);
        if (sd) sd.onclick = function () {
          var ans = [], good = 0, miss = false;
          et.quiz.forEach(function (qq, i) { var c = $('input[name="q' + i + '"]:checked', r); if (!c) miss = true; else { ans[i] = +c.value; if (+c.value === qq.r) good++; } });
          if (miss) return toast("Réponds à toutes les questions.");
          var pct = Math.round(100 * good / et.quiz.length), ok = pct >= B.quiz_seuil, prev = S.parcours.quiz[key] || { ok: false, best: 0 }, gain = ok && !prev.ok ? B.quiz : 0;
          S.parcours.quiz[key] = { ok: prev.ok || ok, best: Math.max(prev.best || 0, pct) }; save();
          lastQuiz = { key: key, ans: ans, good: good, pct: pct, ok: ok, gain: gain }; render(); $("#main").scrollTop = 0;
        };
      } };
    });
  });

  var fi = { key: null, i: 0, flip: false };
  route(/^\/parcours\/([a-z]+)\/(\d+)\/fiches$/, function (m) {
    return loadOpt().then(function (opt) {
      var x = opt.parcours && etapeOf(opt, m[1], +m[2]); if (!x) return NO_PARCOURS;
      var pal = x.pal, et = x.et, back = "#/parcours/" + pal.id + "/" + et.n, key = pal.id + "." + et.n, cards = [];
      if (!etapeOpen(pal, et.n)) return lockedView("#/parcours");
      et.lecons.forEach(function (l) {
        (l.mots || []).forEach(function (w) { cards.push({ a: w.ar, b: w.ph, c: "translittération : " + w.tr, d: w.fr }); });
        if (l.lettres) LETTERS.slice(l.lettres[0], l.lettres[1]).forEach(function (t) { cards.push({ a: t[0], b: t[1], c: "son : " + t[2], d: t[3] }); });
      });
      if (!cards.length) return { title: "Fiches", html: '<p>Aucune fiche pour cette étape.</p>', back: back, tab: "#/apprendre" };
      if (fi.key !== key) fi = { key: key, i: 0, flip: false };
      fi.i = Math.max(0, Math.min(cards.length - 1, fi.i));
      var c = cards[fi.i];
      var html = '<h2>Fiches de révision</h2><p class="muted">' + esc(et.titre) + ' · fiche ' + (fi.i + 1) + ' sur ' + cards.length + '. Toucher la fiche pour la retourner.</p>' +
        '<button class="card flash" id="fc" aria-live="polite">' + (fi.flip ? '<strong style="font-size:var(--t-ar1)">' + esc(c.b) + '</strong><span class="muted">' + esc(c.c) + '</span><span style="font-size:var(--t-lg);margin-top:.6rem">' + esc(c.d) + '</span>' : '<span class="a" lang="ar">' + esc(c.a) + '</span><span class="muted">Que veut dire ce mot ? Comment se lit-il ?</span>') + '</button>' +
        '<p class="row between"><button class="btn alt" id="fp"' + (fi.i === 0 ? " disabled" : "") + '>Précédente</button><button class="btn alt" id="fn"' + (fi.i === cards.length - 1 ? " disabled" : "") + '>Suivante</button></p>' +
        '<p><a class="btn alt" href="' + back + '">Retour à l\'étape</a></p>';
      return { title: "Fiches", html: html, back: back, tab: "#/apprendre", bind: function (r) {
        $("#fc", r).onclick = function () { fi.flip = !fi.flip; render(); };
        $("#fp", r).onclick = function () { fi.i--; fi.flip = false; render(); };
        $("#fn", r).onclick = function () { fi.i++; fi.flip = false; render(); };
      } };
    });
  });

  route(/^\/parcours\/([a-z]+)\/(\d+)\/(\d+)$/, function (m) {
    return Promise.all([loadQ(), loadOpt()]).then(function (res) {
      var q = res[0], opt = res[1], x = opt.parcours && etapeOf(opt, m[1], +m[2]); if (!x) return NO_PARCOURS;
      var pal = x.pal, et = x.et, li = +m[3], lc = et.lecons[li - 1], back = "#/parcours/" + pal.id + "/" + et.n, B = bareme(opt);
      if (!lc) return NO_PARCOURS;
      var key = pal.id + "." + et.n + "." + li, done = !!S.parcours.lecons[key];
      if (!lc) return lockedView(back);
      var nextHref = li < et.lecons.length ? back + "/" + (li + 1) : back;
      var html = '<p class="muted">Étape ' + et.n + ' · leçon ' + li + ' sur ' + et.lecons.length + '</p><div class="lesson"><h2>' + esc(lc.titre) + '</h2>' + lc.texte.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join("");
      if (lc.lettres) html += '<div class="lgrid">' + LETTERS.slice(lc.lettres[0], lc.lettres[1]).map(function (l, i) {
        return '<div class="lcard"><div class="lg ar" lang="ar">' + l[0] + '</div><div><strong>' + esc(l[1]) + '</strong> <span class="pill">' + esc(l[2]) + '</span><div class="muted">' + esc(l[3]) + '</div></div><button class="ib" data-say="' + (lc.lettres[0] + i) + '" aria-label="Écouter la lettre ' + esc(l[1]) + '">▶</button></div>';
      }).join("") + '</div>';
      if (lc.versets) {
        var sv = q.byN[lc.versets.s];
        html += '<div class="card">' + lc.versets.a.map(function (a, k) {
          var v = sv.v.filter(function (z) { return z[0] === a; })[0];
          return '<div class="vline"><div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v ? v[1] : "") + '</div>' + phonLine(sv.n, a, q) + '<div class="trfr">' + esc(lc.versets.sens[k] || "") + '</div></div>';
        }).join("") + '</div>' + arSeulHTML() + '<p class="muted"><span>Texte : riwaya de Warsh ʿan Nâfiʿ.</span> <span>' + NOTE_PHON + '</span> <span>Le sens en français est une formulation approchée, rédigée pour NÛR.</span></p>';
      }
      html += motsHTML(lc.mots) + (lc.source ? '<p class="muted">Source : ' + esc(lc.source) + '</p>' : '') + '<div class="callout"><strong>À retenir.</strong> ' + esc(lc.retenir || "") + '</div>' +
        (lc.lien ? '<p><a class="btn alt" href="' + esc(lc.lien.href) + '">' + esc(lc.lien.txt) + '</a></p>' : '') + '</div>' + (pal.id === "cheikh" ? "" : NOTE_VALIDATION) +
        '<p class="muted">Audio de la leçon : à venir, après accord des ayants droit.</p>' +
        '<p class="row">' + (done ? '<a class="btn" href="' + nextHref + '">' + (li < et.lecons.length ? "Leçon suivante" : "Retour à l'étape") + '</a><span class="pill">Leçon terminée</span>' : '<button class="btn" id="fin">J\'ai compris : leçon terminée</button>') + '<a class="btn alt" href="' + back + '">Retour à l\'étape</a></p>';
      return { title: "Leçon", html: html, back: back, tab: "#/apprendre", bind: function (r) {
        var f = $("#fin", r); bindArSeul(r);
        if (f) f.onclick = function () { S.parcours.lecons[key] = today(); save(); toast("+" + B.lecon + " points"); location.hash = nextHref; };
      } };
    });
  });

  route(/^\/parcours\/([a-z]+)\/(\d+)$/, function (m) {
    return loadOpt().then(function (opt) {
      var x = opt.parcours && etapeOf(opt, m[1], +m[2]); if (!x) return NO_PARCOURS;
      var pal = x.pal, et = x.et, s = etapeState(pal.id, et), base = "#/parcours/" + pal.id + "/" + et.n, B = bareme(opt);
      if (!etapeOpen(pal, et.n)) return lockedView("#/parcours");
      var html = '<p class="muted">' + esc(pal.nom) + ' · étape ' + et.n + ' sur ' + pal.etapes.length + '</p><h2>' + esc(et.titre) + '</h2><p>' + esc(et.resume || "") + '</p>' +
        '<h3>Les leçons</h3><ul class="list">' + et.lecons.map(function (l, i) {
          var dn = !!S.parcours.lecons[pal.id + "." + et.n + "." + (i + 1)], open = true;
          return '<li class="' + (open ? "" : "locked") + '"><a href="' + base + '/' + (i + 1) + '"><span class="badge">' + (dn ? "✓" : (i + 1)) + '</span><span class="nm">' + esc(l.titre) + '<small>' + (dn ? "Terminée" : (open ? "+" + B.lecon + " points" : "S'ouvre après la leçon précédente")) + '</small></span></a></li>';
        }).join("") + '</ul>' +
        '<h3>Le quiz</h3><div class="card"><p>' + (s.quiz ? "Quiz réussi" + (s.best != null ? " (meilleur résultat : " + s.best + " %)." : ".") : (s.lec < s.tot ? "Le quiz s'ouvre quand les " + s.tot + " leçons sont terminées." : "Les leçons sont terminées : le quiz est ouvert." + (s.best != null ? " Meilleur résultat : " + s.best + " %." : ""))) + '</p>' +
        '<p class="row">' + (s.lec === s.tot ? '<a class="btn' + (s.quiz ? " alt" : "") + '" href="' + base + '/quiz">' + (s.quiz ? "Refaire le quiz" : "Passer le quiz (+" + B.quiz + " points)") + '</a>' : '') + '<a class="btn alt" href="' + base + '/fiches">Fiches de révision</a></p></div>';
      if (s.complete) {
        var nx = etapeOf(opt, pal.id, et.n + 1);
        html += '<div class="callout">Étape terminée. ' + (nx ? "L'étape suivante est ouverte." : "Toutes les étapes de ce palier sont terminées.") + '</div><p><a class="btn" href="' + (nx ? "#/parcours/" + pal.id + "/" + (et.n + 1) : "#/parcours") + '">' + (nx ? "Étape suivante : " + esc(nx.et.titre) : "Voir mon palier") + '</a></p>';
      }
      return { title: "Étape " + et.n, html: html, back: "#/parcours", tab: "#/apprendre" };
    });
  });
  route(/^\/offres$/, function () { navReplace("#/parcours"); return { title: "NÛR", html: "" }; });

  /* ------------------------------------------------------------ routeur */
  var deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferredPrompt = e; });
  /* v2.20 : les quatre actes de NÛR autour de l'étoile du centre, qui ramène au cadran du jour. Les anciennes adresses (#/priere, #/plus…) restent valables. */
  var TABS = [["#/apprendre", "Apprendre", "book"], ["#/reciter", "Réciter", "onde"], ["#/", "Accueil", "moon"], ["#/mediter", "Méditer", "eclat"], ["#/aimer", "Aimer", "heart"]];
  function drawPts(hide) {
    var el = $("#pts"); if (!el) return;
    if (hide || !STORE.active) { el.hidden = true; return; }
    loadOpt().then(function (opt) {
      var st = opt.parcours ? parcoursNow(opt) : null;
      el.textContent = totalPts(opt) + " pts" + (st ? " · " + st.pal.nom : "");
      el.setAttribute("aria-label", "Mes points : " + totalPts(opt) + (st ? ", palier " + st.pal.nom : "") + ". Ouvrir mon parcours.");
      el.hidden = false;
    }).catch(function () { el.hidden = true; });
  }
  /* ================================================================ v2.10 : glisser au doigt entre les cinq onglets.
     La page suit le pouce, l'onglet voisin apparaît dessous ; le changement se décide à la distance ou à la vitesse, sinon retour élastique.
     Les bords de l'écran restent au geste « retour » du téléphone ; les zones qui défilent déjà horizontalement sont exclues. */
  var TABCACHE = {}, preT = null;
  function routeFor(h) { var p = h.replace(/^#/, "") || "/"; for (var i = 0; i < routes.length; i++) if (routes[i][0].exec(p)) return routes[i][1]; return null; }
  function idlePrerender(h) {
    clearTimeout(preT);
    preT = setTimeout(function () {
      var i = tabIdx(h);
      [TABS[i - 1], TABS[i + 1]].forEach(function (t) {
        if (!t || TABCACHE[t[0]] || kidLocked()) return;
        var fn = routeFor(t[0]); if (!fn) return;
        var T0 = TABCACHE, go = function () { if (T0 !== TABCACHE) return; try { Promise.resolve(fn([], {})).then(function (v) { if (v && v.html && T0 === TABCACHE && !T0[t[0]]) T0[t[0]] = v.html; }).catch(function () {}); } catch (e) {} };
        if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 3000 }); else go();
      });
    }, 1200);
  }
  (function swipeTabs() {
    /* v2.14 : touch-action: pan-y sur #main réserve déjà l'horizontale à ce geste ; l'écoute passive laisse la verticale partir sans attendre le script.
       Safari peut encore faire glisser la page en diagonale : l'écoute y reste active. */
    var IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var on = false, lock = null, sx = 0, sy = 0, dx = 0, W = 0, i0 = -1, side = 0, peek = null, main = null, pts = [], busy = false;
    function scrollsX(n) {
      for (; n && n.id !== "main"; n = n.parentElement) {
        if (n.scrollWidth > n.clientWidth + 2) { var ox = getComputedStyle(n).overflowX; if (ox === "auto" || ox === "scroll") return true; }
      }
      return false;
    }
    function eligible(e) {
      if (busy || innerWidth >= 900 || e.touches.length !== 1) return false;
      if (document.body.classList.contains("seuil-on") || document.getElementById("mwrap") || document.getElementById("nurAsk")) return false;
      var tb = $("#tabs"); if (!tb || tb.hidden || kidLocked() || !isTabRoot(curH())) return false;
      var x = e.touches[0].clientX; if (x < 24 || x > innerWidth - 24) return false;
      var t = e.target; if (!t || !t.closest || !t.closest("#main")) return false;
      if (t.closest("input,textarea,select,[contenteditable],[data-noswipe],audio,video")) return false;
      return !scrollsX(t);
    }
    function sens() { return document.documentElement.dir === "rtl" ? -1 : 1; }
    function preview(dir) {
      if (peek) { peek.remove(); peek = null; }
      side = dir; var t = TABS[i0 + dir]; if (!t) return;
      var html = TABCACHE[t[0]]; if (html == null) return;
      peek = document.createElement("div"); peek.id = "main"; peek.className = "peek"; peek.setAttribute("aria-hidden", "true"); peek.inert = true;
      peek.innerHTML = html; $$("[id]", peek).forEach(function (n) { n.removeAttribute("id"); });
      peek.style.top = main.offsetTop + "px"; peek.style.height = main.offsetHeight + "px";
      main.parentNode.insertBefore(peek, main.nextSibling);
      i18n(peek); peek.scrollTop = NAV.mem[t[0]] || 0;
    }
    function move(x) {
      var nb = TABS[i0 + side], d = nb ? x : x * .22;
      main.style.transform = "translate3d(" + d + "px,0,0)";
      if (peek) peek.style.transform = "translate3d(" + (d + (side > 0 ? W : -W) * sens()) + "px,0,0)";
    }
    function begin() {
      main = $("#main"); W = innerWidth; i0 = tabIdx(curH());
      TABCACHE[curH()] = main.innerHTML;
      main.classList.remove("fromL", "fromR", "fromB", "fromP", "fromQ");
      main.style.transition = "none"; main.style.willChange = "transform"; document.documentElement.classList.add("swiping");
    }
    function reset() {
      if (peek) { peek.remove(); peek = null; }
      if (main) { main.style.transform = ""; main.style.transition = ""; main.style.willChange = ""; }
      document.documentElement.classList.remove("swiping"); busy = false; lock = null; on = false;
    }
    function finish() {
      var now = performance.now(), old = pts.filter(function (p) { return now - p[1] < 110; })[0] || pts[0] || [dx, now], dt = Math.max(16, now - old[1]);
      var v = (dx - old[0]) / dt, nb = TABS[i0 + side], go = !!nb && (Math.abs(dx) > W * .3 || (Math.abs(v) > .3 && v * dx > 0 && Math.abs(dx) > 24)) && (dx < 0) === (side * sens() > 0);
      var end = go ? (side > 0 ? -W : W) * sens() : 0, rest = Math.abs(end - (nb ? dx : dx * .22));
      var dur = reduced() ? 0 : Math.round(go ? Math.min(320, Math.max(150, rest / Math.max(Math.abs(v), 1.3))) : 240);
      busy = true;
      var ease = "transform " + dur + "ms cubic-bezier(.2,.8,.2,1)";
      main.style.transition = ease; if (peek) peek.style.transition = ease;
      requestAnimationFrame(function () {
        main.style.transform = "translate3d(" + end + "px,0,0)";
        if (peek) peek.style.transform = "translate3d(" + (end + (side > 0 ? W : -W) * sens()) + "px,0,0)";
      });
      setTimeout(function () {
        if (!go) { reset(); return; }
        if (navigator.vibrate) try { navigator.vibrate(6); } catch (e) {}
        var pk = peek; peek = null;
        main.style.visibility = "hidden";
        NAV.still = true;
        NAV.after.push(function () {
          main.style.visibility = ""; reset();
          requestAnimationFrame(function () { requestAnimationFrame(function () { if (pk) pk.remove(); }); });
        });
        navTab(nb[0]);
      }, dur + 30);
    }
    document.addEventListener("touchstart", function (e) {
      if (!eligible(e)) { on = false; return; }
      on = true; lock = null; dx = 0; sx = e.touches[0].clientX; sy = e.touches[0].clientY; pts = [[0, performance.now()]];
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (!on) return;
      var x = e.touches[0].clientX - sx, y = e.touches[0].clientY - sy;
      if (lock === null) {
        if (Math.abs(x) < 10 && Math.abs(y) < 10) return;
        if (Math.abs(x) > Math.abs(y) * 1.2) { lock = "x"; begin(); } else { on = false; return; }
      }
      if (IOS && e.cancelable) e.preventDefault();
      dx = x; var dir = (dx < 0 ? 1 : -1) * sens(); if (dir !== side || (!peek && TABS[i0 + dir] && TABCACHE[TABS[i0 + dir][0]] != null)) preview(dir);
      pts.push([dx, performance.now()]); if (pts.length > 8) pts.shift();
      move(dx);
    }, { passive: !IOS });
    function end() { if (!on) return; on = false; if (lock === "x") finish(); lock = null; }
    document.addEventListener("touchend", end, { passive: true });
    document.addEventListener("touchcancel", function () { if (on && lock === "x") { dx = 0; finish(); } on = false; lock = null; }, { passive: true });
  })();
  var ARC = (function () {
    var R = 860, cx = 240, cy = R + 22, d = "";
    for (var a = -64; a <= 64; a++) { var t = a * .25 * Math.PI / 180, l = a % 4 ? 5 : 10; d += "M" + (cx + Math.sin(t) * (R - 1)).toFixed(1) + " " + (cy - Math.cos(t) * (R - 1)).toFixed(1) + "L" + (cx + Math.sin(t) * (R - l)).toFixed(1) + " " + (cy - Math.cos(t) * (R - l)).toFixed(1); }
    return '<svg class="arc" viewBox="0 0 480 200" aria-hidden="true"><circle class="rim" cx="' + cx + '" cy="' + cy + '" r="' + R + '"/><path class="ln" d="' + d + '"/><path class="st" d="' + octo(cx, 31, 28) + '"/><path class="st2" d="' + octo(cx, 31, 12.5) + '"/></svg>';
  })();
  function drawTabs(active) {
    $("#tabs").classList.toggle("athome", active === "#/");
    $("#tabs").innerHTML = ARC + TABS.map(function (t) { var h = t[0] === "#/"; return '<a href="' + t[0] + '"' + (h ? ' class="home" aria-label="Accueil"' : '') + (t[0] === active ? ' aria-current="page"' : "") + '><span class="g" aria-hidden="true">' + ic(t[2], 22) + '</span>' + t[1] + '</a>'; }).join("");
    $$("#tabs a").forEach(function (a) { a.onclick = function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); navTab(a.getAttribute("href")); }; });
  }
  /* ================================================================ v2.10 : historique juste (la flèche Retour et le geste du téléphone font la même chose),
     sens de navigation pour les transitions, mémoire de la position de chaque page */
  var NAV = { idx: 0, stack: [], replacing: false, mem: {}, still: false, after: [] };
  try { var nav0 = JSON.parse(sessionStorage.getItem("nur:nav") || "null"); if (nav0 && nav0.stack) { NAV.stack = nav0.stack; NAV.mem = nav0.mem || {}; } } catch (e) {}
  function curH() { var h = location.hash; return !h || h === "#" ? "#/" : h; }
  function isTabRoot(h) { return TABS.some(function (t) { return t[0] === h; }); }
  function tabIdx(h) { return TABS.map(function (t) { return t[0]; }).indexOf(h); }
  function navSave() { try { sessionStorage.setItem("nur:nav", JSON.stringify({ stack: NAV.stack.slice(0, NAV.idx + 1), mem: NAV.mem })); } catch (e) {} }
  /* Situe la page affichée dans l'historique et en déduit le sens : avant, arrière, remplacement ou simple rafraîchissement. */
  function navSync(first) {
    var h = curH(), st = history.state, prev = NAV.idx, idx, kind;
    if (st && typeof st.nurIdx === "number") idx = st.nurIdx;
    else if (first) { idx = 0; NAV.stack = []; }
    else idx = NAV.replacing ? prev : prev + 1;
    NAV.replacing = false;
    if (!st || st.nurIdx !== idx) try { history.replaceState({ nurIdx: idx }, ""); } catch (e) {}
    if (first) kind = "first";
    else if (idx < prev) kind = "back";
    else if (idx > prev) kind = "fwd";
    else kind = NAV.stack[idx] === h ? "same" : "replace";
    if (kind === "fwd" && (!st || typeof st.nurIdx !== "number")) NAV.stack.length = idx;
    NAV.stack[idx] = h; NAV.idx = idx; navSave();
    return kind;
  }
  function navReplace(h) { if (curH() === h) { render(); return; } NAV.replacing = true; location.replace(h); }
  /* Flèche Retour : on remonte jusqu'à la page parente si elle est dans l'historique, sinon on revient d'où l'on vient ;
     à défaut d'historique (lien ouvert directement), on remplace la page courante par la page parente. */
  function navBack(target) {
    for (var j = NAV.idx - 1; j >= 0; j--) if (NAV.stack[j] === target) { history.go(j - NAV.idx); return; }
    if (NAV.idx > 0 && NAV.stack[NAV.idx - 1]) { history.back(); return; }
    navReplace(target);
  }
  /* Onglets : comme une application, l'historique ne garde que le Quotidien et l'onglet ouvert ; retoucher l'onglet courant remonte en haut. */
  function navTab(h) {
    var cur = curH();
    if (h === cur) { pageTop(); return; }
    if (!isTabRoot(cur)) { location.hash = h; return; }
    if (h === "#/" && NAV.idx > 0 && NAV.stack[NAV.idx - 1] === "#/") { history.back(); return; }
    if (cur === "#/") location.hash = h; else navReplace(h);
  }
  function anim(kind, from, to) {
    var a = tabIdx(from), b = tabIdx(to);
    if (kind === "same" || kind === "first") return "none";
    if (a >= 0 && b >= 0 && a !== b) return (b > a) === (document.documentElement.dir !== "rtl") ? "tabR" : "tabL";
    if (kind === "fwd") return b >= 0 ? "fade" : "push";
    if (kind === "back") return "pop";
    return "fade";
  }
  var VT = typeof document.startViewTransition === "function";
  function reduced() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  var rendering = 0, prevHash = null;
  function render() {
    var first = prevHash === null, kind = navSync(first), from = prevHash, to = curH();
    var token = ++rendering, keepScroll = kind === "same", y0 = $("#main").scrollTop;
    if (from && kind !== "same") { NAV.mem[from] = y0; navSave(); }
    prevHash = location.hash;
    cleanups.splice(0).forEach(function (f) { try { f(); } catch (e) {} });
    var mv = anim(kind, from, to), still = NAV.still; NAV.still = false;
    var restore = (kind === "back" || mv === "tabR" || mv === "tabL") && NAV.mem[to] != null ? NAV.mem[to] : null;
    if (kind === "fwd" && !isTabRoot(to)) delete NAV.mem[to];
    var raw = location.hash.replace(/^#/, "") || "/", qi = raw.indexOf("?"), path = qi >= 0 ? raw.slice(0, qi) : raw, params = {};
    if (qi >= 0) raw.slice(qi + 1).split("&").forEach(function (kv) { var p = kv.split("="); params[p[0]] = decodeURIComponent(p[1] || ""); });
    if (!STORE.onboarded && path.indexOf("/bienvenue") !== 0 && path !== "/carte" && path !== "/transfert") { try { if (path !== "/") sessionStorage.setItem("nur:next", location.hash); } catch (e) {} navReplace("#/bienvenue"); return; }
    if (/^\/enfant(\/|$)/.test(path)) { if (STORE.pin && !isChild()) kidZone(true); }
    else if (kidZone()) {
      if (!STORE.pin || isChild()) kidZone(false);
      else {
        var voulu = curH(); navReplace("#/enfant");
        askPin("Code parental").then(function (ok) { if (ok) { kidZone(false); location.hash = voulu; } });
        return;
      }
    }
    if (!/^\/(reglages|profils|transfert)/.test(path)) parentOK = 0; // rendre le téléphone à l'enfant referme aussitôt les pages de l'adulte
    var found = null;
    if (kidLocked() && path !== "/profils" && path !== "/profils/nouveau") found = [kidLockView, []];
    else for (var i = 0; i < routes.length; i++) { var m = routes[i][0].exec(path); if (m) { found = [routes[i][1], m]; break; } }
    if (!found) { found = [function () { return { title: "NÛR", html: '<p>Page introuvable. <a href="#/">Retour à l\'accueil</a></p>' }; }, []]; }
    loadDict().then(function () { return found[0](found[1], params); }).then(function (v) {
      if (token !== rendering) return;
      var useVT = VT && !still && !reduced() && mv !== "none" && document.visibilityState === "visible";
      function apply() {
      var main = $("#main"); if (from && isTabRoot(from) && kind !== "same") TABCACHE[from] = main.innerHTML;
      main.innerHTML = v.html;
      document.title = (v.title && v.title !== "NÛR" ? tr(v.title) + " — " : "") + "NÛR";
      $("#title").innerHTML = v.title === "NÛR" ? 'NÛR <span class="ar" aria-hidden="true">نور</span>' : esc(v.title);
      var back = $("#back"); back.hidden = !v.back; back.onclick = function () {
        if (v.kid && STORE.pin) { askPin("Code parental").then(function (ok) { if (ok) navBack(v.back); }); }
        else if (v.title === "Espace enfant" && STORE.pin) { askPin("Code parental").then(function (ok) { if (ok) { kidZone(false); navBack(v.back); } }); }
        else navBack(v.back);
      };
      drawTabs(v.tab === undefined ? null : v.tab); drawPts(!!v.bare); barFromTop();
      $("#tabs").hidden = !!v.bare; document.body.classList.toggle("enfant", isChild()); document.body.dataset.r = v.tab || ""; document.body.dataset.moment = moment0(); momBar(); momLine(); document.body.classList.toggle("home", v.tab === "#/" && v.title === "NÛR"); var pp = prof(); document.body.dataset.prof = pp && pp.type ? pp.type : "adulte";
      var h20 = $("h2", main); if (h20 && h20.parentNode === main && h20.textContent.trim() === v.title) h20.remove(); /* l'en-tête porte déjà ce titre */
      if (v.bind) v.bind(main);
      $("#title").textContent = v.title === "NÛR" ? "NÛR" : tr(v.title || ""); if (v.title === "NÛR") $("#title").innerHTML = 'NÛR <span class="ar" aria-hidden="true">نور</span>';
      sayBtn(); i18n(main); i18n($("#tabs")); i18n(document.querySelector(".skip")); setTimeout(function () { i18n($("#top")); }, 60);
      main.classList.remove("fromL", "fromR", "fromB", "fromP", "fromQ");
      var calm = still || useVT || mv === "none";
      if (!calm) { void main.offsetWidth; main.classList.add({ tabR: "fromR", tabL: "fromL", push: "fromP", pop: "fromQ" }[mv] || "fromB"); }
      window.__nurTab = tabIdx(v.tab);
      if (!keepScroll && !params.a) $("#main").scrollTop = 0;
      var place = function () {
        var y = keepScroll ? y0 : restore, vs = NAV.verse; NAV.verse = null;
        if (vs) showVerse(vs);
        else if (y != null) { while (LOTS && y > main.scrollHeight - main.clientHeight && LOTS.fill()) { /* la page doit atteindre la position à retrouver */ } main.scrollTop = y; }
        else if (NAV.goto) showVerse(NAV.goto);
        NAV.goto = null;
        if (calm) { $$("#main > *").forEach(function (el) { el.style.animation = "none"; }); }
      };
      if (document.fonts && document.fonts.status !== "loaded") setTimeout(function () { fitPage(); place(); }, 60);
      else { fitPage(); place(); }
      main.focus({ preventScroll: true });
      NAV.after.splice(0).forEach(function (f) { try { f(); } catch (e) {} });
      if (isTabRoot(to)) idlePrerender(to);
      }
      if (useVT) {
        var oldTop = $("#main").getBoundingClientRect().top;
        NAV.after.push(function () { document.documentElement.style.setProperty("--vtdy", Math.round(oldTop - $("#main").getBoundingClientRect().top) + "px"); });
        document.documentElement.dataset.vt = mv;
        try { var t = document.startViewTransition(apply); t.finished.finally(function () { delete document.documentElement.dataset.vt; }); }
        catch (e) { delete document.documentElement.dataset.vt; apply(); }
      } else apply();
    }).catch(function (e) {
      if (token !== rendering) return;
      $("#main").innerHTML = '<div class="callout warn">Impossible de charger le contenu (' + esc(e && e.message || "erreur") + '). Vérifie la connexion pour le premier chargement, puis <a href="#/" id="rld2">réessaie</a>.</div>'; var r2 = $("#rld2"); if (r2) r2.onclick = function (ev) { ev.preventDefault(); location.reload(); };
    });
  }
  window.addEventListener("hashchange", render);
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-say]"); if (b) sayLetter(+b.dataset.say); });

  var NIGHTQ = matchMedia("(prefers-color-scheme: dark)");
  if (NIGHTQ.addEventListener) NIGHTQ.addEventListener("change", function () { if (S.settings.theme === "auto") { applyTheme(); barFromTop(); } });
  function applyTheme() { var th = S.settings.theme; if (!th || th === "auto") th = NIGHTQ.matches ? "dark" : "light"; var d = document.documentElement; d.setAttribute("data-theme", th); d.classList.toggle("nuit", th === "dark" || th === "contrast"); var fs = S.settings.fs || 1; d.style.setProperty("--fs", fs); d.style.setProperty("--ui", Math.min(1.2, Math.max(1, fs))); fitPage(); }
  var notifTimers = [];
  function notify(title, body, tag) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    var o = { body: tr(body), icon: "icon-192.png", badge: "icon-192.png", tag: tag || "nur", renotify: true, lang: UIL(), dir: LANG() === "ar" ? "rtl" : "ltr", data: { url: location.pathname + "#/priere" } };
    var fall = function () { try { new Notification(title, o); } catch (e) {} };
    if ("serviceWorker" in navigator && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.showNotification) r.showNotification(title, o).catch(fall); else fall(); }).catch(fall);
    else fall();
  }
  function scheduleNotifs() {
    notifTimers.forEach(clearTimeout); notifTimers = [];
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    var RP = S.settings.rappels || {};
    if (RP.routine || RP.verset) {
      var Lr = loc(), tn = ymd(Date.now(), Lr.tz), nine = Date.UTC(tn.y, tn.m - 1, tn.d, 9) - (new Date(new Date().toLocaleString("en-US", { timeZone: Lr.tz })) - new Date(new Date().toLocaleString("en-US", { timeZone: "UTC" }))), dl = nine - Date.now();
      if (dl < 0) dl += 864e5;
      notifTimers.push(setTimeout(function () { notify("NÛR", RP.routine ? "Tes objectifs du jour t'attendent." : "Ton verset du jour t'attend.", "nur-jour"); }, dl));
    }
    if (!S.settings.notif) return;
    var L = loc(), now = Date.now(), t0 = ymd(now, L.tz);
    if (S.settings.rappels && S.settings.rappels.vendredi) [0, 1, 2, 3, 4, 5, 6].forEach(function (off) {
      var o = addDays(t0, off); if (new Date(Date.UTC(o.y, o.m - 1, o.d)).getUTCDay() !== 5) return;
      var dd = timesFor(L, o).dhuhr - 3600e3 - now;
      if (dd > 0 && dd < 7 * 864e5 && dd < 2147483000) notifTimers.push(setTimeout(function () { notify("NÛR — Djoumouʿa", "Djoumouʿa aujourd'hui : grand lavage recommandé et lecture de la sourate Al-Kahf.", "nur-djoumoua"); }, dd));
    });
    [-1, 0, 1].forEach(function (off) {
      var T = timesFor(L, addDays(t0, off));
      ORDER.forEach(function (p) {
        if (S.settings.alerts && S.settings.alerts[p[0]] === false) return;
        var d = T[p[0]] - now;
        if (d > 0 && d < 36 * 3600e3) notifTimers.push(setTimeout(function () {
          notify("NÛR — " + p[1], "C'est l'heure de la prière.", "nur-" + p[0]);
        }, d));
      });
    });
  }
  function showUpdate() {
    if (document.getElementById("upd")) return;
    var u = document.createElement("div"); u.id = "upd"; u.setAttribute("role", "status");
    u.innerHTML = '<span>Nouvelle version de NÛR prête.</span><button type="button" class="btn" id="updGo">Ouvrir</button><button type="button" class="iconbtn" id="updX" aria-label="Plus tard">&#215;</button>';
    document.body.appendChild(u); i18n(u);
    $("#updGo", u).onclick = function () { location.reload(); };
    $("#updX", u).onclick = function () { u.remove(); };
  }
  /* v2.11 : la barre d'état du téléphone prend la couleur de l'en-tête (ou de l'écran d'accueil) */
  function setBar(c) { var m = document.querySelector('meta[name="theme-color"]'); if (m && c && m.content !== c) m.content = c; }
  var barCx = null;
  function hexOf(c) {
    try { barCx = barCx || document.createElement("canvas").getContext("2d", { willReadFrequently: true }); barCx.clearRect(0, 0, 1, 1); barCx.fillStyle = "#fff"; barCx.fillRect(0, 0, 1, 1); barCx.fillStyle = c; barCx.fillRect(0, 0, 1, 1);
      var d = barCx.getImageData(0, 0, 1, 1).data; return "#" + [d[0], d[1], d[2]].map(function (x) { return x.toString(16).padStart(2, "0"); }).join(""); } catch (e) { return null; }
  }
  function barFromTop() { if (document.body.classList.contains("seuil-on")) return; var t = $("#top"); if (t) setBar(hexOf(getComputedStyle(t).backgroundColor)); }
  function netState() { var n = $("#net"); n.textContent = navigator.onLine ? "" : "Hors ligne"; }
  window.addEventListener("online", netState); window.addEventListener("offline", netState);

  if (!STORE.onboarded) autoLang(); // avant le premier affichage : sinon l'écran d'accueil reste en partie en français
  applyLang(); applyTheme(); netState(); startMO(); seuilBoot(); render(); setTimeout(prefetchLang, 4000); scheduleNotifs();
  /* v2.12 : à l'ancienne adresse, l'invitation à partir n'apparaît que si la nouvelle sait recevoir la progression */
  if (TF.old && STORE.onboarded) TF.ready().then(function (ok) { tfReady = ok; if (ok && curH() === "#/") render(); });
  setTimeout(autoLocate, 1500);
  window.addEventListener("storage", function (e) { if (e.key === KEY2 || e.key === null) syncStore(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { syncStore(); autoLocate(); scheduleNotifs(); } });
  setInterval(function () {
    if (STORE.active && document.visibilityState !== "hidden") { S.temps = (S.temps || 0) + 60; save(); }
    if (location.hash === "" || location.hash === "#/") homeTick(); else if (location.hash === "#/tafsir") tafTick();
  }, 60000);
  /* v2.20.2 : temps d'écran compté toutes les dix secondes : rouvrir l'application avant la fin de la minute ne l'efface plus */
  setInterval(function () {
    if (!STORE.active || !isChild() || document.visibilityState === "hidden") return;
    kidUsed(); S.kidDay.s += 10; save(); if (kidLocked() && !document.getElementById("kunl") && location.hash.indexOf("#/profils") !== 0) render();
  }, 10000);
  if (!window.__NUR_COPIE && "serviceWorker" in navigator && location.protocol !== "file:") {
    /* v2.11 : une nouvelle version ne recharge plus l'application sous le doigt ; un bandeau propose de l'ouvrir.
       v2.20.5 : seulement si la version installée et prête n'est pas déjà celle de la page. */
    navigator.serviceWorker.addEventListener("controllerchange", function () { var c = navigator.serviceWorker.controller; if (c) c.postMessage("nur-version"); });
    navigator.serviceWorker.addEventListener("message", function (e) { if (e.data && e.data.type === "nur-version" && e.data.version !== "nur-v" + VERSION) showUpdate(); });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      reg.update();
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") reg.update(); });
    }).catch(function () {});
  }
  /* v2.3 : données protégées contre l'effacement automatique du navigateur */
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(function (ok) { if (!ok && STORE.onboarded) navigator.storage.persist(); }); } catch (e) {}
  /* v2.3 : un incident inattendu ne laisse jamais un écran vide */
  window.addEventListener("error", function (e) { try { var m = $("#main"); if (m && !m.children.length) { m.innerHTML = '<div class="card"><strong>Un incident est survenu</strong><p>Recharge l\'application. Tes données sont conservées sur ton appareil.</p><button class="btn" id="rld">Recharger</button></div>'; i18n(m); $("#rld", m).onclick = function () { location.reload(); }; } } catch (x) {} });
  try { var vk = new Date().toISOString().slice(0, 10); if (STORE.lastVisit !== vk) { STORE.lastVisit = vk; STORE.visits = (STORE.visits || 0) + 1; save(); } } catch (e) {}
  /* v2.6 : compteur de présence anonyme, seulement s'il est activé dans config.json */
  setTimeout(function () { loadOpt().then(function (opt) { var c = opt.conf && opt.conf.presence; if (!c || !c.url || !c.key || !window.NurPresence || !STORE.onboarded) return; NurPresence.start(c, "app", function () {}); NurPresence.installs(c, true); }).catch(function () {}); }, 3000);
  window.__NUR__ = { render: render, state: function () { return S; }, store: function () { return STORE; } };
})();
