/* NÛR — la mémoire longue (v2.25). Un navigateur réserve environ cinq millions de caractères aux données d'un site. Une personne qui écrit chaque jour
   les atteindrait après quelques dizaines d'années, et chaque geste deviendrait lent bien avant. Au-delà de LIM caractères, les entrées les plus anciennes
   (gratitudes, journal, étoiles) sont compressées à part, sous « nur:v2:anciens:<numéro> » ; l'enregistrement courant ne garde que les récentes.
   En mémoire, rien ne change : l'application, la sauvegarde et le transfert voient toujours les listes entières.
   Ordre d'écriture : la nouvelle archive, puis relecture et comparaison, puis l'enregistrement qui la désigne, puis seulement le retrait de l'ancienne. */
window.NurGarde = function (cle, LIM) {
  "use strict";
  var PRE = cle + ":anciens:", LISTES = ["gratitudes", "journal", "stars"], RECENT = 300, PERDU = null, A = null; // A : { id, p: { profil: { liste: [entrées archivées] } } }
  LIM = LIM || 9e5;

  /* compression LZW sur les octets UTF-8 ; 15 bits par caractère, à partir de U+0020 : jamais de demi-caractère isolé */
  function serrer(t) {
    var B = new TextEncoder().encode(t), D = new Map(), n = 257, l = 9, out = [], a = 0, b = 0, w = -1, i, k, c;
    function ecrit(v) { for (var j = l - 1; j >= 0; j--) { a = a << 1 | (v >> j & 1); if (++b === 15) { out.push(a + 32); a = b = 0; } } }
    for (i = 0; i < B.length; i++) {
      c = B[i]; if (w < 0) { w = c; continue; }
      k = w * 256 + c; if (D.has(k)) { w = D.get(k); continue; }
      ecrit(w); D.set(k, n++); if (n > 1 << l) l++; w = c;
      if (n === 65535) { ecrit(w); w = -1; ecrit(256); D = new Map(); n = 257; l = 9; }
    }
    if (w >= 0) { ecrit(w); n++; if (n > 1 << l) l++; }
    ecrit(256); l = 1; while (b) ecrit(0);
    var s = ""; for (i = 0; i < out.length; i += 8192) s += String.fromCharCode.apply(null, out.slice(i, i + 8192));
    return B.length + ":" + s;
  }
  function ouvrir(z) {
    var p = z.indexOf(":"), N = +z.slice(0, p), O = new Uint8Array(N), o = 0, pos = p + 1, a = 0, b = 0, l = 9, n = 257, P = new Int32Array(65536), L = new Int32Array(65536), w = -1, v, d, j;
    function lit() { var r = 0; for (var q = 0; q < l; q++) { if (!b) { if (pos >= z.length) throw new Error("archive"); a = z.charCodeAt(pos++) - 32; b = 15; } r = r << 1 | (a >> --b & 1); } return r; }
    /* chaque code désigne un morceau déjà écrit : P sa place, L sa longueur */
    while (o < N) {
      v = lit(); if (v === 256) { n = 257; l = 9; w = -1; continue; }
      d = o;
      if (v < 256) O[o++] = v;
      else { if (v > n - 1 + (w >= 0 ? 1 : 0)) throw new Error("archive"); if (v < n) for (j = 0; j < L[v]; j++) O[o++] = O[P[v] + j]; else { var q0 = P[n], len = L[n]; for (j = 0; j < len; j++) O[o++] = O[q0 + j]; } }
      if (w >= 0) n++;
      P[n] = d; L[n] = o - d + 1; w = v;
      if (n + 1 > 1 << l && l < 16) l++;
    }
    return new TextDecoder().decode(O);
  }

  function cles() { var r = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(PRE) === 0) r.push(k); } return r; }
  /* au chargement : les listes redeviennent entières */
  function reunir(st) {
    A = null; if (!st || !st.anciens) return st;
    var id = st.anciens, z = null, p = null; delete st.anciens;
    try { z = localStorage.getItem(PRE + id); p = JSON.parse(ouvrir(z)); } catch (e) { p = null; }
    if (!p) { PERDU = id; return st; } // archive perdue ou abîmée : le reste s'ouvre, et l'archive n'est jamais effacée par NÛR
    Object.keys(p).forEach(function (k) { var d = st.data[k]; if (!d) return; LISTES.forEach(function (l) { if (p[k][l]) d[l] = p[k][l].concat(Array.isArray(d[l]) ? d[l] : []); }); });
    A = { id: id, p: p }; return st;
  }
  function intacte(st) {
    return Object.keys(A.p).every(function (k) { var d = st.data[k]; return !!d && LISTES.every(function (l) { var a = A.p[k][l], b = d[l], i; if (!a) return true; if (!Array.isArray(b) || b.length < a.length) return false; for (i = a.length - 1; i >= 0; i--) if (a[i] !== b[i]) return false; return true; }); });
  }
  function court(st) {
    if (!A) return JSON.stringify(st);
    var o = Object.assign({}, st, { anciens: A.id, data: {} });
    Object.keys(st.data).forEach(function (k) { var a = A.p[k], d = o.data[k] = Object.assign({}, st.data[k]); if (a) LISTES.forEach(function (l) { if (a[l]) d[l] = d[l].slice(a[l].length); }); });
    return JSON.stringify(o);
  }
  function archiver(st) {
    var p = {}, plein = false, id = Date.now().toString(36), av = A, t;
    Object.keys(st.data).forEach(function (k) { LISTES.forEach(function (l) { var x = st.data[k][l]; if (Array.isArray(x) && x.length > RECENT) { (p[k] = p[k] || {})[l] = x.slice(0, x.length - RECENT); plein = true; } }); });
    if (!plein) { A = null; return !!av; }
    if (av && av.id === id) id += "b";
    t = JSON.stringify(p);
    var z = serrer(t), vieux = null; if (ouvrir(z) !== t) return false;
    function range() { localStorage.setItem(PRE + id, z); if (localStorage.getItem(PRE + id) !== z) throw new Error("archive"); A = { id: id, p: p }; }
    try { range(); return true; }
    catch (e) {
      try { localStorage.removeItem(PRE + id); } catch (e2) {}
      /* mémoire presque pleine : l'archive ne tient pas à côté de l'ancien enregistrement ; on libère sa place, et on le remet tel quel au moindre refus */
      try { vieux = localStorage.getItem(cle); if (vieux === null) return false; localStorage.removeItem(cle); range(); localStorage.setItem(cle, court(st)); return true; }
      catch (e3) { A = av; try { localStorage.removeItem(PRE + id); if (vieux !== null) localStorage.setItem(cle, vieux); } catch (e4) {} return false; }
    }
  }
  /* rend le texte enregistré ; lève l'erreur du navigateur si la place manque vraiment */
  function ecrire(st) {
    var av = A, raw, cite = null, m;
    try { m = /"anciens":"(\w+)"/.exec(localStorage.getItem(cle) || ""); cite = m && m[1]; } catch (e0) {} // l'archive que désigne l'enregistrement en place
    /* une autre fenêtre de NÛR a pu refaire l'archive et retirer celle-ci : on la réécrit avant de s'y fier */
    if (A && (localStorage.getItem(PRE + A.id) === null || !intacte(st)) && !archiver(st)) A = null;
    raw = court(st);
    if (raw.length > LIM && archiver(st)) raw = court(st);
    try { localStorage.setItem(cle, raw); }
    catch (e) { if (!archiver(st)) { throw e; } raw = court(st); localStorage.setItem(cle, raw); }
    [av && av.id, cite].forEach(function (id) { if (id && id !== PERDU && (!A || A.id !== id)) try { localStorage.removeItem(PRE + id); } catch (e3) {} });
    return raw;
  }
  return { ecrire: ecrire, reunir: reunir, serrer: serrer, ouvrir: ouvrir, cles: cles };
};
