# Fonte : mettre l'app sur ton iPhone

## 1. Mettre les fichiers en ligne (une seule fois, sur un ordinateur)

1. Décompresse le zip.
2. Crée un compte gratuit sur github.com si tu n'en as pas.
3. En haut à droite : + puis « New repository ». Nom : `fonte`. Laisse « Public », puis « Create repository ».
4. Clique sur « uploading an existing file ».
5. Ouvre le dossier `fonte`, sélectionne tous les fichiers et glisse-les dans la page. Glisse bien les fichiers, pas le dossier.
6. « Commit changes ».
7. Onglet « Settings », puis « Pages ». Sous « Branch », choisis `main` et `/ (root)`, puis « Save ».
8. Attends une à deux minutes. L'adresse est `https://TON-PSEUDO.github.io/fonte/`.

Le dépôt public contient seulement le code. Tes séances, repas et pesées restent sur ton iPhone.

## 2. L'installer sur l'iPhone

1. Ouvre l'adresse dans Safari.
2. Bouton Partager, puis « Sur l'écran d'accueil ».
3. Lance toujours l'app depuis cette icône : l'app installée et l'onglet Safari n'ont pas les mêmes données.

## 3. Importer depuis COROS

1. Dans l'app COROS, ouvre l'activité, touche les trois points, « Export Data », puis `.FIT`.
2. Choisis « Enregistrer dans Fichiers ».
3. Dans Fonte : « Importer de COROS » et sélectionne le ou les fichiers.

Une activité déjà importée est ignorée. Si une course était prévue ce jour-là, elle est cochée.

## 4. Recevoir des rappels

Planning > « Créer des rappels sur l'iPhone ». Règle les heures, crée le calendrier, enregistre-le dans Fichiers, puis ouvre-le et ajoute les événements dans un calendrier à part nommé « Fonte ». Si ta semaine change, supprime ce calendrier et recommence.

## 5. Sauvegarder

Réglages > Exporter, puis enregistre le fichier dans iCloud Drive. Supprimer l'icône de l'app efface les données : exporte avant.

## Modifier le code

| Fichier | Contenu |
|---|---|
| `app.js` | Écrans, conseils de charge, enregistrement |
| `data.js` | Exercices, exemples de séances, aliments de base |
| `fiches.js` | Noms anglais, fiches et carte des muscles |
| `figures.js` | Schémas animés |
| `import.js` | Lecture des fichiers .fit, .tcx et .gpx |
| `style.css` | Apparence |
| `sw.js` | Mode hors ligne |

Après chaque modification, change `VERSION` dans `sw.js` (`fonte-2` devient `fonte-3`), sinon l'iPhone garde l'ancienne version. À l'ouverture suivante, l'app télécharge la mise à jour et se recharge seule.

Composants tiers : zxing-wasm (MIT), police Archivo (SIL OFL), données produits Open Food Facts (ODbL).
