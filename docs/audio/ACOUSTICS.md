# Ce que la scène dit au moteur sonore

`world.acoustics` décrit chaque lieu pour le son : murs et matériaux, pièces, portes, sols, ateliers, fontaines, animaux. Rien n’y joue ni ne règle un son. Le module est dans [src/core/acoustics.js](../../src/core/acoustics.js) ; il existe sur les quatre pages (Rabat, Marrakech, Bahia, Badi).

**Repère.** Tout est en mètres, dans les coordonnées de la scène : `x` vers l’est, `y` vers le haut, `z` vers le sud (le nord est `-z`). C’est le repère de `world.cam.position`, de `S.ear`, des événements et des sources existantes. Aucune conversion à faire.

## Quatre questions, quatre réponses

```js
const A = world.acoustics, ear = world.cam.position;

A.between(ear, source);   // en ligne droite : qu’y a-t-il entre les deux ?
A.route(ear, source);     // sinon : par quelles portes passe le son ?
A.at(ear);                // où suis-je ? pièce, plafond, sol, distance des murs
A.surfaces(ear, 18);      // tous les murs à 18 m, avec contour, hauteur et matériau
```

### `between(a, b)`

| champ | sens |
|---|---|
| `distance` | en mètres |
| `clear` | vrai si aucun mur plein ni porte fermée ne coupe la ligne |
| `solid` | mètres de matière pleine traversés |
| `through` | chaque obstacle dans l’ordre : `material`, `kind`, `depth`, `at` (point d’entrée), `passes`, `loss` |
| `doors` | les portes traversées, avec `open`, `state` et leur perte |
| `loss` | perte totale en dB pour 125, 250, 500, 1000, 2000 et 4000 Hz (`BANDS`) |

`passes` vaut 0 pour un mur, plus pour ce qui laisse passer : grille 0,85, haie 0,6, natte ou toile 0,3. Une baie ouverte est un vrai trou dans le mur : la ligne y passe librement. Deux solides qui se recouvrent comptent une fois.

### `route(a, b)`

Le plus court chemin de porte en porte : `{ rooms, doors, points, length, open }`. `points` va de l’oreille à la source en passant par le milieu de chaque porte ; le premier point après l’oreille donne la direction apparente du son. `open` est l’ouverture de la porte la plus fermée. `null` : aucun passage ouvert. Une cour à ciel ouvert laisse aussi passer le son par-dessus ses murs ; `route` ne le compte pas.

```js
const q = A.between(ear, src);
if (q.clear) direct(src, q.distance);
else {
  const way = A.route(ear, src);
  if (way?.doors.length) from(way.points[1], way.length, way.open);   // le son arrive par la porte
  through(q.loss);                                                    // et un peu par le mur
}
```

## Les listes

| liste | champs |
|---|---|
| `A.rooms` | `id, ring` (contour `[x, z]`), `floor, ceiling` (`null` à ciel ouvert), `sky, area, height, volume, walls, dado, floorIs, ceilingIs, doors, next` (pièces voisines) |
| `A.doors` | `id, kind` (`door, arch, arcade, window, house`), `x, y, z` (milieu du seuil), `nx, nz` (sens du passage), `width, height, deep, open` (0 à 1), `state` (`open, ajar, closed`), `is` (matériau du vantail), `joins` (les deux côtés, ou `outside`), `bars`, `blind` |
| `A.fountains` | `id, x, y, z, radius, running` |
| `A.works` | `id, kind` (`juice, kitchen, grill, stall, water seller, copper`), `sells, x, y, z, active, drawn` |
| `A.animals(ear, 45)` | `id, kind` (`cat, stork, pigeon, sparrow, horses`), `x, y, z, yaw, speed, state, own` (le personnage joué) |
| `A.ground(p)` | `stone, wood, grass, earth, marble, tile, brick, water` |

`A.rev` augmente quand un quartier arrive ou s’en va (Chellah, Kasbah, Bab Rouah) : relire alors les listes. Les identifiants des murs et des animaux restent les mêmes tant que la page est ouverte.

`MATERIALS[nom]` donne l’absorption `a` et la perte `loss` sur les six bandes pour l’épaisseur `thick`. **Ce sont des valeurs arrondies d’ouvrages d’acoustique pour le matériau le plus proche, pas des mesures sur place.** Les ajuster à l’oreille.

## Ce qui change

```js
import { on } from '../core/events.js';
on('door.state', (e) => …);      // id, open, state
on('fountain.state', (e) => …);  // id, running
on('work.state', (e) => …);      // id, active
on('room.enter', (e) => …);      // room, from
on('animal.come', (e) => …);     // id, kind, state ; animal.go quand il s’éloigne de plus de 45 m
on('animal.pose', (e) => …);     // id, kind, from, state : un pigeon s’envole (fly), une cigogne claquette (clatter)…
on('horse.step', (e) => …);      // id, horse 0-1, leg 0-3, speed : le sabot touche le sol, à sa place
```

Ces événements ne sont calculés que si quelqu’un écoute. Les états sont relevés dix fois par seconde, les sabots à chaque image. Le moteur joue déjà des sabots dans [carriage.js](../../src/audio/carriage.js) : utiliser l’un ou l’autre, pas les deux.

Pour essayer une porte ou une fontaine depuis la console :

```js
__world.acoustics.change('mausoleum north', { open: 0 });
__world.acoustics.change(__world.acoustics.fountains[0].id, { running: false });
```

`change` prévient le son ; il ne bouge pas l’image.

## Ce qu’il faut savoir

- **Aucune porte ne bouge encore dans l’image.** Leur état est celui qu’on voit : ouvert, entrebâillé ou fermé. `change` est prêt pour le jour où l’une bougera.
- Les fontaines visibles coulent, sauf le bassin sec des jardins de la Koutoubia (`running: false`). Le Badi n’a pas de fontaine.
- Les étals suivent l’heure et le réglage des visiteurs : les cuisines de la place n’ouvrent que le soir.
- `drawn: false` : les dinandiers des souks s’entendent mais ne sont pas dessinés.
- Les maisons de la médina et de la Kasbah n’ont pas d’intérieur : leur porte est fermée et donne sur `house`.
- `at().open` est la part de l’horizon sans mur à moins de 30 m, à la hauteur de l’oreille.
- Coût relevé sans carte graphique : une ligne `between`, 0,03 ms au plus ; `surfaces` à 18 m, 0,1 ms au plus. `animals` crée de nouveaux objets : l’appeler quelques fois par seconde.

`A.snapshot(ear, 40)` rend tout cela en données simples, pour un fichier ou un worker.

## Vérifier

`npm run check:acoustics` ouvre les sept lieux et compare les réponses aux murs qui arrêtent le chat : 500 lignes par lieu, chaque porte ouverte laisse passer une ligne, chaque porte fermée l’arrête, chaque pièce a une entrée.
