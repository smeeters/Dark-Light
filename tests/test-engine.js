import assert from 'assert';
import * as E from '../src/engine.js';

// Aller-retour hex → OKLCH → hex (tolérance 1)
for (let i = 0; i < 2000; i++) {
  const c = { r: Math.floor(Math.random() * 256), g: Math.floor(Math.random() * 256), b: Math.floor(Math.random() * 256) };
  const l = E.rgbToOklch(c);
  const back = E.oklchToRgb(l.L, l.C, l.h);
  assert(Math.abs(back.r - c.r) <= 1 && Math.abs(back.g - c.g) <= 1 && Math.abs(back.b - c.b) <= 1, JSON.stringify([c, back]));
}
assert.strictEqual(E.toHex(E.parseColor('#FFF')), '#ffffff');
assert.strictEqual(E.toHex(E.parseColor('rgba(10,20,30,0.5)')), '#0a141e80');
assert.strictEqual(E.parseColor('{color.primary}'), null);
assert(Math.abs(E.rgbToOklch({ r: 255, g: 255, b: 255 }).L - 1) < 1e-3);
assert(E.rgbToOklch({ r: 0, g: 0, b: 0 }).L < 1e-3);

// Palette dark type
const dark = [
  { key: 'bg', name: 'bg', hex: '#121212' },
  { key: 'surface', name: 'surface', hex: '#1e1e1e' },
  { key: 'border', name: 'border', hex: '#3a3a3a' },
  { key: 'text-muted', name: 'text-muted', hex: '#a0a0a0' },
  { key: 'text', name: 'text', hex: '#f5f5f5' },
  { key: 'accent', name: 'accent', hex: '#4c8dff' }
];
const flip = E.convertItems(dark);
console.log('flip   ', Object.fromEntries(Object.entries(flip).map(([k, v]) => [k, v.hex])));
// Les extrêmes sont échangés : fond clair, texte sombre
const L = (h) => E.rgbToOklch(E.parseColor(h)).L;
assert(L(flip.bg.hex) > 0.9 && L(flip.text.hex) < 0.25);
assert(L(flip.surface.hex) > L(flip.border.hex));
// La teinte de l'accent est conservée
const hue = (h) => E.rgbToOklch(E.parseColor(h)).h;
assert(Math.abs(hue(flip.accent.hex) - hue('#4c8dff')) < 3);

const keep = E.convertItems(dark, { accents: 'keep' });
assert.strictEqual(keep.accent.hex, '#4c8dff');
assert.strictEqual(keep.accent.method, 'keep');

const inv = E.convertItems(dark, { mode: 'invert' });
assert(Math.abs(L(inv.bg.hex) - (1 - L('#121212'))) < 0.02);

// Chroma
const desat = E.convertItems(dark, { chroma: 0.5 });
assert(E.rgbToOklch(E.parseColor(desat.accent.hex)).C < E.rgbToOklch(E.parseColor(flip.accent.hex)).C);

// Miroir d'échelle
const scale = ['050', '100', '200', '300', '400', '500', '600', '700', '800', '900'].map((s, i) => ({
  key: 'b' + s, path: 'Dark/Blue', name: s, hex: '#' + (i * 25).toString(16).padStart(2, '0').repeat(3)
}));
const mir = E.convertItems(scale, { mode: 'mirror' });
assert.strictEqual(mir.b050.hex, scale[9].hex);
assert.strictEqual(mir.b900.hex, scale[0].hex);
assert.strictEqual(mir.b300.hex, scale[6].hex);
assert.strictEqual(mir.b050.method, 'mirror');

// Alpha conservé
const al = E.convertItems([{ key: 'a', name: 'a', hex: '#00000080' }, { key: 'b', name: 'b', hex: '#ffffff' }]);
assert(al.a.hex.length === 9);

// Noms
assert.strictEqual(E.renameWord('Dark / Primary', 'dark', 'light'), 'Light / Primary');
assert.strictEqual(E.renameWord('dark-theme', 'Dark', 'Light'), 'light-theme');
assert.strictEqual(E.renameWord('DARK', 'dark', 'light'), 'LIGHT');
assert.strictEqual(E.renameWord('Brand', 'dark', 'light'), null);
assert.deepStrictEqual(E.pathPrefixes('Dark/Primary / Blue'), ['Dark', 'Dark/Primary', 'Dark/Primary/Blue']);
assert.deepStrictEqual(E.parseStep('primary-500'), { prefix: 'primary', step: 500 });
assert.strictEqual(E.parseStep('bg'), null);

assert(Math.abs(E.contrast('#000000', '#ffffff') - 21) < 1e-6);
assert.strictEqual(E.contrast('nope', '#fff'), null);
console.log('OK — tous les tests passent');
