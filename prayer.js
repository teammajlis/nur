/* NÛR — calcul astronomique des heures de prière et de la qibla.
 * Algorithme classique de position solaire (équation du temps, déclinaison),
 * angles de crépuscule paramétrables, ajustement des hautes latitudes (portion de nuit).
 * Module sans dépendance, utilisable dans le navigateur et sous Node.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NurPrayer = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var sin = function (d) { return Math.sin(d * D2R); };
  var cos = function (d) { return Math.cos(d * D2R); };
  var tan = function (d) { return Math.tan(d * D2R); };
  var asin = function (x) { return Math.asin(x) * R2D; };
  var acos = function (x) { return Math.acos(x) * R2D; };
  var atan2 = function (y, x) { return Math.atan2(y, x) * R2D; };
  var arccot = function (x) { return Math.atan(1 / x) * R2D; };
  var fix = function (a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
  var fixAngle = function (a) { return fix(a, 360); };
  var fixHour = function (a) { return fix(a, 24); };

  /* Méthodes de calcul : angles du soleil sous l'horizon (Fajr, Ichâ').
   * ishaMin : si défini, Ichâ' = Maghrib + ishaMin minutes.
   * plus (v2.24.7) : minutes ajoutées au Dhuhr et au Maghrib. L'horaire publié au Maroc les place cinq minutes après le calcul
   * (relevé sur Casablanca et Marrakech en décembre 2026, à une minute près). */
  var METHODS = {
    MWL:    { name: "Ligue islamique mondiale (Fajr 18°, Ichâ' 17°)", fajr: 18, isha: 17 },
    UOIF:   { name: "UOIF / France (Fajr 12°, Ichâ' 12°)", fajr: 12, isha: 12 },
    EGYPT:  { name: "Autorité égyptienne (Fajr 19,5°, Ichâ' 17,5°)", fajr: 19.5, isha: 17.5 },
    MAKKAH: { name: "Oumm al-Qourâ, La Mecque (Fajr 18,5°, Ichâ' 90 min après le Maghrib)", fajr: 18.5, ishaMin: 90 },
    MAROC:  { name: "Maroc, ministère des Habous (Fajr 19°, Ichâ' 17°)", fajr: 19, isha: 17, plus: 5 },
    ISNA:   { name: "ISNA (Fajr 15°, Ichâ' 15°)", fajr: 15, isha: 15 },
    KARACHI:{ name: "Karachi (Fajr 18°, Ichâ' 18°)", fajr: 18, isha: 18 },
    CUSTOM: { name: "Personnalisée", fajr: 18, isha: 17 }
  };

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPosition(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D);
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * sin(g) + 0.020 * sin(2 * g));
    var e = 23.439 - 0.00000036 * D;
    var RA = fixHour(atan2(cos(e) * sin(L), cos(L)) / 15);
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA };
  }

  /* Calcule les heures (en heures UTC décimales) pour la date civile (y, m, d) à (lat, lng).
   * params : { fajr, isha, ishaMin, asrFactor (1 = standard / malikite), elevation, dhuhrMin, maghribMin } */
  function timesUTC(y, m, d, lat, lng, p) {
    p = p || {};
    var asrFactor = p.asrFactor || 1;
    var jd = julian(y, m, d) - lng / (15 * 24);
    var horizon = 0.833 + 0.0347 * Math.sqrt(Math.max(0, p.elevation || 0));

    function midDay(t) { return fixHour(12 - sunPosition(jd + t).eqt); }
    function angleTime(angle, t, ccw) {
      var decl = sunPosition(jd + t).decl;
      var x = (-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat));
      if (x < -1 || x > 1) return NaN;
      return midDay(t) + (ccw ? -1 : 1) * acos(x) / 15;
    }
    function asrTime(factor, t) {
      var decl = sunPosition(jd + t).decl;
      var angle = -arccot(factor + tan(Math.abs(lat - decl)));
      return angleTime(angle, t, false);
    }

    var h = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, maghrib: 18, isha: 18 };
    for (var it = 0; it < 2; it++) {
      var t = {};
      for (var k in h) t[k] = h[k] / 24;
      h = {
        fajr: angleTime(p.fajr, t.fajr, true),
        sunrise: angleTime(horizon, t.sunrise, true),
        dhuhr: midDay(t.dhuhr),
        asr: asrTime(asrFactor, t.asr),
        sunset: angleTime(horizon, t.sunset, false),
        maghrib: angleTime(p.maghribAngle != null ? p.maghribAngle : horizon, t.maghrib, false),
        isha: angleTime(p.isha != null ? p.isha : 17, t.isha, false)
      };
    }
    // Hautes latitudes : portion de nuit basée sur l'angle (si l'angle n'est jamais atteint).
    var night = fixHour(h.sunrise - h.sunset);
    function portion(angle) { return angle / 60; }
    // Repli uniquement si l'angle choisi n'est jamais atteint (nuits blanches d'été).
    var fb = isNaN(h.fajr);
    var flags = { fajrAdjusted: false, ishaAdjusted: false };
    if (!isNaN(night) && fb) { h.fajr = h.sunrise - portion(p.fajr) * night; flags.fajrAdjusted = true; }
    if (p.ishaMin) {
      h.isha = h.maghrib + p.ishaMin / 60;
    } else {
      var ib = isNaN(h.isha);
      if (!isNaN(night) && ib) { h.isha = h.sunset + portion(p.isha) * night; flags.ishaAdjusted = true; }
    }
    // Conversion en heures UTC.
    var tz0 = -lng / 15;
    var out = {};
    for (var key in h) out[key] = h[key] + tz0;           // UTC
    out.dhuhr += (p.dhuhrMin || 0) / 60;
    out.maghrib += (p.maghribMin || 0) / 60;
    out.flags = flags;
    return out;
  }

  /* Heure -> horodatage (ms) pour la date civile donnée. */
  function toTimestamps(y, m, d, utcHours, offsetsMin) {
    var base = Date.UTC(y, m - 1, d);
    var out = {};
    ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"].forEach(function (k) {
      var v = utcHours[k];
      if (isNaN(v)) { out[k] = NaN; return; }
      var min = Math.round(v * 60) + ((offsetsMin && offsetsMin[k]) || 0);
      out[k] = base + min * 60000;
    });
    out.flags = utcHours.flags;
    return out;
  }

  /* Paramètres de calcul à partir des réglages. */
  function paramsFrom(settings) {
    var m = METHODS[settings.method] || METHODS.MWL;
    var p = { fajr: m.fajr, isha: m.isha, ishaMin: m.ishaMin, asrFactor: 1, dhuhrMin: settings.dhuhrMin || 0, elevation: settings.elevation || 0 };
    if (settings.method === "CUSTOM") { p.fajr = settings.customFajr; p.isha = settings.customIsha; p.ishaMin = null; }
    else if (m.plus) { p.dhuhrMin += m.plus; p.maghribMin = m.plus; }
    return p;
  }

  /* Prières d'une date civile, en horodatages. */
  function compute(y, m, d, lat, lng, settings) {
    var p = paramsFrom(settings || {});
    var u = timesUTC(y, m, d, lat, lng, p);
    return toTimestamps(y, m, d, u, (settings && settings.offsets) || {});
  }

  /* Direction de la qibla (degrés depuis le nord vrai) et distance (km) vers la Kaaba. */
  var KAABA = { lat: 21.422487, lng: 39.826206 };
  function qibla(lat, lng) {
    var dl = (KAABA.lng - lng) * D2R, f1 = lat * D2R, f2 = KAABA.lat * D2R;
    var y = Math.sin(dl) * Math.cos(f2);
    var x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    var bearing = (Math.atan2(y, x) * R2D + 360) % 360;
    var a = Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
    var dist = 2 * 6371 * Math.asin(Math.sqrt(a));
    return { bearing: bearing, distanceKm: dist };
  }

  /* v2.24.0 : une boussole de téléphone indique le nord magnétique, la qibla se compte depuis le nord vrai. L'écart (la déclinaison) dépasse 15° à La Réunion,
     à Madagascar ou à Montréal. Modèle magnétique mondial WMM 2025 (NOAA et British Geological Survey, domaine public) : coefficients g, h et leur variation annuelle.
     Un nouveau modèle paraît tous les cinq ans ; au-delà de 2035 la variation n'est plus prolongée. */
  var WMM = [-29351.8,0,12,0,-1410.8,4545.4,9.7,-21.5,-2556.6,0,-11.6,0,2951.1,-3133.6,-5.2,-27.7,1649.3,-815.1,-8,-12.1,1361,0,-1.3,0,-2404.1,-56.6,-4.2,4,1243.8,237.5,.4,-.3,453.6,-549.5,-15.6,-4.1,895,0,-1.6,0,799.5,278.6,-2.4,-1.1,55.7,-133.9,-6,4.1,-281.1,212,5.6,1.6,12.1,-375.6,-7,-4.4,-233.2,0,.6,0,368.9,45.4,1.4,-.5,187.2,220.2,0,2.2,-138.7,-122.9,.6,.4,-142,43,2.2,1.7,20.9,106.1,.9,1.9,64.4,0,-.2,0,63.8,-18.4,-.4,.3,76.9,16.8,.9,-1.6,-115.7,48.8,1.2,-.4,-40.9,-59.8,-.9,.9,14.9,10.9,.3,.7,-60.7,72.7,.9,.9,79.5,0,-0,0,-77,-48.9,-.1,.6,-8.8,-14.4,-.1,.5,59.3,-1,.5,-.8,15.8,23.4,-.1,0,2.5,-7.4,-.8,-1,-11.1,-25.1,-.8,.6,14.2,-2.3,.8,-.2,23.2,0,-.1,0,10.8,7.1,.2,-.2,-17.5,-12.6,0,.5,2,11.4,.5,-.4,-21.7,-9.7,-.1,.4,16.9,12.7,.3,-.5,15,.7,.2,-.6,-16.8,-5.2,-0,.3,.9,3.9,.2,.2,4.6,0,-0,0,7.8,-24.8,-.1,-.3,3,12.2,.1,.3,-.2,8.3,.3,-.3,-2.5,-3.3,-.3,.3,-13.1,-5.2,0,.2,2.4,7.2,.3,-.1,8.6,-.6,-.1,-.2,-8.7,.8,.1,.4,-12.9,10,-.1,.1,-1.3,0,.1,0,-6.4,3.3,0,0,.2,0,.1,-0,2,2.4,.1,-.2,-1,5.3,-0,.1,-.6,-9.1,-.3,-.1,-.9,.4,0,.1,1.5,-4.2,-.1,0,.9,-3.8,-.1,-.1,-2.7,.9,-0,.2,-3.9,-9.1,-0,-0,2.9,0,0,0,-1.5,0,-0,-0,-2.5,2.9,0,.1,2.4,-.6,0,-0,-.6,.2,0,.1,-.1,.5,-.1,-0,-.6,-.3,0,-0,-.1,-1.2,-0,.1,1.1,-1.7,-.1,-0,-1,-2.9,-.1,0,-.2,-1.8,-.1,0,2.6,-2.3,-.1,0,-2,0,0,0,-.2,-1.3,0,-0,.3,.7,-0,0,1.2,1,-0,-.1,-1.3,-1.4,-0,.1,.6,-0,-0,-0,.6,.6,.1,-0,.5,-.1,-0,-0,-.1,.8,0,0,-.4,.1,0,-0,-.2,-1,-.1,-0,-1.3,.1,-0,0,-.7,.2,-.1,-.1];
  function declinaison(lat, lng, t) {
    var an = Math.min(2035, Math.max(2020, 1970 + (t === undefined ? Date.now() : t) / 31556952e3)) - 2025;
    var a = 6378.137, e2 = 0.00669437999014, f = Math.max(-89.9, Math.min(89.9, lat)) * D2R, l = lng * D2R;
    var N = a / Math.sqrt(1 - e2 * Math.sin(f) * Math.sin(f)), px = N * Math.cos(f), pz = N * (1 - e2) * Math.sin(f), r = Math.sqrt(px * px + pz * pz), g = Math.asin(pz / r); // latitude géocentrique
    var s = Math.sin(g), c = Math.cos(g), P = [[1]], dP = [[0]], X = 0, Y = 0, Z = 0, i = 0, n, m;
    for (n = 1; n <= 12; n++) {
      P[n] = []; dP[n] = [];
      for (m = 0; m <= n; m++) { // fonctions de Legendre (quasi-normalisation de Schmidt) et dérivées selon la latitude
        if (m === n) { var k = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n)); P[n][m] = k * c * P[n - 1][m - 1]; dP[n][m] = k * (c * dP[n - 1][m - 1] - s * P[n - 1][m - 1]); }
        else { var q = Math.sqrt(n * n - m * m), u = (2 * n - 1) / q, w = n - 1 > m ? Math.sqrt((n - 1) * (n - 1) - m * m) / q : 0; P[n][m] = u * s * P[n - 1][m] - (w ? w * P[n - 2][m] : 0); dP[n][m] = u * (s * dP[n - 1][m] + c * P[n - 1][m]) - (w ? w * dP[n - 2][m] : 0); }
        var G = WMM[i] + an * WMM[i + 2], H = WMM[i + 1] + an * WMM[i + 3], R = Math.pow(6371.2 / r, n + 2), C = Math.cos(m * l), S = Math.sin(m * l); i += 4;
        X -= R * (G * C + H * S) * dP[n][m]; Y += R * m * (G * S - H * C) * P[n][m] / c; Z -= R * (n + 1) * (G * C + H * S) * P[n][m];
      }
    }
    return Math.atan2(Y, X * Math.cos(g - f) - Z * Math.sin(g - f)) * R2D;
  }

  return { METHODS: METHODS, compute: compute, timesUTC: timesUTC, toTimestamps: toTimestamps, paramsFrom: paramsFrom, qibla: qibla, declinaison: declinaison, julian: julian, sunPosition: sunPosition };
});
