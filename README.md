# Prazan Space Industry

Système Foundry VTT v14 de combat spatial inspiré de *Faster Than Light*.

État actuel (phases 1 à 6): fiche de personnage (PV), **vaisseaux** et **salles**. Un vaisseau a une grille où l'on place ses salles; une salle peut donner un effet à ses voisines (par un côté, pas en diagonale). Phase 2: énergie par salle, armes avec recharge, tir au d100 sur une salle ciblée, panneau de combat (bouton « Combat » du vaisseau), fin de tour avec riposte des vaisseaux ennemis, vaisseaux prêts à l'emploi (MJ, dans le panneau). Phase 3: incendies (dégâts et propagation en fin de tour), réparation et extinction par l'ingénieur (2 actions par tour), bonus de -10 au jet. Phase 4: drones (hangar, lancement, pilotage). Phase 5: jetons de vaisseaux sur la scène, portée des armes, déplacement limité par la vitesse et les moteurs. Phase 6: équipage en jetons dans la grille du vaisseau (vitesse en cases par tour), postes obligatoires (tireur dans la salle de l'arme, quelqu'un au pont pour piloter, ingénieur dans ou à côté de la salle), abordage et sabotage. Phase 8: types d'armes (laser, torpille, missile), voir `docs/TUTORIEL.md`. Catalogue: compendium de moteurs, canons, générateurs, ponts et boucliers en 3 niveaux (Mk I à III) pour drone, chasseur, frégate, croiseur et cargo, avec montée de niveau par fusion de 3 salles identiques (amélioration directe réservée au MJ) (voir `docs/TUTORIEL.md`). Ennemis: 6 vaisseaux construits avec les objets du catalogue (drone d'essaim, éclaireur, cargo armé, chasseur d'assaut, frégate de bouclier, croiseur lourd torpilleur), créables depuis le panneau de combat ou le compendium « Ennemis Prazan », fiches dans `docs/ENNEMIS.md`. Voir `docs/superpowers/specs/` (conception) et `docs/superpowers/plans/` (plans par phase).

Lancer un combat (MJ): un bouton crée une scène avec des obstacles (astéroïdes, épaves, débris, nébuleuses) selon une difficulté et une graine, place les vaisseaux et les ennemis, passe au tour 1 et active la scène; un second bouton termine le combat. Voir `docs/LANCER-UN-COMBAT.md`.

## Tests

`npm test` lance les tests de la logique pure (grille, voisinage, textes). Le reste se vérifie dans Foundry.

## Compendium

Les compendiums `packs/catalogue` et `packs/ennemis` sont générés depuis `module/logic/catalog.mjs` et `module/logic/enemies.mjs`. Ils ne sont **pas** versionnés: Foundry réécrit ces fichiers à chaque ouverture du monde, ce qui salissait git (avertissements CRLF, fichiers modifiés à commiter). Seules les sources lisibles dans `packs/_source/` sont dans git.

Après un `git clone` ou quand le catalogue change, **fermer Foundry** puis lancer:

```
npm install
npm run build:packs
```

(`npm install` seulement la première fois.) Les compendiums sont alors recréés dans `packs/`.

## Installation de dev

Copier ou lier ce dossier vers `Data/systems/prazan` dans les données de Foundry, puis créer un monde avec ce système.

## Carte du vaisseau (équipage visuel)

Bouton « Carte du vaisseau » dans la fiche du vaisseau et dans le panneau de combat: grande vue de l'intérieur où chaque personne est un jeton (portrait, barre de PV, icône du poste occupé, anneau rouge pour un abordeur). Le pilote déplace toujours le jeton du vaisseau sur la scène; les autres glissent leur jeton dans la carte (ou cliquent le jeton puis une case en surbrillance). Mêmes règles que le panneau de combat: 3 cases/tour, une personne par case, postes obligatoires.
