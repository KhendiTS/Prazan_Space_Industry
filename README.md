# Prazan Space Industry

Système Foundry VTT v14 de combat spatial inspiré de *Faster Than Light*.

État actuel (phase 1): fiche de personnage (PV), **vaisseaux** et **salles**. Un vaisseau a une grille où l'on place ses salles; une salle peut donner un effet à ses voisines (par un côté, pas en diagonale). Voir `docs/superpowers/specs/` (conception) et `docs/superpowers/plans/` (plans par phase).

## Tests

`npm test` lance les tests de la logique pure (grille, voisinage, textes). Le reste se vérifie dans Foundry.

## Installation de dev

Copier ou lier ce dossier vers `Data/systems/prazan` dans les données de Foundry, puis créer un monde avec ce système.
