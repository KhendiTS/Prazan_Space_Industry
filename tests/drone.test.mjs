import test from "node:test";
import assert from "node:assert/strict";
import { canToggleDrone, isTargetable } from "../module/logic/drone.mjs";

test("canToggleDrone: il faut un hangar actif et un porteur encore à flot", () => {
  assert.equal(canToggleDrone({ hangarActive: true, carrierHull: 5 }), true);
  assert.equal(canToggleDrone({ hangarActive: false, carrierHull: 5 }), false);
  assert.equal(canToggleDrone({ hangarActive: true, carrierHull: 0 }), false);
});

test("isTargetable: un vaisseau détruit ne se vise pas", () => {
  assert.equal(isTargetable({ hull: 0, isDrone: false, deployed: false }), false);
  assert.equal(isTargetable({ hull: 5, isDrone: false, deployed: false }), true);
});

test("isTargetable: un drone ne se vise que s'il est déployé", () => {
  assert.equal(isTargetable({ hull: 5, isDrone: true, deployed: false }), false);
  assert.equal(isTargetable({ hull: 5, isDrone: true, deployed: true }), true);
});
