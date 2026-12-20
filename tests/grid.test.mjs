import test from "node:test";
import assert from "node:assert/strict";
import { cellsOf, canPlace, neighborsOf, pruneOrphans, canResize } from "../module/logic/grid.mjs";

const grid = { width: 4, height: 3 };
const rooms = {
  big: { width: 2, height: 2, neighborEffect: null },
  wide: { width: 2, height: 1, neighborEffect: null },
  one: { width: 1, height: 1, neighborEffect: null }
};
const p = (id, roomId, x, y) => ({ id, roomId, x, y, status: "ok", hp: 1 });

test("cellsOf: salle 2x1 en (1,0) occupe (1,0) et (2,0)", () => {
  assert.deepEqual(cellsOf({ x: 1, y: 0 }, { width: 2, height: 1 }), [[1, 0], [2, 0]]);
});

test("canPlace: refuse une salle qui déborde à droite", () => {
  assert.deepEqual(canPlace(grid, [], rooms, { roomId: "wide", x: 3, y: 0 }), { ok: false, reason: "bounds" });
});

test("canPlace: refuse un placement sur une case occupée", () => {
  const placed = [p("a", "big", 0, 0)];
  assert.deepEqual(canPlace(grid, placed, rooms, { roomId: "one", x: 1, y: 1 }), { ok: false, reason: "overlap" });
});

test("canPlace: ignoreId permet de déplacer une salle sur elle-même", () => {
  const placed = [p("a", "big", 0, 0)];
  assert.deepEqual(canPlace(grid, placed, rooms, { roomId: "big", x: 1, y: 0 }, "a"), { ok: true });
});

test("neighborsOf: voisins par un côté seulement", () => {
  const placed = [p("A", "one", 0, 0), p("B", "one", 1, 0), p("C", "one", 1, 1)];
  assert.deepEqual(neighborsOf("A", placed, rooms), ["B"]);
});

test("neighborsOf: une salle multi-cases touche par n'importe laquelle de ses cases", () => {
  const placed = [p("W", "wide", 0, 0), p("O", "one", 1, 1)];
  assert.deepEqual(neighborsOf("W", placed, rooms), ["O"]);
});

test("pruneOrphans: retire les placements dont roomId n'est plus un item", () => {
  const placed = [p("a", "one", 0, 0), p("b", "gone", 1, 0)];
  assert.deepEqual(pruneOrphans(placed, ["one"]).map((x) => x.id), ["a"]);
});

test("canResize: refuse de réduire sous une salle placée", () => {
  const placed = [p("a", "wide", 2, 0)];
  assert.equal(canResize({ width: 3, height: 3 }, placed, rooms), false);
  assert.equal(canResize({ width: 4, height: 3 }, placed, rooms), true);
});
