/* NÛR — ce qui doit durer (v2.22) : le merci qui revient, le carnet de transmission, NÛR sur papier, la copie qui dure.
   Module chargé avant app.js, qui l'appelle une fois avec ses outils (N). Aucun texte religieux n'est ajouté ici :
   les versets, leur phonétique et leur traduction viennent des fichiers de l'application. */
window.NurDurer = function (N) {
  "use strict";
  var esc = N.esc, tr = N.tr, $ = N.$, $$ = N.$$;
  function S() { return N.S(); }
  function civil(k) { var a = k.split("-"); return { y: +a[0], m: +a[1], d: +a[2] }; }
  var FJ = null, FL = ""; // créer un format de date est lent : un seul par langue
  function jour(o) { if (!FJ || FL !== N.UIL()) { FL = N.UIL(); FJ = new Intl.DateTimeFormat(FL, { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }); } return FJ.format(new Date(Date.UTC(o.y, o.m - 1, o.d, 12))); }
  function dates(k) { var o = civil(k), h = N.hijriOf(o); return jour(o) + (h ? " · " + h : ""); }
  function base() { return N.ymd(Date.now(), N.loc().tz); }
  function icone(href, n, t) { return '<a class="gico" href="' + href + '"><span>' + N.ic(n, 26) + '</span><b>' + t + '</b></a>'; }
  /* vrai dans la copie en un seul fichier (voir copie()) */
  var COPIE = !!window.__NUR_COPIE;

  /* ---------------------------------------------------------------- 1. le merci qui revient */
  /* Gratitudes du même jour du calendrier musulman, une ou plusieurs années plus tôt. Un 30 revient le 29 quand le mois n'a que 29 jours. */
  function merci() {
    var b = base(), h = N.hNum(b), fin = h.d === 29 && N.hNum(N.addDays(b, 1)).d === 1, par = {};
    S().gratitudes.forEach(function (x) {
      if (!x || typeof x !== "object" || !/^\d{4}-\d\d-\d\d$/.test(x.d)) return;
      var g = N.hNum(civil(x.d)), n = h.y - g.y;
      if (n > 0 && g.m === h.m && (g.d === h.d || (fin && g.d === 30))) (par[n] = par[n] || []).push(N.txtDe(x));
    });
    return Object.keys(par).map(Number).sort(function (a, b2) { return a - b2; }).map(function (n) { return { n: n, t: par[n] }; });
  }
  function depuis(n) { return n === 1 ? "Il y a un an, tu remerciais Dieu pour :" : "Il y a " + n + " ans, tu remerciais Dieu pour :"; }
  /* accueil : une seule ligne, le plus récent ; la page Aimer les montre tous */
  function merciJour() { var M = merci(); return M.length ? { k: depuis(M[0].n), t: M[0].t[0] } : null; }
  function merciHTML() {
    var M = merci(); if (!M.length) return "";
    return '<a class="card plain-link gold durm" href="#/aimer"><strong>Le merci qui revient</strong>' + M.slice(0, 3).map(function (x) {
      return '<div class="muted small">' + depuis(x.n) + '</div>' +
        x.t.slice(0, 3).map(function (t) { return '<div class="durt" data-noi18n dir="auto">' + esc(t) + '</div>'; }).join("");
    }).join("") + '</a>';
  }
  function dateDe(x) { return x && typeof x === "object" && /^\d{4}-\d\d-\d\d$/.test(x.d) ? '<div class="muted small" data-noi18n>' + esc(dates(x.d)) + '</div>' : ""; }

  /* ---------------------------------------------------------------- feuilles à imprimer ou à garder */
  function b64(buf) { var u = new Uint8Array(buf), s = ""; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
  function lire(f) { return fetch(f).then(function (r) { if (!r.ok) throw new Error(f); return r; }); }
  var FEUILLE = null;
  function styleFeuille() { return FEUILLE ? Promise.resolve(FEUILLE) : lire("feuille.css").then(function (r) { return r.text(); }).then(function (t) { FEUILLE = t; return t; }); }
  function traduite(html) { var d = document.createElement("div"); d.innerHTML = html; document.body.appendChild(d); d.hidden = true; N.i18n(d); d.remove(); d.hidden = false; return d.innerHTML; }
  function imprimer(html) {
    return styleFeuille().then(function (css) {
      var v = document.getElementById("feuille"); if (v) v.remove();
      v = document.createElement("div"); v.id = "feuille"; v.className = "feuille"; v.setAttribute("data-noi18n", "");
      v.innerHTML = "<style>" + css + "</style>" + traduite(html); document.body.appendChild(v);
      return (document.fonts && document.fonts.load ? document.fonts.load('20px "KFGQPC Warsh"', "بسم") : Promise.resolve()).catch(function () {}).then(function () {
        document.documentElement.classList.add("imprime");
        /* sur Android, l'aperçu se compose après le retour de print() : la feuille reste en place jusqu'au changement de page */
        function fin() { document.documentElement.classList.remove("imprime"); window.removeEventListener("hashchange", fin); }
        window.addEventListener("hashchange", fin);
        if (typeof window.print !== "function") { fin(); throw new Error("print"); }
        window.print();
      });
    }).catch(function () { N.toast("L'impression n'est pas possible ici. Garde la page en fichier, puis imprime-la depuis un ordinateur."); });
  }
  /* page autonome : elle s'ouvre dans n'importe quel navigateur, sans NÛR et sans internet */
  function garder(nom, titre, html) {
    return Promise.all([styleFeuille(), lire("KFGQPC-Warsh-Uthmanic.ttf").then(function (r) { return r.arrayBuffer(); })]).then(function (a) {
      var l = document.documentElement;
      N.download(nom, '<!DOCTYPE html>\n<html lang="' + esc(l.lang) + '" dir="' + esc(l.dir || "ltr") + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(titre) + '</title>\n<style>\n@font-face { font-family: "KFGQPC Warsh"; src: url("data:font/ttf;base64,' + b64(a[1]) + '") format("truetype"); }\n' + a[0] + '\n</style>\n</head>\n<body>\n<div class="feuille">' + traduite(html) + '</div>\n</body>\n</html>\n', "text/html");
      N.toast("Fichier enregistré sur ton appareil.");
    }).catch(function () { N.toast("Le fichier n'a pas pu être préparé. Réessaie une fois connecté."); });
  }
  function boutons(id) { return '<div class="row durb"><button class="btn" id="' + id + 'p">Imprimer</button><button class="btn alt" id="' + id + 'g">Garder en fichier</button></div>'; }
  function versetHTML(q, sn, a, avecRef) {
    var s = q.byN[sn], v = s && s.v.filter(function (x) { return x[0] === a; })[0]; if (!v) return "";
    var ph = N.phonOf(sn, a, q), f = N.frOf(sn, a, q), l = N.frLect(sn, a, f);
    return '<div class="fv"><p class="far" lang="ar" dir="rtl">' + esc(v[1]) + '</p>' + (ph ? '<p class="fph" data-noi18n>' + esc(N.ph(ph)) + '</p>' : '') +
      (f ? '<p class="ffr" data-noi18n>' + esc(f) + '</p>' : '') + (l ? '<p class="flect" lang="fr" data-noi18n>' + esc(l) + '</p>' : '') + (avecRef ? '<p class="fref" data-noi18n>' + esc(tr(s.fr) + " · " + sn + ", " + a) + ' (Warsh)</p>' : '') + '</div>';
  }

  /* ---------------------------------------------------------------- 2. le carnet de transmission */
  /* S.carnet : [{ id, pour, de, s: sourate, a: verset (Warsh), inv: invocation, mots, d: jour }] */
  function carnet() { if (!Array.isArray(S().carnet)) S().carnet = []; return S().carnet; }
  function vide(c) { return !(c.pour || c.de || c.inv || c.mots || c.s); }
  function pageHTML(c, q) {
    function bloc(t, x) { return x ? '<section><h2>' + t + '</h2><p class="flib" data-noi18n dir="auto">' + esc(x) + '</p></section>' : ''; }
    return '<article class="fpage"><header><p class="fnur" data-noi18n>NÛR · <span lang="ar">نور</span></p>' + (c.pour ? '<h1><span>Pour</span> <span data-noi18n dir="auto">' + esc(c.pour) + '</span></h1>' : '') + '</header>' +
      (c.s ? '<section><h2>Le verset que je te confie</h2>' + versetHTML(q, c.s, c.a, true) + '</section>' : '') +
      bloc("Mon invocation pour toi", c.inv) + bloc("Mes mots", c.mots) +
      '<footer>' + (c.de ? '<p class="fde" data-noi18n dir="auto">' + esc(c.de) + '</p>' : '') + '<p class="fdate" data-noi18n>' + esc(dates(c.d)) + '</p>' + (c.s ? '<p class="fsrc" data-noi18n>' + esc(N.noteFr()) + '</p>' : '') + '</footer></article>';
  }
  function reserve() { return { title: "Mon carnet", html: '<div class="card"><p>Cette page s\'ouvre dans le profil d\'un adulte.</p></div>', back: "#/aimer", tab: "#/aimer" }; }
  N.route(/^\/transmettre$/, function () {
    if (N.isChild()) return reserve();
    return Promise.all([N.loadQ(), N.loadOpt()]).then(function (res) {
      var q = res[0], C = carnet().filter(function (c) { return !vide(c); });
      var html = '<h2>Carnet de transmission</h2><p>Choisis un verset, écris une invocation et quelques mots pour quelqu\'un que tu aimes. Il pourra les lire dans longtemps, même sans NÛR.</p><p><a class="btn" href="#/transmettre/page?i=neuf">Écrire une page</a></p>' +
        C.slice().reverse().map(function (c) {
          return '<a class="card plain-link hcard" href="#/transmettre/page?i=' + c.id + '"><span class="oi">' + N.ic("mail", 22) + '</span><div><strong' + (c.pour ? ' data-noi18n dir="auto">' + esc(c.pour) : '>Page sans nom') + '</strong><div class="muted small" data-noi18n>' + (c.s ? esc(tr(q.byN[c.s].fr) + " " + c.s + ", " + c.a) + " · " : "") + esc(jour(civil(c.d))) + '</div></div></a>';
        }).join("") +
        (C.length ? '<div class="card"><strong>Tout le carnet</strong><p>Le fichier s\'ouvre dans n\'importe quel navigateur. Donne-le, imprime-le, ou garde-le avec tes papiers de famille.</p>' + boutons("ct") + '</div>' : '') +
        '<p class="muted small">Ces pages restent sur ton appareil. NÛR ne les envoie à personne. Elles sont comprises dans l\'export de tes données.</p>';
      return { title: "Mon carnet", html: html, back: "#/aimer", tab: "#/aimer", bind: function (r) {
        function tout() { return C.map(function (c) { return pageHTML(c, q); }).join(""); }
        if ($("#ctp", r)) { $("#ctp", r).onclick = function () { imprimer(tout()); }; $("#ctg", r).onclick = function () { garder("nur-carnet-" + N.dayKey(base()) + ".html", tr("Carnet de transmission"), tout()); }; }
      } };
    });
  });
  N.route(/^\/transmettre\/page$/, function (m, params) {
    if (N.isChild()) return reserve();
    return Promise.all([N.loadQ(), N.loadOpt()]).then(function (res) {
      var q = res[0], C = carnet(), c = C.filter(function (x) { return x.id === params.i; })[0], neuf = !c, p = N.prof();
      if (neuf) c = { id: "c" + Date.now().toString(36), pour: "", de: (p && p.nom) || "", s: 0, a: 0, inv: "", mots: "", d: N.dayKey(base()) };
      function champ(id, l, v, ph) { return '<label class="f" for="' + id + '">' + l + '</label><input type="text" id="' + id + '" maxlength="80" dir="auto" value="' + esc(v) + '" placeholder="' + ph + '">'; }
      var html = '<h2>Une page à transmettre</h2><div class="card">' + champ("tpour", "Pour qui ?", c.pour, "Un prénom, « mes petits-enfants »…") +
        '<label class="f" for="tsn">Le verset que tu lui confies</label><div class="row durs"><select id="tsn" data-noi18n><option value="0">' + esc(tr("Aucun verset")) + '</option>' + q.suras.map(function (s) { return '<option value="' + s.n + '"' + (s.n === c.s ? " selected" : "") + '>' + s.n + '. ' + esc(tr(s.fr)) + '</option>'; }).join("") + '</select><select id="tan" data-noi18n aria-label="' + esc(tr("Numéro du verset")) + '"></select></div><div id="tver"></div>' +
        '<label class="f" for="tinv">Ton invocation pour lui, pour elle ou pour eux</label><textarea id="tinv" rows="3" dir="auto" maxlength="4000">' + esc(c.inv) + '</textarea>' +
        '<label class="f" for="tmots">Tes mots</label><textarea id="tmots" rows="6" dir="auto" maxlength="15000" placeholder="Un souvenir, un conseil, ce que tu aimerais qu\'il reste…">' + esc(c.mots) + '</textarea>' +
        champ("tde", "De la part de", c.de, "Ton prénom, « grand-mère »…") + '</div>' +
        '<p class="muted small">Tout s\'enregistre pendant que tu écris.</p>' + boutons("tp") + '<p class="row between"><a class="btn alt" href="#/transmettre">Terminer</a><button class="btn danger" id="tdel">Supprimer cette page</button></p>';
      return { title: "Mon carnet", html: html, back: "#/transmettre", tab: "#/aimer", bind: function (r) {
        var sn = $("#tsn", r), an = $("#tan", r);
        function garde() {
          c.pour = $("#tpour", r).value.trim(); c.de = $("#tde", r).value.trim(); c.inv = $("#tinv", r).value.trim(); c.mots = $("#tmots", r).value.trim(); c.s = +sn.value; c.a = c.s ? +an.value : 0;
          var L = carnet(), i = -1; L.forEach(function (x, j) { if (x.id === c.id) i = j; });
          if (i >= 0) L[i] = c; else if (c.pour || c.inv || c.mots || c.s) L.push(c); else return;
          N.save();
        }
        function versets() { var s = q.byN[+sn.value]; an.hidden = !s; an.innerHTML = s ? s.v.map(function (v) { return '<option value="' + v[0] + '"' + (+sn.value === c.s && v[0] === c.a ? " selected" : "") + '>' + v[0] + '</option>'; }).join("") : ""; }
        function voir() { $("#tver", r).innerHTML = +sn.value ? '<div class="durv">' + versetHTML(q, +sn.value, +an.value, false) + '</div>' : ""; }
        versets(); voir();
        sn.onchange = function () { versets(); voir(); garde(); }; an.onchange = function () { voir(); garde(); };
        ["#tpour", "#tde", "#tinv", "#tmots"].forEach(function (k) { $(k, r).oninput = garde; });
        function pret() { garde(); if (vide(c)) { N.toast("Écris d'abord quelques mots, ou choisis un verset."); return false; } return true; }
        $("#tpp", r).onclick = function () { if (pret()) imprimer(pageHTML(c, q)); };
        $("#tpg", r).onclick = function () { if (pret()) garder("nur-transmission-" + c.d + ".html", tr("Carnet de transmission"), pageHTML(c, q)); };
        $("#tdel", r).onclick = async function () { if (!(await N.askOk(tr("Supprimer cette page ?")))) return; S().carnet = carnet().filter(function (x) { return x.id !== c.id; }); N.save(); location.hash = "#/transmettre"; };
      } };
    });
  });

  /* ---------------------------------------------------------------- 3. NÛR sur papier */
  var COURTES = [1, 103, 108, 110, 112, 113, 114];
  function moisHTML(y, m) {
    var L = N.loc(), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), rows = "", K = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"], wd = new Intl.DateTimeFormat(N.UIL(), { timeZone: "UTC", weekday: "short" });
    for (var d = 1; d <= n; d++) {
      var o = { y: y, m: m, d: d }, T = N.timesFor(L, o), h = N.hNum(o), j = new Date(Date.UTC(y, m - 1, d, 12));
      rows += '<tr' + (j.getUTCDay() === 5 ? ' class="ven"' : '') + '><td>' + esc(wd.format(j)) + ' ' + d + '</td><td>' + (h.d === 1 || d === 1 ? esc(N.hijriOf(o).replace(/\s*\d{4}\s*(H|AH|هـ)$/, "").replace(/^.*年\s*/, "")) : h.d) + '</td>' + K.map(function (k) { return '<td>' + N.fmtT(T[k], L.tz) + '</td>'; }).join("") + '</tr>';
    }
    var t = new Intl.DateTimeFormat(N.UIL(), { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(Date.UTC(y, m - 1, 1, 12)));
    return '<article class="fpage fmois"><header><p class="fnur" data-noi18n>NÛR · <span lang="ar">نور</span></p><h1 data-noi18n>' + esc(t.charAt(0).toUpperCase() + t.slice(1)) + '</h1><p>Heures de prière</p><p class="fde" data-noi18n>' + esc(tr(L.name)) + '</p></header>' +
      '<table><thead><tr><th>Jour</th><th>Hégire</th><th>Fajr</th><th>Chourouq</th><th>Dhuhr</th><th>ʿAsr</th><th>Maghrib</th><th>ʿIshâʾ</th></tr></thead><tbody data-noi18n>' + rows + '</tbody></table>' +
      '<footer><p class="fsrc"><span>Méthode :</span> <span>' + esc(N.methode()) + '</span></p><p class="fsrc">Heures calculées ; elles peuvent différer de celles de ta mosquée. Les dates musulmanes peuvent varier d\'un jour selon l\'observation de la lune.</p></footer></article>';
  }
  function souratesHTML(q) {
    return '<article class="fpage fsour"><header><p class="fnur" data-noi18n>NÛR · <span lang="ar">نور</span></p><h1>Al-Fâtiḥa et six sourates courtes</h1></header>' + COURTES.map(function (n) {
      var s = q.byN[n];
      return '<section class="fs"><h2 data-noi18n>' + n + '. ' + esc(tr(s.fr)) + '</h2>' + '<p class="far fbas" lang="ar" dir="rtl">' + esc(q.basmala) + '</p>' + s.v.map(function (v) { return versetHTML(q, n, v[0], false); }).join("") + '</section>';
    }).join("") + '<footer><p class="fsrc">Texte : complexe du Roi Fahd (KFGQPC), riwaya de Warsh ʿan Nâfiʿ. La phonétique aide à lire ; elle ne remplace pas un enseignant.</p><p class="fsrc" data-noi18n>' + esc(N.noteFr()) + '</p></footer></article>';
  }
  N.route(/^\/papier$/, function () {
    return Promise.all([N.loadQ(), N.loadOpt()]).then(function (res) {
      var q = res[0], b = base(), L = N.loc(), opts = "";
      for (var i = 0; i < 13; i++) { var o = new Date(Date.UTC(b.y, b.m - 1 + i, 1, 12)); opts += '<option value="' + o.getUTCFullYear() + "-" + (o.getUTCMonth() + 1) + '">' + esc(new Intl.DateTimeFormat(N.UIL(), { timeZone: "UTC", month: "long", year: "numeric" }).format(o)) + '</option>'; }
      var html = '<h2>NÛR sur papier</h2><p>Une feuille sur le réfrigérateur, dans une école ou une mosquée : elle ne demande ni batterie ni connexion.</p>' +
        '<div class="card"><h3>Les heures de prière du mois</h3><p class="muted"><span>Lieu :</span> <span>' + esc(L.name) + '</span></p>' + (L.def ? '<a class="callout warn plain-link" href="#/priere/reglages">Lieu par défaut. Pour des horaires exacts, indique ta position ou ta ville.</a>' : '') + '<label class="f" for="pm">Mois</label><select id="pm" data-noi18n>' + opts + '</select>' + boutons("pm") + '</div>' +
        '<div class="card"><h3>Al-Fâtiḥa et six sourates courtes</h3><p class="muted">En arabe (Warsh), avec la phonétique et le sens.</p>' + boutons("ps") + '</div>';
      return { title: "NÛR sur papier", html: html, back: "#/aimer", tab: "#/aimer", bind: function (r) {
        function mm() { var a = $("#pm", r).value.split("-"); return [+a[0], +a[1]]; }
        $("#pmp", r).onclick = function () { var a = mm(); imprimer(moisHTML(a[0], a[1])); };
        $("#pmg", r).onclick = function () { var a = mm(); garder("nur-prieres-" + a[0] + "-" + String(a[1]).padStart(2, "0") + ".html", tr("Heures de prière"), moisHTML(a[0], a[1])); };
        $("#psp", r).onclick = function () { imprimer(souratesHTML(q)); };
        $("#psg", r).onclick = function () { garder("nur-sourates-courtes.html", tr("Al-Fâtiḥa et six sourates courtes"), souratesHTML(q)); };
      } };
    });
  });

  /* ---------------------------------------------------------------- 4. la copie qui dure */
  /* Réunit toute l'application dans un seul fichier HTML : pages, styles, polices, Coran, traductions, tafsir, leçons.
     Les listes sont lues dans index.html et sw.js : un fichier ajouté à l'application entre de lui-même dans la copie. */
  function copie(avance) {
    var LANGUES = ["i18n-en.json", "i18n-zh.json", "i18n-ar.json", "i18n-ar-f.json", "traduction-en.json", "traduction-zh.json", "tafsir-ar.json", "hafs.json"];
    var MIME = { svg: "image/svg+xml", png: "image/png", webp: "image/webp", jpg: "image/jpeg", woff2: "font/woff2", ttf: "font/ttf" }, vus = {}, fait = 0, total = 1;
    function pas(x) { fait++; avance(Math.min(99, Math.round(100 * fait / total))); return x; }
    function texte(f) { return lire(f).then(function (r) { return r.text(); }).then(pas); }
    function data(f) { return vus[f] || (vus[f] = lire(f).then(function (r) { return r.arrayBuffer(); }).then(function (b) { return "data:" + MIME[f.split(".").pop()] + ";base64," + b64(b); })); }
    function remplace(t, re) { // re : le premier groupe est le chemin du fichier
      var L = []; t.replace(re, function (m, f) { if (L.indexOf(f) < 0) L.push(f); return m; });
      return Promise.all(L.map(data)).then(function (D) { return t.replace(re, function (m, f) { return m.replace(f, function () { return D[L.indexOf(f)]; }); }); });
    }
    function js(t) { return t.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--"); }
    return Promise.all([texte("index.html"), texte("sw.js")]).then(function (a) {
      var page = a[0], J = LANGUES.slice(), scripts = [], styles = [], m, re;
      a[1].replace(/"\.\/([\w./-]+\.json)"/g, function (z, f) { if (J.indexOf(f) < 0) J.push(f); return z; });
      re = /<script(?: defer)? src="([^"]+)"><\/script>/g; while ((m = re.exec(page))) scripts.push(m[1]);
      re = /<link rel="stylesheet" href="([^"]+)">/g; while ((m = re.exec(page))) styles.push(m[1]);
      if (styles.indexOf("feuille.css") < 0) J.push("feuille.css");
      total = 2 + J.length + scripts.length + styles.length;
      return Promise.all([
        Promise.all(J.map(texte)),
        Promise.all(scripts.map(function (f) { return texte(f).then(function (t) { return f === "transfert.js" ? t : remplace(t, /["'(](img\/[\w./-]+\.(?:svg|png|webp|jpg))["')]/g); }); })),
        Promise.all(styles.map(function (f) { return texte(f).then(function (t) { return remplace(t, /url\(["']?((?!data:)[\w./-]+\.(?:woff2|ttf|svg|png|webp))["']?\)/g); }); })),
        data("KFGQPC-Warsh-Uthmanic.ttf")
      ]).then(function (R) {
        var F = {}; J.forEach(function (f, i) { F[f] = R[0][i]; });
        page = page.replace(/<link rel="(?:manifest|icon|apple-touch-icon|apple-touch-startup-image)"[^>]*>\n?/g, "").replace(/<meta property="og:[^>]*>\n?/g, "")
          .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, function () { return '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; font-src data:; media-src blob: https://cdn.mp3quran.net; connect-src data: https://cdn.mp3quran.net https://www.mp3quran.net https://nominatim.openstreetmap.org https://geocoding-api.open-meteo.com; base-uri \'none\'; form-action \'none\'">'; });
        re = 0; page = page.replace(/<link rel="stylesheet" href="[^"]+">/g, function () { return "<style>\n" + R[2][re++] + "\n</style>"; });
        var amorce = '<script type="application/json" id="nur-fichiers">' + JSON.stringify(F).replace(/</g, "\\u003c") + '</script>\n<script>\n/* Copie de NÛR en un seul fichier, version ' + N.VERSION + '. Les données (Coran, traductions, leçons) sont dans le bloc « nur-fichiers » ci-dessus, en JSON lisible. */\n(' + js(String(function () {
          window.__NUR_COPIE = 1;
          var F = JSON.parse(document.getElementById("nur-fichiers").textContent), f0 = window.fetch;
          document.getElementById("nur-fichiers").textContent = "";
          window.fetch = function (u, o) {
            var k = typeof u === "string" ? u.replace(/^\.\//, "") : "";
            if (k === "KFGQPC-Warsh-Uthmanic.ttf") { var z = atob(window.__NUR_POLICE.split(",")[1]), u8 = new Uint8Array(z.length), i = 0; for (; i < z.length; i++) u8[i] = z.charCodeAt(i); return Promise.resolve(new Response(u8, { status: 200 })); }
            if (Object.prototype.hasOwnProperty.call(F, k)) return Promise.resolve(new Response(F[k], { status: 200 }));
            return f0 ? f0.call(window, u, o) : Promise.reject(new Error("réseau"));
          };
          /* certains lecteurs de fichiers refusent le stockage : la copie s'ouvre quand même, sans mémoire d'une fois à l'autre */
          ["localStorage", "sessionStorage"].forEach(function (n) {
            try { window[n].setItem("nur:essai", "1"); window[n].removeItem("nur:essai"); } catch (e) {
              var M = {}; window.__NUR_SANS_MEMOIRE = 1;
              Object.defineProperty(window, n, { configurable: true, value: { getItem: function (k) { return Object.prototype.hasOwnProperty.call(M, k) ? M[k] : null; }, setItem: function (k, v) { M[k] = String(v); }, removeItem: function (k) { delete M[k]; }, clear: function () { M = {}; } } });
            }
          });
        })) + ')();\nwindow.__NUR_POLICE = "' + R[3] + '";\n</script>\n';
        var i = 0, prem = true;
        page = page.replace(/<script(?: defer)? src="[^"]+"><\/script>/g, function () { var o = (prem ? amorce : "") + "<script>\n" + js(R[1][i++]) + "\n</script>"; prem = false; return o; });
        avance(100); return page;
      });
    });
  }
  N.route(/^\/copie$/, function () {
    var html = '<h2>La copie qui dure</h2><p>NÛR entière dans un seul fichier : le Coran, les traductions, les leçons, le tafsir, les heures de prière. Il s\'ouvre dans un navigateur, sans internet et sans serveur.</p>' +
      '<div class="card"><h3>À quoi elle sert</h3><ul class="plain dots"><li>La garder sur une clé, dans une mosquée, une école ou une famille.</li><li>La donner à quelqu\'un qui n\'a pas internet.</li><li>Que NÛR reste lisible, même si son site disparaissait.</li></ul></div>' +
      (COPIE ? '<div class="callout">Tu utilises déjà cette copie. Pour la donner, copie son fichier.</div>' :
        '<p><button class="btn" id="cop">Préparer la copie</button></p><div class="bar" id="copb" hidden><i style="width:0"></i></div>') +
      '<p class="muted small">Environ 10 Mo. Elle ne contient aucune de tes données. Les récitations audio demandent toujours une connexion. Elle s\'ouvre mieux sur un ordinateur ; sur un téléphone, sa mémoire peut s\'effacer d\'une fois à l\'autre.</p>';
    return { title: "La copie qui dure", html: html, back: "#/aimer", tab: "#/aimer", bind: function (r) {
      var b = $("#cop", r), bar = $("#copb", r); if (!b) return;
      b.onclick = function () {
        b.disabled = true; bar.hidden = false;
        copie(function (p) { bar.firstChild.style.width = p + "%"; }).then(function (t) { N.download("NUR-copie-" + N.VERSION + ".html", t, "text/html"); N.toast("Copie enregistrée sur ton appareil."); })
          .catch(function () { N.toast("La copie n'a pas pu être préparée. Réessaie une fois connecté."); }).then(function () { b.disabled = false; bar.hidden = true; });
      };
    } };
  });

  return {
    merci: merciHTML, merciJour: merciJour, dateDe: dateDe, copie: copie,
    icones: function () { return (N.isChild() ? "" : icone("#/transmettre", "pen", "Carnet de transmission")) + icone("#/papier", "doc", "NÛR sur papier") + icone("#/copie", "layers", "La copie qui dure"); }
  };
};
/* Traductions de ce module (clé : texte français ; les nombres sont notés {0}). Une clé présente dans i18n-*.json l'emporte. */
window.NurDurer.TEXTES = {
  en: {
    "Mon carnet": "My notebook",
    "Cette copie contient toute l'application et le texte du Coran : elle s'ouvre sans internet.": "This copy contains the whole app and the text of the Quran: it opens without internet.",
    "Le merci qui revient": "The thank-you that returns",
    "Il y a un an, tu remerciais Dieu pour :": "One year ago, you thanked God for:",
    "Il y a {0} ans, tu remerciais Dieu pour :": "{0} years ago, you thanked God for:",
    "Carnet de transmission": "Legacy notebook",
    "Choisis un verset, écris une invocation et quelques mots pour quelqu'un que tu aimes. Il pourra les lire dans longtemps, même sans NÛR.": "Choose a verse, write a prayer and a few words for someone you love. They will be able to read them many years from now, even without NÛR.",
    "Écrire une page": "Write a page",
    "Page sans nom": "Untitled page",
    "Tout le carnet": "The whole notebook",
    "Le fichier s'ouvre dans n'importe quel navigateur. Donne-le, imprime-le, ou garde-le avec tes papiers de famille.": "The file opens in any browser. Give it, print it, or keep it with your family papers.",
    "Ces pages restent sur ton appareil. NÛR ne les envoie à personne. Elles sont comprises dans l'export de tes données.": "These pages stay on your device. NÛR sends them to no one. They are included in “Export my data”.",
    "Imprimer": "Print",
    "Garder en fichier": "Keep as a file",
    "Cette page s'ouvre dans le profil d'un adulte.": "This page opens in an adult profile.",
    "Une page à transmettre": "A page to pass on",
    "Pour qui ?": "For whom?",
    "Un prénom, « mes petits-enfants »…": "A first name, “my grandchildren”…",
    "Le verset que tu lui confies": "The verse you entrust to them",
    "Aucun verset": "No verse",
    "Numéro du verset": "Verse number",
    "Ton invocation pour lui, pour elle ou pour eux": "Your prayer for them",
    "Tes mots": "Your words",
    "Un souvenir, un conseil, ce que tu aimerais qu'il reste…": "A memory, some advice, what you would like to remain…",
    "De la part de": "From",
    "Ton prénom, « grand-mère »…": "Your first name, “Grandma”…",
    "Tout s'enregistre pendant que tu écris.": "Everything is saved as you write.",
    "Terminer": "Done",
    "Supprimer cette page": "Delete this page",
    "Supprimer cette page ?": "Delete this page?",
    "Écris d'abord quelques mots, ou choisis un verset.": "First write a few words, or choose a verse.",
    "Pour": "For",
    "Le verset que je te confie": "The verse I entrust to you",
    "Mon invocation pour toi": "My prayer for you",
    "Mes mots": "My words",
    "NÛR sur papier": "NÛR on paper",
    "Une feuille sur le réfrigérateur, dans une école ou une mosquée : elle ne demande ni batterie ni connexion.": "A sheet on the fridge, in a school or a mosque: it needs neither battery nor connection.",
    "Les heures de prière du mois": "Prayer times for the month",
    "Lieu :": "Place:",
    "Mois": "Month",
    "Al-Fâtiḥa et six sourates courtes": "Al-Fatiha and six short surahs",
    "En arabe (Warsh), avec la phonétique et le sens.": "In Arabic (Warsh), with transliteration and meaning.",
    "Heures de prière": "Prayer times",
    "Jour": "Day",
    "Hégire": "Hijri",
    "Méthode :": "Method:",
    "Heures calculées ; elles peuvent différer de celles de ta mosquée. Les dates musulmanes peuvent varier d'un jour selon l'observation de la lune.": "Calculated times; they may differ from those of your mosque. Islamic dates may vary by one day depending on the sighting of the moon.",
    "Texte : complexe du Roi Fahd (KFGQPC), riwaya de Warsh ʿan Nâfiʿ. La phonétique aide à lire ; elle ne remplace pas un enseignant.": "Text: King Fahd Complex (KFGQPC), riwaya of Warsh ʿan Nafiʿ. The transliteration helps with reading; it does not replace a teacher.",
    "La copie qui dure": "The lasting copy",
    "NÛR entière dans un seul fichier : le Coran, les traductions, les leçons, le tafsir, les heures de prière. Il s'ouvre dans un navigateur, sans internet et sans serveur.": "All of NÛR in a single file: the Quran, the translations, the lessons, the tafsir, the prayer times. It opens in a browser, with no internet and no server.",
    "À quoi elle sert": "What it is for",
    "La garder sur une clé, dans une mosquée, une école ou une famille.": "Keep it on a USB stick, in a mosque, a school or a family.",
    "La donner à quelqu'un qui n'a pas internet.": "Give it to someone who has no internet.",
    "Que NÛR reste lisible, même si son site disparaissait.": "Keep NÛR readable, even if its website disappeared.",
    "Tu utilises déjà cette copie. Pour la donner, copie son fichier.": "You are already using this copy. To give it, copy its file.",
    "Préparer la copie": "Prepare the copy",
    "Environ {0} Mo. Elle ne contient aucune de tes données. Les récitations audio demandent toujours une connexion. Elle s'ouvre mieux sur un ordinateur ; sur un téléphone, sa mémoire peut s'effacer d'une fois à l'autre.": "About {0} MB. It contains none of your data. Audio recitations still need a connection. It opens best on a computer; on a phone, its memory may be cleared from one time to the next.",
    "L'impression n'est pas possible ici. Garde la page en fichier, puis imprime-la depuis un ordinateur.": "Printing is not possible here. Keep the page as a file, then print it from a computer.",
    "Fichier enregistré sur ton appareil.": "File saved on your device.",
    "Le fichier n'a pas pu être préparé. Réessaie une fois connecté.": "The file could not be prepared. Try again once connected.",
    "Copie enregistrée sur ton appareil.": "Copy saved on your device.",
    "La copie n'a pas pu être préparée. Réessaie une fois connecté.": "The copy could not be prepared. Try again once connected."
  },
  zh: {
    "Mon carnet": "我的手册",
    "Cette copie contient toute l'application et le texte du Coran : elle s'ouvre sans internet.": "此副本包含整个应用和古兰经全文，无需网络即可打开。",
    "Le merci qui revient": "重温的感恩",
    "Il y a un an, tu remerciais Dieu pour :": "一年前，你为此感谢真主：",
    "Il y a {0} ans, tu remerciais Dieu pour :": "{0} 年前，你为此感谢真主：",
    "Carnet de transmission": "传承手册",
    "Choisis un verset, écris une invocation et quelques mots pour quelqu'un que tu aimes. Il pourra les lire dans longtemps, même sans NÛR.": "为你所爱的人选一节经文，写下祈祷和几句话。多年以后，即使没有 NÛR，对方仍能读到。",
    "Écrire une page": "写一页",
    "Page sans nom": "未命名页",
    "Tout le carnet": "整本手册",
    "Le fichier s'ouvre dans n'importe quel navigateur. Donne-le, imprime-le, ou garde-le avec tes papiers de famille.": "该文件可在任何浏览器中打开。你可以赠送、打印，或与家庭文件一起保存。",
    "Ces pages restent sur ton appareil. NÛR ne les envoie à personne. Elles sont comprises dans l'export de tes données.": "这些内容只保存在你的设备上，NÛR 不会发送给任何人。“导出我的数据”会包含它们。",
    "Imprimer": "打印",
    "Garder en fichier": "保存为文件",
    "Cette page s'ouvre dans le profil d'un adulte.": "此页面只能在成人资料中打开。",
    "Une page à transmettre": "传给后人的一页",
    "Pour qui ?": "写给谁？",
    "Un prénom, « mes petits-enfants »…": "名字，或“我的孙辈”……",
    "Le verset que tu lui confies": "你托付的经文",
    "Aucun verset": "不选经文",
    "Numéro du verset": "经文编号",
    "Ton invocation pour lui, pour elle ou pour eux": "你为对方作的祈祷",
    "Tes mots": "你的话",
    "Un souvenir, un conseil, ce que tu aimerais qu'il reste…": "一段回忆、一句忠告、你希望留下的……",
    "De la part de": "来自",
    "Ton prénom, « grand-mère »…": "你的名字，或“奶奶”……",
    "Tout s'enregistre pendant que tu écris.": "书写时会自动保存。",
    "Terminer": "完成",
    "Supprimer cette page": "删除此页",
    "Supprimer cette page ?": "删除此页？",
    "Écris d'abord quelques mots, ou choisis un verset.": "请先写几句话，或选一节经文。",
    "Pour": "致",
    "Le verset que je te confie": "我托付给你的经文",
    "Mon invocation pour toi": "我为你作的祈祷",
    "Mes mots": "我的话",
    "NÛR sur papier": "纸上的 NÛR",
    "Une feuille sur le réfrigérateur, dans une école ou une mosquée : elle ne demande ni batterie ni connexion.": "一张纸，贴在冰箱上、学校里或清真寺里：不需要电池，也不需要网络。",
    "Les heures de prière du mois": "本月礼拜时间",
    "Lieu :": "地点：",
    "Mois": "月份",
    "Al-Fâtiḥa et six sourates courtes": "《开端章》与六个短章",
    "En arabe (Warsh), avec la phonétique et le sens.": "阿拉伯文（瓦尔什读法），附音译和释义。",
    "Heures de prière": "礼拜时间",
    "Jour": "日期",
    "Hégire": "伊历",
    "Méthode :": "计算方法：",
    "Heures calculées ; elles peuvent différer de celles de ta mosquée. Les dates musulmanes peuvent varier d'un jour selon l'observation de la lune.": "时间由计算得出，可能与你所在清真寺的时间不同。伊历日期可能因观月而相差一天。",
    "Texte : complexe du Roi Fahd (KFGQPC), riwaya de Warsh ʿan Nâfiʿ. La phonétique aide à lire ; elle ne remplace pas un enseignant.": "经文：法赫德国王古兰经印制厂（KFGQPC），瓦尔什传自纳菲尔的读法。音译仅助阅读，不能代替老师。",
    "La copie qui dure": "长久的副本",
    "NÛR entière dans un seul fichier : le Coran, les traductions, les leçons, le tafsir, les heures de prière. Il s'ouvre dans un navigateur, sans internet et sans serveur.": "整个 NÛR 装进一个文件：古兰经、译文、课程、经注、礼拜时间。用浏览器即可打开，无需网络或服务器。",
    "À quoi elle sert": "有什么用",
    "La garder sur une clé, dans une mosquée, une école ou une famille.": "存入 U 盘，保存在清真寺、学校或家中。",
    "La donner à quelqu'un qui n'a pas internet.": "送给没有网络的人。",
    "Que NÛR reste lisible, même si son site disparaissait.": "即使网站消失，NÛR 仍可阅读。",
    "Tu utilises déjà cette copie. Pour la donner, copie son fichier.": "你正在使用这份副本。要赠送，复制该文件即可。",
    "Préparer la copie": "制作副本",
    "Environ {0} Mo. Elle ne contient aucune de tes données. Les récitations audio demandent toujours une connexion. Elle s'ouvre mieux sur un ordinateur ; sur un téléphone, sa mémoire peut s'effacer d'une fois à l'autre.": "约 {0} MB，不含你的任何数据。音频诵读仍需联网。最好在电脑上打开；在手机上，其记录可能不会保留到下次。",
    "L'impression n'est pas possible ici. Garde la page en fichier, puis imprime-la depuis un ordinateur.": "此处无法打印。请保存为文件，再用电脑打印。",
    "Fichier enregistré sur ton appareil.": "文件已保存到你的设备。",
    "Le fichier n'a pas pu être préparé. Réessaie une fois connecté.": "无法生成文件。请联网后重试。",
    "Copie enregistrée sur ton appareil.": "副本已保存到你的设备。",
    "La copie n'a pas pu être préparée. Réessaie une fois connecté.": "无法制作副本。请联网后重试。"
  },
  ar: {
    "Mon carnet": "دفتري",
    "Cette copie contient toute l'application et le texte du Coran : elle s'ouvre sans internet.": "تحتوي هذه النسخة على التطبيق كاملًا ونص القرآن، وتُفتح بلا إنترنت.",
    "Le merci qui revient": "شكرٌ يعود",
    "Il y a un an, tu remerciais Dieu pour :": "قبل عام، شكرتَ الله على:",
    "Il y a {0} ans, tu remerciais Dieu pour :": "قبل {0} من الأعوام، شكرتَ الله على:",
    "Carnet de transmission": "دفتر التوريث",
    "Choisis un verset, écris une invocation et quelques mots pour quelqu'un que tu aimes. Il pourra les lire dans longtemps, même sans NÛR.": "اختر آية، واكتب دعاءً وكلمات لمن تحب. سيتمكن من قراءتها بعد زمن طويل، حتى من دون NÛR.",
    "Écrire une page": "اكتب صفحة",
    "Page sans nom": "صفحة بلا اسم",
    "Tout le carnet": "الدفتر كاملًا",
    "Le fichier s'ouvre dans n'importe quel navigateur. Donne-le, imprime-le, ou garde-le avec tes papiers de famille.": "يُفتح الملف في أي متصفح. أهدِه أو اطبعه أو احفظه مع أوراق عائلتك.",
    "Ces pages restent sur ton appareil. NÛR ne les envoie à personne. Elles sont comprises dans l'export de tes données.": "تبقى هذه الصفحات على جهازك، ولا يرسلها NÛR إلى أحد. وهي مشمولة في «تصدير بياناتي».",
    "Imprimer": "طباعة",
    "Garder en fichier": "حفظ في ملف",
    "Cette page s'ouvre dans le profil d'un adulte.": "تُفتح هذه الصفحة في ملف شخص بالغ.",
    "Une page à transmettre": "صفحة للتوريث",
    "Pour qui ?": "لمن؟",
    "Un prénom, « mes petits-enfants »…": "اسم، أو «أحفادي»…",
    "Le verset que tu lui confies": "الآية التي تودعها عنده",
    "Aucun verset": "بلا آية",
    "Numéro du verset": "رقم الآية",
    "Ton invocation pour lui, pour elle ou pour eux": "دعاؤك له أو لها أو لهم",
    "Tes mots": "كلماتك",
    "Un souvenir, un conseil, ce que tu aimerais qu'il reste…": "ذكرى، نصيحة، ما تودّ أن يبقى…",
    "De la part de": "من",
    "Ton prénom, « grand-mère »…": "اسمك، أو «جدّتك»…",
    "Tout s'enregistre pendant que tu écris.": "يُحفظ كل شيء أثناء الكتابة.",
    "Terminer": "إنهاء",
    "Supprimer cette page": "حذف هذه الصفحة",
    "Supprimer cette page ?": "هل تريد حذف هذه الصفحة؟",
    "Écris d'abord quelques mots, ou choisis un verset.": "اكتب بعض الكلمات أولًا، أو اختر آية.",
    "Pour": "إلى",
    "Le verset que je te confie": "الآية التي أودعها عندك",
    "Mon invocation pour toi": "دعائي لك",
    "Mes mots": "كلماتي",
    "NÛR sur papier": "NÛR على الورق",
    "Une feuille sur le réfrigérateur, dans une école ou une mosquée : elle ne demande ni batterie ni connexion.": "ورقة على الثلاجة، أو في مدرسة أو مسجد: لا تحتاج إلى بطارية ولا إلى اتصال.",
    "Les heures de prière du mois": "مواقيت الصلاة للشهر",
    "Lieu :": "المكان:",
    "Mois": "الشهر",
    "Al-Fâtiḥa et six sourates courtes": "الفاتحة وست سور قصار",
    "En arabe (Warsh), avec la phonétique et le sens.": "بالعربية (رواية ورش)، مع الكتابة الصوتية والمعنى.",
    "Heures de prière": "مواقيت الصلاة",
    "Jour": "اليوم",
    "Hégire": "الهجري",
    "Méthode :": "الطريقة:",
    "Heures calculées ; elles peuvent différer de celles de ta mosquée. Les dates musulmanes peuvent varier d'un jour selon l'observation de la lune.": "مواقيت محسوبة قد تختلف عن مواقيت مسجدك. وقد تختلف التواريخ الهجرية يومًا بحسب رؤية الهلال.",
    "Texte : complexe du Roi Fahd (KFGQPC), riwaya de Warsh ʿan Nâfiʿ. La phonétique aide à lire ; elle ne remplace pas un enseignant.": "النص: مجمع الملك فهد (KFGQPC)، رواية ورش عن نافع. الكتابة الصوتية تعين على القراءة ولا تغني عن معلّم.",
    "La copie qui dure": "النسخة الباقية",
    "NÛR entière dans un seul fichier : le Coran, les traductions, les leçons, le tafsir, les heures de prière. Il s'ouvre dans un navigateur, sans internet et sans serveur.": "NÛR كاملًا في ملف واحد: القرآن والترجمات والدروس والتفسير ومواقيت الصلاة. يُفتح في متصفح، بلا إنترنت ولا خادم.",
    "À quoi elle sert": "ما فائدتها",
    "La garder sur une clé, dans une mosquée, une école ou une famille.": "حفظها على ذاكرة USB في مسجد أو مدرسة أو عائلة.",
    "La donner à quelqu'un qui n'a pas internet.": "إهداؤها لمن ليس لديه إنترنت.",
    "Que NÛR reste lisible, même si son site disparaissait.": "أن يبقى NÛR مقروءًا حتى لو اختفى موقعه.",
    "Tu utilises déjà cette copie. Pour la donner, copie son fichier.": "أنت تستخدم هذه النسخة الآن. لإهدائها، انسخ ملفها.",
    "Préparer la copie": "إعداد النسخة",
    "Environ {0} Mo. Elle ne contient aucune de tes données. Les récitations audio demandent toujours une connexion. Elle s'ouvre mieux sur un ordinateur ; sur un téléphone, sa mémoire peut s'effacer d'une fois à l'autre.": "نحو {0} ميغابايت. لا تحتوي على أي من بياناتك. التلاوات الصوتية تحتاج دائمًا إلى اتصال. تُفتح على الحاسوب بصورة أفضل؛ وعلى الهاتف قد تُمحى ذاكرتها بين مرة وأخرى.",
    "L'impression n'est pas possible ici. Garde la page en fichier, puis imprime-la depuis un ordinateur.": "الطباعة غير ممكنة هنا. احفظ الصفحة في ملف ثم اطبعها من حاسوب.",
    "Fichier enregistré sur ton appareil.": "حُفظ الملف على جهازك.",
    "Le fichier n'a pas pu être préparé. Réessaie une fois connecté.": "تعذّر إعداد الملف. أعد المحاولة عند الاتصال.",
    "Copie enregistrée sur ton appareil.": "حُفظت النسخة على جهازك.",
    "La copie n'a pas pu être préparée. Réessaie une fois connecté.": "تعذّر إعداد النسخة. أعد المحاولة عند الاتصال."
  }
};
