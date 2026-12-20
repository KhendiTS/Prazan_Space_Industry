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
