# Marrakech · Commande sonore

La Koutoubia, ses jardins et Jemaa el-Fna (`marrakech.html`) utilisent le moteur de Rabat, avec ses règles de distance, de murs, de priorité et de silence. La banque contient 132 coupes de Marrakech dans 34 familles, dont les trois gestes supplémentaires. Les sources sont des créations Sound montées pour cette scène. Les MP3 sont livrés dans `public/audio`. Les WAV source restent hors du dépôt.

**À compléter** — Sound a bloqué la prise musicale `gnaoua`. Les mains et les pas se font entendre séparément à 104 BPM, sans atténuer les musiciens voisins. Une demande signalée par le test de promenade ne prouve pas qu’un fichier a été décodé.

Les 31 familles de Rabat restent disponibles. Les deux dernières variations de bruant assemblent les deux cris courts en ordre inverse. Le conteur joue par souffles, sifflements et imitations, avec les rires du public.

## Prises et déclenchements

Les sources `square`, `fronds`, `soar`, `avenue` et `nightfall` sont stéréo. Les autres sont mono. Niveaux et filtres sont réglés par `prepare.py`. Prises sèches : la distance, les murs et l’espace sont ajoutés par le moteur.

| Famille | Variantes | Durée | Ce qu’on entend | Ce qui la déclenche |
|---|---|---|---|---|
| `hoof` | 8 | 0,12 à 0,25 s | **Un seul** sabot ferré sur l’asphalte, net, corne et fer. Deux nuances : quatre plus sourds (postérieurs), quatre plus clairs | Chaque patte posée, au rythme des chevaux à l’image. Au pas quatre temps, au petit trot deux. Avant l’arrivée des prises, un choc de synthèse |
| `wheels` | 2 | 8 à 12 s | Roues de calèche : bandage de caoutchouc, moyeu, bois de la caisse qui travaille. Texture continue, sans sabots | Fond continu, hauteur et niveau selon la vitesse (2,9 m/s au plus) |
| `jingle` | 5 | 0,3 à 0,8 s | Grelots et boucles du harnais, un petit balancement | Toutes les 0,55 à 1,5 s en marche |
| `snort` | 3 | 0,6 à 1,4 s | Cheval au repos qui souffle, tranquille | À l’arrêt, à moins de 20 m, toutes les 14 à 48 s |
| `moped` | 2 | 6 à 10 s | Cyclomoteur deux-temps à régime stable, sans démarrage ni freinage | Les trois plus proches à moins de 46 m, un seul en qualité basse. Le moteur règle le régime et l’effet Doppler |
| `square` | 2, **stéréo** | 12 à 20 s | Rumeur d’une grande place le soir : foule large, aucune phrase reconnaissable, aucune musique | Fond de Jemaa el-Fna |
| `grill` | 2 | 8 à 12 s | Braises, graisse qui crépite, soufflet au loin | Onze étals de la place |
| `sizzle` | 4 | 0,8 à 1,8 s | Viande posée sur le gril | Toutes les 4 à 14 s près des étals |
| `press` | 3 | 1 à 2,2 s | Presse à levier, une orange écrasée, le jus dans le verre | Toutes les 6 à 17 s devant les charrettes |
| `cups` | 5 | 0,6 à 1,4 s | Les gobelets et la clochette de laiton du guerrab, le porteur d’eau | Toutes les 3 à 9 s, quatre porteurs d’eau |
| `bunting` | 5 | 0,8 à 1,8 s | Bruant du Sahara (*Emberiza sahari*, « tibibt »), chant court et grêle des toits | Toutes les 5 à 19 s de jour |
| `palm` | 9 | 0,18 à 0,19 s | Mains des spectateurs autour du danseur | Au contact des paumes du premier rang. En mode léger, seules les mains du danseur sont animées dans ce groupe. |
| `slipper` | 9 | 0,53 s | Cuir qui frotte et retombe sur une dalle | Le danseur repose le pied après avoir tourné |
| `gnaoua` | 0 sur 3 | 16 à 30 s | Guembri grave, qraqeb métalliques, réponse d’un chœur d’hommes sans paroles distinctes | Le cercle des Gnaoua |
| `ghaita` | 3 | 14 à 24 s | Ghaïta et bendir des charmeurs de serpents, phrase nasillarde et ronde | Le cercle des serpents |
| `tale` | 3 | 14 à 24 s | Conteur : le ton, le suspense, un silence, le rire du public. **Pas de mots intelligibles** tant qu’un locuteur n’a pas relu le texte | Le cercle du conteur |
| `drums` | 3 | 12 à 20 s | Bendirs et tarijas, un cercle de rythme, claquements de mains | Le cercle des percussions en journée |
| `dakka` | 3 | 17,14 à 21,43 s | Dakka marrakchia instrumentale en stéréo, appels, réponses et final à 112 BPM | Même cercle, de l’heure dorée à la nuit |
| `horn` | 3 | 0,68 à 1,33 s | Avertisseur de deux-roues | À moins de 18 m en approche, toutes les 35 à 75 s |
| `click` | 4 | 0,46 à 0,76 s | Appel de langue du cocher | Départ après plus d’une seconde d’arrêt, à moins de 14 m |
| `applause` | 1 | 3,76 s | Quelques mains répondent au cercle | À une jonction sur deux en moyenne, à moins de 16 m, avec 40 à 80 s de repos |

### Du sol aux remparts

| Famille | Variantes | Ce qu’on entend et quand |
|---|---|---|
| `avenue` | 2 | Circulation lointaine en stéréo derrière les jardins. La rumeur faiblit de nuit et disparaît dans les zones de recueillement. |
| `bark` | 5 | Sur le bois, les prises de griffes suivent les pattes. À la descente le timbre devient plus mat. Sur la pierre, le chat garde les griffures de Rabat. |
| `trill` | 4 | Trille du chat au deuxième appel rapproché. Un chat éveillé à proximité peut lui répondre. |
| `pad` | 8 | Coussinet sur dalle à chaque appui. L’impulsion et la réception d’un saut ont des intensités différentes. |
| `dust` | 3 | Pas sur la terre fine des allées, pour le chat et la cigogne. |
| `splash` | 3 | Petites éclaboussures dans les passages à gué. |
| `silk` | 5 | Le chat lèche sa patte puis se frotte la joue au milieu du cycle de toilette de 2,7 s. Son ronron se fait plus discret. On entend aussi les autres chats à moins de 5 m. |
| `bill` | 8 | Un choc de bec par contact des mandibules. La gorge déployée donne un son plus grave. |
| `twig` | 4 | Les brindilles plient sous les cigognes qui reviennent au nid. |
| `swift` | 3 | Cris mobiles des martinets autour du minaret, de jour. |
| `soar` | 2 | Souffle en vol modulé par la vitesse, le vent et l’inclinaison. Au freinage, les plumes froissent. |
| `fronds` | 2 | Palmes au-dessus des allées, modulées par les rafales, sur une largeur de 8 m. |
| `ripple` | 2 | Clapot des trois bassins calmes à l’ouest. |
| `nightfall` | 2 | Grillons au crépuscule dans six parcelles. Les prises remplacent les grillons de synthèse quand elles sont audibles. |

Au pied du minaret et sur la place, le chat suit du regard les pigeons posés. Les oiseaux anticipent son approche quand il court. Chaque pigeon garde sa position sonore pendant le vol. Au décollage le roucoulement cesse et on entend les premières ailes. Les départs simultanés partagent une prise. Une plume froisse à la pose. Une cigogne éveillée au nid peut répondre de jour à un claquement de bec après la dernière frappe du joueur.

Les treize jets du canal se partagent une voix. La même règle vaut pour les palmiers et les étals de chaque famille. Les terrasses du café placent les verres, le thé et les murmures à la hauteur des tables, au sol et sur le toit.

### Au bord de la halqa

Sur la place, à (431, −33), le danseur retombe un temps sur deux et les mains du premier rang se ferment au quart du temps suivant. Les appels `palm` et `slipper` suivent les gestes de `crowd.js`. Ils disparaissent quand on masque les passants. Les enregistrements bruts sont `palmsfx.wav` et `dancefx.wav`.

Pour compléter la scène musicale, privilégier une prise originale autorisée par les interprètes, sans répertoire repris. Prévoir trois variantes instrumentales de huit mesures à 104 BPM en 4/4 (18,462 s chacune), prises sèches, avec une mesure de décompte séparée et sans applaudissements. Enregistrer si possible le guembri et les qraqeb sur deux pistes distinctes. Les bruitages du public restent pilotés par le jeu.

### Musiques et conte

Le jour, les tambours jouent trois fois huit mesures à 112 BPM. Quand la densité de la foule atteint 0,70, la dakka prend le relais à la fin de la phrase en cours. Pour entrer au bord du cercle, ouvrir `marrakech.html?hour=19.5&cat=446,1,-46,0&audioDebug` et choisir « Marcher avec le chat ».

**L’entrée** est une création instrumentale de 55,71 s pour les quatre percussionnistes. Elle condense l’idée du passage du lent au rapide évoqué par [Siham El Mallas dans Asharq](https://asharq.com/culture/109049/الدق-ة-المراكشية-ترانيم-شعبية-بصبغة-روحية/). Les sons viennent de compositions Sound montées pour la scène. Aucun extrait de spectacle ni chant rituel n’est utilisé.

| Départ | Mesures | Ce qu’on entend et ce qu’on voit |
|---|---|---|
| 0 s | 8 | Appel de peau, réponses des paumes, puis entrée des autres tambours. |
| 17,14 s | 8 | Le grave se resserre. À 25,71 s puis 30 s, le premier rang répond seul. Le meneur relance le groupe. |
| 34,29 s | 10 | Deux musiciens jouent en doubles. Le métal s’écarte un instant après le signal de cuivre. La frappe finale à 51,43 s laisse place à la foule. Une fin sur deux garde seulement le fond de place. |

Le fichier `affous.wav` reçoit un gain unique au découpage pour conserver les écarts entre phrases. Les trois MP3 se suivent dans l’ordre. Le mixeur sépare les deux côtés de la même prise stéréo, ancrés aux deux paires de percussionnistes. Les gestes de `src/marrakech/dakka.js` suivent la prise réellement audible. Dans les quinze derniers mètres, les voix et la ghaïta s’éloignent progressivement dans le mix. Vérifier la marche de face, puis le passage derrière les musiciens, en stéréo et en mono.

La ghaïta alterne deux prises de huit mesures et une de dix à 132 BPM, avec une atténuation de 3 dB à 2,5 kHz. La première entrée suit l’horloge des gestes. Les suivantes sont programmées sur l’horloge audio. Depuis la lanterne, seuls les graves de la place et des tambours portent. Au sol, une zone de silence protège la mosquée et le tombeau.

`gnaoua`, `ghaita`, `tale`, `drums` et `dakka` sont joués **en entier**, une prise après l’autre sans fondu ni variation de hauteur. Les autres fonds sont des tranches de 4,5 à 8,5 s prises au hasard dans la prise.

- Couper sur un nombre entier de mesures : première frappe à l’instant zéro, fin juste avant le temps suivant.
- Garder le tempo et le mode entre variantes. La dakka suit toujours le même ordre, les autres familles sont tirées au sort.
- Créations originales. Aucune reprise d’un chant existant, aucune invocation religieuse, pas d’appel à la prière.
- Le MP3 peut ajouter quelques millisecondes de silence aux bords sur Safari. Écouter la jointure sur iPhone. Des prises longues la rendent rare.

## Où cela se passe

Mètres, origine au pied du minaret, x vers l’est, z vers le sud. `r` : distance où le niveau a baissé de moitié. `g` : niveau à la source.

| `kind` déclaré | Famille jouée | Position (x, z) | r | g |
|---|---|---|---|---|
| `crowd` | `square` | 452, −44 | 55 | .20 |
| `gnaoua` | `gnaoua` | 431, −33 | 16 | .42 |
| `snakes` | `ghaita` | 464, −36 | 18 | .34 |
| `tales` | `tale` | 491, −45 | 8 | .32 |
| `drums` | `drums` ou `dakka` | 446, −53 | 22 | .40 |
| `grill` | `grill`, `sizzle` | 11 foyers de la place | 9 | .26 |
| `juice` | `press` | 16 charrettes des deux rangées | 8 | .30 |
| `sellers` | `cups` | 97, −10 (esplanade) ; 426, −9 ; 428, −10 ; 470, −24 | 9 | .40 |
| `buntings` | `bunting` | −20, −6 ; 418, −70 ; 56, −50 ; −228, 61 ; −301, 77 | 18 à 30 | .13 à .22 |
| calèches | `hoof`, `wheels`, `jingle`, `snort` | treize voitures, dont trois devant l’esplanade de la Koutoubia. Celle où l’on monte attend en 113,8 ; 5,6 | 11 | |
| deux-roues | `moped` | sur les avenues | 8 | |

La liste complète vit dans `src/marrakech/sounds.js`, `jemaa.js`, `gardens.js` et `wild.js`. Elle se lit en jeu dans `world.places.here.ears`.

## Ce que le moteur sait déjà

- `src/audio/carriage.js` reçoit `{x, y, z, speed, stride, length, horses, riding}` pour chaque calèche. `stride` est la phase de la foulée de l’image. Le rythme des sabots vient d’elle, donc un son de sabot ne doit contenir qu’un seul choc.
- Dans la calèche (`riding`), sabots et roues sont un peu en retrait, comme depuis le siège.
- Les sons des gens (`square`, musiques, `cups`, `press`) se taisent quand le visiteur masque les passants.
- Sous la patte du chat : `land.tread(x, z)` répond `stone`, `grass` ou `earth`. Sur la calèche, `wood`.
- Aucune voix ni musique n’est placée au tombeau de Lalla Zohra ni à la mosquée.

## Livrer

1. Placer les WAV nommés dans `tools/audio/prepare.py` dans le même dossier. Les deux phrases `bunting-pairs` sont assemblées à partir de `buntingB.wav`.
2. Lancer `python3 tools/audio/prepare.py /chemin/des/wav marrakech` pour conserver les coupes de Rabat. Le dernier argument accepte aussi `rabat`. L’omettre pour reconstruire les deux villes ensemble.
3. `node --test tools/audio/check.test.mjs`, puis `node tools/marrakech/walk.mjs sound`. Le second se promène dans la ville, monte dans la calèche et affiche les familles demandées à chaque lieu.
4. Écouter avec `marrakech.html?audioDebug` : la liste des voix actives s’affiche à l’écran.

## Parcours des animaux

Avec `marrakech.html?audioDebug`, comparer haut-parleurs et casque, puis le mode `q=low` limité à douze voix.

- Chat, matin. Appeler avec **C** près du chat en (57, −9). Vérifier que le voisin ne répond ni dans son sommeil ni pendant sa toilette.
- Grimpe. Face au dattier en (76,8, 100,9), à moins de 42 cm du tronc, appuyer sur **Espace**, puis avancer pour monter, reculer pour descendre ou sauter pour lâcher. Comparer le bois à la pierre des ruines en (−75,32, −29,68).
- Pigeons. Approcher les pigeons en (27, −47), passer de la pierre à la terre puis se poser près du bassin en (83,3, −8,6). Laisser le chat boire, ronronner et se laver. Appeler deux fois à moins de trois secondes d’intervalle.
- Cigogne. Sur les remparts, faire claquer le bec, décoller, incliner les ailes, freiner et se poser. En haut de la tour, vérifier le retour discret des tambours et des martinets de jour.
- Jardins. Comparer midi et nuit en (−151, 125,8) au bord de l’eau, puis en (−38, 160) au milieu des grillons. Finir en terrasse vers (505, −7,5) au-dessus de la place.

## À écouter en premier

1. La calèche au départ du pied du minaret : l’accord entre les pattes et les sabots, puis le passage de l’asphalte au bruit de la place.
2. Passer de la ghaïta aux tambours au crépuscule. Comparer les attaques dans chaque cercle et vérifier que les mains et les pas du cercle ne baissent pas le niveau des musiciens voisins.
3. Le haut du minaret : il ne reste qu’une rumeur, les bruants et le vent.
