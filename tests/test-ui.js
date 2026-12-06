import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';
import { build } from 'vite';
import { DICT } from '../src/i18n.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EN = DICT.en, FR = DICT.fr;
const fill = (s, v) => Object.keys(v || {}).reduce((a, k) => a.split('{' + k + '}').join(String(v[k])), s);

// Interface : construite en IIFE par Vite (en mémoire) puis injectée dans index.html, comme dans Penpot.
const out = await build({
  root, configFile: false, logLevel: 'silent', publicDir: false,
  build: { write: false, lib: { entry: path.join(root, 'src/main.js'), formats: ['iife'], name: 'BlackIsBlackUI', fileName: 'ui' }, cssCodeSplit: false }
});
const outputs = [].concat(out)[0].output;
const jsCode = outputs.find(o => o.type === 'chunk').code;
const pluginCode = fs.readFileSync(path.join(root, 'docs/plugin.js'), 'utf8');
assert(!/^\s*(import|export)\s/m.test(pluginCode), 'docs/plugin.js ne contient ni import ni export');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<script type="module"[^>]*><\/script>/, () => '<script>' + jsCode.replace(/<\/script>/g, '<\\/script>') + '</script>');
// ---------- Faux Penpot ----------
const lib = {
  colors: [
    { id: '1', name: '050', path: 'Dark / Blue', color: '#0b1220', opacity: 1 },
    { id: '2', name: '500', path: 'Dark / Blue', color: '#3b82f6', opacity: 1 },
    { id: '3', name: '900', path: 'Dark / Blue', color: '#dbe7ff', opacity: 1 },
    { id: '4', name: 'bg', path: 'Dark', color: '#121212', opacity: 1 },
    { id: '5', name: 'text', path: 'Dark', color: '#f5f5f5', opacity: 1 },
    { id: '6', name: 'brand', path: 'Marque', color: '#ff00aa', opacity: 1 }
  ],
  createColor() { const c = { id: 'n' + this.colors.length, name: 'New', path: '', color: '#000000', opacity: 1 }; this.colors.push(c); return c; },
  tokens: {
    isEditableTokens: true,
    sets: [{ id: 's1', name: 'Dark', tokens: [
      { type: 'color', name: 'color.bg', value: '#121212' },
      { type: 'color', name: 'color.text', value: '#f5f5f5' },
      { type: 'color', name: 'color.link', value: '{color.accent}' },
      { type: 'spacing', name: 'space.1', value: '4' }
    ], addToken(t) { this.tokens.push(Object.assign({}, t)); return t; } }],
    addSet({ name }) { const s = { id: 's' + (this.sets.length + 1), name, tokens: [], addToken(t) { this.tokens.push(Object.assign({}, t)); return t; } }; this.sets.push(s); return s; }
  }
};
let uiHandler = null;
const sent = [];
const penpot = {
  theme: 'dark', library: { local: lib },
  ui: { open() {}, sendMessage(m) { sent.push(m); dom.window.dispatchEvent(new dom.window.MessageEvent('message', { data: m, source: dom.window })); }, onMessage(cb) { uiHandler = cb; } },
  on() {},
  localStorage: { _d: {}, getItem(k) { return this._d[k] || ''; }, setItem(k, v) { this._d[k] = String(v); } }
};

// ---------- UI ----------
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'http://localhost/index.html', beforeParse(w) { Object.defineProperty(w.navigator, 'languages', { value: ['en-US'] }); } });
// parent.postMessage → plugin.js
dom.window.parent.postMessage = (m) => uiHandler && uiHandler(JSON.parse(JSON.stringify(m)));
// plugin.js chargé après l'UI (comme dans Penpot)
new Function('penpot', pluginCode)(penpot);
dom.window.parent.postMessage({ type: 'prefs-get' });
dom.window.parent.postMessage({ type: 'scan' });

const d = dom.window.document;
const $ = (id) => d.getElementById(id);

// 1) Couleurs : le groupe "Dark" est présélectionné, 5 lignes
assert.strictEqual($('source').value, 'Dark');
assert.strictEqual(d.querySelectorAll('.cv-item').length, 5);
assert(!$('go').disabled);
assert.strictEqual($('from').value.toLowerCase(), 'dark');
assert.strictEqual($('go').textContent, fill(EN['gen.go'], { to: 'Light' }));
assert(d.querySelectorAll('.cv-pill').length === 10, 'deux pastilles de contraste par ligne');
assert.strictEqual(d.querySelector('title').textContent, 'Black Is Black');
assert.strictEqual(d.querySelector('header h1').textContent, 'Black Is Black');
assert(!/\bv?\d+\.\d+\.\d+\b/.test(d.querySelector('header').textContent), 'aucun numéro de version dans l\'en-tête');

// 2) Génération
$('go').click();
const light = lib.colors.filter(c => /^Light/.test(c.path));
console.log(light.map(c => `${c.path} | ${c.name} | ${c.color}`).join('\n'));
assert.strictEqual(light.length, 5);
assert(light.some(c => c.path === 'Light / Blue' || c.path === 'Light/Blue'), 'groupe renommé');
const bg = light.find(c => c.name === 'bg'), tx = light.find(c => c.name === 'text');
assert.strictEqual(bg.color, '#f5f5f5'); assert.strictEqual(tx.color, '#121212');
assert.strictEqual(lib.colors.find(c => c.id === '6').color, '#ff00aa'); // hors sélection : intact
assert.strictEqual(lib.colors.find(c => c.id === '4').color, '#121212'); // source intacte
const done = sent.filter(m => m.type === 'done').pop();
assert.deepStrictEqual([done.created, done.updated], [5, 0]);

// 3) Relance : idempotent (mise à jour, pas de doublons)
const before = lib.colors.length;
$('go').click();
assert.strictEqual(lib.colors.length, before);
assert.deepStrictEqual([sent.filter(m => m.type === 'done').pop().created, sent.filter(m => m.type === 'done').pop().updated], [0, 5]);

// 4) Miroir d'échelle sur le groupe Blue
$('source').value = 'Dark/Blue'; $('source').dispatchEvent(new dom.window.Event('change'));
$('mode').value = 'mirror'; $('mode').dispatchEvent(new dom.window.Event('change'));
const hexes = [...d.querySelectorAll('.cv-item')].map(r => r.querySelector('.cv-hx').textContent);
console.log('miroir', hexes);
assert.deepStrictEqual(hexes, ['#dbe7ff', '#3b82f6', '#0b1220']);

// 5) Tokens
[...d.querySelectorAll('#kind button')][1].click();
assert.strictEqual($('source').value, 'Dark');
assert.strictEqual(d.querySelectorAll('.cv-item').length, 3); // 2 couleurs + 1 alias (spacing exclu)
$('mode').value = 'flip'; $('mode').dispatchEvent(new dom.window.Event('change'));
$('go').click();
const ls = lib.tokens.sets.find(s => s.name === 'Light');
assert(ls, 'set Light créé');
assert.deepStrictEqual(ls.tokens.map(t => [t.name, t.value]).sort(), [['color.bg', '#f5f5f5'], ['color.link', '{color.accent}'], ['color.text', '#121212']]);
assert.strictEqual(lib.tokens.sets[0].tokens[0].value, '#121212');

// 6) Tokens non modifiables
lib.tokens.isEditableTokens = false;
dom.window.parent.postMessage({ type: 'scan' });
assert($('go').disabled);

// ---------- 7) Tableau, édition, complétude, contrastes ----------
lib.tokens.isEditableTokens = true;
const mk = (name, tokens) => ({ id: 'x' + name, name, tokens, addToken(t) { this.tokens.push(Object.assign({}, t)); return t; } });
lib.tokens.sets.push(mk('Fondations', [{ type: 'color', name: 'color.accent', value: '#3b82f6' }]));
lib.tokens.sets.find(s => s.name === 'Dark').tokens.push({ type: 'color', name: 'color.only', value: '#123456' });
dom.window.parent.postMessage({ type: 'scan' });

const win = dom.window;
const click = (n) => n.dispatchEvent(new win.MouseEvent('click', { bubbles: true }));
click($('tab-table'));
assert(!$('p-table').hidden && $('p-gen').hidden);
assert.strictEqual($('t-dark').value, 'Dark'); assert.strictEqual($('t-light').value, 'Light');
const trows = () => [...d.querySelectorAll('#t-rows .cv-row:not(.cv-hrow)')];
assert.deepStrictEqual(trows().map(r => r.querySelector('.cv-tok').textContent), ['color.bg', 'color.link', 'color.only', 'color.text']);
assert.strictEqual(d.querySelectorAll('#t-rows .cv-miss').length, 1, 'une cellule manquante (color.only dans Light)');
assert.strictEqual($('t-count').textContent, fill(EN['table.count.other'], { n: 4, m: 1 }));
assert(d.querySelectorAll('#t-rows .cv-dotc').length >= 7);

// Création d'une valeur manquante (conversion automatique), puis Appliquer
click(d.querySelector('#t-rows .cv-miss'));
assert.strictEqual($('t-apply').textContent, fill(EN['bar.applyN'], { n: 1 }));
assert(!$('t-apply').disabled);
click($('t-apply'));
const lightSet = lib.tokens.sets.find(s => s.name === 'Light');
const made = lightSet.tokens.find(t => t.name === 'color.only');
assert(made && /^#[0-9a-f]{6}$/.test(made.value), 'color.only créé dans Light');
assert.strictEqual($('t-apply').textContent, EN['bar.apply']); assert($('t-apply').disabled);
assert.strictEqual(d.querySelectorAll('#t-rows .cv-miss').length, 0);

// Édition avec alias et autocomplétion
const rowOf = (name) => trows().find(r => r.querySelector('.cv-tok').textContent === name);
const type = (input, value) => { input.value = value; input.setSelectionRange(value.length, value.length); input.dispatchEvent(new win.Event('input', { bubbles: true })); };
const key = (input, k) => input.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
click(rowOf('color.text').querySelectorAll('.cv-cell')[0]);
let input = d.querySelector('#t-rows .cv-edit input[type=text]');
assert(input, 'éditeur ouvert');
type(input, '{color.b');
const sugg = [...d.querySelectorAll('#t-rows .cv-sugg li')].map(li => li.textContent);
assert(sugg.includes('color.bg'), 'suggestion color.bg');
assert(!sugg.includes('color.text'), 'pas de suggestion du token lui-même');
key(input, 'Enter');
assert.strictEqual(input.value, '{color.bg}');
click([...d.querySelectorAll('#t-rows .cv-edit .cv-btn')].find(b => b.textContent === EN['edit.ok']));
assert.strictEqual($('t-apply').textContent, fill(EN['bar.applyN'], { n: 1 }));
assert(rowOf('color.text').querySelectorAll('.cv-cell')[0].classList.contains('cv-pend'));

// Alias introuvable et boucle refusés
click(rowOf('color.bg').querySelectorAll('.cv-cell')[0]);
input = d.querySelector('#t-rows .cv-edit input[type=text]');
type(input, '{nope}'); key(input, 'Enter');
assert(/not found/i.test(d.querySelector('#t-rows .cv-edit-m').textContent));
type(input, '{color.text}'); key(input, 'Enter');
assert(/loop/i.test(d.querySelector('#t-rows .cv-edit-m').textContent), 'boucle détectée');
type(input, 'rouge'); key(input, 'Enter');
assert(/not recognized/i.test(d.querySelector('#t-rows .cv-edit-m').textContent));
key(input, 'Escape');
assert(!d.querySelector('#t-rows .cv-edit'));
assert.strictEqual($('t-apply').textContent, fill(EN['bar.applyN'], { n: 1 }));

// Synchroniser : une modification en attente dont la base a changé dans Penpot est écartée
lib.tokens.sets.find(s => s.name === 'Dark').tokens.find(t => t.name === 'color.text').value = '#eeeeee';
click($('sync'));
assert.strictEqual($('t-apply').textContent, EN['bar.apply'], 'modification périmée écartée');
assert(/dropped/.test($('toast').textContent));
assert(!$('sync').disabled);
const darkText = rowOf('color.text').querySelectorAll('.cv-cell')[0].textContent;
assert(darkText.includes('#eeeeee'), 'le tableau relit la valeur de Penpot');

// Appliquer une valeur couleur via le sélecteur
click(rowOf('color.text').querySelectorAll('.cv-cell')[1]);
input = d.querySelector('#t-rows .cv-edit input[type=text]');
const pk = d.querySelector('#t-rows .cv-edit input[type=color]');
pk.value = '#101010'; pk.dispatchEvent(new win.Event('input', { bubbles: true }));
assert.strictEqual(input.value, '#101010');
key(input, 'Enter'); click($('t-apply'));
assert.strictEqual(lightSet.tokens.find(t => t.name === 'color.text').value, '#101010');

// Filtre et manquants
$('t-filter').value = 'only'; $('t-filter').dispatchEvent(new win.Event('input'));
assert.strictEqual(trows().length, 1);
$('t-filter').value = ''; $('t-filter').dispatchEvent(new win.Event('input'));

// Contrôles : complétude et contrastes
lib.tokens.sets.find(s => s.name === 'Light').tokens.push({ type: 'color', name: 'color.light-only', value: '#abcdef' });
click($('sync'));
click($('tab-checks'));
assert(!$('p-checks').hidden);
assert(/color\.light-only/.test($('c-complete').textContent) && /absent from Dark/.test($('c-complete').textContent));
const krows = [...d.querySelectorAll('#k-rows .cv-krow:not(.cv-hrow)')];
assert.strictEqual(krows.length, 1);
assert(krows[0].textContent.includes('color.text') && krows[0].textContent.includes('color.bg'));
assert.strictEqual(krows[0].querySelectorAll('.cv-pill').length, 2);
assert(/pair\(s\)/.test($('k-count').textContent));

// Réglages mémorisés localement
click($('tab-table'));
$('t-text').value = 'texte, foo'; $('t-text').dispatchEvent(new win.Event('change'));
assert(JSON.parse(penpot.localStorage.getItem('caravage.prefs')).text === 'texte, foo');
assert.strictEqual(JSON.parse(penpot.localStorage.getItem('caravage.prefs')).dark, 'Dark');

// Tokens non modifiables : Appliquer reste bloqué
lib.tokens.isEditableTokens = false;
click($('sync'));
click(rowOf('color.bg').querySelectorAll('.cv-cell')[1]);
input = d.querySelector('#t-rows .cv-edit input[type=text]');
type(input, '#ffffff'); key(input, 'Enter');
assert($('t-apply').disabled);


// ---------- 8) Langue : sélecteur EN/FR, mémorisé, tout se traduit ----------
$('t-text').value = 'text, texte'; $('t-text').dispatchEvent(new win.Event('change'));
const hdr = d.querySelector('header');
assert(hdr.querySelector('.lang') && hdr.querySelector('.lang').parentElement === hdr, 'sélecteur dans la ligne du titre');
assert.strictEqual($('lang-en').getAttribute('aria-pressed'), 'true');
click($('lang-fr'));
assert.strictEqual($('lang-fr').getAttribute('aria-pressed'), 'true');
assert.strictEqual(d.documentElement.lang, 'fr');
assert.strictEqual(d.querySelector('header h1').textContent, "Noir c'est noir");
assert.strictEqual(d.title, "Noir c'est noir");
assert.strictEqual(penpot.localStorage.getItem('lang'), 'fr', 'langue mémorisée côté Penpot');
click($('tab-checks'));
assert(/absent\(s\) de Dark/.test($('c-complete').textContent), 'panneau complétude traduit');
assert(/paire\(s\)/.test($('k-count').textContent), 'panneau contraste traduit');
assert(/\d,\d\d/.test($('k-rows').textContent), 'nombres localisés (virgule)');
click($('tab-table'));
assert.strictEqual($('t-apply').textContent, fill(FR['bar.applyN'], { n: 1 }));
// Export JSON : clés stables, indépendantes de la langue
click($('t-export'));
assert.deepStrictEqual(Object.keys(JSON.parse($('t-json').value)).sort(), ['bg', 'dark', 'light', 'text']);
click($('tab-gen'));
lib.tokens.isEditableTokens = true; click($('sync'));
assert.strictEqual($('go').textContent, fill(FR['gen.go'], { to: 'Light' }));
click($('lang-en'));
assert.strictEqual(d.querySelector('header h1').textContent, 'Black Is Black');

// Erreur du sandbox : transmise en code, traduite côté interface
penpot.ui.sendMessage({ type: 'error', code: 'TOKENS_NOT_EDITABLE', vars: {} });
assert.strictEqual($('status').textContent, EN['err.TOKENS_NOT_EDITABLE']);
click($('lang-fr'));
penpot.ui.sendMessage({ type: 'error', code: 'TOKENS_NOT_EDITABLE', vars: {} });
assert.strictEqual($('status').textContent, FR['err.TOKENS_NOT_EDITABLE']);

// Nouvelle ouverture : la langue mémorisée est relue
const stored = penpot.localStorage.getItem('lang');
assert.strictEqual(stored, 'fr');

console.log('OK — interface et écriture simulées');
process.exit(0);
