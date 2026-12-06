/* Black Is Black / Noir c'est noir — interface « Lanterne ». Communique avec plugin.js par messages.
 * Tous les textes passent par i18n.js ; le sandbox ne renvoie que des codes d'erreur. */
import './ui.css';
import { LANGS, initLang, getLang, setLang, t, errorText } from './i18n.js';
import { $, post, toast, setStatusIn, on, emit } from './bridge.js';
import { initGenerate, refreshGenerate } from './generate.js';
import { initTable, refreshTable } from './table.js';

// ---------------------------------------------------------------- langue
function applyStatic() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.title = t('app.title');
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(e => { e.placeholder = t(e.dataset.i18nPlaceholder); });
  document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
}

function changeLang(lang) {
  if (!LANGS.includes(lang) || lang === getLang()) return;
  setLang(lang);
  post({ type: 'lang-set', lang });
  applyStatic(); refreshGenerate(); refreshTable();
}
document.querySelectorAll('.lang button').forEach(b => { b.onclick = () => changeLang(b.dataset.lang); });

// ---------------------------------------------------------------- messages du sandbox
window.addEventListener('message', ev => {
  if (ev.source !== window.parent) return; // n'accepte que les messages de Penpot
  const m = ev.data;
  if (!m || !m.type) return;
  if (m.type === 'error') {
    const text = errorText(m.code, m.vars);
    setStatusIn('status', text, 'err'); toast('⚠ ' + text);
  }
  emit(m);
});

// La langue mémorisée côté Penpot l'emporte sur la détection du navigateur ; sans réglage, on mémorise la langue détectée.
on('prefs', m => {
  if (LANGS.includes(m.lang)) {
    if (m.lang !== getLang()) { setLang(m.lang); applyStatic(); refreshGenerate(); refreshTable(); }
  } else {
    post({ type: 'lang-set', lang: getLang() });
  }
});

initLang();
applyStatic();
initGenerate();
initTable();
post({ type: 'prefs-get' });
post({ type: 'scan' });
