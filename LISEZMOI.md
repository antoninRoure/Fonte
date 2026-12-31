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

## 3. Connecter COROS

1. Roue dentée > COROS > « Connecter COROS ».
2. Connecte-toi sur la page officielle de COROS et accepte.
3. Tu reviens dans Fonte, qui lit tes données des dernières semaines.

La lecture se fait ensuite à l'ouverture, au plus une fois par heure. Fonte ne modifie jamais ton compte COROS. La connexion n'est pas incluse dans les sauvegardes : après une restauration sur un autre téléphone, reconnecte-toi.

Si une donnée manque : roue dentée > COROS > « Voir les réponses de COROS ».

## 4. Recevoir des rappels

Planning > « Créer des rappels sur l'iPhone ». Règle les heures, crée le calendrier, enregistre-le dans Fichiers, puis ouvre-le et ajoute les événements dans un calendrier à part nommé « Fonte ». Si ta semaine change, supprime ce calendrier et recommence.

## 5. Afficher tes gardes de pompier

Planning > Calendrier pompier. Crée une seule fois le raccourci décrit dans l'app, lance-le, puis touche « Coller mes gardes ». Recommence quand ton planning de gardes change. Tu peux aussi importer un fichier .ics ou ajouter une garde à la main.

## 6. Sauvegarder

Réglages > Exporter, puis enregistre le fichier dans iCloud Drive. Supprimer l'icône de l'app efface les données : exporte avant.

## Modifier le code

| Fichier | Contenu |
|---|---|
| `app.js` | Écrans, conseils de charge, enregistrement |
| `data.js` | Exercices, exemples de séances, aliments de base |
| `fiches.js` | Noms anglais, fiches et carte des muscles |
| `figures.js` | Schémas animés |
| `programmes.js` | Programmes de musculation et de course |
| `recettes.js` | Recettes |
| `ciqual.js` | Table officielle des aliments (Anses, Ciqual 2025) |
| `gardes.js` | Lecture du calendrier pompier |
| `coros.js` | Connexion et lecture COROS |
| `import.js` | Lecture des fichiers .fit, .tcx et .gpx |
| `style.css` | Apparence |
| `sw.js` | Mode hors ligne |

Après chaque modification, change `VERSION` dans `sw.js` (`fonte-5` devient `fonte-6`), sinon l'iPhone garde l'ancienne version. À l'ouverture suivante, l'app télécharge la mise à jour et se recharge seule.

Composants tiers : zxing-wasm (MIT), police Archivo (SIL OFL), données produits Open Food Facts (ODbL), aliments : Anses, 2025, table de composition nutritionnelle Ciqual.
