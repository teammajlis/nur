/* NÛR : le chemin. Étapes (leçons, acte essentiel, quiz), quiz de passage, badge, ciel, rencontres de prière et palier Étoile.
   Le contenu est dans parcours.json et chemin.json ; l'application (app.js) prête ses fonctions par l'objet A.
   État gardé dans S.chemin : a = actes essentiels acquis, m et g = moments et gestes, et = stations de l'Étoile franchies, tour = les trois actes du jour, es = essais des quiz de passage. */
"use strict";
window.NurChemin = function (A) {
  var $ = A.$, $$ = A.$$, esc = A.esc, tr = A.tr, octo = A.octo, route = A.route, toast = A.toast;
  function S() { return A.S(); }
  function opt() { return A.OPT(); }
  function CJ() { var o = opt(); return (o && o.chemin) || null; }

  /* ---------------------------------------------------------------- état et reprise de l'ancienne progression */
  function C() {
    var s = S(); if (!s.chemin || typeof s.chemin !== "object") s.chemin = {};
    var c = s.chemin;
    ["a", "m", "g", "es", "tour"].forEach(function (k) { if (!c[k] || typeof c[k] !== "object") c[k] = {}; });
    if (typeof c.et !== "number") c.et = 0;
    if (!c.v && opt() && opt().parcours) { // une seule fois par profil : une étape déjà terminée reste allumée
      c.v = 1;
      A.paliers(opt()).forEach(function (p) { (p.etapes || []).forEach(function (et) { var k = p.id + "." + et.n; if (vieux(p.id, et) && !c.a[k]) c.a[k] = A.today(); }); });
      A.save();
    }
    return c;
  }
  function vieux(pid, et) { var P = S().parcours, q = P.quiz[pid + "." + et.n]; return !!(q && q.ok) && et.lecons.every(function (x, i) { return P.lecons[pid + "." + et.n + "." + (i + 1)]; }); }
  function E(pid, n) {
    var pal = A.palById(opt(), pid), c = CJ(); if (!pal || !pal.etapes || !c) return null;
    var et = pal.etapes[n - 1], x = c.etapes[pid] && c.etapes[pid][n - 1];
    return et && x ? { pid: pid, n: n, k: pid + "." + n, pal: pal, et: et, x: x, tot: pal.etapes.length } : null;
  }
  function tous(pid) { var pal = A.palById(opt(), pid); return ((pal && pal.etapes) || []).map(function (et) { return E(pid, et.n); }).filter(Boolean); }
  function passe(pid) { return !!S().parcours.declared[pid]; }
  function lecs(e) { var P = S().parcours.lecons; return e.et.lecons.filter(function (x, i) { return P[e.k + "." + (i + 1)]; }).length; }
  function quizOk(e) { var q = S().parcours.quiz[e.k]; return !!(q && q.ok) || passe(e.pid); }
  function lecOk(e) { return quizOk(e) || lecs(e) === e.et.lecons.length; }
  function rng(e) { var r = []; for (var i = e.x.rec[1]; i <= e.x.rec[2]; i++) r.push(i); return r; }
  function lu(e) { var L = A.kRead(e.x.rec[0]); return rng(e).every(function (a) { return L.indexOf(a) >= 0; }); }
  function acteOk(e) { return !!C().a[e.k] || passe(e.pid) || (e.x.acte === "reciter" && lu(e)); }
  function fait(e) { return quizOk(e) && acteOk(e); }
  function palier() { return A.curPalier(opt()); }
  function enEtoile() { var p = palier(); return !!p && p.id === "cheikh"; }
  function cur() { var p = palier(); if (!p || !p.etapes) return null; return tous(p.id).filter(function (e) { return !fait(e); })[0] || null; }
  function station(n) { var c = CJ(); return (c && c.stations[n - 1]) || null; }
  function stCur() { return C().et % 8 + 1; }
  /* le thème commun aux cinq onglets : l'étape en cours, ou la station du jour au palier Étoile ; m : une étape précise, « initie.3 » */
  function theme(m) {
    var r = /^([a-z]+)\.(\d+)$/.exec(m || ""), e = r ? E(r[1], +r[2]) : null;
    if (e) return e;
    if (enEtoile()) { var n = stCur(), x = station(n); return x ? { et0: true, n: n, k: "cheikh." + n, x: x, tot: 8, et: { titre: x.titre } } : null; }
    var p = palier(); return cur() || (p && p.etapes ? tous(p.id).pop() : null);
  }
  function pret() { return !!(opt() && opt().parcours && CJ()); }

  /* la prochaine étape, calculée au même endroit pour toute l'application */
  function acteHref(e) { return e.x.acte === "reciter" ? "#/parcours/" + e.pid + "/" + e.n + "/reciter" : e.x.acte === "prier" ? "#/parcours/" + e.pid + "/" + e.n : "#/" + e.x.acte + (cur() && cur().k === e.k ? "" : "?e=" + e.k); }
  function suite() {
    if (!pret()) return null;
    if (enEtoile()) { var s = station(stCur()); return { h: "#/etoile/" + s.n, o: "", t: esc(s.titre), k: "Station " + s.n + " sur 8" }; }
    var p = palier(), e = cur();
    if (!e) return { h: "#/parcours/" + p.id + "/passage", o: "#/apprendre", t: "Le quiz de passage", k: "Toutes les étoiles sont allumées" };
    var b = "#/parcours/" + e.pid + "/" + e.n, k = "Étape " + e.n + " sur " + e.tot;
    if (!lecOk(e)) { for (var i = 0; i < e.et.lecons.length; i++) if (!S().parcours.lecons[e.k + "." + (i + 1)]) return { h: b + "/" + (i + 1), o: "#/apprendre", t: esc(e.et.lecons[i].titre), k: k, g: "Leçon", e: e }; }
    if (!acteOk(e)) return { h: acteHref(e), o: e.x.acte === "prier" ? "#/" : "#/" + e.x.acte, t: acteTxt(e), k: k, e: e, acte: true };
    return { h: b + "/quiz", o: "#/apprendre", t: "Le quiz de l'étape", k: k, e: e };
  }

  /* ---------------------------------------------------------------- dessins */
  var IC = { apprendre: "M4 6.5c3-.8 6-.3 8 1.2 2-1.5 5-2 8-1.2V19c-3-.7-6-.2-8 1.2C10 18.8 7 18.3 4 19zM12 7.7v12.5", reciter: "M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3", mediter: "M12 3c.8 5.5 3.5 8.2 9 9-5.5.8-8.2 3.5-9 9-.8-5.5-3.5-8.2-9-9 5.5-.8 8.2-3.5 9-9z", aimer: "M12 20C5 15.500 3.500 12 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 3-1.500 6.500-8.500 11z", prier: "M4 20V11c0-4 5-5 8-8 3 3 8 4 8 8v9M4 20h16M9.500 20v-4a2.500 2.500 0 0 1 5 0v4", quiz: "M12 3l2 3.500 4-.5-.5 4L21 12l-3.500 2 .5 4-4-.5L12 21l-2-3.500-4 .5.5-4L3 12l3.500-2-.5-4 4 .5zM9 12l2.200 2.200L15 10" };
  var FL = '<svg class="fl" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* un nœud : plein = accompli (2), doré = à faire maintenant (1), gris = plus tard (0) */
  function noeud(st, n, z) {
    z = z || 30;
    return '<svg class="noeud" width="' + z + '" height="' + z + '" viewBox="0 0 30 30" aria-hidden="true"><path d="' + octo(15, 15, 13.5) + '" fill="' + (st === 2 ? "var(--or)" : "var(--bg)") + '" stroke="' + (st ? "var(--gold)" : "var(--mist)") + '" stroke-width="1.5"/><g transform="translate(8 8) scale(.583)" fill="none" stroke="' + (st === 2 ? "var(--onor)" : st ? "var(--gold)" : "var(--mist)") + '" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="' + (st === 2 ? "M5 12.5l5 5L19.500 7" : IC[n]) + '"/></g></svg>';
  }
  var oc = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var a = i * Math.PI / 4; return [50 + 45 * Math.sin(a), 50 - 45 * Math.cos(a)]; }), oi = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var a = (i + .5) * Math.PI / 4; return [50 + 31 * Math.sin(a), 50 - 31 * Math.cos(a)]; });
  var FIG = {
    initie: { p: [[50, 5], [60, 38], [95, 50], [60, 62], [50, 95], [40, 62], [5, 50], [40, 38], [50, 50]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] },
    intermediaire: { p: [[50, 95], [28, 86], [16, 66], [24, 46], [38, 30], [46, 5], [60, 24], [74, 44], [84, 66], [72, 86], [50, 68]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0]] },
    disciple: { p: [[50, 4], [36, 18], [22, 34], [28, 58], [22, 80], [36, 95], [64, 95], [78, 80], [72, 58], [78, 34], [64, 18], [50, 56]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 0], [2, 9], [4, 7]] },
    cheikh: { p: [], l: [] }
  };
  oc.forEach(function (a, i) { FIG.cheikh.p.push(a, oi[i]); }); for (var fi = 0; fi < 16; fi++) FIG.cheikh.l.push([fi, (fi + 1) % 16]);
  function rnd(i) { var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
  /* la figure d'un palier : une étoile par étape. ciel : sur fond de nuit, dans tous les thèmes */
  function fig(pid, on, o) {
    o = o || {}; var F = FIG[pid], s = "", or = o.ciel ? "#E6BE6A" : "var(--gold)", gris = o.ciel ? "#8FA3BF" : "var(--mist)", fond = o.ciel ? "#19315A" : "var(--bg)";
    function ok(i) { return on === true || on.indexOf(i) >= 0; }
    if (o.ciel) { s += '<rect x="-14" y="-4" width="128" height="108" rx="6" fill="#19315A"/>'; for (var i = 0; i < 34; i++) s += '<circle cx="' + (rnd(i + 3) * 124 - 12).toFixed(1) + '" cy="' + (rnd(i + 70) * 104 - 2).toFixed(1) + '" r="' + (i % 5 ? .35 : .6) + '" fill="#D5DFEA" opacity=".55"/>'; }
    F.l.forEach(function (l) { var a = F.p[l[0]], b = F.p[l[1]], y = ok(l[0]) && ok(l[1]), n = o.neuf === l[0] || o.neuf === l[1]; s += '<path d="M' + a + "L" + b + '" pathLength="1"' + (y && n ? ' class="trace"' : "") + ' fill="none" stroke="' + (y ? or : gris) + '" stroke-width="' + (y ? (o.t || .9) : o.px ? 2 : .5) + '"' + (y ? "" : ' stroke-dasharray=".02 .03" opacity=".7"') + "/>"; });
    F.p.forEach(function (P, i) { var c = o.ici === i; s += ok(i) ? '<path' + (o.neuf === i ? ' class="nait"' : "") + ' d="' + octo(P[0], P[1], o.neuf === i ? 6 : o.r || 4) + '" fill="' + or + '"/>' : '<path d="' + octo(P[0], P[1], (c ? 4 : 2) + (o.z || 0)) + '" fill="' + (c ? fond : gris) + '" stroke="' + (c ? or : "none") + '" stroke-width=".9"/>'; });
    return '<svg class="fig' + (o.cls ? " " + o.cls : "") + '"' + (o.px ? ' width="' + o.px + '" height="' + o.px + '"' : "") + ' viewBox="' + (o.ciel ? "-14 -4 128 108" : "-2 -2 104 104") + '" aria-hidden="true">' + s + "</svg>";
  }
  function allum(pid) {
    if (pid === "cheikh") { var n = C().et, r = []; for (var i = 0; i < 16; i++) if (n >= 8 ? (i % 2 === 1 || i / 2 < n % 8) : i % 2 === 0 && i / 2 < n) r.push(i); return r; }
    return tous(pid).map(function (e, i) { return fait(e) ? i : -1; }).filter(function (i) { return i >= 0; });
  }
  /* le badge : l'astrolabe gravé autour de la figure accomplie */
  function badge(pid, anim) {
    var t = "", F = FIG[pid]; function f(p) { return [(p[0] * .86 + 57).toFixed(1), (p[1] * .86 + 57).toFixed(1)]; }
    for (var i = 0; i < 72; i++) { var a = i * Math.PI / 36, r = i % 6 ? 93 : 90; t += "M" + (100 + Math.sin(a) * 96).toFixed(1) + " " + (100 - Math.cos(a) * 96).toFixed(1) + "L" + (100 + Math.sin(a) * r).toFixed(1) + " " + (100 - Math.cos(a) * r).toFixed(1); }
    return '<svg class="fig" viewBox="0 0 200 200" role="img" aria-label="Badge"><circle cx="100" cy="100" r="98" fill="#234A86" stroke="#E6BE6A" stroke-width="1.5"/><path d="' + t + '" stroke="#E6BE6A" stroke-width=".8"/><path d="' + octo(100, 100, 86) + '" fill="#0F2140" stroke="#E6BE6A" stroke-width="1.2"/><path d="' + octo(100, 100, 76) + '" fill="none" stroke="#3A5480"/><g fill="none" stroke="#E6BE6A" stroke-width="1.6">' +
      F.l.map(function (l) { return "<path" + (anim ? ' class="trace"' : "") + ' pathLength="1" d="M' + f(F.p[l[0]]) + "L" + f(F.p[l[1]]) + '"/>'; }).join("") + "</g>" +
      F.p.map(function (p, i) { return "<path" + (anim ? ' class="nait" style="animation-delay:' + (.3 + i * .12).toFixed(2) + 's"' : "") + ' d="' + octo(+f(p)[0], +f(p)[1], pid === "initie" && i === 8 ? 9 : 5) + '" fill="#E6BE6A"/>'; }).join("") + "</svg>";
  }

  /* ---------------------------------------------------------------- morceaux communs */
  var NOM = { reciter: "Réciter", mediter: "Méditer", aimer: "Aimer", prier: "Prier" };
  /* nom de sourate : complété après coup si le Coran n'est pas encore chargé (accueil) */
  function su(n) { var q = A.Q(); return q ? "<span>" + esc(q.byN[n].fr) + "</span>" : '<span data-su="' + n + '">…</span>'; }
  function recNom(x) { return x.nom ? "<span>" + esc(x.nom) + "</span>" : su(x.rec[0]); }
  function complete(r) {
    if (!$$("[data-su],[data-vs]", r).length) return;
    A.loadQ().then(function (q) {
      $$("[data-su]", r).forEach(function (e) { e.textContent = q.byN[+e.dataset.su].fr; A.i18n(e); });
      $$("[data-vs]", r).forEach(function (e) { var p = e.dataset.vs.split(":"); e.innerHTML = verset(q, +p[0], +p[1]); A.i18n(e); });
    }).catch(function () {});
  }
  function acteTxt(e) { return e.x.acte === "reciter" ? "<span>Réciter " + recNom(e.x).replace(/<[^>]*>/g, "") + "</span>" : e.x.acte === "mediter" ? "Méditer un verset" : e.x.acte === "prier" ? (A.fPause() ? "Une parole de rappel" : "Accomplir une prière") : "Un geste pour quelqu'un"; }
  function verset(q, s, a) {
    var t = q.byN[s].v.filter(function (v) { return v[0] === a; })[0];
    return '<div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(t ? t[1] : "") + "</div>" + A.phonLine(s, a, q) + '<p class="ref dots"><span>' + esc(q.byN[s].fr) + "</span> <span>Verset " + a + "</span></p>";
  }
  function versetPlus(s, a) { var q = A.Q(); return q ? "<div>" + verset(q, s, a) + "</div>" : '<div data-vs="' + s + ":" + a + '"></div>'; }
  function rang(href, svg, k, t, cls) { return (href ? '<a href="' + href + '"' : "<div") + ' class="rang' + (cls ? " " + cls : "") + '">' + svg + "<span><small>" + k + "</small><b>" + t + "</b></span>" + (href ? FL + "</a>" : "</div>"); }
  function miniFig(px) { var p = palier(), c = cur(); return fig(p.id, allum(p.id), { ici: p.id === "cheikh" ? (stCur() - 1) * 2 : c ? c.n - 1 : -1, r: 8, z: 4, t: 3, px: px }); }
  /* le fil : le même repère, au même endroit, dans chaque onglet */
  function fil(ici) {
    var n = suite(); if (!n) return ""; var la = n.acte && n.o === ici && ici !== "#/reciter";
    return rang(la ? "" : n.h, miniFig(42), la ? "C'est ici, dans cette page" : "<span>" + n.k + "</span>" + (n.g ? " · <span>" + n.g + "</span>" : ""), n.t, "fil");
  }
  function trois(e) {
    var q = quizOk(e), l = lecOk(e), a = acteOk(e), st = [l ? 2 : 1, a ? 2 : l ? 1 : 0, q ? 2 : l && a ? 1 : 0], n = e.et.lecons.length;
    return '<div class="trois"><div class="' + (l ? "ok" : "") + '">' + noeud(st[0], "apprendre") + "<b>Leçons</b><small>" + (l ? "faites" : lecs(e) + " sur " + n) + '</small></div><div class="' + (a ? "ok" : "") + '">' + noeud(st[1], e.x.acte) + "<b>Acte essentiel</b><small>" + (a ? "accompli" : acteTxt(e)) + "</small></div><div>" + noeud(st[2], "quiz") + "<b>Quiz</b><small>" + (q ? "réussi" : e.et.quiz.length + " questions") + "</small></div></div>";
  }
  function role(t, o) { return t.et0 ? (t.x.acte === o ? "Acte essentiel de ta station" : "En écho à ta station") : t.x.acte === o ? (acteOk(t) ? "Acte essentiel, accompli" : "Acte essentiel de l'étape " + t.n) : "En écho à l'étape " + t.n + ", si tu veux"; }
  var NOTE = '<p class="muted small">Texte sourcé, proposé par NÛR. Il n\'a pas encore été relu par l\'imam garant.</p>';

  /* ---------------------------------------------------------------- le lien : un acte fait n'importe où est reconnu partout */
  function fete(html) {
    var o = $(".fete"); if (o) o.remove();
    var d = document.createElement("div"); d.className = "fete"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", tr("Une étoile s'allume")); d.innerHTML = "<div>" + html + "</div>";
    function clore() { d.remove(); $("#main").inert = false; $("#tabs").inert = false; $("#top").inert = false; }
    document.body.appendChild(d); A.i18n(d); ["#main", "#tabs", "#top"].forEach(function (s) { $(s).inert = true; });
    A.onLeave(clore);
    $$("a", d).forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); var h = a.getAttribute("href"); clore(); if (A.curH() === h) A.render(); else location.hash = h; }; });
    var b = $("a", d); if (b) b.focus({ preventScroll: true });
  }
  function etoile(e) {
    var n = suite(), fin = !cur(), L = allum(e.pid);
    fete(fig(e.pid, L, { neuf: e.n - 1, ciel: 1 }) + '<h2>Une étoile s\'allume</h2><p class="muted">' + esc(e.et.titre) + "</p><p>" + (fin ? "Ta figure est complète. Un dernier quiz ouvre le palier suivant." : "C'est assez pour aujourd'hui, si tu le souhaites. Ton chemin t'attendra ici.") + '</p><a class="btn" href="' + n.h + '">' + (fin ? "Aller au quiz de passage" : "<span>Continuer :</span> <span>" + (cur() ? esc(cur().et.titre) : n.t) + "</span>") + '</a><a class="btn alt" href="#/">M\'arrêter là</a>');
  }
  /* sauve un acte essentiel ; renvoie vrai si une étoile s'est allumée */
  function acte(e, msg) {
    A.pas("a");
    var av = fait(e), deja = !!C().a[e.k]; C().a[e.k] = C().a[e.k] || A.today(); A.addStar(); A.save();
    if (!av && fait(e)) { etoile(e); return true; }
    toast(deja ? "Que Dieu l'accepte de toi." : msg || (lecOk(e) ? "Reconnu dans ton chemin. Place au quiz." : "Reconnu dans ton chemin.")); return false;
  }
  var attente = null, avant = {};
  /* appelé par le lecteur à chaque verset marqué, où que ce soit dans l'application */
  function versets() {
    clearTimeout(attente); attente = setTimeout(function () {
      A.loadOpt().then(function () {
        if (!pret()) return; var c = C(), neuf = [];
        ["initie", "intermediaire", "disciple"].forEach(function (pid) { tous(pid).forEach(function (e) { if (e.x.acte === "reciter" && !c.a[e.k] && lu(e)) { c.a[e.k] = A.today(); neuf.push(e); } }); });
        if (!neuf.length) return; A.addStar(); A.save();
        var et = neuf.filter(function (e) { return quizOk(e) && !passe(e.pid); })[0], h = A.curH();
        if (/^#\/(parcours|rencontre|reciter$|apprendre|$)/.test(h)) A.render();
        if (et) setTimeout(function () { etoile(et); }, 80);
        else if (!passe(neuf[0].pid)) toast(cur() && lecOk(neuf[0]) ? "Reconnu dans ton chemin. Place au quiz." : "Reconnu dans ton chemin.");
      });
    }, 120);
  }
  function priere() { // une prière vient d'être cochée, sur une rencontre ou dans la page Prière
    setTimeout(function () { A.loadOpt().then(function () { if (!pret()) return; var e = cur(); if (e && e.x.acte === "prier" && !C().a[e.k]) acte(e); }); }, 60);
  }

  /* ---------------------------------------------------------------- Apprendre : le chemin du palier */
  function cheminHTML(pal) {
    if (!pret()) return "";
    if (pal.id === "cheikh") return etoileHTML();
    var L = tous(pal.id), c = cur(), H = 84, h = L.length * H + 96, dec = passe(pal.id), op = L.every(fait), s = "", b = "";
    function X(i) { return 50 + 30 * Math.sin(i * 1.05 + .4); } function Y(i) { return 40 + i * H; }
    L.forEach(function (e, i) { var x2 = i + 1 < L.length ? X(i + 1) : 50, y2 = i + 1 < L.length ? Y(i + 1) : Y(L.length) + 8, ok = fait(e) && (i + 1 >= L.length || fait(L[i + 1])); s += '<path d="M' + X(i).toFixed(2) + " " + Y(i) + "L" + x2.toFixed(2) + " " + y2 + '" stroke="' + (ok ? "var(--gold)" : "var(--line)") + '"' + (ok ? "" : ' stroke-dasharray="3 5"') + "/>"; });
    L.forEach(function (e, i) {
      var ok = fait(e), ici = c && c.k === e.k, x = X(i), g = x > 50, R = ici ? 19 : 14;
      b += '<a class="et' + (g ? " g" : "") + (ici ? " ici" : "") + '" href="#/parcours/' + e.pid + "/" + e.n + '" style="top:' + (Y(i) - 28) + "px;" + (g ? "left:0;right:calc(" + (100 - x).toFixed(2) + "% - 22px)" : "right:0;left:calc(" + x.toFixed(2) + "% - 22px)") + '"><svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path d="' + octo(22, 22, R) + '" fill="' + (ok ? "var(--or)" : "var(--bg)") + '" stroke="' + (ok || ici ? "var(--gold)" : "var(--mist)") + '" stroke-width="' + (ici ? 2.2 : 1.4) + '"/>' +
        (ok ? '<path d="M17 22.5l3.600 3.600l6.500-7" fill="none" stroke="var(--onor)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' : '<text x="22" y="' + (ici ? 27.5 : 26.5) + '" text-anchor="middle" font-size="' + (ici ? 16 : 13) + '" font-weight="700" fill="' + (ici ? "var(--gold)" : "var(--muted)") + '">' + e.n + "</text>") +
        '</svg><span dir="auto"><b>' + esc(e.et.titre) + "</b><small>" + (ok ? "Étoile allumée" : ici ? "Tu en es ici" : acteOk(e) ? "Acte déjà reconnu" : e.et.lecons.length + " leçons, un acte, un quiz") + "</small></span></a>";
    });
    var suiv = { initie: "Il ouvre le palier Flamme et ton premier badge.", intermediaire: "Il ouvre le palier Lanterne et ton deuxième badge.", disciple: "Il ouvre le palier Étoile et ton troisième badge." }[pal.id];
    return (pal.but ? '<p class="muted">' + esc(pal.but) + "</p>" : "") + '<div class="chm" style="height:' + h + 'px"><svg viewBox="0 0 100 ' + h + '" preserveAspectRatio="none" aria-hidden="true">' + s + "</svg>" + b + "</div>" +
      '<a class="porte" href="' + (dec ? "#/constellation" : "#/parcours/" + pal.id + "/passage") + '">' + (dec ? badge(pal.id) : '<svg class="fig" viewBox="0 0 72 72" aria-hidden="true"><path d="' + octo(36, 36, 32) + '" fill="var(--bg)" stroke="' + (op ? "var(--gold)" : "var(--mist)") + '" stroke-width="2"/><path d="' + octo(36, 36, 20) + '" fill="none" stroke="' + (op ? "var(--gold)" : "var(--mist)") + '" stroke-width="1.5"/></svg>') +
      "<b>" + (dec ? "Badge obtenu" : "Quiz de passage") + "</b><small>" + (dec ? "Le palier suivant est ouvert." : suiv) + "</small>" + (op || dec ? "" : "<small>Tu connais déjà ce palier ? Passe-le tout de suite.</small>") + "</a>";
  }

  /* v2.24.0 : la hauteur de chaque étape suit son texte ; agrandi, il ne recouvre plus l'étape suivante */
  function poseChemin(r) {
    var ch = $(".chm", r); if (!ch) return;
    function pose() {
      if (!ch.isConnected) return;
      var E1 = $$(".et", ch), P = $$("svg path", ch).slice(0, E1.length), V = $("svg", ch), y = 12, C1 = E1.map(function (a) { var h = a.offsetHeight, k = Math.max(84, h + 20), c = y + k / 2 - 14; a.style.top = Math.round(c - h / 2) + "px"; y += k; return Math.round(c); }), H = y + 84;
      if (V.getAttribute("viewBox") === "0 0 100 " + H && ch.dataset.p === C1.join()) return;
      ch.dataset.p = C1.join(); ch.style.height = H + "px"; V.setAttribute("viewBox", "0 0 100 " + H);
      P.forEach(function (p, i) { var m = p.getAttribute("d").match(/[\d.]+/g); p.setAttribute("d", "M" + m[0] + " " + C1[i] + "L" + m[2] + " " + (i + 1 < C1.length ? C1[i + 1] : H - 40)); });
    }
    pose(); if (!window.ResizeObserver) return;
    var o = new ResizeObserver(pose); o.observe(ch); $$(".et", ch).forEach(function (a) { o.observe(a); }); A.onLeave(function () { o.disconnect(); });
  }

  /* ---------------------------------------------------------------- une étape */
  var NOP = { title: "Mon parcours", html: '<div class="callout warn">Le parcours n\'a pas pu être chargé : une connexion est nécessaire au premier chargement.</div><p><a class="btn" href="#/">Retour à l\'accueil</a></p>', back: "#/apprendre", tab: "#/apprendre" };
  route(/^\/parcours$/, function () { A.navReplace("#/apprendre"); return { title: "Apprendre", html: "" }; });
  route(/^\/parcours\/([a-z]+)\/(\d+)$/, function (m) {
    return Promise.all([A.loadOpt(), A.loadQ()]).then(function () {
      var e = pret() && E(m[1], +m[2]); if (!e) return NOP;
      var b = "#/parcours/" + e.pid + "/" + e.n, c = cur(), ici = c && c.k === e.k, n = ici ? suite() : null, ok = acteOk(e), pri = e.x.acte === "prier", pause = A.fPause();
      var nx = E(e.pid, e.n + 1), html = '<p class="muted dots"><span>' + esc(e.pal.nom) + "</span><span>Étape " + e.n + " sur " + e.tot + "</span></p><h2>" + esc(e.et.titre) + "</h2><p>" + esc(e.et.resume || "") + '</p><section class="hero etape">' + trois(e) +
        (fait(e) ? '<p class="center">Ton étoile est allumée.</p>' + (nx ? '<a class="btn" href="#/parcours/' + e.pid + "/" + nx.n + '">Étape suivante</a>' : '<a class="btn" href="#/apprendre">Voir mon chemin</a>') : n && !(n.acte && pri) ? '<a class="btn" href="' + n.h + '">' + (lecs(e) || ok || quizOk(e) ? "Continuer" : "Commencer") + "</a>" : n ? "" : '<a class="btn" href="' + (lecOk(e) ? (ok ? b + "/quiz" : pri ? "#pri" : acteHref(e)) : b + "/1") + '">Commencer</a>') + "</section>";
      html += "<h3>Leçons</h3><ul class=\"list plate\">" + e.et.lecons.map(function (l, i) { var dn = !!S().parcours.lecons[e.k + "." + (i + 1)] || quizOk(e); return "<li><a href=\"" + b + "/" + (i + 1) + '">' + noeud(dn ? 2 : 0, "apprendre", 28) + '<span class="nm">' + esc(l.titre) + "</span>" + FL + "</a></li>"; }).join("") + "</ul>";
      html += '<h3 id="pri">Acte essentiel</h3>' + (pri ? '<div class="card">' + (ok ? "<p><strong>Accompli.</strong> Chaque prière te ramène à Lui.</p>" : pause ? "<p>Pendant ta pause, une parole de rappel tient lieu d'acte. Dis-la doucement, autant que tu le souhaites.</p>" + dhikrHTML(e.x.dk) + '<p><button class="btn" id="ap">J\'ai pris ce moment</button></p>' : "<p>Accomplis une prière à son heure. Dès que tu la coches, l'acte est reconnu ici.</p><p class=\"row\"><button class=\"btn\" id=\"ap\">J'ai accompli une prière</button><a class=\"btn alt\" href=\"#/guide\">Ouvrir le guide de la prière</a></p>") + "</div>" :
        '<ul class="list plate"><li><a href="' + acteHref(e) + '">' + noeud(ok ? 2 : 0, e.x.acte, 28) + '<span class="nm"><span>' + acteTxt(e) + "</span><small>" + (ok ? "Reconnu dans ton chemin" : e.x.acte === "aimer" ? esc(e.x.geste) : e.x.acte === "mediter" ? "Dans l'onglet Méditer" : "Verset après verset, à voix haute") + "</small></span>" + FL + "</a></li></ul>") + (pri || e.x.acte === "aimer" ? NOTE : "");
      html += '<h3>Quiz</h3><ul class="list plate"><li><a href="' + b + '/quiz">' + noeud(quizOk(e) ? 2 : 0, "quiz", 28) + '<span class="nm">' + (quizOk(e) ? "Réussi, à refaire quand tu veux" : e.et.quiz.length + " questions") + (lecOk(e) ? "" : "<small>Tu connais déjà le sujet ? Passe-le tout de suite.</small>") + "</span>" + FL + '</a></li><li><a href="' + b + '/fiches">' + noeud(0, "apprendre", 28) + '<span class="nm">Fiches de révision</span>' + FL + "</a></li></ul>";
      return { title: "Étape " + e.n, html: html, back: "#/apprendre?p=" + e.pid, tab: "#/apprendre", bind: function (r) {
        var p = $("#ap", r); if (p) p.onclick = function () { if (!acte(e)) A.render(); };
        var cm = $('a[href="#pri"]', r); if (cm) cm.onclick = function (ev) { ev.preventDefault(); $("#pri", r).scrollIntoView({ block: "start" }); };
      } };
    });
  });
  route(/^\/parcours\/([a-z]+)\/(\d+)\/(\d+)$/, function (m) {
    return Promise.all([A.loadQ(), A.loadOpt()]).then(function (res) {
      var q = res[0], e = pret() && E(m[1], +m[2]), i = +m[3], l = e && e.et.lecons[i - 1]; if (!l) return NOP;
      var b = "#/parcours/" + e.pid + "/" + e.n, L = A.LETTERS, tot = e.et.lecons.length;
      var html = '<div class="pg"><i style="width:' + Math.round(100 * i / tot) + '%"></i></div><p class="muted">Leçon ' + i + " sur " + tot + '</p><div class="lesson"><h2>' + esc(l.titre) + "</h2>" + l.texte.map(function (p) { return "<p>" + esc(A.lecon(p)) + "</p>"; }).join("");
      if (l.lettres) html += '<div class="lgrid">' + L.slice(l.lettres[0], l.lettres[1]).map(function (t, k) {
        return '<div class="lcard"><div class="lg ar" lang="ar">' + t[0] + "</div><div><strong>" + esc(t[1]) + '</strong> <span class="pill">' + esc(t[2]) + '</span><div class="muted">' + esc(t[3]) + '</div></div><button class="ib" data-say="' + (l.lettres[0] + k) + '" aria-label="Écouter la lettre ' + esc(t[1]) + '">▶</button></div>';
      }).join("") + "</div>";
      if (l.versets) {
        var sv = q.byN[l.versets.s];
        html += '<div class="card">' + l.versets.a.map(function (a, k) {
          var v = sv.v.filter(function (z) { return z[0] === a; })[0];
          return '<div class="vline"><div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v ? v[1] : "") + "</div>" + A.phonLine(sv.n, a, q) + '<div class="trfr">' + esc(l.versets.sens[k] || "") + "</div></div>";
        }).join("") + "</div>" + A.arSeulHTML() + '<p class="muted"><span>Texte : riwaya de Warsh ʿan Nâfiʿ.</span> <span>' + A.NOTE_PHON + "</span> <span>Le sens en français est une formulation approchée, rédigée pour NÛR.</span></p>";
      }
      html += A.motsHTML(l.mots) + (l.source ? '<p class="muted">Source : ' + esc(l.source) + "</p>" : "") + '<div class="callout"><strong>À retenir.</strong> ' + esc(l.retenir || "") + "</div>" +
        (l.lien ? '<p><a class="btn alt" href="' + esc(l.lien.href) + '">' + esc(l.lien.txt) + "</a></p>" : "") + "</div>" + (l.texte.some(function (p) { return A.lecon(p) !== p; }) ? NOTE : A.NOTE_VALIDATION) + '<p class="muted">Audio de la leçon : à venir, après accord des ayants droit.</p><button class="btn plein" id="fin">J\'ai compris</button>';
      return { title: "Leçon", html: html, back: b, tab: "#/apprendre", bind: function (r) {
        A.bindArSeul(r);
        $("#fin", r).onclick = function () {
          var k = e.k + "." + i, neuf = !S().parcours.lecons[k]; if (neuf) { S().parcours.lecons[k] = A.today(); A.addStar(); A.save(); } A.pas("a");
          if (i < tot) { location.hash = b + "/" + (i + 1); return; }
          var c = cur(); if (!c || c.k !== e.k) { location.hash = b; return; }
          if (neuf) toast(acteOk(e) ? "Leçons faites, et ton acte était déjà reconnu." : "Leçons faites. Place à l'acte essentiel."); location.hash = suite().h;
        };
      } };
    });
  });
  /* réciter le passage de l'étape, verset après verset ; les versets sont ceux du suivi de lecture de toute l'application */
  route(/^\/parcours\/([a-z]+)\/(\d+)\/reciter$/, function (m) {
    return Promise.all([A.loadQ(), A.loadOpt()]).then(function (res) {
      var q = res[0], e = pret() && E(m[1], +m[2]); if (!e) return NOP;
      var sn = e.x.rec[0], s = q.byN[sn], R = rng(e), L = A.kRead(sn), tout = lu(e), entier = R.length === s.v.length;
      var html = '<p class="muted">Touche chaque verset après l\'avoir dit. La phonétique t\'aide à commencer.</p><div class="row between"><div class="dots"><span>' + esc(s.fr) + "</span><span>" + (entier ? R.length + " versets" : "versets " + R[0] + " à " + R[R.length - 1]) + "</span></div>" + A.arSeulHTML() + "</div>" + (R[0] === 1 && sn !== 1 ? A.basmalaHTML(q, sn) : "") +
        '<div class="vsl">' + s.v.filter(function (v) { return R.indexOf(v[0]) >= 0; }).map(function (v) {
          var on = L.indexOf(v[0]) >= 0; return '<div class="vs"><button type="button" class="dit" data-v="' + v[0] + '" aria-pressed="' + on + '"><span class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v[1]) + "</span>" + A.phonLine(sn, v[0], q) + '</button><button class="ib" data-play="' + v[0] + '" aria-label="Écouter le verset ' + v[0] + '">▶</button></div>';
        }).join("") + "</div>" + (tout ? '<a class="btn plein" href="' + (cur() && cur().k === e.k ? suite().h : "#/parcours/" + e.pid + "/" + e.n) + '">Continuer mon chemin</a>' : '<button class="btn plein" id="tout">J\'ai tout récité</button>') +
        '<p class="muted"><span>Texte : riwaya de Warsh ʿan Nâfiʿ.</span> <span>' + A.NOTE_PHON + "</span></p>";
      return { title: e.x.nom || s.fr, html: html, back: "#/parcours/" + e.pid + "/" + e.n, tab: "#/reciter", bind: function (r) {
        A.bindArSeul(r);
        $$("[data-v]", r).forEach(function (b) { b.onclick = function () { var a = +b.dataset.v; A.kMark(sn, a); S().last = { s: sn, a: a }; A.save(); b.setAttribute("aria-pressed", A.kRead(sn).indexOf(a) >= 0); A.creditReading(); if (lu(e) && !tout) { tout = true; if (C().a[e.k]) A.render(); } }; });
        $$("[data-play]", r).forEach(function (b) { b.onclick = function () { A.playVerse(sn, +b.dataset.play); }; });
        var t = $("#tout", r); if (t) t.onclick = function () { R.forEach(function (a) { A.kMark(sn, a, true); }); S().last = { s: sn, a: R[R.length - 1] }; A.save(); A.creditReading(); if (C().a[e.k]) A.render(); };
      } };
    });
  });

  /* ---------------------------------------------------------------- quiz : une question à la fois ; à l'étape, une question manquée revient plus loin */
  var Z = null;
  function quiz(id, L, o) {
    if (!Z || Z.id !== id) Z = { id: id, f: L.slice(), n: 0, bon: 0, tot: L.length, rep: null, rat: [] };
    var x = Z.f[0], vu = Z.rep !== null, juste = Z.rep === x.r;
    return { title: o.t, back: o.back, tab: "#/apprendre", html: '<div class="pg"><i style="width:' + Math.round(100 * Z.n / Z.tot) + '%"></i></div><p class="muted">Question ' + Math.min(Z.n + 1, Z.tot) + " sur " + Z.tot + '</p><h2 class="qq">' + esc(x.q) + "</h2>" +
      x.c.map(function (c, j) { return '<button type="button" class="rep' + (vu ? (j === x.r ? " ok" : j === Z.rep ? " no" : "") : "") + '" data-r="' + j + '"' + (vu ? " disabled" : "") + "><span>" + esc(c) + "</span></button>"; }).join("") +
      (vu ? '<p role="status" id="fb"><b>' + (juste ? "Oui." : "Pas encore.") + "</b> <span>" + (juste ? "" : o.sec ? "La bonne réponse est en doré." : "La bonne réponse est en doré. La question reviendra un peu plus loin.") + '</span></p><button class="btn plein" id="nx">Suivant</button>' : "") + (o.note || ""),
      bind: function (r) {
        $$("[data-r]", r).forEach(function (b) { b.onclick = function () { Z.rep = +b.dataset.r; if (Z.rep === x.r) { if (Z.rat.indexOf(x) < 0) Z.bon++; } else if (Z.rat.indexOf(x) < 0) Z.rat.push(x); A.render(); }; });
        var nx = $("#nx", r); if (!nx) return;
        setTimeout(function () { if (nx.isConnected) { nx.scrollIntoView({ block: "nearest" }); nx.focus({ preventScroll: true }); } }, 120);
        nx.onclick = function () { Z.f.shift(); Z.rep = null; if (juste || o.sec) Z.n++; else Z.f.push(x); if (Z.f.length) { A.render(); $("#main").scrollTop = 0; return; } var z = Z; Z = null; o.fin(z); };
      } };
  }
  route(/^\/parcours\/([a-z]+)\/(\d+)\/quiz$/, function (m) {
    return A.loadOpt().then(function () {
      var e = pret() && E(m[1], +m[2]); if (!e) return NOP; var b = "#/parcours/" + e.pid + "/" + e.n;
      return quiz(e.k, e.et.quiz, { t: "Quiz, étape " + e.n, back: b, fin: function (z) {
        A.pas("a"); var av = fait(e), P = S().parcours, p = P.quiz[e.k] || {}, pct = Math.round(100 * z.bon / z.tot); P.quiz[e.k] = { ok: true, best: Math.max(p.best || 0, pct) };
        e.et.lecons.forEach(function (l, i) { var k = e.k + "." + (i + 1); if (!P.lecons[k]) P.lecons[k] = A.today(); }); if (e.x.acte === "reciter" && lu(e) && !C().a[e.k]) C().a[e.k] = A.today(); A.addStar(); A.save();
        var c = cur(); if (av) { toast("Bien retenu."); A.navReplace(b); }
        else if (fait(e)) { A.navReplace(b); setTimeout(function () { etoile(e); }, 380); }
        else { toast("Quiz réussi. Il reste l'acte essentiel."); A.navReplace(c && c.k === e.k ? suite().h : b); }
      } });
    });
  });
  /* quiz de passage : dix questions du palier, huit bonnes réponses ; à chaque essai, d'autres questions */
  var rv = null;
  route(/^\/parcours\/([a-z]+)\/passage$/, function (m) {
    return A.loadOpt().then(function () {
      var pid = m[1], L = pret() ? tous(pid) : []; if (!L.length) return NOP;
      var pal = A.palById(opt(), pid), id = "p." + pid, back = "#/apprendre?p=" + pid, P = A.paliers(opt()), sv = P[P.map(function (x) { return x.id; }).indexOf(pid) + 1];
      if (rv && rv.pid === pid) return { title: "Quiz de passage", back: back, tab: "#/apprendre", html: '<h2>Tu y es presque</h2><p>Voici les étapes à relire. Ensuite, le quiz t\'attend, autant de fois que tu veux.</p><ul class="list plate">' + rv.L.map(function (n) { var e = E(pid, n); return '<li><a href="#/parcours/' + pid + "/" + n + '/1">' + noeud(1, "apprendre", 28) + '<span class="nm">' + esc(e.et.titre) + "<small>Étape " + n + "</small></span>" + FL + "</a></li>"; }).join("") + '</ul><button class="btn plein" id="cg">Reprendre le quiz</button>', bind: function (r) { $("#cg", r).onclick = function () { rv = null; depart(); }; } };
      function depart() {
        var t = C().es[pid] || 0, Q = []; C().es[pid] = t + 1; A.save();
        for (var i = 0; i < 10; i++) { var e = L[(i + t) % L.length], z = e.et.quiz, k = (i * 2 + 1 + t + (i >= L.length ? 1 : 0)) % z.length; Q.push({ q: z[k].q, c: z[k].c, r: z[k].r, n: e.n }); }
        Z = { id: id, f: Q, n: 0, bon: 0, tot: 10, rep: null, rat: [] }; A.render(); $("#main").scrollTop = 0;
      }
      if (!Z || Z.id !== id) return { title: "Quiz de passage", back: back, tab: "#/apprendre", html: fig(pid, allum(pid), { ciel: 1, cls: "moy" }) + '<h2 class="dots2"><span>' + esc(pal.nom) + "</span> → <span>" + esc(sv ? sv.nom : "") + '</span></h2><p>Dix questions tirées de tes étapes. Huit bonnes réponses ouvrent le palier suivant.</p><p class="muted">Rien n\'est perdu si tu n\'y es pas encore : l\'application te montre les leçons à revoir, et tu reviens quand tu veux.</p><button class="btn plein" id="cg">Commencer</button>', bind: function (r) { $("#cg", r).onclick = depart; } };
      return quiz(id, [], { sec: true, t: "Quiz de passage", back: back, fin: function (z) {
        if (z.bon < 8) { rv = { pid: pid, L: z.rat.map(function (x) { return x.n; }).filter(function (n, i, T) { return T.indexOf(n) === i; }).sort(function (a, b) { return a - b; }) }; A.render(); $("#main").scrollTop = 0; return; }
        var neuf = !passe(pid); if (neuf) { S().parcours.declared[pid] = { date: A.today(), imam: "" }; A.addStar(); A.save(); }
        A.navReplace("#/constellation"); setTimeout(function () { feteBadge(pid); }, 380);
      } });
    });
  });
  var LUM = { initie: "« Allah est la Lumière des cieux et de la terre. »", intermediaire: "« Un arbre béni […] dont l'huile semble éclairer sans même que le feu la touche. »", disciple: "« Sa lumière est semblable à une niche où se trouve une lampe. »", cheikh: "« Lumière sur lumière. »" };
  function feteBadge(pid) { var pal = A.palById(opt(), pid), n = suite(); fete(badge(pid, true) + '<div class="mont"><h2>' + esc(pal.nom) + "</h2><p>" + LUM[pid] + '</p><p class="muted small">Sourate An-Nour, verset 35. Chaque palier dévoile une part du verset de la Lumière.</p>' + NOTE + '</div><a class="btn" href="' + n.h + '">Ouvrir le palier suivant</a><a class="btn alt" href="#/constellation">Voir mon ciel</a>'); }

  /* ---------------------------------------------------------------- mon ciel */
  route(/^\/constellation$/, function () {
    return A.loadOpt().then(function () {
      if (!pret()) return NOP;
      var p = palier(), c = cur(), on = allum(p.id), et = p.id === "cheikh", D = S().parcours.declared, n = A.stars().length, kid = A.isChild();
      function dt(d) { return esc(String(d).split("-").reverse().join("/")); }
      var ciel = fig(p.id, on, { ciel: 1, cls: "grand", ici: et ? (stCur() - 1) * 2 : c ? c.n - 1 : -1 }) + "<h2>" + esc(p.nom) + "</h2>" + (et ? '<p><span>Station ' + stCur() + " sur 8</span> · <span>Tour " + (Math.floor(C().et / 8) + 1) + "</span></p>" : "<p>" + on.length + (on.length > 1 ? " étoiles" : " étoile") + " sur " + p.etapes.length + "</p>") + '<p class="muted">Une étoile allumée ne s\'éteint jamais.</p>' +
        (et ? '<a class="btn plein" href="#/etoile">Ouvrir le palier Étoile</a>' : '<ul class="list plate">' + tous(p.id).map(function (e) { var ok = fait(e); return '<li><a href="#/parcours/' + e.pid + "/" + e.n + '">' + noeud(ok ? 2 : c && c.k === e.k ? 1 : 0, e.x.acte, 28) + '<span class="nm">' + esc(e.et.titre) + (ok && C().a[e.k] ? "<small>" + dt(C().a[e.k]) + "</small>" : "") + "</span>" + FL + "</a></li>"; }).join("") + "</ul>");
      var bad = A.paliers(opt()).map(function (x) {
        var d = D[x.id]; if (!d) return '<div class="fg">' + fig(x.id, allum(x.id), {}) + "<div><strong>" + esc(x.nom) + '</strong><div class="muted">' + (x.id === p.id ? "En cours" : x.etapes ? x.etapes.length + " étoiles" : "La figure de l'emblème de NÛR") + "</div></div></div>";
        return '<div class="fg">' + badge(x.id) + "<div><strong>" + esc(x.nom) + "</strong><div>" + LUM[x.id] + '</div><div class="muted small">Obtenu le ' + dt(d.date) + "</div>" + (kid ? "" : '<details><summary>Récitation entendue par un imam</summary><p class="muted small">Facultatif. Tu peux noter le nom de l\'imam ou du cheikh qui a écouté ta récitation.</p><input type="text" maxlength="60" autocomplete="off" data-im="' + x.id + '" aria-label="Nom de l\'imam ou du cheikh" placeholder="Nom de l\'imam ou du cheikh" value="' + esc(d.imam || "") + '"></details>') + "</div></div>";
      }).join("") + '<p class="muted small">Les badges reprennent le verset de la Lumière, sourate An-Nour, verset 35.</p>' + NOTE;
      var jours = '<p class="muted">Chaque jour où tu fais un pas allume une étoile. Sept étoiles forment une constellation.</p>' + A.constSVG(Math.min(n, 63), true) + '<div class="projG" style="margin-top:.8rem"><div><b>' + n + "</b><span>étoiles allumées</span></div><div><b>" + Math.floor(n / 7) + "</b><span>constellations</span></div></div>" + (n > 63 ? '<p class="muted small">Les 63 dernières étoiles sont affichées.</p>' : "") + '<p class="muted small" style="margin-top:.8rem">Une étoile manquée ne s\'éteint jamais : ton ciel ne fait que grandir.</p><button class="btn alt" id="csh">Partager mon ciel</button>';
      return { title: "Mon ciel", html: A.segs("ciel", [["Mon palier", ciel], ["Mes badges", bad], ["Mes jours", jours]]), back: "#/", tab: "#/", bind: function (r) {
        $$("[data-im]", r).forEach(function (i) { i.onchange = function () { D[i.dataset.im].imam = i.value.trim().slice(0, 60); A.save(); toast("Enregistré."); }; });
        $("#csh", r).onclick = function () { var t = tr("J'ai allumé {0} étoiles avec NÛR.").replace("{0}", n); if (navigator.share) navigator.share({ text: t }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast("Texte copié."); }, function () { toast("Copie impossible."); }); };
      } };
    });
  });

  /* ---------------------------------------------------------------- palier Étoile : huit stations, trois actes chaque jour, sans fin */
  function tourT() { var j = A.today(), t = C().tour; if (t.d !== j) C().tour = t = { d: j, f: {} }; if (!t.f) t.f = {}; return t.f; }
  var TOUR = [["mediter", "Revenir", "Demander pardon, et repartir le cœur léger."], ["aimer", "Remercier", "Nommer un bienfait de ce jour."], ["aimer", "Rayonner", "Faire un bien à quelqu'un, même petit."]];
  function tourHTML() {
    var f = tourT(), t = station(stCur()), n = 0; TOUR.forEach(function (x, i) { if (f[i]) n++; });
    return '<section class="hero etape"><p class="q"><span>Palier Étoile</span> · <span>Station ' + t.n + " sur 8</span></p><h2>" + esc(t.titre) + "</h2>" + versetPlus(t.med[0], t.med[1]) + TOUR.map(function (x, i) { return '<button type="button" class="tourb" data-tour="' + i + '" aria-pressed="' + !!f[i] + '">' + noeud(f[i] ? 2 : 1, x[0], 30) + "<span><b>" + x[1] + "</b><small>" + x[2] + "</small></span></button>"; }).join("") + "<p>" + (n === 3 ? "Louange à Dieu. C'est assez pour aujourd'hui." : "À ta mesure. Un jour sans n'éteint rien : le tour t'attend où tu l'as laissé.") + '</p><a class="btn alt" href="#/etoile/' + t.n + '">Ouvrir la station</a></section>';
  }
  function bindTour(r) { $$("[data-tour]", r).forEach(function (b) { b.onclick = function () { var f = tourT(), i = b.dataset.tour; if (f[i]) delete f[i]; else { f[i] = 1; A.addStar(); } A.save(); A.render(); }; }); }
  function etoileHTML() {
    var ouvert = enEtoile(), n = C().et;
    return fig("cheikh", allum("cheikh"), { ciel: 1, cls: "moy", ici: ouvert ? (stCur() - 1) * 2 : -1 }) + "<h2>L'Étoile ne se termine pas</h2><p>Elle réunit tout ce que tu as appris et le rend à Dieu, jour après jour. Huit stations forment un tour. Après la huitième, le tour recommence, et tu le relis avec un autre regard.</p>" + (ouvert ? "" : '<p class="muted">Ce palier s\'ouvre après la Lanterne. Tu peux déjà le lire.</p>') +
      "<h3>Les huit stations</h3><ul class=\"list plate\">" + CJ().stations.map(function (s) { var ok = n >= 8 ? s.n < stCur() : s.n <= n; return '<li><a href="#/etoile/' + s.n + '">' + noeud(ok ? 2 : ouvert && s.n === stCur() ? 1 : 0, s.acte, 28) + '<span class="nm">' + esc(s.titre) + "<small>" + esc(s.resume) + "</small></span>" + FL + "</a></li>"; }).join("") + "</ul>" + NOTE;
  }
  route(/^\/etoile$/, function () { return A.loadOpt().then(function () { return pret() ? { title: "Étoile", html: etoileHTML(), back: "#/apprendre", tab: "#/apprendre" } : NOP; }); });
  route(/^\/etoile\/([1-8])$/, function (m) {
    return Promise.all([A.loadQ(), A.loadOpt()]).then(function (res) {
      var s = pret() && station(+m[1]); if (!s) return NOP;
      var html = '<p class="muted">Station ' + s.n + " sur 8</p><h2>" + esc(s.titre) + '</h2><section class="hero etape">' + verset(res[0], s.med[0], s.med[1]) + '</section><h3>Acte essentiel de chaque jour</h3><p>' + esc(s.geste) + '</p><div class="lesson">' + s.lecons.map(function (l) { return "<h3>" + esc(l.titre) + "</h3>" + l.texte.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + '<div class="callout">' + esc(l.retenir) + '</div><p class="muted small">Source : ' + esc(l.source) + "</p>"; }).join("") + "</div>" + NOTE + '<a class="btn plein" href="#/etoile/' + s.n + '/quiz">Passer au quiz</a>';
      return { title: "Étoile", html: html, back: "#/etoile", tab: "#/apprendre" };
    });
  });
  route(/^\/etoile\/([1-8])\/quiz$/, function (m) {
    return A.loadOpt().then(function () {
      var s = pret() && station(+m[1]); if (!s) return NOP;
      return quiz("et." + s.n, s.quiz, { t: "Quiz, station " + s.n, back: "#/etoile/" + s.n, note: NOTE, fin: function () {
        if (enEtoile() && s.n === stCur()) { C().et++; A.addStar(); A.save(); toast(s.n === 8 ? "Un tour s'achève, un autre commence." : "Station éclairée."); } else toast("Bien retenu.");
        A.navReplace("#/etoile");
      } });
    });
  });

  /* ---------------------------------------------------------------- les cinq rencontres : après chaque prière, un pas court relié au même chemin */
  var HA = {
    fajr: { o: "reciter", m: "Avant que le jour commence, un instant avec Lui.", a: "Un verset à réciter", s: "Fajr ouvre ta journée" },
    dhuhr: { o: "apprendre", m: "Au milieu du jour, tu poses tout et tu reviens à Lui.", a: "Une chose à apprendre", s: "Dhuhr, au milieu du jour" },
    asr: { o: "aimer", m: "Le jour décline. Ce qu'il en reste peut devenir un bien.", a: "Un geste pour quelqu'un", s: "ʿAsr, quand le jour décline" },
    maghrib: { o: "aimer", m: "Le soleil se couche. Un bienfait de ce jour te revient en mémoire.", a: "Un merci à dire à Dieu", s: "Maghrib, au coucher du soleil" },
    isha: { o: "mediter", m: "La nuit vient. Tu déposes ta journée auprès de Lui.", a: "Un verset pour la nuit", s: "ʿIshâʾ referme le jour" }
  };
  function pn(k) { return A.court(tr(A.ORDER.filter(function (o) { return o[0] === k; })[0][1])); }
  /* d'hier à demain : après minuit, la prière du moment reste ʿIchâʾ de la veille */
  function temps() {
    var L = A.loc(), now = Date.now(), t0 = A.ymd(now, L.tz), T = [];
    [-1, 0, 1].forEach(function (off) { var o = A.addDays(t0, off), H = A.timesFor(L, o), dk = A.dayKey(o); A.ORDER.forEach(function (p) { if (H[p[0]] === H[p[0]]) T.push({ k: p[0], ts: H[p[0]], dk: dk, off: off }); }); });
    T.sort(function (a, b) { return a.ts - b.ts; });
    var c = null, n = null; T.forEach(function (x) { if (x.ts <= now) c = x; else if (!n) n = x; });
    return { L: L, T: T, c: c, n: n, now: now, j: A.dayKey(t0) };
  }
  function hr(T, x) { return A.fmtT(x.ts, T.L.tz); }
  function quand(T, x) { return '<span data-noi18n>' + esc((x.off > 0 ? tr("Demain") + ", " : "") + pn(x.k) + " · " + hr(T, x)) + "</span>"; }
  function rec(dk) { var d = A.dayRec(dk); if (!d.r || typeof d.r !== "object") d.r = {}; if (!d.r.h) d.r.h = {}; if (!d.r.s) d.r.s = {}; return d; }
  function lire(dk) { var d = S().days[dk] || {}; return { pr: d.pr || {}, h: (d.r && d.r.h) || {}, s: (d.r && d.r.s) || {} }; }
  function rdv() {
    if (!pret()) return ""; var T = temps(), x = T.c; if (!T.n) return "";
    var d = x && lire(x.dk), ouv = x && !d.s[x.k], y = ouv ? x : T.n, ap = ouv && (d.pr[x.k] || d.h[x.k] || !A.suivi());
    return '<a class="rang rdv" href="#/rencontre/' + y.k + '">' + noeud(1, HA[y.k].o, 30) + '<span><small>' + (ouv ? '<span data-noi18n>' + esc(pn(x.k) + " · " + hr(T, x)) + "</span>" + (ap ? "" : " · <span>Après ta prière</span>") : "<span>Prochaine rencontre</span> · " + quand(T, y)) + "</small><b><span>" + HA[y.k].a + "</span></b></span>" + FL + "</a>";
  }
  function cinq(dk, ici) {
    var d = lire(dk), O = A.ORDER, P = O.map(function (o, i) { return [30 + i * 60, 34 - Math.sin(i * Math.PI / 4) * 20]; }), t = O.every(function (o) { return d.pr[o[0]]; });
    return '<svg class="cinq" viewBox="0 0 300 66" aria-hidden="true" data-noi18n><path d="M' + P.map(function (p) { return p[0] + " " + p[1].toFixed(1); }).join("L") + '" pathLength="1"' + (t ? ' class="trace"' : "") + ' fill="none" stroke="' + (t ? "var(--gold)" : "var(--line)") + '" stroke-width="1.5"/>' + O.map(function (o, i) { var y = d.pr[o[0]] || d.s[o[0]]; return '<path d="' + octo(P[i][0], P[i][1], o[0] === ici ? 11 : 8) + '" fill="' + (y ? "var(--or)" : "var(--bg)") + '" stroke="' + (o[0] === ici || y ? "var(--gold)" : "var(--mist)") + '" stroke-width="1.5"/><text x="' + P[i][0] + '" y="' + (P[i][1] + 26).toFixed(1) + '" text-anchor="middle" font-size="12.5" font-weight="600" fill="' + (o[0] === ici ? "var(--gold)" : "var(--muted)") + '">' + esc(pn(o[0])) + "</text>"; }).join("") + "</svg>";
  }
  function dhikrHTML(i) { var d = opt().quot && opt().quot.dhikr && opt().quot.dhikr[i]; return d ? '<div class="dhik"><div class="ar" lang="ar" dir="rtl">' + esc(d.ar) + '</div><div class="ph" lang="ar-Latn">' + esc(d.ph) + "</div><div>" + esc(d.fr) + "</div></div>" : ""; }
  /* la prière dont il s'agit : la dernière arrivée, ou la prochaine */
  function occ(T, k) { var L = T.T.filter(function (x) { return x.k === k; }); return L.filter(function (x) { return x.ts <= T.now && (x === T.c || x.dk === T.j); }).pop() || L.filter(function (y) { return y.ts > T.now; })[0]; }
  function etatPriere(k) { if (!pret()) return null; var T = temps(), x = occ(T, k); return x ? { on: A.suivi(), fait: !!lire(x.dk).pr[k], venir: x.ts > T.now } : null; }
  function cocherPriere(k) { var x = occ(temps(), k); if (!x) return; if (!lire(x.dk).pr[k]) A.togglePrayer(k, x.dk); rec(x.dk).r.h[k] = 1; A.save(); }
  route(/^\/rencontre\/(fajr|dhuhr|asr|maghrib|isha)$/, function (m) {
    return Promise.all([A.loadQ(), A.loadOpt()]).then(function (res) {
      if (!pret()) return NOP;
      var q = res[0], k = m[1], h = HA[k], T = temps(), x = occ(T, k);
      var d = lire(x.dk), on = A.suivi(), venir = x.ts > T.now, t = theme(), et = !!t.et0, tete = cinq(x.dk, k), ouvert = !!(d.pr[k] || d.h[k] || (!on && !venir)), f = !!d.s[k];
      var V = { title: A.ORDER.filter(function (o) { return o[0] === k; })[0][1], back: "#/", tab: "#/" };
      function cocher() { if (!lire(x.dk).pr[k]) A.togglePrayer(k, x.dk); rec(x.dk).r.h[k] = 1; A.save(); if (navigator.vibrate) navigator.vibrate(10); A.render(); }
      if (venir && !ouvert) {
        V.html = tete + '<h2><span>Prochaine rencontre</span></h2><p class="hq2">' + quand(T, x) + "</p><p>" + h.m + '</p><div class="card"><small class="muted">Ce qui t\'attendra ensuite</small><br><strong>' + h.a + '</strong></div>' + (A.fPause() ? "" : '<p>« Ô Bilâl, donne-nous le repos par la prière. »</p><p class="muted small">Parole du Prophète, paix et salut sur lui (Abou Dâwoud 4985), sens simplifié</p><a class="btn alt plein" href="#/priere/guide/' + k + '">Ouvrir le guide de la prière</a>') + (on && (k === "asr" || k === "isha") && T.n === x ? '<p class="center"><button class="lnk" id="vo">Je l\'ai regroupée, en voyage</button></p>' : "");
        V.bind = function (r) { var b = $("#vo", r); if (b) b.onclick = cocher; }; return V;
      }
      if (!ouvert) {
        V.html = tete + "<h2>" + h.s + "</h2><p>" + h.m + '</p><button class="btn plein" id="pf">Je l\'ai accomplie</button><a class="btn alt plein" href="#/priere/guide/' + k + '">Ouvrir le guide de la prière</a><p>Pas encore ? Elle t\'attend. Va prier d\'abord, ton pas reste ici.</p>' + (x !== T.c ? '<p class="muted small">Si tu l\'as oubliée, tu peux l\'accomplir dès que tu t\'en souviens (Bukhârî 597).</p>' : "") + '<p class="center"><button class="lnk" id="ss">Ouvrir le pas sans cocher la prière</button></p>';
        V.bind = function (r) { $("#pf", r).onclick = cocher; $("#ss", r).onclick = function () { rec(x.dk).r.h[k] = 1; A.save(); A.render(); }; }; return V;
      }
      var hv = CJ().heures[k], v = k === "isha" ? t.x.med : hv[A.dayIndex() % hv.length], pas = "", b = null;
      var parole = '<section class="' + (f ? "card" : "hero etape") + '"><p class="q">' + (k === "isha" ? "Le verset à garder cette nuit" : "Une parole pour ce moment") + "</p>" + verset(q, v[0], v[1]) + "</section>";
      function fin(msg) { rec(x.dk).r.s[k] = 1; A.addStar(); A.save(); if (msg) toast(msg); A.render(); }
      function tour(i) { if (et) { tourT()[i] = 1; } }
      var dec = on && d.pr[k] ? '<p class="center"><button class="lnk" id="dc">Retirer la coche de cette prière</button></p>' : "";
      if (f) {
        pas = "<h2>Ton pas est fait</h2>" + (A.ORDER.every(function (o) { return d.pr[o[0]]; }) ? '<p>« Les cinq prières sont comme une rivière devant ta porte, où tu te laves cinq fois par jour. »</p><p class="muted small">Bukhârî 528, sens simplifié</p>' : "") + '<section class="hero etape"><p class="q"><span>Prochaine rencontre</span> · ' + quand(T, T.n) + "</p><h2>" + HA[T.n.k].a + '</h2></section><a class="btn alt plein" href="#/">Retour à l\'accueil</a>';
      } else if (k === "fajr") {
        var sn = t.x.rec[0], R = rng(t), LU = A.kRead(sn), a = R.filter(function (z) { return LU.indexOf(z) < 0; })[0], rest = R.filter(function (z) { return LU.indexOf(z) < 0; }).length; if (!a) a = R[A.dayIndex() % R.length];
        pas = '<h3>Ton verset de l\'aube</h3><p class="muted">' + (rest > 1 ? "Un verset à chaque aube, et le passage entre dans ton cœur." : rest === 1 ? "C'est le dernier verset de ce passage." : "Tu connais ce passage. Redis-le doucement.") + "</p>" + verset(q, sn, a) + '<button class="btn plein" id="pp">Je l\'ai récité</button><button class="btn alt plein" id="ec">Écouter</button>';
        b = function (r) { $("#ec", r).onclick = function () { A.playVerse(sn, a); }; $("#pp", r).onclick = function () { A.kMark(sn, a, true); S().last = { s: sn, a: a }; A.creditReading(); fin("Que ta journée soit lumière."); }; };
      } else if (k === "dhuhr") {
        var n = suite(); pas = '<h3>La suite de ton chemin</h3><p class="muted">' + n.k + '</p><button class="btn plein" id="pp"><span>' + n.t + '</span></button><button class="btn alt plein" id="pq">Seulement cette parole, aujourd\'hui</button>';
        b = function (r) { $("#pp", r).onclick = function () { rec(x.dk).r.s[k] = 1; A.addStar(); A.save(); location.hash = n.h; }; $("#pq", r).onclick = function () { fin("Garde-la avec toi."); }; };
      } else if (k === "asr") {
        pas = "<h3>" + esc(et ? TOUR[2][2] : t.x.geste) + '</h3><button class="btn plein" id="pp">Je l\'ai fait</button><button class="btn alt plein" id="pq">Je le garde en tête pour ce soir</button>';
        b = function (r) { $("#pp", r).onclick = function () { tour(2); A.pas("b"); C().g[t.k] = A.today(); if (!et && t.x.acte === "aimer" && !acteOk(t)) { fin(); acte(t); } else fin("Que Dieu l'accepte de toi."); }; $("#pq", r).onclick = function () { fin("Il t'accompagne jusqu'à ce soir."); }; };
      } else if (k === "maghrib") {
        pas = '<label class="f" for="pg">Aujourd\'hui, je remercie Dieu pour…</label><input type="text" id="pg" maxlength="200" autocomplete="off" placeholder="Un bienfait, même petit"><button class="btn plein" id="pp">Garder dans mon carnet</button><button class="btn alt plein" id="pq">Je remercie en silence</button>';
        b = function (r) { $("#pp", r).onclick = function () { var z = $("#pg", r).value.trim(); if (!z) return $("#pg", r).focus(); A.addGrat(z); $("#pg", r).value = ""; tour(1); fin("Gardé dans ton carnet, dans Aimer."); }; $("#pq", r).onclick = function () { tour(1); fin("Louange à Dieu."); }; };
      } else {
        pas = "<h3>Dépose ta journée</h3><p>Ce qui a été beau, ce qui a été difficile, ce que tu voudrais réparer. Puis repose-toi.</p>" + dhikrHTML(3) + '<button class="btn plein" id="pp">J\'ai pris ce moment</button>';
        b = function (r) { $("#pp", r).onclick = function () { tour(0); C().m[t.k] = A.today(); A.award("verset"); if (!et && t.x.acte === "mediter" && !acteOk(t)) { fin(); acte(t); } else fin("Que ta nuit soit paisible."); }; };
      }
      V.html = tete + (f ? pas + parole : parole + pas) + dec + NOTE;
      V.bind = function (r) { if (b) b(r); var dcb = $("#dc", r); if (dcb) dcb.onclick = function () { A.togglePrayer(k, x.dk); var z = rec(x.dk).r; delete z.h[k]; delete z.s[k]; A.save(); A.render(); }; };
      return V;
    });
  });

  /* ---------------------------------------------------------------- blocs prêtés aux onglets */
  function echos(t) {
    function l(o, href, n, s) { return '<a class="rang" href="' + href + '">' + noeud(0, o, 28) + "<span><b>" + n + "</b><small><span>" + NOM[o] + "</span> · " + s + "</small></span>" + FL + "</a>"; }
    return "<h3>Autour du même thème</h3>" + l("reciter", t.et0 ? "#/reciter/" + t.x.rec[0] : "#/parcours/" + t.pid + "/" + t.n + "/reciter", recNom(t.x), "<span>" + rng(t).length + " versets</span>") + l("mediter", "#/mediter", "Un verset à garder avec toi", su(t.x.med[0])) + l("aimer", "#/aimer", esc(t.x.geste), "<span>Un geste pour aujourd'hui</span>");
  }
  /* « Mon étape », sur l'accueil */
  function etapeHTML() {
    if (!pret()) return ""; var t = theme(), n = suite();
    if (enEtoile()) return tourHTML() + echos(t) + NOTE;
    var e = cur(); if (!e) return '<section class="hero etape"><p class="q">' + n.k + "</p><h2>" + n.t + '</h2><a class="btn" href="' + n.h + '">Commencer</a></section>' + echos(t) + NOTE;
    var pri = n.acte && e.x.acte === "prier" && A.suivi();
    return '<section class="hero etape"><p class="q"><span>' + esc(e.pal.nom) + "</span> · <span>" + n.k + '</span></p><h2><a href="#/parcours/' + e.pid + "/" + e.n + '">' + esc(e.et.titre) + "</a></h2>" + trois(e) + (pri ? "<p>Ton acte essentiel est une prière. Touche-la sur le cadran quand tu l'as accomplie.</p>" : "") + '<a class="btn" href="' + n.h + '">' + (lecs(e) || quizOk(e) || acteOk(e) ? "<span>Continuer :</span> " : "<span>Commencer :</span> ") + "<span>" + n.t + "</span></a></section>" + echos(t) + NOTE;
  }
  function cielHTML(Q) {
    if (!pret()) return ""; var p = palier(), on = allum(p.id), c = cur(), et = p.id === "cheikh";
    return '<a class="card plain-link qcard" href="#/constellation">' + fig(p.id, on, { ciel: 1, cls: "moy", ici: et ? (stCur() - 1) * 2 : c ? c.n - 1 : -1 }) + '<div class="row between"><strong>' + esc(p.nom) + '</strong><span class="pill gold">' + (et ? stCur() + " / 8" : on.length + " / " + p.etapes.length) + '</span></div><div class="muted small dots"><span>' + A.stars().length + " jours éclairés</span><span>Voir mon ciel</span></div></a>" +
      '<div class="card"><div class="row between"><div><strong>' + Q[0] + '</strong><div class="muted small">' + Q[1] + '</div></div><span class="pill gold">' + Math.min(Q[2], Q[3]) + " / " + Q[3] + '</span></div><div class="bar"><i style="width:' + Math.round(100 * Math.min(Q[2], Q[3]) / Q[3]) + '%"></i></div></div>';
  }
  /* Méditer : le verset du thème, une note, une parole à répéter */
  function mediterHTML(q, m) {
    var t = theme(m), ess = t.x.acte === "mediter", ok = ess ? !t.et0 && acteOk(t) : !!C().m[t.k];
    return { t: t, html: (m ? "" : fil("#/mediter")) + '<section class="' + (ess ? "hero etape" : "card") + '"><p class="q">' + role(t, "mediter") + "</p>" + verset(q, t.x.med[0], t.x.med[1]) + "</section>" + A.arSeulHTML() +
      '<label class="f" for="note">Ce que ce verset éveille en toi</label><p class="muted small">Quelques mots, ou seulement un moment de silence. Cela reste sur ton téléphone.</p><textarea id="note" rows="3" placeholder="J\'écris si j\'en ai envie"></textarea><button class="btn plein" id="saveNote">' + (ok ? "Garder ces mots" : "J'ai pris ce moment") + "</button>" +
      '<h3>Une parole à répéter</h3><button type="button" class="card dhkb" id="dhk">' + dhikrHTML(t.x.dk) + '<b class="num" id="dhn">' + (C().m["d." + t.k] || 0) + '</b><span class="muted small">Touche à chaque fois. Aucun nombre n\'est exigé.</span></button>' +
      ([3, 4, 6].indexOf(t.x.dk) >= 0 && !A.isChild() ? '<p class="muted small">Cette parole est à tous. La voie Tidjaniya la place au cœur de son wird, avec deux autres. Le wird lui-même se reçoit d\'un mouqaddam.</p>' : "") + NOTE };
  }
  function bindMediter(r, t, garder) {
    $("#dhk", r).onclick = function () { var c = C(), k = "d." + t.k; c.m[k] = (typeof c.m[k] === "number" ? c.m[k] : 0) + 1; A.save(); $("#dhn", r).textContent = c.m[k]; if (navigator.vibrate) navigator.vibrate(10); };
    $("#saveNote", r).onclick = function () {
      var v = $("#note", r).value.trim(), ess = t.x.acte === "mediter" && !t.et0, deja = ess ? acteOk(t) : !!C().m[t.k]; if (deja && !v) return $("#note", r).focus();
      if (v) garder(v, t.x.med[0], t.x.med[1]); $("#note", r).value = ""; C().m[t.k] = A.today(); if (t.et0) tourT()[0] = 1; A.addStar(); A.award("verset"); A.save();
      if (ess && !deja) { if (!acte(t)) A.render(); return; } toast(v ? "Gardé dans ton journal." : "Que ce moment t'accompagne."); A.render();
    };
  }
  /* Aimer : le geste du thème, en tête du carnet */
  function hadith(n) { var H = (opt().quot && opt().quot.hadiths) || []; return H.filter(function (h) { return h.n === n; })[0]; }
  function aimerHTML(m) {
    if (!pret()) return ""; var t = theme(m), ess = t.x.acte === "aimer", ok = t.et0 ? !!tourT()[2] : ess ? acteOk(t) : !!C().g[t.k], h = t.x.had && hadith(t.x.had);
    return (m ? "" : fil("#/aimer")) + '<section class="' + (ess ? "hero etape" : "card") + '"><p class="q">' + role(t, "aimer") + "</p><h2>" + esc(t.x.geste) + "</h2>" + (h ? "<p>« " + '<span>' + esc(h.sens) + "</span> »</p>" + '<p class="ref"><span>Rapporté par</span> <span>' + esc(h.rapporteur) + "</span> <span>(" + esc(h.recueils) + ")</span></p>" : "") + '<button class="btn' + (ok ? " alt" : "") + '" id="gs"' + (ok ? " disabled" : "") + ">" + (ok ? "Accompli" : "Je l'ai fait") + "</button></section>" + NOTE;
  }
  function geste(t) { A.pas("b"); C().g[t.k] = A.today(); if (t.et0) tourT()[2] = 1; A.addStar(); A.save(); if (!t.et0 && t.x.acte === "aimer" && !acteOk(t)) { if (!acte(t)) A.render(); return; } toast("Que Dieu l'accepte de toi."); A.render(); }
  function bindAimer(r, m) { var b = $("#gs", r); if (b) b.onclick = function () { geste(theme(m)); }; }
  /* une gratitude ou une intention écrite dans le carnet : elle vaut le geste, quand c'est ce que l'étape propose */
  function ecrit(cle) { A.pas("b"); if (!pret()) return; var t = theme(); A.addStar(); if (cle === "gratitudes" && t.et0) tourT()[1] = 1; if ((cle === "gratitudes" && t.k === "initie.8") || (cle === "intentions" && t.k === "initie.5")) C().g[t.k] = A.today(); A.save(); }
  /* le verset du jour d'un enfant : le prochain du passage de son étape */
  function pasV() { if (!pret()) return null; var t = theme(); if (!t) return null; var R = rng(t), L = A.kRead(t.x.rec[0]), f = R.filter(function (a) { return L.indexOf(a) < 0; }), q = A.Q(); return { s: t.x.rec[0], a: f.length ? f[0] : R[A.dayIndex() % R.length], n: f.length, nom: t.x.nom || (q ? q.byN[t.x.rec[0]].fr : "") }; }
  function reciterEcho() { if (!pret()) return ""; var t = theme(), n = suite(); if (n.o === "#/reciter") return ""; return rang(t.et0 ? "#/reciter/" + t.x.rec[0] : "#/parcours/" + t.pid + "/" + t.n + "/reciter", noeud(0, "reciter", 30), t.et0 ? "En écho à ta station" : t.x.acte === "reciter" ? "Acte essentiel de l'étape " + t.n : "En écho à l'étape " + t.n + ", si tu veux", recNom(t.x)); }
  function entete() {
    if (!pret()) return null; var p = palier(), et = p.id === "cheikh", n = et ? stCur() : allum(p.id).length, t = et ? 8 : p.etapes.length, s = suite();
    return { html: miniFig(24) + "<span data-noi18n>" + n + " / " + t + "</span>", label: tr("Mon ciel") + ", " + tr(p.nom) + " : " + n + " / " + t, onglet: s && s.o !== "#/" ? s.o : "" };
  }
  return { etatPriere: etatPriere, cocherPriere: cocherPriere, fil: fil, rdv: rdv, etapeHTML: etapeHTML, bindTour: bindTour, cielHTML: cielHTML, cheminHTML: cheminHTML, poseChemin: poseChemin, mediterHTML: mediterHTML, bindMediter: bindMediter, aimerHTML: aimerHTML, bindAimer: bindAimer, ecrit: ecrit, reciterEcho: reciterEcho, entete: entete, complete: complete, versets: versets, priere: priere, pret: pret, suite: suite, pasV: pasV, versetPlus: versetPlus, init: function () { if (pret()) C(); } };
};
