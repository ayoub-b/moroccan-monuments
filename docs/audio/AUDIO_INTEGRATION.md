# Intégration de l’audio V10

Le moteur, les 95 MP3 et les tests font partie de la version intégrée. Pour une branche issue de cette version, suivre la [fiche de passation](HANDOFF.md) et les [contrôles Immersion](IMMERSION.md). La publication sur GitHub Pages est une opération distincte, gérée par `tools/pages.sh`.

## Import dans une ancienne branche de scènes

La [branche audio V10](https://github.com/ayoub-b/moroccan-monuments/tree/feat/v10-audio) inclut les 95 MP3, le moteur, les interactions et les tests. La base de référence est `review/scenes-audio` au commit `b7084a2`, avec les trois nouveaux quartiers et le son V2 déjà intégrés. Vérifier que `origin` désigne `ayoub-b/moroccan-monuments`.

Depuis la branche de scènes à jour, avec les travaux locaux enregistrés, préparer une revue isolée.

```sh
git fetch origin refs/heads/feat/v10-audio:refs/remotes/origin/feat/v10-audio
git switch -c review/v10-ecoute
git diff --stat HEAD...origin/feat/v10-audio
git merge --no-ff --no-commit origin/feat/v10-audio
```

Si le kit a déjà été importé, vérifier les différences réelles avec `git diff HEAD origin/feat/v10-audio` avant la fusion. Résoudre les éventuels conflits sur la branche de revue, puis contrôler le résultat.

```sh
git diff --cached --check
npm ci
npm run build
node tools/audio/check.test.mjs
npm run dev
```

Les essais navigateur et les dépendances de test figurent dans [la recette](AUDIO_TESTING.md). La fusion reste en attente de commit sur la branche de revue. Garder `main` et le déploiement en dehors de cette étape.

Pour rapprocher une version plus récente, travailler sur une branche dédiée et examiner le différentiel des fichiers partagés. Garder les modèles et les listes de points les plus récents. Conserver les lignes de connexion ci-dessous.

| Fichier partagé | Élément à préserver |
|---|---|
| world.js | Construction de Sound avec le monde, lien ripple, rideau avant le test dark, mise à jour après les animations avec le temps de scène |
| player.js | Suivi de la proue, saut du chat, sortie lors de put ou home, durée du miaulement |
| ui.js | Actions 6 et 7 sur les contrôles de saut existants |
| site/landmarks.js | État stable des barques, cinq positions du tram, pontons, perchoirs et copie de `catchTips` lors du changement de `stroke` |
| site/birds.js et chellah.js | Réaction des mouettes au passage du tram et champ `rimHeight` de la source |
| site/kasbah_spots.js | Positions des tables du café pour les voix, le verre et le thé |
| site/districts.js et life.js | Contrat existant conservé, y compris les appels de bec et la suppression des bassins |

Le build Vite copie `public/audio` vers `dist/audio`. Servir les MP3 au même niveau que le répertoire `data`. Un site dans un sous-répertoire doit conserver le slash final de sa racine. Aucune dépendance audio d’exécution supplémentaire. Le navigateur a besoin d’un geste utilisateur pour déverrouiller le son. Pour isoler le synthétiseur, ouvrir `?audio=synth`. Voir [les essais](AUDIO_TESTING.md) avant toute publication.
