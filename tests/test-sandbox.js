import fs from 'fs';
import path from 'path';
import assert from 'assert';
import vm from 'vm';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const code = fs.readFileSync(path.join(root, 'docs/plugin.js'), 'utf8');

// Penpot exécute plugin.js via un eval restreint : aucun import/export, évaluable tel quel.
assert(!/^\s*(import|export)\s/m.test(code), 'ni import ni export');
assert(!/\bimport\s*\(/.test(code), 'pas d\'import dynamique');
new vm.Script(code); // syntaxe valide en script classique

function fakePenpot(over) {
  const sent = [], opened = [], store = Object.assign({}, over && over.store);
  let handler = null;
  const mkSet = (name, tokens) => ({ id: name, name, active: false, tokens, addToken(t) { this.tokens.push(Object.assign({}, t)); return t; } });
  const lib = {
    colors: [],
    createColor() { const c = { id: 'c' + this.colors.length, name: '', path: '', color: '#000000', opacity: 1 }; this.colors.push(c); return c; },
    tokens: { isEditableTokens: true, sets: [mkSet('Dark', [{ type: 'color', name: 'a', value: '#111111' }])], addSet({ name }) { const s = mkSet(name, []); this.sets.push(s); return s; } }
  };
  const penpot = {
    library: { local: lib, connected: [] },
    ui: { open(title, url, size) { opened.push({ title, url, size }); }, sendMessage(m) { sent.push(m); }, onMessage(f) { handler = f; } },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); } }
  };
  return { penpot, sent, opened, store, lib, send: m => handler(JSON.parse(JSON.stringify(m))) };
}
const run = (f) => (0, eval)('(function(penpot){' + code + '\n})')(f.penpot); // eval indirect, comme Penpot

// Titre de la fenêtre : anglais par défaut, français si la langue mémorisée est fr
let f = fakePenpot(); run(f);
assert.strictEqual(f.opened[0].title, 'Black Is Black');
assert.strictEqual(f.opened[0].url, 'index.html');
assert.deepStrictEqual(f.opened[0].size, { width: 520, height: 780 });
f = fakePenpot({ store: { lang: 'fr' } }); run(f);
assert.strictEqual(f.opened[0].title, "Noir c'est noir");

// Réglages et langue
f = fakePenpot(); run(f);
f.send({ type: 'lang-set', lang: 'fr' });
f.send({ type: 'prefs-set', data: '{"dark":"Dark"}' });
f.send({ type: 'prefs-get' });
const p = f.sent.pop();
assert.strictEqual(p.type, 'prefs'); assert.strictEqual(p.lang, 'fr'); assert.strictEqual(p.data, '{"dark":"Dark"}');
assert.strictEqual(f.store['caravage.prefs'], '{"dark":"Dark"}');

// Scan : isEditableTokens absent = éditable ; false = non
f.send({ type: 'scan' });
assert.strictEqual(f.sent.pop().editableTokens, true);
delete f.lib.tokens.isEditableTokens; f.send({ type: 'scan' });
assert.strictEqual(f.sent.pop().editableTokens, true);
f.lib.tokens.isEditableTokens = false; f.send({ type: 'scan' });
assert.strictEqual(f.sent.pop().editableTokens, false);

// Erreurs : codes + variables, jamais de phrase
f.send({ type: 'apply-tokens', setName: 'X', tokens: [] });
let e = f.sent.find(m => m.type === 'error');
assert.deepStrictEqual([e.code, typeof e.vars], ['TOKENS_NOT_EDITABLE', 'object']);
f.send({ type: 'apply-edits', edits: [] });
assert.strictEqual(f.sent.filter(m => m.type === 'error').pop().code, 'TOKENS_NOT_EDITABLE');
f.send({ type: 'nope' });
e = f.sent.filter(m => m.type === 'error').pop();
assert.deepStrictEqual([e.code, e.vars.type], ['UNKNOWN_ACTION', 'nope']);

// apply-edits : création, mise à jour, set introuvable, écriture non prise en compte
f.lib.tokens.isEditableTokens = true; f.sent.length = 0;
f.send({ type: 'apply-edits', edits: [
  { setName: 'Dark', name: 'a', value: '#222222' }, { setName: 'Dark', name: 'b', value: '#333333' }, { setName: 'Absent', name: 'z', value: '#000000' }] });
let d = f.sent.find(m => m.type === 'edits-done');
assert.deepStrictEqual([d.created, d.updated], [1, 1]);
assert.deepStrictEqual(d.failed.map(x => x.code), ['SET_NOT_FOUND']);
// jeton dont l'écriture est silencieusement ignorée (anciennes versions) → relecture
const dark = f.lib.tokens.sets[0];
Object.defineProperty(dark.tokens[0], 'value', { get: () => '#999999', set() {}, configurable: true });
f.sent.length = 0;
f.send({ type: 'apply-edits', edits: [{ setName: 'Dark', name: 'a', value: '#444444' }] });
d = f.sent.find(m => m.type === 'edits-done');
assert.deepStrictEqual(d.failed.map(x => x.code), ['WRITE_NOT_APPLIED']);

console.log('OK — sandbox');
