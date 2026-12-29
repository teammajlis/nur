/* NÛR — se retrouver dans le Coran, le garder en mémoire, prier à l'heure (v2.26).
   Recherche, juz et pages, repères nommés, révision, agenda des prières. Module chargé avant app.js, qui l'appelle une fois avec ses outils (N).
   Aucun texte religieux n'est ajouté ici : tout vient de quran.json et de la traduction choisie, affichés tels quels. Tout se calcule sur l'appareil. */
window.NurCoran = function (N) {
  "use strict";
  var esc = N.esc, $ = N.$, $$ = N.$$, tr = N.tr, ICO = N.ICO;
  function S() { return N.S(); }
  function nb(x) { return String(x).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 1632; }); }
  function base() { return N.ymd(Date.now(), N.loc().tz); }
  function rang(k) { return Math.round(Date.parse(k + "T00:00:00Z") / 864e5); }
  function dans(n) { return N.dayKey(N.addDays(base(), n)); }

  /* ---------------------------------------------------------------- 1. juz et pages */
  /* quran.json donne la page (édition de Médine en Warsh, 604 pages) et le juz de chaque verset. Les hizb n'y sont pas : ils ne sont pas devinés ici. */
  var PL = null;
  function plan(q) {
    if (PL) return PL;
    var o = { pages: [], juz: [], fin: 0 };
    q.suras.forEach(function (s) { s.v.forEach(function (v) {
      if (!o.pages[v[2]]) o.pages[v[2]] = [s.n, v[0]];
      if (!o.juz[v[3]]) o.juz[v[3]] = { s: s.n, a: v[0], p: v[2], n: 0 };
      o.juz[v[3]].n++; o.fin = Math.max(o.fin, v[2]);
    }); });
    return PL = o;
  }
  function lien(sn, a) { return "#/reciter/" + sn + "?a=" + a; }
  function lus(q) {
    var o = [], j; for (j = 0; j <= 30; j++) o[j] = 0;
    q.suras.forEach(function (s) { N.kRead(s.n).forEach(function (a) { var v = s.v[a - 1]; if (v) o[v[3]]++; }); });
    return o;
  }
  function juzHTML(q) {
    var p = plan(q), L = lus(q), h = '<form class="row allerP" id="alp"><label for="pg">Aller à la page</label><input type="text" inputmode="numeric" id="pg" maxlength="3" placeholder="1 à ' + p.fin + '"><button class="btn">Ouvrir</button></form><ul class="slist" id="jz">';
    for (var j = 1; j <= 30; j++) {
      var x = p.juz[j], s = q.byN[x.s], n = Math.min(L[j], x.n);
      h += '<li><a class="srow' + (n >= x.n ? " done" : "") + '" href="' + lien(x.s, x.a) + '"><span class="badge">' + j + '</span><span class="nm"><b>Juz ' + j + '</b><small><span data-v="1">' + esc(s.fr) + '</span>, <span data-v="1">verset ' + x.a + '</span> · <span data-v="1">page ' + x.p + '</span></small></span><span class="ck">' + (n ? Math.max(1, Math.floor(100 * n / x.n)) + ' %' : '') + '</span></a></li>';
    }
    return h + '</ul><p class="muted small">Pages et juz de l\'édition de Médine en Warsh, 604 pages. Une autre édition peut être décalée.</p>';
  }
  function juzBind(r, q) {
    var f = $("#alp", r); if (!f) return;
    f.onsubmit = function (e) { e.preventDefault(); var n = +nb($("#pg", f).value.trim()), x = plan(q).pages[n]; if (x) location.hash = lien(x[0], x[1]); else N.toast("Indique une page entre 1 et 604."); };
  }
  /* dans le lecteur : un fin repère quand on change de page */
  function marque(s, i) {
    var v = s.v[i], u = s.v[i - 1]; if (!v || (u && u[2] === v[2] && u[3] === v[3])) return "";
    return '<div class="pgm"><span data-v="1">Page ' + v[2] + '</span> · <span data-v="1">Juz ' + v[3] + '</span></div>';
  }

  /* ---------------------------------------------------------------- 2. repères nommés */
  /* « Continuer la lecture » suit la dernière lecture ; un repère, lui, ne bouge que si on le déplace. S.reperes : [{ n: nom, s, a, d: jour }], douze au plus. */
  var NOMS = ["Lecture", "Mémorisation", "En famille"];
  function reps() { return S().reperes = S().reperes || []; }
  function nomR(n) { return NOMS.indexOf(n) >= 0 ? tr(n) : n; }
  function reperesHTML(q, court) {
    var L = reps().filter(function (x) { return q.byN[x.s]; }); if (!L.length) return "";
    if (court) return '<div class="chipsH reps">' + L.slice(0, 4).map(function (x) { return '<a class="chip" data-noi18n href="' + lien(x.s, x.a) + '">' + ICO.bmon + ' ' + esc(nomR(x.n)) + '</a>'; }).join("") + '</div>';
    return '<h2>Mes repères</h2><ul class="list">' + L.map(function (x) { var s = q.byN[x.s]; return '<li class="repL"><a href="' + lien(x.s, x.a) + '"><span class="badge">' + ICO.bmon + '</span><span class="nm"><span data-noi18n>' + esc(nomR(x.n)) + '</span><small><span data-v="1">' + esc(s.fr) + '</span>, <span data-v="1">verset ' + x.a + '</span></small></span></a><button class="ib" data-rx="' + reps().indexOf(x) + '" aria-label="Supprimer ce repère">' + (ICO.trash || "×") + '</button></li>'; }).join("") + '</ul>';
  }
  function reperesBind(r) { $$("[data-rx]", r).forEach(function (b) { b.onclick = function () { reps().splice(+b.dataset.rx, 1); N.save(); N.toast("Repère supprimé."); N.render(); }; }); }
  function repereSheet(sn, a) {
    var L = reps(), libres = NOMS.filter(function (n) { return !L.some(function (x) { return x.n === n; }); });
    N.openSheet("Poser un repère ici", '<p class="muted">Un repère garde ta place. Il ne bouge que si tu le déplaces.</p>' +
      L.map(function (x, i) { return '<button class="tcard" data-ri="' + i + '"><span><b data-noi18n>' + esc(nomR(x.n)) + '</b><small>Déplacer ce repère ici</small></span></button>'; }).join("") +
      (L.length < 12 ? libres.map(function (n) { return '<button class="tcard" data-rn="' + n + '"><span><b data-noi18n>' + esc(nomR(n)) + '</b><small>Nouveau repère</small></span></button>'; }).join("") +
      '<form class="row" id="rpf"><input type="text" id="rpn" maxlength="24" placeholder="Un autre nom" aria-label="Un autre nom" style="flex:1;min-width:150px"><button class="btn">Poser</button></form>' : ''), function (w) {
      function poser(n, i) {
        var o = { n: n, s: sn, a: a, d: dans(0) }; if (i >= 0) L[i] = o; else L.push(o);
        N.save(); N.closeSheet(); N.toast("Repère posé.");
      }
      $$("[data-ri]", w).forEach(function (b) { b.onclick = function () { poser(L[+b.dataset.ri].n, +b.dataset.ri); }; });
      $$("[data-rn]", w).forEach(function (b) { b.onclick = function () { poser(b.dataset.rn, -1); }; });
      var f = $("#rpf", w); if (f) f.onsubmit = function (e) {
        e.preventDefault(); var v = $("#rpn", f).value.replace(/[<>"`&\\]/g, " ").replace(/'/g, "’").replace(/\s+/g, " ").trim().slice(0, 24); if (!v) return $("#rpn", f).focus();
        var i = -1; L.forEach(function (x, k) { if (x.n.toLowerCase() === v.toLowerCase()) i = k; }); poser(i >= 0 ? L[i].n : v, i);
      };
    });
  }

  /* ---------------------------------------------------------------- 3. chercher dans le Coran */
  /* Seules des clés de recherche sont simplifiées ; le texte affiché reste celui des sources, au caractère près. */
  function lettre(c) { return c === "œ" ? "oe" : c === "æ" ? "ae" : c.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function plat(t) { return t.toLowerCase().replace(/[ʿʾ]/g, "").replace(/[^\u0000-\u007f]/g, lettre).replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ").trim(); }
  /* écriture des sons : « ou », « oo » et « u », « ch » et « sh », lettres doublées se valent */
  function son(t) { return plat(t).replace(/ /g, "").replace(/ou|oo/g, "u").replace(/ee/g, "i").replace(/sh/g, "ch").replace(/dj/g, "j").replace(/(.)\1+/g, "$1"); }
  /* arabe : sans signes. L'alif suscrit devient un alif, sauf en fin de mot sur un yâ ou quand il porte un wâw (ٱلصَّلَوٰة se cherche « الصلاة »). */
  function ar1(t) {
    return t.replace(/[\d٠-٩۞۩\u200f\u0640]/g, "").replace(/\u00a0/g, " ").replace(/\u0648\u0670/g, "ا").replace(/[\u064a\u0649\u06d2]\u06ea?\u0670(?=[^\s])/g, function (m, i, s) { return /^[\u064b-\u065f\u0670\u06d6-\u06ed]*(\s|$)/.test(s.slice(i + m.length)) ? "ي" : "ا"; })
      .replace(/[\u064a\u0649\u06d2]\u06ea?\u0670/g, "ي").replace(/\u0670/g, "ا").replace(/[\u064b-\u065f\u06d6-\u06ed]/g, "").replace(/ءا/g, "ا").replace(/[أإآٱ]/g, "ا").replace(/[ىےئ]/g, "ي").replace(/ؤ/g, "و").replace(/ة/g, "ه")
      .replace(/[^\u0621-\u064a ]+/g, " ").replace(/\s+/g, " ").trim().replace(/(^| )يا /g, "$1يا");
  }
  function ar2(t) { return t.replace(/[اء]/g, "").replace(/ +/g, " "); }
  var IDX = null, idxL = "", SONS = null;
  function index(q) {
    if (IDX && idxL === N.LK()) return IDX;
    idxL = N.LK(); IDX = [];
    q.suras.forEach(function (s) { s.v.forEach(function (v) {
      var f = N.frOf(s.n, v[0], q) || "", k1 = ar1(v[1]);
      IDX.push({ s: s.n, a: v[0], k1: k1, k2: ar2(k1), t: idxL === "ar" ? ar1(f) : idxL === "zh" ? plat(f).replace(/ /g, "") : " " + plat(f + " " + (idxL === "fr" ? N.frLect(s.n, v[0], f) || "" : "")) });
    }); });
    return IDX;
  }
  /* la phonétique des 6 214 versets se calcule une fois, par petits morceaux, seulement si quelqu'un cherche ainsi */
  function sons(q, fini) {
    if (SONS && SONS.length === IDX.length) return fini();
    SONS = SONS || []; var tour = sons.n = (sons.n || 0) + 1;
    (function suite() {
      if (tour !== sons.n) return;
      var t = Date.now(); while (SONS.length < IDX.length && Date.now() - t < 24) { var x = IDX[SONS.length]; SONS.push(son(N.phonOf(x.s, x.a, q) || "")); }
      if (SONS.length < IDX.length) setTimeout(suite, 8); else fini();
    })();
  }
  function chercher(q, t) {
    var I = index(q), out = [[], [], []], arabe = /[\u0621-\u064a]/.test(t), k1, k2, w, i, x;
    if (arabe) {
      k1 = ar1(t); k2 = ar2(k1); if (k1.length < 2) return [];
      for (i = 0; i < I.length; i++) { x = I[i]; if (x.k1.indexOf(k1) >= 0) out[0].push(i); else if (k2.length > 2 && x.k2.indexOf(k2) >= 0) out[1].push(i); else if (idxL === "ar" && x.t.indexOf(k1) >= 0) out[2].push(i); }
    } else if (/[\u4e00-\u9fff]/.test(t)) {
      if (idxL !== "zh") return [];
      w = plat(t).split(" "); k1 = w.join("");
      for (i = 0; i < I.length; i++) { x = I[i].t; if (x.indexOf(k1) >= 0) out[0].push(i); else if (w.length > 1 && w.every(function (m) { return x.indexOf(m) >= 0; })) out[1].push(i); }
    } else {
      k1 = plat(t); if (k1.length < 2 || idxL === "ar" || idxL === "zh") return [];
      w = k1.split(" ");
      for (i = 0; i < I.length; i++) { x = I[i].t; if ((x + " ").indexOf(" " + k1 + " ") >= 0) out[0].push(i); else if (w.every(function (m) { return x.indexOf(" " + m) >= 0; })) out[1].push(i); }
    }
    return out[0].concat(out[1], out[2]);
  }
  /* les mots trouvés sont surlignés ; le texte lui-même ne change pas */
  function surligne(t, cherche) {
    if (idxL === "ar" || /[\u0621-\u064a]/.test(cherche)) return esc(t);
    var zh = idxL === "zh", w = plat(cherche).split(" ").filter(Boolean), k = "", m = [], i, c, on = [], h = "", o = false;
    for (i = 0; i < t.length; i++) { c = /[ʿʾ]/.test(t[i]) ? "" : lettre(t[i].toLowerCase()).replace(/[^a-z0-9\u4e00-\u9fff]/g, " "); for (var j = 0; j < c.length; j++) { k += c[j]; m.push(i); } }
    w.forEach(function (x) { var p = -1; while ((p = k.indexOf(x, p + 1)) >= 0) { if (!zh && p && k[p - 1] !== " ") continue; for (var z = p; z < p + x.length; z++) on[m[z]] = 1; } });
    for (i = 0; i < t.length; i++) { if (!!on[i] !== o) { h += o ? "</mark>" : "<mark>"; o = !o; } h += esc(t[i]); }
    return h + (o ? "</mark>" : "");
  }
  function suras(q, t) {
    var a = /[\u0621-\u064a]/.test(t), k = a ? ar2(ar1(t)) : /[\u4e00-\u9fff]/.test(t) ? plat(t).replace(/ /g, "") : son(t).replace(/^(sura|surah|surat)(?=.)/, ""), n = /^\d+$/.test(nb(t)) ? +nb(t) : 0;
    if (n) return q.byN[n] ? [q.byN[n]] : [];
    if (k.length < 2) return [];
    function rg(s) {
      var L = a ? [ar2(ar1(s.ar))] : [son(s.fr), son(s.en), son(s.fr).replace(/^a(l|r|s|n|z|d|t|ch)(?=..)/, ""), son(N.nomSens(s.n)), son(tr(N.nomSens(s.n))), plat(tr(s.fr)).replace(/ /g, "")], b = 9;
      L.forEach(function (x) { var i = x.indexOf(k); if (x === k || x + "h" === k) b = 0; else if (i === 0) b = Math.min(b, 1); else if (i > 0 && k.length > 2) b = Math.min(b, 2); });
      return b;
    }
    return q.suras.map(function (s) { return [rg(s), s]; }).filter(function (x) { return x[0] < 9; }).sort(function (x, y) { return x[0] - y[0] || x[1].n - y[1].n; }).map(function (x) { return x[1]; });
  }
  /* « 2:255 », « 2 255 », « al-baqara 255 », « page 50 », « juz 3 » */
  function adresse(q, t) {
    t = nb(t).trim().toLowerCase(); var m, p = plan(q), s;
    if ((m = t.match(/^(?:page|pag|p|الصفحة|صفحة|第)\s*\.?\s*(\d{1,3})\s*(?:页|頁)?$/)) && p.pages[+m[1]]) return { page: +m[1], s: p.pages[+m[1]][0], a: p.pages[+m[1]][1] };
    if ((m = t.match(/^(?:juz|juzz|djuz|djouz|jouz|الجزء|جزء)['’ʾ]?\s*(\d{1,2})$/)) && p.juz[+m[1]]) return { juz: +m[1], s: p.juz[+m[1]].s, a: p.juz[+m[1]].a };
    if ((m = t.match(/^(\d{1,3})\s*[:.,\/\s-]\s*(\d{1,3})$/)) && (s = q.byN[+m[1]])) return { s: s.n, a: +m[2], ref: 1 };
    if ((m = t.match(/^(\D{2,}?)[\s:,]+(\d{1,3})$/)) && (s = suras(q, m[1].trim())[0])) return { s: s.n, a: +m[2], ref: 1 };
    return null;
  }
  var R = { t: "", vu: 20 };
  function versetHTML(q, x) {
    var s = q.byN[x.s], v = s.v[x.a - 1], f = N.frOf(x.s, x.a, q);
    return '<a class="card plain-link res" href="' + lien(x.s, x.a) + '"><span class="row between resT"><strong><span data-v="1">' + esc(s.fr) + '</span> · ' + x.a + '</strong><small class="muted">Page ' + v[2] + '</small></span><span class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v[1]) + '</span>' + (f ? '<span class="trfr" data-noi18n>' + surligne(f, R.t) + '</span>' : '') + '</a>';
  }
  function carteLien(sn, a, titre, sous) { return '<a class="card plain-link res" href="' + lien(sn, a) + '"><strong data-v="1">' + titre + '</strong>' + (sous ? '<span class="muted">' + sous + '</span>' : '') + '</a>'; }
  function page() {
    return Promise.all([N.loadQ(), N.loadOpt()]).then(function (res) {
      var q = res[0];
      var html = '<h2>Chercher dans le Coran</h2><input type="search" id="rq" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Un mot, une sourate, 2:255" aria-label="Chercher dans le Coran" value="' + esc(R.t) + '"><div id="rr" aria-live="polite"></div>';
      return { title: "Chercher", html: html, back: "#/reciter", tab: "#/reciter", bind: function (r) {
        var inp = $("#rq", r), box = $("#rr", r), t0, T = [], parle = false, tour = 0;
        function vide() {
          return '<p class="muted">Cherche un mot de la traduction, un mot arabe avec ou sans ses signes, ou ce que tu entends, écrit en lettres latines.</p><div class="chips">' + ["patience", "lumière", "parents", "Al-Kahf", "2:255"].map(function (x) { return '<button class="chip" data-ex="1">' + x + '</button>'; }).join("") + '</div>' +
            '<a class="card linkcard" id="vjz" href="#/reciter"><span>Juz et pages</span>' + ICO.arrow + '</a>';
        }
        function reference(d) {
          var s = q.byN[d.s], h = "";
          if (d.page) return carteLien(d.s, d.a, 'Page ' + d.page, '<span data-v="1">' + esc(s.fr) + '</span>, <span data-v="1">verset ' + d.a + '</span>');
          if (d.juz) return carteLien(d.s, d.a, 'Juz ' + d.juz, '<span data-v="1">' + esc(s.fr) + '</span>, <span data-v="1">verset ' + d.a + '</span>');
          if (s.v[d.a - 1]) h = '<h3>Dans la numérotation de Warsh</h3>' + versetHTML(q, d);
          return h + '<div id="rhafs"></div>';
        }
        /* le même numéro, dans la numérotation de Ḥafṣ, la plus répandue, tombe parfois sur un autre verset */
        function hafs(d) {
          N.loadHafs().then(function (H) {
            var e = $("#rhafs", box), c = H[d.s] && H[d.s][d.a - 1]; if (!e || !d.ref) return;
            if (!c) { if (!q.byN[d.s].v[d.a - 1]) { e.innerHTML = '<p class="muted">Cette sourate compte ' + q.byN[d.s].v.length + ' versets.</p>'; N.i18n(e); } return; }
            if (c[0] === d.a && c[1] === d.a) return;
            var h = ""; for (var a = Math.max(1, c[0]); a <= c[1]; a++) h += versetHTML(q, { s: d.s, a: a });
            e.innerHTML = '<h3>Dans la numérotation de Ḥafṣ, la plus répandue</h3>' + h; N.i18n(e);
          }).catch(function () {});
        }
        function liste() {
          var e = $("#rv", box); if (!e) return;
          e.innerHTML = T.slice(0, R.vu).map(function (i) { return '<li>' + versetHTML(q, IDX[i]) + '</li>'; }).join("") + N.plusBtn(T.length, R.vu); N.i18n(e);
          N.plusClic(e, function () { R.vu += 20; liste(); });
        }
        function montrer() {
          var t = R.t.trim(), me = ++tour; parle = false; sons.n = (sons.n || 0) + 1;
          if (!t) { box.innerHTML = vide(); N.i18n(box); $("#vjz", box).onclick = function () { S().settings.sOrd = "juz"; N.save(); }; $$("[data-ex]", box).forEach(function (b) { b.onclick = function () { inp.value = R.t = b.textContent; R.vu = 20; montrer(); }; }); return; }
          var d = adresse(q, t), L = d ? [] : suras(q, t); T = d ? [] : chercher(q, t);
          var h = d ? reference(d) : "";
          if (L.length) h += '<h3>Sourates</h3><ul class="slist">' + L.slice(0, 5).map(function (s) { return '<li><a class="srow" href="#/reciter/' + s.n + '"><span class="badge">' + s.n + '</span><span class="nm"><b data-v="1">' + esc(s.fr) + '</b>' + (N.LK() === "ar" ? '</span>' : '<small>' + esc(N.nomSens(s.n)) + '</small></span><span class="ar">' + esc(s.ar) + '</span>') + '</a></li>'; }).join("") + '</ul>';
          function versets() { return T.length ? '<h3>' + (T.length > 1 ? T.length + ' versets trouvés' : '1 verset trouvé') + '</h3><ul class="plainl" id="rv"></ul>' : ''; }
          function rien() { return '<div class="callout">Rien pour cette recherche. Essaie un seul mot, ou un mot de même famille.</div>'; }
          var latin = !d && !/[\u0621-\u064a\u4e00-\u9fff]/.test(t) && son(t).length >= 5;
          box.innerHTML = h + '<div id="rvb">' + (d ? '' : versets() || (latin ? '<p class="muted">Je cherche aussi dans la phonétique…</p>' : L.length ? '' : rien())) + '</div>' + (T.length ? '<p class="muted small" data-noi18n>' + esc(N.noteFr()) + '</p>' : ''); N.i18n(box); liste();
          if (d && d.ref) hafs(d);
          if (latin) sons(q, function () {
            if (me !== tour || !box.isConnected) return;
            var k = son(t), deja = {}, n = T.length; T.forEach(function (i) { deja[i] = 1; });
            SONS.forEach(function (x, i) { if (!deja[i] && x.indexOf(k) >= 0) T.push(i); });
            if (T.length === n && n) return;
            var e = $("#rvb", box); e.innerHTML = versets() || (L.length ? '' : rien()); N.i18n(e); liste();
          });
        }
        inp.oninput = function () { clearTimeout(t0); t0 = setTimeout(function () { if (!inp.isConnected || R.t === inp.value) return; R.t = inp.value.slice(0, 80); R.vu = 20; montrer(); }, 220); };
        inp.onkeydown = function (e) { if (e.key === "Enter") inp.blur(); };
        montrer(); if (!R.t) setTimeout(function () { if (inp.isConnected) inp.focus({ preventScroll: true }); }, 60);
        N.onLeave(function () { clearTimeout(t0); tour++; sons.n = (sons.n || 0) + 1; });
      } };
    });
  }

  /* ---------------------------------------------------------------- 4. révision sans surcharge */
  /* S.rev["2:5"] = { e: étape, d: prochain jour, f: fois oublié }. Les fiches d'avant la 2.26, sans f, se lisent telles quelles.
     Chaque jour, un nombre choisi de versets ; d'abord ceux qui risquent le plus d'être oubliés ; les versets voisins ensemble. */
  var PAS = [1, 3, 7, 14, 30, 60, 120, 240, 365], REV = { vue: {}, revoir: {} };
  function etape(r) { return Math.max(0, Math.min(PAS.length - 1, r.e | 0)); }
  function maxJ() { var m = S().settings.revMax; return m > 0 ? m : N.isChild() ? 10 : 20; }
  function compte() { var c = S().revJ, d = dans(0); if (!c || c.d !== d) c = S().revJ = { d: d, n: 0, x: 0 }; return c; }
  function dus() { N.revSync(); var t = dans(0), v = S().rev; return Object.keys(v).filter(function (k) { return v[k].d <= t; }); }
  /* un verset en retard de dix jours sur sept d'intervalle passe avant un autre en retard de dix sur cent vingt ; un verset souvent oublié passe un peu plus tôt */
  function risque(k, t) { var r = S().rev[k]; return (t - rang(r.d) + 1) / PAS[etape(r)] + .15 * Math.min(5, r.f || 0); }
  function reste() { var c = compte(); return Math.max(0, maxJ() + (c.x || 0) - c.n); }
  function aFaire() { return Math.min(dus().length, reste()); }
  function passages(q) {
    var t = rang(dans(0)), L = dus().map(function (k) { var p = k.split(":"); return { k: k, s: +p[0], a: +p[1] }; }).filter(function (x) { return q.byN[x.s] && q.byN[x.s].v[x.a - 1]; }).sort(function (x, y) { return x.s - y.s || x.a - y.a; });
    var G = [], g = null, z = 0;
    L.forEach(function (x) {
      var n = q.byN[x.s].v[x.a - 1][1].length, u = g && g.v[g.v.length - 1];
      if (!g || u.s !== x.s || u.a + 1 !== x.a || g.v.length >= 5 || z + n > 600) { G.push(g = { v: [], r: 0 }); z = 0; }
      g.v.push(x); z += n; g.r = Math.max(g.r, risque(x.k, t));
    });
    G.sort(function (x, y) { return y.r - x.r || x.v[0].s - y.v[0].s || x.v[0].a - y.v[0].a; });
    var m = reste(), out = [], n = 0; G.some(function (x) { if (n >= m) return true; if (n + x.v.length > m) x.v = x.v.slice(0, m - n); out.push(x); n += x.v.length; });
    return out;
  }
  function noter(k, rep) {
    var v = S().rev, r = v[k]; if (!r) return;
    var e = etape(r), j = rang(dans(0)), i, n, w, mieux, c;
    /* un verset su malgré un long retard prouve qu'il tient : le prochain intervalle part du temps vraiment écoulé */
    if (rep === "su") { var ecoule = PAS[e] + Math.max(0, j - rang(r.d)); e = Math.min(PAS.length - 1, e + 1); while (e < PAS.length - 1 && PAS[e] < ecoule) e++; if (r.f) r.f--; }
    else if (rep === "hes") e = Math.max(0, e - 1);
    else { e = Math.min(2, Math.floor(e / 2)); r.f = Math.min(9, (r.f || 0) + 1); }
    n = rep === "ko" ? 1 : PAS[e];
    /* pour que cent versets appris le même jour ne reviennent pas tous ensemble, le jour bouge d'un dixième au plus vers le moins chargé */
    if (n >= 7) {
      c = {}; Object.keys(v).forEach(function (x) { if (x !== k) c[v[x].d] = (c[v[x].d] || 0) + 1; });
      w = Math.max(1, Math.floor(n / 10)); mieux = null;
      for (i = 0; i <= 2 * w; i++) { var o = (i % 2 ? 1 : -1) * Math.ceil(i / 2), d = dans(n + o), q = c[d] || 0; if (!mieux || q < mieux.q) mieux = { q: q, n: n + o }; }
      n = mieux.n;
    }
    r.e = e; r.d = dans(n); compte().n++;
  }
  function revision() {
    return Promise.all([N.loadQ(), N.loadOpt()]).then(function (res) {
      var q = res[0], tous = dus().length, G = passages(q), tot = Object.keys(S().rev).length, c = compte(), n = 0, m = maxJ(); N.save();
      G.forEach(function (g) { n += g.v.length; });
      var html = '<h2>Révision du jour</h2><p class="muted">Récite de mémoire, affiche pour vérifier, puis dis comment c\'était. Un verset bien su revient de plus en plus tard, jusqu\'à un an.</p>' +
        '<div class="row between"><span class="pill">' + n + ' à réviser</span><span class="muted">' + tot + ' versets suivis</span></div>';
      if (!tot) html += '<div class="callout">Aucun verset mémorisé pour l\'instant. Dans « Réciter », touche « ⋯ » sur un verset puis « Marquer comme mémorisé ».</div>';
      else if (!tous) html += '<div class="callout">Tout est révisé pour aujourd\'hui. Reviens demain.</div>';
      else if (!n) html += '<div class="callout"><p>C\'est assez pour aujourd\'hui. Ce qui reste attendra : les versets les plus fragiles reviendront les premiers.</p><button class="btn alt" id="rvx">Continuer un peu</button></div>';
      html += G.map(function (g) {
        var a = g.v[0], z = g.v[g.v.length - 1], s = q.byN[a.s], id = a.k, vu = REV.vue[id], av = a.a > 1 ? s.v[a.a - 2] : null, P = g.v.length > 1;
        return '<article class="vcard rev" data-g="' + g.v.map(function (x) { return x.k; }).join(",") + '"><div class="row between" style="margin:0"><b><span data-v="1">' + esc(s.fr) + '</span> · ' + a.a + (P ? ' – ' + z.a : '') + '</b>' + (vu ? '<button class="ib" data-rp="' + a.k + '" aria-label="Écouter le verset">▶</button>' : '') + '</div>' +
          (vu ? g.v.map(function (x) { return '<div class="revV"><div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(s.v[x.a - 1][1]) + '</div>' + N.phonLine(x.s, x.a, q) + (P ? '<label class="chk"><input type="checkbox" data-rk="' + x.k + '"' + (REV.revoir[x.k] ? " checked" : "") + '> <span data-v="1">Verset ' + x.a + ' à revoir</span></label>' : '') + '</div>'; }).join("") +
            '<p class="muted small">Comment était-ce ?</p><div class="rep3"><button class="btn" data-rep="su">Su</button><button class="btn alt" data-rep="hes">Hésité</button><button class="btn alt" data-rep="ko">À revoir</button></div>' :
            (av ? '<p class="muted small">Le verset d\'avant, pour t\'élancer :</p><div class="ar-line mushaf avant" lang="ar" dir="rtl">' + esc(av[1]) + '</div>' : '') + '<p class="muted">' + (P ? 'Récite ce passage de mémoire, puis affiche-le.' : 'Récite le verset de mémoire, puis affiche-le.') + '</p><button class="btn small" data-rs="' + id + '">' + (P ? 'Afficher le passage' : 'Afficher le verset') + '</button>') + '</article>';
      }).join("");
      if (tous > n && n) html += '<p class="muted small">' + (tous - n > 5 * m ? 'Beaucoup de versets attendent. Garde quelques jours sans nouveau verset, ou révise un peu plus chaque jour : tout reviendra en place.' : 'Le reste attend sans urgence : les plus fragiles d\'abord, un peu chaque jour.') + '</p>';
      if (tot) html += '<div class="card soft"><strong>Versets par jour</strong><div class="chips" role="group" aria-label="Versets par jour">' + [10, 20, 40, 100].map(function (x) { return '<button class="chip' + (m === x ? " on" : "") + '" data-rm="' + x + '" aria-pressed="' + (m === x) + '">' + x + '</button>'; }).join("") + '</div><p class="muted small">Peu chaque jour vaut mieux que beaucoup d\'un coup.</p></div>';
      return { title: "Révision", html: html, back: "#/apprendre", tab: "#/apprendre", bind: function (r) {
        $$("[data-rs]", r).forEach(function (b) { b.onclick = function () { REV.vue[b.dataset.rs] = 1; N.render(); }; });
        $$("[data-rp]", r).forEach(function (b) { b.onclick = function () { var p = b.dataset.rp.split(":"); N.playVerse(+p[0], +p[1]); }; });
        $$("[data-rk]", r).forEach(function (b) { b.onchange = function () { if (b.checked) REV.revoir[b.dataset.rk] = 1; else delete REV.revoir[b.dataset.rk]; }; });
        $$("[data-rm]", r).forEach(function (b) { b.onclick = function () { S().settings.revMax = +b.dataset.rm; compte().x = 0; N.save(); N.render(); }; });
        var x = $("#rvx", r); if (x) x.onclick = function () { compte().x = Math.max(0, compte().n - maxJ()) + 10; N.save(); N.render(); };
        $$("[data-rep]", r).forEach(function (b) { b.onclick = function () {
          var L = b.closest("[data-g]").dataset.g.split(","), rep = b.dataset.rep, ko = 0;
          L.forEach(function (k) { var y = REV.revoir[k] ? "ko" : rep; if (y === "ko") ko++; noter(k, y); delete REV.revoir[k]; delete REV.vue[k]; });
          N.save(); N.toast(ko === L.length ? (ko > 1 ? "Ces versets reviendront demain." : "Ce verset reviendra demain.") : ko ? "Noté. Ce qui est à revoir revient demain." : rep === "su" ? "Bien. Prochaine révision plus tard." : "Noté. Il reviendra un peu plus tôt."); N.render();
        }; });
        N.onLeave(function () { if (location.hash !== "#/revision") N.plStop(); });
      } };
    });
  }

  /* ---------------------------------------------------------------- 5. les prières dans l'agenda du téléphone */
  /* Une application web ne peut pas sonner quand elle est fermée. L'agenda du téléphone, lui, le peut souvent : NÛR lui prépare un fichier, sur l'appareil. */
  function deux(n) { return String(n).padStart(2, "0"); }
  function utc(ts) { var d = new Date(Math.floor(ts / 6e4) * 6e4); return d.getUTCFullYear() + deux(d.getUTCMonth() + 1) + deux(d.getUTCDate()) + "T" + deux(d.getUTCHours()) + deux(d.getUTCMinutes()) + "00Z"; }
  function plie(l) { var o = "", n = 0; Array.from(l).forEach(function (c) { var k = c.codePointAt(0), z = k < 128 ? 1 : k < 2048 ? 2 : k < 65536 ? 3 : 4; if (n + z > 73) { o += "\r\n "; n = 1; } o += c; n += z; }); return o; }
  function txt(s) { return String(s).replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\n/g, "\\n"); }
  function agenda(jours, qui, avant) {
    var L = N.loc(), b = base(), now = Date.now(), o = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NUR//Prieres//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:" + txt("NÛR · " + tr("Prière"))], n = 0;
    for (var i = 0; i < jours; i++) {
      var d = N.addDays(b, i), T = N.timesFor(L, d);
      N.ORDER.forEach(function (p) {
        var ts = T[p[0]]; if (!(ts > now) || qui.indexOf(p[0]) < 0) return; n++;
        o.push("BEGIN:VEVENT", "UID:nur-" + N.dayKey(d) + "-" + p[0] + "@nur-app.org", "DTSTAMP:" + utc(now), "DTSTART:" + utc(ts), "DTEND:" + utc(ts + 3e5), "SUMMARY:" + txt(tr(p[1])), "TRANSP:TRANSPARENT",
          "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + txt(tr(p[1])), "TRIGGER:" + (avant ? "-PT" + avant + "M" : "PT0M"), "END:VALARM", "END:VEVENT");
      });
    }
    o.push("END:VCALENDAR");
    return { n: n, t: o.map(plie).join("\r\n") + "\r\n" };
  }
  function agendaCarte() {
    return N.isChild() ? '<p class="muted small">Ces alertes sonnent seulement quand NÛR est ouverte.</p>' :
      '<div class="card soft"><p style="margin-top:0">Les alertes de NÛR sonnent seulement quand l\'application est ouverte. Pour être prévenu même quand elle est fermée, ajoute les prières à l\'agenda de ton téléphone.</p><button class="btn alt" id="agp">Ajouter à mon agenda</button></div>';
  }
  function agendaBind(r) {
    var b = $("#agp", r); if (!b) return;
    b.onclick = function () {
      var j = 30, av = 0, L = N.loc();
      function g(nom, val, L2, on) { return '<div class="chips" role="group" aria-label="' + nom + '">' + L2.map(function (x) { return '<button class="chip' + (x[0] === on ? " on" : "") + '" data-' + val + '="' + x[0] + '" aria-pressed="' + (x[0] === on) + '">' + x[1] + '</button>'; }).join("") + '</div>'; }
      N.openSheet("Les prières dans ton agenda", '<p class="muted"><span>Horaires calculés pour :</span> <b data-noi18n>' + esc(L.name) + '</b></p>' +
        '<div class="agq">' + N.ORDER.map(function (p) { return '<label class="chk"><input type="checkbox" data-ag="' + p[0] + '" checked> <span data-v="1">' + p[1] + '</span></label>'; }).join("") + '</div>' +
        '<strong>Pour combien de jours ?</strong>' + g("Pour combien de jours ?", "aj", [[30, "30 jours"], [60, "60 jours"], [90, "90 jours"]], j) +
        '<strong>Quand prévenir ?</strong>' + g("Quand prévenir ?", "aa", [[0, "À l'heure"], [10, "10 min avant"]], av) +
        '<button class="btn plein" id="agf">Créer le fichier</button>' +
        '<ul class="notes muted small"><li>Ouvre ensuite le fichier : ton agenda propose d\'ajouter les prières. Choisis si possible un agenda à part, tu pourras tout retirer d\'un geste.</li><li>Selon le téléphone, l\'agenda sonne, affiche un message ou reste muet : vérifie avec la prochaine prière.</li><li>Si tu changes de ville ou de méthode, retire ces prières et refais le fichier.</li></ul>', function (w) {
        function choix(at, f) { $$("[data-" + at + "]", w).forEach(function (x) { x.onclick = function () { f(+x.dataset[at]); $$("[data-" + at + "]", w).forEach(function (y) { y.classList.toggle("on", y === x); y.setAttribute("aria-pressed", y === x); }); }; }); }
        choix("aj", function (v) { j = v; }); choix("aa", function (v) { av = v; });
        $("#agf", w).onclick = function () {
          var qui = $$("[data-ag]", w).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.ag; });
          if (!qui.length) return N.toast("Choisis au moins une prière.");
          var a = agenda(j, qui, av); N.download("nur-prieres-" + dans(0) + ".ics", a.t, "text/calendar;charset=utf-8"); N.toast("Fichier créé. Ouvre-le pour l'ajouter à ton agenda.");
        };
      });
    };
  }

  /* ---------------------------------------------------------------- 6. partager un verset avec son sens */
  function partage(q, sn, a) {
    var s = q.byN[sn], v = s.v[a - 1], f = N.frOf(sn, a, q), p = N.phonOn() ? N.phonOf(sn, a, q) : "";
    return tr("Sourate " + s.fr + " (" + sn + "), verset " + a) + "\n\n" + v[1] + (p ? "\n\n" + p : "") + (f ? "\n\n" + f + "\n\n" + N.noteFr() : "") + "\n" + tr("Texte et numérotation : Warsh ʿan Nâfiʿ.") + "\n";
  }

  return { juzHTML: juzHTML, juzBind: juzBind, marque: marque, reperesHTML: reperesHTML, reperesBind: reperesBind, repereSheet: repereSheet, page: page, revision: revision, aFaire: aFaire, agendaCarte: agendaCarte, agendaBind: agendaBind, partage: partage,
    _t: { ar1: ar1, ar2: ar2, plat: plat, son: son, chercher: chercher, suras: suras, adresse: adresse, noter: noter, passages: passages, dus: dus, compte: compte, agenda: agenda, surligne: surligne } };
};

/* TEXTES */
(function (L) { Object.keys(L).forEach(function (k) { Object.assign(window.NurDurer.TEXTES[k] = window.NurDurer.TEXTES[k] || {}, L[k]); }); })({
 "en": {
  "Chercher dans le Coran": "Search the Quran",
  "Chercher": "Search",
  "Cherche un mot de la traduction, un mot arabe avec ou sans ses signes, ou ce que tu entends, écrit en lettres latines.": "Search for a word of the translation, an Arabic word with or without its marks, or what you hear, written in Latin letters.",
  "patience": "patience",
  "lumière": "light",
  "parents": "parents",
  "Juz et pages": "Juz and pages",
  "Un mot, une sourate, {0}:{1}": "A word, a surah, {0}:{1}",
  "{0} versets trouvés": "{0} verses found",
  "{0} verset trouvé": "{0} verse found",
  "Page {0}": "Page {0}",
  "page {0}": "page {0}",
  "Juz {0}": "Juz {0}",
  "verset {0}": "verse {0}",
  "Sourates": "Surahs",
  "Dans la numérotation de Warsh": "In the Warsh numbering",
  "Dans la numérotation de Ḥafṣ, la plus répandue": "In the Ḥafṣ numbering, the most common",
  "Cette sourate compte {0} versets.": "This surah has {0} verses.",
  "Rien pour cette recherche. Essaie un seul mot, ou un mot de même famille.": "Nothing for this search. Try a single word, or a related word.",
  "Je cherche aussi dans la phonétique…": "Also searching the phonetics…",
  "Aller à la page": "Go to page",
  "{0} à {1}": "{0} to {1}",
  "Pages et juz de l'édition de Médine en Warsh, {0} pages. Une autre édition peut être décalée.": "Pages and juz follow the Medina edition in Warsh, {0} pages. Another edition may differ.",
  "Indique une page entre {0} et {1}.": "Enter a page between {0} and {1}.",
  "Mes repères": "My markers",
  "Supprimer ce repère": "Delete this marker",
  "Repère supprimé.": "Marker deleted.",
  "Poser un repère ici": "Place a marker here",
  "Un repère garde ta place. Il ne bouge que si tu le déplaces.": "A marker keeps your place. It moves only when you move it.",
  "Déplacer ce repère ici": "Move this marker here",
  "Nouveau repère": "New marker",
  "Un autre nom": "Another name",
  "Poser": "Place",
  "Repère posé.": "Marker placed.",
  "En famille": "With the family",
  "Pour retrouver ta place : lecture, mémorisation, en famille.": "To find your place again: reading, memorization, with the family.",
  "Méditer le verset {0}": "Reflect on verse {0}",
  "Poser un signet au verset {0}": "Bookmark verse {0}",
  "Retirer le signet du verset {0}": "Remove the bookmark from verse {0}",
  "Partager le verset {0}": "Share verse {0}",
  "Verset {0} : mémoriser, répéter, poser un repère": "Verse {0}: memorize, repeat, place a marker",
  "Récite de mémoire, affiche pour vérifier, puis dis comment c'était. Un verset bien su revient de plus en plus tard, jusqu'à un an.": "Recite from memory, reveal to check, then say how it went. A verse you know well comes back later and later, up to a year.",
  "C'est assez pour aujourd'hui. Ce qui reste attendra : les versets les plus fragiles reviendront les premiers.": "That is enough for today. The rest can wait: the most fragile verses will come back first.",
  "Continuer un peu": "Continue a little",
  "Verset {0} à revoir": "Verse {0} to review again",
  "Comment était-ce ?": "How was it?",
  "Su": "Knew it",
  "Hésité": "Hesitated",
  "Le verset d'avant, pour t'élancer :": "The verse before, to get you started:",
  "Récite ce passage de mémoire, puis affiche-le.": "Recite this passage from memory, then reveal it.",
  "Afficher le passage": "Reveal the passage",
  "Le reste attend sans urgence : les plus fragiles d'abord, un peu chaque jour.": "The rest can wait: the most fragile first, a little each day.",
  "Beaucoup de versets attendent. Garde quelques jours sans nouveau verset, ou révise un peu plus chaque jour : tout reviendra en place.": "Many verses are waiting. Keep a few days without new verses, or review a little more each day: everything will fall back into place.",
  "Peu chaque jour vaut mieux que beaucoup d'un coup.": "A little each day is better than a lot at once.",
  "Ces versets reviendront demain.": "These verses will come back tomorrow.",
  "Noté. Ce qui est à revoir revient demain.": "Noted. What needs review comes back tomorrow.",
  "Noté. Il reviendra un peu plus tôt.": "Noted. It will come back a little sooner.",
  "Ces alertes sonnent seulement quand NÛR est ouverte.": "These alerts sound only while NÛR is open.",
  "Les alertes de NÛR sonnent seulement quand l'application est ouverte. Pour être prévenu même quand elle est fermée, ajoute les prières à l'agenda de ton téléphone.": "NÛR's alerts sound only while the app is open. To be reminded even when it is closed, add the prayers to your phone's calendar.",
  "Ajouter à mon agenda": "Add to my calendar",
  "Les prières dans ton agenda": "The prayers in your calendar",
  "Horaires calculés pour :": "Times calculated for:",
  "Pour combien de jours ?": "For how many days?",
  "Quand prévenir ?": "When to remind?",
  "À l'heure": "On time",
  "{0} min avant": "{0} min before",
  "Créer le fichier": "Create the file",
  "Ouvre ensuite le fichier : ton agenda propose d'ajouter les prières. Choisis si possible un agenda à part, tu pourras tout retirer d'un geste.": "Then open the file: your calendar offers to add the prayers. If possible choose a separate calendar, so you can remove everything at once.",
  "Selon le téléphone, l'agenda sonne, affiche un message ou reste muet : vérifie avec la prochaine prière.": "Depending on the phone, the calendar rings, shows a message or stays silent: check with the next prayer.",
  "Si tu changes de ville ou de méthode, retire ces prières et refais le fichier.": "If you change city or method, remove these prayers and create the file again.",
  "Choisis au moins une prière.": "Choose at least one prayer.",
  "Fichier créé. Ouvre-le pour l'ajouter à ton agenda.": "File created. Open it to add it to your calendar.",
  "Texte et numérotation : Warsh ʿan Nâfiʿ.": "Text and numbering: Warsh ʿan Nāfiʿ."
 },
 "zh": {
  "Chercher dans le Coran": "在古兰经中查找",
  "Chercher": "查找",
  "Cherche un mot de la traduction, un mot arabe avec ou sans ses signes, ou ce que tu entends, écrit en lettres latines.": "可以查找译文中的词、阿拉伯语词（带不带符号均可），或用拉丁字母写下你听到的读音。",
  "patience": "坚忍",
  "lumière": "光明",
  "parents": "父母",
  "Juz et pages": "卷与页",
  "Un mot, une sourate, {0}:{1}": "词语、章名或 {0}:{1}",
  "{0} versets trouvés": "找到 {0} 节经文",
  "{0} verset trouvé": "找到 {0} 节经文",
  "Page {0}": "第 {0} 页",
  "page {0}": "第 {0} 页",
  "Juz {0}": "第 {0} 卷",
  "verset {0}": "第 {0} 节",
  "Sourates": "章",
  "Dans la numérotation de Warsh": "按瓦尔什读法编号",
  "Dans la numérotation de Ḥafṣ, la plus répandue": "按最通行的哈夫斯读法编号",
  "Cette sourate compte {0} versets.": "本章共有 {0} 节。",
  "Rien pour cette recherche. Essaie un seul mot, ou un mot de même famille.": "没有结果。试试单个词语，或意思相近的词。",
  "Je cherche aussi dans la phonétique…": "同时在注音中查找……",
  "Aller à la page": "跳转到页",
  "{0} à {1}": "{0} 至 {1}",
  "Pages et juz de l'édition de Médine en Warsh, {0} pages. Une autre édition peut être décalée.": "页码与卷次依据麦地那瓦尔什版（{0} 页），其他版本可能略有出入。",
  "Indique une page entre {0} et {1}.": "请输入 {0} 至 {1} 之间的页码。",
  "Mes repères": "我的标记",
  "Supprimer ce repère": "删除此标记",
  "Repère supprimé.": "标记已删除。",
  "Poser un repère ici": "在此放置标记",
  "Un repère garde ta place. Il ne bouge que si tu le déplaces.": "标记会记住你的位置，只有你移动它时才会改变。",
  "Déplacer ce repère ici": "将此标记移到这里",
  "Nouveau repère": "新标记",
  "Un autre nom": "其他名称",
  "Poser": "放置",
  "Repère posé.": "标记已放置。",
  "En famille": "与家人一起",
  "Pour retrouver ta place : lecture, mémorisation, en famille.": "方便找回位置：诵读、背诵、与家人一起。",
  "Méditer le verset {0}": "参悟第 {0} 节",
  "Poser un signet au verset {0}": "为第 {0} 节添加书签",
  "Retirer le signet du verset {0}": "移除第 {0} 节的书签",
  "Partager le verset {0}": "分享第 {0} 节",
  "Verset {0} : mémoriser, répéter, poser un repère": "第 {0} 节：背诵、重复、放置标记",
  "Récite de mémoire, affiche pour vérifier, puis dis comment c'était. Un verset bien su revient de plus en plus tard, jusqu'à un an.": "先凭记忆诵读，再显示核对，然后说说情况如何。记得牢的经文间隔会越来越长，最长一年。",
  "C'est assez pour aujourd'hui. Ce qui reste attendra : les versets les plus fragiles reviendront les premiers.": "今天已经足够。其余的可以等待：最不牢固的经文会最先回来。",
  "Continuer un peu": "再复习一会儿",
  "Verset {0} à revoir": "第 {0} 节需重温",
  "Comment était-ce ?": "情况如何？",
  "Su": "记得",
  "Hésité": "有些迟疑",
  "Le verset d'avant, pour t'élancer :": "前一节，帮你起头：",
  "Récite ce passage de mémoire, puis affiche-le.": "凭记忆诵读这段经文，然后显示核对。",
  "Afficher le passage": "显示这段经文",
  "Le reste attend sans urgence : les plus fragiles d'abord, un peu chaque jour.": "其余的不必着急：最不牢固的先来，每天一点。",
  "Beaucoup de versets attendent. Garde quelques jours sans nouveau verset, ou révise un peu plus chaque jour : tout reviendra en place.": "有许多经文在等待。先停几天不背新经文，或每天多复习一点，一切都会恢复。",
  "Peu chaque jour vaut mieux que beaucoup d'un coup.": "每天一点，胜过一次很多。",
  "Ces versets reviendront demain.": "这些经文明天会再出现。",
  "Noté. Ce qui est à revoir revient demain.": "已记录。需重温的明天会再出现。",
  "Noté. Il reviendra un peu plus tôt.": "已记录。会稍早一些再出现。",
  "Ces alertes sonnent seulement quand NÛR est ouverte.": "这些提醒只在 NÛR 打开时响起。",
  "Les alertes de NÛR sonnent seulement quand l'application est ouverte. Pour être prévenu même quand elle est fermée, ajoute les prières à l'agenda de ton téléphone.": "NÛR 的提醒只在应用打开时响起。若想在关闭时也收到提醒，可将礼拜时间加入手机日历。",
  "Ajouter à mon agenda": "加入我的日历",
  "Les prières dans ton agenda": "将礼拜加入日历",
  "Horaires calculés pour :": "计算地点：",
  "Pour combien de jours ?": "多少天？",
  "Quand prévenir ?": "何时提醒？",
  "À l'heure": "准时",
  "{0} min avant": "提前 {0} 分钟",
  "Créer le fichier": "生成文件",
  "Ouvre ensuite le fichier : ton agenda propose d'ajouter les prières. Choisis si possible un agenda à part, tu pourras tout retirer d'un geste.": "然后打开文件：日历会提示添加礼拜。尽量选择单独的日历，以便一次全部移除。",
  "Selon le téléphone, l'agenda sonne, affiche un message ou reste muet : vérifie avec la prochaine prière.": "不同手机的日历可能响铃、显示消息或保持静音：请用下一次礼拜试一试。",
  "Si tu changes de ville ou de méthode, retire ces prières et refais le fichier.": "若更换城市或计算方法，请移除这些礼拜并重新生成文件。",
  "Choisis au moins une prière.": "请至少选择一次礼拜。",
  "Fichier créé. Ouvre-le pour l'ajouter à ton agenda.": "文件已生成。打开即可加入日历。",
  "Texte et numérotation : Warsh ʿan Nâfiʿ.": "经文与编号：瓦尔什传自纳菲仪。"
 },
 "ar": {
  "Chercher dans le Coran": "البحث في القرآن",
  "Chercher": "بحث",
  "Cherche un mot de la traduction, un mot arabe avec ou sans ses signes, ou ce que tu entends, écrit en lettres latines.": "ابحث عن كلمة من التفسير، أو كلمة عربية بالتشكيل أو بدونه، أو ما تسمعه مكتوبًا بحروف لاتينية.",
  "patience": "الصبر",
  "lumière": "نور",
  "parents": "الوالدين",
  "Juz et pages": "الأجزاء والصفحات",
  "Un mot, une sourate, {0}:{1}": "كلمة أو سورة أو {0}:{1}",
  "{0} versets trouvés": "عدد الآيات: {0}",
  "{0} verset trouvé": "عدد الآيات: {0}",
  "Page {0}": "صفحة {0}",
  "page {0}": "صفحة {0}",
  "Juz {0}": "الجزء {0}",
  "verset {0}": "الآية {0}",
  "Sourates": "السور",
  "Dans la numérotation de Warsh": "بترقيم رواية ورش",
  "Dans la numérotation de Ḥafṣ, la plus répandue": "بترقيم رواية حفص، وهي الأكثر انتشارًا",
  "Cette sourate compte {0} versets.": "عدد آيات هذه السورة: {0}.",
  "Rien pour cette recherche. Essaie un seul mot, ou un mot de même famille.": "لا نتيجة لهذا البحث. جرّب كلمة واحدة أو كلمة من الجذر نفسه.",
  "Je cherche aussi dans la phonétique…": "يجري البحث أيضًا في النطق اللاتيني…",
  "Aller à la page": "انتقل إلى الصفحة",
  "{0} à {1}": "{0} إلى {1}",
  "Pages et juz de l'édition de Médine en Warsh, {0} pages. Une autre édition peut être décalée.": "الصفحات والأجزاء حسب مصحف المدينة برواية ورش، {0} صفحات. قد تختلف في طبعة أخرى.",
  "Indique une page entre {0} et {1}.": "أدخل رقم صفحة بين {0} و{1}.",
  "Mes repères": "مواضعي",
  "Supprimer ce repère": "حذف هذه العلامة",
  "Repère supprimé.": "حُذفت العلامة.",
  "Poser un repère ici": "ضع علامة هنا",
  "Un repère garde ta place. Il ne bouge que si tu le déplaces.": "العلامة تحفظ موضعك، ولا تتغيّر إلا إذا نقلتها.",
  "Déplacer ce repère ici": "انقل هذه العلامة إلى هنا",
  "Nouveau repère": "علامة جديدة",
  "Un autre nom": "اسم آخر",
  "Poser": "ضع",
  "Repère posé.": "وُضعت العلامة.",
  "En famille": "مع العائلة",
  "Pour retrouver ta place : lecture, mémorisation, en famille.": "لتجد موضعك من جديد: القراءة، الحفظ، مع العائلة.",
  "Méditer le verset {0}": "تدبّر الآية {0}",
  "Poser un signet au verset {0}": "ضع إشارة عند الآية {0}",
  "Retirer le signet du verset {0}": "أزل الإشارة من الآية {0}",
  "Partager le verset {0}": "شارك الآية {0}",
  "Verset {0} : mémoriser, répéter, poser un repère": "الآية {0}: حفظ، تكرار، وضع علامة",
  "Récite de mémoire, affiche pour vérifier, puis dis comment c'était. Un verset bien su revient de plus en plus tard, jusqu'à un an.": "اتلُ من حفظك، ثم أظهر النص للتحقق، ثم قل كيف كان. الآية المتقنة تعود بعد مدة أطول فأطول، حتى سنة.",
  "C'est assez pour aujourd'hui. Ce qui reste attendra : les versets les plus fragiles reviendront les premiers.": "هذا يكفي لليوم. والباقي ينتظر: الآيات الأقل ثباتًا تعود أولًا.",
  "Continuer un peu": "واصل قليلًا",
  "Verset {0} à revoir": "الآية {0} تحتاج مراجعة",
  "Comment était-ce ?": "كيف كان الحفظ؟",
  "Su": "متقَن",
  "Hésité": "مع تردّد",
  "Le verset d'avant, pour t'élancer :": "الآية السابقة لتنطلق منها:",
  "Récite ce passage de mémoire, puis affiche-le.": "اتلُ هذا المقطع من حفظك، ثم أظهره.",
  "Afficher le passage": "أظهر المقطع",
  "Le reste attend sans urgence : les plus fragiles d'abord, un peu chaque jour.": "الباقي ينتظر بلا استعجال: الأقل ثباتًا أولًا، قليلًا كل يوم.",
  "Beaucoup de versets attendent. Garde quelques jours sans nouveau verset, ou révise un peu plus chaque jour : tout reviendra en place.": "آيات كثيرة تنتظر. خصّص أيامًا بلا حفظ جديد، أو راجع أكثر قليلًا كل يوم، وسيعود كل شيء إلى موضعه.",
  "Peu chaque jour vaut mieux que beaucoup d'un coup.": "القليل كل يوم خير من الكثير دفعة واحدة.",
  "Ces versets reviendront demain.": "ستعود هذه الآيات غدًا.",
  "Noté. Ce qui est à revoir revient demain.": "سُجّل. ما يحتاج مراجعة يعود غدًا.",
  "Noté. Il reviendra un peu plus tôt.": "سُجّل. سيعود قبل موعده بقليل.",
  "Ces alertes sonnent seulement quand NÛR est ouverte.": "هذه التنبيهات لا ترنّ إلا عندما يكون NÛR مفتوحًا.",
  "Les alertes de NÛR sonnent seulement quand l'application est ouverte. Pour être prévenu même quand elle est fermée, ajoute les prières à l'agenda de ton téléphone.": "تنبيهات NÛR لا ترنّ إلا عندما يكون التطبيق مفتوحًا. لتصلك التذكيرات وهو مغلق، أضف الصلوات إلى تقويم هاتفك.",
  "Ajouter à mon agenda": "أضف إلى تقويمي",
  "Les prières dans ton agenda": "الصلوات في تقويمك",
  "Horaires calculés pour :": "الأوقات محسوبة لـ:",
  "Pour combien de jours ?": "لكم يومًا؟",
  "Quand prévenir ?": "متى التذكير؟",
  "À l'heure": "في الوقت",
  "{0} min avant": "قبل {0} دقائق",
  "Créer le fichier": "أنشئ الملف",
  "Ouvre ensuite le fichier : ton agenda propose d'ajouter les prières. Choisis si possible un agenda à part, tu pourras tout retirer d'un geste.": "ثم افتح الملف: يقترح تقويمك إضافة الصلوات. اختر إن أمكن تقويمًا منفصلًا لتتمكّن من حذفها كلها مرة واحدة.",
  "Selon le téléphone, l'agenda sonne, affiche un message ou reste muet : vérifie avec la prochaine prière.": "حسب الهاتف، قد يرنّ التقويم أو يعرض رسالة أو يبقى صامتًا: تحقّق مع الصلاة القادمة.",
  "Si tu changes de ville ou de méthode, retire ces prières et refais le fichier.": "إذا غيّرت المدينة أو طريقة الحساب، فاحذف هذه الصلوات وأنشئ الملف من جديد.",
  "Choisis au moins une prière.": "اختر صلاة واحدة على الأقل.",
  "Fichier créé. Ouvre-le pour l'ajouter à ton agenda.": "أُنشئ الملف. افتحه لإضافته إلى تقويمك.",
  "Texte et numérotation : Warsh ʿan Nâfiʿ.": "النص والترقيم: ورش عن نافع."
 }
});
