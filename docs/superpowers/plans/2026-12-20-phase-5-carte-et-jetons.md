# Phase 5: carte et jetons de vaisseaux. Plan et décisions

**Spec:** `docs/superpowers/specs/2026-12-20-combat-spatial-design.md` (« Carte (phase 5): jetons des vaisseaux et du drone sur le canvas, portée »).

## Décisions (choix par défaut de Claude, à corriger si besoin)
1. Chaque vaisseau a un **jeton lié à son acteur** (`actorLink`), nom toujours affiché, icône par camp (joueurs, ennemis, drone).
2. **Distance** en cases de la grille de la scène, diagonale comptée comme 1 (Chebyshev).
3. **Portée**: chaque arme a `weapon.range` (cases); le bouton Tirer est grisé hors portée et le MJ refuse le tir. **Sans jeton sur la scène, la portée n'est pas appliquée**: le combat sans carte reste possible.
4. **Déplacement**: budget par tour = `speed` du vaisseau + 2 cases par moteur actif (c'est la « redirection d'énergie vers le déplacement » du pilote: un moteur éteint ou en panne ralentit). Un joueur est limité par ce budget (`moved`, remis à zéro à la fin du tour); **le MJ déplace sans limite**.
5. Bouton MJ « Placer les vaisseaux sur la carte »: joueurs à gauche, ennemis à droite, un jeton par vaisseau visible. Lancer un drone crée son jeton à côté du porteur, le rappeler le supprime.

## Réalisé
`module/logic/map.mjs` (testé), `module/combat/map.mjs` (jetons, distance, limite de déplacement par `preUpdateToken`), portée dans `resolveFire`, panneau (distance, déplacement, portée des armes, bouton MJ), champs `speed`, `moved`, `weapon.range`.
