/* NÛR : mentions légales (v2.25). Tout vient de « editeur » dans config.json.
   Tant qu'un champ obligatoire manque, NurMentions.lire rend null : ni page, ni lien, ni bloc n'apparaît dans l'application.
   forme : "particulier" (nom, adresse, telephone), "discret" (éditeur non professionnel anonyme : loi n° 2004-575, art. 1er-1, II)
           ou "association" (nom, adresse du siège, telephone, directeur ; rna facultatif).
   Dans tous les cas : courriel et au moins un hébergeur (site, nom, adresse ; telephone obligatoire sauf en forme "discret").
   La forme "discret" exige en plus « "hebergeur_informe": true », à n'écrire qu'une fois l'identité réellement transmise à l'hébergeur. */
(function (root) {
  "use strict";
  var BESOIN = { particulier: ["nom", "adresse", "telephone", "courriel"], discret: ["courriel"], association: ["nom", "adresse", "telephone", "directeur", "courriel"] };
  function plein(v) { return typeof v === "string" && /\S/.test(v) && !/[\[\]]|compl[ée]ter|xxx/i.test(v); }
  function lire(conf) {
    var e = conf && conf.editeur; if (!e || !Object.prototype.hasOwnProperty.call(BESOIN, e.forme)) return null;
    if (!BESOIN[e.forme].every(function (k) { return plein(e[k]); })) return null;
    if (e.forme === "discret" && e.hebergeur_informe !== true) return null; // l'anonymat n'est permis que si l'hébergeur connaît l'éditeur : la page l'affirme, il faut donc que ce soit fait
    if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(e.courriel)) return null;
    var H = Array.isArray(e.hebergeurs) ? e.hebergeurs : [];
    if (!H.length || !H.every(function (h) { return h && plein(h.site) && plein(h.nom) && plein(h.adresse) && (e.forme === "discret" || plein(h.telephone)); })) return null;
    return e;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function val(s) { return '<span data-noi18n>' + esc(s) + '</span>'; }
  function mail(e) { return '<a class="lnk" data-noi18n href="mailto:' + esc(e.courriel) + '">' + esc(e.courriel) + '</a>'; }
  function lignes(L) { return '<ul>' + L.filter(function (l) { return plein(l[1]); }).map(function (l) { return '<li><b>' + l[0] + '</b> <span>:</span> ' + val(l[1]) + '</li>'; }).join("") + '</ul>'; }
  function page(e) {
    var ed = e.forme === "discret"
      ? "<p>NÛR est éditée à titre non professionnel par une personne qui a choisi de ne pas publier son identité, comme le permet la loi n° 2004-575 du 21 juin 2004 (article 1er-1, II). Ses coordonnées ont été communiquées à l'hébergeur.</p>"
      : (e.forme === "association" ? "<p>NÛR est éditée par une association à but non lucratif.</p>" : "<p>NÛR est éditée à titre non professionnel par un particulier.</p>") +
        lignes([["Nom", e.nom], ["Adresse", e.adresse], ["Téléphone", e.telephone], ["Numéro RNA", e.rna], ["Directeur de la publication", e.directeur || e.nom]]);
    return '<h2>Mentions légales</h2>' +
      '<div class="card"><h3>Éditeur</h3>' + ed + '</div>' +
      '<div class="card"><h3>Hébergement</h3>' + e.hebergeurs.map(function (h) { return '<p><b data-noi18n>' + esc(h.site) + '</b></p>' + lignes([["Nom", h.nom], ["Adresse", h.adresse], ["Téléphone", h.telephone]]); }).join("") + '</div>' +
      '<div class="card"><h3>Nous écrire</h3><p>' + mail(e) + '</p><p>Cette adresse sert aussi à signaler une erreur, à demander un droit de réponse ou à exercer tes droits sur tes données.</p></div>' +
      "<div class=\"card\"><h3>Droits sur les contenus</h3><p>Les textes, traductions, polices et récitations appartiennent à leurs auteurs ou à leurs ayants droit, cités dans « Sources et licences ».</p><p>Si un contenu t'appartient et que tu souhaites son retrait, écris-nous : il sera retiré pendant l'examen de ta demande.</p>" +
      '<p><a class="lnk" href="#/apropos">Sources et licences</a></p></div>';
  }
  /* blocs ajoutés à la politique de confidentialité */
  function donnees(e) {
    return '<div class="card"><h3>Qui répond de tes données</h3>' + (e.forme === "discret" ? "" : '<p>' + val(e.nom) + '</p>') + '<p>' + mail(e) + '</p></div>' +
      "<div class=\"card\"><h3>Ce qui touche à ta foi et à ta santé</h3><p>Se servir de NÛR peut révéler une conviction religieuse, et la page « Ma pause » touche à la santé. Ces informations restent sur ton appareil, sauf si tu les exportes ou les transfères toi-même.</p><p>Les services cités plus haut peuvent voir que la demande vient de NÛR.</p></div>" +
      "<div class=\"card\"><h3>Les enfants</h3><p>Un profil enfant est créé par un parent, sur l'appareil du parent. NÛR ne demande à l'enfant ni compte ni adresse, et ne reçoit rien de ce qu'il écrit.</p></div>" +
      "<div class=\"card\"><h3>Combien de temps</h3><p>Tes données restent sur ton appareil jusqu'à ce que tu les effaces, ou que ton navigateur le fasse. L'hébergeur et les services cités gardent leurs journaux techniques selon leurs propres durées.</p></div>" +
      "<div class=\"card\"><h3>Faire valoir tes droits</h3><p>Tu peux demander l'accès à tes données, leur correction ou leur effacement en écrivant à l'adresse ci-dessus. NÛR ne peut pas lire ce qui se trouve sur ton appareil : c'est toi qui l'exportes ou l'effaces.</p><p>Tu peux aussi adresser une réclamation à la CNIL.</p><p><a class=\"lnk\" href=\"https://www.cnil.fr/fr/plaintes\" target=\"_blank\" rel=\"noopener\" data-noi18n>cnil.fr/fr/plaintes</a></p></div>";
  }
  var T = { en: {}, zh: {}, ar: {} };
  [
    ["Mentions légales", "Legal notice", "法律声明", "البيانات القانونية"],
    ["Éditeur", "Publisher", "发布者", "الناشر"],
    ["NÛR est éditée à titre non professionnel par une personne qui a choisi de ne pas publier son identité, comme le permet la loi n° 2004-575 du 21 juin 2004 (article 1er-1, II). Ses coordonnées ont été communiquées à l'hébergeur.",
      "NÛR is published on a non-professional basis by a person who has chosen not to publish their identity, as allowed by French law no. 2004-575 of 21 June 2004 (article 1-1, II). Their contact details have been given to the hosting provider.",
      "NÛR 由一位非职业发布者发布。依照法国 2004 年 6 月 21 日第 2004-575 号法律（第 1-1 条第二款），发布者选择不公开身份，其联系方式已告知托管服务商。",
      "ينشر NÛR شخصٌ بصفة غير مهنية اختار عدم نشر هويته، كما يسمح بذلك القانون الفرنسي رقم 2004-575 المؤرخ في 21 يونيو 2004 (المادة 1-1، ثانيًا). وقد أُبلغت شركة الاستضافة ببيانات الاتصال به."],
    ["NÛR est éditée par une association à but non lucratif.", "NÛR is published by a non-profit association.", "NÛR 由一个非营利协会发布。", "تنشر NÛR جمعيةٌ غير ربحية."],
    ["NÛR est éditée à titre non professionnel par un particulier.", "NÛR is published on a non-professional basis by a private individual.", "NÛR 由个人以非职业身份发布。", "ينشر NÛR فردٌ بصفة غير مهنية."],
    ["Nom", "Name", "名称", "الاسم"], ["Adresse", "Address", "地址", "العنوان"], ["Téléphone", "Telephone", "电话", "الهاتف"],
    ["Numéro RNA", "RNA number", "协会登记号（RNA）", "رقم تسجيل الجمعية (RNA)"], ["Directeur de la publication", "Publication director", "出版负责人", "مدير النشر"],
    ["Hébergement", "Hosting", "托管", "الاستضافة"], ["Nous écrire", "Write to us", "写信给我们", "راسلنا"],
    ["Cette adresse sert aussi à signaler une erreur, à demander un droit de réponse ou à exercer tes droits sur tes données.",
      "This address is also for reporting an error, requesting a right of reply or exercising your rights over your data.",
      "你也可以通过此地址报告错误、要求答复权，或行使你对数据的权利。",
      "يُستعمل هذا العنوان أيضًا للإبلاغ عن خطأ، أو لطلب حق الرد، أو لممارسة حقوقك على بياناتك."],
    ["Droits sur les contenus", "Rights in the content", "内容权利", "حقوق المحتويات"],
    ["Les textes, traductions, polices et récitations appartiennent à leurs auteurs ou à leurs ayants droit, cités dans « Sources et licences ».",
      "Texts, translations, fonts and recitations belong to their authors or rights holders, named in “Sources and licences”.",
      "经文、译文、字体和诵读归其作者或权利人所有，详见“来源与许可”。",
      "النصوص والترجمات والخطوط والتلاوات ملك لمؤلفيها أو لأصحاب حقوقها، المذكورين في «المصادر والتراخيص»."],
    ["Si un contenu t'appartient et que tu souhaites son retrait, écris-nous : il sera retiré pendant l'examen de ta demande.",
      "If any content belongs to you and you want it removed, write to us: it will be taken down while your request is examined.",
      "如果某项内容属于你并希望撤下，请写信给我们：在审核你的请求期间，该内容会先行撤下。",
      "إذا كان محتوى ما ملكًا لك وترغب في سحبه فراسلنا: سيُسحب أثناء دراسة طلبك."],
    ["Qui répond de tes données", "Who is responsible for your data", "谁对你的数据负责", "المسؤول عن بياناتك"],
    ["Ce qui touche à ta foi et à ta santé", "What concerns your faith and your health", "涉及你的信仰与健康的信息", "ما يتعلق بإيمانك وصحتك"],
    ["Se servir de NÛR peut révéler une conviction religieuse, et la page « Ma pause » touche à la santé. Ces informations restent sur ton appareil, sauf si tu les exportes ou les transfères toi-même.",
      "Using NÛR may reveal a religious belief, and the “My pause” page concerns health. This information stays on your device, unless you export or transfer it yourself.",
      "使用 NÛR 可能透露宗教信仰，“我的暂停”页面涉及健康。除非你自己导出或转移，这些信息只保存在你的设备上。",
      "قد يكشف استعمال NÛR عن معتقد ديني، وصفحة «توقّفي» تتعلق بالصحة. تبقى هذه المعلومات على جهازك، ما لم تُصدَّر أو تُنقل بيدك."],
    ["Les services cités plus haut peuvent voir que la demande vient de NÛR.", "The services listed above can see that the request comes from NÛR.", "上述服务可以看到请求来自 NÛR。", "يمكن للخدمات المذكورة أعلاه أن ترى أن الطلب صادر عن NÛR."],
    ["Les enfants", "Children", "儿童", "الأطفال"],
    ["Un profil enfant est créé par un parent, sur l'appareil du parent. NÛR ne demande à l'enfant ni compte ni adresse, et ne reçoit rien de ce qu'il écrit.",
      "A child profile is created by a parent, on the parent's device. NÛR asks the child for no account and no address, and receives nothing the child writes.",
      "儿童档案由家长在家长的设备上创建。NÛR 不要求儿童提供账户或地址，也不会收到儿童所写的任何内容。",
      "يُنشئ أحد الوالدين ملف الطفل على جهازه. لا يطلب NÛR من الطفل حسابًا ولا عنوانًا، ولا يصله شيء مما يكتبه."],
    ["Combien de temps", "How long", "保存多久", "مدة الحفظ"],
    ["Tes données restent sur ton appareil jusqu'à ce que tu les effaces, ou que ton navigateur le fasse. L'hébergeur et les services cités gardent leurs journaux techniques selon leurs propres durées.",
      "Your data stays on your device until you erase it, or your browser does. The hosting provider and the services listed keep their technical logs for their own periods.",
      "你的数据会一直保存在设备上，直到你或你的浏览器将其删除。托管服务商和上述服务按各自的期限保存技术日志。",
      "تبقى بياناتك على جهازك إلى أن تُمحى بيدك أو يمحوها متصفحك. وتحتفظ شركة الاستضافة والخدمات المذكورة بسجلاتها التقنية وفق مددها الخاصة."],
    ["Faire valoir tes droits", "Exercising your rights", "行使你的权利", "ممارسة حقوقك"],
    ["Tu peux demander l'accès à tes données, leur correction ou leur effacement en écrivant à l'adresse ci-dessus. NÛR ne peut pas lire ce qui se trouve sur ton appareil : c'est toi qui l'exportes ou l'effaces.",
      "You can ask to access, correct or erase your data by writing to the address above. NÛR cannot read what is on your device: you are the one who exports or erases it.",
      "你可以写信到上述地址，要求查阅、更正或删除你的数据。NÛR 无法读取你设备上的内容：导出或删除由你自己操作。",
      "يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو محوها بمراسلة العنوان أعلاه. لا يستطيع NÛR قراءة ما على جهازك: تصديره أو محوه بيدك وحدك."],
    ["Tu peux aussi adresser une réclamation à la CNIL.", "You can also lodge a complaint with the CNIL, the French data protection authority.", "你也可以向法国数据保护机构 CNIL 投诉。", "يمكنك أيضًا تقديم شكوى إلى الهيئة الفرنسية لحماية البيانات (CNIL)."]
  ].forEach(function (r) { T.en[r[0]] = r[1]; T.zh[r[0]] = r[2]; T.ar[r[0]] = r[3]; });
  root.NurMentions = { lire: lire, page: page, donnees: donnees, mail: mail, TEXTES: T };
})(window);
