import test from "node:test";
import assert from "node:assert/strict";
import { neighborEffects } from "../module/logic/adjacency.mjs";

const rooms = {
  shield: { width: 1, height: 1, neighborEffect: { stat: "shield", value: 2 } },
  plain: { width: 1, height: 1, neighborEffect: null }
};
const p = (id, roomId, x, y, status = "ok") => ({ id, roomId, x, y, status, hp: 1 });

test("un générateur de bouclier donne +2 bouclier à ses voisins", () => {
  const placed = [p("p1", "plain", 0, 0), p("pShield", "shield", 1, 0), p("p3", "plain", 2, 0)];
  const r = neighborEffects(placed, rooms);
  assert.deepEqual(r.p1, [{ stat: "shield", value: 2, from: "pShield" }]);
  assert.deepEqual(r.p3, [{ stat: "shield", value: 2, from: "pShield" }]);
  assert.deepEqual(r.pShield, []);
});

test("une source en panne ne donne rien", () => {
  const placed = [p("p1", "plain", 0, 0), p("s", "shield", 1, 0, "panne")];
  assert.deepEqual(neighborEffects(placed, rooms).p1, []);
});

test("une source en feu ne donne rien", () => {
  const placed = [p("p1", "plain", 0, 0), p("s", "shield", 1, 0, "feu")];
  assert.deepEqual(neighborEffects(placed, rooms).p1, []);
});

test("deux sources voisines d'une même salle se cumulent", () => {
  const placed = [p("s1", "shield", 0, 0), p("mid", "plain", 1, 0), p("s2", "shield", 2, 0)];
  assert.equal(neighborEffects(placed, rooms).mid.length, 2);
});

test("une salle sans neighborEffect ne donne rien", () => {
  const placed = [p("a", "plain", 0, 0), p("b", "plain", 1, 0)];
  assert.deepEqual(neighborEffects(placed, rooms), { a: [], b: [] });
});

test("une source en diagonale ne donne rien", () => {
  const placed = [p("a", "plain", 0, 0), p("s", "shield", 1, 1)];
  assert.deepEqual(neighborEffects(placed, rooms).a, []);
});
