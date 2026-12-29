/* NÛR — les profils Femme et Enfant (v2.23) : espace femme, espace enfant, espace du parent, accords au féminin, modification d'un profil.
   Module chargé avant app.js, qui l'appelle une fois avec ses outils (A). Les règles religieuses viennent de contenus.js (validées par l'imam garant) ;
   les portraits et les récits écrits ici portent la mention « pas encore relu ». Aucun être vivant n'est représenté.
   État ajouté, toujours facultatif : femme.vus, femme.fin ; recits ; mot ; days[jour].kp (les trois pas de l'enfant) ; settings.grand, settings.lantOk ; profil.ageLe. */
window.NurProfils = function (A) {
  "use strict";
  var $ = A.$, $$ = A.$$, esc = A.esc, tr = A.tr, route = A.route, toast = A.toast, octo = A.octo;
  function S() { return A.S(); }
  function type() { var p = A.prof(); return (p && p.type) || "adulte"; }
  function kid() { return A.isChild(); }
  function fem() { var t = type(); return t === "femme" || t === "fille"; }
  function grand() { return !!S().settings.grand; }
  var NOTE = '<p class="muted small">Texte sourcé, proposé par NÛR. Il n\'a pas encore été relu par l\'imam garant.</p>';
  var FL = '<svg class="fl" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function etoile(ok, n) {
    return '<svg class="petoile" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="' + octo(17, 17, 15.5) + '" fill="' + (ok ? "var(--pro)" : "none") + '" stroke="var(--pro)" stroke-width="1.6"/>' +
      (ok ? '<path d="M11 17.500l4.200 4.200L23.500 12.500" fill="none" stroke="var(--onpro)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' : n ? '<text x="17" y="21.800" text-anchor="middle" font-size="14" font-weight="700" fill="var(--pro)">' + n + "</text>" : '<path d="' + octo(17, 17, 6) + '" fill="none" stroke="var(--pro)" stroke-width="1.3"/>') + "</svg>";
  }
  function rang(href, svg, k, t, cls) { return '<a class="rang' + (cls ? " " + cls : "") + '" href="' + href + '">' + svg + "<span>" + (k ? "<small>" + k + "</small>" : "") + "<b>" + t + "</b></span>" + FL + "</a>"; }
  function passage(s, a, b) { return '<p><a class="btn alt plein" href="#/reciter/' + s + "?a=" + a + '"><span>Lire le passage :</span> <span data-su="' + s + '">…</span> <span data-noi18n dir="ltr">' + s + ":" + a + (b ? "-" + b : "") + "</span></a></p>"; }

  /* ---------------------------------------------------------------- accords : au féminin pour une femme ou une fille, en français (l'arabe a son fichier, i18n-ar-f.json) */
  var FR = {
    "Je me mets debout, tourné vers La Mecque.": "Je me mets debout, tournée vers La Mecque.",
    "Je lave mes pieds jusqu'aux chevilles. Je suis prêt pour prier !": "Je lave mes pieds jusqu'aux chevilles. Je suis prête pour prier !",
    "Raconte ce qui t'a rendu heureux aujourd'hui.": "Raconte ce qui t'a rendue heureuse aujourd'hui.",
    "Prêt pour une petite leçon ?": "Prête pour une petite leçon ?",
    "Sois doux avec quelqu'un, en pensant au nom ar-Raḥîm.": "Sois douce avec quelqu'un, en pensant au nom ar-Raḥîm.",
    "Nouveau musulman": "Nouvelle musulmane",
    "Nouveau musulman : mes 30 premiers jours": "Nouvelle musulmane : mes 30 premiers jours",
    "Le programme du nouveau musulman": "Le programme de la nouvelle musulmane"
  };
  function accord(t) { var k = String(t).replace(/[\s\u00a0]+/g, " ").trim(), v = FR[k] || (/^Semaine \d+ : la vie de musulman$/.test(k) ? k + "e" : null); return v ? String(t).replace(/^(\s*)[\s\S]*?(\s*)$/, function (z, a, b) { return a + v + b; }) : t; }
  function accords(r) {
    var w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { var v = accord(n.nodeValue); if (v !== n.nodeValue && !(n.parentNode.closest && n.parentNode.closest("[data-noi18n]"))) n.nodeValue = v; }
  }

  /* ---------------------------------------------------------------- textes adaptés à l'enfant : les passages réservés aux grands sont remplacés ou retirés, sauf accord du parent (settings.grand) */
  var ENF = {
    "Le grand lavage (al-ghousl) est obligatoire après les rapports conjugaux, l'émission de sperme, la fin des règles et la fin des lochies. On commence par les ablutions, puis on lave tout le corps en frottant et sans interruption.": "Le grand lavage (al-ghousl) devient obligatoire dans certaines situations, à partir de la puberté : un parent te les expliquera. On commence par les ablutions, puis on lave tout le corps en frottant et sans interruption.",
    "Le liquide prostatique (madhy) et le liquide qui suit parfois l'urine (wady)": null,
    "Le toucher avec désir, et le toucher du sexe avec l'intérieur de la main": null,
    "Le jeûne : ni nourriture, ni boisson, ni rapport conjugal, de l'aube au coucher du soleil.": "Le jeûne : ni nourriture, ni boisson, de l'aube au coucher du soleil.",
    "Les règles.": null,
    "Les lochies : les saignements qui suivent l'accouchement.": null,
    "On s'abstient de manger, de boire et des relations conjugales de l'aube (Fajr) au coucher du soleil (Maghrib).": "On s'abstient de manger et de boire de l'aube (Fajr) au coucher du soleil (Maghrib).",
    "La femme en période de règles ou de lochies ne jeûne pas et rattrape ensuite ; la personne âgée qui ne peut pas jeûner nourrit un pauvre par jour, selon l'avis des savants.": "La personne âgée qui ne peut pas jeûner nourrit un pauvre par jour, selon l'avis des savants."
  };
  function petit() { return kid() && !grand(); }
  function filtre(v) {
    if (typeof v === "string") return Object.prototype.hasOwnProperty.call(ENF, v) ? ENF[v] : v;
    if (Array.isArray(v)) { var L = [], retire = false; v.forEach(function (x) { var y = filtre(x); if (y === null && x !== null) { retire = true; return; } L.push(y); }); return retire && v.length === 3 && typeof v[2] === "string" && /[\u0600-\u06ff]/.test(v[1]) ? null : L; }
    if (v && typeof v === "object") { var o = {}; Object.keys(v).forEach(function (k) { o[k] = filtre(v[k]); }); return o; }
    return v;
  }
  var NCK = null;
  function nc() { var c = window.NUR_C || {}; if (!petit()) return c; return NCK || (NCK = filtre(c)); }
  /* un texte adapté à l'enfant n'est pas celui que l'imam a lu : il porte sa propre mention */
  function noteEnf() { return petit() ? NOTE : ""; }
  function lecon(t) { if (!petit()) return t; var y = filtre(t); return y === null ? "" : y; }

  /* ---------------------------------------------------------------- jours et moments : ce que l'accueil propose, selon le profil et la pause */
  function jour(x, cle) {
    if (!x) return x; var p = A.fPause();
    if (kid()) {
      if (cle === "arafa") return ["Jour de ʿArafa", "Les pèlerins prient aujourd'hui sur la plaine de ʿArafa. Beaucoup de grands jeûnent, chez eux.", "Muslim 1162b", 1, 1];
      if (cle === "achoura") return ["ʿÂchoûrâʾ", "Le jour où Dieu a sauvé Moûsâ et son peuple. Beaucoup de grands jeûnent aujourd'hui.", "Bukhârî 2004", 1, 1];
      if (cle === "vendredi") return ["Djoumouʿa moubâraka", "C'est le jour de la grande prière à la mosquée. Demande à tes parents si vous y allez ensemble.", "Coran 62:9", 0, 1];
      return /^(tasoua|jeune)$/.test(cle) ? null : x;
    }
    if (p) {
      if (cle === "arafa") return ["Jour de ʿArafa", "Il n'est pas de jour où Dieu libère plus de serviteurs du Feu. Un beau jour pour L'invoquer et L'évoquer.", "Muslim 1348", 1, 1];
      if (cle === "achoura") return ["ʿÂchoûrâʾ", "Le jour où Dieu a sauvé Moûsâ et son peuple.", "Bukhârî 2004", 1, 1];
      if (cle === "vendredi") return ["Djoumouʿa moubâraka", "Un jour béni : lis ou écoute la sourate Al-Kahf, et invoque Dieu à ton aise.", "al-Ḥâkim ; al-Bayhaqî", 0, 1];
      return /^(tasoua|jeune)$/.test(cle) ? null : x;
    }
    return x;
  }
  function moment(mo, txt) { return A.fPause() && mo === "aube" ? "Commence par une louange, puis un verset court." : txt; }
  function vendrediHTML(DJ) {
    var kahf = '<p>' + esc(DJ.kahf) + ' <span class="muted small">(' + esc(DJ.kahfSrc) + ')</span></p><a class="btn alt" href="#/reciter/18">Lire la sourate Al-Kahf</a></div>';
    if (type() !== "femme") return "";
    return '<div class="card gold"><strong>Djoumouʿa</strong><p>' + (A.fPause() ? "" : "La prière en commun à la mosquée n'est pas obligatoire pour toi ; tu peux y assister.") + "</p>" + kahf;
  }

  /* ================================================================ FEMME */
  /* t : titre ; v : verset (numéros de Warsh) ; p : paragraphes ; g : ce que l'on peut vivre aujourd'hui ; s : sources */
  var ELLES = [
    { n: "Hâdjar", t: "Elle court, et l'eau jaillit", v: [2, 157], p: ["Ibrâhîm la laisse avec son nourrisson dans une vallée sans eau ni habitants. Elle lui demande si Dieu le lui a ordonné. Il répond oui. « Alors, Il ne nous abandonnera pas », dit-elle.", "Quand l'eau manque, elle ne reste pas assise : sept fois, elle va de la colline d'aṣ-Ṣafâ à celle d'al-Marwa. Puis la source de Zamzam jaillit.", "Aujourd'hui encore, chaque pèlerin, homme ou femme, refait ses pas."], g: "Fais aujourd'hui ta part d'une chose difficile, puis confie le reste à Dieu.", s: "Bukhârî 3364 ; Coran 2:157 (Warsh)" },
    { n: "La mère de Moûsâ", t: "Elle confie ce qu'elle a de plus cher", v: [28, 6], p: ["Pharaon fait tuer les garçons qui naissent. Dieu inspire à cette mère d'allaiter son enfant et, si elle craint pour lui, de le confier au fleuve, sans peur ni tristesse : il lui sera rendu.", "Elle le fait. L'enfant lui revient, pour que son cœur s'apaise.", "La confiance ne supprime pas la peur. Elle lui donne une direction."], g: "Nomme une peur devant Dieu, avec tes mots, et remets-la-Lui.", s: "Coran 28:6 et 28:12 (Warsh)" },
    { n: "Âsiya", t: "Libre dans le palais de Pharaon", v: [66, 11], p: ["Elle vit au cœur du pouvoir et du luxe, auprès d'un homme qui se prend pour Dieu. Elle choisit de croire.", "Sa demande est restée dans le Coran : une maison près de Dieu, au Paradis.", "Dieu la donne en exemple à tous ceux qui croient, hommes et femmes."], g: "Reste droite aujourd'hui dans une chose où il serait plus facile de céder.", s: "Coran 66:11 ; Bukhârî 3411" },
    { n: "Maryam", t: "Choisie, et seule avec Dieu", v: [3, 42], p: ["Elle grandit dans la prière. Les anges lui annoncent que Dieu l'a élue et purifiée.", "Puis vient l'épreuve : elle porte ʿÎsâ, seule face aux regards. Dieu lui demande de se taire, et c'est l'enfant, au berceau, qui parle pour elle.", "Une sourate entière porte son nom."], g: "Offre-toi aujourd'hui un moment seule avec Dieu, même cinq minutes.", s: "Coran 3:42 ; sourate 19, Maryam" },
    { n: "La reine de Saba", t: "Elle gouverne, elle écoute, elle reconnaît", v: [27, 46], p: ["Elle dirige un royaume. Quand arrive la lettre de Soulaymân, elle consulte son conseil avant de décider, et préfère la paix à la guerre.", "Puis elle voit les signes, reconnaît la vérité et le dit devant tous.", "Changer d'avis quand la vérité est claire demande de la force."], g: "Avant une décision, demande conseil. Et reconnais une chose sur laquelle tu avais tort.", s: "Coran 27:29-46 (Warsh)" },
    { n: "Khadîdja", t: "La première à croire", p: ["Commerçante respectée, elle est la première auprès du Prophète, paix et salut sur lui, quand il redescend bouleversé de la grotte de Ḥirâʾ.", "Elle le rassure : Dieu ne l'humiliera jamais, lui qui prend soin des siens, aide les pauvres et honore ses hôtes.", "Un jour, l'ange Djibrîl vient demander qu'on lui transmette le salut de son Seigneur."], g: "Rassure quelqu'un aujourd'hui, en lui disant le bien que tu vois en lui.", s: "Bukhârî 3 ; Bukhârî 3820" },
    { n: "ʿÂʾicha", t: "Celle que les savants venaient interroger", p: ["Elle a rapporté un très grand nombre de paroles du Prophète, paix et salut sur lui.", "Quand un récit embarrassait les Compagnons, ils l'interrogeaient, et trouvaient toujours auprès d'elle une connaissance.", "Apprendre, puis transmettre : son savoir éclaire encore tous les musulmans."], g: "Transmets aujourd'hui une chose que tu as apprise ici.", s: "Tirmidhî 3883" },
    { n: "Oumm Salama", t: "Le conseil qui a tout débloqué", p: ["À Ḥoudaybiyya, les Compagnons sont si tristes qu'aucun ne se lève quand le Prophète, paix et salut sur lui, leur demande de sacrifier leurs bêtes.", "Oumm Salama lui conseille de sortir, sans un mot, et de le faire lui-même le premier.", "Il suit son conseil. Tous se lèvent alors et font comme lui."], g: "Donne l'exemple aujourd'hui, sans discours, là où tu attends quelque chose des autres.", s: "Bukhârî 2731-2732" }
  ];
  function F() { var s = S(); s.femme = s.femme || { pause: false, type: "hayd", debut: null, hist: [] }; if (!Array.isArray(s.femme.hist)) s.femme.hist = []; return s.femme; }
  function vus() { var f = S().femme; return (f && f.vus) || {}; }
  /* la même femme toute la journée, d'abord celles que l'on n'a pas encore lues */
  function duJour(L, V, t) {
    var lu = L.map(function (x, i) { return i; }).filter(function (i) { return V[i + 1] === t; })[0]; if (lu !== undefined) return lu;
    var r = L.map(function (x, i) { return i; }).filter(function (i) { return !V[i + 1]; }); return r.length ? r[0] : A.dayIndex() % L.length;
  }
  function portraitJour() { var i = duJour(ELLES, vus(), A.today()); return { i: i, x: ELLES[i] }; }
  /* une seule ligne sur l'accueil, la même en pause ou non : l'écran ne révèle rien */
  function ligneFemme() { if (type() !== "femme") return ""; var p = portraitJour(); return rang("#/femme", etoile(false), "<span>Mon espace</span> · <span>" + esc(p.x.n) + "</span>", esc(p.x.t), "pro"); }
  function ellesHTML() { var V = vus(); return '<ul class="list plate">' + ELLES.map(function (x, i) { return '<li><a href="#/femme/' + (i + 1) + '">' + etoile(!!V[i + 1]) + '<span class="nm">' + esc(x.n) + "<small>" + esc(x.t) + "</small></span>" + FL + "</a></li>"; }).join("") + "</ul>"; }
  function ouvertHTML() {
    return "<h3>Toujours ouvert</h3><p class=\"muted\">Chaque jour, quel qu'il soit, ces portes restent ouvertes.</p>" + rang("#/dhikr", etoile(false), "", "Évoquer Dieu") + rang("#/aimer", etoile(false), "", "Invoquer, remercier") + rang("#/reciter", etoile(false), "", "Lire ou écouter le Coran") + rang("#/tafsir", etoile(false), "", "Comprendre un passage");
  }
  function pauseHTML() {
    var f = F(), t = A.today(), fille = type() === "fille", nif = f.type === "nifas", hab = !nif && f.hab ? Math.min(15, f.hab + 3) : 0, max = nif ? 60 : 15, lim = hab || max, jours = f.pause && f.debut ? A.daysBetween(f.debut, t) + 1 : 0, N = A.dayKey(A.addDays(A.ymd(Date.now(), A.loc().tz), -(max + 45))), C = nc().femme || {}, h = "";
    function lib(x) { return x === "nifas" ? "lochies" : "règles"; }
    /* la durée vient du texte déjà validé de « Comprendre », repris mot pour mot : habitude et trois jours au plus, jamais plus de quinze */
    function duree() { var L = (C.sections || [])[nif ? 1 : 0], x = L && L[1].filter(function (y) { return /durée maximale/.test(y); })[0]; return x ? '<div class="callout"><p>' + esc(x) + '</p><button class="lnk" id="fcomp">Lire dans « Comprendre »</button></div>' : ""; }
    var habF = nif ? "" : '<label class="f" for="fhab">Ma durée habituelle, en jours (facultatif)</label><input type="number" id="fhab" min="1" max="15" inputmode="numeric" value="' + (f.hab || "") + '">';
    if (f.pause) h += '<div class="card pro"><h3>Ma pause</h3><p><span>' + (f.type === "nifas" ? "Lochies" : "Règles") + "</span> · <span>jour " + jours + '</span></p><p class="muted">Le suivi des prières est suspendu, sans rien perdre de ton chemin. La lecture et l\'écoute du Coran restent disponibles.</p>' +
      (jours > lim ? '<div class="callout warn">' + (f.type === "nifas" ? "La durée maximale (60 jours) est dépassée : la prière et le jeûne reprennent. Voir « Les saignements hors des règles », dans Comprendre." : lim < 15 ? "Ta durée habituelle, prolongée de trois jours, est dépassée : la prière et le jeûne reprennent. Voir « Les saignements hors des règles », dans Comprendre." : "La durée maximale (15 jours) est dépassée : la prière et le jeûne reprennent. Voir « Les saignements hors des règles », dans Comprendre.") + "</div>" : "") + duree() + habF +
      '<label class="f" for="fd1">Elle a commencé le</label><input type="date" id="fd1" min="' + N + '" max="' + t + '" value="' + esc(f.debut || t) + '"><label class="f" for="fd2">La pureté est revenue le</label><input type="date" id="fd2" min="' + esc(f.debut || t) + '" max="' + t + '" value="' + t + '"><p><button class="btn plein" id="fend">Terminer la pause</button></p></div>';
    else {
      if (f.fin) h += '<div class="card pro"><h3>Reprendre</h3><p>Le grand lavage (al-ghousl) est alors obligatoire avant de reprendre la prière.</p><p>Si la pureté arrive alors qu\'il reste le temps d\'une rakʿa avant la fin de l\'heure d\'une prière, cette prière est due.</p><p><a class="btn alt plein" href="#/guide?t=wudu">Guide du grand lavage et des ablutions</a></p>' +
        (f.fin.n ? "<p>Jours de Ramaḍân dans cette pause, premier et dernier compris : " + f.fin.n + '</p><p class="muted small">Tu peux corriger ce nombre dans la page Jeûne.</p><p><button class="btn plein" id="fqa">Les ajouter à mes jours à rattraper</button></p>' : "") + '<p class="center"><button class="lnk" id="fok">C\'est fait</button></p></div>';
      h += '<div class="card"><h3>Ma pause</h3><p class="muted">Pendant la pause, NÛR ne demande pas de marquer les prières et ne compte aucun manque.</p>' +
        (fille ? "" : '<div class="seg3"><button data-ft="hayd" aria-pressed="' + (f.type !== "nifas") + '">Règles</button><button data-ft="nifas" aria-pressed="' + (f.type === "nifas") + '">Lochies</button></div>') +
        '<label class="f" for="fd1">Elle a commencé le</label><input type="date" id="fd1" min="' + N + '" max="' + t + '" value="' + t + '">' + habF + '<p><button class="btn plein" id="fgo">Commencer la pause</button></p></div>';
    }
    if (f.hist.length) h += '<details class="card"><summary>Historique (' + f.hist.length + ')</summary><ul class="plain">' + f.hist.slice(-12).reverse().map(function (x) { return '<li><span data-noi18n dir="ltr">' + esc(x.d1) + " → " + esc(x.d2) + "</span> · <span>" + (A.daysBetween(x.d1, x.d2) + 1) + " j</span> · <span>" + lib(x.t) + "</span></li>"; }).join("") + '</ul><button class="btn alt small" id="fclr">Effacer l\'historique</button></details>';
    return h + '<p class="muted small">' + esc(C.confid || "") + "</p>" + NOTE;
  }
  function bindPause(r) {
    var f = F(), t = A.today();
    function maj() { A.save(); A.scheduleNotifs(); A.render(); }
    function jourOk(id) { var e = $(id, r), v = e && e.value; return /^\d{4}-\d\d-\d\d$/.test(v || "") && v <= t && (!e.min || v >= e.min) ? v : null; }
    $$("[data-ft]", r).forEach(function (b) { b.onclick = function () { f.type = b.dataset.ft; maj(); }; });
    var cp = $("#fcomp", r); if (cp) cp.onclick = function () { var b = $$(".segs button", r)[2]; if (b) b.click(); var d = $$("#pn-femme2 details", r)[f.type === "nifas" ? 1 : 0]; if (d) { d.open = true; d.scrollIntoView({ block: "start" }); } };
    var hb = $("#fhab", r); if (hb) hb.onchange = function () { var n = Math.round(+hb.value); if (hb.value && !(n >= 1 && n <= 15)) { hb.value = f.hab || ""; return toast("Indique un nombre de jours entre 1 et 15."); } f.hab = hb.value ? n : null; if (f.pause) maj(); else A.save(); };
    var g = $("#fgo", r); if (g) g.onclick = function () { var d = jourOk("#fd1"); if (!d) return toast("Choisis une date passée ou celle d'aujourd'hui."); if (type() === "fille") f.type = "hayd"; f.pause = true; f.debut = d; f.fin = null; maj(); };
    var d1 = $("#fd1", r); if (d1 && f.pause) d1.onchange = function () { var d = jourOk("#fd1"); if (!d) return toast("Choisis une date passée ou celle d'aujourd'hui."); f.debut = d; maj(); };
    var e = $("#fend", r); if (e) e.onclick = function () {
      var a = jourOk("#fd1"), b = jourOk("#fd2"); if (!a || !b || b < a) return toast("Choisis une date passée ou celle d'aujourd'hui.");
      var n = 0, o = a.split("-"), k = { y: +o[0], m: +o[1], d: +o[2] }; for (var i = A.daysBetween(a, b); i >= 0; i--) if (A.hNum(A.addDays(k, i)).m === 9) n++;
      f.hist.push({ d1: a, d2: b, t: f.type }); f.pause = false; f.debut = null; f.fin = { d: b, n: n }; maj();
    };
    var q = $("#fqa", r); if (q) q.onclick = function () { var j = S().jeune = S().jeune || { r: {}, qada: 0 }; j.qada = (j.qada || 0) + f.fin.n; f.fin.n = 0; toast("Ajoutés à tes jours à rattraper."); maj(); };
    var k = $("#fok", r); if (k) k.onclick = function () { f.fin = null; maj(); };
    var c = $("#fclr", r); if (c) c.onclick = function () { A.askOk(tr("Effacer l'historique des pauses ?")).then(function (ok) { if (ok) { f.hist = []; maj(); } }); };
  }
  route(/^\/femme$/, function (m, params) {
    var C = nc().femme; if (!C) return { title: "Mon espace", html: "", back: "#/", tab: "#/" };
    var p = portraitJour(), regles = kid() && !grand();
    var chemin = '<section class="hero etape"><p class="q"><span>Elles ont ouvert le chemin</span></p><h2><a href="#/femme/' + (p.i + 1) + '">' + esc(p.x.n) + "</a></h2><p>" + esc(p.x.t) + '</p><a class="btn" href="#/femme/' + (p.i + 1) + '">Lire son histoire</a></section>' + ouvertHTML() +
      "<h3>Toutes leurs histoires</h3>" + ellesHTML() + '<h3>Une même promesse</h3><p>Dieu promet une bonne vie à quiconque fait le bien en croyant, homme ou femme.</p>' + A.CHEMIN().versetPlus(16, 97) + passage(33, 35);
    var comp = A.ECOLE() + "<p>" + esc(C.intro) + "</p>" + C.sections.map(function (s) { return '<details class="card"><summary><strong>' + esc(s[0]) + "</strong></summary>" + s[1].map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + "</details>"; }).join("") + '<p><a class="btn alt" href="#/guide?t=wudu">Guide du grand lavage et des ablutions</a></p>' + A.srcList(C.sources);
    return { title: "Mon espace", html: A.segs("femme", regles ? [["Mon chemin", chemin]] : [["Mon chemin", chemin], ["Ma pause", pauseHTML()], ["Comprendre", comp]]), back: "#/", tab: "#/", bind: function (r) { bindPause(r); A.CHEMIN().complete(r); } };
  });
  route(/^\/femme\/([1-8])$/, function (m) {
    var i = +m[1] - 1, x = ELLES[i], deja = vus()[i + 1];
    var html = '<p class="muted"><span>Elles ont ouvert le chemin</span> · <span>' + (i + 1) + " sur 8</span></p><h2>" + esc(x.n) + '</h2><p class="lead">' + esc(x.t) + "</p>" + '<div class="lesson">' + x.p.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + (x.v ? '</div><section class="hero etape">' + A.CHEMIN().versetPlus(x.v[0], x.v[1]) + '</section><div class="lesson">' : "") + '<div class="callout pro"><strong>Aujourd\'hui, à ta mesure</strong><p>' + esc(x.g) + "</p></div></div>" + '<p class="muted small"><span>Sources :</span> <span>' + esc(x.s) + "</span></p>" + NOTE +
      '<button class="btn plein" id="ev">' + (deja ? "Garder encore une fois" : "Je garde son exemple") + "</button>" + (i < 7 ? '<a class="btn alt plein" href="#/femme/' + (i + 2) + '">Rencontrer la suivante</a>' : "");
    return { title: "Mon espace", html: html, back: "#/femme", tab: "#/", bind: function (r) {
      A.CHEMIN().complete(r);
      $("#ev", r).onclick = function () { var f = F(); f.vus = f.vus || {}; f.vus[i + 1] = A.today(); A.addStar(); A.save(); toast("Son exemple t'accompagne."); A.navReplace("#/femme"); };
    } };
  });

  /* ================================================================ ENFANT */
  /* l : passage lu dans Réciter ; v : le verset à écouter ; q : la question à raconter à un parent */
  var RECITS = [
    { t: "Le bateau de Noûḥ", v: [11, 41], p: ["Noûḥ invite les siens à n'adorer que Dieu. Il recommence, longtemps. Presque personne ne l'écoute, mais il ne se décourage pas.", "Dieu lui demande de construire un grand bateau. Les gens passent et se moquent. Noûḥ continue.", "Puis l'eau monte. Ceux qui ont cru montent avec lui, au nom de Dieu, et ils sont sauvés."], g: "Dis « bismi llâh » avant de commencer quelque chose.", q: "Qu'est-ce qui est difficile pour toi, et que tu veux continuer quand même ?" },
    { t: "Ibrâhîm regarde le ciel", v: [6, 80], l: [6, 77, 80], p: ["Autour d'Ibrâhîm, les gens adorent des astres et des statues. Lui, il réfléchit.", "Il montre une étoile : elle disparaît. Puis la lune : elle se couche. Puis le soleil, si grand : il se couche aussi.", "Alors il dit : je me tourne vers Celui qui a créé les cieux et la terre."], g: "Ce soir, regarde le ciel et dis : « soubḥâna llâh ».", q: "Qu'est-ce que tu trouves de plus beau dans ce que Dieu a créé ?" },
    { t: "Yoûsouf pardonne", v: [12, 92], p: ["Les frères de Yoûsouf sont jaloux. Ils le jettent au fond d'un puits. Il est emmené loin de son père.", "Les années passent. Yoûsouf devient un homme important. Un jour, ses frères viennent lui demander de l'aide, sans le reconnaître.", "Il pourrait se venger. Il leur dit : pas de reproche sur vous aujourd'hui, que Dieu vous pardonne."], g: "Pardonne à quelqu'un, dans ton cœur ou à voix haute.", q: "À qui aimerais-tu pardonner, ou demander pardon ?" },
    { t: "Le panier sur le fleuve", v: [28, 6], l: [28, 6, 12], p: ["Un roi très méchant, Pharaon, veut faire du mal aux bébés. La maman du petit Moûsâ a peur pour lui.", "Dieu lui demande de le poser sur le fleuve, et lui promet qu'il lui sera rendu. Elle a confiance.", "Le bébé est recueilli au palais. Il ne veut boire que le lait de sa maman : alors on la fait venir, et elle retrouve son enfant."], g: "Fais un câlin à quelqu'un de ta famille, et dis merci à Dieu pour cette personne.", q: "Quand tu as peur, à qui peux-tu en parler ?" },
    { t: "Yoûnous dans la nuit", v: [21, 86], l: [21, 86, 87], p: ["Yoûnous s'est mis en colère et il est parti. En mer, un énorme poisson l'avale.", "Tout est noir. Yoûnous comprend qu'il s'est trompé. Il appelle Dieu et reconnaît son erreur.", "Dieu l'entend, même au fond de la mer, et le sauve."], g: "Si tu as fait une erreur aujourd'hui, dis-le simplement, et demande pardon à Dieu.", q: "Est-ce qu'on peut parler à Dieu de partout ? Où aimes-tu Lui parler ?" },
    { t: "Soulaymân et la fourmi", v: [27, 19], l: [27, 18, 19], p: ["Soulaymân est un prophète et un grand roi. Un jour, il avance avec son armée vers une vallée pleine de fourmis.", "Une fourmi prévient les autres : rentrez chez vous, ils pourraient vous écraser sans le voir !", "Soulaymân l'entend. Il sourit, et remercie Dieu pour tout ce qu'Il lui a donné."], g: "Fais attention à plus petit que toi : une plante, une bête, un bébé.", q: "Pour quoi veux-tu dire merci à Dieu ce soir ?" },
    { t: "Maryam et son Seigneur", v: [3, 37], p: ["Maryam est encore petite. Elle grandit dans un lieu de prière, et Zakariyyâ prend soin d'elle.", "Chaque fois qu'il vient la voir, il trouve près d'elle de quoi manger. Il s'étonne : d'où cela te vient-il ?", "Elle répond : cela vient de Dieu."], g: "Avant de manger, pense à Celui qui te donne ce repas.", q: "Qu'est-ce que Dieu t'a donné aujourd'hui ?" },
    { t: "Les deux amis dans la grotte", v: [9, 40], p: ["Le Prophète, paix et salut sur lui, quitte La Mecque avec son ami Aboû Bakr. Des hommes les cherchent.", "Ils se cachent dans une grotte. Aboû Bakr entend des pas tout près et il a peur.", "Le Prophète le rassure : que penses-tu de deux personnes dont Dieu est le troisième ? Ne sois pas triste, Dieu est avec nous."], g: "Rassure un ami ou quelqu'un de ta famille.", q: "Qui est un bon ami pour toi ? Pourquoi ?", s: "Bukhârî 3653" }
  ];
  function lusR() { var x = S().recits; return x && typeof x === "object" ? x : {}; }
  function recitJour() { return duJour(RECITS, lusR(), A.today()); }
  function pas(k) { if (!kid()) return; var d = A.dayRec(); if (!d.kp || typeof d.kp !== "object") d.kp = {}; d.kp[k] = 1; A.addStar(); A.save(); }
  function faits() { var d = A.dayRec(), k = d.kp || {}; return { v: !!(k.v || d.lu), a: !!k.a, b: !!k.b }; }
  function verrou(pid) { // la Lanterne et l'Étoile s'ouvrent avec un adulte ; une progression déjà commencée reste ouverte
    if (!kid() || (pid !== "disciple" && pid !== "cheikh") || S().settings.lantOk) return false;
    var P = S().parcours; return !Object.keys(P.lecons).concat(Object.keys(P.quiz)).some(function (k) { return k.indexOf("disciple.") === 0; });
  }
  function porte(path) {
    var m = /^\/(?:parcours\/(disciple|cheikh)(?:\/|$)|(etoile))/.exec(path); if (!m || !verrou(m[1] || "cheikh")) return null;
    return { title: "Avec un adulte", back: "#/apprendre", tab: "#/apprendre", html: '<div class="card center"><h2>Bravo, te voilà déjà loin !</h2><p>La suite s\'ouvre avec un adulte. Montre-lui cette page : il pourra t\'accompagner.</p><button class="btn plein" id="lant">Code parental</button><a class="btn alt plein" href="#/enfant">Lire un récit en attendant</a></div>', bind: function (r) {
      $("#lant", r).onclick = function () { A.askPin("Code parental").then(function (ok) { if (ok) { S().settings.lantOk = 1; A.save(); A.render(); } }); };
    } };
  }
  function motHTML() { var m = S().mot; return m && m.text && !m.lu ? '<div class="card pro motp"><strong>Un mot pour toi</strong><p data-noi18n dir="auto">' + esc(m.text) + '</p><button class="btn alt" id="motlu">Merci !</button></div>' : ""; }
  function troisPas() {
    var f = faits(), n = A.CHEMIN().suite(), i = recitJour(), e = n && n.e, ap = !n || (n.acte && e && e.x.acte === "reciter") || (e ? verrou(e.pid) : verrou("cheikh")) ? { h: "#/enfant/recits/" + (i + 1), t: esc(RECITS[i].t) } : { h: n.h, t: n.t }, v = A.CHEMIN().pasV(), tout = f.v && f.a && f.b;
    return motHTML() + '<h3 class="p3h">Mes trois pas</h3>' + (tout ? '<div class="card pro assez"><strong>C\'est assez pour aujourd\'hui</strong><p>Bravo, ta lanterne brille ! Va jouer et aide tes parents.</p></div>' : "") +
      rang("#/pas/verset", etoile(f.v, 1), v ? "<span>" + esc(v.nom) + "</span>" : "", "Je dis un verset", "pro") + rang(ap.h, etoile(f.a, 2), "<span>" + ap.t + "</span>", "J'apprends", "pro") + rang("#/aimer", etoile(f.b, 3), "Un geste pour quelqu'un", "Je fais du bien", "pro");
  }
  function bindAccueil(r) { var b = $("#motlu", r); if (b) b.onclick = function () { S().mot.lu = A.today(); A.save(); A.render(); }; }
  function recitCarte() { var i = recitJour(); return '<a class="card plain-link hcard pro" href="#/enfant/recits/' + (i + 1) + '">' + etoile(lusR()[i + 1] === A.today()) + "<div><small>Le récit du jour</small><br><strong>" + esc(RECITS[i].t) + "</strong></div></a>"; }
  route(/^\/pas\/verset$/, function () {
    return Promise.all([A.loadQ(), A.loadOpt()]).then(function () {
      var v = A.CHEMIN().pasV(); if (!v) { A.navReplace("#/enfant"); return { title: "Je dis un verset", html: "" }; }
      return { title: "Je dis un verset", back: "#/", tab: "#/", html: '<p class="center">Écoute, puis répète doucement.</p><section class="hero etape grandv">' + A.CHEMIN().versetPlus(v.s, v.a) + '</section><button class="btn alt plein" id="ec">Écouter</button><button class="btn plein" id="rp">Je l\'ai répété</button>' + (v.n > 1 ? '<p class="muted center">Un verset par jour, et la sourate entre dans ton cœur.</p>' : ""), bind: function (r) {
        $("#ec", r).onclick = function () { A.playVerse(v.s, v.a); };
        $("#rp", r).onclick = function () { S().kidStars = (S().kidStars || 0) + 1; S().last = { s: v.s, a: v.a }; pas("v"); A.kMark(v.s, v.a, true); A.save(); A.creditReading(); toast("Bravo ! Un pas de plus."); A.navReplace("#/"); };
      } };
    });
  });
  route(/^\/enfant$/, function () {
    return A.loadQ().then(function (q) {
      var i = recitJour(), V = lusR(), st = S().kidStars || 0;
      var sour = '<p>Choisis une sourate, lis-la, puis touche chaque verset après l\'avoir répété.</p><div class="kst">' + etoile(true) + "<span>" + st + " versets répétés</span></div>" + '<ul class="list">' + [112, 108, 103, 110, 113, 114, 109, 111, 105, 107].map(function (n) { var s = q.byN[n]; return '<li><a href="#/enfant/' + n + '"><span class="badge">' + n + '</span><span class="nm">' + esc(s.fr) + '</span><span class="ar">' + esc(s.ar) + "</span></a></li>"; }).join("") + "</ul>";
      var rec = '<section class="hero etape"><p class="q">Le récit du jour</p><h2><a href="#/enfant/recits/' + (i + 1) + '">' + esc(RECITS[i].t) + '</a></h2><a class="btn" href="#/enfant/recits/' + (i + 1) + '">Lire le récit</a></section><ul class="list plate">' + RECITS.map(function (x, k) { return '<li><a href="#/enfant/recits/' + (k + 1) + '">' + etoile(!!V[k + 1], k + 1) + '<span class="nm">' + esc(x.t) + "</span>" + FL + "</a></li>"; }).join("") + "</ul>";
      var P = nc(), gestes = '<div class="card"><h3>Mes ablutions</h3><ol>' + (P.enfantWudu || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ol></div><div class="card"><h3>Ma prière</h3><ol>' + (P.enfantPriere || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></div>" + (kid() ? '<a class="btn alt plein" href="#/jeux">Jouer pour apprendre</a><a class="btn alt plein" href="#/parent">Espace du parent</a>' : "");
      return { title: "Espace enfant", html: '<div class="kid">' + A.segs("enfant", [["Récits", rec], ["Sourates", sour], ["Mes gestes", gestes]]) + "</div>" + (kid() ? "" : '<p class="muted">Un code parental (dans les réglages) protège la sortie de cet espace.</p>'), back: kid() ? "#/" : "#/aimer", tab: kid() ? "#/" : "#/aimer", bind: function () { document.body.classList.add("kid"); A.onLeave(function () { document.body.classList.remove("kid"); }); } };
    });
  });
  route(/^\/enfant\/recits\/([1-8])$/, function (m) {
    var i = +m[1] - 1, x = RECITS[i], l = x.l || x.v;
    var html = '<p class="muted">Récit ' + (i + 1) + " sur 8</p><h2>" + esc(x.t) + '</h2><div class="lesson">' + x.p.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + '</div><section class="hero etape">' + A.CHEMIN().versetPlus(x.v[0], x.v[1]) + '</section><button class="btn alt plein" id="ec">Écouter</button>' +
      '<div class="callout pro"><strong>Aujourd\'hui, j\'essaie</strong><p>' + esc(x.g) + '</p></div><div class="card"><strong>À raconter à un parent</strong><p>' + esc(x.q) + "</p></div>" + (kid() ? passage(l[0], l[1], l[2]) : "") +
      '<p class="muted small"><span>Sources :</span> <span>Coran ' + l[0] + ":" + l[1] + (l[2] ? "-" + l[2] : "") + " (Warsh)</span>" + (x.s ? " <span>" + x.s + "</span>" : "") + "</p>" + NOTE + '<button class="btn plein" id="rl">J\'ai lu le récit</button>';
    return { title: "Récit", html: html, back: "#/enfant", tab: kid() ? "#/" : "#/aimer", bind: function (r) {
      A.CHEMIN().complete(r);
      $("#ec", r).onclick = function () { A.playVerse(x.v[0], x.v[1]); };
      $("#rl", r).onclick = function () { var s = S(); if (!s.recits || typeof s.recits !== "object") s.recits = {}; s.recits[i + 1] = A.today(); pas("a"); A.save(); toast("Bravo ! Raconte-le à quelqu'un."); A.navReplace(kid() ? "#/" : "#/enfant"); };
    } };
  });
  function jeune() {
    var L = A.loc(), T = A.timesFor(L, A.ymd(Date.now(), L.tz));
    return { title: "Jeûne", back: "#/apprendre", tab: "#/apprendre", html: '<div class="lesson"><p>Jeûner, c\'est ne pas manger et ne pas boire, de l\'aube au coucher du soleil, pour Dieu.</p><p>Le mois du jeûne s\'appelle Ramadân. C\'est le mois où le Coran a été révélé.</p><p>Le jeûne devient obligatoire à la puberté. Avant, un enfant peut s\'entraîner s\'il en a la force, avec l\'accord de ses parents : une matinée, puis une journée.</p><p>Au temps du Prophète, paix et salut sur lui, les parents aidaient les enfants à jeûner le jour de ʿÂchoûrâʾ, et leur donnaient des jouets de laine pour patienter.</p></div><div class="callout pro"><strong>Tu as mal à la tête ou très soif ?</strong><p>Dis-le à un parent, et bois. Dieu veut pour nous la facilité.</p></div>' +
      '<div class="card"><h3>Aujourd\'hui</h3><div class="rk"><b>' + A.fmtT(T.fajr, L.tz) + "</b><span>Le jeûne commence (Fajr)</span></div><div class=\"rk\"><b>" + A.fmtT(T.maghrib, L.tz) + '</b><span>On mange et on boit (Maghrib)</span></div></div><p class="muted small"><span>Sources :</span> <span>Bukhârî 1960 ; Coran 2:184 (Warsh)</span></p>' + NOTE };
  }

  /* ================================================================ PARENT */
  function age(p) { if (!p || !p.age) return null; return Math.min(120, p.age + Math.max(0, Math.floor((Date.now() - (p.ageLe || p.cree || Date.now())) / 315576e5))); }
  function enfants() { return A.STORE().profiles.filter(function (p) { return A.isChild(p); }); }
  function data(id) { return id === A.STORE().active ? S() : A.STORE().data[id]; }
  function semaine(d) {
    var b = A.ymd(Date.now(), A.loc().tz), j = 0, v = 0, l = 0, K = [], L = (d.parcours && d.parcours.lecons) || {}, D = d.days || {}, R = d.recits || {};
    for (var i = 0; i < 7; i++) { var k = A.dayKey(A.addDays(b, -i)), x = D[k]; K.push(k); if (x) { v += x.lu || 0; if (x.p > 0 || x.lu || x.kp) j++; } }
    Object.keys(L).forEach(function (k) { if (K.indexOf(L[k]) >= 0) l++; }); Object.keys(R).forEach(function (k) { if (K.indexOf(R[k]) >= 0) l++; });
    return { j: j, v: v, l: l };
  }
  function etape(o, d) {
    var P = d.parcours || {}, dec = P.declared || {}, Q = P.quiz || {}, L = A.paliers(o), i, k;
    for (i = 0; i < L.length; i++) { if (dec[L[i].id] || !L[i].etapes) continue; for (k = 0; k < L[i].etapes.length; k++) { var q = Q[L[i].id + "." + L[i].etapes[k].n]; if (!(q && q.ok)) return { p: L[i], e: L[i].etapes[k] }; } return { p: L[i], e: L[i].etapes[L[i].etapes.length - 1] }; }
    return null;
  }
  function bas(id, a, on, t, s) { return '<label class="tcard"><span><b>' + t + "</b><small>" + s + '</small></span><input type="checkbox" class="sw" data-pid="' + id + '" data-op="' + a + '"' + (on ? " checked" : "") + "></label>"; }
  route(/^\/parent$/, function () {
    return A.guardAdulte(function () {
      return A.loadOpt().then(function (o) {
        var E = enfants(); if (!E.length) return { title: "Espace du parent", back: "#/profils", tab: "#/", html: '<p>Aucun profil enfant sur cet appareil.</p><a class="btn plein" href="#/profils/nouveau">Ajouter un profil</a>' };
        var html = '<p class="muted">Pour accompagner, pas pour surveiller : ce que ton enfant écrit reste à lui.</p>' + E.map(function (p, n) {
          var d = data(p.id) || {}, s = d.settings || {}, w = semaine(d), e = o && o.parcours ? etape(o, d) : null, q = e && e.e.quiz && e.e.quiz.length ? e.e.quiz[A.dayIndex() % e.e.quiz.length] : null, ag = age(p), mx = s.kidMax || 0;
          return '<section class="card pro"><div class="row between"><h2 data-noi18n dir="auto">' + esc(p.nom || tr("Enfant") + " " + (n + 1)) + "</h2>" + (ag ? "<span>" + ag + " ans</span>" : "") + '</div>' + (ag >= 18 ? '<div class="callout"><strong>Ton enfant est devenu adulte</strong><p>Passe son profil en « Homme » ou « Femme » : ses lectures, son parcours et ses écrits restent en place.</p><a class="btn" href="#/profils/modifier/' + p.id + '">Passer à un profil adulte</a></div>' : "") + '<h3>Ses sept derniers jours</h3><div class="projG"><div><b>' + w.j + "</b><span>jours de pratique</span></div><div><b>" + w.v + "</b><span>versets dits</span></div><div><b>" + w.l + "</b><span>leçons et récits</span></div></div>" +
            (e ? "<h3>Son étape</h3><p><span>" + esc(e.p.nom) + "</span> · <span>" + esc(e.e.titre) + "</span></p>" : "") + (q ? '<div class="callout pro"><strong>Une question pour ce soir</strong><p>' + esc(q.q) + "</p><details><summary>La réponse</summary><p>" + esc(q.c[q.r]) + "</p></details></div>" : "") +
            '<label class="f" for="mt' + p.id + '">Un mot d\'encouragement</label><input type="text" id="mt' + p.id + '" maxlength="140" autocomplete="off" value="' + esc(d.mot && !d.mot.lu ? d.mot.text : "") + '"><p class="muted small">Il apparaît sur son accueil, jusqu\'à ce que ton enfant dise merci.</p><button class="btn" data-mot="' + p.id + '">Envoyer</button>' +
            '<h3>Réglages de ce profil</h3>' + bas(p.id, "prayerTrack", s.prayerTrack, "Suivre ses prières", "À activer quand ton enfant se sent prêt.") + bas(p.id, "lantOk", s.lantOk, "Ouvrir les paliers Lanterne et Étoile", "Des leçons plus longues, à lire ensemble.") +
            bas(p.id, "grand", s.grand, "Montrer les règles de la puberté", p.type === "fille" ? "Le grand lavage, le jeûne, et les règles propres à la femme." : "Le grand lavage et toutes les règles du jeûne.") +
            '<div class="tcard"><span><b>Temps d\'écran par jour</b></span><select data-km2="' + p.id + '" aria-label="Temps d\'écran par jour">' + [0, 15, 30, 45, 60].map(function (v) { return '<option value="' + v + '"' + (mx === v ? " selected" : "") + ">" + (v ? v + " min" : "Sans limite") + "</option>"; }).join("") + '</select></div><a class="btn alt plein" href="#/profils/modifier/' + p.id + '">Modifier ce profil</a></section>';
        }).join("");
        return { title: "Espace du parent", html: html, back: kid() ? "#/" : "#/aimer", tab: "#/", bind: function (r) {
          function reg(id) { var d = data(id); d.settings = d.settings || {}; return d.settings; }
          $$("[data-op]", r).forEach(function (c) { c.onchange = function () { reg(c.dataset.pid)[c.dataset.op] = c.checked; A.save(); toast("Enregistré."); }; });
          $$("[data-km2]", r).forEach(function (c) { c.onchange = function () { reg(c.dataset.km2).kidMax = +c.value; A.save(); toast("Enregistré."); }; });
          $$("[data-mot]", r).forEach(function (b) { b.onclick = function () { var i = $("#mt" + b.dataset.mot, r), v = i.value.trim().slice(0, 140); if (!v) return i.focus(); data(b.dataset.mot).mot = { text: v, d: A.today() }; A.save(); toast("Ton mot l'attend sur son accueil."); }; });
        } };
      });
    });
  });
  route(/^\/profils\/modifier\/(p[a-z0-9]+)$/, function (m) {
    return A.guardParent(function () {
      var p = A.STORE().profiles.filter(function (x) { return x.id === m[1]; })[0]; if (!p) { A.navReplace("#/profils"); return { title: "Profils", html: "" }; }
      var enf = A.isChild(p), t = p.type;
      function b(k, l) { return '<button type="button" data-t="' + k + '" aria-pressed="' + (t === k) + '">' + l + "</button>"; }
      return { title: "Modifier le profil", back: "#/profils", html: '<label class="f" for="pn">Prénom (facultatif)</label><input type="text" id="pn" maxlength="24" autocomplete="off" value="' + esc(p.nom || "") + '"><p id="whoL" class="muted" style="margin:.9rem 0 .25rem">Qui utilise ce profil ?</p><div class="who" role="group" aria-labelledby="whoL">' + b("homme", "Homme") + b("femme", "Femme") + (enf ? b("garcon", "Enfant (garçon)") + b("fille", "Enfant (fille)") : "") + "</div>" +
        (enf ? '<div id="ageB"><label class="f" for="pa">Âge de l\'enfant</label><input type="number" id="pa" min="7" max="17" inputmode="numeric" value="' + (age(p) || "") + '"><p class="muted small">L\'âge avance ensuite tout seul, chaque année.</p></div>' : "") + '<p class="muted">Rien ne se perd : lectures, étoiles et parcours restent les mêmes.</p><button class="btn plein" id="go">Enregistrer</button>', bind: function (r) {
        $$(".who button", r).forEach(function (x) { x.onclick = function () { t = x.dataset.t; $$(".who button", r).forEach(function (y) { y.setAttribute("aria-pressed", String(y === x)); }); var a = $("#ageB", r); if (a) a.hidden = !/^(garcon|fille)$/.test(t); }; });
        $("#go", r).onclick = function () {
          var ke = /^(garcon|fille)$/.test(t), a = ke ? Math.round(+$("#pa", r).value) : null; if (ke && !(a >= 7 && a <= 17)) return toast("L'âge doit être compris entre 7 et 17 ans.");
          (enf ? A.askPin("Code parental") : Promise.resolve(true)).then(function (ok) {
            if (!ok) return; p.nom = $("#pn", r) ? $("#pn", r).value.trim().slice(0, 24) : p.nom; p.type = t; if (ke) { if (a !== age(p)) { p.age = a; p.ageLe = Date.now(); } } else if (enf) { p.age = null; delete p.ageLe; }
            A.save(); if (p.id === A.STORE().active) A.changed(); toast("Profil modifié."); A.navReplace("#/profils");
          });
        };
      } };
    });
  });
  function tuiles(gi) { return enfants().length ? gi("#/parent", "user", "Espace du parent") : ""; }

  return { fem: fem, accord: accord, accords: accords, nc: nc, lecon: lecon, noteEnf: noteEnf, NOTE: NOTE, petit: petit, jour: jour, moment: moment, vendrediHTML: vendrediHTML, ligneFemme: ligneFemme, troisPas: troisPas, bindAccueil: bindAccueil, recitCarte: recitCarte, porte: porte, pas: pas, jeune: jeune, age: age, tuiles: tuiles,
    couleur: function () { var t = type(); return t === "femme" ? "femme" : kid() ? "enfant" : ""; } };
};
/* TEXTES */
/* traductions : français, anglais, chinois, arabe. En arabe, les pages de la femme sont au féminin ; celles de l'enfant ont leur féminin dans i18n-ar-f.json. */
window.NurProfils.TEXTES = (function (L) {
  var o = { en: {}, zh: {}, ar: {} };
  L.forEach(function (r) { o.en[r[0]] = r[1]; o.zh[r[0]] = r[2]; o.ar[r[0]] = r[3]; });
  return o;
})([
  ["{0} ans","{0} years old","{0} 岁","{0} سنة"],
  ["{0} versets répétés","{0} verses repeated","已跟读 {0} 节","{0} آية رُدِّدت"],
  ["{0} j","{0} d","{0} 天","{0} ي"],
  ["jour {0}","day {0}","第 {0} 天","اليوم {0}"],
  ["Aller au contenu","Skip to content","跳到内容","انتقل إلى المحتوى"],
  ["Navigation principale","Main navigation","主导航","التنقل الرئيسي"],
  ["Retour","Back","返回","رجوع"],
  ["Mon espace","My space","我的空间","مساحتي"],
  ["Mon chemin","My path","我的道路","طريقي"],
  ["Ma pause","My pause","我的暂停","توقّفي"],
  ["Comprendre","Understand","了解","للفهم"],
  ["Elles ont ouvert le chemin","They opened the way","她们开辟了道路","فتحن الطريق"],
  ["Toutes leurs histoires","All their stories","她们的故事","قصصهن جميعًا"],
  ["Lire son histoire","Read her story","读她的故事","قراءة قصتها"],
  ["Toujours ouvert","Always open","始终敞开","أبواب مفتوحة دائمًا"],
  ["Chaque jour, quel qu'il soit, ces portes restent ouvertes.","Every day, whatever it is like, these doors stay open.","无论哪一天，这些门都始终敞开。","في كل يوم، كيفما كان، تبقى هذه الأبواب مفتوحة."],
  ["Évoquer Dieu","Remember God","记念真主","ذكر الله"],
  ["Invoquer, remercier","Call upon God, give thanks","祈求与感恩","الدعاء والشكر"],
  ["Lire ou écouter le Coran","Read or listen to the Quran","诵读或聆听《古兰经》","قراءة القرآن أو الاستماع إليه"],
  ["Comprendre un passage","Understand a passage","理解一段经文","فهم مقطع من القرآن"],
  ["Une même promesse","One and the same promise","同样的许诺","وعد واحد"],
  ["Dieu promet une bonne vie à quiconque fait le bien en croyant, homme ou femme.","God promises a good life to whoever does good and believes, man or woman.","真主许诺：凡信道而行善者，无论男女，都将获得美好的生活。","يعد الله بالحياة الطيبة كلَّ من عمل صالحًا وهو مؤمن، ذكرًا كان أو أنثى."],
  ["Lire le passage :","Read the passage:","阅读经文：","قراءة المقطع:"],
  ["Aujourd'hui, à ta mesure","Today, at your own pace","今天，量力而行","اليوم، على قدر استطاعتك"],
  ["Je garde son exemple","I keep her example","我记住她的榜样","أحتفظ بقدوتها"],
  ["Garder encore une fois","Keep it once more","再记一次","الاحتفاظ بها مرة أخرى"],
  ["Rencontrer la suivante","Meet the next one","认识下一位","التعرف إلى التالية"],
  ["Son exemple t'accompagne.","Her example goes with you.","她的榜样与你同行。","قدوتها ترافقك."],
  ["{0} sur 8","{0} of 8","{0} / 8","{0} من 8"],
  ["Elle a commencé le","It began on","开始日期","بدأت في"],
  ["La pureté est revenue le","Purity returned on","恢复洁净的日期","عادت الطهارة في"],
  ["Terminer la pause","End the pause","结束暂停","إنهاء التوقّف"],
  ["Le suivi des prières est suspendu, sans rien perdre de ton chemin. La lecture et l'écoute du Coran restent disponibles.","Prayer tracking is suspended, and nothing of your path is lost. Reading and listening to the Quran remain available.","礼拜记录已暂停，你的进度不会丢失。仍可诵读和聆听《古兰经》。","متابعة الصلوات متوقفة، دون أن يضيع شيء من طريقك. وتبقى قراءة القرآن والاستماع إليه متاحتين."],
  ["La durée maximale ({0} jours) est dépassée : la prière et le jeûne reprennent. Voir « Les saignements hors des règles », dans Comprendre.","The maximum duration ({0} days) has passed: prayer and fasting resume. See “Bleeding outside menstruation”, under Understand.","已超过最长期限（{0} 天）：应恢复礼拜和斋戒。请参阅“理解”中的“经期以外的出血”。","تجاوزت المدة القصوى ({0} يومًا): تُستأنف الصلاة والصيام. راجعي «الاستحاضة» في قسم «الفهم»."],
  ["Ta durée habituelle, prolongée de trois jours, est dépassée : la prière et le jeûne reprennent. Voir « Les saignements hors des règles », dans Comprendre.","Your usual duration, extended by three days, has passed: prayer and fasting resume. See “Bleeding outside menstruation”, under Understand.","你的惯常天数加三天已过：应恢复礼拜和斋戒。请参阅“理解”中的“经期以外的出血”。","تجاوزتِ عادتك مع ثلاثة أيام: تُستأنف الصلاة والصيام. راجعي «الاستحاضة» في قسم «الفهم»."],
  ["Lire dans « Comprendre »","Read under “Understand”","在“理解”中阅读","قراءته في «الفهم»"],
  ["Ma durée habituelle, en jours (facultatif)","My usual duration, in days (optional)","我的惯常天数（选填）","مدة عادتي بالأيام (اختياري)"],
  ["Indique un nombre de jours entre 1 et 15.","Enter a number of days between 1 and 15.","请输入 1 至 15 之间的天数。","أدخلي عدد أيام بين 1 و15."],
  ["Reprendre","Resuming","恢复","الاستئناف"],
  ["Jours de Ramadân dans cette pause, premier et dernier compris : {0}","Days of Ramaḍān in this pause, first and last included: {0}","此次暂停中的斋月天数（含首尾）：{0}","أيام رمضان في هذا التوقّف، مع اليوم الأول والأخير: {0}"],
  ["Tu peux corriger ce nombre dans la page Jeûne.","You can correct this number on the Fasting page.","你可以在“斋戒”页面更正此数字。","يمكنك تصحيح هذا العدد في صفحة الصيام."],
  ["Les ajouter à mes jours à rattraper","Add them to my days to make up","加入我的补斋天数","إضافتها إلى أيام القضاء"],
  ["Ajoutés à tes jours à rattraper.","Added to your days to make up.","已加入你的补斋天数。","أُضيفت إلى أيام القضاء."],
  ["C'est fait","Done","已完成","تم ذلك"],
  ["Choisis une date passée ou celle d'aujourd'hui.","Choose today's date or an earlier one.","请选择今天或更早的日期。","يجب اختيار تاريخ اليوم أو تاريخ سابق."],
  ["lochies","postnatal bleeding","产后出血","النفاس"],
  ["règles","menstruation","月经","الحيض"],
  ["La prière en commun à la mosquée n'est pas obligatoire pour toi ; tu peux y assister.","The congregational prayer at the mosque is not obligatory for you; you may attend it.","清真寺的聚礼对你不是义务；你可以参加。","صلاة الجمعة في المسجد غير واجبة عليك، ولك أن تحضريها."],
  ["Un jour béni : lis ou écoute la sourate Al-Kahf, et invoque Dieu à ton aise.","A blessed day: read or listen to surah Al-Kahf, and call upon God freely.","吉庆的一天：诵读或聆听山洞章，随心向真主祈求。","يوم مبارك: اقرئي سورة الكهف أو استمعي إليها، وادعي الله بما شئت."],
  ["al-Ḥâkim ; al-Bayhaqî","al-Ḥākim; al-Bayhaqī","哈基姆；拜哈基","الحاكم؛ البيهقي"],
  ["Il n'est pas de jour où Dieu libère plus de serviteurs du Feu. Un beau jour pour L'invoquer et L'évoquer.","There is no day on which God frees more servants from the Fire. A beautiful day to call upon Him and remember Him.","没有哪一天，真主从火狱中释放的仆人比这一天更多。这是祈求和记念祂的好日子。","ما من يوم أكثر من أن يعتق الله فيه عبدًا من النار من يوم عرفة. يوم جميل للدعاء والذكر."],
  ["Le jour où Dieu a sauvé Moûsâ et son peuple.","The day God saved Mūsā and his people.","真主拯救穆萨及其族人的日子。","اليوم الذي نجّى الله فيه موسى وقومه."],
  ["Le jour où Dieu a sauvé Moûsâ et son peuple. Beaucoup de grands jeûnent aujourd'hui.","The day God saved Mūsā and his people. Many grown-ups fast today.","真主拯救穆萨及其族人的日子。今天许多大人会斋戒。","اليوم الذي نجّى الله فيه موسى وقومه. يصوم كثير من الكبار اليوم."],
  ["Les pèlerins prient aujourd'hui sur la plaine de ʿArafa. Beaucoup de grands jeûnent, chez eux.","Pilgrims pray today on the plain of ʿArafa. Many grown-ups fast, at home.","朝觐者今天在阿拉法特平原祈祷。许多大人在家斋戒。","يدعو الحجاج اليوم في سهل عرفة. ويصوم كثير من الكبار في بيوتهم."],
  ["C'est le jour de la grande prière à la mosquée. Demande à tes parents si vous y allez ensemble.","It is the day of the great prayer at the mosque. Ask your parents if you are going together.","今天是清真寺聚礼的日子。问问爸爸妈妈要不要一起去。","إنه يوم الصلاة الكبرى في المسجد. اسأل والديك إن كنتم ستذهبون معًا."],
  ["Commence par une louange, puis un verset court.","Begin with a word of praise, then a short verse.","先赞颂真主，再诵一节短经文。","ابدئي بالحمد، ثم بآية قصيرة."],
  ["Tes objectifs sont atteints. Ferme NÛR et vis ta journée : appelle un proche, rends un service, prends soin de toi.","Your goals are met. Close NÛR and live your day: call someone close, do a favour, take care of yourself.","今天的目标已完成。合上 NÛR，好好过这一天：给亲人打个电话，帮别人一个忙，也照顾好自己。","اكتملت أهدافك. أغلقي نور وعيشي يومك: اتصلي بقريب، وقدّمي خدمة، واعتني بنفسك."],
  ["Hâdjar","Hājar","哈哲尔","هاجر"],
  ["Elle court, et l'eau jaillit","She runs, and the water springs up","她奔走，泉水涌出","سعت، فنبع الماء"],
  ["Ibrâhîm la laisse avec son nourrisson dans une vallée sans eau ni habitants. Elle lui demande si Dieu le lui a ordonné. Il répond oui. « Alors, Il ne nous abandonnera pas », dit-elle.","Ibrāhīm leaves her with her infant in a valley without water or people. She asks him whether God commanded it. He says yes. “Then He will not abandon us,” she says.","易卜拉欣把她和吃奶的孩子留在一个无水无人的山谷。她问他这是否是真主的命令。他说是。她说：“那么，祂不会抛弃我们。”","تركها إبراهيم مع رضيعها في وادٍ لا ماء فيه ولا أنيس. سألته: هل أمرك الله بهذا؟ قال: نعم. قالت: إذن لا يضيّعنا."],
  ["Quand l'eau manque, elle ne reste pas assise : sept fois, elle va de la colline d'aṣ-Ṣafâ à celle d'al-Marwa. Puis la source de Zamzam jaillit.","When the water runs out, she does not sit still: seven times she goes between the hills of aṣ-Ṣafā and al-Marwa. Then the spring of Zamzam gushes out.","水用尽时，她没有坐等：她在萨法和麦尔瓦两座小山之间往返七次。随后，渗渗泉涌出。","حين نفد الماء لم تبقَ جالسة: سعت سبع مرات بين الصفا والمروة. ثم نبعت عين زمزم."],
  ["Aujourd'hui encore, chaque pèlerin, homme ou femme, refait ses pas.","To this day, every pilgrim, man or woman, walks in her footsteps.","直到今天，每一位朝觐者，无论男女，都重走她的脚步。","وإلى اليوم، يسير كل حاج، رجلًا كان أو امرأة، على خطاها."],
  ["Fais aujourd'hui ta part d'une chose difficile, puis confie le reste à Dieu.","Today, do your part of something difficult, then entrust the rest to God.","今天，尽力做好一件难事中你该做的部分，其余托付真主。","قومي اليوم بنصيبك من أمر صعب، ثم فوّضي الباقي إلى الله."],
  ["Bukhârî {0} ; Coran {1}:{2} (Warsh)","Bukhārī {0}; Quran {1}:{2} (Warsh)","布哈里 {0}；《古兰经》{1}:{2}（沃尔什）","البخاري {0}؛ القرآن {1}:{2} (ورش)"],
  ["Bukhârî {0} ; Bukhârî {1}","Bukhārī {0}; Bukhārī {1}","布哈里 {0}；布哈里 {1}","البخاري {0}؛ البخاري {1}"],
  ["Bukhârî {0}-{1}","Bukhārī {0}-{1}","布哈里 {0}-{1}","البخاري {0}-{1}"],
  ["Coran {0}:{1} (Warsh)","Quran {0}:{1} (Warsh)","《古兰经》{0}:{1}（沃尔什）","القرآن {0}:{1} (ورش)"],
  ["Coran {0}:{1}-{2} (Warsh)","Quran {0}:{1}-{2} (Warsh)","《古兰经》{0}:{1}-{2}（沃尔什）","القرآن {0}:{1}-{2} (ورش)"],
  ["Coran {0}:{1} et {2}:{3} (Warsh)","Quran {0}:{1} and {2}:{3} (Warsh)","《古兰经》{0}:{1} 和 {2}:{3}（沃尔什）","القرآن {0}:{1} و{2}:{3} (ورش)"],
  ["Coran {0}:{1} ; Bukhârî {2}","Quran {0}:{1}; Bukhārī {2}","《古兰经》{0}:{1}；布哈里 {2}","القرآن {0}:{1}؛ البخاري {2}"],
  ["Coran {0}:{1} ; sourate {2}, Maryam","Quran {0}:{1}; surah {2}, Maryam","《古兰经》{0}:{1}；第 {2} 章 麦尔彦","القرآن {0}:{1}؛ سورة مريم ({2})"],
  ["La mère de Moûsâ","The mother of Mūsā","穆萨的母亲","أم موسى"],
  ["Elle confie ce qu'elle a de plus cher","She entrusts what she holds dearest","她托付了最珍爱的","أودعت أغلى ما عندها"],
  ["Pharaon fait tuer les garçons qui naissent. Dieu inspire à cette mère d'allaiter son enfant et, si elle craint pour lui, de le confier au fleuve, sans peur ni tristesse : il lui sera rendu.","Pharaoh has newborn boys killed. God inspires this mother to nurse her child and, if she fears for him, to entrust him to the river, without fear or grief: he will be returned to her.","法老下令杀害新生男婴。真主启示这位母亲哺乳孩子；若为他担忧，就把他托付给河流，不要害怕，也不要忧伤：他将被送还给她。","كان فرعون يقتل المواليد الذكور. فأوحى الله إلى هذه الأم أن أرضعيه، فإذا خفتِ عليه فألقيه في اليم، ولا تخافي ولا تحزني: سيُرَدّ إليها."],
  ["Elle le fait. L'enfant lui revient, pour que son cœur s'apaise.","She does so. The child comes back to her, so that her heart may be at peace.","她照做了。孩子回到她身边，使她心得安宁。","ففعلت. ورُدّ الطفل إليها كي يطمئن قلبها."],
  ["La confiance ne supprime pas la peur. Elle lui donne une direction.","Trust does not remove fear. It gives it a direction.","信赖并不消除恐惧，而是给它一个方向。","الثقة بالله لا تلغي الخوف، بل تمنحه وجهة."],
  ["Nomme une peur devant Dieu, avec tes mots, et remets-la-Lui.","Name a fear before God, in your own words, and hand it over to Him.","用自己的话向真主说出一个恐惧，把它交托给祂。","سمّي خوفًا أمام الله، بكلماتك، وسلّميه إليه."],
  ["Âsiya","Āsiya","阿西娅","آسية"],
  ["Libre dans le palais de Pharaon","Free in Pharaoh's palace","在法老宫中依然自由","حرّة في قصر فرعون"],
  ["Elle vit au cœur du pouvoir et du luxe, auprès d'un homme qui se prend pour Dieu. Elle choisit de croire.","She lives at the heart of power and luxury, beside a man who takes himself for God. She chooses to believe.","她生活在权势与奢华的中心，身边是一个自称为神的人。她选择了信仰。","عاشت في قلب السلطان والترف، مع رجل ادّعى الألوهية. فاختارت الإيمان."],
  ["Sa demande est restée dans le Coran : une maison près de Dieu, au Paradis.","Her request has remained in the Quran: a house near God, in Paradise.","她的祈求留在《古兰经》中：在乐园里、在真主那里的一座房屋。","بقي دعاؤها في القرآن: بيت عند الله في الجنة."],
  ["Dieu la donne en exemple à tous ceux qui croient, hommes et femmes.","God gives her as an example to all who believe, men and women.","真主以她为所有信士的榜样，无论男女。","ضربها الله مثلًا للذين آمنوا جميعًا، رجالًا ونساءً."],
  ["Reste droite aujourd'hui dans une chose où il serait plus facile de céder.","Stand firm today in something where giving in would be easier.","今天，在一件容易让步的事上坚守正直。","اثبتي اليوم في أمر يكون التنازل فيه أسهل."],
  ["Maryam","Maryam","麦尔彦","مريم"],
  ["Choisie, et seule avec Dieu","Chosen, and alone with God","被拣选，独自与主同在","مصطفاة، وحدها مع الله"],
  ["Elle grandit dans la prière. Les anges lui annoncent que Dieu l'a élue et purifiée.","She grows up in prayer. The angels tell her that God has chosen her and purified her.","她在礼拜中长大。天使们告诉她：真主拣选了她，使她纯洁。","نشأت في العبادة. وبشّرتها الملائكة بأن الله اصطفاها وطهّرها."],
  ["Puis vient l'épreuve : elle porte ʿÎsâ, seule face aux regards. Dieu lui demande de se taire, et c'est l'enfant, au berceau, qui parle pour elle.","Then comes the trial: she carries ʿĪsā, alone before people's eyes. God asks her to keep silent, and it is the child, in the cradle, who speaks for her.","随后考验来临：她怀着尔撒，独自面对众人的目光。真主命她沉默，而摇篮中的婴儿为她说话。","ثم جاء الابتلاء: حملت عيسى، وحدها أمام أنظار الناس. فأمرها الله بالصمت، وتكلّم الطفل في المهد عنها."],
  ["Une sourate entière porte son nom.","A whole surah bears her name.","有一整章经文以她命名。","سورة كاملة تحمل اسمها."],
  ["Offre-toi aujourd'hui un moment seule avec Dieu, même cinq minutes.","Give yourself a moment alone with God today, even five minutes.","今天给自己一段独自与主相处的时间，哪怕五分钟。","امنحي نفسك اليوم خلوة مع الله، ولو خمس دقائق."],
  ["La reine de Saba","The queen of Sheba","赛伯邑女王","ملكة سبأ"],
  ["Elle gouverne, elle écoute, elle reconnaît","She governs, she listens, she acknowledges","她治理，她倾听，她承认真理","حكمت، واستشارت، واعترفت"],
  ["Elle dirige un royaume. Quand arrive la lettre de Soulaymân, elle consulte son conseil avant de décider, et préfère la paix à la guerre.","She rules a kingdom. When Sulaymān's letter arrives, she consults her council before deciding, and prefers peace to war.","她统治一个王国。苏莱曼的信到来时，她先征询众臣再作决定，宁要和平而不要战争。","كانت تحكم مملكة. فلما جاءها كتاب سليمان استشارت قومها قبل أن تقرر، وآثرت السلم على الحرب."],
  ["Puis elle voit les signes, reconnaît la vérité et le dit devant tous.","Then she sees the signs, recognises the truth and says so before everyone.","后来她看见种种迹象，认识了真理，并当众说出。","ثم رأت الآيات، فعرفت الحق وأعلنته أمام الجميع."],
  ["Changer d'avis quand la vérité est claire demande de la force.","Changing one's mind when the truth is clear takes strength.","真理明确时改变主意，需要力量。","الرجوع إلى الحق حين يتضح يحتاج إلى قوة."],
  ["Avant une décision, demande conseil. Et reconnais une chose sur laquelle tu avais tort.","Before a decision, ask for advice. And acknowledge one thing you were wrong about.","作决定之前，先征求意见。并承认一件自己做错的事。","قبل اتخاذ قرار، استشيري. واعترفي بأمر كنتِ فيه مخطئة."],
  ["Khadîdja","Khadīja","赫蒂彻","خديجة"],
  ["La première à croire","The first to believe","第一位信道者","أول من آمن"],
  ["Commerçante respectée, elle est la première auprès du Prophète, paix et salut sur lui, quand il redescend bouleversé de la grotte de Ḥirâʾ.","A respected merchant, she is the first at the Prophet's side, peace and blessings be upon him, when he comes down shaken from the cave of Ḥirāʾ.","她是受人尊敬的商人。先知（愿主福安之）从希拉山洞惊魂未定地下来时，她第一个陪在他身边。","تاجرة محترمة، كانت أول من وقف إلى جانب النبي صلى الله عليه وسلم حين نزل مرتجفًا من غار حراء."],
  ["Elle le rassure : Dieu ne l'humiliera jamais, lui qui prend soin des siens, aide les pauvres et honore ses hôtes.","She reassures him: God will never disgrace him, he who cares for his kin, helps the poor and honours his guests.","她安慰他：真主绝不会使他受辱，因为他维系亲情、帮助穷人、款待宾客。","طمأنته: لا يخزيك الله أبدًا، فهو يصل الرحم ويعين المحتاج ويكرم الضيف."],
  ["Un jour, l'ange Djibrîl vient demander qu'on lui transmette le salut de son Seigneur.","One day, the angel Jibrīl comes to ask that her Lord's greeting be conveyed to her.","有一天，天使吉卜利勒前来，请人向她转达她的主的问候。","وذات يوم جاء جبريل يطلب أن تُبلَّغ السلام من ربها."],
  ["Rassure quelqu'un aujourd'hui, en lui disant le bien que tu vois en lui.","Reassure someone today by telling them the good you see in them.","今天去安慰一个人，告诉他你在他身上看到的优点。","طمئني أحدًا اليوم، وأخبريه بالخير الذي ترينه فيه."],
  ["ʿÂʾicha","ʿĀʾisha","阿伊莎","عائشة"],
  ["Celle que les savants venaient interroger","The one scholars came to question","学者们前来请教的人","من كان العلماء يسألونها"],
  ["Elle a rapporté un très grand nombre de paroles du Prophète, paix et salut sur lui.","She transmitted a very great number of the Prophet's sayings, peace and blessings be upon him.","她传述了先知（愿主福安之）的大量圣训。","روت عددًا كبيرًا جدًا من أحاديث النبي صلى الله عليه وسلم."],
  ["Quand un récit embarrassait les Compagnons, ils l'interrogeaient, et trouvaient toujours auprès d'elle une connaissance.","When a report puzzled the Companions, they would ask her, and always found knowledge with her.","圣门弟子遇到疑难的传述便去问她，总能从她那里得到知识。","كان الصحابة إذا أشكل عليهم حديث سألوها، فوجدوا عندها منه علمًا."],
  ["Apprendre, puis transmettre : son savoir éclaire encore tous les musulmans.","Learn, then pass on: her knowledge still enlightens all Muslims.","先学习，再传授：她的学识至今照亮所有穆斯林。","تتعلّم ثم تُعلِّم: ما زال علمها ينير المسلمين جميعًا."],
  ["Transmets aujourd'hui une chose que tu as apprise ici.","Pass on today one thing you learned here.","今天，把你在这里学到的一件事传授给别人。","انقلي اليوم شيئًا تعلّمتِه هنا."],
  ["Oumm Salama","Umm Salama","乌姆·赛莱迈","أم سلمة"],
  ["Le conseil qui a tout débloqué","The advice that unlocked everything","化解僵局的建议","المشورة التي حلّت الموقف"],
  ["À Ḥoudaybiyya, les Compagnons sont si tristes qu'aucun ne se lève quand le Prophète, paix et salut sur lui, leur demande de sacrifier leurs bêtes.","At Ḥudaybiyya, the Companions are so sad that none of them gets up when the Prophet, peace and blessings be upon him, asks them to sacrifice their animals.","在侯代比亚，圣门弟子十分悲伤，先知（愿主福安之）让他们宰牲时，无人起身。","في الحديبية، كان الصحابة في حزن شديد حتى لم يقم أحد حين أمرهم النبي صلى الله عليه وسلم أن ينحروا."],
  ["Oumm Salama lui conseille de sortir, sans un mot, et de le faire lui-même le premier.","Umm Salama advises him to go out, without a word, and be the first to do it himself.","乌姆·赛莱迈建议他出去，一言不发，自己先做。","فأشارت عليه أم سلمة أن يخرج دون أن يكلّم أحدًا، ويبدأ بنفسه."],
  ["Il suit son conseil. Tous se lèvent alors et font comme lui.","He follows her advice. Then they all get up and do as he did.","他采纳了她的建议。于是众人都起身效仿。","فأخذ بمشورتها. فقاموا جميعًا وفعلوا مثله."],
  ["Donne l'exemple aujourd'hui, sans discours, là où tu attends quelque chose des autres.","Set the example today, without speeches, where you expect something from others.","今天，在你对别人有所期待的地方，以行动作榜样，无须多言。","كوني اليوم قدوة، بلا كلام، حيث تنتظرين شيئًا من الآخرين."],
  ["Mes trois pas","My three steps","我的三步","خطواتي الثلاث"],
  ["Je dis un verset","I say a verse","我念一节经文","أقول آية"],
  ["J'apprends","I learn","我学习","أتعلّم"],
  ["Je fais du bien","I do good","我行善","أفعل الخير"],
  ["Un mot pour toi","A word for you","给你的一句话","كلمة لك"],
  ["Merci !","Thank you!","谢谢！","شكرًا!"],
  ["Écoute, puis répète doucement.","Listen, then repeat gently.","先听，再轻轻跟读。","استمع، ثم ردّد بهدوء."],
  ["Je l'ai répété","I repeated it","我跟读了","ردّدتها"],
  ["Un verset par jour, et la sourate entre dans ton cœur.","One verse a day, and the surah enters your heart.","每天一节，这一章就会进入你的心。","آية كل يوم، فتدخل السورة قلبك."],
  ["Bravo ! Un pas de plus.","Well done! One more step.","真棒！又前进了一步。","أحسنت! خطوة أخرى."],
  ["Récit","Story","故事","قصة"],
  ["Récits","Stories","故事","قصص"],
  ["Récit {0} sur {1}","Story {0} of {1}","故事 {0} / {1}","القصة {0} من {1}"],
  ["Le récit du jour","Today's story","今日故事","قصة اليوم"],
  ["Lire le récit","Read the story","读故事","قراءة القصة"],
  ["J'ai lu le récit","I read the story","我读完了","قرأت القصة"],
  ["Bravo ! Raconte-le à quelqu'un.","Well done! Tell it to someone.","真棒！讲给别人听吧。","أحسنت! احكها لأحد."],
  ["Sourates","Surahs","章节","السور"],
  ["Mes gestes","My gestures","我的动作","حركاتي"],
  ["Mes ablutions","My ablutions","我的小净","وضوئي"],
  ["Ma prière","My prayer","我的礼拜","صلاتي"],
  ["Jouer pour apprendre","Play to learn","边玩边学","اللعب للتعلّم"],
  ["Aujourd'hui, j'essaie","Today, I try","今天，我试试","اليوم أحاول"],
  ["À raconter à un parent","To tell a parent","讲给爸爸妈妈听","لأحكيه لأحد والديّ"],
  ["Sources :","Sources:","来源：","المصادر:"],
  ["Avec un adulte","With an adult","和大人一起","مع شخص كبير"],
  ["Bravo, te voilà déjà loin !","Well done, you have come a long way!","真棒，你已经走了很远！","أحسنت، لقد قطعت شوطًا طويلًا!"],
  ["La suite s'ouvre avec un adulte. Montre-lui cette page : il pourra t'accompagner.","The rest opens with an adult. Show them this page: they can go along with you.","后面的内容要和大人一起打开。给他看这一页，他可以陪着你。","ما بعد ذلك يُفتح مع شخص كبير. أرِه هذه الصفحة ليرافقك."],
  ["Lire un récit en attendant","Read a story in the meantime","先读一个故事","قراءة قصة في الانتظار"],
  ["Le bateau de Noûḥ","The ship of Nūḥ","努哈的船","سفينة نوح"],
  ["Noûḥ invite les siens à n'adorer que Dieu. Il recommence, longtemps. Presque personne ne l'écoute, mais il ne se décourage pas.","Nūḥ invites his people to worship God alone. He tries again, for a very long time. Hardly anyone listens, but he does not lose heart.","努哈劝族人只崇拜真主。他一次又一次，劝了很久。几乎没有人听，但他没有灰心。","دعا نوح قومه إلى عبادة الله وحده. وكرّر ذلك زمنًا طويلًا. لم يستمع إليه إلا القليل، لكنه لم ييأس."],
  ["Dieu lui demande de construire un grand bateau. Les gens passent et se moquent. Noûḥ continue.","God asks him to build a big ship. People walk by and laugh at him. Nūḥ keeps going.","真主命他造一艘大船。人们路过时嘲笑他。努哈继续造船。","أمره الله أن يصنع سفينة كبيرة. كان الناس يمرّون ويسخرون. ونوح يواصل."],
  ["Puis l'eau monte. Ceux qui ont cru montent avec lui, au nom de Dieu, et ils sont sauvés.","Then the water rises. Those who believed go aboard with him, in the name of God, and they are saved.","后来大水涨起。信道的人奉真主之名和他一起上船，得救了。","ثم ارتفع الماء. فركب معه الذين آمنوا، باسم الله، فنجوا."],
  ["Dis « bismi llâh » avant de commencer quelque chose.","Say “bismi llāh” before you start something.","做事之前，先念“奉真主之名”。","قل «بسم الله» قبل أن تبدأ شيئًا."],
  ["Qu'est-ce qui est difficile pour toi, et que tu veux continuer quand même ?","What is hard for you, that you want to keep doing anyway?","什么事对你来说很难，但你还想坚持？","ما الشيء الصعب عليك، وتريد أن تستمر فيه مع ذلك؟"],
  ["Ibrâhîm regarde le ciel","Ibrāhīm looks at the sky","易卜拉欣仰望天空","إبراهيم ينظر إلى السماء"],
  ["Autour d'Ibrâhîm, les gens adorent des astres et des statues. Lui, il réfléchit.","Around Ibrāhīm, people worship stars and statues. He thinks for himself.","易卜拉欣周围的人崇拜星辰和雕像。他却在思考。","كان الناس حول إبراهيم يعبدون الكواكب والأصنام. أما هو فكان يفكّر."],
  ["Il montre une étoile : elle disparaît. Puis la lune : elle se couche. Puis le soleil, si grand : il se couche aussi.","He points to a star: it disappears. Then the moon: it sets. Then the sun, so big: it sets too.","他指着一颗星星：星星不见了。又指月亮：月亮落下了。再指那么大的太阳：太阳也落下了。","أشار إلى كوكب فغاب. ثم إلى القمر فأفل. ثم إلى الشمس، وهي أكبر، فأفلت أيضًا."],
  ["Alors il dit : je me tourne vers Celui qui a créé les cieux et la terre.","Then he says: I turn to the One who created the heavens and the earth.","于是他说：我转向创造天地的主。","فقال: إني وجهت وجهي للذي فطر السماوات والأرض."],
  ["Ce soir, regarde le ciel et dis : « soubḥâna llâh ».","Tonight, look at the sky and say: “subḥāna llāh”.","今晚看看天空，说：“赞美真主”。","هذا المساء، انظر إلى السماء وقل: «سبحان الله»."],
  ["Qu'est-ce que tu trouves de plus beau dans ce que Dieu a créé ?","What do you find most beautiful in what God has created?","在真主创造的万物中，你觉得什么最美？","ما أجمل شيء في نظرك مما خلق الله؟"],
  ["Yoûsouf pardonne","Yūsuf forgives","优素福宽恕了","يوسف يعفو"],
  ["Les frères de Yoûsouf sont jaloux. Ils le jettent au fond d'un puits. Il est emmené loin de son père.","Yūsuf's brothers are jealous. They throw him into a well. He is taken far from his father.","优素福的哥哥们嫉妒他，把他扔进井底。他被带到远离父亲的地方。","غار إخوة يوسف منه، فألقوه في البئر. وأُخذ بعيدًا عن أبيه."],
  ["Les années passent. Yoûsouf devient un homme important. Un jour, ses frères viennent lui demander de l'aide, sans le reconnaître.","Years go by. Yūsuf becomes an important man. One day his brothers come to ask him for help, without recognising him.","许多年过去，优素福成了重要的人。一天，哥哥们来向他求助，却没有认出他。","مرّت السنون وصار يوسف ذا شأن. وذات يوم جاء إخوته يطلبون منه العون، ولم يعرفوه."],
  ["Il pourrait se venger. Il leur dit : pas de reproche sur vous aujourd'hui, que Dieu vous pardonne.","He could take revenge. He tells them: no blame on you today, may God forgive you.","他本可以报复。但他对他们说：今天不责备你们，愿真主饶恕你们。","كان يستطيع أن ينتقم. لكنه قال لهم: لا تثريب عليكم اليوم، يغفر الله لكم."],
  ["Pardonne à quelqu'un, dans ton cœur ou à voix haute.","Forgive someone, in your heart or out loud.","原谅一个人，在心里或说出来。","اعفُ عن أحد، في قلبك أو بصوت مسموع."],
  ["À qui aimerais-tu pardonner, ou demander pardon ?","Whom would you like to forgive, or ask for forgiveness?","你想原谅谁，或请求谁的原谅？","من تودّ أن تعفو عنه، أو أن تطلب منه العفو؟"],
  ["Le panier sur le fleuve","The basket on the river","河上的篮子","السلة على النهر"],
  ["Un roi très méchant, Pharaon, veut faire du mal aux bébés. La maman du petit Moûsâ a peur pour lui.","A very wicked king, Pharaoh, wants to harm the babies. Little Mūsā's mother is afraid for him.","一个很坏的国王法老想伤害婴儿。小穆萨的妈妈为他害怕。","كان ملك شرير اسمه فرعون يريد أن يؤذي الأطفال. فخافت أم موسى الصغير عليه."],
  ["Dieu lui demande de le poser sur le fleuve, et lui promet qu'il lui sera rendu. Elle a confiance.","God asks her to set him on the river, and promises he will be returned to her. She trusts Him.","真主让她把孩子放到河上，并许诺孩子会回到她身边。她信赖真主。","أمرها الله أن تضعه في النهر، ووعدها أن يردّه إليها. فوثقت بالله."],
  ["Le bébé est recueilli au palais. Il ne veut boire que le lait de sa maman : alors on la fait venir, et elle retrouve son enfant.","The baby is taken in at the palace. He will drink only his mother's milk: so she is sent for, and she finds her child again.","婴儿被宫里收留。他只肯喝妈妈的奶：于是人们请她来，她又找回了孩子。","أُخذ الرضيع إلى القصر. ولم يقبل إلا لبن أمه، فأتوا بها، فعاد إليها ولدها."],
  ["Fais un câlin à quelqu'un de ta famille, et dis merci à Dieu pour cette personne.","Hug someone in your family, and thank God for that person.","拥抱一位家人，并为有他而感谢真主。","عانق أحدًا من أسرتك، واشكر الله على وجوده."],
  ["Quand tu as peur, à qui peux-tu en parler ?","When you are afraid, whom can you talk to?","害怕的时候，你可以告诉谁？","حين تخاف، مع من تستطيع أن تتكلم؟"],
  ["Yoûnous dans la nuit","Yūnus in the dark","黑暗中的优努斯","يونس في الظلمات"],
  ["Yoûnous s'est mis en colère et il est parti. En mer, un énorme poisson l'avale.","Yūnus got angry and left. At sea, a huge fish swallows him.","优努斯生气离开了。在海上，一条大鱼吞下了他。","غضب يونس ومضى. وفي البحر ابتلعه حوت عظيم."],
  ["Tout est noir. Yoûnous comprend qu'il s'est trompé. Il appelle Dieu et reconnaît son erreur.","Everything is dark. Yūnus understands he made a mistake. He calls upon God and admits his error.","四周一片漆黑。优努斯明白自己错了。他呼唤真主，承认过错。","كل شيء مظلم. فهم يونس أنه أخطأ، فنادى الله واعترف بخطئه."],
  ["Dieu l'entend, même au fond de la mer, et le sauve.","God hears him, even at the bottom of the sea, and saves him.","即使在海底，真主也听见了他，并拯救了他。","فسمعه الله، حتى في قاع البحر، ونجّاه."],
  ["Si tu as fait une erreur aujourd'hui, dis-le simplement, et demande pardon à Dieu.","If you made a mistake today, just say so, and ask God for forgiveness.","如果今天做错了事，坦率说出来，并求真主饶恕。","إن أخطأت اليوم فقل ذلك ببساطة، واستغفر الله."],
  ["Est-ce qu'on peut parler à Dieu de partout ? Où aimes-tu Lui parler ?","Can we talk to God from anywhere? Where do you like to talk to Him?","我们可以在任何地方向真主诉说吗？你喜欢在哪里？","هل يمكننا أن ندعو الله من أي مكان؟ أين تحب أن تدعوه؟"],
  ["Soulaymân et la fourmi","Sulaymān and the ant","苏莱曼与蚂蚁","سليمان والنملة"],
  ["Soulaymân est un prophète et un grand roi. Un jour, il avance avec son armée vers une vallée pleine de fourmis.","Sulaymān is a prophet and a great king. One day, he marches with his army toward a valley full of ants.","苏莱曼是先知，也是伟大的国王。一天，他带着军队走向一个满是蚂蚁的山谷。","سليمان نبي وملك عظيم. وذات يوم سار بجيشه نحو وادٍ مليء بالنمل."],
  ["Une fourmi prévient les autres : rentrez chez vous, ils pourraient vous écraser sans le voir !","One ant warns the others: go into your homes, they might crush you without noticing!","一只蚂蚁提醒同伴：快回家，他们可能不知不觉踩到你们！","حذّرت نملة رفيقاتها: ادخلوا مساكنكم، قد يحطمونكم وهم لا يشعرون!"],
  ["Soulaymân l'entend. Il sourit, et remercie Dieu pour tout ce qu'Il lui a donné.","Sulaymān hears her. He smiles, and thanks God for all He has given him.","苏莱曼听见了。他微笑，感谢真主赐给他的一切。","سمعها سليمان فتبسّم، وشكر الله على كل ما أعطاه."],
  ["Fais attention à plus petit que toi : une plante, une bête, un bébé.","Take care of something smaller than you: a plant, an animal, a baby.","爱护比你弱小的：一株植物、一只动物、一个婴儿。","اعتنِ بمن هو أصغر منك: نبتة أو حيوان أو رضيع."],
  ["Pour quoi veux-tu dire merci à Dieu ce soir ?","What do you want to thank God for tonight?","今晚你想为什么感谢真主？","على ماذا تريد أن تشكر الله هذا المساء؟"],
  ["Maryam et son Seigneur","Maryam and her Lord","麦尔彦与她的主","مريم وربها"],
  ["Maryam est encore petite. Elle grandit dans un lieu de prière, et Zakariyyâ prend soin d'elle.","Maryam is still little. She grows up in a place of prayer, and Zakariyyā looks after her.","麦尔彦还小。她在礼拜的地方长大，由宰凯里雅照顾。","كانت مريم صغيرة. نشأت في مكان للعبادة، وكان زكريا يرعاها."],
  ["Chaque fois qu'il vient la voir, il trouve près d'elle de quoi manger. Il s'étonne : d'où cela te vient-il ?","Each time he visits her, he finds food beside her. He wonders: where does this come from?","他每次去看她，都发现她身边有食物。他惊讶地问：这是从哪里来的？","كلما دخل عليها وجد عندها رزقًا. فتعجّب: من أين لك هذا؟"],
  ["Elle répond : cela vient de Dieu.","She answers: it comes from God.","她回答：来自真主。","فقالت: هو من عند الله."],
  ["Avant de manger, pense à Celui qui te donne ce repas.","Before eating, think of the One who gives you this meal.","吃饭前，想一想赐给你这顿饭的主。","قبل أن تأكل، تذكّر من رزقك هذا الطعام."],
  ["Qu'est-ce que Dieu t'a donné aujourd'hui ?","What has God given you today?","今天真主赐给了你什么？","ماذا أعطاك الله اليوم؟"],
  ["Les deux amis dans la grotte","The two friends in the cave","山洞里的两位朋友","الصديقان في الغار"],
  ["Le Prophète, paix et salut sur lui, quitte La Mecque avec son ami Aboû Bakr. Des hommes les cherchent.","The Prophet, peace and blessings be upon him, leaves Mecca with his friend Abū Bakr. Men are looking for them.","先知（愿主福安之）和朋友艾布·伯克尔离开麦加。有人在追寻他们。","خرج النبي صلى الله عليه وسلم من مكة مع صاحبه أبي بكر. وكان رجال يبحثون عنهما."],
  ["Ils se cachent dans une grotte. Aboû Bakr entend des pas tout près et il a peur.","They hide in a cave. Abū Bakr hears footsteps very close and he is afraid.","他们躲进一个山洞。艾布·伯克尔听见近处的脚步声，心里害怕。","اختبآ في غار. سمع أبو بكر الأقدام قريبة فخاف."],
  ["Le Prophète le rassure : que penses-tu de deux personnes dont Dieu est le troisième ? Ne sois pas triste, Dieu est avec nous.","The Prophet reassures him: what do you think of two people when God is the third with them? Do not be sad, God is with us.","先知安慰他：两个人，真主是第三位，你还担心什么？别忧愁，真主与我们同在。","فطمأنه النبي: ما ظنك باثنين الله ثالثهما؟ لا تحزن إن الله معنا."],
  ["Rassure un ami ou quelqu'un de ta famille.","Reassure a friend or someone in your family.","安慰一位朋友或家人。","طمئن صديقًا أو أحدًا من أسرتك."],
  ["Qui est un bon ami pour toi ? Pourquoi ?","Who is a good friend to you? Why?","谁是你的好朋友？为什么？","من هو الصديق الصالح لك؟ ولماذا؟"],
  ["Jeûner, c'est ne pas manger et ne pas boire, de l'aube au coucher du soleil, pour Dieu.","Fasting means not eating and not drinking, from dawn to sunset, for God.","斋戒就是为了真主，从黎明到日落不吃不喝。","الصيام هو ألا نأكل ولا نشرب من الفجر إلى غروب الشمس، لله."],
  ["Le mois du jeûne s'appelle Ramadân. C'est le mois où le Coran a été révélé.","The month of fasting is called Ramaḍān. It is the month in which the Quran was revealed.","斋戒的月份叫作斋月（拉马丹），是《古兰经》降示的月份。","شهر الصيام اسمه رمضان. وهو الشهر الذي أُنزل فيه القرآن."],
  ["Le jeûne devient obligatoire à la puberté. Avant, un enfant peut s'entraîner s'il en a la force, avec l'accord de ses parents : une matinée, puis une journée.","Fasting becomes obligatory at puberty. Before that, a child can practise if strong enough, with the parents' agreement: a morning, then a whole day.","斋戒在进入青春期后成为义务。在此之前，孩子若有体力，可在父母同意下练习：先半天，再一天。","يصبح الصيام واجبًا عند البلوغ. وقبل ذلك يمكن للطفل أن يتدرّب إن استطاع، بموافقة والديه: صباحًا، ثم يومًا كاملًا."],
  ["Au temps du Prophète, paix et salut sur lui, les parents aidaient les enfants à jeûner le jour de ʿÂchoûrâʾ, et leur donnaient des jouets de laine pour patienter.","In the time of the Prophet, peace and blessings be upon him, parents helped children fast on the day of ʿĀshūrāʾ, and gave them woollen toys to pass the time.","在先知（愿主福安之）时代，父母帮助孩子在阿舒拉日斋戒，并给他们羊毛玩具打发时间。","في زمن النبي صلى الله عليه وسلم كان الآباء يعينون الأطفال على صيام عاشوراء، ويعطونهم لُعبًا من الصوف ليصبروا."],
  ["Tu as mal à la tête ou très soif ?","Do you have a headache, or are you very thirsty?","你头疼或很渴吗？","هل تشعر بصداع أو عطش شديد؟"],
  ["Dis-le à un parent, et bois. Dieu veut pour nous la facilité.","Tell a parent, and drink. God wants ease for us.","告诉爸爸妈妈，然后喝水。真主要我们便利。","أخبر أحد والديك واشرب. فالله يريد بنا اليسر."],
  ["Le jeûne commence (Fajr)","The fast begins (Fajr)","斋戒开始（晨礼）","يبدأ الصيام (الفجر)"],
  ["On mange et on boit (Maghrib)","We eat and drink (Maghrib)","可以吃喝（昏礼）","نأكل ونشرب (المغرب)"],
  ["Le grand lavage (al-ghousl) devient obligatoire dans certaines situations, à partir de la puberté : un parent te les expliquera. On commence par les ablutions, puis on lave tout le corps en frottant et sans interruption.","The full ritual bath (al-ghusl) becomes obligatory in certain situations, from puberty: a parent will explain them to you. Begin with the ablutions, then wash the whole body, rubbing and without interruption.","大净在进入青春期后的某些情况下成为义务：爸爸妈妈会给你解释。先做小净，然后不间断地搓洗全身。","يصبح الغسل واجبًا في بعض الحالات، ابتداءً من البلوغ: سيشرحها لك أحد والديك. يبدأ بالوضوء، ثم يُغسل الجسد كله مع الدلك ودون انقطاع."],
  ["Le jeûne : ni nourriture, ni boisson, de l'aube au coucher du soleil.","Fasting: no food or drink, from dawn to sunset.","斋戒：从黎明到日落不吃不喝。","الصيام: لا طعام ولا شراب، من الفجر إلى غروب الشمس."],
  ["On s'abstient de manger et de boire de l'aube (Fajr) au coucher du soleil (Maghrib).","One refrains from eating and drinking from dawn (Fajr) to sunset (Maghrib).","从黎明（晨礼）到日落（昏礼）不吃不喝。","يُمتنع عن الأكل والشرب من الفجر إلى غروب الشمس (المغرب)."],
  ["La personne âgée qui ne peut pas jeûner nourrit un pauvre par jour, selon l'avis des savants.","An elderly person who cannot fast feeds one poor person a day, according to scholars.","按学者的意见，无法斋戒的老人每天供一位穷人一餐。","كبير السن الذي لا يستطيع الصيام يطعم مسكينًا عن كل يوم، بحسب قول العلماء."],
  ["Espace du parent","Parent's space","家长空间","مساحة الوالدين"],
  ["Aucun profil enfant sur cet appareil.","No child profile on this device.","此设备上没有儿童档案。","لا يوجد ملف طفل على هذا الجهاز."],
  ["Pour accompagner, pas pour surveiller : ce que ton enfant écrit reste à lui.","To accompany, not to watch over: what your child writes stays theirs.","是陪伴，不是监视：孩子写下的内容属于他自己。","للمرافقة لا للمراقبة: ما يكتبه طفلك يبقى له."],
  ["Enfant","Child","孩子","طفل"],
  ["Ses sept derniers jours","Their last seven days","最近七天","أيامه السبعة الأخيرة"],
  ["jours de pratique","days of practice","练习天数","أيام الممارسة"],
  ["versets dits","verses said","念过的经文","آيات قيلت"],
  ["leçons et récits","lessons and stories","课程与故事","دروس وقصص"],
  ["Son étape","Their step","所在阶段","مرحلته"],
  ["Une question pour ce soir","A question for tonight","今晚的问题","سؤال لهذا المساء"],
  ["La réponse","The answer","答案","الجواب"],
  ["Un mot d'encouragement","A word of encouragement","一句鼓励的话","كلمة تشجيع"],
  ["Il apparaît sur son accueil, jusqu'à ce que ton enfant dise merci.","It appears on their home screen until your child says thank you.","它会显示在孩子的首页，直到孩子说谢谢。","تظهر على صفحته الرئيسية حتى يقول شكرًا."],
  ["Envoyer","Send","发送","إرسال"],
  ["Ton mot l'attend sur son accueil.","Your word is waiting on their home screen.","你的话已在孩子的首页等着。","كلمتك تنتظره على صفحته الرئيسية."],
  ["Réglages de ce profil","Settings for this profile","此档案的设置","إعدادات هذا الملف"],
  ["Suivre ses prières","Track their prayers","记录礼拜","متابعة صلواته"],
  ["À activer quand ton enfant se sent prêt.","Turn on when your child feels ready.","在孩子准备好时开启。","يُفعَّل حين يشعر طفلك أنه مستعد."],
  ["Ouvrir les paliers Lanterne et Étoile","Open the Lantern and Star levels","开放“灯笼”和“星辰”阶段","فتح مستويي الفانوس والنجمة"],
  ["Des leçons plus longues, à lire ensemble.","Longer lessons, to read together.","更长的课程，一起阅读。","دروس أطول، تُقرأ معًا."],
  ["Montrer les règles de la puberté","Show the rules of puberty","显示青春期相关规定","إظهار أحكام البلوغ"],
  ["Le grand lavage, le jeûne, et les règles propres à la femme.","The full ritual bath, fasting, and the rules specific to women.","大净、斋戒以及女性专属规定。","الغسل والصيام والأحكام الخاصة بالمرأة."],
  ["Le grand lavage et toutes les règles du jeûne.","The full ritual bath and all the rules of fasting.","大净以及斋戒的全部规定。","الغسل وجميع أحكام الصيام."],
  ["Modifier","Edit","修改","تعديل"],
  ["Modifier ce profil","Edit this profile","修改此档案","تعديل هذا الملف"],
  ["Modifier le profil","Edit profile","修改档案","تعديل الملف"],
  ["Profil modifié.","Profile updated.","档案已修改。","تم تعديل الملف."],
  ["L'âge avance ensuite tout seul, chaque année.","The age then moves forward by itself, every year.","之后年龄每年自动增加。","ثم يتقدّم العمر تلقائيًا كل سنة."],
  ["Rien ne se perd : lectures, étoiles et parcours restent les mêmes.","Nothing is lost: readings, stars and path stay the same.","什么都不会丢失：阅读、星星和进度都保持不变。","لا يضيع شيء: القراءات والنجوم والمسار تبقى كما هي."]
]);
