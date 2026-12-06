import assert from 'assert';
import { DICT, LANGS, initLang, getLang, setLang, t, tn, num, ratio, errorText } from '../src/i18n.js';

// Mêmes clés dans les deux langues
const en = Object.keys(DICT.en).sort(), fr = Object.keys(DICT.fr).sort();
assert.deepStrictEqual(en, fr, 'clés EN/FR identiques');
assert.deepStrictEqual(LANGS, ['en', 'fr']);

// Titres
const mem = {}; const store = { get: k => mem[k] || null, set: (k, v) => { mem[k] = v; } };
initLang(store); // pas de langue mémorisée : anglais par défaut (ou langue du navigateur : absente en Node)
assert.strictEqual(getLang(), 'en');
assert.strictEqual(t('app.title'), 'Black Is Black');
setLang('fr');
assert.strictEqual(t('app.title'), "Noir c'est noir");
assert.strictEqual(mem.lang, 'fr', 'langue mémorisée');
initLang(store);
assert.strictEqual(getLang(), 'fr', 'langue relue');

// Nombres localisés
assert.strictEqual(ratio(4.5), '4,50'); setLang('en'); assert.strictEqual(ratio(4.5), '4.50');
assert(num(1234.5).length > 0);

// Pluriels et variables
setLang('en');
assert(/1/.test(tn('table.count', 1, { m: 0 })));
assert(tn('checks.countMissing', 1) !== tn('checks.countMissing', 3));

// Chaque code d'erreur du sandbox / tokens a une traduction dans les deux langues
const codes = ['TOKENS_NOT_EDITABLE', 'SET_NOT_FOUND', 'WRITE_NOT_APPLIED', 'UNKNOWN_ACTION', 'VALUE_EMPTY', 'ALIAS_NOT_FOUND', 'ALIAS_MALFORMED', 'COLOR_INVALID', 'LOOP', 'NOT_FOUND', 'BAD_VALUE', 'UNEXPECTED'];
['en', 'fr'].forEach(l => {
  setLang(l);
  codes.forEach(c => {
    const s = errorText(c, { name: 'x', path: 'a → b', value: 'v', type: 'z', message: 'm' });
    assert(s && s.indexOf('err.') !== 0 && !/\{(name|path|value|type|message)\}/.test(s), l + ' ' + c + ' : ' + s);
  });
});
assert(errorText('CODE_INCONNU', {}).length > 0);
console.log('i18n OK');
