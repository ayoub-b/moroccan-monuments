# Bilan après la ronde 16 (29 décembre 2026)

En ligne : <https://ayoub-b.github.io/moroccan-monuments/>, page d'accueil (dossier `home/`) avec le choix entre Rabat (`/hassan/`) et Marrakech (`/koutoubia/`). Code : branche `main`. Versions de secours : V2, `/v2/`, et V1, `/v1/` (voir `sources/VERSIONS.md`).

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

## Notes du conseil (ronde 16, sur images fixes)

| Tour Hassan | Kasbah | Chellah | Bab Rouah |
|---|---|---|---|
| 9,2 (9,2 avant) | 9,1 (9,0) | 8,8 (9,1) | 9,3 (9,3) |

Le 10 n'est pas atteint. Chellah baissait à cause du nouveau cadrage à l'arrivée ; c'est corrigé depuis (caméra collée au jardin, mur devant la medersa), mais pas encore renoté. Le conseil n'a pas vu bouger la cigogne ni les passants, donc il ne les note pas. Détail : `sources/council/reviews/r11.md`.

## Ce qui reste

**À décider ou à faire par toi**
1. Essayer sur ton iPhone. Tout est vérifié sur la puce Apple de ton Mac, pas sur un vrai téléphone.
2. Faire relire les textes arabes par un arabophone.
3. Dire oui ou non aux légendes lues à voix haute (il faut une clé OpenAI).
4. Prendre conseil avant une large diffusion (tombeaux, mausolée, mosquées).

**À construire**
1. **Finir l'arrivée** : l'étiquette du chemin couvre la porte à la Kasbah et à Bab Rouah, et la queue du chat, vue de dos, fait une tache noire.
2. **Le sol entre les monuments** : raccord des deux asphaltes, voitures trop serrées, pontons trop plats, bande de sable de la Kasbah, promenade et parc presque vides. À Bab Rouah, déplacer le pin qui cache la porte.
3. Quelque chose à faire toutes les 20 à 30 secondes : c'est le plus grand manque signalé par le conseil.
4. Moments mis en scène : lampes qui s'allument une à une, cigognes qui claquettent à Chellah.
5. Chellah : le rayon de soleil dans la salle en ruine. Il manque une photo du mur du fond de la mosquée.
6. Barques amarrées : rames à plat. Voie du tram côté Salé : ni câbles ni station.
7. Cinq licences de photos à confirmer, et l'auteur de la photo p8 de l'intérieur du mausolée.
8. Un défaut connu : sur 167 vols d'essai vers des murs, un seul entre dans une maison, pendant 1/60 de seconde (x −655, z −714 ; `bump.mjs chellah`). C'est le seul contrôle qui ne passe pas.
9. Réunir la branche de la Koutoubia avec `main` : des fichiers communs ont changé des deux côtés. C'est un travail à part, à faire avant que les deux branches s'éloignent encore.
10. Ensuite : le palais de la Bahia.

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

## Pour reprendre

- Lancer : `npm install`, puis `npm run dev`.
- Contrôles : `sources/tools/README.md`. Caméras du conseil : `sources/council/views.txt`. Avis : `sources/council/reviews/`.
- Refaire les données : `sources/README.md`.
- Contrôle sur un Mac, avant de publier : `npm run build`, puis `node sources/tools/apple/snap.mjs dist sources/tools/apple/views.txt`.
- Publier une ronde : `PUSH=1 tools/pages.sh <numéro>`. Ne jamais toucher au dossier `koutoubia/` de `gh-pages`.
