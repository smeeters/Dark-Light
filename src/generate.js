/* Onglet « Générer » : convertit un nuancier Dark en Light (couleurs de bibliothèque ou set de tokens). */
import * as E from './engine.js';
import { getLang, t, ratio, errorText } from './i18n.js';
import { $, el, post, toast, setStatusIn, on } from './bridge.js';

const state = { kind: 'colors', colors: [], sets: [], editableTokens: true, stats: {}, off: {}, override: {}, rows: [] };

const setStatus = (text, cls) => setStatusIn('status', text, cls);
const normPath = p => E.splitPath(p).join('/');
const pretty = p => p.replace(/\//g, ' / ');
const has = (sel, v) => Array.prototype.some.call(sel.options, o => o.value === v);
const pct = v => v + (getLang() === 'fr' ? ' %' : '%');

// ---------------------------------------------------------------- sources

function fillSources() {
  const sel = $('source'), prev = sel.value;
  sel.textContent = '';
  if (state.kind === 'colors') {
    const counts = {};
    state.colors.forEach(c => { E.pathPrefixes(c.path).forEach(p => { counts[p] = (counts[p] || 0) + 1; }); });
    const names = Object.keys(counts).sort((a, b) => a.localeCompare(b));
    const lone = state.colors.filter(c => !normPath(c.path)).length;
    names.forEach(p => sel.appendChild(el('option', { value: p, text: pretty(p) + '  (' + counts[p] + ')' })));
    if (lone) sel.appendChild(el('option', { value: '', text: t('gen.noGroup') + '  (' + lone + ')' }));
    if (!state.colors.length) sel.appendChild(el('option', { value: '', text: t('gen.noUsable') }));
    const guess = names.filter(n => /dark|sombre/i.test(n))[0];
    if (prev && has(sel, prev)) sel.value = prev; else if (guess) sel.value = guess;
  } else {
    state.sets.forEach(s => sel.appendChild(el('option', { value: s.name, text: s.name + '  (' + s.tokens.length + ')' })));
    if (!state.sets.length) sel.appendChild(el('option', { value: '', text: t('gen.noSets') }));
    const g = state.sets.filter(s => /dark|sombre/i.test(s.name))[0];
    if (prev && has(sel, prev)) sel.value = prev; else if (g) sel.value = g.name;
  }
  if (sel.value !== prev) guessRename();
}

function guessRename() {
  const v = $('source').value || '';
  const m = /dark|sombre/i.exec(v);
  if (m) { $('from').value = m[0]; $('to').value = /sombre/i.test(m[0]) ? 'Clair' : 'Light'; }
  else if (/light|clair/i.test(v)) {
    const l = /light|clair/i.exec(v)[0];
    $('from').value = l; $('to').value = /clair/i.test(l) ? 'Sombre' : 'Dark';
  }
}

function currentItems() {
  const v = $('source').value;
  if (state.kind === 'colors') {
    return state.colors.filter(c => {
      const p = normPath(c.path);
      return v === '' ? p === '' : (p === v || p.indexOf(v + '/') === 0);
    }).map(c => ({ key: c.id, path: normPath(c.path), name: c.name, hex: c.color, opacity: c.opacity }));
  }
  const set = state.sets.filter(s => s.name === v)[0];
  return set ? set.tokens.map(tok => ({ key: tok.name, path: '', name: tok.name, hex: tok.value })) : [];
}

// ---------------------------------------------------------------- noms de destination

const targetWord = () => $('to').value.trim() || 'Light';

function targetPath(path, name) {
  const from = $('from').value.trim(), to = targetWord();
  const rp = E.renameWord(path, from, to), rn = E.renameWord(name, from, to);
  if (rp !== null || rn !== null) return { path: rp !== null ? rp : path, name: rn !== null ? rn : name };
  return { path: path ? to + '/' + path : to, name };
}

function targetSet(name) {
  const r = E.renameWord(name, $('from').value.trim(), targetWord());
  return r !== null ? r : name + '-' + targetWord().toLowerCase();
}

// ---------------------------------------------------------------- aperçu

function sortKey(it) {
  const st = E.parseStep(it.name);
  return (it.path || '') + '\u0000' + (st ? st.prefix.toLowerCase() + '\u0000' + String(st.step).padStart(5, '0') : it.name.toLowerCase());
}

function compute() {
  const items = currentItems();
  const conv = E.convertItems(items.filter(it => !state.off[it.key]), {
    mode: $('mode').value,
    chroma: $('chroma').value / 100,
    accents: $('keep').checked ? 'keep' : 'flip'
  });
  state.rows = items.map(it => {
    const c = conv[it.key];
    return { it, alias: !E.parseColor(it.hex), light: state.override[it.key] || (c ? c.hex : null) };
  }).sort((a, b) => (sortKey(a.it) < sortKey(b.it) ? -1 : 1));
}

const six = hex => (hex && hex.length >= 7 ? hex.slice(0, 7) : '#000000');

const ARROW = '<svg class="cv-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function pill(dot, value) {
  const code = value >= 7 ? 'AAA' : value >= 4.5 ? 'AA' : value >= 3 ? 'LARGE' : 'NONE';
  const cls = value >= 4.5 ? 'cv-pass' : value >= 3 ? 'cv-warn' : 'cv-neu';
  return el('span', { class: 'cv-pill ' + cls }, [
    el('span', { class: 'cv-dot ' + dot }),
    document.createTextNode(ratio(value)),
    el('em', { text: t('level.' + code) })
  ]);
}

export function render() {
  compute();
  const box = $('preview');
  box.textContent = '';
  $('legend').hidden = true;
  const to = targetWord();
  $('go').textContent = t('gen.go', { to });

  if (!state.rows.length) {
    const st = state.stats || {};
    let msg;
    if (state.kind === 'colors') {
      msg = state.colors.length ? t('gen.emptySelection')
        : (st.error ? t('gen.emptyColorsError', { message: st.error })
          : t('gen.emptyFile', { total: st.total || 0, noHex: st.noHex || 0, linked: st.linked || 0 }));
    } else {
      msg = t('gen.emptyTokens');
    }
    box.appendChild(el('div', { class: 'cv-empty' + (state.colors.length || state.kind === 'tokens' ? '' : ' cv-err'), text: msg }));
    $('go').disabled = true; $('target').textContent = ''; $('count').textContent = '';
    return;
  }

  let n = 0, aliases = 0;
  state.rows.forEach(r => {
    const key = r.it.key, off = !!state.off[key];
    const row = el('div', { class: 'cv-item' + (off || r.alias ? ' cv-off' : '') });

    const cb = el('input', { type: 'checkbox', 'aria-label': t('gen.convertAria', { name: r.it.name }) });
    cb.checked = !off && !r.alias; cb.disabled = r.alias;
    cb.addEventListener('change', () => { state.off[key] = !cb.checked; render(); });

    const label = el('div', { class: 'cv-nm', title: r.it.name }, [document.createTextNode(r.it.name)]);
    if (r.it.path) label.appendChild(el('small', { text: pretty(r.it.path) }));

    row.appendChild(cb); row.appendChild(label);

    if (r.alias) {
      aliases++;
      row.appendChild(el('span', { class: 'cv-alias', text: t('gen.itemAlias', { value: r.it.hex }) }));
    } else {
      const dark = el('span', { class: 'cv-sw', title: r.it.hex });
      dark.style.background = r.it.hex;
      const arrow = el('span'); arrow.innerHTML = ARROW;
      row.appendChild(dark); row.appendChild(arrow);

      if (r.light) {
        const light = el('input', { type: 'color', class: 'cv-sw', title: t('gen.adjustTip'), 'aria-label': t('gen.colorAria', { to, name: r.it.name }) });
        light.value = six(r.light);
        light.addEventListener('change', () => {
          state.override[key] = light.value + (r.light.length === 9 ? r.light.slice(7) : '');
          render();
        });
        row.appendChild(light);
        row.appendChild(el('div', { class: 'cv-ratios' }, [
          pill('cv-dot-w', E.contrast(r.light, '#ffffff') || 1),
          pill('cv-dot-b', E.contrast(r.light, '#000000') || 1)
        ]));
        if (!off) n++;
      }
    }
    row.appendChild(el('span', { class: 'cv-hx cv-sr', text: r.alias ? '' : (r.light || '') }));
    box.appendChild(row);
  });

  $('legend').hidden = false;
  $('count').textContent = aliases ? t('gen.countAlias', { n, a: aliases }) : t('gen.count', { n });
  $('go').disabled = n === 0 || (state.kind === 'tokens' && !state.editableTokens);

  const first = state.rows[0].it;
  $('target').textContent = '';
  if (state.kind === 'colors') {
    const tp = targetPath(first.path, first.name);
    $('target').appendChild(document.createTextNode(t('gen.destLabel')));
    $('target').appendChild(el('b', { text: tp.path ? pretty(tp.path) : t('gen.destRoot') }));
  } else {
    $('target').appendChild(document.createTextNode(t('gen.destSet')));
    $('target').appendChild(el('b', { text: targetSet($('source').value) }));
    if (!state.editableTokens) setStatus(errorText('TOKENS_NOT_EDITABLE'), 'err');
  }
}

// ---------------------------------------------------------------- génération

function generate() {
  const rows = state.rows;
  $('go').disabled = true;
  setStatus('…');
  if (state.kind === 'colors') {
    const items = [];
    rows.forEach(r => {
      if (r.alias || state.off[r.it.key] || !r.light) return;
      const tp = targetPath(r.it.path, r.it.name);
      items.push({
        path: tp.path, name: tp.name, color: six(r.light),
        opacity: r.light.length === 9 ? parseInt(r.light.slice(7), 16) / 255 : r.it.opacity
      });
    });
    post({ type: 'apply-colors', items });
  } else {
    const tokens = [];
    rows.forEach(r => {
      if (state.off[r.it.key]) return;
      if (r.alias) tokens.push({ name: r.it.name, value: r.it.hex });
      else if (r.light) tokens.push({ name: r.it.name, value: r.light });
    });
    post({ type: 'apply-tokens', setName: targetSet($('source').value), tokens });
  }
}

// ---------------------------------------------------------------- événements

export function initGenerate() {
  on('sources', m => {
    state.colors = m.colors; state.sets = m.sets;
    state.editableTokens = m.editableTokens !== false; state.stats = m.stats || {};
    fillSources(); render();
  });
  on('done', m => {
    const txt = t(m.kind === 'colors' ? 'gen.done.colors' : 'gen.done.tokens', { created: m.created, updated: m.updated });
    setStatus(txt, 'ok'); toast(txt);
  });
  on('error', () => { render(); });

  Array.prototype.forEach.call(document.querySelectorAll('#kind button'), b => {
    b.addEventListener('click', () => {
      state.kind = b.getAttribute('data-k');
      Array.prototype.forEach.call(document.querySelectorAll('#kind button'), x => {
        x.classList.toggle('cv-on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      state.off = {}; state.override = {}; setStatus('');
      fillSources(); guessRename(); render();
    });
  });
  $('source').addEventListener('change', () => { state.off = {}; state.override = {}; setStatus(''); guessRename(); render(); });
  ['mode', 'keep'].forEach(id => $(id).addEventListener('change', () => { state.override = {}; render(); }));
  $('chroma').addEventListener('input', function () { $('chromaVal').textContent = pct(this.value); state.override = {}; render(); });
  ['from', 'to'].forEach(id => $(id).addEventListener('input', render));
  $('go').addEventListener('click', generate);
  $('chromaVal').textContent = pct($('chroma').value);
}

/** Rafraîchit les textes dynamiques après un changement de langue. */
export function refreshGenerate() {
  $('chromaVal').textContent = pct($('chroma').value);
  fillSources(); render();
}
