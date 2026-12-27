# Rabat à deux hauteurs · transmission à l’équipe des scènes

## Message à transmettre

> J’ai préparé le son hybride, les traversées et le tram sur la branche locale `feat/living-audio`, à partir de `61a2f2d`. Ton contrat `g.sounds` convient. Les 26 points de visite de Chellah, des Oudayas et de Bab Rouah ont été parcourus dans Chromium. Garde tes coordonnées et tes animations. La fusion se prépare sur une branche de revue.
>
> Conserve les huit valeurs de `kind`, les mètres du monde et les noms actuels. Pour lever deux ambiguïtés aux Oudayas, tu peux ajouter `shore: 'river'` aux six points « river bank », `shore: 'ocean'` aux cinq « ocean shore » et `cafe: true` à « cafe terrace ». C’est facultatif tant que les noms restent stables. Aucun fichier audio à charger côté scène.
>
> Garde les appels de bec liés à `clacks` dans `life.js`. Pour les chats, laisse disponibles `g.life.cats[].p` et `clip`. Pour les prochains porches, indique le volume praticable, la hauteur sous plafond et les ouvertures si tu les connais. Ces volumes permettraient de différencier une porte voûtée d’un jardin. Le moteur actuel emploie les collisions pour assourdir certaines sources.
>
> Les deux barques, les quatre raccords de ponton, les rameurs et le tram sont déjà pris en charge dans `landmarks.js`. Évite une deuxième animation ou un second minuteur. Préserve `land.places`, les perchoirs mobiles et les contacts avec l’eau. Les changements communs sont recensés dans `sources/council/AUDIO.md`. Si tu modifies les quais, préviens-moi pour reprendre les points d’accostage.
>
> Après rapprochement des branches, je propose une revue au casque du jardin au Café Maure, de la batterie au fleuve, puis un aller-retour du chat et un atterrissage de cigogne. Vérifie aussi le style des rameurs, des pontons et du tram de près. Ne publie rien avant validation commune.

## Repères

[Importer le travail](AUDIO_INTEGRATION.md) · [Moteur](AUDIO_ARCHITECTURE.md) · [Événements](AUDIO_EVENTS.md) · [Banque](AUDIO_ASSETS.md) · [Interactions](WORLD_INTERACTIONS.md) · [Essais](AUDIO_TESTING.md)
