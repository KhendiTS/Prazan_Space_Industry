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

import { rotateShape, normalizeShape, rectShape, toggleHullCell } from "../module/logic/grid.mjs";

const L = [[0, 0], [0, 1], [0, 2], [1, 2]]; // un L: colonne de 3 avec un pied à droite en bas

test("rectShape: 2x1 donne deux cases", () => {
  assert.deepEqual(rectShape(2, 1), [[0, 0], [1, 0]]);
});

test("normalizeShape: décale à l'origine, trie et retire les doublons", () => {
  assert.deepEqual(normalizeShape([[3, 2], [4, 2], [3, 2]]), [[0, 0], [1, 0]]);
});

test("rotateShape: un L tourné de 90° reste normalisé et garde 4 cases", () => {
  const r = rotateShape(L, 90);
  assert.equal(r.length, 4);
  assert.equal(Math.min(...r.map((c) => c[0])), 0);
  assert.equal(Math.min(...r.map((c) => c[1])), 0);
  assert.deepEqual(r, [[0, 0], [1, 0], [2, 0], [0, 1]]);
});

test("rotateShape: quatre rotations de 90° redonnent la forme d'origine", () => {
  let s = normalizeShape(L);
  for (let i = 0; i < 4; i++) s = rotateShape(s, 90);
  assert.deepEqual(s, normalizeShape(L));
});

test("cellsOf: utilise shape et rotation", () => {
  assert.deepEqual(cellsOf({ x: 1, y: 1, rotation: 90 }, { shape: L }), [[1, 1], [2, 1], [3, 1], [1, 2]]);
});

test("canPlace: une case hors de la coque est refusée", () => {
  const holed = { width: 3, height: 1, hull: [[0, 0], [2, 0]] };
  const r = { one: { shape: [[0, 0]] }, two: { shape: [[0, 0], [1, 0]] } };
  assert.deepEqual(canPlace(holed, [], r, { roomId: "one", x: 1, y: 0 }), { ok: false, reason: "bounds" });
  assert.deepEqual(canPlace(holed, [], r, { roomId: "one", x: 2, y: 0 }), { ok: true });
  assert.deepEqual(canPlace(holed, [], r, { roomId: "two", x: 0, y: 0 }), { ok: false, reason: "bounds" });
});

test("canPlace: une coque vide ou absente veut dire rectangle plein", () => {
  const r = { one: { shape: [[0, 0]] } };
  assert.deepEqual(canPlace({ width: 2, height: 2, hull: [] }, [], r, { roomId: "one", x: 1, y: 1 }), { ok: true });
});

test("neighborsOf: un L touche une salle par le bout de son pied", () => {
  const r = { L: { shape: L }, one: { shape: [[0, 0]] } };
  const placed = [{ id: "a", roomId: "L", x: 0, y: 0, rotation: 0 }, { id: "b", roomId: "one", x: 2, y: 2, rotation: 0 }, { id: "c", roomId: "one", x: 2, y: 0, rotation: 0 }];
  assert.deepEqual(neighborsOf("a", placed, r), ["b"]);
});

test("canResize: une coque dont les cases tombent hors de la nouvelle grille est élaguée, pas refusée", () => {
  const r = { one: { shape: [[0, 0]] } };
  assert.equal(canResize({ width: 2, height: 1, hull: [[0, 0], [1, 0]] }, [{ id: "a", roomId: "one", x: 1, y: 0 }], r), true);
  assert.equal(canResize({ width: 1, height: 1, hull: [[0, 0]] }, [{ id: "a", roomId: "one", x: 1, y: 0 }], r), false);
});

test("toggleHullCell: retirer une case d'une coque vide matérialise le rectangle plein moins cette case", () => {
  const hull = toggleHullCell([], { width: 2, height: 1 }, 1, 0);
  assert.deepEqual(hull, [[0, 0]]);
});

test("toggleHullCell: ajouter une case absente", () => {
  assert.deepEqual(toggleHullCell([[0, 0]], { width: 2, height: 1 }, 1, 0), [[0, 0], [1, 0]]);
});

import { findNearestFit } from "../module/logic/grid.mjs";

test("findNearestFit: garde la position si elle est valide", () => {
  const r = { one: { shape: [[0, 0]] } };
  assert.deepEqual(findNearestFit({ width: 3, height: 3 }, [], r, { roomId: "one", x: 1, y: 1, rotation: 0 }), { roomId: "one", x: 1, y: 1, rotation: 0 });
});

test("findNearestFit: décale une salle tournée qui déborderait", () => {
  const r = { L: { shape: [[0, 0], [0, 1], [0, 2], [1, 2]] } };
  // tournée à 90°, le L fait 3 de large sur 2 de haut: il ne tient pas dans une grille de hauteur 1
  assert.equal(findNearestFit({ width: 3, height: 1 }, [], r, { roomId: "L", x: 0, y: 0, rotation: 90 }), null);
  const fit = findNearestFit({ width: 3, height: 3 }, [], r, { roomId: "L", x: 1, y: 2, rotation: 90 });
  assert.deepEqual(fit, { roomId: "L", x: 0, y: 1, rotation: 90 });
});
