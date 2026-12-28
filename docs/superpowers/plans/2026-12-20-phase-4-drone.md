# Phase 4: drone. Plan et décisions

**Spec:** `docs/superpowers/specs/2026-12-20-combat-spatial-design.md` (« Pilote de drone: contrôle un acteur `ship` indépendant, avec son propre tour »).

## Décisions (choix par défaut de Claude, à corriger si besoin)
1. Un drone est un acteur `ship` avec `drone { isDrone, carrier, deployed }`. Il a ses propres salles, énergie, armes et coque (prefab « Drone d'attaque »).
2. **Lancer ou rappeler** demande un **hangar à drone actif** (salle de rôle `drone`, en état ok et allumée) sur un porteur encore à flot. Hangar en panne: impossible de lancer ou de rappeler (le drone reste déployé).
3. Un drone non déployé ne peut ni tirer ni être visé; déployé il agit comme n'importe quel vaisseau (mêmes tirs, recharges, incendies, riposte ennemie possible sur lui).
4. Le pilote du drone ouvre le panneau de combat du drone (bouton manette dans la section « Drones » du porteur) et tire avec sa compétence de tir.
5. Sécurité: un joueur ne peut demander une action (tir, ingénieur, drone) que pour un vaisseau qu'il possède.
6. Le panneau ne propose plus comme cible un vaisseau du même camp.

## Réalisé
Logique pure (`module/logic/drone.mjs`, testée), champs du modèle, actions `resolveDrone`, section « Drones » du panneau, prefab drone et hangar sur le vaisseau de départ, fiche de vaisseau (case drone, porteur, déployé).
