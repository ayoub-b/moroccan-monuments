# Banque de Rabat

95 extraits (87 mono et 8 stéréo) issus de 33 prises générées avec OpenAI Sound. Les 31 familles couvrent 182,39 s de coupes avant les variations du moteur et pèsent 3 642 388 octets en MP3. Les sources sont des créations sonores. Elles ne constituent ni un relevé documentaire de Rabat ni une validation linguistique de la darija. Aucune musique incluse.

| Domaine | Familles et nombre de variantes |
|---|---|
| Chat | meow 4, call 2, purr 1, lap 6, claw 5 |
| Surfaces | grass 6, wood 4, stone 5 |
| Oiseaux | wing 3, feather 3, flock 1, coo 3, gull 3, nest 3 |
| Paysage | leaves 2, jet 2, river 2, surf 2 |
| Déplacements | row 8, moor 4, hull 5, bell 1, roll 2, joint 4, road 1 |
| Café | voices 2, whisper 2, glass 3, tea 1 |
| Interface | tile 3, paper 2 |

Le moteur épuise les variantes prêtes avant de remélanger. Avec au moins deux variantes disponibles, la jonction évite le doublon immédiat. Avec deux, l’ordre peut alterner de façon prévisible. Les cinq familles à prise unique restent les plus reconnaissables. Les différences de point de départ, d’intervalle, de hauteur, de distance et de masquage aident à varier leur présence.

Les deux extraits de chacune des familles `river`, `surf`, `voices` et `roll` conservent leurs deux canaux. Vérifier leur présence dans `dist/audio` après compilation.

## Maintenance

- Les fichiers du jeu sont dans `public/audio`. [cuts.json](cuts.json) contient le nom de la prise, les bornes en secondes et le nom de chaque extrait. Les quantités sont dans `src/audio/bank.js`.
- Les WAV de travail sont conservés séparément de la distribution. Pour refaire les coupes, utiliser `python3 tools/audio/prepare.py /chemin/des/wav` avec NumPy, SciPy et FFmpeg doté de libmp3lame. Le script réécrit les fichiers et les index. Il n’est pas requis pour jouer ni construire le site.
- Contrôler à l’oreille le bruit de fond et les fins de sons lors d’un remplacement. La préparation traite la phase, filtre sous 29 Hz, ajuste l’attaque des gestes et réserve de la marge aux crêtes.
- Prochaines prises à privilégier après écoute prolongée sur place — des voix de café validées localement, un roulement continu de tram et un ronronnement plus long. Comparer à des références autorisées de Rabat.
