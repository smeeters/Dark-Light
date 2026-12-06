/* Onglets « Tableau » (Dark / Light, édition de cellule) et « Contrôles » (complétude, contrastes).
 * Tout se passe dans cette fenêtre : aucun envoi vers l'extérieur. */
import * as E from './engine.js';
import * as T from './tokens.js';
import { t, tn, ratio, errorText } from './i18n.js';
import { $, el, post, toast, setStatusIn, on } from './bridge.js';

const DEFAULTS = { dark: '', light: '', text: 'text, texte, fg, foreground, label', bg: 'bg, background, fond, surface' };
const S = { sets: [], editable: true, pending: {}, open: null, prefs: Object.assign({}, DEFAULTS), filter: '', missingOnly: false, syncing: false, prefsLoaded: false };

// ---------------------------------------------------------------- réglages

const savePrefs = () => post({ type: 'prefs-set', data: JSON.stringify(S.prefs) });

function guessModes() {
  const names = S.sets.map(s => s.name);
  const ok = n => n && names.indexOf(n) >= 0;
  if (!ok(S.prefs.dark)) S.prefs.dark = names.filter(n => /dark|sombre/i.test(n))[0] || '';
  if (!ok(S.prefs.light)) S.prefs.light = names.filter(n => /light|clair/i.test(n))[0] || '';
}

function fillModeSelects() {
  [['t-dark', 'dark'], ['t-light', 'light']].forEach(p => {
    const sel = $(p[0]);
    sel.textContent = '';
    sel.appendChild(el('option', { value: '', text: S.sets.length ? t('table.choose') : t('table.noSets') }));
    S.sets.forEach(s => sel.appendChild(el('option', { value: s.name, text: s.name })));
    sel.value = S.prefs[p[1]] || '';
  });
  $('t-text').value = S.prefs.text;
  $('t-bg').value = S.prefs.bg;
}

// ---------------------------------------------------------------- données

const pendingList = () => Object.keys(S.pending).map(k => S.pending[k]);
const pkey = (setName, name) => setName + '\u0001' + name;

function effective() {
  let sets = S.sets;
  pendingList().forEach(p => { sets = T.applyToSets(sets, p.setName, p.name, p.value); });
  return sets;
}

function rawValue(setName, name) {
  let v = null;
  S.sets.forEach(s => { if (s.name === setName) s.tokens.forEach(tok => { if (tok.name === name) v = tok.value; }); });
  return v;
}

const modesReady = () => S.prefs.dark && S.prefs.light && S.prefs.dark !== S.prefs.light;
const modeName = m => (m === 'dark' ? S.prefs.dark : S.prefs.light);
const otherName = m => (m === 'dark' ? S.prefs.light : S.prefs.dark);
const modeLabel = m => (m === 'dark' ? 'Dark' : 'Light');
const cellError = c => (c.error ? errorText(c.error.code, c.error.vars) : '');

let cache = null;
function compute() {
  const eff = effective();
  cache = { eff, rows: modesReady() ? T.buildRows(eff, S.prefs.dark, S.prefs.light) : [] };
  return cache;
}

// ---------------------------------------------------------------- petits éléments

function swatch(hex) {
  const s = el('span', { class: 'cv-dotc' });
  if (hex) s.style.background = hex; else s.classList.add('cv-none');
  return s;
}

function pill(value) {
  if (value === null) return el('span', { class: 'cv-pill cv-neu', text: '—' });
  const code = value >= 7 ? 'AAA' : value >= 4.5 ? 'AA' : value >= 3 ? 'LARGE' : 'FAIL';
  const cls = value >= 4.5 ? 'cv-pass' : value >= 3 ? 'cv-warn' : 'cv-fail';
  return el('span', { class: 'cv-pill ' + cls }, [document.createTextNode(ratio(value)), el('em', { text: t('level.' + code) })]);
}

// ---------------------------------------------------------------- tableau

function convertedFor(rows) {
  const map = {};
  T.convertMissing(rows, 'dark').concat(T.convertMissing(rows, 'light')).forEach(c => { map[c.mode + '|' + c.name] = c.value; });
  return map;
}

function queue(mode, name, value) {
  const setName = modeName(mode);
  S.pending[pkey(setName, name)] = { setName, name, value, base: rawValue(setName, name) };
}

function cellButton(row, mode, conv) {
  const c = row[mode];
  const p = S.pending[pkey(modeName(mode), row.name)];
  if (!c.present) {
    const b = el('button', { type: 'button', class: 'cv-cell cv-miss', 'aria-label': t('cell.missingAria', { mode: modeLabel(mode), name: row.name }) });
    b.appendChild(swatch(null));
    b.appendChild(el('span', { class: 'cv-val', text: t('cell.missing') }));
    b.appendChild(el('span', { class: 'cv-make', text: conv[mode + '|' + row.name] ? t('cell.create') : t('cell.enter') }));
    b.addEventListener('click', () => {
      if (conv[mode + '|' + row.name]) { queue(mode, row.name, conv[mode + '|' + row.name]); renderAll(); }
      else { S.open = { name: row.name, mode }; renderTable(); }
    });
    return b;
  }
  const err = cellError(c);
  const btn = el('button', { type: 'button', class: 'cv-cell' + (c.error ? ' cv-bad' : '') + (p ? ' cv-pend' : ''), title: err || c.value });
  btn.appendChild(swatch(c.hex));
  const txt = el('span', { class: 'cv-val' });
  txt.appendChild(document.createTextNode(c.value));
  if (c.alias) txt.appendChild(el('small', { text: err || c.hex || '' }));
  btn.appendChild(txt);
  btn.addEventListener('click', () => { S.open = { name: row.name, mode }; renderTable(); });
  return btn;
}

function matchesFilter(row) {
  if (S.missingOnly && row.dark.present && row.light.present) return false;
  return !S.filter || row.name.toLowerCase().indexOf(S.filter.toLowerCase()) >= 0;
}

function renderTable() {
  const box = $('t-rows');
  box.textContent = '';
  const data = compute();
  const rows = data.rows;

  if (!modesReady()) {
    box.appendChild(el('div', { class: 'cv-empty', text: S.sets.length < 2 ? t('table.needTwo') : t('table.pickModes') }));
    updateBar(0, 0);
    return;
  }
  if (!rows.length) {
    box.appendChild(el('div', { class: 'cv-empty', text: t('table.noTokens') }));
    updateBar(0, 0);
    return;
  }

  const conv = convertedFor(rows);
  box.appendChild(el('div', { class: 'cv-row cv-hrow', role: 'row' }, [
    el('span', { text: t('table.colToken'), role: 'columnheader' }),
    el('span', { text: S.prefs.dark, role: 'columnheader' }),
    el('span', { text: S.prefs.light, role: 'columnheader' })
  ]));

  let shown = 0, missing = 0;
  rows.forEach(r => {
    if (!r.dark.present || !r.light.present) missing++;
    if (!matchesFilter(r)) return;
    shown++;
    const row = el('div', { class: 'cv-row', role: 'row' });
    row.appendChild(el('span', { class: 'cv-tok', text: r.name, title: r.name, role: 'rowheader' }));
    row.appendChild(cellButton(r, 'dark', conv));
    row.appendChild(cellButton(r, 'light', conv));
    box.appendChild(row);
    if (S.open && S.open.name === r.name) box.appendChild(editor(r));
  });
  if (!shown) box.appendChild(el('div', { class: 'cv-empty', text: t('table.noMatch') }));
  updateBar(rows.length, missing);
}

function updateBar(total, missing) {
  const n = pendingList().length;
  $('t-count').textContent = total ? tn('table.count', total, { m: missing }) : '';
  $('t-apply').textContent = n ? t('bar.applyN', { n }) : t('bar.apply');
  $('t-apply').disabled = !n || !S.editable;
  $('t-cancel').disabled = !n;
  if (!S.editable && n) setStatusIn('t-status', errorText('TOKENS_NOT_EDITABLE'), 'err');
}

// ---------------------------------------------------------------- éditeur de cellule

function tokenHex(name, mode) {
  const r = T.makeResolver(cache.eff, modeName(mode), otherName(mode)).resolve(name);
  return r.hex || null;
}

function editor(row) {
  const mode = S.open.mode;
  const cur = row[mode];
  const wrap = el('div', { class: 'cv-edit', role: 'group', 'aria-label': t('edit.aria', { name: row.name, set: modeName(mode) }) });
  const title = el('p', { class: 'cv-edit-t' }, [document.createTextNode(row.name + ' · '), el('b', { text: modeName(mode) })]);

  const input = el('input', { type: 'text', class: 'cv-input', spellcheck: 'false', autocomplete: 'off', 'aria-label': t('edit.value'), 'aria-autocomplete': 'list' });
  input.value = cur.present ? cur.value : '';
  const picker = el('input', { type: 'color', class: 'cv-picker', 'aria-label': t('edit.pick') });
  picker.value = cur.hex && /^#[0-9a-f]{6}/i.test(cur.hex) ? cur.hex.slice(0, 7) : '#000000';
  const list = el('ul', { class: 'cv-sugg', role: 'listbox', hidden: '' });
  const msg = el('p', { class: 'cv-edit-m', role: 'alert' });
  const line = el('div', { class: 'cv-edit-l' }, [input, picker]);

  const names = [];
  cache.eff.forEach(s => { s.tokens.forEach(tok => { if (tok.name !== row.name) names.push(tok.name); }); });
  let sel = -1, items = [];

  function currentQuery() {
    const pos = input.selectionStart === null ? input.value.length : input.selectionStart;
    const before = input.value.slice(0, pos);
    const i = before.lastIndexOf('{');
    if (i < 0 || before.indexOf('}', i) >= 0) return null;
    return { start: i, query: before.slice(i + 1).trim(), pos };
  }
  function hideList() { list.hidden = true; list.textContent = ''; items = []; sel = -1; }
  function markSel() {
    Array.prototype.forEach.call(list.children, (li, i) => {
      li.setAttribute('aria-selected', i === sel ? 'true' : 'false');
      li.classList.toggle('cv-sel', i === sel);
    });
  }
  function showList() {
    const q = currentQuery();
    if (!q) { hideList(); return; }
    items = T.suggest(names, q.query, 8);
    list.textContent = '';
    if (!items.length) { hideList(); return; }
    items.forEach((n, i) => {
      const li = el('li', { role: 'option', text: n, 'aria-selected': 'false' });
      const hex = tokenHex(n, mode);
      if (hex) li.insertBefore(swatch(hex), li.firstChild);
      li.addEventListener('mousedown', ev => { ev.preventDefault(); choose(i); });
      list.appendChild(li);
    });
    list.hidden = false; sel = 0; markSel();
  }
  function syncPicker() {
    const v = T.validateValue(input.value, () => true);
    const r = v.value && !T.isAlias(v.value) ? E.parseColor(v.value) : null;
    if (r) picker.value = E.toHex(r).slice(0, 7);
  }
  function choose(i) {
    const q = currentQuery();
    if (!q || !items[i]) return;
    const after = input.value.slice(q.pos).replace(/^[^{}]*\}/, '');
    input.value = input.value.slice(0, q.start) + '{' + items[i] + '}' + after;
    const p = q.start + items[i].length + 2;
    input.setSelectionRange(p, p);
    hideList(); syncPicker();
  }
  function validate() {
    const res = T.validateValue(input.value, T.makeResolver(cache.eff, modeName(mode), otherName(mode)).exists);
    if (res.error) { msg.textContent = errorText(res.error.code, res.error.vars); return null; }
    const loop = T.checkEdit(cache.eff, modeName(mode), otherName(mode), row.name, res.value);
    if (loop) { msg.textContent = errorText(loop.code, loop.vars); return null; }
    msg.textContent = '';
    return res.value;
  }
  function commit() {
    const v = validate();
    if (v === null) return;
    if (!cur.present || String(cur.value).toLowerCase() !== v.toLowerCase()) queue(mode, row.name, v);
    S.open = null; renderAll();
  }
  function cancel() { S.open = null; renderTable(); }

  input.addEventListener('input', () => { msg.textContent = ''; showList(); syncPicker(); });
  input.addEventListener('keydown', ev => {
    if (!list.hidden && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) {
      ev.preventDefault();
      sel = (sel + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; markSel();
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      if (!list.hidden && sel >= 0) choose(sel); else commit();
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      if (!list.hidden) hideList(); else cancel();
    }
  });
  input.addEventListener('blur', () => { setTimeout(hideList, 120); });
  picker.addEventListener('input', () => { input.value = picker.value; msg.textContent = ''; hideList(); });

  const ok = el('button', { type: 'button', class: 'cv-btn cv-lit', text: t('edit.ok') });
  const no = el('button', { type: 'button', class: 'cv-btn cv-quiet', text: t('edit.cancel') });
  ok.addEventListener('click', commit); no.addEventListener('click', cancel);
  wrap.appendChild(title); wrap.appendChild(line); wrap.appendChild(list); wrap.appendChild(msg);
  wrap.appendChild(el('p', { class: 'cv-edit-h', text: t('edit.hint') }));
  wrap.appendChild(el('div', { class: 'cv-actions' }, [no, ok]));
  setTimeout(() => { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }, 0);
  return wrap;
}

// ---------------------------------------------------------------- contrôles

function chipList(names) {
  const ul = el('ul', { class: 'cv-chips' });
  names.forEach(n => ul.appendChild(el('li', { text: n })));
  return ul;
}

function renderChecks() {
  const data = compute(), box = $('c-complete'), kbox = $('k-rows');
  box.textContent = ''; kbox.textContent = '';
  if (!modesReady()) {
    box.appendChild(el('div', { class: 'cv-empty', text: t('checks.pickFirst') }));
    $('c-count').textContent = ''; $('k-count').textContent = '';
    return;
  }
  const c = T.completeness(data.rows);
  const missingTotal = c.onlyDark.length + c.onlyLight.length;
  $('c-count').textContent = missingTotal ? tn('checks.countMissing', missingTotal) : t('checks.complete');
  if (!missingTotal) box.appendChild(el('div', { class: 'cv-empty cv-good', text: t('checks.allExist') }));
  [['dark', c.onlyDark, 'light'], ['light', c.onlyLight, 'dark']].forEach(g => {
    if (!g[1].length) return;
    const card = el('div', { class: 'cv-card' });
    card.appendChild(el('p', { class: 'cv-sub' }, [el('b', { text: t('checks.summary', { n: g[1].length, from: modeName(g[0]), to: modeName(g[2]) }) })]));
    card.appendChild(chipList(g[1]));
    const b = el('button', { type: 'button', class: 'cv-btn cv-quiet', text: t('checks.prepare', { to: modeName(g[2]) }) });
    b.addEventListener('click', () => {
      const made = T.convertMissing(data.rows, g[0]);
      made.forEach(m => queue(m.mode, m.name, m.value));
      toast(t('checks.prepared', { n: made.length }));
      renderAll();
    });
    card.appendChild(b);
    box.appendChild(card);
  });

  const pairs = T.contrastRows(data.rows, T.parseList(S.prefs.text), T.parseList(S.prefs.bg));
  const bad = pairs.filter(p => (p.dark !== null && p.dark < 4.5) || (p.light !== null && p.light < 4.5)).length;
  $('k-count').textContent = pairs.length ? t('checks.pairs', { n: pairs.length, m: bad }) : '';
  if (!pairs.length) {
    kbox.appendChild(el('div', { class: 'cv-empty', text: t('checks.noPairs') }));
    return;
  }
  kbox.appendChild(el('div', { class: 'cv-krow cv-hrow' }, [el('span', { text: t('checks.colPair') }), el('span', { text: S.prefs.dark }), el('span', { text: S.prefs.light })]));
  pairs.forEach(p => {
    const row = el('div', { class: 'cv-krow' });
    row.appendChild(el('span', { class: 'cv-pair' }, [el('b', { text: p.text }), el('small', { text: t('checks.on', { bg: p.bg }) })]));
    ['dark', 'light'].forEach(m => {
      const cell = el('span', { class: 'cv-kcell' });
      const sample = el('span', { class: 'cv-sample', text: 'Aa' });
      if (p.textHex[m] && p.bgHex[m]) { sample.style.color = p.textHex[m]; sample.style.background = p.bgHex[m]; } else sample.classList.add('cv-none');
      cell.appendChild(sample); cell.appendChild(pill(p[m]));
      row.appendChild(cell);
    });
    kbox.appendChild(row);
  });
}

// ---------------------------------------------------------------- ensemble

export function renderAll() { renderTable(); renderChecks(); }

export function showPanel(id) {
  ['gen', 'table', 'checks'].forEach(p => {
    const onn = p === id;
    $('p-' + p).hidden = !onn;
    $('tab-' + p).classList.toggle('cv-on', onn);
    $('tab-' + p).setAttribute('aria-selected', onn ? 'true' : 'false');
  });
  if (id !== 'gen') renderAll();
}

/** Rafraîchit les textes dynamiques après un changement de langue. */
export function refreshTable() { fillModeSelects(); renderAll(); }

export function initTable() {
  Array.prototype.forEach.call(document.querySelectorAll('.cv-tabs [role=tab]'), b => {
    b.addEventListener('click', () => showPanel(b.getAttribute('data-p')));
  });

  $('t-dark').addEventListener('change', function () { S.prefs.dark = this.value; S.open = null; savePrefs(); renderAll(); });
  $('t-light').addEventListener('change', function () { S.prefs.light = this.value; S.open = null; savePrefs(); renderAll(); });
  $('t-text').addEventListener('change', function () { S.prefs.text = this.value; savePrefs(); renderAll(); });
  $('t-bg').addEventListener('change', function () { S.prefs.bg = this.value; savePrefs(); renderAll(); });
  $('t-filter').addEventListener('input', function () { S.filter = this.value; S.open = null; renderTable(); });
  $('t-missing').addEventListener('change', function () { S.missingOnly = this.checked; renderTable(); });

  // Export / import des réglages (JSON : clés stables, indépendantes de la langue)
  $('t-export').addEventListener('click', () => {
    const ta = $('t-json'); ta.value = JSON.stringify(S.prefs, null, 2); ta.focus(); ta.select();
    try { document.execCommand('copy'); toast(t('table.copied')); } catch (e) { /* copie manuelle */ }
  });
  $('t-import').addEventListener('click', () => {
    try {
      const o = JSON.parse($('t-json').value);
      ['dark', 'light', 'text', 'bg'].forEach(k => { if (typeof o[k] === 'string') S.prefs[k] = o[k]; });
      guessModes(); fillModeSelects(); savePrefs(); renderAll(); toast(t('table.imported'));
    } catch (e) { toast(t('table.importBad')); }
  });

  $('t-cancel').addEventListener('click', () => { S.pending = {}; S.open = null; setStatusIn('t-status', ''); renderAll(); });
  $('t-apply').addEventListener('click', () => {
    const edits = pendingList().map(p => ({ setName: p.setName, name: p.name, value: p.value }));
    if (!edits.length) return;
    $('t-apply').disabled = true;
    setStatusIn('t-status', t('bar.applying'));
    post({ type: 'apply-edits', edits });
  });

  $('sync').addEventListener('click', () => { S.syncing = true; $('sync').disabled = true; post({ type: 'scan' }); });

  on('sources', m => {
    S.sets = m.sets || [];
    S.editable = m.editableTokens !== false;
    // Les modifications en attente dont la valeur d'origine a changé dans Penpot sont écartées.
    let dropped = 0;
    Object.keys(S.pending).forEach(k => {
      const p = S.pending[k], now = rawValue(p.setName, p.name);
      const same = (now === null && p.base === null) || (now !== null && p.base !== null && String(now) === String(p.base));
      if (!same) { delete S.pending[k]; dropped++; }
    });
    if (S.open && !modesReady()) S.open = null;
    if (S.prefsLoaded) guessModes();
    fillModeSelects();
    renderAll();
    if (S.syncing) {
      S.syncing = false; $('sync').disabled = false;
      toast(dropped ? t('sync.dropped', { n: dropped }) : t('sync.done'));
    }
  });

  on('edits-done', m => {
    const failed = m.failed || [], bad = {};
    failed.forEach(f => { bad[pkey(f.setName, f.name)] = f; });
    Object.keys(S.pending).forEach(k => { if (!(k in bad)) delete S.pending[k]; });
    const ok = (m.created || 0) + (m.updated || 0) - failed.length;
    const txt = failed.length
      ? t('apply.refused', { n: ok, m: failed.length, reason: errorText(failed[0].code, failed[0].vars) })
      : t('apply.ok', { n: ok });
    setStatusIn('t-status', txt, failed.length ? 'err' : 'ok');
    toast(txt);
  });

  on('error', () => { $('sync').disabled = false; S.syncing = false; renderAll(); });

  on('prefs', m => {
    try {
      const o = JSON.parse(m.data || '{}');
      ['dark', 'light', 'text', 'bg'].forEach(k => { if (typeof o[k] === 'string' && o[k]) S.prefs[k] = o[k]; });
    } catch (e) { /* réglages absents ou illisibles : valeurs par défaut */ }
    S.prefsLoaded = true;
    guessModes(); fillModeSelects(); renderAll();
  });

  fillModeSelects();
}
