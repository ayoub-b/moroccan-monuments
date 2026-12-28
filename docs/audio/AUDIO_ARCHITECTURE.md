# Écouter à hauteur d’animal

Le chat entend ses pattes au premier plan. Une source extérieure reste repérée par rapport à la vue. L’oreille avance de 74 % de la caméra vers sa cible pour le chat et de 44 % pour la cigogne. La direction horizontale précédente est conservée à la verticale. La stéréo repose sur le panoramique à puissance constante et des réflexions latérales. Ce rendu ne simule ni morphologie individuelle de l’oreille ni hauteur binaurale.

## Chaîne

1. `Sound.start()` ouvre un AudioContext au premier geste. Le bruit filtré, les transitoires de bec et les autres gestes procéduraux restent disponibles si un fichier manque. Sans Web Audio, le jeu peut continuer silencieusement.
2. `Library` lance jusqu’à trois chargements et décodages simultanés. Les familles arrivent par animal et par proximité. Chaque tirage prend une variante disponible. Si le réseau coupe, la prochaine demande pourra réessayer après 1, 4, 16 puis 60 secondes au maximum. Le retour en ligne lève ce délai. Un fichier introuvable ou indécodable reste écarté pour la session. Aucun pas en retard ne sera rejoué.
3. `Director` examine l’environnement environ dix fois par seconde et retient la source la plus forte de chaque famille après atténuation par les obstacles. Pour stabiliser deux positions proches en niveau, le choix précédent reçoit une marge de 10 % réservée au classement. Le gain décroît selon 1 / (1 + (distance / rayon)²). Un obstacle détecté par échantillonnage des collisions atténue et filtre les sources de quartier et le tram. Le temps du feuillage alimente le vent. L’heure module la circulation et les oiseaux.
4. `Mixer` traite les fichiers mono par filtre, enveloppe, gain et panoramique. Les nappes se recouvrent, avec variations de longueur, de position et de hauteur. Les sources continues et les événements ponctuels dotés d’une position suivent la vue. Les petits gestes sans position explicite gardent leur panoramique initial. Les quatre groupes sont réglables dans le panneau d’information. Un appel ou une découverte baisse brièvement l’ambiance à 72 % sans déplacer les curseurs.
5. Le signal principal et les retours stéréo passent par un compresseur et un coupe-bas à 58 Hz. Deux réflexions courtes et une convolution synthétique de 1,9 s rendent cinq situations distinctes. Les retours varient entre plein air, cour basse, pavillon, dessous de pont et intérieur du mausolée. Une estimation locale de l’abri module ces cinq profils à partir des collisions existantes.

## Budget et extinction

La limite des extraits simultanés est de 12 en qualité basse et 22 sinon, avec jusqu’à trois fins de fondu supplémentaires lors des remplacements. La synthèse a ses propres nœuds. Les événements modestes peuvent céder la place aux gestes. Les échantillons décodés sont réutilisés jusqu’au rechargement. Le curseur général et le rideau coupent progressivement la sortie et arrêtent les extraits. Les délais de quartier sont remis à zéro au changement de liste active. Le mode visiteurs contrôle aussi les voix. Les réglages sont conservés dans `rabat.levels` si le navigateur autorise le stockage.

La musique reste hors de cette branche. Le cap artistique reste une ville lisible par ses distances et ses moments de calme.

## Deuxième itération · relief au casque

La stéréo reste le réglage initial. Le commutateur du panneau de mixage est mémorisé sous `rabat.headphones`. Pour comparer sans modifier le stockage, ouvrir `?headphones=on` ou `?headphones=off`. Le sélecteur manuel reste actif. La nouvelle position ne s’applique qu’aux sources localisables. Le ronronnement et le carnet gardent un centre stable.

- `depth.js` évalue le côté et l’arrière à partir de la direction horizontale de la caméra. Le mode casque réduit le panoramique, retarde l’oreille éloignée de 0 à 0,53 ms et atténue ses aigus jusqu’à 5,5 dB. Un son situé derrière perd de la brillance. La position des longues occurrences, par exemple la théière, est réévaluée pendant leur lecture. Les nœuds supplémentaires sont libérés à la fin de chaque extrait. Il s’agit d’une approximation stéréo sans suivi des mouvements physiques de la tête.
- Six directions horizontales et une vérification en hauteur estiment le couvert. Le coût maximal est de 37 appels à `solid.inside` par mesure, espacés d’au moins 160 ms, ou 250 ms en qualité basse. Les retours gauche et droit suivent les obstacles de leur côté. La ville, le vent et les jets synthétiques reculent à l’abri. La sonde haute atteint 10 m pour les coupoles de Bab Rouah. Un plafond absent de la collision sera inaudible.
- Les bruits d’air répondent au virage et au freinage. Sous cinq mètres au-dessus de l’eau, le survol rapide fait monter le clapot. Le signal suit la position de la cigogne. Une seconde entrée d’eau et quelques gouttes complètent chaque coup de rame proche. Une courte résonance amortie donne du poids aux contacts avec le bois et au passage des cinq points de la rame de tram.
- Les tentatives de reprise du contexte après interruption utilisent la visibilité de la page et les gestes de l’utilisateur. Le réglage silencieux est respecté.
