# Rabat à deux hauteurs · transmission à l’équipe des scènes

## Message à transmettre · version 2

> Utilise le kit Rabat V2 pour le son hybride, les traversées et le tram. Le travail est sur la branche locale `feat/living-audio`, à partir de `61a2f2d`. Ton contrat `g.sounds` convient. Les 26 points de visite de Chellah, des Oudayas et de Bab Rouah ont été parcourus dans Chromium. Garde tes coordonnées et tes animations. La fusion se prépare sur une branche de revue.
>
> Conserve les huit valeurs de `kind`, les mètres du monde et les noms actuels. Pour lever deux ambiguïtés aux Oudayas, tu peux ajouter `shore: 'river'` aux six points « river bank », `shore: 'ocean'` aux cinq « ocean shore » et `cafe: true` à « cafe terrace ». C’est facultatif tant que les noms restent stables. Aucun fichier audio à charger côté scène.
>
> Garde les appels de bec liés à `clacks` dans `life.js`. Pour les chats, laisse disponibles `g.life.cats[].p` et `clip`. Le son lit maintenant les collisions pour estimer l’abri et les réflexions latérales. Garde des murs et plafonds cohérents avec la géométrie des porches, en laissant les ouvertures libres. Aux Oudayas, les salles et le jardin donnent déjà des réponses différentes. Aucune nouvelle couche de données obligatoire.
>
> Les deux barques, les quatre raccords de ponton, les rameurs et le tram sont déjà pris en charge dans `landmarks.js`. Évite une deuxième animation ou un second minuteur. Préserve `land.places`, les perchoirs mobiles et les contacts avec l’eau. Les changements communs sont recensés dans `sources/council/AUDIO.md`. Si tu modifies les quais, préviens-moi pour reprendre les points d’accostage.
>
> Le mode Écouteurs se teste avec `?headphones=on`, la stéréo avec `?headphones=off`. Garde le commutateur du panneau de mixage et les quatre curseurs. Sur Safari iPhone, les sensations de contact viennent du son. Aucune vibration du téléphone à simuler avec des contrôles cachés. Une éventuelle version native pourra relayer le contact du ponton, la pose de la cigogne et le passage proche du tram vers Core Haptics.
>
> Si tu as déjà intégré la V1 au commit `c5a25db`, tu peux utiliser uniquement le patch incrémental. Sinon, importe le bundle complet depuis un clone qui possède la base et son historique. Voir le guide d’intégration.
>
> Après rapprochement des branches, je propose une revue au casque du jardin au Café Maure, de la batterie au fleuve, puis un aller-retour du chat et un atterrissage de cigogne. Vérifie aussi le style des rameurs, des pontons et du tram de près. Ne publie rien avant validation commune.

## Repères

[Importer le travail](AUDIO_INTEGRATION.md) · [Moteur](AUDIO_ARCHITECTURE.md) · [Événements](AUDIO_EVENTS.md) · [Banque](AUDIO_ASSETS.md) · [Interactions](WORLD_INTERACTIONS.md) · [Essais](AUDIO_TESTING.md)
