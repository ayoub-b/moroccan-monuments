# Le chat, événement par événement

Tout ce que fait le chat, et ce qui se passe autour de lui, est annoncé une fois, dans l'image où cela se voit, avec sa place et sa force. Le module `src/core/events.js` annonce les gestes. Le moteur de Rabat et de Marrakech les écoute dans [cat.js](../../src/audio/cat.js).

## Écouter

```js
import { on } from '../core/events.js';
const off = on('cat.land', (e) => play('pad', e, e.k));   // un seul
on('hunt.*', (e) => …);                                    // un groupe
on('*', (e) => …);                                         // tout
off();                                                     // ne plus écouter
```

Chaque événement `e` porte :

| champ | sens |
|---|---|
| `name` | son nom, un de ceux des tableaux ci-dessous |
| `x, y, z` | sa place en mètres, dans le même repère que `world.places.here.ears`. C'est là que le son doit naître |
| `k` | sa force, de 0 à 1 ; 1 quand rien d'autre n'est dit |
| `t` | l'heure en secondes, horloge des événements |

Un nom absent de la liste est refusé pendant le développement : la liste reste donc vraie. Une erreur dans un écouteur est notée dans la console et n'arrête pas le chat.

**Pour voir les événements passer :** ajouter `?events` à l'adresse. Les douze derniers s'affichent, avec leur force et leur distance à l'œil.

## Ce qui joue déjà, à ne pas doubler

Le moteur actuel est appelé directement au même instant pour les gestes suivants. Pour les refaire à partir d'un événement, retirer d'abord l'appel dans `src/player.js` (ou `src/site/birds.js`), sinon le son joue deux fois.

| événement | appel existant |
|---|---|
| `cat.step` | `sound.paw(leg, v)` |
| `cat.splash`, `cat.shake` | `sound.splash(v)` |
| `cat.lap` | `sound.lap()` |
| `cat.claw` | `sound.claw()` ; la première prise : `sound.pat()` |
| `cat.spring`, et l'arrivée d'un saut | `sound.pat()`, une seule fois pour les quatre pattes |
| `cat.meow` | `sound.meow()`, dont la durée revient dans `e.T` |
| `birds.burst` à Rabat | `sound.claps(…)` |
| `stork.wing`, `stork.leave`, `stork.land` | `sound.wing`, `sound.whoosh`, `sound.thump` |

À Marrakech, `Director.pigeons` suit déjà le départ et le retour de la volée sur le mouvement des ailes.

## À hauteur de chat

Ces 19 extraits mono proviennent de six prises créées avec OpenAI Sound. Le mélangeur place chaque son dans l’espace et le règle avec le curseur Animaux.

| Événement | Fichiers | Ce que l’on entend |
|---|---|---|
| `cat.sink`, `cat.sit`, `cat.rise`, `cat.brink`, `cat.flinch` | `fur` × 3 | Le pelage frotte la pierre. Avant le saut, le froissement tient dans le temps de préparation `T`. |
| `hunt.calm`, `hunt.close` | `peck` × 4 | Le bec reprend quelques grains. À l’alerte, les coups de bec et les roucoulements s’arrêtent. |
| `birds.wing`, `birds.settle` | `flyby` × 3 | Les rémiges d’un pigeon passent près de l’oreille. À Rabat, le retour au sol est plus sourd. |
| `stork.over` | `glide` × 1 | L’air déplacé suit la cigogne au-dessus du chat. |
| `drop.land` | `bead` × 4 | Une goutte touche la pierre. |
| `feather.land` | `down` × 2 | Un effleurement, découpé dans les passages les plus légers du pelage. |
| `ants.near` | `grain` × 2 | Quelques grains de sable se déplacent. |

Les trois dernières lignes se partagent deux voix. La chute des gouttes et des plumes reste silencieuse. Les bruits infimes portent à 1,55 m au maximum et s’entendent mieux entre les oreilles, à travers les yeux ou pendant la promenade. Le chat, l’oreille et la source doivent tous se trouver hors des zones protégées par `player.hush`, qui inclut `player.hall`.

À l’approche, l’environnement et les visiteurs passent à 68 % de leur niveau. Les pas et les oiseaux gardent le leur. L’envol, la charge, l’abandon de la chasse ou une interruption de la promenade rétablissent le niveau habituel. La promenade suit les événements du jeu, sans bande-son minutée.

Pour écouter un montage de contrôle de 16 s, lancer `node tools/audio/cat-listen.mjs essai.wav` avec Playwright, Chromium et FFmpeg. Le test vérifie les deux villes et écrit le rendu de Rabat. Les prises de travail restent séparées du jeu. La commande `python3 tools/audio/prepare.py DOSSIER_WAV cat` recoupe uniquement ces six prises à partir des bornes du script.

## Les pas et les sauts

| événement | ce que l'on voit | en plus |
|---|---|---|
| `cat.step` | une patte se pose. Les pattes de devant (0, 1) sont plus légères à l'oreille que celles de derrière (2, 3) | `leg`, `v` vitesse en m/s, `under` : `stone`, `grass`, `earth` ou `wood`, `hold` : vrai quand il grimpe |
| `cat.look` | il lève la tête vers l'endroit où il veut aller. La place est **cet endroit**, pas le chat | `h` hauteur, `d` distance |
| `cat.sink` | il se ramasse. Le poids passe en arrière | `T` : durée avant la détente, de 0,05 à 0,34 s |
| `cat.spring` | la détente des pattes arrière | `h`, `under` |
| `cat.land` | **quatre fois par saut**, une par patte : `order` 0 la première patte avant, 1 la seconde (55 ms après), 2 et 3 les pattes arrière (95 et 135 ms). La première est la plus forte | `leg`, `order`, `v` vitesse de chute, `under` |
| `cat.brink` | arrêt net au bord d'une hauteur, il regarde en bas | |
| `cat.claw` | les griffes prennent dans la pierre ou l'écorce, tous les 17 cm | `first` : la première prise |
| `cat.drop` | il lâche la colonne ou le tronc | |
| `cat.sit`, `cat.rise` | il s'assied, il se lève | |
| `cat.flinch` | il sursaute, le corps bas | |
| `cat.indoors` | à la Bahia, on lui demande de courir dans une pièce : elle continue au pas. Une fois par visite | - |
| `cat.view` | l'œil change de place. **Entre les oreilles et par les yeux, l'oreille de l'auditeur est à 25 cm du sol** : c'est le moment de rapprocher tout ce qui est petit | `view` : `behind`, `ears`, `eyes` |

## La chasse

Une partition en soi : le silence y compte autant que le son. Les pigeons s'envolent toujours à temps, aucun n'est jamais touché.

| événement | ce que l'on voit | en plus |
|---|---|---|
| `hunt.see` | il a l'œil sur un oiseau (la place est l'oiseau) | `d` distance |
| `hunt.creep` | il avance bas et lentement. Idée : fermer un peu le monde, garder ses pattes et leurs roucoulements | `d` |
| `hunt.alert` | les pigeons lèvent la tête : les roucoulements cessent | `d` |
| `hunt.freeze` | il s'immobilise | `d` |
| `hunt.calm` | ils recommencent à picorer | `d` |
| `hunt.close` | il est à moins de 1,10 m et ils n'ont rien vu. Une fois par chasse | `d` |
| `hunt.charge` | il s'élance | `d` |
| `birds.burst` | la volée quitte le sol, dans le même dixième de seconde que la charge | `n` nombre d'oiseaux |
| `birds.wing` | un oiseau en vol passe à moins de 1,60 m de lui. Dit une fois par oiseau, au plus près ; `k` monte quand il est proche. Au départ d'une volée il en vient plusieurs, jamais plus de seize par seconde | |
| `birds.settle` | la volée est reposée, ailleurs (Rabat) | `n` |
| `hunt.lost` | c'est fini, ou il s'est détourné | `near` : au plus près |

## Les petites choses

Elles ne s'entendent qu'à hauteur de chat. Les garder à la limite de l'audible, et sous un nombre de voix fixe : elles peuvent venir par poignées.

| événement | ce que l'on voit |
|---|---|
| `drop.fall`, `drop.land` | une goutte quitte une patte mouillée, puis touche la pierre. Sept d'un coup quand il secoue la patte |
| `cat.splash`, `cat.lap`, `cat.shake` | la patte dans l'eau, la langue, la patte secouée |
| `feather.fall`, `feather.land` | après l'envol, quelques plumes descendent en 3 à 8 s |
| `ants.near` | l'oreille arrive près d'une file de fourmis. Une fois par arrivée |

## La cigogne

`stork.wing` à chaque battement, `stork.leave` et `stork.land` quand elle quitte ou touche son perchoir, `stork.over` quand elle passe au-dessus du chat pendant la promenade guidée (`h` : hauteur en mètres, environ 2,5).

## La promenade guidée du chat, 55 à 62 s

Un chapitre s'ouvre à chacun de ces moments ; ils suffisent pour une musique ou une ambiance en six temps. Les durées varient d'une seconde ou deux, car le chat attend vraiment que les pigeons baissent la tête : **s'accrocher aux événements, pas au chronomètre.**

| événement | Rabat | Marrakech | l'image |
|---|---|---|---|
| `walk.begin`, `walk.calm` | 0 s | 0 s | il est assis au soleil ; la poussière, les fourmis |
| `walk.hunt` | 14 s | 14 s | par ses yeux, puis de côté : il rampe vers les pigeons |
| `walk.fright` | 25 s | 25 s | la cigogne passe au ras, tout s'envole, il sursaute puis court |
| `walk.view` | 34 s | 40 s | là-haut, face à la tour ou au minaret ; la cigogne se pose tout près |
| `walk.return` | 45 s | 52 s | le même cadre qu'au début ; il revient s'asseoir |
| `walk.end` | 55 s | 62 s | `whole` : 1 si le film est allé au bout, 0 si quelqu'un a repris les commandes |

## Les règles de la maison

- Aucun appel à la prière, aucune voix devant les tombes, rien dans le mausolée de plus que ce qui s'y trouve déjà (`player.hush(p)` et `player.hall(p)` le disent).
- Un son par geste, à sa place, à sa force. Si un son ne tombe pas juste après deux essais, l'enlever : le silence est meilleur.
- Ne pas toucher à ce qui sonne déjà juste.
