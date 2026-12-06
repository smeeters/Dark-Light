import assert from 'assert';
import * as T from '../src/tokens.js';

const sets = [
  { name: 'Fondations', tokens: [{ name: 'blue.500', value: '#3b82f6' }, { name: 'gray.900', value: '#111111' }, { name: 'gray.050', value: '#f5f5f5' }] },
  { name: 'Dark', tokens: [
    { name: 'color.bg', value: '{gray.900}' }, { name: 'color.surface', value: '#1e1e1e' },
    { name: 'color.text', value: '{gray.050}' }, { name: 'color.text.muted', value: '#6b6b6b' },
    { name: 'color.accent', value: '{blue.500}' }, { name: 'color.dark-only', value: '#123456' }] },
  { name: 'Light', tokens: [
    { name: 'color.bg', value: '#ffffff' }, { name: 'color.surface', value: '#f0f0f0' },
    { name: 'color.text', value: '#111111' }, { name: 'color.text.muted', value: '#8a8a8a' },
    { name: 'color.accent', value: '{blue.500}' }, { name: 'color.light-only', value: '#abcdef' }] }
];

// Résolution : alias vers un set partagé
const rows = T.buildRows(sets, 'Dark', 'Light');
const by = (n) => rows.find(r => r.name === n);
assert.strictEqual(by('color.bg').dark.hex, '#111111');
assert(by('color.bg').dark.alias && !by('color.bg').light.alias);
assert.strictEqual(by('color.accent').light.hex, '#3b82f6');

// Complétude dans les deux sens
const c = T.completeness(rows);
assert.deepStrictEqual(c.onlyDark, ['color.dark-only']);
assert.deepStrictEqual(c.onlyLight, ['color.light-only']);
assert.strictEqual(by('color.light-only').dark.present, false);

// Contraste par convention texte / fond
const text = T.parseList('text, texte, fg'), bg = T.parseList('bg background fond surface');
assert.strictEqual(T.classify('color.text.muted', text, bg), 'text');
assert.strictEqual(T.classify('color.surface', text, bg), 'bg');
assert.strictEqual(T.classify('color.accent', text, bg), null);
const pairs = T.contrastRows(rows, text, bg);
assert.strictEqual(pairs.length, 4); // 2 textes × 2 fonds
assert(pairs[0].dark <= pairs[pairs.length - 1].dark || pairs[0].light <= pairs[pairs.length - 1].light, 'les pires paires en premier');
const tm = pairs.find(p => p.text === 'color.text.muted' && p.bg === 'color.bg');
assert(tm.dark > 3 && tm.dark < 4.5 && tm.light < 4.5);

// Validation de valeur
const exists = (n) => n === 'blue.500';
assert.deepStrictEqual(T.validateValue('#ABC', exists), { value: '#aabbcc' });
assert.deepStrictEqual(T.validateValue('{ blue.500 }', exists), { value: '{blue.500}' });
assert(T.validateValue('{nope}', exists).error);
assert(T.validateValue('{blue', exists).error);
assert(T.validateValue('rouge', exists).error);
assert(T.validateValue('', exists).error);

// Boucle d'alias
assert(T.checkEdit(sets, 'Dark', 'Light', 'color.bg', '{color.surface}') === null);
const loop = T.applyToSets(sets, 'Dark', 'color.surface', '{color.bg}');
assert((T.checkEdit(loop, 'Dark', 'Light', 'color.bg', '{color.surface}') || {}).code === 'LOOP');
assert((T.checkEdit(sets, 'Dark', 'Light', 'color.bg', '{inconnu}') || {}).code === 'NOT_FOUND');

// Autocomplétion
assert.deepStrictEqual(T.suggest(['color.bg', 'color.text', 'gray.900', 'color.bg'], 'col', 5), ['color.bg', 'color.text']);
assert.deepStrictEqual(T.suggest(['a.b', 'x.ab'], 'ab', 5), ['x.ab']);
assert.strictEqual(T.suggest(['t1', 't2', 't3'], '', 2).length, 2);

// Création des manquants par conversion
const toLight = T.convertMissing(rows, 'dark');
assert.deepStrictEqual(toLight.map(x => x.name), ['color.dark-only']);
assert.strictEqual(toLight[0].mode, 'light');
assert(/^#[0-9a-f]{6}$/.test(toLight[0].value));
const toDark = T.convertMissing(rows, 'light');
assert.deepStrictEqual(toDark.map(x => x.name), ['color.light-only']);
assert.strictEqual(toDark[0].mode, 'dark');

console.log('OK — logique des tokens');
