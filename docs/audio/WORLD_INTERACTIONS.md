# Traverser le Bouregreg

## À essayer

Avec le chat, aller au bout d’une extension en bois et attendre le demi-tour. Le bouton de saut devient « Embarquer ». Appuyer sur Espace ou toucher le bouton. Le chat reste assis à la poupe. À l’autre rive, attendre « Débarquer », puis sauter. On peut rester à bord. Avec la cigogne, viser le cercle de la proue et appuyer sur E pour se poser, puis sur Espace pour repartir. Le tram est un passage extérieur.

Pour une revue rapide depuis Hassan, après avoir choisi le chat, cette commande de console place le joueur au ponton le plus proche de la seconde barque. L’alignement suit le temps du monde. Utiliser une nouvelle page sans quartier distant chargé.

```js
const w = window.__world, boat = w.land.places.ferries[1];
const a = boat.landings;
const d = a.reduce((q,p) => Math.hypot(p.x-boat.x,p.z-boat.z) < Math.hypot(q.x-boat.x,q.z-boat.z) ? p : q);
w.player.put(d.x+.6*d.dx,d.y,d.z+.6*d.dz,Math.atan2(d.dx,d.dz));
```

Cette commande choisit le ponton le plus proche. Si la barque vient de le quitter, attendre le retour ou sélectionner l’autre entrée de `a`.

## Contrat interne

Les extrémités des deux axes proviennent de `public/data/landmarks.json`. Les extensions de bois et les durées sont des choix de mise en scène. Les raccords se trouvent près de (−222, −629), (−266, −552), (92, −291) et (144, −374) en x et z. La collision de marche est à −31,45 m.

- `crossings.js` calcule le déplacement, l’effort, la phase de rame et la rotation. Chaque arrêt dure 14 s dont 6 s de demi-tour. L’accès se ferme 0,85 s avant le départ. Le saut dure 0,64 s.
- `land.places.ferries` contient deux objets stables. La poupe, le perchoir, les bras, les rames, les ronds d’eau et les sons suivent ces objets. Les deux pales travaillent ensemble. Le roulis favorise la pale la plus profonde, avec deux accents de suite au maximum du même côté. Les huit variantes sont tirées indépendamment. Les coordonnées de chaque impact sont copiées au moment des ronds d’eau. En fin de demi-tour, un contact à la poupe précède le craquement de la coque.
- Les mouettes proches d’une voiture en mouvement prennent de la hauteur de jour. Un cri peut suivre la position de l’oiseau si l’oreille est à moins de 65 m. Les cris de réaction sont espacés d’au moins 18 s.
- Le tram utilise la voie existante et s’arrête 24 s en bout de parcours. `motion` donne le sens, la vitesse et le départ. Le panoramique suit le milieu du véhicule. Les joints de rail suivent le plus proche des cinq points. L’effet Doppler est borné. La sonnerie dépend du départ et respecte une pause minimale de 40 s.

## Revue visuelle à deux

Contrôler la silhouette du rameur, le raccord du ponton avec le terrain et le dégagement des pales en vue basse. Les personnages des barques sont stylisés avec les formes du projet. Les points d’accostage, la fréquence du service et les sons relèvent de la direction artistique. Le tram reste extérieur et les quais fixes n’offrent pas tous une surface de bois interactive.
