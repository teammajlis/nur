/* NÛR — ce qui doit rester juste (v2.25) : le mois musulman tel que ta mosquée l'annonce, la boussole réglée sur le soleil, l'état de l'application.
   Module chargé avant app.js, qui l'appelle une fois avec ses outils (N). Aucun texte religieux n'est ajouté ici. */
window.NurVeille = function (N) {
  "use strict";
  var esc = N.esc, $ = N.$, $$ = N.$$, H = window.NurHegire, BOU = "nur:boussole";
  function S() { return N.S(); }
  function jourDe(o) { return Math.round(Date.UTC(o.y, o.m - 1, o.d) / 864e5); }
  function base() { return N.ymd(Date.now(), N.loc().tz); }
  function dateJ(j, o) { return new Intl.DateTimeFormat(N.UIL(), Object.assign({ timeZone: "UTC" }, o)).format(new Date(j * 864e5 + 432e5)); }
  function long(j) { return dateJ(j, { weekday: "long", day: "numeric", month: "long" }); }

  /* ---------------------------------------------------------------- 1. le mois tel que ta mosquée l'annonce */
  /* rang du mois : 0 = mouharram 1400 (hegire.js). S.settings.hdebuts garde, par rang, le jour où il a commencé ; la mosquée étant celle de la famille, tous les profils de l'appareil le partagent. */
  function off() { return S().settings.hijriOffset || 0; }
  function anc() { return S().settings.hdebuts || {}; }
  function rang(o) { var h = H && H(jourDe(o) * 864e5 + off() * 864e5, off(), anc()); return h || null; }
  /* le jour proposé par le calendrier, sans la réponse déjà donnée pour ce mois */
  function prevu(i) { var a = Object.assign({}, anc()); delete a[i]; return H.debut(i, off(), a) - off(); }
  /* mois en vue : celui qui vient à partir du 28, celui qui commence jusqu'au 3 (jusqu'au 9 pour dhoû al-hijja, avant ʿArafa) */
  function enVue(large) {
    var h = rang(base()); if (!h) return null;
    if (h.d >= (large ? 16 : 28)) return h.i + 1 < H.MOIS ? h.i + 1 : null;
    return large || h.d <= (h.m === 12 ? 9 : 3) ? h.i : null;
  }
  function compter(m) { return m === 9 || m === 10 || m === 12; }
  function poser(i, j) {
    var a = Object.assign({}, anc()), av = H.debut(i, off(), a) - off(), k, n;
    /* une réponse voisine devenue impossible (un mois aurait 28 ou 31 jours) s'efface devant la plus récente */
    Object.keys(a).forEach(function (r) { n = Math.abs(r - i); k = Math.abs(a[r] - j); if (n && n <= 14 && ((r - i) * (a[r] - j) < 0 || k < 29 * n || k > 30 * n)) delete a[r]; });
    a[i] = j; var d = av - j, st = N.STORE(), an = String(1400 + Math.floor(i / 12));
    st.profiles.forEach(function (p) {
      var x = p.id === st.active ? S() : st.data[p.id]; if (!x) return;
      x.settings = x.settings || {}; x.settings.hdebuts = Object.assign({}, a);
      /* les jours de Ramadân déjà cochés restent attachés à leur date, pas à leur numéro */
      var R = x.jeune && x.jeune.r && x.jeune.r[an]; if (i % 12 === 8 && d && R) { var R2 = {}; Object.keys(R).forEach(function (q) { var z = +q + d; if (z >= 1 && z <= 30) R2[z] = R[q]; }); x.jeune.r[an] = R2; }
    });
    N.save();
  }
  function carte(i, titre) {
    if (!H || i === null || i === undefined) return "";
    var t = prevu(i), c = anc()[i], m = i % 12, an = 1400 + Math.floor(i / 12);
    return '<div class="card annonce"><h3><span>' + (titre || "Début du mois :") + '</span> <span data-noi18n>' + esc(N.moisH(m)) + " " + an + '</span></h3><p>Quel jour ce mois commence-t-il, d\'après l\'annonce de ta mosquée ?</p><div class="annJ" role="group">' +
      [t - 1, t, t + 1].map(function (j) { return '<button class="btn alt" data-deb="' + i + ":" + j + '" aria-pressed="' + (c === j) + '"><span data-noi18n>' + esc(long(j)) + '</span>' + (j === t ? '<small>selon le calendrier</small>' : '') + '</button>'; }).join("") +
      '</div><p class="muted small">NÛR recale alors toutes ses dates musulmanes, pour tous les profils de cet appareil. Le mois commence la veille au coucher du soleil.</p></div>';
  }
  /* accueil : seulement autour de Ramadân, de chawwâl et de dhoû al-hijja, et tant que personne n'a répondu */
  function accueil() { var i = N.isChild() ? null : enVue(); return i !== null && compter(i % 12 + 1) && anc()[i] === undefined ? carte(i) : ""; }
  function page(large) { var i = N.isChild() ? null : enVue(large); return i !== null && (large || compter(i % 12 + 1)) ? carte(i) : ""; }
  function bind(r) {
    $$("[data-deb]", r).forEach(function (b) { b.onclick = function () { var x = b.dataset.deb.split(":"); poser(+x[0], +x[1]); N.refaire(); N.toast("C'est noté : les dates musulmanes suivent ta mosquée."); }; });
  }
  /* après la dernière date officielle, NÛR prévoit : elle le dit là où elle affiche des dates */
  function prevision(jours) { return H && jourDe(base()) + (jours || 0) >= H.OFFICIEL ? '<p class="callout">Au-delà de novembre 2077, le calendrier officiel n\'était pas encore publié : ces dates sont une prévision, à un jour près. Suis l\'annonce de ta mosquée.</p>' : ""; }

  /* ---------------------------------------------------------------- 2. la boussole réglée sur le soleil */
  /* L'écart entre l'aiguille du téléphone et le nord vrai change avec le lieu et les années. Le soleil, lui, se calcule pour des siècles :
     l'ombre d'un objet droit donne cet écart sans modèle ni mise à jour. Il appartient à l'appareil, jamais à un profil ni à une sauvegarde. */
  function km(a, b, c, d) { var R = Math.PI / 180, x = Math.sin((c - a) * R / 2), y = Math.sin((d - b) * R / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a * R) * Math.cos(c * R) * y * y)); }
  function regle(L) {
    try { var o = JSON.parse(localStorage.getItem(BOU)); if (o && isFinite(o.e) && Math.abs(o.e) <= 180 && km(o.la, o.ln, L.lat, L.lng) < 200 && Date.now() - o.t < 5 * 315576e5 && Date.now() >= o.t - 864e5) return o; } catch (e) {}
    return null;
  }
  function ecart(L) { var o = regle(L); return o ? o.e : N.P.declinaison(L.lat, L.lng); }
  function modeleAge() { return Date.now() >= Date.UTC(2030, 0, 1); }
  function soleilHTML(L) {
    var o = regle(L);
    return '<div class="card" id="solc"><h3>Vérifier la boussole avec le soleil</h3><p id="sole">' + (o ? "La boussole de ce téléphone est réglée sur le soleil." : modeleAge() ? "La correction du nord de NÛR date de 2025. Règle la boussole une fois avec le soleil : elle redevient exacte." : "Une housse aimantée ou un objet métallique peut fausser une boussole. L'ombre du soleil, elle, ne se trompe pas.") + '</p>' +
      '<details><summary>Comment faire</summary><ol><li>Pose un objet bien droit, comme un crayon debout, sur un sol plat au soleil.</li><li>Couche le téléphone le long de l\'ombre, le haut de l\'écran dans le sens où l\'ombre s\'allonge.</li><li>Attends deux secondes, puis touche « C\'est aligné ».</li></ol><p class="muted small">Ne regarde jamais le soleil : l\'ombre suffit.</p><button class="btn" id="solb">C\'est aligné</button></details>' +
      (o ? '<p><button class="lnk" id="solx">Oublier ce réglage</button></p>' : '') + '</div>';
  }
  function boussole(r, L, apres) {
    var V = [], b = $("#solb", r), x = $("#solx", r);
    if (x) x.onclick = function () { try { localStorage.removeItem(BOU); } catch (e) {} N.toast("Réglage oublié."); apres(); };
    if (b) b.onclick = function () {
      var t = Date.now(), s = N.soleil(L.lat, L.lng, t), v = V.filter(function (q) { return t - q[0] < 1500; }), X = 0, Y = 0, R = Math.PI / 180, e;
      if (L.def) return N.toast("Indique d'abord ta ville ou ta position : le calcul du soleil en dépend.");
      if (!v.length) return N.toast("Aucune boussole ne répond sur cet appareil.");
      if (s.el < 5) return N.toast("Le soleil est trop bas ou couché. Réessaie quand les ombres sont nettes.");
      if (s.el > 65) return N.toast("Le soleil est trop haut : l'ombre est trop courte. Réessaie plus tard.");
      v.forEach(function (q) { X += Math.cos(q[1] * R); Y += Math.sin(q[1] * R); });
      if (Math.sqrt(X * X + Y * Y) / v.length < .996) return N.toast("Le téléphone bouge encore. Pose-le, attends deux secondes, puis recommence.");
      e = ((s.az + 180 - Math.atan2(Y, X) / R + 540) % 360 + 360) % 360 - 180;
      if (Math.abs(e - N.P.declinaison(L.lat, L.lng)) > 40) return N.toast("L'écart est trop grand : vérifie le sens du téléphone et éloigne-toi du métal, puis recommence.");
      try { localStorage.setItem(BOU, JSON.stringify({ e: Math.round(e * 10) / 10, t: t, la: L.lat, ln: L.lng })); } catch (er) { return N.toast("Enregistrement local impossible (stockage plein ou désactivé)."); }
      N.toast("Boussole réglée sur le soleil."); apres();
    };
    return function (h) { var t = Date.now(); V.push([t, h]); if (V.length > 400) V.splice(0, 200); };
  }

  /* ---------------------------------------------------------------- 3. l'état de NÛR */
  function etatHTML() {
    var o = regle(N.loc()), st = N.STORE(), n = 0, i, k;
    try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); n += k.length + localStorage.getItem(k).length; } } catch (e) {}
    function l(t, v) { return '<li><b>' + t + '</b><span data-v="1">' + v + '</span></li>'; }
    var pc = Math.max(1, Math.round(n / 52428.8));
    return '<div class="card" id="etat"><h3>État de NÛR</h3><ul class="etat">' +
      '<li><b>Hors ligne</b><span id="offl">Vérification…</span></li>' +
      l("Mes données", (pc > 100 ? 100 : pc) + " % de la place disponible") +
      '<li><b>Protection</b><span id="etp">Vérification…</span></li>' +
      '<li><b>Dernière sauvegarde</b>' + (st.lastBackup ? '<span data-noi18n>' + esc(dateJ(Math.floor(st.lastBackup / 864e5), { day: "numeric", month: "long", year: "numeric" })) + '</span>' : '<span data-v="1">Aucune pour le moment</span>') + '</li>' +
      l("Calendrier musulman", "Dates officielles jusqu'en novembre 2077, puis prévision jusqu'en octobre 2111") +
      l("Boussole", o ? "Réglée sur le soleil" : modeleAge() ? "Correction de 2025 : à vérifier avec le soleil" : "Correction du nord valable jusqu'à fin 2029") +
      '<li><b>Version</b><span data-noi18n>' + esc(N.VERSION) + '</span></li></ul></div>';
  }
  function etatBind(r) {
    var p = $("#etp", r); if (!p) return;
    function dire(ok) { p.textContent = N.tr(ok ? "Le navigateur ne les effacera pas de lui-même" : "Le navigateur peut les effacer : garde une sauvegarde"); }
    if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(dire, function () { dire(false); }); else dire(false);
  }

  /* ---------------------------------------------------------------- 4. l'écran reste allumé pendant la lecture */
  /* Seulement sur les pages où l'on lit ou récite sans toucher l'écran, et vingt minutes au plus après le dernier geste. */
  var LIT = /^\/(reciter\/\d|enfant\/\d|dhikr|guide|rencontre|priere\/(apres|guide)|tidjaniya|revision|mediter|tafsir$|pas\/verset|parcours\/[a-z]+\/\d+\/|etoile\/\d)/;
  var veut = false, verrou = null, dernier = 0, pris = 0;
  function demander() {
    if (!veut || verrou || pris || document.visibilityState !== "visible" || !navigator.wakeLock) return;
    pris = 1;
    navigator.wakeLock.request("screen").then(function (w) {
      pris = 0; if (!veut) return w.release();
      verrou = w; w.addEventListener("release", function () { if (verrou === w) verrou = null; });
    }).catch(function () { pris = 0; });
  }
  function lacher() { var w = verrou; verrou = null; if (w) w.release().catch(function () {}); }
  function ecran(path) { veut = LIT.test(path) && S().settings.ecran !== false; dernier = Date.now(); if (veut) demander(); else lacher(); }
  if (navigator.wakeLock) {
    document.addEventListener("visibilitychange", function () { dernier = Date.now(); demander(); });
    ["pointerdown", "keydown", "scroll"].forEach(function (e) { document.addEventListener(e, function () { dernier = Date.now(); if (veut && !verrou) demander(); }, { capture: true, passive: true }); });
    setInterval(function () { if (verrou && Date.now() - dernier > 12e5) lacher(); }, 60000);
  }

  /* ---------------------------------------------------------------- 5. la méthode de calcul la plus suivie dans le pays */
  /* Une proposition, jamais un changement : seulement à qui n'a pas quitté la méthode de départ, et une seule fois par pays. */
  var PAYS = { "Africa/Casablanca": "MAROC", "Africa/El_Aaiun": "MAROC", "Africa/Cairo": "EGYPT", "Asia/Riyadh": "MAKKAH", "Asia/Karachi": "KARACHI" };
  "New_York Chicago Denver Los_Angeles Phoenix Anchorage Detroit Boise Toronto Montreal Vancouver Winnipeg Edmonton Halifax Regina St_Johns".split(" ").forEach(function (z) { PAYS["America/" + z] = "ISNA"; });
  function pays() { var l = S().settings.loc; return l ? PAYS[l.tz] : undefined; } // le fuseau du lieu choisi : loc() peut lui en substituer un autre sur un téléphone ancien
  function methodeHTML(L) {
    var st = S().settings, k = pays(); if (!k || L.def || N.isChild() || st.method !== "MWL" || st.methodeVue === k) return "";
    return '<div class="card" id="methP"><strong>Une autre méthode est plus suivie ici</strong><p>' + esc(N.P.METHODS[k].name) + '</p><p class="muted small">Compare avec l\'horaire de ta mosquée, puis choisis.</p><div class="row between"><button class="btn" data-meth="' + k + '">L\'utiliser</button><button class="lnk" data-meth="">Garder la mienne</button></div></div>';
  }
  function methodeBind(r) {
    $$("[data-meth]", r).forEach(function (b) { b.onclick = function () {
      var st = S().settings; st.methodeVue = pays(); if (b.dataset.meth) st.method = b.dataset.meth;
      N.save(); N.refaire(); if (b.dataset.meth) N.toast("Méthode enregistrée.");
    }; });
  }

  return { ecran: ecran, methodeHTML: methodeHTML, methodeBind: methodeBind, carte: carte, accueil: accueil, page: page, bind: bind, prevision: prevision, enVue: enVue, ecart: ecart, soleilHTML: soleilHTML, boussole: boussole, etatHTML: etatHTML, etatBind: etatBind };
};

(function (L) { Object.keys(L).forEach(function (k) { Object.assign(window.NurDurer.TEXTES[k] = window.NurDurer.TEXTES[k] || {}, L[k]); }); })({
 "en": {
  "Début du mois :": "Start of",
  "Quel jour ce mois commence-t-il, d'après l'annonce de ta mosquée ?": "On which day does this month begin, according to your mosque's announcement?",
  "selon le calendrier": "according to the calendar",
  "NÛR recale alors toutes ses dates musulmanes, pour tous les profils de cet appareil. Le mois commence la veille au coucher du soleil.": "NÛR then realigns all its Islamic dates, for every profile on this device. The month begins at sunset the evening before.",
  "C'est noté : les dates musulmanes suivent ta mosquée.": "Noted: Islamic dates now follow your mosque.",
  "Au-delà de novembre 2077, le calendrier officiel n'était pas encore publié : ces dates sont une prévision, à un jour près. Suis l'annonce de ta mosquée.": "Beyond November 2077, the official calendar had not yet been published: these dates are a forecast, to within one day. Follow your mosque's announcement.",
  "Suivre l'annonce de ma mosquée, mois par mois": "Follow my mosque's announcement, month by month",
  "Vérifier la boussole avec le soleil": "Check the compass with the sun",
  "La boussole de ce téléphone est réglée sur le soleil.": "This phone's compass is set by the sun.",
  "La correction du nord de NÛR date de 2025. Règle la boussole une fois avec le soleil : elle redevient exacte.": "NÛR's north correction dates from 2025. Set the compass once with the sun and it becomes accurate again.",
  "Une housse aimantée ou un objet métallique peut fausser une boussole. L'ombre du soleil, elle, ne se trompe pas.": "A magnetic case or a metal object can throw a compass off. The sun's shadow does not lie.",
  "Comment faire": "How to do it",
  "Pose un objet bien droit, comme un crayon debout, sur un sol plat au soleil.": "Stand something upright, such as a pencil, on flat ground in the sun.",
  "Couche le téléphone le long de l'ombre, le haut de l'écran dans le sens où l'ombre s'allonge.": "Lay the phone along the shadow, with the top of the screen pointing the way the shadow stretches.",
  "Attends deux secondes, puis touche « C'est aligné ».": "Wait two seconds, then tap “It's aligned”.",
  "Ne regarde jamais le soleil : l'ombre suffit.": "Never look at the sun: the shadow is enough.",
  "C'est aligné": "It's aligned",
  "Oublier ce réglage": "Forget this setting",
  "Réglage oublié.": "Setting forgotten.",
  "Indique d'abord ta ville ou ta position : le calcul du soleil en dépend.": "First enter your city or location: the sun's position depends on it.",
  "Aucune boussole ne répond sur cet appareil.": "No compass is responding on this device.",
  "Le soleil est trop bas ou couché. Réessaie quand les ombres sont nettes.": "The sun is too low or has set. Try again when shadows are sharp.",
  "Le soleil est trop haut : l'ombre est trop courte. Réessaie plus tard.": "The sun is too high: the shadow is too short. Try again later.",
  "Le téléphone bouge encore. Pose-le, attends deux secondes, puis recommence.": "The phone is still moving. Put it down, wait two seconds, then try again.",
  "L'écart est trop grand : vérifie le sens du téléphone et éloigne-toi du métal, puis recommence.": "The gap is too large: check which way the phone points, move away from metal, then try again.",
  "Boussole réglée sur le soleil.": "Compass set by the sun.",
  "État de NÛR": "NÛR status",
  "{0} % de la place disponible": "{0}% of the available space",
  "Protection": "Protection",
  "Le navigateur ne les effacera pas de lui-même": "The browser will not erase it on its own",
  "Le navigateur peut les effacer : garde une sauvegarde": "The browser may erase it: keep a backup",
  "Dernière sauvegarde": "Last backup",
  "Aucune pour le moment": "None yet",
  "Calendrier musulman": "Islamic calendar",
  "Dates officielles jusqu'en novembre 2077, puis prévision jusqu'en octobre 2111": "Official dates until November 2077, then forecast until October 2111",
  "Boussole": "Compass",
  "Réglée sur le soleil": "Set by the sun",
  "Correction de 2025 : à vérifier avec le soleil": "Correction from 2025: check with the sun",
  "Correction du nord valable jusqu'à fin 2029": "North correction valid until the end of 2029",
  "Version": "Version",
  "Voir plus": "Show more",
  "Encore {0} plus anciens": "{0} older entries",
  "Ton enfant est devenu adulte": "Your child is now an adult",
  "Passe son profil en « Homme » ou « Femme » : ses lectures, son parcours et ses écrits restent en place.": "Change the profile to “Man” or “Woman”: readings, journey and writings all stay in place.",
  "Tu as grandi": "You have grown up",
  "Passer à un profil adulte": "Switch to an adult profile",
  "Autre devise": "Other currency",
  "Nom ou symbole de ta devise": "Name or symbol of your currency",
  "Conversion à la parité en vigueur en {0} : {1} € = {2} FCFA.": "Conversion at the parity in force in {0}: {1} € = {2} FCFA.",
  "Maroc, ministère des Habous (Fajr 19°, Ichâ' 17°)": "Morocco, Ministry of Habous (Fajr 19°, ʿIshāʾ 17°)",
  "Garder l'écran allumé": "Keep the screen on",
  "Pendant la lecture, le dhikr et la prière guidée.": "While reading, during dhikr and guided prayer.",
  "Une autre méthode est plus suivie ici": "Another method is more widely used here",
  "Compare avec l'horaire de ta mosquée, puis choisis.": "Compare with your mosque's timetable, then choose.",
  "L'utiliser": "Use it",
  "Garder la mienne": "Keep mine"
 },
 "zh": {
  "Début du mois :": "开始于：",
  "Quel jour ce mois commence-t-il, d'après l'annonce de ta mosquée ?": "根据你所在清真寺的公告，这个月从哪一天开始？",
  "selon le calendrier": "按日历",
  "NÛR recale alors toutes ses dates musulmanes, pour tous les profils de cet appareil. Le mois commence la veille au coucher du soleil.": "NÛR 随后会为本设备的所有个人资料重新校准全部伊斯兰历日期。每月从前一天日落时开始。",
  "C'est noté : les dates musulmanes suivent ta mosquée.": "已记录：伊斯兰历日期将以你的清真寺为准。",
  "Au-delà de novembre 2077, le calendrier officiel n'était pas encore publié : ces dates sont une prévision, à un jour près. Suis l'annonce de ta mosquée.": "2077 年 11 月以后的官方日历当时尚未公布：这些日期为推算，可能相差一天。请以你所在清真寺的公告为准。",
  "Suivre l'annonce de ma mosquée, mois par mois": "逐月按我所在清真寺的公告",
  "Vérifier la boussole avec le soleil": "用太阳校验指南针",
  "La boussole de ce téléphone est réglée sur le soleil.": "本手机的指南针已按太阳校准。",
  "La correction du nord de NÛR date de 2025. Règle la boussole une fois avec le soleil : elle redevient exacte.": "NÛR 的正北修正数据为 2025 年版。用太阳校准一次指南针，它就会重新准确。",
  "Une housse aimantée ou un objet métallique peut fausser une boussole. L'ombre du soleil, elle, ne se trompe pas.": "磁性手机壳或金属物体会使指南针失准，而太阳的影子不会出错。",
  "Comment faire": "操作方法",
  "Pose un objet bien droit, comme un crayon debout, sur un sol plat au soleil.": "在阳光下的平地上竖直放一个物体，例如一支铅笔。",
  "Couche le téléphone le long de l'ombre, le haut de l'écran dans le sens où l'ombre s'allonge.": "把手机平放在影子旁，与影子平行，屏幕顶端朝影子延伸的方向。",
  "Attends deux secondes, puis touche « C'est aligné ».": "等待两秒，然后点按“已对齐”。",
  "Ne regarde jamais le soleil : l'ombre suffit.": "切勿直视太阳：看影子就够了。",
  "C'est aligné": "已对齐",
  "Oublier ce réglage": "清除此校准",
  "Réglage oublié.": "已清除校准。",
  "Indique d'abord ta ville ou ta position : le calcul du soleil en dépend.": "请先设置你的城市或位置：太阳位置的计算取决于它。",
  "Aucune boussole ne répond sur cet appareil.": "本设备没有可用的指南针。",
  "Le soleil est trop bas ou couché. Réessaie quand les ombres sont nettes.": "太阳过低或已落山。请在影子清晰时再试。",
  "Le soleil est trop haut : l'ombre est trop courte. Réessaie plus tard.": "太阳过高，影子太短。请稍后再试。",
  "Le téléphone bouge encore. Pose-le, attends deux secondes, puis recommence.": "手机仍在移动。请放好，等待两秒后重试。",
  "L'écart est trop grand : vérifie le sens du téléphone et éloigne-toi du métal, puis recommence.": "偏差过大：请检查手机方向并远离金属，然后重试。",
  "Boussole réglée sur le soleil.": "指南针已按太阳校准。",
  "État de NÛR": "NÛR 状态",
  "{0} % de la place disponible": "已用可用空间的 {0}%",
  "Protection": "保护",
  "Le navigateur ne les effacera pas de lui-même": "浏览器不会自行清除数据",
  "Le navigateur peut les effacer : garde une sauvegarde": "浏览器可能会清除数据：请保留备份",
  "Dernière sauvegarde": "上次备份",
  "Aucune pour le moment": "暂无",
  "Calendrier musulman": "伊斯兰历",
  "Dates officielles jusqu'en novembre 2077, puis prévision jusqu'en octobre 2111": "官方日期至 2077 年 11 月，其后为推算，至 2111 年 10 月",
  "Boussole": "指南针",
  "Réglée sur le soleil": "已按太阳校准",
  "Correction de 2025 : à vérifier avec le soleil": "2025 年修正数据：请用太阳校验",
  "Correction du nord valable jusqu'à fin 2029": "正北修正有效至 2029 年底",
  "Version": "版本",
  "Voir plus": "显示更多",
  "Encore {0} plus anciens": "还有 {0} 条更早的内容",
  "Ton enfant est devenu adulte": "你的孩子已成年",
  "Passe son profil en « Homme » ou « Femme » : ses lectures, son parcours et ses écrits restent en place.": "将其个人资料改为“男士”或“女士”：阅读、历程和所写内容都会保留。",
  "Tu as grandi": "你长大了",
  "Passer à un profil adulte": "切换为成人资料",
  "Autre devise": "其他货币",
  "Nom ou symbole de ta devise": "你的货币名称或符号",
  "Conversion à la parité en vigueur en {0} : {1} € = {2} FCFA.": "按 {0} 年有效的固定汇率换算：{1} € = {2} FCFA。",
  "Maroc, ministère des Habous (Fajr 19°, Ichâ' 17°)": "摩洛哥宗教基金事务部（晨礼 19°，宵礼 17°）",
  "Garder l'écran allumé": "保持屏幕常亮",
  "Pendant la lecture, le dhikr et la prière guidée.": "在诵读、记主和礼拜引导期间。",
  "Une autre méthode est plus suivie ici": "此地更常用另一种计算方法",
  "Compare avec l'horaire de ta mosquée, puis choisis.": "请与你所在清真寺的时刻表对照后再选择。",
  "L'utiliser": "使用",
  "Garder la mienne": "保留当前方法"
 },
 "ar": {
  "Début du mois :": "بداية شهر",
  "Quel jour ce mois commence-t-il, d'après l'annonce de ta mosquée ?": "في أي يوم يبدأ هذا الشهر بحسب إعلان مسجدك؟",
  "selon le calendrier": "بحسب التقويم",
  "NÛR recale alors toutes ses dates musulmanes, pour tous les profils de cet appareil. Le mois commence la veille au coucher du soleil.": "يضبط NÛR عندئذ جميع تواريخه الهجرية لكل الملفات على هذا الجهاز. ويبدأ الشهر من غروب شمس اليوم السابق.",
  "C'est noté : les dates musulmanes suivent ta mosquée.": "تم الحفظ: التواريخ الهجرية تتبع مسجدك.",
  "Au-delà de novembre 2077, le calendrier officiel n'était pas encore publié : ces dates sont une prévision, à un jour près. Suis l'annonce de ta mosquée.": "بعد نوفمبر 2077 لم يكن التقويم الرسمي قد نُشر بعد: هذه التواريخ توقّع بفارق يوم واحد. اتبع إعلان مسجدك.",
  "Suivre l'annonce de ma mosquée, mois par mois": "اتباع إعلان مسجدي شهرًا بشهر",
  "Vérifier la boussole avec le soleil": "التحقق من البوصلة بالشمس",
  "La boussole de ce téléphone est réglée sur le soleil.": "بوصلة هذا الهاتف مضبوطة على الشمس.",
  "La correction du nord de NÛR date de 2025. Règle la boussole une fois avec le soleil : elle redevient exacte.": "تصحيح الشمال في NÛR يعود إلى 2025. اضبط البوصلة مرة واحدة بالشمس فتعود دقيقة.",
  "Une housse aimantée ou un objet métallique peut fausser une boussole. L'ombre du soleil, elle, ne se trompe pas.": "قد يُخطئ الغلاف المغناطيسي أو الجسم المعدني البوصلة، أما ظل الشمس فلا يخطئ.",
  "Comment faire": "كيفية ذلك",
  "Pose un objet bien droit, comme un crayon debout, sur un sol plat au soleil.": "ضع شيئًا قائمًا، كقلم واقف، على أرض مستوية في الشمس.",
  "Couche le téléphone le long de l'ombre, le haut de l'écran dans le sens où l'ombre s'allonge.": "ضع الهاتف مسطحًا على امتداد الظل، وأعلى الشاشة في الاتجاه الذي يمتد إليه الظل.",
  "Attends deux secondes, puis touche « C'est aligné ».": "انتظر ثانيتين ثم المس «تمت المحاذاة».",
  "Ne regarde jamais le soleil : l'ombre suffit.": "لا تنظر إلى الشمس أبدًا: الظل يكفي.",
  "C'est aligné": "تمت المحاذاة",
  "Oublier ce réglage": "إلغاء هذا الضبط",
  "Réglage oublié.": "أُلغي الضبط.",
  "Indique d'abord ta ville ou ta position : le calcul du soleil en dépend.": "حدد أولًا مدينتك أو موقعك: حساب الشمس يعتمد عليه.",
  "Aucune boussole ne répond sur cet appareil.": "لا توجد بوصلة تستجيب على هذا الجهاز.",
  "Le soleil est trop bas ou couché. Réessaie quand les ombres sont nettes.": "الشمس منخفضة جدًا أو غاربة. أعد المحاولة حين تكون الظلال واضحة.",
  "Le soleil est trop haut : l'ombre est trop courte. Réessaie plus tard.": "الشمس مرتفعة جدًا والظل قصير. أعد المحاولة لاحقًا.",
  "Le téléphone bouge encore. Pose-le, attends deux secondes, puis recommence.": "الهاتف ما زال يتحرك. ضعه وانتظر ثانيتين ثم أعد المحاولة.",
  "L'écart est trop grand : vérifie le sens du téléphone et éloigne-toi du métal, puis recommence.": "الفارق كبير جدًا: تحقق من اتجاه الهاتف وابتعد عن المعادن ثم أعد المحاولة.",
  "Boussole réglée sur le soleil.": "ضُبطت البوصلة على الشمس.",
  "État de NÛR": "حالة NÛR",
  "{0} % de la place disponible": "{0}% من المساحة المتاحة",
  "Protection": "الحماية",
  "Le navigateur ne les effacera pas de lui-même": "لن يمحوها المتصفح من تلقاء نفسه",
  "Le navigateur peut les effacer : garde une sauvegarde": "قد يمحوها المتصفح: احتفظ بنسخة احتياطية",
  "Dernière sauvegarde": "آخر نسخة احتياطية",
  "Aucune pour le moment": "لا توجد بعد",
  "Calendrier musulman": "التقويم الهجري",
  "Dates officielles jusqu'en novembre 2077, puis prévision jusqu'en octobre 2111": "تواريخ رسمية حتى نوفمبر 2077، ثم توقّع حتى أكتوبر 2111",
  "Boussole": "البوصلة",
  "Réglée sur le soleil": "مضبوطة على الشمس",
  "Correction de 2025 : à vérifier avec le soleil": "تصحيح 2025: يلزم التحقق بالشمس",
  "Correction du nord valable jusqu'à fin 2029": "تصحيح الشمال صالح حتى نهاية 2029",
  "Version": "الإصدار",
  "Voir plus": "عرض المزيد",
  "Encore {0} plus anciens": "{0} أقدم",
  "Ton enfant est devenu adulte": "أصبح طفلك بالغًا",
  "Passe son profil en « Homme » ou « Femme » : ses lectures, son parcours et ses écrits restent en place.": "غيّر ملفه إلى «رجل» أو «امرأة»: تبقى قراءاته ومساره وكتاباته كما هي.",
  "Tu as grandi": "لقد كبرت",
  "Passer à un profil adulte": "الانتقال إلى ملف بالغ",
  "Autre devise": "عملة أخرى",
  "Nom ou symbole de ta devise": "اسم عملتك أو رمزها",
  "Conversion à la parité en vigueur en {0} : {1} € = {2} FCFA.": "التحويل بسعر التعادل المعمول به في {0}: {1} € = {2} FCFA.",
  "Maroc, ministère des Habous (Fajr 19°, Ichâ' 17°)": "المغرب، وزارة الأوقاف (الفجر 19°، العشاء 17°)",
  "Garder l'écran allumé": "إبقاء الشاشة مضاءة",
  "Pendant la lecture, le dhikr et la prière guidée.": "أثناء القراءة والذكر والصلاة الموجَّهة.",
  "Une autre méthode est plus suivie ici": "هنا طريقة أخرى أكثر اتباعًا",
  "Compare avec l'horaire de ta mosquée, puis choisis.": "قارن بمواقيت مسجدك ثم اختر.",
  "L'utiliser": "استخدامها",
  "Garder la mienne": "الإبقاء على طريقتي"
 }
});
