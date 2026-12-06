/*
 * Noir c'est noir / Black Is Black — logique des tokens (pure, sans accès à Penpot ni au DOM).
 * Un « mode » est un set de tokens (ex. « Dark », « Light »). Les alias {nom} sont résolus
 * dans le set du mode, puis dans les autres sets (hors set de l'autre mode), le dernier gagnant.
 * Les erreurs sont des CODES { code, vars } : l'interface les traduit (i18n.js).
 */
import * as E from './engine.js';

var ALIAS = /^\{\s*([^{}]+?)\s*\}$/;

function isAlias(v) { return ALIAS.test(String(v == null ? '' : v).trim()); }
function aliasTarget(v) { var m = ALIAS.exec(String(v == null ? '' : v).trim()); return m ? m[1] : null; }
function natural(a, b) { return a.localeCompare(b, 'fr', { numeric: true, sensitivity: 'base' }); }
function dict() { return Object.create(null); }

// sets : [{ name, tokens: [{ name, value }] }]
function makeResolver(sets, modeName, otherName) {
  var own = dict(), shared = dict();
  sets.forEach(function (s) {
    s.tokens.forEach(function (t) {
      if (s.name === modeName) own[t.name] = t.value;
      else if (s.name !== otherName) shared[t.name] = t.value;
    });
  });
  function lookup(n) {
    if (n in own) return own[n];
    if (n in shared) return shared[n];
    return undefined;
  }
  function resolve(name, seen) {
    seen = seen || [];
    if (seen.indexOf(name) >= 0) return { error: { code: 'LOOP', vars: { path: seen.concat(name).join(' → ') } } };
    var raw = lookup(name);
    if (raw === undefined) return { error: { code: 'NOT_FOUND', vars: { name: name } } };
    var v = String(raw).trim(), target = aliasTarget(v);
    if (target) {
      var r = resolve(target, seen.concat(name));
      return r.error ? r : { hex: r.hex };
    }
    var c = E.parseColor(v);
    return c ? { hex: E.toHex(c) } : { error: { code: 'BAD_VALUE', vars: { value: v } } };
  }
  return { resolve: resolve, exists: function (n) { return lookup(n) !== undefined; } };
}

function cell(map, name, resolver) {
  if (!(name in map)) return { present: false, value: '', alias: false, hex: null, error: null };
  var value = String(map[name]);
  var r = resolver.resolve(name);
  return { present: true, value: value, alias: isAlias(value), hex: r.hex || null, error: r.error || null };
}

function setMap(sets, name) {
  var m = dict();
  sets.forEach(function (s) { if (s.name === name) s.tokens.forEach(function (t) { m[t.name] = t.value; }); });
  return m;
}

// Une ligne par nom de token (union des deux sets), une cellule par mode.
function buildRows(sets, darkName, lightName) {
  var dm = setMap(sets, darkName), lm = setMap(sets, lightName);
  var rd = makeResolver(sets, darkName, lightName), rl = makeResolver(sets, lightName, darkName);
  var names = Object.keys(dm).concat(Object.keys(lm).filter(function (n) { return !(n in dm); })).sort(natural);
  return names.map(function (n) { return { name: n, dark: cell(dm, n, rd), light: cell(lm, n, rl) }; });
}

function completeness(rows) {
  return {
    onlyDark: rows.filter(function (r) { return r.dark.present && !r.light.present; }).map(function (r) { return r.name; }),
    onlyLight: rows.filter(function (r) { return r.light.present && !r.dark.present; }).map(function (r) { return r.name; })
  };
}

// ---------- Paires texte / fond (convention de nom) ----------

function words(name) { return String(name).toLowerCase().split(/[^a-z0-9àâçéèêëîïôûùüÿœ]+/).filter(Boolean); }
function parseList(text) { return String(text || '').toLowerCase().split(/[,;\s]+/).filter(Boolean); }

function classify(name, textWords, bgWords) {
  var w = words(name);
  var t = w.some(function (x) { return textWords.indexOf(x) >= 0; });
  var b = w.some(function (x) { return bgWords.indexOf(x) >= 0; });
  return t && !b ? 'text' : b && !t ? 'bg' : null;
}

function contrastRows(rows, textWords, bgWords) {
  var texts = [], bgs = [];
  rows.forEach(function (r) {
    var k = classify(r.name, textWords, bgWords);
    if (k === 'text') texts.push(r); else if (k === 'bg') bgs.push(r);
  });
  var out = [];
  texts.forEach(function (t) {
    bgs.forEach(function (b) {
      var d = t.dark.hex && b.dark.hex ? E.contrastOver(t.dark.hex, b.dark.hex) : null;
      var l = t.light.hex && b.light.hex ? E.contrastOver(t.light.hex, b.light.hex) : null;
      if (d === null && l === null) return;
      out.push({ text: t.name, bg: b.name, dark: d, light: l,
        textHex: { dark: t.dark.hex, light: t.light.hex }, bgHex: { dark: b.dark.hex, light: b.light.hex } });
    });
  });
  function worst(p) { var v = [p.dark, p.light].filter(function (x) { return x !== null; }); return Math.min.apply(null, v); }
  return out.sort(function (a, b) { return worst(a) - worst(b); });
}

// ---------- Édition ----------

function validateValue(raw, exists) {
  var v = String(raw == null ? '' : raw).trim();
  if (!v) return { error: { code: 'VALUE_EMPTY' } };
  var t = aliasTarget(v);
  if (t) return exists(t) ? { value: '{' + t + '}' } : { error: { code: 'ALIAS_NOT_FOUND', vars: { name: t } } };
  if (v.indexOf('{') >= 0 || v.indexOf('}') >= 0) return { error: { code: 'ALIAS_MALFORMED' } };
  var c = E.parseColor(v);
  return c ? { value: E.toHex(c) } : { error: { code: 'COLOR_INVALID' } };
}

// Applique une modification à une copie des sets et renvoie une erreur de résolution éventuelle (boucle, alias cassé).
function applyToSets(sets, setName, tokenName, value) {
  var found = false;
  var out = sets.map(function (s) {
    if (s.name !== setName) return s;
    found = true;
    var hit = false;
    var toks = s.tokens.map(function (t) { if (t.name === tokenName) { hit = true; return { name: t.name, value: value }; } return t; });
    if (!hit) toks = toks.concat([{ name: tokenName, value: value }]);
    return { name: s.name, active: s.active, id: s.id, tokens: toks };
  });
  if (!found) out = out.concat([{ name: setName, tokens: [{ name: tokenName, value: value }] }]);
  return out;
}

function checkEdit(sets, modeName, otherName, tokenName, value) {
  var r = makeResolver(applyToSets(sets, modeName, tokenName, value), modeName, otherName).resolve(tokenName);
  return r.error || null;
}

// Suggestions d'autocomplétion après « { ».
function suggest(names, query, limit) {
  var q = String(query || '').toLowerCase(), seen = dict(), starts = [], inside = [];
  names.forEach(function (n) {
    if (n in seen) return; seen[n] = 1;
    var l = n.toLowerCase();
    if (!q || l.indexOf(q) === 0) starts.push(n); else if (l.indexOf(q) > 0) inside.push(n);
  });
  return starts.sort(natural).concat(inside.sort(natural)).slice(0, limit || 8);
}

// Propose les valeurs des tokens manquants dans le mode « to », converties depuis le mode « from ».
function convertMissing(rows, from, opts) {
  var to = from === 'dark' ? 'light' : 'dark';
  var items = [];
  rows.forEach(function (r) {
    var c = r[from];
    if (c.present && !c.alias && E.parseColor(c.value)) items.push({ key: r.name, name: r.name, hex: c.value });
  });
  var conv = E.convertItems(items, opts || {});
  var out = [];
  rows.forEach(function (r) {
    if (r[to].present || !r[from].present) return;
    if (r[from].alias) out.push({ mode: to, name: r.name, value: r[from].value });
    else if (conv[r.name]) out.push({ mode: to, name: r.name, value: conv[r.name].hex });
  });
  return out;
}

export {
  isAlias, aliasTarget, makeResolver, buildRows, completeness, parseList, classify, contrastRows,
  validateValue, applyToSets, checkEdit, suggest, convertMissing, natural
};
