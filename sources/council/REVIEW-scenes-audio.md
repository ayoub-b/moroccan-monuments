# Revue de la branche `review/scenes-audio`

Réunit les lieux (ronde 10) et `feat/living-audio`. Rien n'est fusionné dans `main` ni déployé avant la validation commune.

## Corrigé ici

| Constat | Correction |
|---|---|
| Rameur penché à contretemps, bras et rames décalés de la coque, chat et cigogne immobiles dans un bateau qui bouge | Un seul mouvement (`bob`, `roll`, `lean` dans `crossings.js`) pour la coque, les gens, les rames et les animaux |
| Passagers en forme de quilles, coque à facettes, deuxième paire de rames, pas de plancher sous les animaux | Tout est redessiné dans `craft.js`, avec les habitants du projet ; pont à l'arrière pour le chat, à l'avant pour la cigogne |
| Tram blanc et carré | Citadis champagne à toit noir d'après photo, motif de zellige derrière la cabine, girouette, intérieur éclairé la nuit |
| Tram jusqu'à 65 cm à côté des rails, et sans voie du côté de Salé | Aligné sur les rails, voie prolongée au sol |
| Fleuve blanc vu d'une barque la nuit | Reflets des lampadaires limités près de l'eau |
| Jour entre la colline des Oudayas et le terrain, pelouse trop vive, dalles de la sqala de trois mètres | Bord prolongé sous le terrain, couleur et taille revues |

## Vérifié

Contrat `g.sounds` conservé (seuls ajouts : `shore`, `cafe`). Les 61 points sonores des trois lieux sont audibles de près. Murs et voûtes sont trouvés dans les salles de la porte des Oudayas, les ruelles et le passage de Bab Rouah ; les places restent ouvertes. Son mesuré dans la vraie page avec `?headphones=on` et `off` : pendant la construction de la ville, dans les quatre lieux avec les deux animaux, près de la barque, puis coupé.
Outils : `sources/tools/tests/acoustics.mjs`, `sources/tools/tests/listening.mjs`.

## À voir ensemble

- La source des anguilles (Chellah) n'est audible que depuis 9 positions sur 33 autour d'elle : ses murs coupent le son. Juste en principe, peut-être trop fort.
- Les salles de Bab Rouah n'ont pas de point de visite ; leur acoustique ne s'entend qu'en y entrant à pied.
- Amarrées, les barques gardent les rames à l'horizontale. Les rentrer demande une pose de plus dans `ferry()`.
- Une pile peinte se trouve tout près d'un ponton.
- Pas de poteaux ni de fil au-dessus de la nouvelle voie de Salé ; pas de station.
- Écoute à l'oreille et essai sur un vrai iPhone : pas faits.
