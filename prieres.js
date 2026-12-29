/* NÛR — les cinq prières, du début à la fin (v2.28) : un guide complet par prière, pour qui part de zéro, avec l'écoute de chaque parole.
   Module chargé avant app.js, qui l'appelle une fois avec ses outils (N). École malikite, riwaya de Warsh.
   Les paroles (arabe, phonétique, sens) viennent de contenus.js (validées par l'imam garant) et de quran.json ; ce qui est écrit ici (déroulé, statut de chaque
   parole, iqâma, oublis, prière derrière un imam) est sourcé dans la Risâla et al-Akhḍarî, et porte la mention « pas encore relu ».
   Les voix sont dans voix.json : { clé : mp3 en base64 }. Une clé absente s'affiche « Enregistrement à venir » : ajouter la clé suffit à la faire entendre.
   Aucune voix de synthèse, aucun être vivant représenté. État ajouté, facultatif : settings.priS = [sourate de la 1re rakʿa, sourate de la 2e]. */
window.NurPrieres = function (N) {
  "use strict";
  var $ = N.$, $$ = N.$$, esc = N.esc, tr = N.tr, ICO = N.ICO;
  function S() { return N.S(); }
  function P2() { return N.NC().salat; }
  /* n : rakʿa ; h : combien se récitent à voix haute */
  var PRI = {
    fajr: { n: 2, h: 2, t: "La prière du Fajr", i: "Dans son cœur, décider d'accomplir la prière du Fajr, que l'on appelle aussi Soubḥ. Il n'y a rien à dire à voix haute.",
      av: "Avant la prière : deux rakʿa légères, la raghîbat al-fajr. On y récite Al-Fâtiḥa seule, à voix basse.",
      ap: ["Rester assis à évoquer Dieu jusqu'au lever du soleil est recommandé.", "Pas de prière surérogatoire après le Fajr, tant que le soleil n'est pas bien levé."] },
    dhuhr: { n: 4, h: 0, t: "La prière du Dhuhr", i: "Dans son cœur, décider d'accomplir la prière du Dhuhr. Il n'y a rien à dire à voix haute.",
      av: "Avant la prière : deux rakʿa surérogatoires ou plus, deux par deux.", ap: ["Quatre rakʿa surérogatoires, deux par deux."] },
    asr: { n: 4, h: 0, t: "La prière du ʿAsr", i: "Dans son cœur, décider d'accomplir la prière du ʿAsr. Il n'y a rien à dire à voix haute.",
      av: "Avant la prière : quatre rakʿa surérogatoires, deux par deux.", ap: ["Pas de prière surérogatoire après le ʿAsr, jusqu'à la prière du Maghrib."] },
    maghrib: { n: 3, h: 2, t: "La prière du Maghrib", i: "Dans son cœur, décider d'accomplir la prière du Maghrib. Il n'y a rien à dire à voix haute.",
      ap: ["Deux rakʿa surérogatoires ; aller jusqu'à six est bien aussi."] },
    isha: { n: 4, h: 2, t: "La prière du ʿIshâʾ", i: "Dans son cœur, décider d'accomplir la prière du ʿIshâʾ. Il n'y a rien à dire à voix haute.",
      ap: ["Le chafʿ : deux rakʿa à voix haute, avec Al-Aʿlâ (87) dans la première et Al-Kâfiroûn (109) dans la seconde, puis le salut.", "Le witr : une seule rakʿa à voix haute, avec Al-Ikhlâṣ (112), Al-Falaq (113) et An-Nâs (114). Il termine les prières de la nuit."] }
  };
  var RK = ["Première rakʿa", "Deuxième rakʿa", "Troisième rakʿa", "Quatrième rakʿa"], NB = { 2: "Deux rakʿa", 3: "Trois rakʿa", 4: "Quatre rakʿa" };
  var VX = { 0: "À voix basse", 2: "À voix haute dans les deux premières rakʿa" };

  /* ---------------------------------------------------------------- les paroles : [arabe, phonétique, sens] */
  function mots() {
    var p = P2(), F = p.fajr;
    function f(i) { return [F[i][4], F[i][5], F[i][6]]; }
    return {
      takbir: f(1), amin: f(2), roukou: f(3), soujoud: f(5), ghfirli: f(6), qounout: f(10), salam: f(14), tachahhoud: p.tachahhoud, ibrahimiyya: p.ibrahimiyya,
      samia: ["سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ", "samiʿa llâhou li-man ḥamidah", "Dieu entend celui qui Le loue."],
      rabbana: ["رَبَّنَا وَلَكَ الْحَمْدُ", "rabbanâ wa laka l-ḥamd", "Notre Seigneur, à Toi la louange."],
      iqama: ["اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ، أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ، حَيَّ عَلَى الصَّلَاةِ، حَيَّ عَلَى الْفَلَاحِ، قَدْ قَامَتِ الصَّلَاةُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، لَا إِلَٰهَ إِلَّا اللَّهُ",
        "Allâhou akbar, Allâhou akbar, ach-hadou an lâ ilâha illâ llâh, ach-hadou anna Mouḥammadan rasoûlou llâh, ḥayya ʿalâ ṣ-ṣalâh, ḥayya ʿalâ l-falâḥ, qad qâmati ṣ-ṣalâh, Allâhou akbar, Allâhou akbar, lâ ilâha illâ llâh",
        "Dieu est le plus grand, Dieu est le plus grand. J'atteste qu'il n'y a de divinité que Dieu. J'atteste que Muhammad est le messager de Dieu. Venez à la prière. Venez à la réussite. La prière commence. Dieu est le plus grand, Dieu est le plus grand. Il n'y a de divinité que Dieu."],
      istighfar: ["أَسْتَغْفِرُ اللَّهَ", "astaghfirou llâh", "Je demande pardon à Dieu."],
      salamdoua: ["اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ", "allâhoumma anta s-salâm, wa minka s-salâm, tabârakta yâ dhâ l-djalâli wa l-ikrâm", "Ô Dieu, Tu es la Paix et de Toi vient la paix. Béni sois-Tu, ô Toi qui possèdes la majesté et la générosité."],
      soubhana: ["سُبْحَانَ اللَّهِ", "soubḥâna llâh", "Gloire à Dieu."],
      hamd: ["الْحَمْدُ لِلَّهِ", "al-ḥamdou lillâh", "Louange à Dieu."],
      tahlil: ["لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", "lâ ilâha illâ llâhou waḥdahou lâ charîka lah, lahou l-moulkou wa lahou l-ḥamd, wa houwa ʿalâ koulli chayʾin qadîr", "Il n'y a de divinité que Dieu, seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose."]
    };
  }

  /* ---------------------------------------------------------------- le déroulé. Étape : { t, s, g: [gestes], w: [paroles], n: [notes] } ; parole : { k ou q, s, d: quand, m: [manière], x: fois dans l'écoute, n: note } */
  function genre(m, f, a) { var t = N.type(); return t === "homme" || t === "garcon" ? m : t === "femme" || t === "fille" ? f : a; }
  function tk(d) { return { k: "takbir", s: "sunna", d: d }; }
  var BAS = "À voix basse", HAUT = "À voix haute", X3 = "Trois fois";
  function rakaa(k, r, su) {
    var p = PRI[k], v = r < p.h ? HAUT : BAS, L = [], R = r > 1;
    if (r === 0) {
      L.push({ t: "L'intention", s: "obligatoire", g: ["Debout, face à la qibla, les bras le long du corps.", p.i] });
      L.push({ t: "Le takbîr d'entrée", s: "obligatoire", g: ["Lever les mains à hauteur des épaules en disant cette parole, puis les laisser retomber le long du corps. C'est le seul moment de la prière où l'on lève les mains.", "La prière est commencée : on ne parle plus, on ne regarde plus autour de soi."], w: [{ k: "takbir", s: "obligatoire" }] });
    } else L.push({ t: r === 1 ? "Se relever pour la deuxième rakʿa" : r === 2 ? "Se relever pour la troisième rakʿa" : "Se relever pour la quatrième rakʿa", s: "obligatoire",
      g: [r === 2 ? "Se relever après le tachahhoud, sans lever les mains. Le takbîr se dit une fois debout." : "Se relever de la prosternation jusqu'à être debout, sans lever les mains."], w: [tk(r === 2 ? "Une fois debout" : "En se relevant")] });
    var w = [{ q: 1, s: "obligatoire", d: "Al-Fâtiḥa", m: [v], n: "On commence directement par « al-ḥamdou lillâhi rabbi l-ʿâlamîn », sans dire la basmala avant." }, { k: "amin", s: "recommandé", d: "À la fin d'Al-Fâtiḥa", m: [BAS] }];
    if (!R) w.push({ q: su[r], s: "sunna", d: "Puis une sourate", m: [v], n: r ? "Une autre sourate que dans la première rakʿa, placée après elle dans le Coran." : "N'importe quelle sourate ou quelques versets conviennent." });
    if (k === "fajr" && r === 1) w.push({ k: "qounout", s: "recommandé", d: "Puis le qounoût, propre à cette prière", m: [BAS], n: "Il se dit debout, les bras le long du corps, avant de s'incliner. S'il est oublié, il n'y a rien à réparer." });
    L.push({ t: R ? "Debout : Al-Fâtiḥa seule" : "Debout : la récitation", s: "obligatoire", g: [R ? "Debout, les bras le long du corps. Dans cette rakʿa, on ne récite pas d'autre sourate." : "Debout, les bras le long du corps. Le regard reste devant soi."].concat(r < p.h ? [genre("À voix haute : assez pour s'entendre soi-même et être entendu de son voisin.", "À voix haute, pour une femme : juste assez pour s'entendre soi-même.", "À voix haute : l'homme se fait entendre de son voisin ; la femme récite moins fort, juste assez pour s'entendre.")] : ["À voix basse : la langue et les lèvres bougent vraiment, on ne récite pas seulement dans sa tête."]), w: w });
    L.push({ t: "L'inclinaison (ar-roukoûʿ)", s: "obligatoire", g: ["Se pencher, le dos droit et horizontal, la tête dans l'alignement du dos, les mains posées sur les genoux. S'y arrêter, le corps immobile."], w: [tk("En s'inclinant"), { k: "roukou", s: "recommandé", d: "Une fois incliné", m: [X3, BAS], x: 3 }] });
    L.push({ t: "Le redressement", s: "obligatoire", g: ["Se redresser sans lever les mains, et rester un instant debout, bien droit."], w: [{ k: "samia", s: "sunna", d: "En se redressant" }, { k: "rabbana", s: "recommandé", d: "Une fois debout" }] });
    var sj = genre("Écarter les bras du corps et le ventre des cuisses.", "Garder les bras près du corps et le ventre près des cuisses.", "L'homme écarte les bras du corps et le ventre des cuisses ; la femme reste plus ramassée.");
    L.push({ t: "La première prosternation (as-soujoûd)", s: "obligatoire", g: ["Poser au sol le front et le nez, les paumes, les genoux et les orteils, tournés vers la qibla. S'y arrêter, le corps immobile.", sj], w: [tk("En descendant"), { k: "soujoud", s: "recommandé", d: "Le front au sol", m: [X3, BAS], x: 3 }], n: ["C'est le moment de demander à Dieu ce que l'on souhaite : l'invocation y est recommandée."] });
    L.push({ t: "L'assise entre les deux prosternations", s: "obligatoire", g: ["S'asseoir sur la hanche gauche, le pied gauche sous la jambe droite, le pied droit dressé, les mains sur les cuisses près des genoux."], w: [tk("En se relevant"), { k: "ghfirli", s: "recommandé", d: "Une fois assis", m: [X3, BAS], n: "L'enregistrement la dit deux fois de suite." }] });
    L.push({ t: "La seconde prosternation", s: "obligatoire", g: ["Se prosterner de nouveau, exactement comme la première fois."], w: [tk("En descendant"), { k: "soujoud", s: "recommandé", d: "Le front au sol", m: [X3, BAS], x: 3 }] });
    if (r === 1 && p.n > 2) L.push({ t: "La première assise", s: "sunna", g: ["S'asseoir comme entre les deux prosternations. Main gauche ouverte sur la cuisse gauche ; main droite fermée sur la cuisse droite, l'index tendu, que l'on remue pendant le tachahhoud."], w: [tk("En se relevant de la prosternation"), { k: "tachahhoud", s: "sunna", d: "Le tachahhoud", m: [BAS] }], n: ["On s'arrête à la fin du tachahhoud : pas de salut ici, la prière continue."] });
    return L;
  }
  function finale() {
    return [
      { t: "L'assise finale et le tachahhoud", s: "sunna", g: ["S'asseoir comme entre les deux prosternations. Main gauche ouverte sur la cuisse gauche ; main droite fermée sur la cuisse droite, l'index tendu, que l'on remue pendant le tachahhoud."], w: [tk("En se relevant de la prosternation"), { k: "tachahhoud", s: "sunna", d: "Le tachahhoud", m: [BAS] }] },
      { t: "La prière sur le Prophète", s: "recommandé", g: ["Rester assis, dans la même position."], w: [{ k: "ibrahimiyya", s: "recommandé", m: [BAS] }], n: ["On peut ensuite invoquer Dieu avec ses propres demandes, avant le salut."] },
      { t: "Le salut final (at-taslîm)", s: "obligatoire", g: ["Rester assis. Dire le salut en tournant la tête vers la droite. La prière est alors terminée."], w: [{ k: "salam", s: "obligatoire", d: "Vers la droite", n: "La partie obligatoire est « as-salâmou ʿalaykoum »." }, { k: "salam", d: "Puis vers la gauche", n: "Pour qui prie seul, le premier salut suffit (Risâla)." }] }
    ];
  }

  /* ---------------------------------------------------------------- les voix */
  var V = null, VU = {}, VERR = false;
  function voix() {
    if (V) return Promise.resolve(V);
    return fetch("voix.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { V = j.voix || {}; VERR = false; return V; }).catch(function () { VERR = true; return {}; });
  }
  function url(k) {
    if (!VU[k]) { var b = atob(V[k]), n = b.length, u = new Uint8Array(n); while (n--) u[n] = b.charCodeAt(n); VU[k] = URL.createObjectURL(new Blob([u], { type: "audio/mpeg" })); }
    return VU[k];
  }

  /* ---------------------------------------------------------------- l'écoute : une parole seule, ou toute la prière à la suite. Une parole sans enregistrement reste affichée le temps de la lire. */
  var G = { L: [], i: 0, on: false, tok: 0, seul: false, r: 0, a: null, h: 0, att: false };
  function el(x) { return $('#main .mot[data-i="' + x.i + '"]'); }
  function marque(x) {
    $$("#main .mot.joue").forEach(function (e) { e.classList.remove("joue"); });
    if (!x) return; var e = el(x), d = e && e.closest("details"); if (!e) return; if (d) d.open = true;
    e.classList.add("joue"); if (!G.seul) e.scrollIntoView({ block: x.q ? "start" : "center", behavior: N.reduced() ? "auto" : "smooth" });
  }
  function barre() {
    var b = document.getElementById("gbar"), x = G.L[G.i];
    if (!x) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "gbar"; b.className = "pbar"; document.body.appendChild(b); }
    b.innerHTML = '<div class="pinfo"><b>' + esc(x.t) + "</b><span>" + (G.att ? "À lire : enregistrement à venir" : x.d ? esc(x.d) : "") + "</span></div>" + (G.seul ? "" : '<button class="ib" id="gprev" aria-label="Parole précédente">⏮</button>') +
      '<button class="ib big" id="gplay" aria-label="' + (G.on ? "Pause" : "Écouter") + '">' + (G.on ? "❚❚" : "▶") + "</button>" + (G.seul ? "" : '<button class="ib" id="gnext" aria-label="Parole suivante">⏭</button>') + '<button class="ib" id="gstop" aria-label="Fermer le lecteur">×</button>';
    if (!G.seul) { $("#gprev", b).onclick = function () { va(Math.max(0, G.i - 1)); }; $("#gnext", b).onclick = function () { va(G.i + 1); }; }
    $("#gplay", b).onclick = bascule; $("#gstop", b).onclick = stop; N.i18n(b);
  }
  function tait() { clearTimeout(G.h); if (G.a) G.a.pause(); N.plStop(); }
  function stop() { G.tok++; tait(); G.L = []; G.i = 0; G.on = G.att = false; marque(null); barre(); }
  function bascule() {
    var x = G.L[G.i]; if (!x) return;
    if (G.on) { G.on = false; clearTimeout(G.h); if (x.q) N.plBascule(); else if (G.a) G.a.pause(); return barre(); }
    if (x.q && N.plEnPause()) { G.on = true; N.plBascule(); return barre(); }
    if (!x.q && !G.att && G.a && G.a.paused && G.a.currentTime > 0 && !G.a.ended) { G.on = true; G.a.play().catch(rate); return barre(); }
    va(G.i);
  }
  function rate() { G.on = false; barre(); }
  function lire(x, tok) { // pas de son : le temps d'une lecture lente
    G.att = !x.q; barre();
    var n = x.q ? x.nm : N.motsDe(x.k); G.h = setTimeout(function () { if (tok === G.tok) suite(); }, Math.max(5000, n * 800));
  }
  function suite() { if (G.seul) return stop(); va(G.i + 1); }
  function va(i) {
    var x = G.L[i]; if (!x) return stop();
    var tok = ++G.tok; tait(); G.i = i; G.on = true; G.att = false; G.r = 0; marque(x); barre();
    if (x.q) return N.playSuite(x.q, 1, x.n, function (ok) { if (tok !== G.tok) return; if (ok) suite(); else if (G.seul) stop(); else lire(x, tok); });
    if (!V || !V[x.k]) return lire(x, tok);
    var a = G.a || (G.a = new Audio()); a.onended = function () { if (tok !== G.tok) return; if (++G.r < (x.x || 1)) { a.currentTime = 0; a.play().catch(rate); } else G.h = setTimeout(function () { if (tok === G.tok) suite(); }, 350); };
    a.onerror = function () { if (tok === G.tok) lire(x, tok); };
    a.src = url(x.k); a.playbackRate = S().settings.speed || 1; a.play().catch(function () { if (tok === G.tok) rate(); });
  }

  /* ---------------------------------------------------------------- la page */
  function sourates() { var L = S().settings.priS; return Array.isArray(L) && L[0] >= 93 && L[0] < L[1] && L[1] <= 114 ? L : [110, 112]; }
  function page(k) {
    return Promise.all([N.loadQ(), N.loadOpt(), voix()]).then(function (res) {
      var q = res[0], p = PRI[k], M = mots(), su = sourates(), W = [], n = 0, L0 = N.loc(), T = N.timesFor(L0, N.ymd(Date.now(), L0.tz)), manque = false;
      N.motsDe = function (z) { return M[z][1].split(/\s+/).length; };
      function mot(w, et, seq) {
        var i = W.length, x = { i: i, t: et, d: w.d || "", k: w.k, q: w.q, x: w.x, seq: seq }, s = w.q && q.byN[w.q], c, son = w.q || res[2][w.k]; W.push(x);
        if (s) { x.n = s.v.length; x.nm = s.v.reduce(function (z, v) { return z + v[1].split(/\s+/).length; }, 0); }
        if (!son && !VERR) manque = true;
        c = s ? s.v.map(function (v) { return '<div class="gv"><div class="ar-line mushaf" lang="ar" dir="rtl">' + esc(v[1]) + "</div>" + N.phonLine(w.q, v[0], q) + "</div>"; }).join("") : N.formule(M[w.k][0], M[w.k][1], M[w.k][2]);
        return '<div class="mot" data-i="' + i + '"><div class="row between"><b>' + (w.d && !(s && w.q !== 1) ? "<span>" + esc(w.d) + "</span>" : s ? "<span>" + esc(w.d) + '</span> <span data-noi18n>·</span> <span>' + esc(s.fr) + "</span>" : "<span>À dire</span>") + "</b>" + N.statPill(w.s) + "</div>" + c +
          '<div class="row between"><small class="muted">' + (w.m || []).map(function (m) { return "<span>" + m + "</span>"; }).join(" · ") + "</small>" +
          (son ? '<button type="button" class="btn alt small" data-ec="' + i + '">▶ Écouter</button>' : '<small class="muted">Enregistrement à venir</small>') + "</div>" + (w.n ? '<p class="muted small">' + esc(w.n) + "</p>" : "") + "</div>";
      }
      function etapes(L) {
        return '<ol class="guide">' + L.map(function (e) {
          n++; return '<li><div class="row between"><b><span data-noi18n>' + n + ".</span> <span>" + esc(e.t) + "</span></b>" + N.statPill(e.s) + "</div>" + e.g.map(function (g) { return "<p>" + esc(g) + "</p>"; }).join("") + (e.w || []).map(function (w) { return mot(w, e.t, true); }).join("") + (e.n || []).map(function (x) { return '<p class="muted small">' + esc(x) + "</p>"; }).join("") + "</li>";
        }).join("") + "</ol>";
      }
      function pli(t, s, c, o) { return '<details class="card fold"' + (o ? " open" : "") + "><summary><span><strong>" + t + "</strong>" + (s ? "<small>" + s + "</small>" : "") + "</span></summary>" + c + "</details>"; }
      function choix(id, v, a, b) { var o = "", i; for (i = a; i <= b; i++) o += '<option value="' + i + '"' + (i === v ? " selected" : "") + ">" + esc(q.byN[i].fr) + "</option>"; return '<select id="' + id + '">' + o + "</select>"; }

      var enf = N.isChild() && N.NC().enfantPriere, e = N.CHEMIN().etatPriere(k), h = "<h2>" + p.t + "</h2>";
      h += '<div class="seg gseg" role="tablist" aria-label="Les cinq prières">' + N.ORDER.map(function (o) { return '<button role="tab" data-gp="' + o[0] + '" aria-selected="' + (o[0] === k) + '">' + o[1] + "</button>"; }).join("") + "</div>";
      h += "<p>" + esc(N.FICHES[k].d) + '</p><div class="gpi"><div><b data-noi18n>' + N.fmtT(T[k], L0.tz) + "</b><small>Aujourd'hui</small></div><div><b>" + NB[p.n] + "</b><small>obligatoires</small></div><div><b>" + (p.h === p.n ? HAUT : p.h ? "Haute, puis basse" : BAS) + "</b><small>" + (p.h && p.h < p.n ? VX[2] : "La récitation") + "</small></div></div>";
      if (enf) {
        var E = enf.slice(), sal = E.pop();
        if (p.n > 2) E.push(p.n === 3 ? "Je me relève et je fais encore une rakʿa, avec Al-Fâtiḥa seulement." : "Je me relève et je fais encore deux rakʿa, avec Al-Fâtiḥa seulement.", "Je m'assois encore et je récite le tachahhoud.");
        h += N.kidList(E.concat(sal), "La prière expliquée simplement");
      }
      var corps = "", r;
      /* choix des sourates */
      corps += '<div class="card"><h3>Quelles sourates après Al-Fâtiḥa ?</h3><p class="muted">Garde celles que tu connais, ou choisis les plus courtes : elles s\'affichent et s\'écoutent dans le guide.</p><label class="f" for="gs1">Dans la première rakʿa</label>' + choix("gs1", su[0], 93, 113) + '<label class="f" for="gs2">Dans la deuxième rakʿa</label>' + choix("gs2", su[1], su[0] + 1, 114) + "</div>";
      for (r = 0; r < p.n; r++) corps += pli(RK[r], (r < p.h ? HAUT : BAS), etapes(rakaa(k, r, su)), r === 0);
      corps += pli("Pour terminer la prière", "Le tachahhoud, puis le salut", etapes(finale()), false);

      var avant = "<ul class=\"plain dots\"><li>L'heure de la prière est arrivée : avant, elle ne compte pas.</li><li>Les ablutions sont faites.</li><li>" + genre("Des vêtements propres, qui couvrent au moins du nombril aux genoux ; se vêtir plus complètement est mieux.", "Des vêtements propres et amples, qui couvrent tout le corps sauf le visage et les mains.", "Des vêtements propres : l'homme se couvre au moins du nombril aux genoux ; la femme, tout le corps sauf le visage et les mains.") + "</li><li>L'endroit est propre, et l'on se tient face à la qibla.</li>" + (p.av ? "<li>" + esc(p.av) + "</li>" : "") + "</ul>" +
        '<p class="row"><a class="btn alt small" href="#/guide?t=wudu">Les ablutions, pas à pas</a><a class="btn alt small" href="#/qibla">Direction de la qibla</a></p><h4>L\'iqâma, juste avant de commencer</h4><p>' + genre("Même seul, un homme dit l'iqâma avant une prière obligatoire.", "Une femme peut dire l'iqâma, à voix basse : c'est bien, sans être demandé.", "Même seul, un homme dit l'iqâma avant une prière obligatoire. Pour une femme, c'est bien, sans être demandé.") + "</p>" + mot({ k: "iqama", s: genre("sunna", "recommandé", "sunna") }, "L'iqâma", false);

      var apres = "<p>Rester un moment à sa place et se souvenir de Dieu. Rien n'est obligatoire ici, tout est recommandé.</p>" + [["istighfar", X3], ["salamdoua"], ["soubhana", "33 fois"], ["hamd", "33 fois"], ["takbir", "33 fois"], ["tahlil", "Une fois, pour compléter les cent"]].map(function (x) { return mot({ k: x[0], s: "recommandé", m: x[1] ? [x[1]] : [] }, "Après la prière", false); }).join("") +
        '<p><a class="btn alt" href="#/priere/apres">Compter, et lire Âyat al-Koursî</a></p><h4>Les prières surérogatoires</h4>' + N.ulist(p.ap);
      var imam = N.ulist(["Dire le takbîr d'entrée après lui, puis le suivre dans chaque geste, sans jamais le devancer.", "Quand il récite à voix haute, se taire et écouter ; dire « âmîn » à voix basse à la fin d'Al-Fâtiḥa.", "Quand il récite à voix basse, réciter aussi, à voix basse.", "Quand il dit « samiʿa llâhou li-man ḥamidah », répondre seulement « rabbanâ wa laka l-ḥamd ».", "Saluer après lui. Si des rakʿa ont été manquées, se relever après son salut et les accomplir."]);
      var oubli = N.ulist(["Un doute sur le nombre de rakʿa : retenir le plus petit, faire ce qui manque, saluer, puis se prosterner deux fois et saluer de nouveau.", "Un acte obligatoire oublié : la prosternation ne le remplace pas, il faut l'accomplir.", "Deux sunna oubliées ou plus, comme la première assise et son tachahhoud : se prosterner deux fois juste avant le salut.", "Un acte recommandé oublié : rien à réparer.", "Parler volontairement, rire ou perdre ses ablutions annule la prière : on la recommence."]);
      var C2 = N.NC().converti || {}, coeur = "<p>" + esc(C2.minimale || "") + '</p><p class="muted small">' + esc(C2.minimaleSrc || "") + "</p>" + N.ulist(["Al-Fâtiḥa peut se lire sur une page pendant la prière, tant qu'elle n'est pas sue.", "Un ordre pour apprendre : Al-Fâtiḥa, puis les paroles de l'inclinaison et de la prosternation, puis le tachahhoud, puis une courte sourate."]) + '<p><a class="btn alt small" href="#/reciter/1">Apprendre Al-Fâtiḥa</a></p>';
      var sens = '<div class="rk"><span>' + N.statPill("obligatoire") + "</span><span>Sans cet acte, la prière n'est pas valable.</span></div><div class=\"rk\"><span>" + N.statPill("sunna") + "</span><span>Fortement recommandé : le Prophète le faisait avec constance. L'oublier n'annule pas la prière.</span></div><div class=\"rk\"><span>" + N.statPill("recommandé") + '</span><span>Récompensé. Le laisser n\'enlève rien à la prière.</span></div><p class="muted small">À côté du titre d\'une étape, le mot concerne le geste ; à côté d\'une parole, il concerne la parole.</p>';
      var horsL = [1].concat(su), pret = horsL.every(function (z) { return N.audHas(z); });

      h += '<div class="gacts"><button type="button" class="btn plein" id="gtout">▶ Écouter toute la prière</button>' + (e && e.on ? (e.fait || e.venir ? '<a class="btn alt plein" href="#/rencontre/' + k + '">' + (e.fait ? "Accomplie : ouvrir ma rencontre" : "Ma rencontre après cette prière") + "</a>" : '<button type="button" class="btn alt plein" id="gfait">Je l\'ai accomplie</button>') : "") + "</div>";
      h += '<p class="muted small">Cette écoute sert à apprendre : on prie ensuite avec sa propre voix.</p>' + (VERR ? '<div class="callout warn">Les enregistrements n\'ont pas pu être chargés. Vérifie la connexion, puis rouvre cette page.</div>' : '<p class="muted small" id="gman">Quelques paroles n\'ont pas encore d\'enregistrement : elles restent à l\'écran le temps de les lire.</p>');
      h += pli("Avant de commencer", "Heure, ablutions, vêtements, qibla, iqâma", avant) + pli("Obligatoire, sunna, recommandé", "Ce que ces mots veulent dire", sens) + corps + pli("Après la prière", "Évoquer Dieu, et les prières surérogatoires", apres) + pli("Derrière un imam", "Ce qui change à la mosquée", imam) + pli("En cas d'oubli ou de doute", "Comment réparer", oubli) + pli("Pas encore tout par cœur ?", "Prier dès aujourd'hui, et apprendre peu à peu", coeur);
      h += '<div class="card"><h3>Écouter sans connexion</h3><p class="muted" id="ghst">' + (pret ? "Al-Fâtiḥa et tes deux sourates sont enregistrées sur cet appareil. Les autres paroles y sont déjà." : "Les paroles de la prière s'écoutent déjà sans connexion. Al-Fâtiḥa et tes deux sourates sont à télécharger une fois.") + "</p>" + (pret ? "" : '<button type="button" class="btn alt" id="ghl">Télécharger pour le hors ligne</button>') + "</div>";
      h += N.ECOLE() + N.NOTE() + N.srcList(P2().sources.concat(["Muslim 591 et 597"])) + '<p class="muted small">Voix des paroles : Muhammad Jumah pour OpenDua, <a href="https://creativecommons.org/licenses/by/4.0/deed.fr" target="_blank" rel="noopener">licence CC BY 4.0</a>, enregistrements découpés pour NÛR. Récitations du Coran : mp3quran.net.</p>';
      if (!manque) h = h.replace(/<p class="muted small" id="gman">.*?<\/p>/, "");
      return { title: N.ORDER.filter(function (o) { return o[0] === k; })[0][1], html: h, back: "#/", tab: "#/", bind: function (R) {
        $$("[data-gp]", R).forEach(function (b) { b.onclick = function () { if (b.dataset.gp !== k) N.navReplace("#/priere/guide/" + b.dataset.gp); }; });
        var sel = $('.gseg [aria-selected="true"]', R); if (sel && sel.parentNode.scrollWidth > sel.parentNode.clientWidth) sel.scrollIntoView({ block: "nearest", inline: "center" });
        $$("[data-ec]", R).forEach(function (b) { b.onclick = function () { var i = +b.dataset.ec, x = G.L[G.i]; if (G.seul && x && x.i === i) return bascule(); N.plPret(); G.L = [W[i]]; G.seul = true; va(0); }; });
        $("#gtout", R).onclick = function () { N.plPret(); G.L = W.filter(function (x) { return x.seq; }); G.seul = false; va(0); };
        var f = $("#gfait", R); if (f) f.onclick = function () { N.CHEMIN().cocherPriere(k); if (navigator.vibrate) navigator.vibrate(10); location.hash = "#/rencontre/" + k; };
        function garde() { var a = +$("#gs1", R).value, b = +$("#gs2", R).value; S().settings.priS = [a, b > a ? b : a + 1]; N.save(); N.render(); }
        $("#gs1", R).onchange = $("#gs2", R).onchange = garde;
        var hl = $("#ghl", R); if (hl) hl.onclick = function () {
          hl.disabled = true; $("#ghst", R).textContent = tr("Téléchargement en cours…");
          horsL.reduce(function (P, z) { return P.then(function (ok) { return ok && (N.audHas(z) || N.audDownload(z)); }); }, Promise.resolve(true)).then(function (ok) { if (ok) N.toast("La prière s'écoute maintenant sans connexion."); if (R.contains(hl)) N.render(); });
        };
        N.onLeave(stop);
      } };
    });
  }
  /* les cinq guides, en liste : dans « Comprendre » et dans le guide des ablutions et de la prière */
  function liste() {
    return N.ORDER.map(function (o) { var p = PRI[o[0]]; return N.rang("#/priere/guide/" + o[0], "<span>" + NB[p.n] + "</span> · <span>" + (p.h === p.n ? HAUT : p.h ? "Haute, puis basse" : BAS) + "</span>", "<b><span>" + p.t + "</span></b>"); }).join("");
  }
  N.route(/^\/priere\/guide\/(fajr|dhuhr|asr|maghrib|isha)$/, function (m) { return page(m[1]); });
  return { liste: liste, titre: function (k) { return PRI[k].t; } };
};
/* Textes de ce module en anglais, chinois et arabe (traduits par Claude, à relire). Formes arabes impersonnelles : les mêmes pour un homme et pour une femme. */
(function (L) { Object.keys(L).forEach(function (k) { Object.assign(window.NurDurer.TEXTES[k] = window.NurDurer.TEXTES[k] || {}, L[k]); }); })({
 "en": {
  "La prière du Fajr": "The Fajr prayer",
  "La prière du Dhuhr": "The Dhuhr prayer",
  "La prière du ʿAsr": "The ʿAsr prayer",
  "La prière du Maghrib": "The Maghrib prayer",
  "La prière du ʿIshâʾ": "The ʿIshāʾ prayer",
  "Dans son cœur, décider d'accomplir la prière du Fajr, que l'on appelle aussi Soubḥ. Il n'y a rien à dire à voix haute.": "In the heart, decide to perform the Fajr prayer, also called Ṣubḥ. Nothing is said aloud.",
  "Dans son cœur, décider d'accomplir la prière du Dhuhr. Il n'y a rien à dire à voix haute.": "In the heart, decide to perform the Dhuhr prayer. Nothing is said aloud.",
  "Dans son cœur, décider d'accomplir la prière du ʿAsr. Il n'y a rien à dire à voix haute.": "In the heart, decide to perform the ʿAsr prayer. Nothing is said aloud.",
  "Dans son cœur, décider d'accomplir la prière du Maghrib. Il n'y a rien à dire à voix haute.": "In the heart, decide to perform the Maghrib prayer. Nothing is said aloud.",
  "Dans son cœur, décider d'accomplir la prière du ʿIshâʾ. Il n'y a rien à dire à voix haute.": "In the heart, decide to perform the ʿIshāʾ prayer. Nothing is said aloud.",
  "Avant la prière : deux rakʿa légères, la raghîbat al-fajr. On y récite Al-Fâtiḥa seule, à voix basse.": "Before the prayer: two light rakʿa, the raghībat al-fajr. Only Al-Fātiḥa is recited in them, quietly.",
  "Avant la prière : deux rakʿa surérogatoires ou plus, deux par deux.": "Before the prayer: two supererogatory rakʿa or more, two by two.",
  "Avant la prière : quatre rakʿa surérogatoires, deux par deux.": "Before the prayer: four supererogatory rakʿa, two by two.",
  "Quatre rakʿa surérogatoires, deux par deux.": "Four supererogatory rakʿa, two by two.",
  "Rester assis à évoquer Dieu jusqu'au lever du soleil est recommandé.": "Remaining seated in remembrance of God until sunrise is recommended.",
  "Pas de prière surérogatoire après le Fajr, tant que le soleil n'est pas bien levé.": "No supererogatory prayer after Fajr until the sun has fully risen.",
  "Pas de prière surérogatoire après le ʿAsr, jusqu'à la prière du Maghrib.": "No supererogatory prayer after ʿAsr, until the Maghrib prayer.",
  "Deux rakʿa surérogatoires ; aller jusqu'à six est bien aussi.": "Two supererogatory rakʿa; going up to six is good too.",
  "Le chafʿ : deux rakʿa à voix haute, avec Al-Aʿlâ ({0}) dans la première et Al-Kâfiroûn ({1}) dans la seconde, puis le salut.": "The shafʿ: two rakʿa aloud, with Al-Aʿlā ({0}) in the first and Al-Kāfirūn ({1}) in the second, then the salām.",
  "Le witr : une seule rakʿa à voix haute, avec Al-Ikhlâṣ ({0}), Al-Falaq ({1}) et An-Nâs ({2}). Il termine les prières de la nuit.": "The witr: a single rakʿa aloud, with Al-Ikhlāṣ ({0}), Al-Falaq ({1}) and An-Nās ({2}). It closes the night prayers.",
  "Première rakʿa": "First rakʿa",
  "Deuxième rakʿa": "Second rakʿa",
  "Troisième rakʿa": "Third rakʿa",
  "Quatrième rakʿa": "Fourth rakʿa",
  "Trois rakʿa": "Three rakʿa",
  "À voix haute dans les deux premières rakʿa": "Aloud in the first two rakʿa",
  "Haute, puis basse": "Aloud, then quietly",
  "Dieu entend celui qui Le loue.": "God hears the one who praises Him.",
  "Notre Seigneur, à Toi la louange.": "Our Lord, to You belongs the praise.",
  "Dieu est le plus grand, Dieu est le plus grand. J'atteste qu'il n'y a de divinité que Dieu. J'atteste que Muhammad est le messager de Dieu. Venez à la prière. Venez à la réussite. La prière commence. Dieu est le plus grand, Dieu est le plus grand. Il n'y a de divinité que Dieu.": "God is the Greatest, God is the Greatest. I bear witness that there is no deity but God. I bear witness that Muhammad is the Messenger of God. Come to prayer. Come to success. The prayer is beginning. God is the Greatest, God is the Greatest. There is no deity but God.",
  "Je demande pardon à Dieu.": "I ask God for forgiveness.",
  "Ô Dieu, Tu es la Paix et de Toi vient la paix. Béni sois-Tu, ô Toi qui possèdes la majesté et la générosité.": "O God, You are Peace and from You comes peace. Blessed are You, Possessor of majesty and generosity.",
  "Gloire à Dieu.": "Glory be to God.",
  "Il n'y a de divinité que Dieu, seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose.": "There is no deity but God, alone, without partner. His is the dominion, His is the praise, and He has power over all things.",
  "Se relever pour la deuxième rakʿa": "Rising for the second rakʿa",
  "Se relever pour la troisième rakʿa": "Rising for the third rakʿa",
  "Se relever pour la quatrième rakʿa": "Rising for the fourth rakʿa",
  "Debout, face à la qibla, les bras le long du corps.": "Standing, facing the qibla, arms at the sides.",
  "Le takbîr d'entrée": "The opening takbīr",
  "Lever les mains à hauteur des épaules en disant cette parole, puis les laisser retomber le long du corps. C'est le seul moment de la prière où l'on lève les mains.": "Raise the hands to shoulder height while saying these words, then let them fall back to the sides. This is the only moment of the prayer when the hands are raised.",
  "La prière est commencée : on ne parle plus, on ne regarde plus autour de soi.": "The prayer has begun: no more talking, no more looking around.",
  "Se relever après le tachahhoud, sans lever les mains. Le takbîr se dit une fois debout.": "Rise after the tashahhud, without raising the hands. The takbīr is said once standing.",
  "Se relever de la prosternation jusqu'à être debout, sans lever les mains.": "Rise from the prostration until standing, without raising the hands.",
  "Une fois debout": "Once standing",
  "En se relevant": "While rising",
  "On commence directement par « al-ḥamdou lillâhi rabbi l-ʿâlamîn », sans dire la basmala avant.": "One begins directly with “al-ḥamdu lillāhi rabbi l-ʿālamīn”, without saying the basmala first.",
  "À la fin d'Al-Fâtiḥa": "At the end of Al-Fātiḥa",
  "Puis une sourate": "Then a surah",
  "Une autre sourate que dans la première rakʿa, placée après elle dans le Coran.": "A different surah from the first rakʿa, one that comes after it in the Quran.",
  "N'importe quelle sourate ou quelques versets conviennent.": "Any surah, or a few verses, will do.",
  "Puis le qounoût, propre à cette prière": "Then the qunūt, particular to this prayer",
  "Il se dit debout, les bras le long du corps, avant de s'incliner. S'il est oublié, il n'y a rien à réparer.": "It is said standing, arms at the sides, before bowing. If it is forgotten, there is nothing to make up.",
  "Debout : Al-Fâtiḥa seule": "Standing: Al-Fātiḥa only",
  "Debout : la récitation": "Standing: the recitation",
  "Debout, les bras le long du corps. Dans cette rakʿa, on ne récite pas d'autre sourate.": "Standing, arms at the sides. No other surah is recited in this rakʿa.",
  "Debout, les bras le long du corps. Le regard reste devant soi.": "Standing, arms at the sides. The gaze stays in front.",
  "À voix haute : assez pour s'entendre soi-même et être entendu de son voisin.": "Aloud: enough to hear oneself and be heard by one's neighbour.",
  "À voix haute, pour une femme : juste assez pour s'entendre soi-même.": "Aloud, for a woman: just enough to hear herself.",
  "À voix haute : l'homme se fait entendre de son voisin ; la femme récite moins fort, juste assez pour s'entendre.": "Aloud: a man is heard by his neighbour; a woman recites more softly, just enough to hear herself.",
  "À voix basse : la langue et les lèvres bougent vraiment, on ne récite pas seulement dans sa tête.": "Quietly: the tongue and lips really move; one does not recite only in one's head.",
  "L'inclinaison (ar-roukoûʿ)": "Bowing (ar-rukūʿ)",
  "Se pencher, le dos droit et horizontal, la tête dans l'alignement du dos, les mains posées sur les genoux. S'y arrêter, le corps immobile.": "Bend forward, the back straight and level, the head in line with the back, the hands resting on the knees. Pause there, the body still.",
  "En s'inclinant": "While bowing",
  "Une fois incliné": "Once bowed",
  "Trois fois": "Three times",
  "Le redressement": "Straightening up",
  "Se redresser sans lever les mains, et rester un instant debout, bien droit.": "Straighten up without raising the hands, and stay upright for a moment.",
  "En se redressant": "While straightening up",
  "Écarter les bras du corps et le ventre des cuisses.": "Keep the arms away from the body and the belly away from the thighs.",
  "Garder les bras près du corps et le ventre près des cuisses.": "Keep the arms close to the body and the belly close to the thighs.",
  "L'homme écarte les bras du corps et le ventre des cuisses ; la femme reste plus ramassée.": "A man keeps his arms away from the body and his belly away from the thighs; a woman stays more gathered.",
  "La première prosternation (as-soujoûd)": "The first prostration (as-sujūd)",
  "Poser au sol le front et le nez, les paumes, les genoux et les orteils, tournés vers la qibla. S'y arrêter, le corps immobile.": "Place on the ground the forehead and nose, the palms, the knees and the toes, turned towards the qibla. Pause there, the body still.",
  "En descendant": "While going down",
  "Le front au sol": "With the forehead on the ground",
  "C'est le moment de demander à Dieu ce que l'on souhaite : l'invocation y est recommandée.": "This is the moment to ask God for what one wishes: supplication is recommended here.",
  "L'assise entre les deux prosternations": "Sitting between the two prostrations",
  "S'asseoir sur la hanche gauche, le pied gauche sous la jambe droite, le pied droit dressé, les mains sur les cuisses près des genoux.": "Sit on the left hip, the left foot under the right leg, the right foot upright, the hands on the thighs near the knees.",
  "Une fois assis": "Once seated",
  "L'enregistrement la dit deux fois de suite.": "The recording says it twice in a row.",
  "La seconde prosternation": "The second prostration",
  "Se prosterner de nouveau, exactement comme la première fois.": "Prostrate again, exactly as the first time.",
  "La première assise": "The first sitting",
  "S'asseoir comme entre les deux prosternations. Main gauche ouverte sur la cuisse gauche ; main droite fermée sur la cuisse droite, l'index tendu, que l'on remue pendant le tachahhoud.": "Sit as between the two prostrations. Left hand open on the left thigh; right hand closed on the right thigh, the index finger extended and moved during the tashahhud.",
  "En se relevant de la prosternation": "While rising from the prostration",
  "On s'arrête à la fin du tachahhoud : pas de salut ici, la prière continue.": "Stop at the end of the tashahhud: no salām here, the prayer continues.",
  "L'assise finale et le tachahhoud": "The final sitting and the tashahhud",
  "Rester assis, dans la même position.": "Stay seated, in the same position.",
  "On peut ensuite invoquer Dieu avec ses propres demandes, avant le salut.": "One may then call on God with one's own requests, before the salām.",
  "Le salut final (at-taslîm)": "The final salām (at-taslīm)",
  "Rester assis. Dire le salut en tournant la tête vers la droite. La prière est alors terminée.": "Stay seated. Say the salām while turning the head to the right. The prayer is then complete.",
  "Vers la droite": "To the right",
  "La partie obligatoire est « as-salâmou ʿalaykoum ».": "The obligatory part is “as-salāmu ʿalaykum”.",
  "Puis vers la gauche": "Then to the left",
  "Pour qui prie seul, le premier salut suffit (Risâla).": "For someone praying alone, the first salām is enough (Risāla).",
  "À lire : enregistrement à venir": "To read: recording to come",
  "Enregistrement à venir": "Recording to come",
  "Parole précédente": "Previous words",
  "Parole suivante": "Next words",
  "Pause": "Pause",
  "À dire": "To say",
  "Les cinq prières": "The five prayers",
  "obligatoires": "obligatory",
  "La récitation": "The recitation",
  "Je me relève et je fais encore une rakʿa, avec Al-Fâtiḥa seulement.": "I stand up again and do one more rakʿa, with Al-Fātiḥa only.",
  "Je me relève et je fais encore deux rakʿa, avec Al-Fâtiḥa seulement.": "I stand up again and do two more rakʿa, with Al-Fātiḥa only.",
  "Je m'assois encore et je récite le tachahhoud.": "I sit down again and recite the tashahhud.",
  "Quelles sourates après Al-Fâtiḥa ?": "Which surahs after Al-Fātiḥa?",
  "Garde celles que tu connais, ou choisis les plus courtes : elles s'affichent et s'écoutent dans le guide.": "Keep the ones you know, or choose the shortest: they are shown and played in the guide.",
  "Dans la première rakʿa": "In the first rakʿa",
  "Dans la deuxième rakʿa": "In the second rakʿa",
  "Pour terminer la prière": "Finishing the prayer",
  "Le tachahhoud, puis le salut": "The tashahhud, then the salām",
  "L'heure de la prière est arrivée : avant, elle ne compte pas.": "The time of the prayer has begun: before that, it does not count.",
  "Les ablutions sont faites.": "The ablutions have been done.",
  "Des vêtements propres, qui couvrent au moins du nombril aux genoux ; se vêtir plus complètement est mieux.": "Clean clothes that cover at least from the navel to the knees; dressing more fully is better.",
  "Des vêtements propres et amples, qui couvrent tout le corps sauf le visage et les mains.": "Clean, loose clothes that cover the whole body except the face and hands.",
  "Des vêtements propres : l'homme se couvre au moins du nombril aux genoux ; la femme, tout le corps sauf le visage et les mains.": "Clean clothes: a man covers at least from the navel to the knees; a woman, the whole body except the face and hands.",
  "L'endroit est propre, et l'on se tient face à la qibla.": "The place is clean, and one stands facing the qibla.",
  "Les ablutions, pas à pas": "The ablutions, step by step",
  "L'iqâma": "The iqāma",
  "L'iqâma, juste avant de commencer": "The iqāma, just before beginning",
  "Même seul, un homme dit l'iqâma avant une prière obligatoire.": "Even alone, a man says the iqāma before an obligatory prayer.",
  "Une femme peut dire l'iqâma, à voix basse : c'est bien, sans être demandé.": "A woman may say the iqāma, quietly: it is good, without being asked of her.",
  "Même seul, un homme dit l'iqâma avant une prière obligatoire. Pour une femme, c'est bien, sans être demandé.": "Even alone, a man says the iqāma before an obligatory prayer. For a woman it is good, without being asked of her.",
  "Rester un moment à sa place et se souvenir de Dieu. Rien n'est obligatoire ici, tout est recommandé.": "Stay in place for a while and remember God. Nothing here is obligatory; everything is recommended.",
  "Une fois, pour compléter les cent": "Once, to complete the hundred",
  "Compter, et lire Âyat al-Koursî": "Count, and read Āyat al-Kursī",
  "Les prières surérogatoires": "The supererogatory prayers",
  "Dire le takbîr d'entrée après lui, puis le suivre dans chaque geste, sans jamais le devancer.": "Say the opening takbīr after him, then follow him in every movement, never going ahead of him.",
  "Quand il récite à voix haute, se taire et écouter ; dire « âmîn » à voix basse à la fin d'Al-Fâtiḥa.": "When he recites aloud, be silent and listen; say “āmīn” quietly at the end of Al-Fātiḥa.",
  "Quand il récite à voix basse, réciter aussi, à voix basse.": "When he recites quietly, recite too, quietly.",
  "Quand il dit « samiʿa llâhou li-man ḥamidah », répondre seulement « rabbanâ wa laka l-ḥamd ».": "When he says “samiʿa llāhu li-man ḥamidah”, answer only “rabbanā wa laka l-ḥamd”.",
  "Saluer après lui. Si des rakʿa ont été manquées, se relever après son salut et les accomplir.": "Give the salām after him. If any rakʿa were missed, stand up after his salām and perform them.",
  "Un doute sur le nombre de rakʿa : retenir le plus petit, faire ce qui manque, saluer, puis se prosterner deux fois et saluer de nouveau.": "Doubt about the number of rakʿa: go by the lower number, do what is missing, give the salām, then prostrate twice and give the salām again.",
  "Un acte obligatoire oublié : la prosternation ne le remplace pas, il faut l'accomplir.": "An obligatory act forgotten: the prostration does not replace it; it must be performed.",
  "Deux sunna oubliées ou plus, comme la première assise et son tachahhoud : se prosterner deux fois juste avant le salut.": "Two or more sunna forgotten, such as the first sitting and its tashahhud: prostrate twice just before the salām.",
  "Un acte recommandé oublié : rien à réparer.": "A recommended act forgotten: nothing to make up.",
  "Parler volontairement, rire ou perdre ses ablutions annule la prière : on la recommence.": "Speaking deliberately, laughing or losing one's ablutions breaks the prayer: it is started again.",
  "Al-Fâtiḥa peut se lire sur une page pendant la prière, tant qu'elle n'est pas sue.": "Al-Fātiḥa may be read from a page during the prayer, as long as it is not yet known by heart.",
  "Un ordre pour apprendre : Al-Fâtiḥa, puis les paroles de l'inclinaison et de la prosternation, puis le tachahhoud, puis une courte sourate.": "An order for learning: Al-Fātiḥa, then the words of bowing and prostration, then the tashahhud, then a short surah.",
  "Apprendre Al-Fâtiḥa": "Learn Al-Fātiḥa",
  "Sans cet acte, la prière n'est pas valable.": "Without this act, the prayer is not valid.",
  "Fortement recommandé : le Prophète le faisait avec constance. L'oublier n'annule pas la prière.": "Strongly recommended: the Prophet did it constantly. Forgetting it does not break the prayer.",
  "Récompensé. Le laisser n'enlève rien à la prière.": "Rewarded. Leaving it takes nothing away from the prayer.",
  "À côté du titre d'une étape, le mot concerne le geste ; à côté d'une parole, il concerne la parole.": "Next to the title of a step, the word is about the movement; next to words to say, it is about those words.",
  "▶ Écouter toute la prière": "▶ Listen to the whole prayer",
  "Accomplie : ouvrir ma rencontre": "Prayed: open my encounter",
  "Ma rencontre après cette prière": "My encounter after this prayer",
  "Cette écoute sert à apprendre : on prie ensuite avec sa propre voix.": "This listening is for learning: one then prays with one's own voice.",
  "Les enregistrements n'ont pas pu être chargés. Vérifie la connexion, puis rouvre cette page.": "The recordings could not be loaded. Check the connection, then reopen this page.",
  "Quelques paroles n'ont pas encore d'enregistrement : elles restent à l'écran le temps de les lire.": "Some words have no recording yet: they stay on screen long enough to be read.",
  "Avant de commencer": "Before you begin",
  "Heure, ablutions, vêtements, qibla, iqâma": "Time, ablutions, clothing, qibla, iqāma",
  "Obligatoire, sunna, recommandé": "Obligatory, sunna, recommended",
  "Ce que ces mots veulent dire": "What these words mean",
  "Évoquer Dieu, et les prières surérogatoires": "Remembering God, and the supererogatory prayers",
  "Derrière un imam": "Behind an imam",
  "Ce qui change à la mosquée": "What changes at the mosque",
  "En cas d'oubli ou de doute": "If you forget or are unsure",
  "Comment réparer": "How to put it right",
  "Pas encore tout par cœur ?": "Not everything by heart yet?",
  "Prier dès aujourd'hui, et apprendre peu à peu": "Pray from today, and learn little by little",
  "Écouter sans connexion": "Listening without a connection",
  "Al-Fâtiḥa et tes deux sourates sont enregistrées sur cet appareil. Les autres paroles y sont déjà.": "Al-Fātiḥa and your two surahs are saved on this device. The other words are already there.",
  "Les paroles de la prière s'écoutent déjà sans connexion. Al-Fâtiḥa et tes deux sourates sont à télécharger une fois.": "The words of the prayer can already be played without a connection. Al-Fātiḥa and your two surahs need to be downloaded once.",
  "Télécharger pour le hors ligne": "Download for offline use",
  "Téléchargement en cours…": "Downloading…",
  "La prière s'écoute maintenant sans connexion.": "The prayer can now be played without a connection.",
  "Sources : Ibn Abî Zayd al-Qayrawânî, ar-Risâla. ; ʿAbd ar-Raḥmân al-Akhdarî, al-Mukhtaṣar fî al-ʿibâdât. ; Mâlik, al-Muwaṭṭaʾ, livre de la prière. ; Muslim {0} et {1}": "Sources: Ibn Abī Zayd al-Qayrawānī, ar-Risāla.; ʿAbd ar-Raḥmān al-Akhḍarī, al-Mukhtaṣar fī al-ʿibādāt.; Mālik, al-Muwaṭṭaʾ, book of prayer.; Muslim {0} and {1}",
  "Voix des paroles : Muhammad Jumah pour OpenDua,": "Voice of the words: Muhammad Jumah for OpenDua,",
  "licence CC BY {0}": "CC BY {0} licence",
  ", enregistrements découpés pour NÛR. Récitations du Coran : mp3quran.net.": ", recordings trimmed for NŪR. Quran recitations: mp3quran.net.",
  "Tout ce qu'il faut dire et faire": "Everything to say and do",
  "Chaque prière, de A à Z": "Each prayer, from start to finish",
  "Touche une prière sur le cadran : son guide s'ouvre, avec tout ce qu'il faut dire et le bouton pour la cocher. Suivi privé, sur cet appareil.": "Tap a prayer on the dial: its guide opens, with everything to say and the button to mark it. Private tracking, on this device."
 },
 "zh": {
  "La prière du Fajr": "晨礼（Fajr）",
  "La prière du Dhuhr": "晌礼（Dhuhr）",
  "La prière du ʿAsr": "晡礼（ʿAsr）",
  "La prière du Maghrib": "昏礼（Maghrib）",
  "La prière du ʿIshâʾ": "宵礼（ʿIshāʾ）",
  "Dans son cœur, décider d'accomplir la prière du Fajr, que l'on appelle aussi Soubḥ. Il n'y a rien à dire à voix haute.": "在心中决意履行晨礼（Fajr，也叫 Ṣubḥ）。不需要出声说什么。",
  "Dans son cœur, décider d'accomplir la prière du Dhuhr. Il n'y a rien à dire à voix haute.": "在心中决意履行晌礼（Dhuhr）。不需要出声说什么。",
  "Dans son cœur, décider d'accomplir la prière du ʿAsr. Il n'y a rien à dire à voix haute.": "在心中决意履行晡礼（ʿAsr）。不需要出声说什么。",
  "Dans son cœur, décider d'accomplir la prière du Maghrib. Il n'y a rien à dire à voix haute.": "在心中决意履行昏礼（Maghrib）。不需要出声说什么。",
  "Dans son cœur, décider d'accomplir la prière du ʿIshâʾ. Il n'y a rien à dire à voix haute.": "在心中决意履行宵礼（ʿIshāʾ）。不需要出声说什么。",
  "Avant la prière : deux rakʿa légères, la raghîbat al-fajr. On y récite Al-Fâtiḥa seule, à voix basse.": "礼拜之前：两拜轻简的拜功，称为 raghībat al-fajr。其中只低声诵读开端章。",
  "Avant la prière : deux rakʿa surérogatoires ou plus, deux par deux.": "礼拜之前：两拜或更多副功拜，每两拜一组。",
  "Avant la prière : quatre rakʿa surérogatoires, deux par deux.": "礼拜之前：四拜副功拜，每两拜一组。",
  "Quatre rakʿa surérogatoires, deux par deux.": "四拜副功拜，每两拜一组。",
  "Rester assis à évoquer Dieu jusqu'au lever du soleil est recommandé.": "坐在原位记念真主直到日出，是可嘉的。",
  "Pas de prière surérogatoire après le Fajr, tant que le soleil n'est pas bien levé.": "晨礼之后，在太阳完全升起之前，不礼副功拜。",
  "Pas de prière surérogatoire après le ʿAsr, jusqu'à la prière du Maghrib.": "晡礼之后直到昏礼，不礼副功拜。",
  "Deux rakʿa surérogatoires ; aller jusqu'à six est bien aussi.": "两拜副功拜；增至六拜也很好。",
  "Le chafʿ : deux rakʿa à voix haute, avec Al-Aʿlâ ({0}) dans la première et Al-Kâfiroûn ({1}) dans la seconde, puis le salut.": "双拜（shafʿ）：两拜，出声诵读，第一拜读至尊章（第 {0} 章），第二拜读不信道的人们章（第 {1} 章），然后道安。",
  "Le witr : une seule rakʿa à voix haute, avec Al-Ikhlâṣ ({0}), Al-Falaq ({1}) et An-Nâs ({2}). Il termine les prières de la nuit.": "威特尔拜（witr）：单独一拜，出声诵读忠诚章（第 {0} 章）、曙光章（第 {1} 章）和世人章（第 {2} 章）。它结束夜间的礼拜。",
  "Première rakʿa": "第一拜",
  "Deuxième rakʿa": "第二拜",
  "Troisième rakʿa": "第三拜",
  "Quatrième rakʿa": "第四拜",
  "Trois rakʿa": "三拜",
  "À voix haute dans les deux premières rakʿa": "前两拜出声诵读",
  "Haute, puis basse": "先出声，后低声",
  "Dieu entend celui qui Le loue.": "真主听取赞颂祂的人。",
  "Notre Seigneur, à Toi la louange.": "我们的主啊，一切赞颂只归于你。",
  "Dieu est le plus grand, Dieu est le plus grand. J'atteste qu'il n'y a de divinité que Dieu. J'atteste que Muhammad est le messager de Dieu. Venez à la prière. Venez à la réussite. La prière commence. Dieu est le plus grand, Dieu est le plus grand. Il n'y a de divinité que Dieu.": "真主至大，真主至大。我作证：万物非主，唯有真主。我作证：穆罕默德是真主的使者。快来礼拜。快来获得成功。礼拜即将开始。真主至大，真主至大。万物非主，唯有真主。",
  "Je demande pardon à Dieu.": "我求真主饶恕。",
  "Ô Dieu, Tu es la Paix et de Toi vient la paix. Béni sois-Tu, ô Toi qui possèdes la majesté et la générosité.": "真主啊，你是平安，平安来自于你。拥有尊严与恩惠的主啊，你真多福。",
  "Gloire à Dieu.": "赞真主清净。",
  "Il n'y a de divinité que Dieu, seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose.": "万物非主，唯有真主，独一无偶。国权归于祂，赞颂归于祂，祂对万事是全能的。",
  "Se relever pour la deuxième rakʿa": "起身礼第二拜",
  "Se relever pour la troisième rakʿa": "起身礼第三拜",
  "Se relever pour la quatrième rakʿa": "起身礼第四拜",
  "Debout, face à la qibla, les bras le long du corps.": "站立，面向朝向（Qibla），双臂自然下垂。",
  "Le takbîr d'entrée": "入拜大赞词",
  "Lever les mains à hauteur des épaules en disant cette parole, puis les laisser retomber le long du corps. C'est le seul moment de la prière où l'on lève les mains.": "念这句话时双手举至肩高，然后自然放下。整个礼拜中只在此时举手。",
  "La prière est commencée : on ne parle plus, on ne regarde plus autour de soi.": "礼拜已经开始：不再说话，也不再环顾四周。",
  "Se relever après le tachahhoud, sans lever les mains. Le takbîr se dit une fois debout.": "念完作证词后起身，不举手。站定后才念大赞词。",
  "Se relever de la prosternation jusqu'à être debout, sans lever les mains.": "从叩头起身直至站立，不举手。",
  "Une fois debout": "站定后",
  "En se relevant": "起身时",
  "On commence directement par « al-ḥamdou lillâhi rabbi l-ʿâlamîn », sans dire la basmala avant.": "直接从 “al-ḥamdu lillāhi rabbi l-ʿālamīn” 开始，之前不念太斯米。",
  "À la fin d'Al-Fâtiḥa": "开端章念完后",
  "Puis une sourate": "然后念一章",
  "Une autre sourate que dans la première rakʿa, placée après elle dans le Coran.": "念一章与第一拜不同的，且在《古兰经》中排在其后。",
  "N'importe quelle sourate ou quelques versets conviennent.": "任何一章或几节经文都可以。",
  "Puis le qounoût, propre à cette prière": "然后念古努特（qunūt），为此礼拜所特有",
  "Il se dit debout, les bras le long du corps, avant de s'incliner. S'il est oublié, il n'y a rien à réparer.": "鞠躬之前站着念，双臂自然下垂。如果忘了，不需要弥补。",
  "Debout : Al-Fâtiḥa seule": "站立：只念开端章",
  "Debout : la récitation": "站立：诵读",
  "Debout, les bras le long du corps. Dans cette rakʿa, on ne récite pas d'autre sourate.": "站立，双臂自然下垂。这一拜不再念其他章。",
  "Debout, les bras le long du corps. Le regard reste devant soi.": "站立，双臂自然下垂，目视前方。",
  "À voix haute : assez pour s'entendre soi-même et être entendu de son voisin.": "出声：自己听得到，旁边的人也听得到。",
  "À voix haute, pour une femme : juste assez pour s'entendre soi-même.": "女性出声诵读：自己刚好听得到即可。",
  "À voix haute : l'homme se fait entendre de son voisin ; la femme récite moins fort, juste assez pour s'entendre.": "出声：男性让旁边的人听到；女性声音较轻，自己刚好听得到即可。",
  "À voix basse : la langue et les lèvres bougent vraiment, on ne récite pas seulement dans sa tête.": "低声：舌头和嘴唇确实要动，不只是在心里默念。",
  "L'inclinaison (ar-roukoûʿ)": "鞠躬（ar-rukūʿ）",
  "Se pencher, le dos droit et horizontal, la tête dans l'alignement du dos, les mains posées sur les genoux. S'y arrêter, le corps immobile.": "俯身，背部平直，头与背成一线，双手放在膝上。停住，身体静止。",
  "En s'inclinant": "鞠躬时",
  "Une fois incliné": "鞠躬到位后",
  "Trois fois": "三次",
  "Le redressement": "直立",
  "Se redresser sans lever les mains, et rester un instant debout, bien droit.": "直起身，不举手，笔直站立片刻。",
  "En se redressant": "直起身时",
  "Écarter les bras du corps et le ventre des cuisses.": "双臂离开身体，腹部离开大腿。",
  "Garder les bras près du corps et le ventre près des cuisses.": "双臂靠近身体，腹部靠近大腿。",
  "L'homme écarte les bras du corps et le ventre des cuisses ; la femme reste plus ramassée.": "男性双臂离开身体，腹部离开大腿；女性则较为收拢。",
  "La première prosternation (as-soujoûd)": "第一次叩头（as-sujūd）",
  "Poser au sol le front et le nez, les paumes, les genoux et les orteils, tournés vers la qibla. S'y arrêter, le corps immobile.": "额头和鼻子、双掌、双膝和脚趾着地，朝向 Qibla。停住，身体静止。",
  "En descendant": "下叩时",
  "Le front au sol": "额头着地时",
  "C'est le moment de demander à Dieu ce que l'on souhaite : l'invocation y est recommandée.": "这是向真主祈求心愿的时刻：此时祈祷是可嘉的。",
  "L'assise entre les deux prosternations": "两次叩头之间的坐",
  "S'asseoir sur la hanche gauche, le pied gauche sous la jambe droite, le pied droit dressé, les mains sur les cuisses près des genoux.": "坐在左胯上，左脚置于右腿之下，右脚竖起，双手放在大腿上靠近膝盖处。",
  "Une fois assis": "坐定后",
  "L'enregistrement la dit deux fois de suite.": "录音中连念两遍。",
  "La seconde prosternation": "第二次叩头",
  "Se prosterner de nouveau, exactement comme la première fois.": "再次叩头，与第一次完全相同。",
  "La première assise": "第一次坐",
  "S'asseoir comme entre les deux prosternations. Main gauche ouverte sur la cuisse gauche ; main droite fermée sur la cuisse droite, l'index tendu, que l'on remue pendant le tachahhoud.": "坐姿与两次叩头之间相同。左手张开放在左大腿上；右手握拢放在右大腿上，食指伸出，念作证词时轻轻摇动。",
  "En se relevant de la prosternation": "从叩头起身时",
  "On s'arrête à la fin du tachahhoud : pas de salut ici, la prière continue.": "念完作证词即止：此处不道安，礼拜继续。",
  "L'assise finale et le tachahhoud": "末坐与作证词",
  "Rester assis, dans la même position.": "保持同样的坐姿。",
  "On peut ensuite invoquer Dieu avec ses propres demandes, avant le salut.": "之后，在道安之前，可以向真主诉说自己的祈求。",
  "Le salut final (at-taslîm)": "末尾道安（at-taslīm）",
  "Rester assis. Dire le salut en tournant la tête vers la droite. La prière est alors terminée.": "保持坐姿。头转向右边念道安词。礼拜至此完成。",
  "Vers la droite": "向右",
  "La partie obligatoire est « as-salâmou ʿalaykoum ».": "主命部分是 “as-salāmu ʿalaykum”。",
  "Puis vers la gauche": "然后向左",
  "Pour qui prie seul, le premier salut suffit (Risâla).": "独自礼拜者，第一次道安即已足够（《书简》）。",
  "À lire : enregistrement à venir": "请阅读：录音即将提供",
  "Enregistrement à venir": "录音即将提供",
  "Parole précédente": "上一句",
  "Parole suivante": "下一句",
  "Pause": "暂停",
  "À dire": "要念的话",
  "Les cinq prières": "五番礼拜",
  "obligatoires": "主命",
  "La récitation": "诵读",
  "Je me relève et je fais encore une rakʿa, avec Al-Fâtiḥa seulement.": "我站起来，再礼一拜，只念开端章。",
  "Je me relève et je fais encore deux rakʿa, avec Al-Fâtiḥa seulement.": "我站起来，再礼两拜，只念开端章。",
  "Je m'assois encore et je récite le tachahhoud.": "我再次坐下，念作证词。",
  "Quelles sourates après Al-Fâtiḥa ?": "开端章之后念哪些章？",
  "Garde celles que tu connais, ou choisis les plus courtes : elles s'affichent et s'écoutent dans le guide.": "保留你会念的，或选择最短的：它们会在指南中显示并可收听。",
  "Dans la première rakʿa": "在第一拜中",
  "Dans la deuxième rakʿa": "在第二拜中",
  "Pour terminer la prière": "结束礼拜",
  "Le tachahhoud, puis le salut": "作证词，然后道安",
  "L'heure de la prière est arrivée : avant, elle ne compte pas.": "礼拜时间已到：提前礼不算数。",
  "Les ablutions sont faites.": "已做小净。",
  "Des vêtements propres, qui couvrent au moins du nombril aux genoux ; se vêtir plus complètement est mieux.": "洁净的衣服，至少遮盖肚脐到膝盖；穿得更完整更好。",
  "Des vêtements propres et amples, qui couvrent tout le corps sauf le visage et les mains.": "洁净宽松的衣服，遮盖除脸和手以外的全身。",
  "Des vêtements propres : l'homme se couvre au moins du nombril aux genoux ; la femme, tout le corps sauf le visage et les mains.": "洁净的衣服：男性至少遮盖肚脐到膝盖；女性遮盖除脸和手以外的全身。",
  "L'endroit est propre, et l'on se tient face à la qibla.": "场所洁净，并面向朝向（Qibla）。",
  "Les ablutions, pas à pas": "小净，一步一步",
  "L'iqâma": "成拜词（iqāma）",
  "L'iqâma, juste avant de commencer": "成拜词（iqāma），就在开始之前",
  "Même seul, un homme dit l'iqâma avant une prière obligatoire.": "即使独自一人，男性在主命拜前也要念成拜词。",
  "Une femme peut dire l'iqâma, à voix basse : c'est bien, sans être demandé.": "女性可以低声念成拜词：这很好，但并非要求。",
  "Même seul, un homme dit l'iqâma avant une prière obligatoire. Pour une femme, c'est bien, sans être demandé.": "即使独自一人，男性在主命拜前也要念成拜词。女性念也很好，但并非要求。",
  "Rester un moment à sa place et se souvenir de Dieu. Rien n'est obligatoire ici, tout est recommandé.": "在原位停留片刻，记念真主。这里没有主命，一切都是可嘉的。",
  "Une fois, pour compléter les cent": "一次，凑足一百",
  "Compter, et lire Âyat al-Koursî": "计数，并念宝座经文",
  "Les prières surérogatoires": "副功拜",
  "Dire le takbîr d'entrée après lui, puis le suivre dans chaque geste, sans jamais le devancer.": "在他之后念入拜大赞词，然后跟随他的每个动作，绝不抢先。",
  "Quand il récite à voix haute, se taire et écouter ; dire « âmîn » à voix basse à la fin d'Al-Fâtiḥa.": "他出声诵读时，静听；开端章结束时低声说“阿敏”。",
  "Quand il récite à voix basse, réciter aussi, à voix basse.": "他低声诵读时，自己也低声诵读。",
  "Quand il dit « samiʿa llâhou li-man ḥamidah », répondre seulement « rabbanâ wa laka l-ḥamd ».": "他念 “samiʿa llāhu li-man ḥamidah” 时，只回应 “rabbanā wa laka l-ḥamd”。",
  "Saluer après lui. Si des rakʿa ont été manquées, se relever après son salut et les accomplir.": "在他之后道安。如果错过了几拜，待他道安后起身补齐。",
  "Un doute sur le nombre de rakʿa : retenir le plus petit, faire ce qui manque, saluer, puis se prosterner deux fois et saluer de nouveau.": "对拜数有疑问：以较少的为准，补足所缺，道安，然后叩头两次，再次道安。",
  "Un acte obligatoire oublié : la prosternation ne le remplace pas, il faut l'accomplir.": "忘了主命动作：叩头不能代替，必须补做。",
  "Deux sunna oubliées ou plus, comme la première assise et son tachahhoud : se prosterner deux fois juste avant le salut.": "忘了两项或更多逊奈，如第一次坐及其作证词：在道安前叩头两次。",
  "Un acte recommandé oublié : rien à réparer.": "忘了可嘉的动作：不需要弥补。",
  "Parler volontairement, rire ou perdre ses ablutions annule la prière : on la recommence.": "故意说话、笑或坏了小净，礼拜即失效：须重新开始。",
  "Al-Fâtiḥa peut se lire sur une page pendant la prière, tant qu'elle n'est pas sue.": "在还没背会之前，礼拜中可以看着纸页念开端章。",
  "Un ordre pour apprendre : Al-Fâtiḥa, puis les paroles de l'inclinaison et de la prosternation, puis le tachahhoud, puis une courte sourate.": "学习顺序：开端章，然后鞠躬和叩头的念词，然后作证词，然后一个短章。",
  "Apprendre Al-Fâtiḥa": "学习开端章",
  "Sans cet acte, la prière n'est pas valable.": "缺了这个动作，礼拜无效。",
  "Fortement recommandé : le Prophète le faisait avec constance. L'oublier n'annule pas la prière.": "强烈提倡：先知经常这样做。忘记它不会使礼拜失效。",
  "Récompensé. Le laisser n'enlève rien à la prière.": "有回赐。不做也无损于礼拜。",
  "À côté du titre d'une étape, le mot concerne le geste ; à côté d'une parole, il concerne la parole.": "在步骤标题旁，该词指动作；在念词旁，则指念词。",
  "▶ Écouter toute la prière": "▶ 收听整个礼拜",
  "Accomplie : ouvrir ma rencontre": "已完成：打开我的相会",
  "Ma rencontre après cette prière": "这番礼拜后的相会",
  "Cette écoute sert à apprendre : on prie ensuite avec sa propre voix.": "这段录音用于学习：之后要用自己的声音礼拜。",
  "Les enregistrements n'ont pas pu être chargés. Vérifie la connexion, puis rouvre cette page.": "录音无法加载。请检查网络连接，然后重新打开此页。",
  "Quelques paroles n'ont pas encore d'enregistrement : elles restent à l'écran le temps de les lire.": "有些念词还没有录音：它们会在屏幕上停留足够的阅读时间。",
  "Avant de commencer": "开始之前",
  "Heure, ablutions, vêtements, qibla, iqâma": "时间、小净、衣着、朝向、成拜词",
  "Obligatoire, sunna, recommandé": "主命、逊奈、可嘉",
  "Ce que ces mots veulent dire": "这些词的意思",
  "Évoquer Dieu, et les prières surérogatoires": "记念真主，以及副功拜",
  "Derrière un imam": "跟随伊玛目",
  "Ce qui change à la mosquée": "在清真寺有何不同",
  "En cas d'oubli ou de doute": "遗忘或有疑问时",
  "Comment réparer": "如何弥补",
  "Pas encore tout par cœur ?": "还没有全部背会？",
  "Prier dès aujourd'hui, et apprendre peu à peu": "从今天开始礼拜，慢慢学习",
  "Écouter sans connexion": "无网络收听",
  "Al-Fâtiḥa et tes deux sourates sont enregistrées sur cet appareil. Les autres paroles y sont déjà.": "开端章和你选的两章已保存在此设备上。其他念词也已在其中。",
  "Les paroles de la prière s'écoutent déjà sans connexion. Al-Fâtiḥa et tes deux sourates sont à télécharger une fois.": "礼拜念词已可在无网络时收听。开端章和你选的两章需下载一次。",
  "Télécharger pour le hors ligne": "下载以便离线收听",
  "Téléchargement en cours…": "正在下载…",
  "La prière s'écoute maintenant sans connexion.": "现在可以在无网络时收听礼拜。",
  "Sources : Ibn Abî Zayd al-Qayrawânî, ar-Risâla. ; ʿAbd ar-Raḥmân al-Akhdarî, al-Mukhtaṣar fî al-ʿibâdât. ; Mâlik, al-Muwaṭṭaʾ, livre de la prière. ; Muslim {0} et {1}": "来源：伊本·艾比·宰德·盖拉瓦尼《书简》；阿卜杜·拉赫曼·艾赫达里《功修简编》；马立克《穆宛塔圣训集》礼拜篇；《穆斯林圣训实录》{0} 和 {1}",
  "Voix des paroles : Muhammad Jumah pour OpenDua,": "念词录音：Muhammad Jumah，来自 OpenDua，",
  "licence CC BY {0}": "CC BY {0} 许可",
  ", enregistrements découpés pour NÛR. Récitations du Coran : mp3quran.net.": "，录音经 NŪR 剪切。《古兰经》诵读：mp3quran.net。",
  "Tout ce qu'il faut dire et faire": "要念和要做的一切",
  "Chaque prière, de A à Z": "每番礼拜，从头到尾",
  "Touche une prière sur le cadran : son guide s'ouvre, avec tout ce qu'il faut dire et le bouton pour la cocher. Suivi privé, sur cet appareil.": "点按表盘上的一番礼拜：打开它的指南，内有要念的一切和标记按钮。记录仅保存在此设备上。"
 },
 "ar": {
  "La prière du Fajr": "صلاة الفجر",
  "La prière du Dhuhr": "صلاة الظهر",
  "La prière du ʿAsr": "صلاة العصر",
  "La prière du Maghrib": "صلاة المغرب",
  "La prière du ʿIshâʾ": "صلاة العشاء",
  "Dans son cœur, décider d'accomplir la prière du Fajr, que l'on appelle aussi Soubḥ. Il n'y a rien à dire à voix haute.": "العزم بالقلب على أداء صلاة الفجر، وتسمّى أيضًا الصبح. ولا يُقال شيء جهرًا.",
  "Dans son cœur, décider d'accomplir la prière du Dhuhr. Il n'y a rien à dire à voix haute.": "العزم بالقلب على أداء صلاة الظهر. ولا يُقال شيء جهرًا.",
  "Dans son cœur, décider d'accomplir la prière du ʿAsr. Il n'y a rien à dire à voix haute.": "العزم بالقلب على أداء صلاة العصر. ولا يُقال شيء جهرًا.",
  "Dans son cœur, décider d'accomplir la prière du Maghrib. Il n'y a rien à dire à voix haute.": "العزم بالقلب على أداء صلاة المغرب. ولا يُقال شيء جهرًا.",
  "Dans son cœur, décider d'accomplir la prière du ʿIshâʾ. Il n'y a rien à dire à voix haute.": "العزم بالقلب على أداء صلاة العشاء. ولا يُقال شيء جهرًا.",
  "Avant la prière : deux rakʿa légères, la raghîbat al-fajr. On y récite Al-Fâtiḥa seule, à voix basse.": "قبل الصلاة: ركعتان خفيفتان، هما رغيبة الفجر، تُقرأ فيهما الفاتحة وحدها سرًّا.",
  "Avant la prière : deux rakʿa surérogatoires ou plus, deux par deux.": "قبل الصلاة: ركعتان نافلتان أو أكثر، مثنى مثنى.",
  "Avant la prière : quatre rakʿa surérogatoires, deux par deux.": "قبل الصلاة: أربع ركعات نافلة، مثنى مثنى.",
  "Quatre rakʿa surérogatoires, deux par deux.": "أربع ركعات نافلة، مثنى مثنى.",
  "Rester assis à évoquer Dieu jusqu'au lever du soleil est recommandé.": "يُستحبّ البقاء جالسًا في ذكر الله إلى طلوع الشمس.",
  "Pas de prière surérogatoire après le Fajr, tant que le soleil n'est pas bien levé.": "لا نافلة بعد الفجر حتى ترتفع الشمس.",
  "Pas de prière surérogatoire après le ʿAsr, jusqu'à la prière du Maghrib.": "لا نافلة بعد العصر حتى تُصلّى المغرب.",
  "Deux rakʿa surérogatoires ; aller jusqu'à six est bien aussi.": "ركعتان نافلتان، والزيادة إلى ستّ حسنة أيضًا.",
  "Le chafʿ : deux rakʿa à voix haute, avec Al-Aʿlâ ({0}) dans la première et Al-Kâfiroûn ({1}) dans la seconde, puis le salut.": "الشفع: ركعتان جهرًا، بسورة الأعلى ({0}) في الأولى والكافرون ({1}) في الثانية، ثم السلام.",
  "Le witr : une seule rakʿa à voix haute, avec Al-Ikhlâṣ ({0}), Al-Falaq ({1}) et An-Nâs ({2}). Il termine les prières de la nuit.": "الوتر: ركعة واحدة جهرًا، بالإخلاص ({0}) والفلق ({1}) والناس ({2})، وبه تُختم صلوات الليل.",
  "Première rakʿa": "الركعة الأولى",
  "Deuxième rakʿa": "الركعة الثانية",
  "Troisième rakʿa": "الركعة الثالثة",
  "Quatrième rakʿa": "الركعة الرابعة",
  "Trois rakʿa": "ثلاث ركعات",
  "À voix haute dans les deux premières rakʿa": "جهرًا في الركعتين الأوليين",
  "Haute, puis basse": "جهرًا ثم سرًّا",
  "Dieu entend celui qui Le loue.": "سمع الله لمن حمده.",
  "Notre Seigneur, à Toi la louange.": "ربّنا ولك الحمد.",
  "Dieu est le plus grand, Dieu est le plus grand. J'atteste qu'il n'y a de divinité que Dieu. J'atteste que Muhammad est le messager de Dieu. Venez à la prière. Venez à la réussite. La prière commence. Dieu est le plus grand, Dieu est le plus grand. Il n'y a de divinité que Dieu.": "نداء يُعلن قيام الصلاة: التكبير، ثم الشهادتان، ثم الدعوة إلى الصلاة والفلاح، ثم التكبير والتوحيد.",
  "Je demande pardon à Dieu.": "أطلب المغفرة من الله.",
  "Ô Dieu, Tu es la Paix et de Toi vient la paix. Béni sois-Tu, ô Toi qui possèdes la majesté et la générosité.": "يا الله، أنت السلام ومنك السلام، كثر خيرك وتعاظمت يا صاحب الجلال والإكرام.",
  "Gloire à Dieu.": "تنزيهًا لله.",
  "Il n'y a de divinité que Dieu, seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose.": "لا معبود بحقّ إلا الله وحده، له الملك وله الحمد، وهو على كلّ شيء قدير.",
  "Se relever pour la deuxième rakʿa": "القيام للركعة الثانية",
  "Se relever pour la troisième rakʿa": "القيام للركعة الثالثة",
  "Se relever pour la quatrième rakʿa": "القيام للركعة الرابعة",
  "Debout, face à la qibla, les bras le long du corps.": "القيام مستقبلَ القبلة، مع إرسال اليدين إلى الجنبين.",
  "Le takbîr d'entrée": "تكبيرة الإحرام",
  "Lever les mains à hauteur des épaules en disant cette parole, puis les laisser retomber le long du corps. C'est le seul moment de la prière où l'on lève les mains.": "رفع اليدين حذو المنكبين عند قول هذه الكلمة، ثم إرسالهما إلى الجنبين. وهذا هو الموضع الوحيد الذي تُرفع فيه اليدان في الصلاة.",
  "La prière est commencée : on ne parle plus, on ne regarde plus autour de soi.": "بدأت الصلاة: لا كلام بعدها ولا التفات.",
  "Se relever après le tachahhoud, sans lever les mains. Le takbîr se dit une fois debout.": "القيام بعد التشهّد دون رفع اليدين. وتُقال التكبيرة بعد تمام القيام.",
  "Se relever de la prosternation jusqu'à être debout, sans lever les mains.": "القيام من السجود حتى الاعتدال قائمًا، دون رفع اليدين.",
  "Une fois debout": "بعد الاعتدال قائمًا",
  "En se relevant": "عند الرفع",
  "On commence directement par « al-ḥamdou lillâhi rabbi l-ʿâlamîn », sans dire la basmala avant.": "يُبدأ مباشرة بـ«الحمد لله رب العالمين» دون البسملة قبلها.",
  "À la fin d'Al-Fâtiḥa": "في آخر الفاتحة",
  "Puis une sourate": "ثم سورة",
  "Une autre sourate que dans la première rakʿa, placée après elle dans le Coran.": "سورة غير التي في الركعة الأولى، تأتي بعدها في المصحف.",
  "N'importe quelle sourate ou quelques versets conviennent.": "تكفي أيّ سورة أو بضع آيات.",
  "Puis le qounoût, propre à cette prière": "ثم القنوت، وهو خاصّ بهذه الصلاة",
  "Il se dit debout, les bras le long du corps, avant de s'incliner. S'il est oublié, il n'y a rien à réparer.": "يُقال قيامًا مع إرسال اليدين قبل الركوع. ومن نسيه فلا شيء عليه.",
  "Debout : Al-Fâtiḥa seule": "القيام: الفاتحة وحدها",
  "Debout : la récitation": "القيام: القراءة",
  "Debout, les bras le long du corps. Dans cette rakʿa, on ne récite pas d'autre sourate.": "القيام مع إرسال اليدين. ولا تُقرأ في هذه الركعة سورة أخرى.",
  "Debout, les bras le long du corps. Le regard reste devant soi.": "القيام مع إرسال اليدين، والنظر إلى الأمام.",
  "À voix haute : assez pour s'entendre soi-même et être entendu de son voisin.": "جهرًا: بقدر ما يُسمع المصلّي نفسه ومن يليه.",
  "À voix haute, pour une femme : juste assez pour s'entendre soi-même.": "جهر المرأة: بقدر ما تُسمع نفسها فقط.",
  "À voix haute : l'homme se fait entendre de son voisin ; la femme récite moins fort, juste assez pour s'entendre.": "جهرًا: الرجل يُسمع من يليه، والمرأة دون ذلك، بقدر ما تُسمع نفسها.",
  "À voix basse : la langue et les lèvres bougent vraiment, on ne récite pas seulement dans sa tête.": "سرًّا: بتحريك اللسان والشفتين حقًّا، لا بالقلب وحده.",
  "L'inclinaison (ar-roukoûʿ)": "الركوع",
  "Se pencher, le dos droit et horizontal, la tête dans l'alignement du dos, les mains posées sur les genoux. S'y arrêter, le corps immobile.": "الانحناء مع استواء الظهر، والرأس بمحاذاته، واليدان على الركبتين. مع الطمأنينة حتى يسكن الجسد.",
  "En s'inclinant": "عند الركوع",
  "Une fois incliné": "في الركوع",
  "Trois fois": "ثلاث مرات",
  "Le redressement": "الرفع من الركوع",
  "Se redresser sans lever les mains, et rester un instant debout, bien droit.": "الرفع دون رفع اليدين، والبقاء لحظة قائمًا معتدلًا.",
  "En se redressant": "عند الرفع من الركوع",
  "Écarter les bras du corps et le ventre des cuisses.": "مجافاة العضدين عن الجنبين والبطن عن الفخذين.",
  "Garder les bras près du corps et le ventre près des cuisses.": "ضمّ العضدين إلى الجنبين والبطن إلى الفخذين.",
  "L'homme écarte les bras du corps et le ventre des cuisses ; la femme reste plus ramassée.": "يجافي الرجل عضديه عن جنبيه وبطنه عن فخذيه، وتكون المرأة أكثر انضمامًا.",
  "La première prosternation (as-soujoûd)": "السجدة الأولى",
  "Poser au sol le front et le nez, les paumes, les genoux et les orteils, tournés vers la qibla. S'y arrêter, le corps immobile.": "وضع الجبهة والأنف والكفّين والركبتين وأصابع القدمين على الأرض باتجاه القبلة. مع الطمأنينة حتى يسكن الجسد.",
  "En descendant": "عند الهويّ إلى السجود",
  "Le front au sol": "والجبهة على الأرض",
  "C'est le moment de demander à Dieu ce que l'on souhaite : l'invocation y est recommandée.": "هذا موضع سؤال الله ما يُرجى: الدعاء فيه مستحبّ.",
  "L'assise entre les deux prosternations": "الجلوس بين السجدتين",
  "S'asseoir sur la hanche gauche, le pied gauche sous la jambe droite, le pied droit dressé, les mains sur les cuisses près des genoux.": "الجلوس على الورك الأيسر، والقدم اليسرى تحت الساق اليمنى، والقدم اليمنى منصوبة، واليدان على الفخذين قرب الركبتين.",
  "Une fois assis": "في الجلوس",
  "L'enregistrement la dit deux fois de suite.": "يقولها التسجيل مرتين متتاليتين.",
  "La seconde prosternation": "السجدة الثانية",
  "Se prosterner de nouveau, exactement comme la première fois.": "السجود مرة أخرى كالمرة الأولى تمامًا.",
  "La première assise": "الجلوس الأول",
  "S'asseoir comme entre les deux prosternations. Main gauche ouverte sur la cuisse gauche ; main droite fermée sur la cuisse droite, l'index tendu, que l'on remue pendant le tachahhoud.": "الجلوس كما بين السجدتين. اليد اليسرى مبسوطة على الفخذ الأيسر، واليمنى مقبوضة على الفخذ الأيمن مع مدّ السبابة وتحريكها أثناء التشهّد.",
  "En se relevant de la prosternation": "عند الرفع من السجود",
  "On s'arrête à la fin du tachahhoud : pas de salut ici, la prière continue.": "يُتوقَّف عند آخر التشهّد: لا سلام هنا، والصلاة مستمرة.",
  "L'assise finale et le tachahhoud": "الجلوس الأخير والتشهّد",
  "Rester assis, dans la même position.": "البقاء جالسًا على الهيئة نفسها.",
  "On peut ensuite invoquer Dieu avec ses propres demandes, avant le salut.": "ويمكن بعدها دعاء الله بما يُرجى قبل السلام.",
  "Le salut final (at-taslîm)": "التسليم",
  "Rester assis. Dire le salut en tournant la tête vers la droite. La prière est alors terminée.": "البقاء جالسًا، وقول السلام مع الالتفات بالرأس إلى اليمين. وبه تتمّ الصلاة.",
  "Vers la droite": "إلى اليمين",
  "La partie obligatoire est « as-salâmou ʿalaykoum ».": "القدر الواجب هو «السلام عليكم».",
  "Puis vers la gauche": "ثم إلى اليسار",
  "Pour qui prie seul, le premier salut suffit (Risâla).": "من صلّى وحده تكفيه التسليمة الأولى (الرسالة).",
  "À lire : enregistrement à venir": "للقراءة: التسجيل قادم",
  "Enregistrement à venir": "التسجيل قادم",
  "Parole précédente": "العبارة السابقة",
  "Parole suivante": "العبارة التالية",
  "Pause": "إيقاف مؤقت",
  "À dire": "ما يُقال",
  "Les cinq prières": "الصلوات الخمس",
  "obligatoires": "مفروضة",
  "La récitation": "القراءة",
  "Je me relève et je fais encore une rakʿa, avec Al-Fâtiḥa seulement.": "أقوم وأصلّي ركعة أخرى بالفاتحة وحدها.",
  "Je me relève et je fais encore deux rakʿa, avec Al-Fâtiḥa seulement.": "أقوم وأصلّي ركعتين أخريين بالفاتحة وحدها.",
  "Je m'assois encore et je récite le tachahhoud.": "أجلس مرة أخرى وأقرأ التشهّد.",
  "Quelles sourates après Al-Fâtiḥa ?": "أيّ السور بعد الفاتحة؟",
  "Garde celles que tu connais, ou choisis les plus courtes : elles s'affichent et s'écoutent dans le guide.": "السور المحفوظة أو الأقصر تكفي: تظهر السورتان المختارتان في الدليل ويمكن سماعهما.",
  "Dans la première rakʿa": "في الركعة الأولى",
  "Dans la deuxième rakʿa": "في الركعة الثانية",
  "Pour terminer la prière": "ختام الصلاة",
  "Le tachahhoud, puis le salut": "التشهّد ثم السلام",
  "L'heure de la prière est arrivée : avant, elle ne compte pas.": "دخل وقت الصلاة: ولا تصحّ قبله.",
  "Les ablutions sont faites.": "تمّ الوضوء.",
  "Des vêtements propres, qui couvrent au moins du nombril aux genoux ; se vêtir plus complètement est mieux.": "ثياب طاهرة تستر ما بين السرّة والركبة على الأقل، واللباس الأكمل أفضل.",
  "Des vêtements propres et amples, qui couvrent tout le corps sauf le visage et les mains.": "ثياب طاهرة واسعة تستر الجسد كلّه ما عدا الوجه والكفّين.",
  "Des vêtements propres : l'homme se couvre au moins du nombril aux genoux ; la femme, tout le corps sauf le visage et les mains.": "ثياب طاهرة: يستر الرجل ما بين السرّة والركبة على الأقل، وتستر المرأة جسدها كلّه ما عدا الوجه والكفّين.",
  "L'endroit est propre, et l'on se tient face à la qibla.": "المكان طاهر، والوقوف باتجاه القبلة.",
  "Les ablutions, pas à pas": "الوضوء خطوةً خطوة",
  "L'iqâma": "الإقامة",
  "L'iqâma, juste avant de commencer": "الإقامة قبيل البدء",
  "Même seul, un homme dit l'iqâma avant une prière obligatoire.": "يقيم الرجل للصلاة المفروضة ولو كان وحده.",
  "Une femme peut dire l'iqâma, à voix basse : c'est bien, sans être demandé.": "للمرأة أن تقيم سرًّا: ذلك حسن وليس مطلوبًا منها.",
  "Même seul, un homme dit l'iqâma avant une prière obligatoire. Pour une femme, c'est bien, sans être demandé.": "يقيم الرجل للصلاة المفروضة ولو كان وحده. وهو للمرأة حسن وليس مطلوبًا منها.",
  "Rester un moment à sa place et se souvenir de Dieu. Rien n'est obligatoire ici, tout est recommandé.": "البقاء قليلًا في المكان وذكر الله. لا شيء هنا واجب، بل كلّه مستحبّ.",
  "Une fois, pour compléter les cent": "مرة واحدة تمام المائة",
  "Compter, et lire Âyat al-Koursî": "العدّ وقراءة آية الكرسي",
  "Les prières surérogatoires": "النوافل",
  "Dire le takbîr d'entrée après lui, puis le suivre dans chaque geste, sans jamais le devancer.": "قول تكبيرة الإحرام بعده، ثم متابعته في كلّ حركة دون أن يُسبق أبدًا.",
  "Quand il récite à voix haute, se taire et écouter ; dire « âmîn » à voix basse à la fin d'Al-Fâtiḥa.": "إذا جهر بالقراءة فالإنصات والاستماع، ويُقال «آمين» سرًّا في آخر الفاتحة.",
  "Quand il récite à voix basse, réciter aussi, à voix basse.": "إذا أسرّ بالقراءة فالقراءة سرًّا كذلك.",
  "Quand il dit « samiʿa llâhou li-man ḥamidah », répondre seulement « rabbanâ wa laka l-ḥamd ».": "إذا قال «سمع الله لمن حمده» فالجواب «ربنا ولك الحمد» فقط.",
  "Saluer après lui. Si des rakʿa ont été manquées, se relever après son salut et les accomplir.": "السلام بعده. ومن فاتته ركعات قام بعد سلام الإمام وأتى بها.",
  "Un doute sur le nombre de rakʿa : retenir le plus petit, faire ce qui manque, saluer, puis se prosterner deux fois et saluer de nouveau.": "الشكّ في عدد الركعات: البناء على الأقلّ والإتيان بالباقي والسلام، ثم سجدتان وسلام آخر.",
  "Un acte obligatoire oublié : la prosternation ne le remplace pas, il faut l'accomplir.": "من نسي فرضًا فالسجود لا ينوب عنه، ولا بدّ من الإتيان به.",
  "Deux sunna oubliées ou plus, comme la première assise et son tachahhoud : se prosterner deux fois juste avant le salut.": "من نسي سنّتين أو أكثر، كالجلوس الأول وتشهّده: يسجد سجدتين قبيل السلام.",
  "Un acte recommandé oublié : rien à réparer.": "من نسي مستحبًّا فلا شيء عليه.",
  "Parler volontairement, rire ou perdre ses ablutions annule la prière : on la recommence.": "الكلام عمدًا أو الضحك أو انتقاض الوضوء يُبطل الصلاة، فتُعاد من أولها.",
  "Al-Fâtiḥa peut se lire sur une page pendant la prière, tant qu'elle n'est pas sue.": "يجوز قراءة الفاتحة من ورقة في الصلاة ما دامت غير محفوظة.",
  "Un ordre pour apprendre : Al-Fâtiḥa, puis les paroles de l'inclinaison et de la prosternation, puis le tachahhoud, puis une courte sourate.": "ترتيب مقترح للحفظ: الفاتحة، ثم أذكار الركوع والسجود، ثم التشهّد، ثم سورة قصيرة.",
  "Apprendre Al-Fâtiḥa": "حفظ الفاتحة",
  "Sans cet acte, la prière n'est pas valable.": "لا تصحّ الصلاة بدون هذا الفعل.",
  "Fortement recommandé : le Prophète le faisait avec constance. L'oublier n'annule pas la prière.": "سنّة مؤكّدة: كان النبي ﷺ يواظب عليها. ونسيانها لا يُبطل الصلاة.",
  "Récompensé. Le laisser n'enlève rien à la prière.": "فيه أجر، وتركه لا ينقص الصلاة شيئًا.",
  "À côté du titre d'une étape, le mot concerne le geste ; à côté d'une parole, il concerne la parole.": "الحكم بجانب عنوان الخطوة يخصّ الفعل، وبجانب العبارة يخصّ القول.",
  "▶ Écouter toute la prière": "▶ سماع الصلاة كاملة",
  "Accomplie : ouvrir ma rencontre": "أُدّيت: فتح لقائي",
  "Ma rencontre après cette prière": "لقائي بعد هذه الصلاة",
  "Cette écoute sert à apprendre : on prie ensuite avec sa propre voix.": "هذا الاستماع للتعلّم: ثم تُؤدّى الصلاة بصوت المصلّي نفسه.",
  "Les enregistrements n'ont pas pu être chargés. Vérifie la connexion, puis rouvre cette page.": "تعذّر تحميل التسجيلات. يلزم التحقّق من الاتصال ثم إعادة فتح هذه الصفحة.",
  "Quelques paroles n'ont pas encore d'enregistrement : elles restent à l'écran le temps de les lire.": "بعض العبارات ليس لها تسجيل بعد: تبقى على الشاشة مدة تكفي لقراءتها.",
  "Avant de commencer": "قبل البدء",
  "Heure, ablutions, vêtements, qibla, iqâma": "الوقت والوضوء واللباس والقبلة والإقامة",
  "Obligatoire, sunna, recommandé": "الواجب والسنّة والمستحبّ",
  "Ce que ces mots veulent dire": "معنى هذه الكلمات",
  "Évoquer Dieu, et les prières surérogatoires": "ذكر الله والنوافل",
  "Derrière un imam": "خلف الإمام",
  "Ce qui change à la mosquée": "ما يختلف في المسجد",
  "En cas d'oubli ou de doute": "عند النسيان أو الشكّ",
  "Comment réparer": "كيفية الإصلاح",
  "Pas encore tout par cœur ?": "ما زال الحفظ غير مكتمل؟",
  "Prier dès aujourd'hui, et apprendre peu à peu": "الصلاة من اليوم والتعلّم شيئًا فشيئًا",
  "Écouter sans connexion": "الاستماع دون اتصال",
  "Al-Fâtiḥa et tes deux sourates sont enregistrées sur cet appareil. Les autres paroles y sont déjà.": "الفاتحة والسورتان محفوظة على هذا الجهاز. وبقيّة العبارات موجودة فيه أصلًا.",
  "Les paroles de la prière s'écoutent déjà sans connexion. Al-Fâtiḥa et tes deux sourates sont à télécharger une fois.": "عبارات الصلاة تُسمع دون اتصال. أمّا الفاتحة والسورتان فيلزم تحميلها مرة واحدة.",
  "Télécharger pour le hors ligne": "تحميل للاستماع دون اتصال",
  "Téléchargement en cours…": "جارٍ التحميل…",
  "La prière s'écoute maintenant sans connexion.": "يمكن الآن سماع الصلاة دون اتصال.",
  "Sources : Ibn Abî Zayd al-Qayrawânî, ar-Risâla. ; ʿAbd ar-Raḥmân al-Akhdarî, al-Mukhtaṣar fî al-ʿibâdât. ; Mâlik, al-Muwaṭṭaʾ, livre de la prière. ; Muslim {0} et {1}": "المصادر: ابن أبي زيد القيرواني، الرسالة؛ عبد الرحمن الأخضري، المختصر في العبادات؛ مالك، الموطأ، كتاب الصلاة؛ مسلم {0} و{1}",
  "Voix des paroles : Muhammad Jumah pour OpenDua,": "صوت العبارات: Muhammad Jumah لمشروع OpenDua،",
  "licence CC BY {0}": "رخصة CC BY {0}",
  ", enregistrements découpés pour NÛR. Récitations du Coran : mp3quran.net.": "، والتسجيلات مقتطعة لتطبيق «نور». تلاوات القرآن: mp3quran.net.",
  "Tout ce qu'il faut dire et faire": "كلّ ما يُقال ويُفعل",
  "Chaque prière, de A à Z": "كلّ صلاة من أولها إلى آخرها",
  "Touche une prière sur le cadran : son guide s'ouvre, avec tout ce qu'il faut dire et le bouton pour la cocher. Suivi privé, sur cet appareil.": "بلمس صلاة على القرص يُفتح دليلها، وفيه كلّ ما يُقال وزرّ تسجيلها. المتابعة خاصّة، على هذا الجهاز."
 }
});
