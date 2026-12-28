import test from "node:test";
import assert from "node:assert/strict";
import { reachableCells, POST_ICONS, walkable, pathLength, stepToward, atPost, canBoard, entryCell, sabotage, BOARD_RANGE, SABOTAGE_DAMAGE } from "../module/logic/crew.mjs";

const grid = { width: 4, height: 3, hull: [] };
const lShape = { width: 3, height: 2, hull: [[0, 0], [1, 0], [2, 0], [0, 1]] };

test("walkable: case dans la grille et dans la coque (coque vide = tout)", () => {
  assert.equal(walkable(grid, 3, 2), true);
  assert.equal(walkable(grid, 4, 0), false);
  assert.equal(walkable(grid, -1, 0), false);
  assert.equal(walkable(lShape, 2, 1), false);
  assert.equal(walkable(lShape, 0, 1), true);
});

test("pathLength: plus court chemin en 4 directions, contourne les obstacles", () => {
  assert.equal(pathLength(grid, { x: 0, y: 0 }, { x: 3, y: 2 }), 5);
  assert.equal(pathLength(grid, { x: 1, y: 1 }, { x: 1, y: 1 }), 0);
  assert.equal(pathLength(lShape, { x: 2, y: 0 }, { x: 0, y: 1 }), 3);
  assert.equal(pathLength(lShape, { x: 0, y: 0 }, { x: 2, y: 1 }), null);
  assert.equal(pathLength(grid, { x: 0, y: 0 }, { x: 2, y: 0 }, [{ x: 1, y: 0 }]), 4);
  assert.equal(pathLength({ width: 3, height: 1, hull: [] }, { x: 0, y: 0 }, { x: 2, y: 0 }, [{ x: 1, y: 0 }]), null);
});

test("stepToward: avance de n cases vers la cible la plus proche et s'arrête avant", () => {
  const to = [{ x: 3, y: 0 }];
  assert.deepEqual(stepToward(grid, { x: 0, y: 0 }, to, 2), { x: 2, y: 0 });
  assert.deepEqual(stepToward(grid, { x: 0, y: 0 }, to, 9), { x: 3, y: 0 });
  assert.deepEqual(stepToward(grid, { x: 0, y: 0 }, [], 3), { x: 0, y: 0 });
});

test("atPost: dans la salle (reach 0) ou à côté sans diagonale (reach 1)", () => {
  const room = [[1, 1], [2, 1]];
  assert.equal(atPost({ x: 2, y: 1 }, room, 0), true);
  assert.equal(atPost({ x: 0, y: 1 }, room, 0), false);
  assert.equal(atPost({ x: 0, y: 1 }, room, 1), true);
  assert.equal(atPost({ x: 3, y: 2 }, room, 1), false);
  assert.equal(atPost({ x: 1, y: 2 }, room, 1), true);
});

test("canBoard: les vaisseaux doivent être à 1 case ou moins (distance inconnue = permis)", () => {
  assert.equal(BOARD_RANGE, 1);
  assert.equal(canBoard(1), true);
  assert.equal(canBoard(2), false);
  assert.equal(canBoard(null), true);
});

test("entryCell: première case libre du bord de la coque", () => {
  assert.deepEqual(entryCell(grid, []), { x: 0, y: 0 });
  assert.deepEqual(entryCell(grid, [{ x: 0, y: 0 }, { x: 1, y: 0 }]), { x: 2, y: 0 });
  assert.equal(entryCell({ width: 1, height: 1, hull: [] }, [{ x: 0, y: 0 }]), null);
});

test("sabotage: 2 dégâts, la salle tombe en panne à 0 PV", () => {
  assert.equal(SABOTAGE_DAMAGE, 2);
  assert.deepEqual(sabotage({ hp: 4, status: "ok" }), { hp: 2, status: "ok" });
  assert.deepEqual(sabotage({ hp: 1, status: "ok" }), { hp: 0, status: "panne" });
  assert.deepEqual(sabotage({ hp: 0, status: "feu" }), { hp: 0, status: "feu" });
});

test("reachableCells: cases à au plus `budget` pas, sans la case de départ ni les cases occupées", () => {
  const cells = reachableCells(grid, { x: 0, y: 0 }, 2).map((c) => `${c.x},${c.y}`).sort();
  assert.deepEqual(cells, ["0,1", "0,2", "1,0", "1,1", "2,0"]);
  assert.deepEqual(reachableCells(grid, { x: 0, y: 0 }, 0), []);
  const blocked = reachableCells({ width: 3, height: 1, hull: [] }, { x: 0, y: 0 }, 3, [{ x: 1, y: 0 }]);
  assert.deepEqual(blocked, []);
  assert.deepEqual(reachableCells(lShape, { x: 0, y: 0 }, 9).map((c) => `${c.x},${c.y}`).sort(), ["0,1", "1,0", "2,0"]);
});

test("POST_ICONS: une icône par rôle de salle", () => {
  for (const role of ["weapon", "shield", "engine", "reactor", "bridge", "workshop", "drone", "other"]) assert.ok(POST_ICONS[role]);
});
