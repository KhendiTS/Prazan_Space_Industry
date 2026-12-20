# Phase 2: combat de base. Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Un équipage peut répartir l'énergie, tirer sur une salle d'un vaisseau ennemi avec un jet d100, et finir son tour; les ennemis préfabriqués ripostent.

**Spec:** `docs/superpowers/specs/2026-12-20-combat-spatial-design.md` (sections Résolution au d100, Postes, Tour par équipe).

## Choix par défaut de cette phase (à corriger si besoin)

1. **Énergie**: une salle de rôle réacteur produit `output` quand elle est en état `ok`. Le total disponible est la somme. Le pilote **allume ou éteint** chaque salle qui consomme (`power > 0`); on ne peut pas dépasser le total. Une salle est **active** si elle est `ok` et allumée (ou ne consomme rien).
2. **Armes**: une salle d'armes a `weapon { damage, accuracy, cooldown }`. Elle tire si elle est active et que son `cooldown` restant vaut 0, puis son cooldown repart à `weapon.cooldown + 1` (la recharge baisse en fin de tour: 0 veut dire « tire à chaque tour », 1 « un tour sur deux »).
3. **Tir**: score = compétence de tir du tireur + `accuracy` − évasion de la cible. Jet d100: 90 à 100 échec critique (toujours raté); 1 à 10 réussite critique seulement si le jet est aussi ≤ au score; sinon touché si jet ≤ score. Critique = dégâts ×2.
4. **Évasion** d'un vaisseau = `evasion` de base + somme des `evasion` des salles actives.
5. **Bouclier**: le bouclier de la salle visée (effets de voisinage `shield` reçus de sources actives) absorbe, **par tir**, jusqu'à sa valeur en dégâts (sans mémoire d'un tir à l'autre).
6. **Dégâts**: la salle perd des PV; à 0 elle passe en `panne`; l'excédent va à la coque. Coque à 0: vaisseau détruit.
7. **Incendie**: touché 10 %, critique 40 % de passer la salle en `feu` (jet d100 ≤ chance). Les dégâts du feu et sa propagation viennent en phase 3.
8. **Tour**: bouton MJ « Fin du tour »: les recharges baissent de 1, le tour augmente, puis chaque vaisseau `enemy` tire avec toutes ses armes prêtes sur une salle active au hasard d'un vaisseau `player`.
9. Les joueurs n'ont pas le droit de modifier les vaisseaux ennemis: leur tir est envoyé au MJ par socket (`system.prazan`) qui le résout et écrit le résultat dans le chat.
10. Compétence de tir: `system.skills.gunnery` du personnage du joueur (40 par défaut), sinon 40.

## Tâches

### Task 1: Logique pure (TDD, `node --test`)
- Create `module/logic/combat.mjs`, `module/logic/power.mjs`, `tests/combat.test.mjs`, `tests/power.test.mjs`.
- `power.mjs`: `availablePower(placements, rooms): number`, `usedPower(placements, rooms): number`, `isActive(placement, room): boolean`, `canPowerOn(placements, rooms, placementId): boolean`, `shipEvasion(base, placements, rooms): number`.
- `combat.mjs`: `shotScore({skill, accuracy, evasion}): number`, `outcomeOf(roll, score): "fumble"|"crit"|"hit"|"miss"`, `damageOf(outcome, base): number`, `fireChance(outcome): number`, `applyDamage({hp, shield}, damage): {absorbed, hpLost, hp, broken, overflow}`, `tickCooldown(n): number`.
- Tests: chaque règle ci-dessus avec ses bornes (jet 10 et 11, 89 et 90, score 5 avec jet 8 = touché mais pas critique...).

### Task 2: Modèles
- `RoomData`: `output` (≥0), `evasion`, `weapon {damage, accuracy, cooldown}`. `ShipData`: `side` (player|enemy), `evasion` de base; placements gagnent `powered` (booléen, vrai par défaut) et `cooldown`. `CharacterData`: `skills.gunnery`.

### Task 3: Fiche de vaisseau
- Extraire le calcul d'affichage dans `module/sheets/ship-view.mjs` (réutilisé par le panneau de combat); ajouter l'énergie (disponible/utilisée) et un bouton marche/arrêt par salle; pastilles de recharge et d'état actif.

### Task 4: Panneau de combat
- `module/apps/battle-panel.mjs` (ApplicationV2): choix du vaisseau cible, plan en lecture seule, clic sur une salle pour la viser, liste des armes avec bouton Tirer, résultat au chat.
- `module/combat/actions.mjs`: `fire(...)` (côté MJ), `requestFire(...)` (joueur vers MJ par socket), `endTurn()`, tir ennemi automatique.

### Task 5: Vaisseaux préfabriqués et fin de tour
- `module/prefabs.mjs` (deux vaisseaux ennemis) et bouton MJ dans la liste des acteurs pour en créer; bouton « Fin du tour » dans le panneau.

### Task 6: Vérification dans Foundry (MJ et joueur), captures, PR.

## Réalisé
Toutes les tâches sont faites. Écarts: `"socket": true` ajouté à `system.json` (nécessaire au tir des joueurs); la classe CSS `disabled` renommée `inactive` (Foundry coupe les clics sur `.disabled`).
