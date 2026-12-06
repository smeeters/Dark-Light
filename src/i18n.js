/* i18n — dictionnaire EN/FR, détection de la langue, nombres localisés.
 * Langue effective : préférence mémorisée > langue du navigateur > anglais.
 * Le sandbox (plugin.js) ne renvoie que des CODES d'erreur ; l'interface les traduit via `err.<CODE>`. */

export const LANGS = ['en', 'fr'];
export const DEFAULT_LANG = 'en';

const DICT = {
  en: {
    'app.title': 'Black Is Black',
    'lang.label': 'Language',
    'tabs.aria': 'Sections',
    'tab.gen': 'Generate',
    'tab.table': 'Table',
    'tab.checks': 'Checks',
    'sync.label': 'Sync from Penpot',
    'sync.tip': 'Re-read colors and tokens from Penpot',
    'sync.done': 'Synchronized with Penpot.',
    'sync.dropped': 'Synchronized — {n} pending change(s) dropped because they changed in Penpot.',

    // ---- Generate
    'gen.kindAria': 'Swatch type',
    'gen.kindColors': 'Library colors',
    'gen.kindTokens': 'Tokens (set)',
    'gen.source': 'Swatch to convert',
    'gen.from': 'Replace',
    'gen.to': 'With',
    'gen.method': 'Method',
    'gen.mode.flip': 'Balanced inversion (recommended)',
    'gen.mode.invert': 'Strict inversion (1 − lightness)',
    'gen.mode.mirror': 'Scale mirror (050 ↔ 900, 100 ↔ 800…)',
    'gen.chroma': 'Saturation',
    'gen.keep': 'Keep vivid colors (accents) as they are',
    'gen.preview': 'Preview',
    'gen.count': '{n} to convert',
    'gen.countAlias': '{n} to convert · {a} alias',
    'gen.legend': 'Contrast of the Light color on white and on black. AAA ≥ 7 · AA ≥ 4.5 · Large ≥ 3 (text of 24 px and larger). Click a Light color to adjust it.',
    'gen.destLabel': 'Destination: ',
    'gen.destRoot': '(root)',
    'gen.destSet': 'New set (inactive): ',
    'gen.go': 'Generate the {to} version',
    'gen.itemAlias': 'Alias ({value}) — copied as is',
    'gen.convertAria': 'Convert {name}',
    'gen.adjustTip': 'Adjust by hand',
    'gen.colorAria': '{to} color of {name}',
    'gen.noGroup': '(no group)',
    'gen.noUsable': 'No usable color',
    'gen.noSets': 'No color token set',
    'gen.emptySelection': 'No color in this selection.',
    'gen.emptyFile': 'No usable color in this file: {total} color(s), of which {noHex} gradient(s) or image(s) ignored; {linked} in linked libraries. If your swatches are tokens, choose “Tokens (set)”.',
    'gen.emptyColorsError': 'Error: {message}',
    'gen.emptyTokens': 'No color token in this set.',
    'gen.done.colors': '{created} color(s) created, {updated} updated.',
    'gen.done.tokens': '{created} token(s) created, {updated} updated.',

    // ---- contrast pills
    'level.AAA': 'AAA',
    'level.AA': 'AA',
    'level.LARGE': 'Large',
    'level.FAIL': 'Fail',
    'level.NONE': '—',

    // ---- Table
    'table.modesAria': 'Modes to compare',
    'table.dark': 'Dark mode (set)',
    'table.light': 'Light mode (set)',
    'table.choose': '— choose a set —',
    'table.noSets': 'No token sets',
    'table.settings': 'Contrast and backup settings',
    'table.textWords': 'Words that mark a text',
    'table.bgWords': 'Words that mark a background',
    'table.json': 'Settings (JSON) — copy to back up, paste to restore',
    'table.export': 'Show my settings',
    'table.import': 'Import',
    'table.copied': 'Settings copied.',
    'table.imported': 'Settings imported.',
    'table.importBad': '⚠ Unreadable settings (invalid JSON).',
    'table.heading': 'Tokens',
    'table.count.one': '{n} token · {m} with a missing mode',
    'table.count.other': '{n} tokens · {m} with a missing mode',
    'table.filter': 'Filter by name',
    'table.missingOnly': 'Missing only',
    'table.aria': 'Tokens by mode',
    'table.colToken': 'Token',
    'table.needTwo': 'You need at least two color token sets (one per mode). First create the Light version with the Generate tab.',
    'table.pickModes': 'Pick a set for Dark mode and another for Light mode.',
    'table.noTokens': 'No color token in these two sets.',
    'table.noMatch': 'No token matches the filter.',
    'cell.missing': 'missing',
    'cell.create': 'Create',
    'cell.enter': 'Enter',
    'cell.missingAria': '{mode} value missing for {name}',
    'edit.aria': 'Edit {name} ({set})',
    'edit.value': 'Value',
    'edit.pick': 'Pick a color',
    'edit.hint': 'Type a color (#1a2b3c) or “{” to pick an alias.',
    'edit.ok': 'Confirm',
    'edit.cancel': 'Cancel',
    'bar.apply': 'Apply',
    'bar.applyN': 'Apply ({n})',
    'bar.cancel': 'Cancel',
    'bar.applying': 'Applying…',
    'apply.ok': '{n} value(s) written to Penpot.',
    'apply.refused': '{n} value(s) written to Penpot, {m} refused: {reason}.',

    // ---- Checks
    'checks.completeness': 'Completeness',
    'checks.countMissing.one': '{n} missing',
    'checks.countMissing.other': '{n} missing',
    'checks.complete': 'complete',
    'checks.allExist': 'All tokens exist in both modes.',
    'checks.summary': '{n} token(s) in {from}, absent from {to}',
    'checks.prepare': 'Prepare creation in {to}',
    'checks.prepared': '{n} value(s) prepared — confirm them in the Table tab.',
    'checks.contrast': 'Text / background contrast',
    'checks.pairs': '{n} pair(s) · {m} below AA',
    'checks.legend': 'Each text is compared with each background, in both modes. AAA ≥ 7 · AA ≥ 4.5 · Large ≥ 3 (text of 24 px and larger). The weakest pairs come first. The words that mark a text or a background are set in the Table tab.',
    'checks.colPair': 'Pair',
    'checks.on': 'on {bg}',
    'checks.noPairs': 'No text / background pair found. Check the recognized words in the Table tab (Settings).',
    'checks.pickFirst': 'First choose the Dark and Light sets in the Table tab.',

    // ---- errors (codes sent by the sandbox or the logic modules)
    'err.TOKENS_NOT_EDITABLE': 'Tokens in this file cannot be edited (they come from an external library).',
    'err.SET_NOT_FOUND': 'set not found',
    'err.WRITE_NOT_APPLIED': 'Penpot did not apply the write',
    'err.UNKNOWN_ACTION': 'Unknown action: {type}. Reload the plugin.',
    'err.VALUE_EMPTY': 'Empty value.',
    'err.ALIAS_NOT_FOUND': 'Alias not found: {name}',
    'err.ALIAS_MALFORMED': 'Malformed alias: write {token.name}.',
    'err.COLOR_INVALID': 'Color not recognized (example: #1a2b3c).',
    'err.LOOP': 'Impossible alias — loop: {path}.',
    'err.NOT_FOUND': 'not found: {name}',
    'err.BAD_VALUE': 'value not recognized: {value}',
    'err.UNEXPECTED': '{message}',
  },
  fr: {
    'app.title': "Noir c'est noir",
    'lang.label': 'Langue',
    'tabs.aria': 'Sections',
    'tab.gen': 'Générer',
    'tab.table': 'Tableau',
    'tab.checks': 'Contrôles',
    'sync.label': 'Synchroniser depuis Penpot',
    'sync.tip': 'Relire les couleurs et les tokens depuis Penpot',
    'sync.done': 'Synchronisé avec Penpot.',
    'sync.dropped': 'Synchronisé — {n} modification(s) en attente écartée(s), car changée(s) dans Penpot.',

    'gen.kindAria': 'Type de nuancier',
    'gen.kindColors': 'Couleurs de la bibliothèque',
    'gen.kindTokens': 'Tokens (set)',
    'gen.source': 'Nuancier à convertir',
    'gen.from': 'Remplacer',
    'gen.to': 'Par',
    'gen.method': 'Méthode',
    'gen.mode.flip': 'Inversion équilibrée (recommandé)',
    'gen.mode.invert': 'Inversion stricte (1 − luminosité)',
    'gen.mode.mirror': 'Miroir d’échelle (050 ↔ 900, 100 ↔ 800…)',
    'gen.chroma': 'Saturation',
    'gen.keep': 'Garder les couleurs vives (accents) telles quelles',
    'gen.preview': 'Aperçu',
    'gen.count': '{n} à convertir',
    'gen.countAlias': '{n} à convertir · {a} alias',
    'gen.legend': 'Contraste de la couleur Light sur blanc et sur noir. AAA ≥ 7 · AA ≥ 4,5 · Gros ≥ 3 (texte de 24 px et plus). Clique sur une couleur Light pour l’ajuster.',
    'gen.destLabel': 'Destination : ',
    'gen.destRoot': '(racine)',
    'gen.destSet': 'Nouveau set (inactif) : ',
    'gen.go': 'Générer la version {to}',
    'gen.itemAlias': 'Alias ({value}) — copié tel quel',
    'gen.convertAria': 'Convertir {name}',
    'gen.adjustTip': 'Ajuster à la main',
    'gen.colorAria': 'Couleur {to} de {name}',
    'gen.noGroup': '(sans groupe)',
    'gen.noUsable': 'Aucune couleur utilisable',
    'gen.noSets': 'Aucun set de tokens couleur',
    'gen.emptySelection': 'Aucune couleur dans cette sélection.',
    'gen.emptyFile': 'Aucune couleur utilisable dans ce fichier : {total} couleur(s), dont {noHex} dégradé(s) ou image(s) ignoré(s) ; {linked} dans les bibliothèques liées. Si tes nuanciers sont des tokens, choisis « Tokens (set) ».',
    'gen.emptyColorsError': 'Erreur : {message}',
    'gen.emptyTokens': 'Aucun token couleur dans ce set.',
    'gen.done.colors': '{created} couleur(s) créée(s), {updated} mise(s) à jour.',
    'gen.done.tokens': '{created} token(s) créé(s), {updated} mis à jour.',

    'level.AAA': 'AAA',
    'level.AA': 'AA',
    'level.LARGE': 'Gros',
    'level.FAIL': 'Échec',
    'level.NONE': '—',

    'table.modesAria': 'Modes à comparer',
    'table.dark': 'Mode Dark (set)',
    'table.light': 'Mode Light (set)',
    'table.choose': '— choisir un set —',
    'table.noSets': 'Aucun set de tokens',
    'table.settings': 'Réglages des contrastes et sauvegarde',
    'table.textWords': 'Mots qui désignent un texte',
    'table.bgWords': 'Mots qui désignent un fond',
    'table.json': 'Réglages (JSON) — à copier pour sauvegarder, à coller pour restaurer',
    'table.export': 'Afficher mes réglages',
    'table.import': 'Importer',
    'table.copied': 'Réglages copiés.',
    'table.imported': 'Réglages importés.',
    'table.importBad': '⚠ Réglages illisibles (JSON invalide).',
    'table.heading': 'Tokens',
    'table.count.one': '{n} token · {m} avec un mode manquant',
    'table.count.other': '{n} tokens · {m} avec un mode manquant',
    'table.filter': 'Filtrer par nom',
    'table.missingOnly': 'Manquants seulement',
    'table.aria': 'Tokens par mode',
    'table.colToken': 'Token',
    'table.needTwo': 'Il faut au moins deux sets de tokens couleur (un par mode). Crée d’abord la version Light avec l’onglet Générer.',
    'table.pickModes': 'Choisis un set pour le mode Dark et un autre pour le mode Light.',
    'table.noTokens': 'Aucun token couleur dans ces deux sets.',
    'table.noMatch': 'Aucun token ne correspond au filtre.',
    'cell.missing': 'manquant',
    'cell.create': 'Créer',
    'cell.enter': 'Saisir',
    'cell.missingAria': 'Valeur {mode} manquante pour {name}',
    'edit.aria': 'Modifier {name} ({set})',
    'edit.value': 'Valeur',
    'edit.pick': 'Choisir une couleur',
    'edit.hint': 'Saisis une couleur (#1a2b3c) ou « { » pour choisir un alias.',
    'edit.ok': 'Valider',
    'edit.cancel': 'Annuler',
    'bar.apply': 'Appliquer',
    'bar.applyN': 'Appliquer ({n})',
    'bar.cancel': 'Annuler',
    'bar.applying': 'Application…',
    'apply.ok': '{n} valeur(s) écrite(s) dans Penpot.',
    'apply.refused': '{n} valeur(s) écrite(s) dans Penpot, {m} refusée(s) : {reason}.',

    'checks.completeness': 'Complétude',
    'checks.countMissing.one': '{n} manquant',
    'checks.countMissing.other': '{n} manquants',
    'checks.complete': 'complet',
    'checks.allExist': 'Tous les tokens existent dans les deux modes.',
    'checks.summary': '{n} token(s) dans {from}, absent(s) de {to}',
    'checks.prepare': 'Préparer la création dans {to}',
    'checks.prepared': '{n} valeur(s) préparée(s) — à valider dans l’onglet Tableau.',
    'checks.contrast': 'Contrastes texte / fond',
    'checks.pairs': '{n} paire(s) · {m} sous AA',
    'checks.legend': 'Chaque texte est comparé à chaque fond, dans les deux modes. AAA ≥ 7 · AA ≥ 4,5 · Gros ≥ 3 (texte de 24 px et plus). Les paires les plus faibles sont en premier. Les mots qui désignent un texte ou un fond se règlent dans l’onglet Tableau.',
    'checks.colPair': 'Paire',
    'checks.on': 'sur {bg}',
    'checks.noPairs': 'Aucune paire texte / fond trouvée. Vérifie les mots reconnus dans l’onglet Tableau (Réglages).',
    'checks.pickFirst': 'Choisis d’abord les sets Dark et Light dans l’onglet Tableau.',

    'err.TOKENS_NOT_EDITABLE': 'Les tokens de ce fichier ne sont pas modifiables (ils viennent d’une bibliothèque externe).',
    'err.SET_NOT_FOUND': 'set introuvable',
    'err.WRITE_NOT_APPLIED': 'écriture non prise en compte par Penpot',
    'err.UNKNOWN_ACTION': 'Action inconnue : {type}. Recharge le plugin.',
    'err.VALUE_EMPTY': 'Valeur vide.',
    'err.ALIAS_NOT_FOUND': 'Alias introuvable : {name}',
    'err.ALIAS_MALFORMED': 'Alias mal formé : écris {nom.du.token}.',
    'err.COLOR_INVALID': 'Couleur non reconnue (exemple : #1a2b3c).',
    'err.LOOP': 'Alias impossible — boucle : {path}.',
    'err.NOT_FOUND': 'introuvable : {name}',
    'err.BAD_VALUE': 'valeur non reconnue : {value}',
    'err.UNEXPECTED': '{message}',
  },
};
export { DICT };

function detectBrowserLang() {
  try {
    const langs = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || [];
    for (const l of langs) {
      const base = String(l || '').slice(0, 2).toLowerCase();
      if (LANGS.includes(base)) return base;
    }
  } catch (e) { /* noop */ }
  return DEFAULT_LANG;
}

let current = null;
let activeStore = null;

/** `custom` : accesseur optionnel { get(key), set(key, value) } (ex. penpot.localStorage dans le sandbox).
 *  Sans accesseur : window.localStorage s'il est disponible. */
function makeStore(custom) {
  if (custom) return custom;
  try {
    if (typeof localStorage !== 'undefined') return { get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v) };
  } catch (e) { /* noop */ }
  return { get: () => null, set: () => {} };
}

export function initLang(store) {
  activeStore = makeStore(store);
  let saved = null;
  try { saved = activeStore.get('lang'); } catch (e) { /* noop */ }
  current = LANGS.includes(saved) ? saved : detectBrowserLang();
  return current;
}
export function getLang() { return current || initLang(); }
export function setLang(lang) {
  if (!LANGS.includes(lang)) return getLang();
  current = lang;
  try { (activeStore || makeStore()).set('lang', lang); } catch (e) { /* noop */ }
  return current;
}

/** Traduction + interpolation `{var}`. Retombe sur l'anglais, puis sur la clé. */
export function t(key, vars) {
  const lang = getLang();
  let str = (DICT[lang] && DICT[lang][key]) ?? DICT.en[key] ?? key;
  if (vars) for (const k in vars) str = str.split('{' + k + '}').join(String(vars[k]));
  return str;
}
/** Pluriel : clé `<key>.one` si n === 1, sinon `<key>.other` ; `{n}` est injecté. */
export function tn(key, n, vars) { return t(key + (n === 1 ? '.one' : '.other'), Object.assign({ n }, vars)); }
/** Nombre décimal localisé : 4.5 -> « 4.5 » (EN) / « 4,5 » (FR). */
export function num(n) { const s = String(n); return getLang() === 'fr' ? s.replace('.', ',') : s; }
/** Ratio de contraste à 2 décimales, localisé. */
export function ratio(n) { return num(Number(n).toFixed(2)); }

/** Traduit une erreur renvoyée par le sandbox ou par les modules de logique : { code, vars }. */
export function errorText(code, vars) {
  const key = 'err.' + code;
  return DICT.en[key] ? t(key, vars) : t('err.UNEXPECTED', { message: (vars && vars.message) || code });
}

export default { LANGS, DEFAULT_LANG, DICT, initLang, getLang, setLang, t, tn, num, ratio, errorText };
