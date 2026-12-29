/* NÛR — transfert de la progression d'une adresse à une autre (v2.12).
   Le stockage du navigateur est propre à chaque adresse : la progression voyage donc avec l'utilisateur, dans la partie
   du lien placée après le « # », que le navigateur n'envoie jamais au serveur.
   Ce qui arrive est tenu pour non fiable : tout est relu, filtré et borné avant d'entrer dans l'application. */
(function () {
  "use strict";
  var MAX = 6e7, MAXLINK = 2e5, SKEY = "nur:transfert";
  var OLD = /\.github\.io$/i.test(location.hostname), COPIE = !!window.__NUR_COPIE;
  var HOME = OLD || COPIE ? "https://nur-app.org/" : location.origin + location.pathname.replace(/[^\/]*$/, "");

  /* ------------------------------------------------------------ codage */
  function b64(u8) {
    var s = ""; for (var i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64(t) {
    var s = atob(t.replace(/-/g, "+").replace(/_/g, "/")), u = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  /* lit un flux en refusant de dépasser MAX octets (un code piégé ne peut pas saturer la mémoire) */
  function drain(stream) {
    var rd = stream.getReader(), parts = [], n = 0;
    return (function next() {
      return rd.read().then(function (r) {
        if (r.done) { var out = new Uint8Array(n), o = 0; parts.forEach(function (p) { out.set(p, o); o += p.length; }); return out; }
        n += r.value.length; if (n > MAX) { rd.cancel().catch(function () {}); throw new Error("trop volumineux"); }
        parts.push(r.value); return next();
      });
    })();
  }
  function encode(store) {
    var raw = new TextEncoder().encode(JSON.stringify({ nur: 1, store: store }));
    if (typeof CompressionStream !== "function") return Promise.resolve("j." + b64(raw));
    return drain(new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"))).then(function (z) { return "g." + b64(z); });
  }
  /* accepte le lien complet, le code seul ou le contenu d'un fichier de sauvegarde NÛR */
  function decode(text) {
    return Promise.resolve().then(function () {
      text = String(text || "").trim();
      if (!text || text.length > MAX) throw new Error("vide ou trop volumineux");
      if (text.charAt(0) === "{") return text;
      var code = text.slice(text.lastIndexOf("#") + 1).replace(/\s+/g, ""), m = /^([gj])\.([\w-]+)$/.exec(code);
      if (!m) throw new Error("code illisible");
      var u = unb64(m[2]);
      if (m[1] === "j") return new TextDecoder().decode(u);
      if (typeof DecompressionStream !== "function") throw new Error("navigateur trop ancien");
      return drain(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).then(function (r) { return new TextDecoder().decode(r); });
    }).then(function (json) { var j = JSON.parse(json); if (!j || !isObj(j.store)) throw new Error("contenu inconnu"); return j.store; });
  }

  /* ------------------------------------------------------------ filtrage */
  var BAD = /[<>"'`&\\]/, FREE = { text: 1, name: 1, imam: 1 }, FREEROOT = { gratitudes: 1, intentions: 1, carnet: 1 };
  function isObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
  /* copie de valeurs simples : les textes libres (affichés échappés par l'application) sont gardés tels quels,
     toute autre chaîne ou clé contenant un caractère de balisage est écartée */
  function copy(v, depth, free) {
    if (v === null || typeof v === "boolean") return v;
    if (typeof v === "number") return isFinite(v) ? v : undefined;
    if (typeof v === "string") return free ? v.slice(0, 20000) : (v.length <= 64 && !BAD.test(v) ? v : undefined);
    if (typeof v !== "object" || depth > 6) return undefined;
    if (Array.isArray(v)) return v.slice(0, 2e5).map(function (x) { return copy(x, depth + 1, free); }).filter(function (x) { return x !== undefined; });
    var o = {};
    Object.keys(v).slice(0, 5e4).forEach(function (k) {
      if (k.length > 64 || BAD.test(k) || k === "__proto__" || k === "constructor" || k === "prototype") return;
      var c = copy(v[k], depth + 1, free || FREE[k] === 1); if (c !== undefined) o[k] = c;
    });
    return o;
  }
  function kind(x) { return x === null ? "null" : Array.isArray(x) ? "array" : typeof x; }
  function keep(o, test) { Object.keys(o).forEach(function (k) { if (!test(o[k])) delete o[k]; }); }
  function cleanLoc(l) {
    if (!isObj(l) || typeof l.lat !== "number" || typeof l.lng !== "number" || Math.abs(l.lat) > 90 || Math.abs(l.lng) > 180 || typeof l.name !== "string" || typeof l.tz !== "string") return null;
    try { new Intl.DateTimeFormat("fr", { timeZone: l.tz }); } catch (e) { return null; }
    if (typeof l.acc !== "number") delete l.acc;
    l.name = l.name.slice(0, 120); return l;
  }
  function cleanData(d, def) {
    var o = {};
    Object.keys(d).forEach(function (k) { var one = {}; one[k] = d[k]; var c = copy(one, 0, FREEROOT[k] === 1); if (c[k] !== undefined) o[k] = c[k]; });
    function match(t, r) { Object.keys(r).forEach(function (k) { if (r[k] !== null && t[k] !== undefined && kind(t[k]) !== kind(r[k])) delete t[k]; }); }
    var stars = Array.isArray(o.stars) ? o.stars.filter(function (x) { return typeof x === "string"; }) : null;
    match(o, def); if (stars) o.stars = stars;
    ["tidj", "pts", "khatm", "parcours"].forEach(function (k) { if (o[k]) match(o[k], def[k]); });
    ["rev", "jeux", "conv", "jeune", "femme", "zakat", "dhk", "kidDay", "chemin"].forEach(function (k) { if (o[k] !== undefined && !isObj(o[k])) delete o[k]; });
    if (o.jeune && !isObj(o.jeune.r)) o.jeune.r = {};
    if (o.dhk && !isObj(o.dhk.c)) delete o.dhk;
    if (o.femme && !Array.isArray(o.femme.hist)) o.femme.hist = [];
    if (o.femme) o.femme.hist = o.femme.hist.filter(function (h) { return isObj(h) && typeof h.d1 === "string" && typeof h.d2 === "string"; });
    if (o.last !== undefined && !(isObj(o.last) && typeof o.last.s === "number" && typeof o.last.a === "number")) o.last = null;
    if (o.days) keep(o.days, function (x) { if (!isObj(x)) return false; if (!isObj(x.f)) x.f = {}; if (!isObj(x.pr)) x.pr = {}; if (typeof x.p !== "number") x.p = 0; return true; });
    if (o.hifz) keep(o.hifz, Array.isArray);
    if (o.khatm && o.khatm.read) keep(o.khatm.read, Array.isArray);
    if (o.khatm && typeof o.khatm.since !== "string") o.khatm.since = null;
    if (o.parcours && typeof o.parcours.opened !== "string") o.parcours.opened = null;
    if (o.parcours && o.parcours.declared) keep(o.parcours.declared, function (x) { return isObj(x) && typeof x.date === "string"; });
    if (o.rev) keep(o.rev, function (x) { return isObj(x) && typeof x.d === "string"; });
    if (o.bookmarks) o.bookmarks = o.bookmarks.filter(function (x) { return /^\d+:\d+$/.test(x); });
    if (o.reperes !== undefined) o.reperes = Array.isArray(o.reperes) ? o.reperes.filter(function (x) { return isObj(x) && typeof x.n === "string" && x.n && x.s >= 1 && x.s <= 114 && x.a >= 1 && x.a <= 286 && x.s % 1 === 0 && x.a % 1 === 0; }).slice(0, 12) : [];
    if (o.revJ !== undefined && !(isObj(o.revJ) && typeof o.revJ.d === "string" && typeof o.revJ.n === "number")) delete o.revJ;
    if (o.journal) o.journal = o.journal.filter(isObj);
    if (o.carnet !== undefined) o.carnet = Array.isArray(o.carnet) ? o.carnet.filter(function (c) { return isObj(c) && /^c[a-z0-9]{1,20}$/.test(c.id) && /^\d{4}-\d\d-\d\d$/.test(c.d) && ["pour", "de", "inv", "mots"].every(function (k) { return typeof c[k] === "string"; }) && ["s", "a"].every(function (k) { return typeof c[k] === "number" && c[k] >= 0 && c[k] <= 286 && c[k] % 1 === 0; }) && c.s <= 114; }) : [];
    if (o.tidj && o.tidj.items) o.tidj.items = o.tidj.items.filter(isObj);
    if (o.tidj && o.tidj.log) keep(o.tidj.log, isObj);
    var s = o.settings;
    if (s) {
      match(s, def.settings); s.loc = cleanLoc(s.loc); s.pin = null; s.notif = false;
      ["alerts", "rappels"].forEach(function (k) { if (s[k] !== undefined && !isObj(s[k])) delete s[k]; });
      var mw = d.settings.mawaqit; delete s.mawaqit;
      if (typeof mw === "string" && mw.length < 500 && /^https:\/\/([\w-]+\.)*mawaqit\.net(\/[^\s<>"'`\\]*)?$/.test(mw)) s.mawaqit = mw;
      if (["fr", "en-US", "en-GB", "zh", "ar"].indexOf(s.lang) < 0) delete s.lang;
    }
    return o;
  }
  /* rend un magasin sûr, ou null s'il ne contient aucun profil exploitable ; def : fabrique des valeurs par défaut */
  function clean(st, def, types) {
    if (!isObj(st) || !Array.isArray(st.profiles) || !isObj(st.data)) return null;
    var out = { profiles: [], data: {}, active: null, pin: null, lang: null };
    st.profiles.slice(0, 5).forEach(function (p) {
      if (!isObj(p) || typeof p.id !== "string" || !/^p[a-z0-9]{1,20}$/.test(p.id) || out.data[p.id] || !Object.prototype.hasOwnProperty.call(st.data, p.id) || !isObj(st.data[p.id])) return;
      var type = Object.prototype.hasOwnProperty.call(types, p.type) ? p.type : "adulte";
      out.profiles.push({ id: p.id, nom: typeof p.nom === "string" ? p.nom.slice(0, 24) : "", type: type, age: typeof p.age === "number" && p.age > 0 && p.age < 130 ? Math.round(p.age) : null, cree: typeof p.cree === "number" && isFinite(p.cree) ? p.cree : 0, ageLe: typeof p.ageLe === "number" && isFinite(p.ageLe) ? p.ageLe : undefined });
      out.data[p.id] = cleanData(st.data[p.id], def());
    });
    if (!out.profiles.length) return null;
    out.active = out.data[st.active] ? st.active : out.profiles[0].id;
    if (typeof st.pin === "string" && /^([0-9a-f]{64}|b64:[\w+\/=]{4,40})$/.test(st.pin)) out.pin = st.pin;
    if (["fr", "en-US", "en-GB", "zh", "ar"].indexOf(st.lang) >= 0) out.lang = st.lang;
    return out;
  }

  /* ------------------------------------------------------------ réunion : rien de ce qui est déjà sur l'appareil n'est remplacé */
  function merge(cur, inc, max) {
    var st = JSON.parse(JSON.stringify(cur)), ids = {}, seen = {}, added = 0, active = null;
    st.profiles.forEach(function (p) { ids[p.id] = 1; seen[p.id + "/" + p.cree] = p.id; });
    var fresh = inc.profiles.filter(function (p) { return !seen[p.id + "/" + p.cree]; });
    if (!fresh.length) return { state: "same", store: cur };
    if (st.profiles.length + fresh.length > max) return { state: "full", store: cur, room: Math.max(0, max - st.profiles.length) };
    fresh.forEach(function (p) {
      var id = p.id, n = 0; while (ids[id]) id = p.id.slice(0, 16) + "x" + (++n);
      ids[id] = 1; st.data[id] = inc.data[p.id]; added++;
      st.profiles.push({ id: id, nom: p.nom, type: p.type, age: p.age, cree: p.cree, ageLe: p.ageLe });
      if (p.id === inc.active || !active) active = id;
    });
    /* un code parental venu d'un lien ne s'impose jamais à un appareil déjà utilisé : il pourrait en fermer les réglages à son propriétaire */
    st.active = active; st.pin = st.pin || (cur.profiles.length ? null : inc.pin) || null; st.lang = st.lang || inc.lang || undefined; st.onboarded = true;
    return { state: "ok", store: st, added: added };
  }

  /* ------------------------------------------------------------ la nouvelle adresse est-elle prête à recevoir ?
     L'image n'existe que dans les versions qui savent recevoir : tant qu'elle manque, l'ancienne adresse ne propose rien. */
  var probe = null;
  function ready() {
    if (!OLD) return Promise.resolve(false);
    if (!probe) probe = new Promise(function (res) {
      var im = new Image(); im.onload = function () { res(im.naturalWidth > 0); }; im.onerror = function () { probe = null; res(false); };
      im.src = HOME + "img/transfert.svg";
    });
    return probe;
  }

  window.NurTransfert = {
    old: OLD, home: HOME, maxLink: MAXLINK, encode: encode, decode: decode, clean: clean, merge: merge, ready: ready,
    link: function (code) { return HOME + "passage.html#" + code; },
    put: function (t) { sessionStorage.setItem(SKEY, t); },
    get: function () { try { return sessionStorage.getItem(SKEY); } catch (e) { return null; } },
    drop: function () { try { sessionStorage.removeItem(SKEY); } catch (e) {} }
  };
})();
