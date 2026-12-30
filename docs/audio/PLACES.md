# À hauteur de chat

Le vent passe entre les colonnes de la tour Hassan. À Chellah, les claquements de bec se détachent du feuillage et du courant. On retrouve ces oiseaux au-dessus des remparts du Badi, avec un vent beaucoup plus sec. Sous les voûtes, on suit la chute des gouttes à l’oreille.

## Écouter la sortie du jeu

Depuis la racine, avec les dépendances du projet, Playwright, Chromium et FFmpeg installés.

```sh
node --test tools/audio/check.test.mjs
npm run check:acoustics
npm run check:loud
node tools/audio/places.mjs
```

Si nécessaire, fixer `CHROMIUM` au chemin du navigateur. On peut limiter le parcours en ajoutant les pages voulues après le dossier de sortie, par exemple `rabat badi`.

Le test lance les quatre pages à midi en qualité basse. Il passe par les points de voyage du jeu, avec l’oreille à 16–21 cm du sol, les visiteurs présents et les réglages par défaut sur haut-parleurs. Il saute le dessin et attend le décodage des sons. Les cinq premières secondes mesurent donc l’arrivée en jeu une fois les sons disponibles. Le délai du réseau reste à mesurer sur appareil.

Le contexte Web Audio hors ligne conserve les bus, les effets, la réverbération et le compresseur du jeu. Chaque WAV stéréo contient par défaut 12 secondes de la sortie à 48 kHz, sans normalisation. Le relevé historique ci-dessous utilisait `SECONDS_PER_STOP=24` avant l’ajout des jardins. Les JSON indiquent les sons joués, la position et les niveaux RMS en dBFS. La dernière colonne simule un petit haut-parleur par sommation mono et filtrage de 320 à 7 200 Hz, sans compensation. Ce filtre de contrôle ne touche ni au jeu ni aux WAV.

| Point d’écoute | 5 premières secondes | 24 secondes | Mono filtré |
| --- | ---: | ---: | ---: |
| Tour Hassan | −28,3 | −27,8 | −30,1 |
| Chellah | −27,8 | −28,5 | −30,0 |
| Kasbah des Oudayas | −27,7 | −28,0 | −30,8 |
| Bab Rouah | −28,2 | −27,7 | −31,0 |
| Souks | −28,7 | −28,0 | −29,7 |
| Bahia, grande cour | −28,4 | −27,7 | −29,7 |
| Bahia, salle ouest | −30,1 | −29,8 | −31,3 |
| Badi, cour | −27,6 | −27,6 | −30,6 |
| Badi, souterrain | −28,6 | −28,4 | −32,1 |
| **Ensemble** | **−28,3** | **−28,1** | **−30,5** |

L’ensemble est calculé sur la puissance moyenne des neuf prises de durée égale. Sur ce parcours, la crête atteint −8,4 dBFS. Les variations de la faune et des mouvements peuvent changer les valeurs d’une écoute à l’autre.

## Avec les nouveaux niveaux

Le tableau ci-dessus date d'avant la fusion avec le relevé général du son ([HANDOFF.md](HANDOFF.md)). Les couches d'un lieu et ses appels passent par `own: true` : leur équilibre est gardé (`OWN` dans `src/audio/space.js`), la courbe des autres voix ne s'y applique pas. Une prise ajoutée ici doit aussi être nommée dans `tools/own_audio.sh` et dans le script `tools/pages*.sh` de sa page. Vérifier avec `node tools/audio/places.mjs` et `npm run check:loud`.

## Jardins de la Koutoubia

Le dixième point d’écoute est l’allée des orangers. La carte donne les contours des jardins et des parcs dans `site.plots`. La distance au bord est calculée au niveau de l’oreille, y compris sur les chemins de terre. Durant les quatorze premiers mètres, les détails de la rue s’estompent et le bruissement des feuilles prend le relais. La fontaine, les palmiers et les oiseaux restent à leur place. On peut entendre la ville au loin.

Pour vérifier la transition, suivre la rue à l’ouest du jardin, puis rentrer vers l’allée de la fontaine. Au bord de la rue, le son des sabots suit la foulée. Un mur plein coupe le trajet direct. Près d’une ouverture, le son peut parvenir par le coin. Le chat qui monte à bord garde le son de sa propre calèche.

## Entre la source et le chat

Le [calcul du trajet](../../src/audio/propagation.js) interroge [la scène](ACOUSTICS.md) à partir de `S.ear`. Les six bandes de perte de `between` donnent un niveau et une fréquence de coupure. Une haie laisse passer une partie des aigus. Derrière un mur, `route` donne la première ouverture, le détour et l’ouverture la plus étroite. Le retard correspond au détour à 343 m/s, avec une limite de 99 ms. Le mélange conserve une seule voix par source. La transmission par le mur est prise en compte dans son niveau. Dans une ruelle sans pièce délimitée, le graphe local peut encore trouver un chemin autour du coin.

- **Bahia** — Dans la salle ouest, la fontaine arrive par la porte centrale. Essayer `__world.acoustics.change('door 15', {open: 0})` puis la rouvrir avec `{open: 1}`. Une fenêtre peut prendre le relais. La boucle de la cour et le jet de proximité suivent tous deux les bassins en eau. Dans la cour blanche, on entend surtout les galeries qui la bordent.
- **Badi** — Sous terre, la rumeur de la rue se tait. Le vent entre par l’escalier ou le passage du jardin. La réverbération et les gouttes restent dans les voûtes.
- **Marrakech** — Le marteau suit le poste des dinandiers côté ruelle. Essayer `__world.acoustics.change('coppersmiths', {active: false})` dans les souks. Le bruit de foule continue. Les sabots suivent uniquement la foulée dans `carriage.js`.
- **Sols** — Le marbre, le carrelage et la brique modifient la couleur du contact des pattes dans les palais. Les éclaboussures ont leur propre son.

Les commandes de vérification agissent sur le son seul. Recharger la page pour retrouver les états initiaux et les horaires des commerces.

## Montage et implantation

- Les quinze prises originales créées avec OpenAI Sound donnent quatorze boucles et deux claquements de bec. Les appels ponctuels, la rivière et les voix de la Kasbah puisent aussi dans la banque du jeu. Le détail des coupes figure dans [cuts.json](cuts.json).
- Avec les prises WAV originales, `python tools/audio/prepare.py DOSSIER places` prépare les fichiers avec NumPy, SciPy et FFmpeg. Le raccord à puissance constante est inclus dans chaque boucle. L’horloge audio assure la continuité même si le rendu ralentit.
- [Le choix des couches](../../src/audio/places.js) suit l’oreille. Dans la Kasbah, le ressac s’assourdit entre les murs. Le trafic de Bab Rouah reste du côté de la rue quand le chat tourne sous la porte. Les voix, les pas et les marteaux des souks suivent le réglage des visiteurs.
- À la Bahia, le bruit de la fontaine traverse les portes et se fond dans les réflexions de la salle. Au Badi, la profondeur et la présence d’une voûte distinguent le sous-sol des jardins encaissés. Les oiseaux de la cour se taisent sous la voûte.
