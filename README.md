# Prazan Space Industry

Système Foundry VTT v14 de combat spatial inspiré de *Faster Than Light*.

État actuel (phases 1, 1b, 2 et 3): fiche de personnage (PV), **vaisseaux** et **salles**. Un vaisseau a une grille où l'on place ses salles; une salle peut donner un effet à ses voisines (par un côté, pas en diagonale). Phase 2: énergie par salle, armes avec recharge, tir au d100 sur une salle ciblée, panneau de combat (bouton « Combat » du vaisseau), fin de tour avec riposte des vaisseaux ennemis, vaisseaux prêts à l'emploi (MJ, dans le panneau). Phase 3: incendies (dégâts et propagation en fin de tour), réparation et extinction par l'ingénieur (2 actions par tour), bonus de -10 au jet. Voir `docs/superpowers/specs/` (conception) et `docs/superpowers/plans/` (plans par phase).

## Tests

`npm test` lance les tests de la logique pure (grille, voisinage, textes). Le reste se vérifie dans Foundry.

## Installation de dev

Copier ou lier ce dossier vers `Data/systems/prazan` dans les données de Foundry, puis créer un monde avec ce système.
