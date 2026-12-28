# Phase 3: pannes, incendies, ingénieur. Plan et décisions

**Spec:** `docs/superpowers/specs/2026-12-20-combat-spatial-design.md` (postes, résolution au d100). Réalisé avec Joris le 2026-12-20.

## Décisions
1. **Feu** (fin de tour): une salle en feu perd 1 PV; à 0 PV elle tombe en panne. Chaque salle voisine en état `ok` prend feu avec 30 % de chance (`SPREAD_CHANCE`). Une salle en feu est inactive.
2. **Panne**: une salle sort de panne quand l'ingénieur lui rend au moins 1 PV.
3. **Ingénieur**: **2 actions par tour** (`ENGINEER_ACTIONS`, choix de Joris), remises à zéro à la fin du tour. Actions: réparer (jet d100 sous `skills.engineering`, 3 PV, 6 en critique), éteindre un feu (même jet), bonus de tir, bonus d'évasion.
4. **Bonus** (règle de Joris): un bonus vaut **-10 sur le jet d100** (plus le jet est bas, mieux c'est; jamais sous 1). Le bonus de tir s'applique au prochain tir du vaisseau, puis disparaît. Le bonus d'évasion est de +5 jusqu'à la fin du tour (choix de Claude: le pilote n'a pas de jet).
5. **Position**: l'obligation d'être dans la salle ou à côté arrive avec les jetons (phase 6); en attendant l'ingénieur choisit la salle dans la liste.
6. Les joueurs envoient leurs actions au MJ par socket (comme les tirs).

## Tâches réalisées
Logique pure testée (`boostedRoll`, `burnTurn`, `repairRoom`, `extinguish`), modèles (`actions`, `boost`, `skills.engineering`), actions MJ (`resolveEngineer`, fin de tour avec incendies), section « Ingénieur » du panneau de combat.
