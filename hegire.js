/* NÛR — calendrier hégirien Umm al-Qurâ, table des années 1400 à 1500 (1979 à 2077).
   Source : longueurs de mois du calendrier Umm al-Qurâ, reprises de hijridate (licence MIT), recoupées avec le calcul astronomique des lunaisons à La Mecque.
   Toute l'application passe par cette table : le calendrier « islamic-umalqura » des navigateurs se trompe d'un jour certains mois à partir d'août 2029.
   Une année tient en trois chiffres hexadécimaux : le bit n vaut 1 quand le mois n + 1 compte 30 jours, 0 quand il en compte 29. */
(function () {
  var AN0 = 1400, JOUR0 = 3610 /* 1er mouharram 1400 = 20 novembre 1979, en jours depuis le 1er janvier 1970 */,
    M = "d4b52aa574ae97656cb55aaaa554ad95d2da5d9db2ba4b4aa552b5575b6abd2bc4b89a9552d5adb6a6d4dc9d92aa69562ae56d36ab55aaa94d49d95d2ba5b55aad55a9a92e26e55dada6d46a554ba9754eaae5acba9d92b2564bcab55ab556d2ea5e4aa9552daad36c7596d269552da5b4ba9ba3b4b69b52aa64b696d2ec6d9eb2d54d2aa564ae96dd6ab54b29a9352ba57536ab56aae93", D = [JOUR0];
  for (var a = 0; a < M.length / 3; a++) for (var m = 0, b = parseInt(M.substr(a * 3, 3), 16); m < 12; m++) D.push(D[D.length - 1] + 29 + (b >> m & 1));
  /* t : instant en millisecondes, lu en jour UTC. Rend { y, m, d }, ou null hors de la table. */
  window.NurHegire = function (t) {
    var j = Math.floor(t / 864e5), i = Math.floor((j - JOUR0) / 29.53059);
    if (j < JOUR0 || j >= D[D.length - 1]) return null;
    i = Math.min(i, D.length - 2); while (D[i] > j) i--; while (D[i + 1] <= j) i++;
    return { y: AN0 + Math.floor(i / 12), m: i % 12 + 1, d: j - D[i] + 1 };
  };
})();
