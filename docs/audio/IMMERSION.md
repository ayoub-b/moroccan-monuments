# Rabat au casque · prototype d’écoute

La base de comparaison A est le prototype local V10+ avec les ambiances stéréo, les tables du café et les deux moitiés de la rame. Le patch cumulé inclut ces éléments et les trois changements de B. Sa base Git est `feat/v10-audio` au commit `b0174a43`. Il conserve les 95 extraits, dont huit en stéréo, et les commandes de volume existantes. Aucun changement de navigation ni de placement des visiteurs de Bab Rouah.

## Ce qui s’entend

- Les façades proches renvoient les sons brefs. Le point de réflexion doit appartenir à la face visible et les deux segments doivent être dégagés. Le retard relatif vient du trajet supplémentaire à 343 m/s. Le budget par attaque va jusqu’à trois retours, deux en qualité basse.
- En mode écouteurs, les sources localisées utilisent la HRTF de Web Audio. La caméra commande le cap et l’inclinaison. Les retours précoces restent panoramiqués. Le réglage est facultatif et la voie stéréo reste disponible. La HRTF est générique, sans suivi de tête.
- Si un mur coupe le trajet direct, le moteur cherche une ouverture parmi les coins proches et oriente l’arrivée vers le premier virage. Un détour modifie le niveau, le retard et le filtre. Les ambiances évoluent en marchant. Les sons brefs gardent le détour trouvé au départ. Le graphe horizontal vérifie la hauteur des faces et limite la recherche à 36 points et quatre virages. La portée est de 15 m, étendue à 30 m à Bab Rouah. Les piliers ronds et les garde-corps ne servent pas de réflecteurs. Le modèle de bassin conserve sa propre règle.

## Reproduire

Les tests navigateur utilisent Playwright avec Chromium, comme les autres tests du projet. La variable CHROMIUM peut désigner un exécutable local. FFmpeg est requis pour écrire les WAV. Exécuter depuis la racine du projet avec les données des scènes présentes.

```sh
node tools/audio/check.test.mjs
node tools/audio/survey.mjs
node tools/audio/walkthrough.mjs /tmp/immersion.wav
node tools/audio/listen.mjs /tmp/barque.wav
PHONES=off node tools/audio/listen.mjs
ENDURANCE=1 node tools/audio/listen.mjs
node sources/tools/tests/listening.mjs on
npm run build
```

Le relevé écrit les polygones de collision dans `/tmp/rabat-geometry.json`. La promenade de 52 s utilise ce relevé, une graine fixe et le moteur audio hors ligne. Elle place un groupe dans la dernière salle pour isoler l’effet des ouvertures. En jeu, le groupe est sur le parvis. Le vol et le passage du tram suivent des trajectoires de démonstration. Un second argument après le WAV permet de rendre la même promenade depuis une copie locale du prototype précédent.

Les deux pistes d’écoute sont ajustées à −24,2 LUFS intégrés par un gain constant sur chaque piste. Ce gain ne modifie pas le mix du jeu. Comparer à 12, 17 puis 22 secondes, puis écouter le vol vers 33,5 secondes. Pour la validation sur appareil, essayer les modes écouteurs activé et désactivé sur Safari iOS, tourner la caméra sous le pont et vérifier la reprise après interruption.
