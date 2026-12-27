# Recette audio et monde

## Reproduire

Depuis la racine, avec Node récent et les dépendances du projet. Les trois parcours navigateur demandent Playwright accessible à Node et Chromium. Le binaire peut être fourni par la variable CHROMIUM. Les contrôles ne nécessitent aucune publication.

```sh
npm ci
npm run build
node tools/audio/check.test.mjs
# Si Playwright manque dans l’environnement de développement
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run check
node tools/audio/ride.mjs
node tools/audio/listen.mjs
# Avec FFmpeg pour sauvegarder une nouvelle interprétation stéréo
node tools/audio/listen.mjs /tmp/rabat.wav
```

## Résultats de la revue

| Essai | Observation |
|---|---|
| Build Vite et contrôles Node | Build réussi, sept tests dont 10 000 mélanges, défaillance partielle du chargement, géométrie à 20 et 60 Hz |
| Marche et vol | 54 contrôles réussis en Chromium avec rendu logiciel |
| Traversées | 4 sur 4 avec retour sur sol à −31,45 m. Écart de la poupe au bord avant le saut entre 0,94 et 1,04 m. Atterrissage, suivi et redécollage de cigogne vérifiés |
| Quartiers | Survol automatisé des 26 points et sondes par famille, qualité basse, rendu final de l’image neutralisé après démarrage. Chellah 15 sources, Oudayas 26, Bab Rouah 20. Sur les dix points des Oudayas, seul battery a activé le ressac marin. Les trois sorties retrouvent 11 bassins, zéro point de quartier et cinq objets animés inscrits |
| Visiteurs et charge | Après coupure, aucune voix active dans les sondes café et portail. Sur une passe à échéances forcées, 52 lectures, une demande écartée, pic de 12, 50 fichiers décodés et zéro échec |
| Rendu de référence | 85 décodages réussis, 61 lectures, pic de sept, aucun rejet. Les tirages et les mesures changent d’une passe à l’autre |

La revue indépendante a aussi essayé le mode synthèse seule, l’indisponibilité des fichiers et l’absence de contexte audio. Le partenaire a signalé un saut à travers l’équipage et la présence du ressac dans les salles. Les correctifs ont été vérifiés sur les quatre accès et les dix points concernés.

## Écoute proposée

La démo de 52 s est un scénario hors ligne utilisant les modules du jeu et des positions scriptées. Le mix de diffusion a été relevé uniformément de 5,5 dB. Les délais de service au café ont été raccourcis pour rendre ces gestes audibles dans l’extrait.

| Temps | Question à juger |
|---|---|
| 0 à 6 s | Le chat reste-t-il distinct du jet, y compris au moment de boire ? |
| 6 à 12 s | Les contacts du bec se séparent-ils du départ de la cigogne ? |
| 12 à 25 s | Le bois, les deux côtés de la rame et le ronronnement restent-ils perceptibles ? |
| 25 à 39 s | Le tram passe-t-il de gauche à droite sans recouvrir toute la rive ? |
| 39 à 52 s | Les verres et les voix restent-ils au café, avec un retour au calme naturel ? |

Dans le jeu, ajouter `?audioDebug` pour voir les extraits actifs et les échecs. Refaire le trajet avec `?audio=synth` pour comparer. Essayer M, V, X, la mise en arrière-plan, le rideau et les curseurs après changement de langue.

Restent à valider le confort après dix minutes au même endroit, la lisibilité en mono, les écouteurs réels, la consommation sur iOS et Android, la couleur locale du tram et des voix, et le style des embarcadères en gros plan. Les contrôles numériques ne tranchent pas ces questions.
