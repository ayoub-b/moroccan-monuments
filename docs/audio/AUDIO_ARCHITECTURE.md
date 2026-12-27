# Écouter à hauteur d’animal

Le chat entend ses pattes au premier plan. Une source extérieure reste repérée par rapport à la vue. L’oreille avance de 74 % de la caméra vers sa cible pour le chat et de 44 % pour la cigogne. La direction horizontale précédente est conservée à la verticale. La stéréo repose sur le panoramique à puissance constante et des réflexions latérales. Ce rendu ne simule ni morphologie individuelle de l’oreille ni hauteur binaurale.

## Chaîne

1. `Sound.start()` ouvre un AudioContext au premier geste. Le bruit filtré, les transitoires de bec et les autres gestes procéduraux restent disponibles si un fichier manque. Sans Web Audio, le jeu peut continuer silencieusement.
2. `Library` lance jusqu’à trois chargements et décodages simultanés. Les familles arrivent par animal et par proximité. Chaque tirage prend une variante disponible. Une requête échouée reste marquée pendant la session. Aucun pas en retard ne sera rejoué.
3. `Director` examine l’environnement environ dix fois par seconde et retient la source la plus forte de chaque famille. Le gain décroît selon 1 / (1 + (distance / rayon)²). Un obstacle détecté par échantillonnage des collisions atténue et filtre les sources de quartier et le tram. Le temps du feuillage alimente le vent. L’heure module la circulation et les oiseaux.
4. `Mixer` traite les fichiers mono par filtre, enveloppe, gain et panoramique. Les nappes se recouvrent, avec variations de longueur, de position et de hauteur. Les sources continues suivent la vue. Les événements ponctuels conservent leur panoramique initial. Les quatre groupes sont réglables dans le panneau d’information. Un appel ou une découverte baisse brièvement l’ambiance à 72 % sans déplacer les curseurs.
5. Le signal principal et les retours stéréo passent par un compresseur et un coupe-bas à 58 Hz. Deux réflexions courtes et une convolution synthétique de 1,9 s rendent cinq situations distinctes. Les retours varient entre plein air, cour basse, pavillon, dessous de pont et intérieur du mausolée. Les salles des nouveaux quartiers n’ont pas encore de volumes acoustiques propres.

## Budget et extinction

La limite des extraits simultanés est de 12 en qualité basse et 22 sinon, avec jusqu’à trois fins de fondu supplémentaires lors des remplacements. La synthèse a ses propres nœuds. Les événements modestes peuvent céder la place aux gestes. Les échantillons décodés sont réutilisés jusqu’au rechargement. Le curseur général et le rideau coupent progressivement la sortie et arrêtent les extraits. Les délais de quartier sont remis à zéro au changement de liste active. Le mode visiteurs contrôle aussi les voix. Les réglages sont conservés dans `rabat.levels` si le navigateur autorise le stockage.

La musique reste hors de cette branche. Le cap artistique reste une ville lisible par ses distances et ses moments de calme.
