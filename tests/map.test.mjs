import test from "node:test";
import assert from "node:assert/strict";
import { squareDistance, moveBudget, moveBudgetFrom, inRange, canMove, MOVE_PER_ENGINE } from "../module/logic/map.mjs";

test("squareDistance: distance en cases, diagonale comptée comme 1 (Chebyshev)", () => {
  assert.equal(squareDistance({ x: 0, y: 0 }, { x: 3, y: 1 }), 3);
  assert.equal(squareDistance({ x: 2, y: 2 }, { x: 2, y: 2 }), 0);
  assert.equal(squareDistance({ x: 0, y: 5 }, { x: 4, y: 1 }), 4);
});

test("moveBudget: vitesse de base plus 2 cases par moteur actif", () => {
  assert.equal(MOVE_PER_ENGINE, 2);
  assert.equal(moveBudget(4, 0), 4);
  assert.equal(moveBudget(4, 2), 8);
});

test("inRange: touché à la portée exacte, pas au-delà", () => {
  assert.equal(inRange(6, 6), true);
  assert.equal(inRange(7, 6), false);
});

test("canMove: le déplacement déjà fait plus le pas ne dépasse pas le budget", () => {
  assert.equal(canMove({ budget: 6, used: 4, step: 2 }), true);
  assert.equal(canMove({ budget: 6, used: 4, step: 3 }), false);
  assert.equal(canMove({ budget: 6, used: 0, step: 0 }), true);
});

test("moveBudgetFrom: vitesse de base plus le bonus de chaque moteur actif", () => {
  assert.equal(moveBudgetFrom(4, []), 4);
  assert.equal(moveBudgetFrom(4, [2, 2]), 8);
  assert.equal(moveBudgetFrom(4, [4, 1]), 9);
});
