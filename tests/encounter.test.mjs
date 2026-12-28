import test from "node:test";
import assert from "node:assert/strict";
import { ENEMIES } from "../module/logic/enemies.mjs";
import {
  DIFFICULTIES, DIFFICULTY_KEYS, ENEMY_COST, MAP_SIZES, NEBULA_SIGHT, SPAWN_MARGIN, SIZE_KEYS,
  budgetFor, cellsOfObstacle, cellKey, fireBlock, generateMap, hasPath, lineCells, maxEnemies, moveCost, pickEnemies, seededRng, spawnCells
} from "../module/logic/encounter.mjs";

test("seededRng: même graine, même suite; valeurs dans [0, 1)", () => {
  const a = seededRng(42), b = seededRng(42);
  for (let i = 0; i < 20; i++) { const v = a(); assert.equal(v, b()); assert.ok(v >= 0 && v < 1); }
});

test("ENEMY_COST: un coût par ennemi du catalogue", () => {
  for (const k of Object.keys(ENEMIES)) assert.ok(ENEMY_COST[k] > 0, k);
});

test("pickEnemies: dans le budget, au moins un ennemi, difficulté plafonnée, reproductible", () => {
  for (const d of DIFFICULTY_KEYS) for (let players = 1; players <= 6; players++) for (let seed = 1; seed <= 30; seed++) {
    const list = pickEnemies({ seed, difficulty: d, playerCount: players });
    assert.ok(list.length >= 1 && list.length <= maxEnemies(players));
    assert.ok(list.reduce((s, k) => s + ENEMY_COST[k], 0) <= budgetFor(d, players));
    assert.ok(list.every((k) => ENEMIES[k].difficulty <= DIFFICULTIES[d].maxStars));
    assert.deepEqual(list, pickEnemies({ seed, difficulty: d, playerCount: players }));
  }
});

test("pickEnemies: plus difficile = plus de menace en moyenne", () => {
  const avg = (d) => { let t = 0; for (let s = 1; s <= 50; s++) t += pickEnemies({ seed: s, difficulty: d, playerCount: 3 }).reduce((a, k) => a + ENEMY_COST[k], 0); return t / 50; };
  assert.ok(avg("easy") < avg("normal") && avg("normal") < avg("hard") && avg("hard") < avg("deadly"));
});

test("generateMap: reproductible, dans la carte, zones de départ libres, passage garanti", () => {
  for (const size of SIZE_KEYS) for (const difficulty of DIFFICULTY_KEYS) for (let seed = 1; seed <= 25; seed++) {
    const m = generateMap({ seed, size, difficulty });
    assert.deepEqual(m, generateMap({ seed, size, difficulty }));
    const { cols, rows } = MAP_SIZES[size];
    assert.equal(m.cols, cols);
    for (const o of m.obstacles) {
      for (const c of cellsOfObstacle(o)) {
        assert.ok(c.x >= 0 && c.y >= 0 && c.x < cols && c.y < rows, "dans la carte");
        assert.ok(c.x >= SPAWN_MARGIN && c.x < cols - SPAWN_MARGIN, "hors des zones de départ");
      }
    }
    assert.ok(hasPath(m));
    assert.ok(m.obstacles.some((o) => o.type === "asteroid"));
  }
});

test("generateMap: des graines différentes donnent des cartes différentes", () => {
  const a = generateMap({ seed: 1, size: "medium", difficulty: "normal" });
  const b = generateMap({ seed: 2, size: "medium", difficulty: "normal" });
  assert.notDeepEqual(a.obstacles, b.obstacles);
});

test("hasPath: un mur d'astéroïdes ferme le passage", () => {
  const wall = [{ type: "asteroid", x: 5, y: 0, w: 1, h: 6 }];
  assert.equal(hasPath({ cols: 10, rows: 6, obstacles: wall }), false);
  assert.equal(hasPath({ cols: 10, rows: 6, obstacles: [{ ...wall[0], h: 5 }] }), true);
});

test("lineCells: autant de cases que la distance, même tracé dans les deux sens", () => {
  const a = { x: 1, y: 1 }, b = { x: 8, y: 4 };
  const ab = lineCells(a, b);
  assert.equal(ab.length, 7);
  assert.deepEqual(ab.at(-1), b);
  const ba = lineCells(b, a);
  assert.deepEqual(new Set([a, ...ab].map(cellKey)), new Set([b, ...ba].map(cellKey)));
  assert.deepEqual(lineCells({ x: 2, y: 2 }, { x: 2, y: 2 }), []);
});

test("moveCost: astéroïde et épave bloquent, débris coûte 1 de plus, nébuleuse sans effet", () => {
  const from = { x: 0, y: 0 }, to = { x: 4, y: 0 };
  const at = (type) => [{ type, x: 2, y: 0, w: 1, h: 1 }];
  assert.deepEqual(moveCost({ from, to, obstacles: [] }), { blocked: false, cost: 4 });
  assert.equal(moveCost({ from, to, obstacles: at("asteroid") }).blocked, true);
  assert.equal(moveCost({ from, to, obstacles: at("wreck") }).blocked, true);
  assert.deepEqual(moveCost({ from, to, obstacles: at("debris") }), { blocked: false, cost: 5 });
  assert.deepEqual(moveCost({ from, to, obstacles: at("nebula") }), { blocked: false, cost: 4 });
  assert.equal(moveCost({ from, to: { x: 2, y: 0 }, obstacles: at("asteroid") }).blocked, true, "on ne s'arrête pas dessus");
});

test("fireBlock: l'astéroïde bloque le tir, l'épave et les débris non, nébuleuse: 4 cases", () => {
  const from = { x: 0, y: 0 }, to = { x: 6, y: 0 };
  const at = (type) => [{ type, x: 3, y: 0, w: 1, h: 1 }];
  assert.equal(fireBlock({ from, to, distance: 6, obstacles: at("asteroid") }), "wall");
  assert.equal(fireBlock({ from: to, to: from, distance: 6, obstacles: at("asteroid") }), "wall");
  assert.equal(fireBlock({ from, to, distance: 6, obstacles: at("wreck") }), null);
  assert.equal(fireBlock({ from, to, distance: 6, obstacles: at("debris") }), null);
  assert.equal(fireBlock({ from, to, distance: 6, obstacles: [] }), null);
  const fog = [{ type: "nebula", x: 6, y: 0, w: 2, h: 2 }];
  assert.equal(NEBULA_SIGHT, 4);
  assert.equal(fireBlock({ from, to, distance: 6, obstacles: fog }), "nebula");
  assert.equal(fireBlock({ from: { x: 3, y: 0 }, to, distance: 3, obstacles: fog }), null);
});

test("spawnCells: cases distinctes, du bon côté, dans la carte", () => {
  for (const count of [1, 3, 6, 8]) for (const side of ["player", "enemy"]) {
    const cells = spawnCells({ cols: 16, rows: 10, side, count });
    assert.equal(new Set(cells.map(cellKey)).size, count);
    for (const c of cells) {
      assert.ok(c.y >= 0 && c.y < 10);
      assert.ok(side === "player" ? c.x < SPAWN_MARGIN : c.x >= 16 - SPAWN_MARGIN);
    }
  }
});
