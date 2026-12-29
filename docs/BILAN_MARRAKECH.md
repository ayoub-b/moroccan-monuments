# Koutoubia, Marrakech : bilan du round et suite

Page : https://ayoub-b.github.io/moroccan-monuments/koutoubia/ · code dans `src/marrakech/`, page `marrakech.html`.

## La note

Des juges sans contexte, mêmes caméras, mêmes heures, 14 images par version. 10 = les meilleurs mondes ouverts des grands studios, 5 = bon travail d'amateur ; l'échelle du conseil de Rabat met 10 à côté de l'Alhambra 3D.

| À l'aveugle, avant et après | Avant (`4dccd6d`) | Ce round (`1c9569d`) |
|---|---|---|
| Premier essai du round (sol à refaire) | 6,1 | 5,9 |
| Version publiée | 5,7 | **6,1** |

| Face à Rabat (`e559c96`) | Rabat | Marrakech | Écart | Écart d'avant |
|---|---|---|---|---|
| Échelle du conseil de Rabat | 7,5 | 7,1 | 0,4 | 0,7 |
| Échelle des grands studios | 6,6 | 6,1 | 0,5 | 0,7 |

- Compter environ un demi-point d'incertitude par juge. Le 9 de Rabat vient d'un autre conseil : à armes égales, Rabat est à 7,5.
- Le gain vient de la place (j07, s05, s06), du minaret (m06) et des toits (a2). Les vues de souk (b2, b8) et la place de jour au ras du sol (j01) restent les plus faibles.
- Caméras de Rabat : h03 h05 h16 h36 h39 c02 c05 c11 k05 k10 k13 k20 r01 r07 (`sources/council/views.txt`). De Marrakech : m01 m02 m06 g01 g06 j01 j03 j07 j08 s05 s06 (`tools/marrakech/views.mjs`), et par `MORE` : a2 `[10,[560,34,-200],[640,4,-330],60]`, b2 `[12,{"cat":[690.8,0.8,-180.2,670,-162.6,0.05]}]`, b8 `[10,{"cat":[506,0,-33,508,-40,0.08]}]`.

## Fait dans ce round : ce que Rabat faisait mieux

1. **Lumière** : air plus poussiéreux et soleil plus chaud ; la nuit, lampes rasantes sur les remparts et les façades, flaques de lumière sur la place et sol sombre entre elles.
2. **Sol** : dalles anciennes posées par champs, chacun sa taille, sa direction et son âge ; joints nets, taches, poussière, traces de passage.
3. **Arrivées** : personne à moins de six mètres ; place Jemaa el-Fna, le cercle des Gnaoua dans l'axe et la Koutoubia derrière ; remparts vus du pied du mur.
4. **Koutoubia** : relief plus profond, blocs de tons variés, coulures.
5. **Façades** : ocres, sables et crèmes, fenêtres en retrait, enduit tombé, reprises.
6. **Ronde 16 de Rabat** réunie : œil qui s'habitue au noir, rafales, image plus nette sur téléphone, vol et atterrissage de la cigogne, passants qui remarquent le chat (avec les corps et visages de Marrakech).

Aussi corrigés : une maison plantée dans le mur de l'esplanade, le damier qui scintillait au-dessus des patios.

## En essai, pas en ligne : le chat

Les trois vues, la chasse, le saut réfléchi et la promenade guidée valent aussi pour Marrakech. Détail dans [BILAN.md](../BILAN.md), partie « En essai ». Propre à la Koutoubia : la promenade part du pan de mur isolé (9, −63), le chat y grimpe en trois bonds (2 m, 4,4 m, 5,6 m) et regarde le minaret d'en haut ; les pigeons de l'esplanade sont plus nombreux et plus serrés.

## Reste à faire, dans l'ordre utile

1. **Souk et étals** (b2, b8) : marchandises trop plates et répétées, caisses à épices trop simples, intérieurs sombres. Épaisseur, désordre, vendeurs, lampe suspendue.
2. **Sol au ras du chat** (j01, b8, b2) : encore un peu flou tout près ; coutures droites entre deux champs de dalles ; joints en pointillé dans l'allée du jardin (g01).
3. **Place de jour** (s05, j01) : soleil plus bas, ombres longues au premier plan, un étal ou un auvent dans le premier tiers.
4. **Groupes de passants** (s06, à droite) : deux corps se traversent.
5. **Jardins** (g01, g06) : arbres en boule, oranges trop grosses.
6. **Personnages** : mains sur les instruments, poses, enfants, cercles plus denses.
7. **Plus ancien** : façade nord et angle du Café Glacier, arcs jumelés des pavillons, nervures du dôme du lanternon, arcs des tombeaux, haies aux arêtes vives, oranger qui traverse un tronc de palmier.
8. **Hors rendu** : musique gnaoua par l'agent audio (voir `docs/audio/MARRAKECH_NEXT.md`), essai sur un vrai iPhone, hors ligne compris.

## Connu et non corrigé

- Rabat, « cat does not run up cliffs » : échec (8,42 m), présent aussi sur `origin/main` sans nos changements. Ne pas assouplir le seuil.

## Leçons à retenir

- **Comparer, pas contempler** : mêmes caméras, mêmes heures, juge à l'aveugle. La note seule varie d'un juge à l'autre ; l'écart entre deux versions vues par le même juge est plus fiable.
- **Viser les défauts nommés** : cinq points ciblés ont fait plus que des ajouts partout. Un point « corrigé » peut rester cité (nuit, place) : refaire la photo d'où venait la critique, pas une autre vue.
- **Le chat voit à 30 cm du sol** : sol, étals et matières proches comptent le plus. La cigogne voit les silhouettes : hauteurs, ruelles, densité. Ce sont deux chantiers distincts.
- **Refaire juger avant de publier** : le premier essai de ce round était noté sous l'ancienne version, à cause des seuls joints du nouveau sol.
- **Lumière avant objets** : ajouter des marchandises sous une lumière uniforme ne se voit presque pas.
- **La régularité trahit** : varier taille, angle, couleur et laisser des manques, par règle et avec un tirage fixe.
- **Tout ajout se pèse** : triangles et appels de dessin en version légère, avant et après. Ce round coûte 3 % au plus.
- **Une accolade oubliée dans un shader efface tous les murs** : `node --check` ne voit rien, seule une image le montre. Faire une photo après chaque changement de matériau.
- **Laisser les lampes se poser** avant une photo de nuit : sans quelques images d'attente, le chat sort bleu et sans ombre.
- **Ce qui est partagé avec Rabat** est isolé par `HERE.id === 'marrakech'`, noté dans `sources/council/AUDIO.md`, et les tests de Rabat sont relancés.
- **Ne pas toucher** : arbres grimpables (61), gestes et sons synchronisés, pigeons, cigognes, `src/audio/bank.js`, `docs/audio/cuts.json`.
- **Mise en ligne** : seulement avec l'accord du propriétaire, par `tools/pages_koutoubia.sh`, qui ne touche que `koutoubia/`.
