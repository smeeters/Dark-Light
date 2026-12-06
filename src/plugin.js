/* Plugin sandbox — Black Is Black / Noir c'est noir (accès à la bibliothèque Penpot).
 * Construit à part (vite.plugin.config.js) en script IIFE autonome : Penpot l'exécute via un eval
 * restreint, donc aucun import/export ne doit subsister dans la sortie.
 * Les calculs (couleurs, alias, contrastes) sont faits dans l'interface ; ici on lit, on écrit et on mémorise.
 * Les erreurs sont renvoyées sous forme de CODES (+ variables) ; l'interface les traduit (i18n.js).
 * Rien n'est envoyé hors de Penpot. */
import { initLang, t } from './i18n.js';

/** Erreur à code : { code, vars } est transmis tel quel à l'interface. */
class CodedError extends Error {
  constructor(code, vars) { super(code); this.code = code; this.vars = vars || {}; }
}

// Langue mémorisée (penpot.localStorage) pour le titre de la fenêtre ; l'interface la tient à jour (lang-set).
initLang({
  get: k => { try { return penpot.localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { penpot.localStorage.setItem(k, v); } catch (e) { /* noop */ } },
});
penpot.ui.open(t('app.title'), 'index.html', { width: 520, height: 780 });

const PREFS_KEY = 'caravage.prefs';

function send(msg) { penpot.ui.sendMessage(msg); }
function sendError(e) {
  if (e instanceof CodedError) send({ type: 'error', code: e.code, vars: e.vars });
  else send({ type: 'error', code: 'UNEXPECTED', vars: { message: String((e && e.message) || e) } });
}

function normPath(p) {
  return String(p || '').split(/\s*\/\s*/).filter(Boolean).join('/');
}

// ---------------------------------------------------------------- lecture

function scan() {
  const lib = penpot.library.local;

  const colors = [];
  let total = 0, noHex = 0, colorsError = '';
  try {
    lib.colors.forEach(c => {
      total++;
      if (!c.color) { noHex++; return; } // dégradés et images ignorés
      colors.push({
        id: c.id,
        name: c.name,
        path: c.path || '',
        color: c.color,
        opacity: c.opacity === undefined ? 1 : c.opacity
      });
    });
  } catch (e) { colorsError = String((e && e.message) || e); }

  let linked = 0;
  try {
    penpot.library.connected.forEach(l => { linked += l.colors.length; });
  } catch (e) { /* non bloquant */ }

  const sets = [];
  let editable = true;
  try {
    // La propriété isEditableTokens n'existe pas sur toutes les versions de Penpot : absente = on tente quand même.
    editable = lib.tokens.isEditableTokens !== false;
    lib.tokens.sets.forEach(s => {
      const toks = [];
      s.tokens.forEach(tok => {
        if (tok.type === 'color') toks.push({ name: tok.name, value: String(tok.value) });
      });
      sets.push({ id: s.id, name: s.name, active: !!s.active, tokens: toks });
    });
  } catch (e) { /* fichier sans tokens */ }

  send({
    type: 'sources', colors, sets, editableTokens: editable,
    stats: { total, noHex, linked, error: colorsError }
  });
}

// ---------------------------------------------------------------- écriture : couleurs de la bibliothèque

function applyColors(items) {
  const lib = penpot.library.local;
  const index = {};
  lib.colors.forEach(c => { index[normPath(c.path) + '|' + c.name] = c; });

  let created = 0, updated = 0;
  items.forEach(it => {
    const k = normPath(it.path) + '|' + it.name;
    let c = index[k];
    if (c) {
      updated++;
    } else {
      c = lib.createColor();
      c.name = it.name;
      c.path = it.path;
      index[k] = c;
      created++;
    }
    c.color = it.color;
    try { c.opacity = it.opacity === undefined ? 1 : it.opacity; } catch (e) { /* ignoré */ }
  });
  return { created, updated };
}

// ---------------------------------------------------------------- écriture : tokens

function findSet(cat, name) {
  let set = null;
  cat.sets.forEach(s => { if (s.name === name) set = s; });
  return set;
}

function applyTokens(setName, tokens) {
  const cat = penpot.library.local.tokens;
  if (cat.isEditableTokens === false) throw new CodedError('TOKENS_NOT_EDITABLE');
  const set = findSet(cat, setName) || cat.addSet({ name: setName, active: false });

  const have = {};
  set.tokens.forEach(tok => { have[tok.name] = tok; });

  let created = 0, updated = 0;
  tokens.forEach(tok => {
    if (have[tok.name]) {
      have[tok.name].value = tok.value;
      updated++;
    } else {
      set.addToken({ type: 'color', name: tok.name, value: tok.value });
      created++;
    }
  });
  return { created, updated };
}

function sameValue(a, b) {
  const n = s => String(s).trim().toLowerCase().replace(/^(#[0-9a-f]{6})ff$/, '$1');
  return n(a) === n(b);
}

// Modifications venant du tableau : [{ setName, name, value }]. Chaque écriture est relue pour vérifier qu'elle a pris.
function applyEdits(edits) {
  const cat = penpot.library.local.tokens;
  if (cat.isEditableTokens === false) throw new CodedError('TOKENS_NOT_EDITABLE');
  let created = 0, updated = 0;
  const failed = [];
  edits.forEach(ed => {
    try {
      const set = findSet(cat, ed.setName);
      if (!set) { failed.push({ setName: ed.setName, name: ed.name, code: 'SET_NOT_FOUND' }); return; }
      let token = null;
      set.tokens.forEach(tok => { if (tok.name === ed.name && tok.type === 'color') token = tok; });
      if (token) {
        token.value = ed.value;
        updated++;
      } else {
        set.addToken({ type: 'color', name: ed.name, value: ed.value });
        created++;
      }
      // Relecture
      let back = null;
      findSet(cat, ed.setName).tokens.forEach(tok => { if (tok.name === ed.name) back = tok; });
      if (!back || !sameValue(back.value, ed.value)) {
        failed.push({ setName: ed.setName, name: ed.name, code: 'WRITE_NOT_APPLIED' });
      }
    } catch (e) {
      failed.push({ setName: ed.setName, name: ed.name, code: 'UNEXPECTED', vars: { message: String((e && e.message) || e) } });
    }
  });
  return { created, updated, failed };
}

// ---------------------------------------------------------------- réglages locaux (jamais envoyés à l'extérieur)

function readSetting(key) {
  try { return penpot.localStorage.getItem(key) || ''; } catch (e) { return ''; }
}
function writeSetting(key, data) {
  try { penpot.localStorage.setItem(key, String(data)); } catch (e) { /* non bloquant */ }
}

// ---------------------------------------------------------------- messages de l'interface

penpot.ui.onMessage(msg => {
  try {
    if (!msg || !msg.type) return;
    if (msg.type === 'scan') {
      scan();
    } else if (msg.type === 'apply-colors') {
      send(Object.assign({ type: 'done', kind: 'colors' }, applyColors(msg.items)));
      scan();
    } else if (msg.type === 'apply-tokens') {
      send(Object.assign({ type: 'done', kind: 'tokens' }, applyTokens(msg.setName, msg.tokens)));
      scan();
    } else if (msg.type === 'apply-edits') {
      send(Object.assign({ type: 'edits-done' }, applyEdits(msg.edits)));
      scan();
    } else if (msg.type === 'prefs-get') {
      send({ type: 'prefs', data: readSetting(PREFS_KEY), lang: readSetting('lang') });
    } else if (msg.type === 'prefs-set') {
      writeSetting(PREFS_KEY, msg.data);
    } else if (msg.type === 'lang-set') {
      writeSetting('lang', msg.lang);
    } else {
      throw new CodedError('UNKNOWN_ACTION', { type: String(msg.type) });
    }
  } catch (e) {
    sendError(e);
  }
});
