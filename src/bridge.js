/* Petits utilitaires partagés par l'interface : DOM, messages vers le sandbox, crochets d'événements. */
export const $ = id => document.getElementById(id);

/** Envoie un message au plugin.js (sandbox). */
export function post(msg) { parent.postMessage(msg, '*'); }

/** Crée un élément : attrs.text = contenu texte, les autres clés = attributs. */
export function el(tag, attrs, kids) {
  const n = document.createElement(tag);
  Object.keys(attrs || {}).forEach(k => {
    if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]);
  });
  (kids || []).forEach(c => n.appendChild(c));
  return n;
}

let toastTimer = null;
export function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('cv-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('cv-show'), 2600);
}

/** Écrit un message d'état dans l'élément `id` (cls : 'ok' ou 'err'). */
export function setStatusIn(id, text, cls) {
  const s = $(id);
  s.textContent = text || '';
  s.className = cls ? 'cv-' + cls : '';
}

const hooks = {};
/** Abonne `fn` aux messages du sandbox de type `type`. */
export function on(type, fn) { (hooks[type] = hooks[type] || []).push(fn); }
export function emit(msg) { (hooks[msg.type] || []).forEach(fn => fn(msg)); }
