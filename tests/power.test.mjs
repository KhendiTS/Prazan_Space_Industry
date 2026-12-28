import test from "node:test";
import assert from "node:assert/strict";
import { availablePower, usedPower, isActive, canPowerOn, shipEvasion } from "../module/logic/power.mjs";

const rooms = {
  reactor: { output: 5, power: 0, evasion: 0 },
  gun: { output: 0, power: 2, evasion: 0 },
  engine: { output: 0, power: 1, evasion: 8 },
  bridge: { output: 0, power: 0, evasion: 0 }
};
const p = (id, roomId, over = {}) => ({ id, roomId, status: "ok", powered: true, ...over });

test("availablePower: somme des réacteurs en état ok seulement", () => {
  const placed = [p("r1", "reactor"), p("r2", "reactor", { status: "panne" })];
  assert.equal(availablePower(placed, rooms), 5);
});

test("isActive: ok et allumée, ou ne consomme rien", () => {
  assert.equal(isActive(p("g", "gun"), rooms.gun), true);
  assert.equal(isActive(p("g", "gun", { powered: false }), rooms.gun), false);
  assert.equal(isActive(p("g", "gun", { status: "feu" }), rooms.gun), false);
  assert.equal(isActive(p("b", "bridge", { powered: false }), rooms.bridge), true);
});

test("usedPower: seules les salles actives et allumées consomment", () => {
  const placed = [p("g", "gun"), p("e", "engine", { powered: false }), p("g2", "gun", { status: "panne" })];
  assert.equal(usedPower(placed, rooms), 2);
});

test("canPowerOn: refuse de dépasser l'énergie disponible", () => {
  const placed = [p("r", "reactor"), p("g1", "gun"), p("g2", "gun"), p("g3", "gun", { powered: false })];
  assert.equal(canPowerOn(placed, rooms, "g3"), false);
  const fewer = [p("r", "reactor"), p("g1", "gun"), p("e", "engine", { powered: false })];
  assert.equal(canPowerOn(fewer, rooms, "e"), true);
});

test("shipEvasion: base plus les salles actives", () => {
  const placed = [p("e", "engine"), p("e2", "engine", { powered: false })];
  assert.equal(shipEvasion(10, placed, rooms), 18);
});

import { canAddEnergy } from "../module/logic/power.mjs";

const laserRooms = {
  r: { power: 0, output: 4, evasion: 0, weapon: {} },
  l: { power: 1, output: 0, evasion: 0, weapon: { type: "laser" } },
  m: { power: 1, output: 0, evasion: 0, weapon: { type: "missile" } }
};
const lp = (id, roomId, energy = 0, status = "ok") => ({ id, roomId, status, powered: true, energy });

test("l'énergie allouée à un laser compte dans l'énergie utilisée", () => {
  assert.equal(usedPower([lp("a", "r"), lp("b", "l", 2)], laserRooms), 3);
});

test("un laser éteint ou en panne ne consomme pas son énergie supplémentaire", () => {
  assert.equal(usedPower([lp("b", "l", 2, "panne")], laserRooms), 0);
});

test("canAddEnergy: seulement un laser actif, sous 3, avec de l'énergie libre", () => {
  const ps = [lp("a", "r"), lp("b", "l", 0), lp("c", "m")];
  assert.equal(canAddEnergy(ps, laserRooms, "b"), true);
  assert.equal(canAddEnergy(ps, laserRooms, "c"), false);
  assert.equal(canAddEnergy([lp("a", "r"), lp("b", "l", 3)], laserRooms, "b"), false);
  assert.equal(canAddEnergy([lp("a", "r"), lp("b", "l", 2), lp("c", "m")], laserRooms, "b"), false);
});
