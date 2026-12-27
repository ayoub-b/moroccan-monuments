# Intégrer sans toucher à la branche de production

Le kit V2 contient la branche complète. Depuis la première itération exacte `c5a25db`, le seul fichier `v1-vers-v2.patch` suffit. Vérifier avec `git apply --check ../v1-vers-v2.patch` puis appliquer avec `git apply --index ../v1-vers-v2.patch` sur une branche dédiée. Choisir une seule méthode.

La base de référence est `61a2f2d15636d70b43f67782b89a1a9322d24679`, incluant les trois nouveaux quartiers. Le dépôt de travail contient déjà la branche. Dans un autre clone qui possède cette base, extraire le kit et exécuter depuis la racine du dépôt, en adaptant le chemin du fichier.

```sh
git bundle verify ../living-audio.bundle
git fetch ../living-audio.bundle refs/heads/feat/living-audio:refs/heads/review/living-audio
git switch review/living-audio
npm ci
npm run build
npm run dev
```

Si le dépôt de destination utilise uniquement des patchs, créer une branche à partir de la base et y appliquer une seule fois la différence binaire. Les deux méthodes fournissent le même arbre.

```sh
git switch -c review/audio-patch 61a2f2d
git apply --check ../living-audio.patch
git apply --index ../living-audio.patch
```

Pour rapprocher une version plus récente, travailler sur une branche dédiée et examiner le différentiel des fichiers partagés. Garder les modèles et les listes de points les plus récents. Conserver les lignes de connexion ci-dessous.

| Fichier partagé | Élément à préserver |
|---|---|
| world.js | Construction de Sound avec le monde, lien ripple, rideau avant le test dark, mise à jour après les animations avec le temps de scène |
| player.js | Suivi de la proue, saut du chat, sortie lors de put ou home, durée du miaulement |
| ui.js | Actions 6 et 7 sur les contrôles de saut existants |
| site/landmarks.js | État stable des barques, cinq positions du tram, pontons et perchoirs |
| site/districts.js et life.js | Contrat existant conservé, y compris les appels de bec et la suppression des bassins |

Le build Vite copie `public/audio` vers `dist/audio`. Servir les MP3 au même niveau que le répertoire `data`. Un site dans un sous-répertoire doit conserver le slash final de sa racine. Aucune dépendance audio d’exécution supplémentaire. Le navigateur a besoin d’un geste utilisateur pour déverrouiller le son. Pour isoler le synthétiseur, ouvrir `?audio=synth`. Voir [les essais](AUDIO_TESTING.md) avant toute publication.
