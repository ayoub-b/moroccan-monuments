# V10 · Revue audio avant publication

La V10 réunit les scènes de `review/scenes-audio`, les interactions sonores et le [rendu Immersion](IMMERSION.md). Sur une copie à jour de `main` qui contient cette intégration, la banque et le moteur font déjà partie du jeu. Avant de publier, vérifier les 95 MP3 dans `dist/audio`, dont huit stéréo. La compilation conserve les chemins relatifs pour la publication sous `round-10/`.

Le mode écouteurs s’active dans le panneau de mixage ou avec `?headphones=on`. Le parcours de démonstration déplace un groupe de visiteurs pour les besoins de l’écoute. En jeu, le groupe reste devant la porte de Bab Rouah.

## À préserver dans les scènes

- Garder le lien entre les remous et les deux positions de pale copiées dans `landmarks.js`. Le rythme varie dans `crossings.js`. L’ouverture de l’embarquement déclenche le contact de poupe.
- Conserver les cinq positions du tram, la vitesse et les réactions des mouettes dans `birds.js`. Les mouettes déjà en vol montent et tournent. Le passage au ras des arbres déclenche seulement un froissement sonore dans les jardins.
- Garder `rimHeight: 1.35` sur la source des anguilles, ainsi que `shore` et `cafe` aux Oudayas. Le champ `rimHeight` règle un trajet acoustique approximatif et laisse la collision intacte.

## Écoute commune

Comparer `?headphones=on` et `?headphones=off`. Suivre une traversée entière, tourner la caméra à l’arrivée au ponton, passer sous le pont et rejoindre la terrasse du café. À Chellah, s’éloigner du bassin derrière un mur. À Bab Rouah, traverser les trois salles et la cour. Couper les animaux en bord de mer puis les visiteurs à la terrasse.

Avant publication, vérifier sur iPhone la reprise après interruption, le retour de veille et le maintien du silence. Le site ne propose pas de vibration programmable sur Safari iOS. Les points visuels de la [revue des scènes](../../sources/council/REVIEW-scenes-audio.md) restent à arbitrer par l’équipe des scènes.

## Repères

[Importer le travail](AUDIO_INTEGRATION.md) · [Moteur](AUDIO_ARCHITECTURE.md) · [Événements](AUDIO_EVENTS.md) · [Banque](AUDIO_ASSETS.md) · [Interactions](WORLD_INTERACTIONS.md) · [Essais](AUDIO_TESTING.md)

## Niveaux, depuis le 30 décembre 2026

Avant cette date, le jeu sortait entre −37 et −50 dB : presque du silence sur un téléphone. Les écoutes de démonstration étaient relevées à part, le jeu non.

- `loudness()` dans `src/audio/space.js` relève chaque voix, une seule fois, dans `Mixer.play` et `Mixer.bed`. Les `g` des sources ne changent pas de sens : ils servent toujours au choix et aux seuils. Ne pas compenser ailleurs.
- La sortie passe à 1,6, avec un limiteur en fin de chaîne (`Sound.end`). Rabat a le même compresseur que Marrakech.
- `npm run check:loud` écoute chaque lieu dans le vrai jeu, au bout de la chaîne. Au-dessus de 300 Hz, au moins −36 dB ; au total, au plus −16 dB. Viser −28 dB en plein air, −32 dans une cour abritée ou sous terre. Juger là, jamais sur un extrait relevé à part.
- `beyond: true` sur une source de type `avenue` : la ville entendue par-dessus les murs d'un lieu calme. `HERE.sound.town` place la ville autour des lieux de Rabat. - Le fond continu de chaque lieu : [PLACES.md](PLACES.md).
- Murs, pièces, portes, sols, ateliers, fontaines et animaux, dans les coordonnées de la scène : [ACOUSTICS.md](ACOUSTICS.md).
