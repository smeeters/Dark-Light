# Noir c'est noir

🇬🇧 [English version](README.en.md)

Plugin Penpot : génère la **version Light d'un nuancier Dark** (couleurs de bibliothèque ou tokens couleur), édite le tableau de tokens Dark / Light, et contrôle la complétude et le contraste texte/fond dans les deux modes.

## Ce qu'il fait

- **Générer** : convertit un nuancier Dark en Light avec trois méthodes OKLCH (inversion équilibrée, inversion stricte, miroir d'échelle), un curseur de saturation et l'option de garder les couleurs vives (accents).
- **Tableau** : tokens Dark et Light côte à côte ; clic sur une cellule pour saisir une valeur, choisir une couleur ou entrer un alias (`{` ouvre l'autocomplétion). Les valeurs manquantes se créent en un clic.
- **Contrôles** : complétude (tokens présents dans un seul mode) et contraste WCAG de chaque paire texte/fond, en Dark et en Light.
- Bouton **Synchroniser depuis Penpot** pour relire couleurs et tokens.
- Réglages gardés en local (`localStorage` de Penpot), avec export/import JSON.
- Compatible avec les anciennes versions des tokens de Penpot (l'écriture est tentée puis vérifiée par relecture).
- Interface en français ou en anglais (sélecteur EN/FR mémorisé ; langue du navigateur détectée au premier lancement).

## Installation

Dans Penpot : **Menu principal → Plugins → Gérer les plugins**, puis coller :

```
https://smeeters.github.io/Dark-Light/manifest.json
```

> Le fichier `manifest.json` se trouve dans le dossier **`docs/`** du dépôt, et non au premier niveau : GitHub Pages est réglé sur **main / docs**. C'est pourquoi l'adresse ci-dessus ne contient pas `/docs`.

## Développement

```
npm install
npm test        # tests, build, vérification de plugin.js
npm run build   # sortie dans docs/ (GitHub Pages, branche main, dossier /docs)
```

Le build se fait en deux passes : l'interface (`index.html`, modules ES) et `src/plugin.js` seul, en script autonome sans `import`/`export` (Penpot l'exécute via un `eval` restreint).

Organisation : `src/plugin.js` (sandbox), `src/main.js` (interface), `src/engine.js` (moteur de conversion partagé), `src/tokens.js` (alias, tableau, contrôles), `src/i18n.js` (FR/EN), `public/` (manifest, icône, polices), `hub-assets/` (icône et captures pour le Penpot Hub).

---

Version 2.1.0
