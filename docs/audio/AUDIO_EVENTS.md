# Événements et synchronisation

Une scène fournit une liste déclarative. Chaque position est exprimée en mètres depuis Hassan, avec l’axe vertical y et le niveau du fleuve à −32. Le chargeur crée `world.places.here.ears` et garde le cycle de vie des objets. Exemple de forme acceptée pour la rive et le café, avec hauteurs illustratives.

```js
g.sounds = [
  {kind:'sea', shore:'river', name:'river bank 6', x:-709, y:-32, z:-1097, r:25, g:.22},
  {kind:'voices', cafe:true, name:'cafe terrace', x:-720, y:-18, z:-1092.5, r:8, g:.12}
];
```

| kind | Résultat et condition |
|---|---|
| fountain | Jet de proximité et couche de synthèse réduite lorsque le fichier joue |
| water | Eau calme, canal et source. À Chellah, `rimHeight` permet un trajet atténué au-dessus de la margelle si la voie est libre |
| sea | Houle atlantique jusqu’à trois rayons et cris espacés de 16 à 40 s. Une rive fluviale utilise water |
| boats | Craquements de coque toutes les 5 à 17 s en zone audible |
| birds | Roucoulements toutes les 6 à 18 s, modulés par l’heure. Un survol rapide à hauteur des arbres peut déclencher un envol sonore de jour |
| storks | Bec synchronisé par life.js et froissements pendant le lissage des plumes. En l’absence d’animation, bec distant toutes les 22 à 62 s |
| traffic | Passage routier toutes les 12 à 35 s selon la proximité et l’heure |
| voices | Brouhaha, chuchotements espacés de 10 à 24 s et, au café, verre et thé. Liés aux visiteurs |

Ces durées sont des plages de réarmement. La première échéance vaut 36 % du tirage. Les distances, obstacles, priorités et indisponibilités peuvent supprimer un événement. Un passage proche du tram, un envol ou un accostage laisse un moment de calme avant les prochains événements spontanés. Les nappes et les gestes restent actifs. Un arrêt ne crée aucune file de rattrapage.

## Gestes

- Le compteur de contacts `clacks` pilote les claquements. `throat` adapte leur timbre. Les oiseaux secondaires restent à environ un quart du niveau de proximité initial.
- Le pas du chat choisit pierre, herbe ou bois. Une éclaboussure colore progressivement les sept pas qui suivent. Le troisième appel rapproché change de famille. Un chat éveillé à moins de 14 m peut répondre après 1,9 à 3,8 s, avec une pause de 55 à 100 s. Le même chat doit encore être éveillé et audible au moment de la réponse. Cette réponse n’anime pas la mâchoire du chat secondaire.
- À l’arrêt, le ronronnement apparaît après six secondes si le chat est au sol, hors des zones de silence et sans boire. L’eau suit les contacts de langue. Le mausolée et sa terrasse conservent les restrictions de gestes.
- `chime()` utilise la céramique, l’ouverture et la fermeture du carnet utilisent le papier. Les réglages de niveau sont `world`, `animals`, `people`, `interface`, de 0 à 1 via `world.sound.level(groupe, valeur)`.
