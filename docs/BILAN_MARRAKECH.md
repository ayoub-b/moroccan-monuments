# Koutoubia, Marrakech : bilan du round et suite

Page : https://ayoub-b.github.io/moroccan-monuments/koutoubia/ · code dans `src/marrakech/`, page `marrakech.html`.

## La note

Un juge sans contexte compare des captures prises aux mêmes endroits et aux mêmes heures, sans savoir quelle version est la nouvelle. Les personnages sont masqués. 10 = les meilleurs mondes ouverts des grands studios, 5 = bon travail d'amateur.

| | Cigogne | Chat | Marrakech | Ensemble |
|---|---|---|---|---|
| Version précédente (`5a4f2ee`) | 6,0 | 4,7 | 6,0 | 5,4 |
| Ce round (`0c14cb9`) | 6,2 | 5,5 | 6,5 | **6,0** |

Le gain est net au sol, avec le chat, et faible en vol. Un autre juge avait donné 5,5 à la version précédente : compter environ un demi-point d'incertitude.

## Fait dans ce round

1. **Nuit** : petites flaques de lumière sous les ampoules, murs plus sombres entre les boutiques, ombre du chat à l'opposé de la lampe.
2. **Marchandises** : tagines et bols vernissés à motifs, piles, cônes d'épices irréguliers, babouches moins alignées, sacs devant les étals, lanternes en laiton, comptoirs variés.
3. **Bougainvillée** : fleurs en grappes attachées aux branches ; le chat reste visible quand il grimpe.
4. **Toits** : carreaux de terre cuite ou chape fissurée, linge qui pend avec des plis.
5. **Jemaa el-Fna** : marché de 150 petits étals au plus (80 en version légère), charrettes, traces de passage au sol, toits plus vivants autour.

## Reste à faire, dans l'ordre utile

1. **Nuit** (b3) : encore trop orange et trop égale. Baisser nettement la lumière d'ambiance, garder des creux bleu sombre.
2. **Place** (a1, a6) : vue du ciel, encore vide par endroits. Rangées d'étals continues avec allées, traces plus visibles.
3. **Toits vus du ciel** (a2, a5) : hauteurs trop semblables, arêtes trop nettes, ruelles peu lisibles. C'est le frein principal de la note en vol, et il n'a presque pas bougé.
4. **Ruelle** (b7) : couture verticale et bande droite sur le mur, tiges nues de la bougainvillée, mur trop vide.
5. **Matières de près** (b2, b8) : caisses lisses, cônes sans grain, pavés trop grands et flous. Joints de carreaux qui scintillent au loin (b4).
6. **Personnages** : mains sur les instruments, poses, enfants, cercles plus denses.
7. **Plus ancien** : façade nord et angle du Café Glacier, arcs jumelés des pavillons, nervures du dôme du lanternon, arcs des tombeaux, haies aux arêtes vives, oranger qui traverse un tronc de palmier.
8. **Hors rendu** : musique gnaoua par l'agent audio (voir `docs/audio/MARRAKECH_NEXT.md`), essai sur un vrai iPhone, hors ligne compris.

## Connu et non corrigé

- Rabat, « cat does not run up cliffs » : échec (8,42 m), présent aussi sur `origin/main` sans nos changements. Ne pas assouplir le seuil.

## Leçons à retenir

- **Comparer, pas contempler** : mêmes caméras, mêmes heures, juge à l'aveugle. La note seule varie d'un juge à l'autre ; l'écart entre deux versions vues par le même juge est plus fiable.
- **Viser les défauts nommés** : cinq points ciblés ont fait plus que des ajouts partout. Un point « corrigé » peut rester cité (nuit, place) : refaire la photo d'où venait la critique, pas une autre vue.
- **Le chat voit à 30 cm du sol** : sol, étals et matières proches comptent le plus. La cigogne voit les silhouettes : hauteurs, ruelles, densité. Ce sont deux chantiers distincts.
- **Lumière avant objets** : ajouter des marchandises sous une lumière uniforme ne se voit presque pas.
- **La régularité trahit** : varier taille, angle, couleur et laisser des manques, par règle et avec un tirage fixe.
- **Tout ajout se pèse** : triangles et appels de dessin en version légère, avant et après. Ce round coûte 3 % au plus.
- **Une accolade oubliée dans un shader efface tous les murs** : `node --check` ne voit rien, seule une image le montre. Faire une photo après chaque changement de matériau.
- **Laisser les lampes se poser** avant une photo de nuit : sans quelques images d'attente, le chat sort bleu et sans ombre.
- **Ce qui est partagé avec Rabat** est isolé par `HERE.id === 'marrakech'`, noté dans `sources/council/AUDIO.md`, et les tests de Rabat sont relancés.
- **Ne pas toucher** : arbres grimpables (61), gestes et sons synchronisés, pigeons, cigognes, `src/audio/bank.js`, `docs/audio/cuts.json`.
- **Mise en ligne** : seulement avec l'accord du propriétaire, par `tools/pages_koutoubia.sh`, qui ne touche que `koutoubia/`.
