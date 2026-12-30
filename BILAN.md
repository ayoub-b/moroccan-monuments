# Bilan après la ronde 18 (30 décembre 2026)

En ligne : <https://ayoub-b.github.io/moroccan-monuments/>, page d'accueil (dossier `home/`) : on choisit Rabat ou Marrakech, puis l'une des quatre portes de la ville. Rabat (`/hassan/`) : Tour Hassan, Chellah, Kasbah des Oudayas, Bab Rouah. Marrakech : Koutoubia et Jemaa el-Fna (`/koutoubia/`), la Bahia (`/bahia/`), El Badi (`/badi/`). Code : branche `main`, les deux villes ensemble depuis la ronde 17. Versions de secours : V2, `/v2/`, et V1, `/v1/` (voir `sources/VERSIONS.md`).

## Ce qui est fait

- **Quatre lieux de Rabat** : la Tour Hassan avec l'esplanade et le mausolée (intérieur compris), Chellah, la Kasbah des Oudayas, Bab Rouah. Entre eux : la ville, le fleuve, les ponts, le tram, les barques.
- **Deux animaux jouables** : la cigogne et le chat calico. On passe de l'un à l'autre sur place, on va d'un lieu à l'autre d'un seul geste, et on peut jouer pendant que la ville se construit.
- **Six heures du jour**, trois langues, 15 lieux et leurs légendes, vol guidé, visiteurs en option, son « Immersion ».
- **Ronde 16** :
  - Rives : les bandes noires et la fausse colline ont disparu, les routes ont leurs vrais niveaux, les quais sont pavés.
  - Cigogne : battements par séries, course d'élan, atterrissage freiné.
  - Passants : ils remarquent le chat, s'accroupissent, prennent une photo.
  - Lumière et vent : l'œil s'habitue à l'ombre, les rafales passent sur l'herbe et l'eau.
  - Bab Rouah : sculpture plus profonde, bus et motos. Chellah : arbres variés, bassin qui reflète. Kasbah : avenue et toits habités, murs éclairés au crépuscule.
  - Téléphone : image plus nette, calcul environ 10 % plus rapide dans la plupart des vues.
- **Une seule application** : la page d'accueil, Rabat et Marrakech s'installent ensemble sur téléphone et ordinateur, et s'ouvrent sans réseau (64 Mo). Voir le README.

## Ronde 17 : le chat (30 décembre)

Inspiré du film « House Cat ». Même code pour Rabat et Marrakech, en ligne dans les deux villes.

- **Trois vues** (touche F, bouton « Vue ») : derrière le chat, entre ses oreilles, par ses yeux avec ses pattes.
- **La chasse** : près des pigeons, il rampe tout seul. Ils lèvent la tête : on s'arrête. Puis on court, et tout s'envole. Qui ne s'arrête jamais les perd à 3 m ; qui sait attendre arrive à 1,15 m. Aucun oiseau n'est jamais pris.
- **Le saut réfléchi** : il regarde, se ramasse, se détend, pose une patte puis l'autre.
- **« Suivre un chat »** sur la page de titre : une promenade de 55 s à Rabat, 62 s à Marrakech. Calme, frayeur, vue, retour à la première image. Une touche suffit pour reprendre la main.
- **Près du sol** : fourmis, traces de pattes mouillées, gouttes, plumes après l'envol, grains de poussière dans le soleil.
- **Le son** : chaque geste est annoncé dans `src/core/events.js`, et 19 bruits courts y répondent (`src/audio/cat.js`) : pelage, gouttes, plumes, becs, ailes qui passent, cigogne au-dessus. L'entourage baisse pendant l'approche. Liste dans [docs/audio/CAT_EVENTS.md](docs/audio/CAT_EVENTS.md).
- **Fluidité** : deux causes d'arrêt sur image corrigées, voir la leçon 11.
- **Caché** : la poussière sous les pattes, invisible après deux essais. Retirée.
- **Règles de travail** ajoutées à `sources/council/BUILDERS.md` et `RUBRIC.md` : le mouvement avant le détail ; deux essais, puis on cache ; ne pas toucher à ce qui est déjà juste.
- **Contrôle** : `npm run check:cat`, une minute, les deux villes.
- **Vérifié sur un Mac M1** : aucune surface refusée. Pendant que la ville se construit, il reste des arrêts de 0,3 à 0,5 s ; ensuite, plus rien de visible. **Pas vérifié** : un vrai iPhone.

## Notes du conseil (ronde 16, sur images fixes)

| Tour Hassan | Kasbah | Chellah | Bab Rouah |
|---|---|---|---|
| 9,2 (9,2 avant) | 9,1 (9,0) | 8,8 (9,1) | 9,3 (9,3) |

Le 10 n'est pas atteint. Chellah baissait à cause du nouveau cadrage à l'arrivée ; c'est corrigé depuis (caméra collée au jardin, mur devant la medersa), mais pas encore renoté. Le conseil n'a pas vu bouger la cigogne ni les passants, donc il ne les note pas. Détail : `sources/council/reviews/r11.md`.

## Ce qui reste : les prochaines rondes de Rabat

Deux mesures, à ne pas confondre. Notre conseil, qui connaît le projet, note environ 9. Des juges neufs, sans contexte, ont comparé Rabat et Marrakech pour l'autre chantier (`docs/BILAN_MARRAKECH.md`) : **Rabat 7,5** sur l'échelle du conseil, **6,6** face aux grands studios. La marge est donc réelle. C'est cette seconde mesure qu'il faut suivre.

**Ronde 17 : l'arrivée et le jeu.** Là où il y a le plus à gagner.
1. Quelque chose à faire toutes les 20 à 30 secondes : suivre un son, trouver un nid, chasser des pigeons, accompagner une barque. C'est le plus grand manque signalé par le conseil.
2. Finir l'arrivée : l'étiquette du chemin couvre la porte à la Kasbah et à Bab Rouah ; la queue du chat, vue de dos, fait une tache noire ; le chat sort du cadre sous la coupole de Bab Rouah et se perd dans l'herbe au jardin de Chellah.
3. Moments mis en scène : lampes qui s'allument une à une au crépuscule, cigognes qui claquettent à Chellah.

**Ronde 18 : le sol et la vie entre les monuments.**
1. Reprendre le sol de Marrakech (dalles posées par champs, usure, poussière, traces de passage) pour l'esplanade, les quais et la Kasbah.
2. Raccord des deux asphaltes, voitures trop serrées, pontons trop plats, bande de sable de la Kasbah, tissage visible sur sa colline.
3. Promenade, parc et places presque vides : des gens, des bancs, des étals.
4. Bab Rouah : déplacer de 6 à 8 m le pin qui cache la porte, feuilles mortes qui tiennent debout.
5. Salé : câbles et station du tram. Barques amarrées : rames à plat.

**Ronde 19 : matière et lumière.**
1. Façades de la ville comme à Marrakech : tons variés, fenêtres en retrait, enduit tombé, reprises.
2. Chellah : rayon de soleil dans la salle en ruine, feuillages encore pâles, champ sculpté du portail. Il manque une photo du mur du fond de la mosquée.
3. Tour Hassan : filet des losanges trop petit de près. Kasbah : porte plus sombre que le rempart, taches d'enduit, plage.
4. Personnages vus de près. Rabat peut prendre les corps et les visages faits pour Marrakech.

**À chaque ronde** : juges neufs et à l'aveugle, avant et après, et on regarde bouger, pas seulement des images fixes. Un essai sur un vrai iPhone.

**À décider ou à faire par toi**
1. Essayer l'application sur ton iPhone : installation, mode avion, retour à l'accueil.
2. Faire relire les textes arabes par un arabophone.
3. Dire oui ou non aux légendes lues à voix haute (il faut une clé OpenAI).
4. Prendre conseil avant une large diffusion (tombeaux, mausolée, mosquées). Le site demande encore aux moteurs de recherche de ne pas le montrer.

**Entretien**
1. Cinq licences de photos à confirmer, et l'auteur de la photo p8 de l'intérieur du mausolée.
2. Un défaut connu : sur 167 vols d'essai vers des murs, un seul entre dans une maison, pendant 1/60 de seconde (x −655, z −714 ; `bump.mjs chellah`). C'est le seul contrôle qui ne passe pas.
3. Fait le 30 décembre : la Koutoubia est dans `main`. Les fichiers communs n'existent plus qu'une fois ; tout nouveau chantier part de `main`, et les deux villes se publient depuis là.
4. Fait le 30 décembre : le palais de la Bahia (`/bahia/`) et le palais El Badi (`/badi/`, avec ses salles souterraines), reliés à la Koutoubia. Quatre rondes de conseil chacun, dans `sources/council/bahia/` et `sources/council/badi/`. Pas encore en ligne. À essayer sur un vrai iPhone d'abord : ce sont nos premiers intérieurs. Une fois en ligne, l'application installée passera de 64 à environ 160 Mo.
5. Les autres monuments possibles sont comparés dans [MONUMENTS.md](MONUMENTS.md).

## Leçons pour la suite

1. **Vérifier sur une vraie puce Apple avant chaque publication.** Le dessin logiciel d'ici pardonne tout. Il n'a montré ni les bandes noires, ni, juste avant cette ronde, le sol de la Kasbah qui disparaissait sous l'eau. Deux règles en sortent : pas de `pow`, `sqrt` ou `normalize` sur zéro ou un négatif, et 16 images au plus par surface (`units.mjs` les compte).
2. **Tester le parcours du téléphone.** Il jette les formes une fois envoyées à la puce graphique. Des pins neufs y étaient cassés, sans que les images le montrent. `far.mjs` l'a trouvé.
3. **La géographie d'abord.** Une carte de hauteurs grossière invente des collines. Routes, quais et rives ont besoin de leurs propres niveaux, comparés à des vues réelles avant de décorer.
4. **Ce qui est dessiné doit être ce sur quoi on marche et ce qu'on heurte.** Après tout changement de solides, on recalcule les données de collision. `ground.mjs`, `through.mjs`, `way.mjs` et `bump.mjs` le contrôlent.
5. **Tes captures d'écran valent plus que dix images choisies.** Les pires défauts sont venus d'elles. Un essai de cinq minutes sur téléphone à chaque ronde trouvera plus qu'un tour de conseil.
6. **Mesurer avant d'optimiser.** On croyait les formes trop lourdes. La lecture des textures comptait davantage : la réduire a donné 10 %, avec une image identique.
7. **Plusieurs constructeurs, des fichiers séparés.** Deux chantiers en parallèle ont bien marché parce que chacun avait sa liste de fichiers, sa limite de poids et ses tests. Une branche qui dure longtemps, comme celle de la Koutoubia, coûte cher à réunir.
8. **Peu de rondes, mieux ciblées.** De la ronde 14 à la ronde 15, les notes n'ont monté que de 0 à 0,2 point. Le prochain vrai saut viendra du jeu et du mouvement, pas de la pierre.
9. **Regarder toutes les arrivées, pas un échantillon.** Le nouveau cadrage était beau dans les vues vérifiées, et raté au jardin et à la medersa de Chellah.
10. **Un téléphone garde la page quittée.** Safari conserve la 3D de la page précédente et peut refuser la suivante. Chaque page rend donc sa mémoire graphique en partant, réessaie seule, et affiche la cause si elle échoue (`src/core/chip.js`).
11. **Dedans, c'est la lumière qui fait le vrai.** Elle est calculée d'avance rayon par rayon, puis gardée sans perte dans les tons sombres : la moindre compression laisse des carrés gris sur un mur blanc. Et l'outil refuse une lumière plus ancienne que ses murs, car une étape ratée en silence nous a coûté une ronde.
11. **Mesurer les arrêts sur image, pas seulement la vitesse.** `sources/tools/apple/smooth.mjs` les compte sur un Mac et dit ce qui les cause. Deux causes y étaient cachées, en ligne aussi : les shaders étaient préparés pour l'écran alors que la scène est dessinée dans une image intermédiaire, donc chacun était refait en pleine image (`prepare` dans `stage.js`) ; et three.js demandait à la puce, pour chaque shader, s'il avait des erreurs, ce qui bloque tout. À Marrakech, le plus long arrêt est passé de 2,5 s à 0,4 s.

## Pour reprendre

- Lancer : `npm install`, puis `npm run dev`.
- Contrôles : `sources/tools/README.md`. Caméras du conseil : `sources/council/views.txt`. Avis : `sources/council/reviews/`.
- Refaire les données : `sources/README.md`.
- Contrôle sur un Mac, avant de publier : `npm run build`, puis `node sources/tools/apple/snap.mjs dist sources/tools/apple/views.txt`.
- Publier une ronde : `PUSH=1 tools/pages.sh <numéro>`. Ne jamais toucher au dossier `koutoubia/` de `gh-pages`.
