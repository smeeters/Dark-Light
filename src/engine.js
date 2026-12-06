/*
 * Moteur Dark → Light (OKLCH). Fonctions pures, sans dépendance.
 * Module partagé : importé par l'interface (src/main.js) et par les tests.
 */
var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

// ---------- Parsing / formatage ----------

function parseColor(input) {
  if (typeof input !== 'string') return null;
  var s = input.trim().toLowerCase();
  var m;
  if ((m = /^#([0-9a-f]{3,8})$/.exec(s))) {
    var h = m[1];
    if (h.length === 3 || h.length === 4) {
      h = h.split('').map(function (c) { return c + c; }).join('');
    }
    if (h.length !== 6 && h.length !== 8) return null;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
    };
  }
  if ((m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(s))) {
    var a = 1;
    if (m[4] !== undefined) a = m[4].slice(-1) === '%' ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return {
      r: clamp(Math.round(+m[1]), 0, 255),
      g: clamp(Math.round(+m[2]), 0, 255),
      b: clamp(Math.round(+m[3]), 0, 255),
      a: clamp(a, 0, 1)
    };
  }
  return null;
}

function hex2(n) {
  var h = clamp(Math.round(n), 0, 255).toString(16);
  return h.length === 1 ? '0' + h : h;
}

function toHex(c) {
  var out = '#' + hex2(c.r) + hex2(c.g) + hex2(c.b);
  if (c.a !== undefined && c.a < 0.999) out += hex2(c.a * 255);
  return out;
}

// ---------- sRGB <-> OKLab / OKLCH ----------

function toLin(c) {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function fromLin(c) {
  return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
}

function rgbToOklch(c) {
  var r = toLin(c.r), g = toLin(c.g), b = toLin(c.b);
  var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  var A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  var B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  var C = Math.sqrt(A * A + B * B);
  var h = C < 1e-4 ? 0 : (Math.atan2(B, A) * 180) / Math.PI;
  return { L: L, C: C, h: h < 0 ? h + 360 : h };
}

function oklchToLinear(L, C, h) {
  var hr = (h * Math.PI) / 180;
  var A = C * Math.cos(hr), B = C * Math.sin(hr);
  var l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
  var m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
  var s = Math.pow(L - 0.0894841775 * A - 1.2914855480 * B, 3);
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
  ];
}

function inGamut(v) {
  var e = 1e-4;
  return v[0] >= -e && v[0] <= 1 + e && v[1] >= -e && v[1] <= 1 + e && v[2] >= -e && v[2] <= 1 + e;
}

// Réduit la chroma jusqu'à rester dans le gamut sRGB (la teinte et la luminosité sont conservées).
function oklchToRgb(L, C, h) {
  L = clamp(L, 0, 1);
  var v = oklchToLinear(L, C, h);
  if (!inGamut(v)) {
    var lo = 0, hi = C;
    for (var i = 0; i < 24; i++) {
      var mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear(L, mid, h))) lo = mid; else hi = mid;
    }
    v = oklchToLinear(L, lo, h);
  }
  return { r: fromLin(clamp(v[0], 0, 1)), g: fromLin(clamp(v[1], 0, 1)), b: fromLin(clamp(v[2], 0, 1)) };
}

// ---------- Contraste WCAG ----------

function luminance(c) {
  return 0.2126 * toLin(c.r) + 0.7152 * toLin(c.g) + 0.0722 * toLin(c.b);
}

// Rapport de contraste entre deux couleurs (chaînes). Null si l'une est illisible.
function contrast(a, b) {
  var ca = parseColor(a), cb = parseColor(b);
  if (!ca || !cb) return null;
  var l1 = luminance(ca), l2 = luminance(cb);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// Contraste d'un texte (éventuellement semi-transparent) posé sur un fond.
function contrastOver(fg, bg) {
  var f = parseColor(fg), b = parseColor(bg);
  if (!f || !b) return null;
  var a = f.a === undefined ? 1 : f.a;
  var mix = { r: f.r * a + b.r * (1 - a), g: f.g * a + b.g * (1 - a), b: f.b * a + b.b * (1 - a) };
  var l1 = luminance(mix), l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// ---------- Noms et chemins ----------

var STEP_RE = /^(.*?)[\s\-_.]*(\d{2,4})$/;

function parseStep(name) {
  var m = STEP_RE.exec(String(name || '').trim());
  return m ? { prefix: m[1], step: parseInt(m[2], 10) } : null;
}

function splitPath(p) {
  return String(p || '').split(/\s*\/\s*/).filter(Boolean);
}

function matchCase(src, repl) {
  if (src === src.toUpperCase() && src !== src.toLowerCase()) return repl.toUpperCase();
  if (src === src.toLowerCase()) return repl.toLowerCase();
  if (src.charAt(0) === src.charAt(0).toUpperCase()) return repl.charAt(0).toUpperCase() + repl.slice(1);
  return repl;
}

// Remplace "from" par "to" (insensible à la casse, la casse est conservée). Retourne null si "from" est absent.
function renameWord(str, from, to) {
  if (!from) return null;
  var esc = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  var re = new RegExp(esc, 'gi');
  if (!re.test(str)) return null;
  return str.replace(re, function (hit) { return matchCase(hit, to); });
}

// ---------- Conversion ----------

/*
 * items : [{ key, path?, name, hex }]
 * opts  : {
 *   mode   : 'flip' (défaut) | 'invert' | 'mirror'
 *   chroma : 0.5..1.5  (1 = inchangé)
 *   accents: 'flip' (défaut) | 'keep'   (couleurs vives gardées telles quelles)
 *   accentChroma : seuil de chroma OKLCH au-delà duquel une couleur est un « accent » (0.12)
 * }
 * Retourne { key: { hex, method } }
 */
function convertItems(items, opts) {
  opts = opts || {};
  var mode = opts.mode || 'flip';
  var chromaK = opts.chroma === undefined ? 1 : opts.chroma;
  var keepAccents = opts.accents === 'keep';
  var accentThreshold = opts.accentChroma === undefined ? 0.12 : opts.accentChroma;

  var parsed = items.map(function (it) {
    var rgb = parseColor(it.hex);
    return { it: it, rgb: rgb, lch: rgb ? rgbToOklch(rgb) : null };
  }).filter(function (p) { return p.rgb; });

  var out = {};

  // 1) Miroir d'échelle : 050 ↔ 900, 100 ↔ 800… dans chaque famille ayant ≥ 3 paliers numérotés.
  var done = {};
  if (mode === 'mirror') {
    var groups = {};
    parsed.forEach(function (p) {
      var st = parseStep(p.it.name);
      if (!st) return;
      var gk = (p.it.path || '') + '|' + st.prefix.toLowerCase();
      (groups[gk] = groups[gk] || []).push({ p: p, step: st.step });
    });
    Object.keys(groups).forEach(function (gk) {
      var g = groups[gk].sort(function (a, b) { return a.step - b.step; });
      if (g.length < 3) return;
      for (var i = 0; i < g.length; i++) {
        var src = g[g.length - 1 - i].p;
        var rgb = Object.assign({}, src.rgb, { a: g[i].p.rgb.a });
        out[g[i].p.it.key] = { hex: toHex(rgb), method: 'mirror' };
        done[g[i].p.it.key] = true;
      }
    });
  }

  // 2) Inversion de luminosité pour tout le reste.
  var rest = parsed.filter(function (p) { return !done[p.it.key]; });
  var Lmin = 1, Lmax = 0;
  rest.forEach(function (p) {
    if (p.lch.L < Lmin) Lmin = p.lch.L;
    if (p.lch.L > Lmax) Lmax = p.lch.L;
  });
  var strict = mode === 'invert';
  var narrow = Lmax - Lmin < 0.05;

  rest.forEach(function (p) {
    var lch = p.lch;
    if (keepAccents && lch.C >= accentThreshold) {
      out[p.it.key] = { hex: toHex(p.rgb), method: 'keep' };
      return;
    }
    var L2 = strict || narrow ? 1 - lch.L : Lmin + Lmax - lch.L;
    var rgb = oklchToRgb(L2, lch.C * chromaK, lch.h);
    rgb.a = p.rgb.a;
    out[p.it.key] = { hex: toHex(rgb), method: strict ? 'invert' : 'flip' };
  });

  return out;
}

// Toutes les profondeurs de chemins : "Dark/Primary/Blue" → "Dark", "Dark/Primary", "Dark/Primary/Blue"
function pathPrefixes(path) {
  var parts = splitPath(path), res = [];
  for (var i = 1; i <= parts.length; i++) res.push(parts.slice(0, i).join('/'));
  return res;
}

export { parseColor, toHex, rgbToOklch, oklchToRgb, convertItems, contrast, contrastOver, parseStep, splitPath, renameWord, pathPrefixes };
