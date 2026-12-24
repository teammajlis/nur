/* NÛR — porte d'entrée du transfert : retire aussitôt la progression de l'adresse, la garde pour cet onglet,
   attend que l'application installée ici soit à jour, puis l'ouvre. */
(function () {
  "use strict";
  var T = window.NurTransfert, code = location.hash.slice(1), l = (navigator.language || "fr").toLowerCase().slice(0, 2);
  var M = { fr: ["Ta progression arrive…", "Ce navigateur ne permet pas le transfert. Ouvrir NÛR"], en: ["Your progress is on its way…", "This browser does not allow the transfer. Open NÛR"], zh: ["你的进度正在传来…", "此浏览器不支持转移。打开 NÛR"], ar: ["تقدّمك في الطريق…", "لا يسمح هذا المتصفّح بالنقل. افتح NÛR"] }[l] || null;
  var msg = document.getElementById("msg");
  if (M) { document.documentElement.lang = l; document.documentElement.dir = l === "ar" ? "rtl" : "ltr"; } else M = ["Ta progression arrive…", "Ce navigateur ne permet pas le transfert. Ouvrir NÛR"];
  msg.textContent = M[0];
  try { history.replaceState(null, "", location.pathname); if (code) T.put(code); }
  catch (e) { var a = document.createElement("a"); a.href = "./"; a.textContent = M[1]; msg.textContent = ""; msg.appendChild(a); return; }
  var gone = false;
  function go() { if (gone) return; gone = true; location.replace("./#/transfert"); }
  setTimeout(go, 20000);
  if (!("serviceWorker" in navigator)) return go();
  navigator.serviceWorker.getRegistration().then(function (reg) {
    if (!reg) return go();
    return reg.update().then(function () {
      var w = reg.installing || reg.waiting; if (!w) return go();
      w.addEventListener("statechange", function () { if (w.state === "activated" || w.state === "redundant") go(); });
      if (w.state === "activated") go();
    });
  }).catch(go);
})();
