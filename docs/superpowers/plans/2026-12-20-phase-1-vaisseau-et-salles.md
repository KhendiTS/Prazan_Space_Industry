# Phase 1: vaisseau, salles, grille et voisinage. Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un joueur peut créer un vaisseau, lui ajouter des salles et les placer sur une grille hors combat; le jeu calcule et affiche les effets de voisinage.

**Architecture:** La logique de grille et de voisinage est pure (sans Foundry), dans `module/logic/`, testée avec `node --test`. Le vaisseau est un acteur `ship` dont les salles sont des objets `room` embarqués; sa fiche affiche la grille et enregistre les placements dans `system.placements`.

**Tech Stack:** Foundry VTT v14.371 (`TypeDataModel`, `ActorSheetV2`, `ItemSheetV2`, Handlebars), JavaScript modules ES, `node:test` (Node 22).

**Spec:** `docs/superpowers/specs/2026-12-20-combat-spatial-design.md`. Ce plan ne couvre que la **phase 1**. Les phases 2 à 6 auront chacune leur propre plan.

## Global Constraints

- Foundry v14, build 371 (`system.json`: `minimum: "14"`, `verified: "14.371"`).
- Textes en français et en anglais: toute clé de `lang/fr.json` est aussi dans `lang/en.json`, préfixe `PRAZAN.`.
- Voisinage: deux salles sont voisines si elles partagent un côté de case, jamais en diagonale; une salle peut occuper plusieurs cases.
- Une salle en `panne` ou `feu` ne donne plus son effet de voisinage (statut `ok` seulement).
- Tests de logique pure: `npm test` (= `node --test`). Le reste est vérifié à la main dans Foundry.

## Review Focus

Chaque ligne a son test dans la tâche indiquée.

1. Une salle posée qui déborde de la grille est refusée (Tâche 1).
2. Une salle posée sur une case déjà occupée est refusée, y compris par une salle multi-cases (Tâche 1).
3. Deux salles en diagonale ne sont pas voisines (Tâche 1).
4. Supprimer une salle du vaisseau supprime son placement, sans laisser de placement orphelin (Tâche 1, appliqué Tâche 5).
5. Réduire la grille sous une salle déjà placée est refusé (Tâche 1, appliqué Tâche 5).
6. Une source de bouclier en panne ne donne rien; deux sources voisines se cumulent (Tâche 2).

---

## Structure des fichiers

| Fichier | Rôle |
|---|---|
| `package.json` (nouveau) | module ES, script `test` |
| `module/logic/grid.mjs` (nouveau) | cases occupées, pose valide, voisins, nettoyage |
| `module/logic/adjacency.mjs` (nouveau) | effets de voisinage |
| `tests/grid.test.mjs`, `tests/adjacency.test.mjs` (nouveaux) | tests de la logique pure |
| `module/data/ship.mjs`, `module/data/room.mjs` (nouveaux) | modèles de données |
| `module/sheets/ship-sheet.mjs`, `templates/actor/ship-sheet.hbs` (nouveaux) | fiche vaisseau et grille |
| `module/sheets/room-sheet.mjs`, `templates/item/room-sheet.hbs` (nouveaux) | fiche de salle |
| `module/prazan.mjs`, `system.json`, `lang/*.json`, `styles/prazan.css` | enregistrement et textes |

## Vocabulaire commun (types utilisés par toutes les tâches)

```js
// Placement: une salle posée sur la grille (stocké dans ship.system.placements)
// { id: string, roomId: string, x: number, y: number, status: "ok"|"panne"|"feu", hp: number }
// RoomDef: ce que la logique a besoin de savoir d'une salle (issu de l'Item room)
// { width: number, height: number, neighborEffect: { stat: string, value: number } | null }
// rooms: Record<string, RoomDef> indexé par roomId (l'id de l'Item embarqué)
// grid: { width: number, height: number }
```

---

### Task 1: Logique de grille

**Files:**
- Create: `package.json`, `module/logic/grid.mjs`, `tests/grid.test.mjs`

**Interfaces:**
- Produces (dans `module/logic/grid.mjs`):
  - `cellsOf(pos: {x:number,y:number}, room: {width:number,height:number}): Array<[number,number]>`
  - `canPlace(grid, placements, rooms, candidate: {roomId:string,x:number,y:number}, ignoreId?: string): {ok:true} | {ok:false, reason:"bounds"|"overlap"}`
  - `neighborsOf(placementId: string, placements, rooms): string[]` (ids de placements voisins, sans doublon)
  - `pruneOrphans(placements, itemIds: string[]): Placement[]`
  - `canResize(newGrid, placements, rooms): boolean`

- [ ] **Step 1: Créer `package.json`** avec `"type": "module"`, `"private": true` et le script `"test": "node --test"`.

- [ ] **Step 2: Écrire les tests dans `tests/grid.test.mjs`** (noms exacts, assertions avec `node:assert/strict`)

  - `cellsOf: salle 2x1 en (1,0) occupe (1,0) et (2,0)`
  - `canPlace: refuse une salle qui déborde à droite` → `{ok:false, reason:"bounds"}` (grille 4x3, salle 2x1 en x=3)
  - `canPlace: refuse un placement sur une case occupée` → `{ok:false, reason:"overlap"}`, avec une salle 2x2 existante en (0,0) et un candidat 1x1 en (1,1)
  - `canPlace: ignoreId permet de déplacer une salle sur elle-même` → `{ok:true}`
  - `neighborsOf: voisins par un côté seulement`: A en (0,0), B en (1,0), C en (1,1) (tous 1x1): A a pour voisin B et pas C
  - `neighborsOf: une salle multi-cases touche par n'importe laquelle de ses cases`: salle 2x1 en (0,0) et salle 1x1 en (1,1): voisines
  - `pruneOrphans: retire les placements dont roomId n'est plus un item`
  - `canResize: refuse de réduire sous une salle placée`, accepte quand tout tient

- [ ] **Step 3: Lancer** `npm test` — Expected: FAIL (module introuvable).

- [ ] **Step 4: Implémenter** les cinq fonctions dans `module/logic/grid.mjs`. Approche: tout se ramène à `cellsOf`; le chevauchement et la voisine se calculent sur des ensembles de clés `"x,y"`; deux cases sont voisines si la distance de Manhattan vaut 1.

- [ ] **Step 5: Lancer** `npm test` — Expected: PASS.

- [ ] **Step 6: Commit** `git add package.json module/logic/grid.mjs tests/grid.test.mjs && git commit -m "Ajoute la logique de grille et de voisinage"`

---

### Task 2: Effets de voisinage

**Files:**
- Create: `module/logic/adjacency.mjs`, `tests/adjacency.test.mjs`

**Interfaces:**
- Consumes: `neighborsOf` de `module/logic/grid.mjs`.
- Produces: `neighborEffects(placements, rooms): Record<string, Array<{stat:string, value:number, from:string}>>`. La clé est l'id d'un placement qui **reçoit**; `from` est l'id du placement qui **donne**. Tout placement a une entrée (tableau vide possible).

- [ ] **Step 1: Écrire les tests dans `tests/adjacency.test.mjs`**

  - `un générateur de bouclier donne +2 bouclier à ses voisins`: salle `shield` avec `neighborEffect {stat:"shield", value:2}` en (1,0), salles sans effet en (0,0) et (2,0): `result.p1` et `result.p3` valent `[{stat:"shield", value:2, from:"pShield"}]`, et le générateur lui-même ne reçoit rien de lui-même.
  - `une source en panne ne donne rien`: même disposition, source avec `status:"panne"` → tous les tableaux vides.
  - `une source en feu ne donne rien`.
  - `deux sources voisines d'une même salle se cumulent`: la salle du milieu reçoit deux entrées.
  - `une salle sans neighborEffect ne donne rien`.

- [ ] **Step 2: Lancer** `npm test -- tests/adjacency.test.mjs` — Expected: FAIL.

- [ ] **Step 3: Implémenter `neighborEffects`** dans `module/logic/adjacency.mjs`. Pour chaque placement source de statut `ok` avec un `neighborEffect`, ajouter l'effet à chacun de ses voisins.

- [ ] **Step 4: Lancer** `npm test` — Expected: PASS (grille et voisinage).

- [ ] **Step 5: Commit** `git add module/logic/adjacency.mjs tests/adjacency.test.mjs && git commit -m "Ajoute les effets de voisinage"`

---

### Task 3: Modèles de données et enregistrement

**Files:**
- Create: `module/data/room.mjs`, `module/data/ship.mjs`
- Modify: `module/prazan.mjs`, `system.json`, `lang/fr.json`, `lang/en.json`

**Interfaces:**
- Produces:
  - `RoomData` (Item `room`): `width` (entier ≥1, défaut 1), `height` (entier ≥1, défaut 1), `hp` (entier ≥1, défaut 4), `power` (entier ≥0, défaut 0, énergie consommée), `role` (chaîne parmi `weapon, shield, engine, reactor, bridge, workshop, drone, other`, défaut `other`), `neighborEffect` (objet avec `enabled` booléen défaut faux, `stat` chaîne parmi `shield, evasion, repair` défaut `shield`, `value` entier défaut 1).
  - `ShipData` (Actor `ship`): `hull` objet `{value,max}` (entiers, max défaut 20), `grid` objet `{width,height}` (entiers ≥1, défauts 6 et 4), `placements` tableau d'objets `{id, roomId, x, y, status, hp}` (défaut: tableau vide).
  - Helper dans `ship.mjs`: `ShipData.prototype.roomDefs(): Record<string, RoomDef>`, qui lit les objets de type `room` embarqués dans l'acteur et renvoie `neighborEffect: null` quand `enabled` est faux.

- [ ] **Step 1: Implémenter `RoomData` et `ShipData`** avec `foundry.abstract.TypeDataModel` (même style que `module/data/character.mjs`).

- [ ] **Step 2: Enregistrer** dans `module/prazan.mjs` (`CONFIG.Actor.dataModels.ship`, `CONFIG.Item.dataModels.room`) et déclarer `"ship": {}` dans `documentTypes.Actor` et `"room": {}` dans `documentTypes.Item` de `system.json`.

- [ ] **Step 3: Ajouter les clés de langue** FR et EN: `TYPES.Actor.ship`, `TYPES.Item.room`, et les libellés `PRAZAN.Hull`, `PRAZAN.Grid`, `PRAZAN.Width`, `PRAZAN.Height`, `PRAZAN.Power`, `PRAZAN.Role`, `PRAZAN.NeighborEffect`, `PRAZAN.Stat`, `PRAZAN.Value`, et un libellé par rôle (`PRAZAN.Role.weapon`, etc.) et par stat (`PRAZAN.Stat.shield`, etc.).

- [ ] **Step 4: Vérifier à la main dans Foundry** (copier ou lier le dossier vers `Data/systems/prazan`, relancer le monde « Prazan Test ») — Expected: le bouton Créer un acteur propose « Vaisseau », Créer un objet propose « Salle », sans erreur dans la console du navigateur (F12).

- [ ] **Step 5: Commit** `git add module system.json lang && git commit -m "Ajoute les modèles vaisseau et salle"`

---

### Task 4: Fiche de salle

**Files:**
- Create: `module/sheets/room-sheet.mjs`, `templates/item/room-sheet.hbs`
- Modify: `module/prazan.mjs`, `styles/prazan.css`

**Interfaces:**
- Produces: `RoomSheet` (classe, `ItemSheetV2` + Handlebars), enregistrée pour le type `room`.

- [ ] **Step 1: Implémenter `RoomSheet`** sur le modèle de `CharacterSheet` (`classes: ["prazan","room"]`, `form.submitOnChange: true`), avec un contexte exposant `item`, `system`, et les listes `roles` et `stats` pour les menus déroulants.

- [ ] **Step 2: Écrire le template** : nom, taille (largeur × hauteur), PV, énergie, rôle (menu), et bloc effet de voisinage (case à cocher, stat, valeur).

- [ ] **Step 3: Enregistrer la fiche** avec `foundry.documents.collections.Items.registerSheet("prazan", RoomSheet, { types: ["room"], makeDefault: true, label: "PRAZAN.SheetRoom" })` (et désenregistrer la fiche core comme pour les acteurs); ajouter `PRAZAN.SheetRoom` aux fichiers de langue.

- [ ] **Step 4: Vérifier à la main** — Expected: créer une salle « Générateur de bouclier » 1×1 avec effet de voisinage bouclier +2; les modifications persistent après fermeture et réouverture de la fiche.

- [ ] **Step 5: Commit** `git add module templates styles lang && git commit -m "Ajoute la fiche de salle"`

---

### Task 5: Fiche de vaisseau et éditeur de placement

**Files:**
- Create: `module/sheets/ship-sheet.mjs`, `templates/actor/ship-sheet.hbs`
- Modify: `module/prazan.mjs`, `styles/prazan.css`, `lang/fr.json`, `lang/en.json`

**Interfaces:**
- Consumes: `canPlace`, `pruneOrphans`, `canResize` de `module/logic/grid.mjs`; `ShipData.prototype.roomDefs()` de la Tâche 3.
- Produces: `ShipSheet` (`ActorSheetV2` + Handlebars) avec les actions suivantes (déclarées dans `DEFAULT_OPTIONS.actions`): `removePlacement` (retire le placement d'une case) et `openRoom` (ouvre la fiche de la salle d'un placement).

- [ ] **Step 1: Implémenter `ShipSheet`**: contexte avec le tableau `cells` (une entrée par case de la grille, avec `x`, `y`, et le placement qui l'occupe s'il y en a, marqué `origin` sur sa case d'angle supérieur gauche), la liste `rooms` des objets `room` embarqués (pour le glisser-déposer) et les champs `hull` et `grid`.

- [ ] **Step 2: Gérer le glisser-déposer**: faire glisser un objet `room` du vaisseau sur une case appelle `canPlace`; si `{ok:true}`, ajouter un placement `{id: foundry.utils.randomID(), roomId, x, y, status:"ok", hp: room.system.hp}` dans `system.placements`; sinon `ui.notifications.warn` avec la clé `PRAZAN.PlaceBounds` ou `PRAZAN.PlaceOverlap`. Déposer un objet `room` provenant de la barre latérale sur la fiche le copie d'abord sur le vaisseau (`_onDropItem` de la classe parent).

- [ ] **Step 3: Gérer le déplacement** d'un placement déjà posé par glisser-déposer entre cases (`canPlace` avec `ignoreId`).

- [ ] **Step 4: Gérer le retrait et le nettoyage**: le bouton de retrait supprime le placement; un hook `deleteItem` sur un `room` embarqué dans un acteur `ship` remplace `placements` par `pruneOrphans(...)`.

- [ ] **Step 5: Gérer le redimensionnement**: modifier `system.grid.width` ou `height` est refusé avec l'alerte `PRAZAN.ResizeBlocked` si `canResize` renvoie faux (utiliser `_preUpdate` du modèle ou de l'acteur, ou valider avant l'envoi du formulaire).

- [ ] **Step 6: Enregistrer la fiche** pour le type `ship` (comme les autres), clés de langue `PRAZAN.SheetShip`, `PRAZAN.PlaceBounds`, `PRAZAN.PlaceOverlap`, `PRAZAN.ResizeBlocked`, `PRAZAN.RemoveRoom`.

- [ ] **Step 7: Vérifier à la main** — Expected: créer un vaisseau, glisser trois salles dessus, les poser en grille; une salle posée hors grille ou sur une autre est refusée avec un message; supprimer une salle de la liste retire sa case de la grille; réduire la grille sous une salle posée est refusé; tout persiste après rechargement de la page.

- [ ] **Step 8: Commit** `git add module templates styles lang && git commit -m "Ajoute la fiche de vaisseau et le placement des salles"`

---

### Task 6: Affichage du voisinage

**Files:**
- Modify: `module/sheets/ship-sheet.mjs`, `templates/actor/ship-sheet.hbs`, `styles/prazan.css`, `lang/fr.json`, `lang/en.json`

**Interfaces:**
- Consumes: `neighborEffects` de `module/logic/adjacency.mjs`.

- [ ] **Step 1: Ajouter au contexte** le résultat de `neighborEffects(placements, roomDefs)` et, pour chaque salle posée, un résumé texte de ses effets reçus (par exemple « Bouclier +2 »).

- [ ] **Step 2: Afficher** sur chaque salle posée une pastille avec le total par stat et, en survol, une infobulle (`data-tooltip`) qui détaille la source et le rôle de la salle; une salle en `panne` ou en `feu` est visuellement grisée ou marquée.

- [ ] **Step 3: Ajouter** au bloc d'état de chaque placement un sélecteur MJ du statut (`ok`, `panne`, `feu`) pour pouvoir tester l'effet de la panne avant la phase 3, visible seulement pour le MJ (`game.user.isGM`).

- [ ] **Step 4: Vérifier à la main** — Expected: avec un générateur de bouclier +2 posé à côté d'une salle, la salle affiche « Bouclier +2 » et l'infobulle cite le générateur; une salle en diagonale n'affiche rien; passer le générateur en panne retire l'effet des voisines immédiatement.

- [ ] **Step 5: Lancer** `npm test` — Expected: PASS.

- [ ] **Step 6: Commit** `git add module templates styles lang && git commit -m "Affiche les effets de voisinage sur le plan du vaisseau"`

---

## Auto-revue

- **Couverture de la spec (phase 1):** acteur vaisseau avec grille (Tâche 3 et 5), salles en objets avec règle de voisinage (Tâche 3 et 4), placement par les joueurs hors combat (Tâche 5), voisinage par côté, multi-cases, effet coupé par panne ou feu (Tâches 1, 2, 6). Hors phase 1, donc volontairement absents: énergie répartie, combat, visée, ennemis préfabriqués du MJ (phase 2), jetons et abordage (phase 6).
- **Cohérence des types:** `Placement`, `RoomDef`, `neighborEffect` sont définis une fois dans le vocabulaire commun et repris à l'identique dans les Tâches 1, 2, 3 et 6.
- **À noter:** aucune bibliothèque de salles de base n'est livrée en phase 1; le MJ et les joueurs créent leurs salles à la main avec la fiche de la Tâche 4. Une bibliothèque de départ pourrait être ajoutée avec les vaisseaux préfabriqués de la phase 2.
