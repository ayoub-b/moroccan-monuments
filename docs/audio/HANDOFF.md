# V10 · Revue audio avant publication

La branche [feat/v10-audio](https://github.com/ayoub-b/moroccan-monuments/tree/feat/v10-audio) part de `review/scenes-audio` au commit `b7084a2`. Le moteur V2 et les nouvelles scènes sont déjà présents. Pour la revue commune, comparer les [changements audio](https://github.com/ayoub-b/moroccan-monuments/compare/b7084a25f69f97046fc28a5b9869e89a22d01730...feat/v10-audio) et suivre le [guide](AUDIO_INTEGRATION.md) sur une branche de travail.

## À préserver dans les scènes

- Garder le lien entre les remous et les deux positions de pale copiées dans `landmarks.js`. Le rythme varie dans `crossings.js`. L’ouverture de l’embarquement déclenche le contact de poupe.
- Conserver les cinq positions du tram, la vitesse et les réactions des mouettes dans `birds.js`. Les mouettes déjà en vol montent et tournent. Le passage au ras des arbres déclenche seulement un froissement sonore dans les jardins.
- Garder `rimHeight: 1.35` sur la source des anguilles, ainsi que `shore` et `cafe` aux Oudayas. Le champ `rimHeight` règle un trajet acoustique approximatif et laisse la collision intacte.

## Écoute commune

Comparer `?headphones=on` et `?headphones=off`. Suivre une traversée entière, tourner la caméra à l’arrivée au ponton, passer sous le pont et rejoindre la terrasse du café. À Chellah, s’éloigner du bassin derrière un mur. À Bab Rouah, traverser les trois salles et la cour. Couper les animaux en bord de mer puis les visiteurs à la terrasse.

Avant publication, vérifier sur iPhone la reprise après interruption, le retour de veille et le maintien du silence. Le site ne propose pas de vibration programmable sur Safari iOS. Les points visuels de la [revue des scènes](../../sources/council/REVIEW-scenes-audio.md) restent à arbitrer par l’équipe des scènes.

## Repères

[Importer le travail](AUDIO_INTEGRATION.md) · [Moteur](AUDIO_ARCHITECTURE.md) · [Événements](AUDIO_EVENTS.md) · [Banque](AUDIO_ASSETS.md) · [Interactions](WORLD_INTERACTIONS.md) · [Essais](AUDIO_TESTING.md)
