# Recette audio et monde

## Reproduire

Depuis la racine, avec Node récent et les dépendances du projet. Les parcours navigateur demandent Playwright accessible à Node et Chromium. Le binaire peut être fourni par la variable CHROMIUM. Les contrôles ne nécessitent aucune publication.

```sh
npm ci
npm run build
node tools/audio/check.test.mjs
# Si Playwright manque dans l’environnement de développement
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run check
node tools/audio/ride.mjs
node sources/tools/tests/listening.mjs on
node sources/tools/tests/listening.mjs off
for lieu in chellah rouah kasbah; do node sources/tools/tests/acoustics.mjs "$lieu"; done
node tools/audio/listen.mjs
# Avec FFmpeg pour sauvegarder une nouvelle interprétation stéréo
node tools/audio/listen.mjs /tmp/rabat-casque.wav
PHONES=off node tools/audio/listen.mjs /tmp/rabat-stereo.wav
```

## Vérifications V10

- Les trois salles couvertes de Bab Rouah ont un indice de couvert de 0,70 à 0,77. La cour ouverte donne 0,41 et la place extérieure 0. La détection du plafond est vérifiée indépendamment des points de visite.
- À la source de Chellah, sur 33 positions, 9 ont un trajet direct et 7 un trajet partiellement dégagé au-dessus du rebord. Les 17 autres conservent le filtrage derrière un mur. Ces chiffres décrivent la géométrie, sans seuil de perception humaine.
- Le test de transport suit le tram pendant 640 s simulées. La passe de référence a déclenché 10 réactions sonores de mouettes à 25–32 m de la voiture la plus proche. Ce test contrôle les déclenchements avec une oreille qui suit la rame. Les profils de jeu sont mesurés séparément dans la page.
- Les contrôles utilisent Chromium de bureau. Un avertissement concerne la requête automatique pour `favicon.ico`, absent du projet. Les autres erreurs de console font échouer le parcours.

## Validation de la V10 avec Immersion

Les [commandes et le trajet de 52 s](IMMERSION.md) permettent de rejouer le test des ouvertures, du survol et du tram. Les 28 tests Node couvrent aussi les réflexions, les piliers fins, les murs fermés, l’inclinaison de la caméra et le repli stéréo. Les mesures ci-dessous décrivent les passes antérieures.

## Résultats de la revue précédente

| Essai | Observation |
|---|---|
| Build Vite et contrôles Node | Build réussi, 18 tests dont 12 000 mélanges, défaillance partielle du chargement, géométrie à 20 et 60 Hz |
| Marche et vol | 54 contrôles réussis en Chromium avec rendu logiciel |
| Traversées | 4 sur 4 avec retour sur sol à −31,45 m. Écart de la poupe au bord avant le saut entre 0,94 et 1,04 m. Atterrissage, suivi et redécollage de cigogne vérifiés |
| Quartiers (revue V2) | Survol automatisé des 26 points et sondes par famille, qualité basse, rendu final de l’image neutralisé après démarrage. Chellah 15 sources, Oudayas 26, Bab Rouah 20. Sur les dix points des Oudayas, seul battery a activé le ressac marin. Les trois sorties retrouvent 11 bassins, zéro point de quartier et cinq objets animés inscrits |
| Visiteurs et charge (revue V2) | Après coupure, aucune voix active dans les sondes café et portail. En V2 avec casque, à échéances forcées, 57 lectures, deux demandes écartées, pic de 12, 54 fichiers décodés et zéro échec |
| Rendu de référence | 95 décodages réussis, 58 lectures, pic de six, aucun rejet. Les tirages et les mesures changent d’une passe à l’autre |

La revue indépendante a aussi essayé le mode synthèse seule, l’indisponibilité des fichiers et l’absence de contexte audio. Le partenaire a signalé un saut à travers l’équipage et la présence du ressac dans les salles. Les correctifs ont été vérifiés sur les quatre accès et les dix points concernés.

## Écoute de la version précédente

La démo de 52 s est un scénario hors ligne utilisant les modules du jeu et des positions scriptées. Le mix de diffusion a été relevé uniformément de 6 dB, soit −25,2 LUFS sur les deux profils. La réponse du chat et le cri près du tram sont programmés pour cette démonstration. Les délais de service au café ont été raccourcis pour rendre ces gestes audibles dans l’extrait.

| Temps | Question à juger |
|---|---|
| 0 à 6 s | Le chat reste-t-il distinct du jet à la sortie du porche et au moment de boire ? |
| 6 à 12 s | Le bec, le départ, le virage puis le vol au ras du fleuve se distinguent-ils ? |
| 12 à 25 s | Le bois, les deux côtés de la rame et le ronronnement restent-ils perceptibles ? |
| 25 à 39 s | Le tram passe-t-il de gauche à droite sans recouvrir toute la rive ? |
| 39 à 52 s | Les verres et les voix restent-ils au café, avec un retour au calme naturel ? |

Dans le jeu, ajouter `?audioDebug` pour voir les extraits actifs et les échecs. Refaire le trajet avec `?audio=synth` pour comparer. Essayer M, V, X, la mise en arrière-plan, le rideau et les curseurs après changement de langue.

Restent à valider le confort après dix minutes au même endroit, la lisibilité en mono, les écouteurs réels, la consommation sur iOS et Android, la couleur locale du tram et des voix, et le style des embarcadères en gros plan. Les contrôles numériques ne tranchent pas ces questions.

## Comparaison V2

Les deux versions ont le même niveau intégré de −30,8 LUFS avant le gain de diffusion et la même crête vraie de −7,3 dBTP. Le lecteur autonome embarque les MP3, décode les deux pistes avant lecture puis applique un fondu court lors du basculement. Une visionneuse de pièces jointes qui désactive JavaScript peut empêcher ce lecteur de fonctionner. Les deux fichiers WAV restent utilisables séparément.

En Chromium de bureau, après chargement de la scène, le réglage a été activé et désactivé dans les trois langues. Le contexte a été suspendu puis repris au clavier. Dans la visite des Oudayas, le coefficient de couvert interne valait 0,84 dans les salles et 0 dans le jardin. Ce coefficient est une estimation géométrique. Les mesures de la démo emploient des positions, une voûte et des gestes scriptés. Le parcours des 26 points emploie les modèles du projet.

### iPhone

1. Sur Safari iOS, toucher le bouton de départ, ouvrir le mixage et comparer les profils. Vérifier l’état du bouton au retour sur la page.
2. Essayer haut-parleurs et écouteurs. Interrompre la lecture, verrouiller l’appareil, revenir à la page et interagir. Vérifier la reprise et le maintien du silence quand le son a été coupé.
3. En mode web, ne pas annoncer de vibration programmable du téléphone. Le [tableau MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate#browser_compatibility) indique que Safari iOS ne prend pas en charge cette méthode. Le [commutateur HTML WebKit](https://webkit.org/blog/15054/an-html-switch-control/) est un vrai réglage visible. Son éventuel retour système dépend du matériel et des préférences.
4. Si une app iOS est envisagée, considérer [Core Haptics](https://developer.apple.com/documentation/corehaptics) via un pont natif, avec vérification de disponibilité et consentement indépendant. Réserver les impulsions à l’arrivée sur le ponton, au contact des pattes de la cigogne et à un passage très proche du tram. Cette piste native reste à développer et tester.
