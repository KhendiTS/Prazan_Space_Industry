import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ENEMIES, ENEMY_KEYS, LEVEL_WEIGHTS, enemyActorData, fitShape, layoutOf, parseMap, pickLevel, rollLevels, statsOf } from "../module/logic/enemies.mjs";
import { SHIP_CLASSES, lineOf } from "../module/logic/catalog.mjs";
import { canPlace, cellsOf, neighborsOf } from "../module/logic/grid.mjs";
import { WEAPON_TYPES } from "../module/logic/weapons.mjs";

const key = ([x, y]) => `${x},${y}`;
const pure = (e) => {
  const rooms = Object.fromEntries(e.roomList.map((r) => [r.letter, { shape: r.line.shape }]));
  const placements = e.roomList.map((r) => ({ id: r.letter, roomId: r.letter, x: r.at.x, y: r.at.y, rotation: r.rotation }));
  return { rooms, placements };
};

test("ennemis: la liste de clés et les définitions concordent, classes et difficultés valides", () => {
  assert.deepEqual([...ENEMY_KEYS].sort(), Object.keys(ENEMIES).sort());
  for (const k of ENEMY_KEYS) {
    assert.ok(SHIP_CLASSES.includes(ENEMIES[k].class), k);
    assert.ok([1, 2, 3, 4].includes(ENEMIES[k].difficulty), k);
  }
  assert.ok(new Set(ENEMY_KEYS.map((k) => ENEMIES[k].name)).size === ENEMY_KEYS.length, "noms uniques");
});

test("ennemis: variété de classes, de niveaux Mk et de types d'armes", () => {
  assert.ok(new Set(ENEMY_KEYS.map((k) => ENEMIES[k].class)).size >= 5, "au moins 5 classes");
  const levels = new Set(ENEMY_KEYS.flatMap((k) => Object.values(ENEMIES[k].rooms).map(([, lv]) => lv)));
  assert.deepEqual([...levels].sort(), [1, 2, 3]);
  const types = new Set(ENEMY_KEYS.flatMap((k) => layoutOf(k).roomList.filter((r) => r.system.role === "weapon").map((r) => r.system.weapon.type)));
  assert.deepEqual([...types].sort(), [...WEAPON_TYPES].sort());
});

test("ennemis: chaque objet vient du catalogue et est prévu pour la classe du vaisseau", () => {
  for (const k of ENEMY_KEYS) {
    for (const r of layoutOf(k).roomList) assert.ok(r.line.classes.includes(ENEMIES[k].class), `${k}: ${r.line.id} n'est pas pour la classe ${ENEMIES[k].class}`);
  }
});

test("ennemis: toutes les salles tiennent dans la coque, sans chevauchement, et remplissent exactement leurs cases", () => {
  for (const k of ENEMY_KEYS) {
    const e = layoutOf(k);
    const grid = { width: e.grid.width, height: e.grid.height, hull: e.grid.hull };
    const { rooms, placements } = pure(e);
    for (const pl of placements) {
      assert.deepEqual(canPlace(grid, placements, rooms, pl, pl.id), { ok: true }, `${k}: salle ${pl.id}`);
    }
    const used = placements.flatMap((pl) => cellsOf(pl, rooms[pl.roomId]));
    assert.equal(new Set(used.map(key)).size, used.length, `${k}: pas de case en double`);
    // toutes les cases dessinées avec une lettre sont couvertes, et rien d'autre
    const drawn = Object.values(parseMap(ENEMIES[k].map).letters).flat();
    assert.deepEqual(used.map(key).sort(), drawn.map(key).sort(), k);
  }
});

test("ennemis: la coque est d'un seul tenant (l'équipage et les abordeurs peuvent circuler)", () => {
  for (const k of ENEMY_KEYS) {
    const { hull } = parseMap(ENEMIES[k].map);
    const set = new Set(hull.map(key));
    const seen = new Set([key(hull[0])]);
    const todo = [hull[0]];
    while (todo.length) {
      const [x, y] = todo.pop();
      for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (set.has(key(n)) && !seen.has(key(n))) { seen.add(key(n)); todo.push(n); }
    }
    assert.equal(seen.size, hull.length, k);
  }
});

test("ennemis: jouables avec les règles actuelles (pont, moteur, arme, énergie suffisante)", () => {
  for (const k of ENEMY_KEYS) {
    const s = statsOf(k);
    assert.equal(s.bridges, 1, `${k}: un pont pour piloter`);
    assert.ok(s.engines >= 1, `${k}: un moteur`);
    assert.ok(s.weapons.length >= 1, `${k}: une arme`);
    assert.ok(s.energy.used <= s.energy.available, `${k}: énergie ${s.energy.used}/${s.energy.available}`);
    assert.ok(s.move > ENEMIES[k].speed, `${k}: le moteur ajoute du déplacement`);
    // l'IA tire sur tout ce qui est prêt: au moins une arme doit porter à une distance de combat raisonnable
    assert.ok(s.maxRange >= 4, `${k}: portée`);
  }
});

test("ennemis: chaque bouclier touche au moins une autre salle", () => {
  for (const k of ENEMY_KEYS) {
    const e = layoutOf(k);
    const { rooms, placements } = pure(e);
    for (const r of e.roomList.filter((x) => x.system.role === "shield")) {
      assert.ok(neighborsOf(r.letter, placements, rooms).length >= 1, `${k}: ${r.name}`);
    }
  }
});

test("ennemis: les armes sont posées contre une salle voisine (réacteur, bouclier ou pont) pour être défendues et réparées", () => {
  for (const k of ENEMY_KEYS) {
    const e = layoutOf(k);
    const { rooms, placements } = pure(e);
    for (const r of e.roomList.filter((x) => x.system.role === "weapon")) assert.ok(neighborsOf(r.letter, placements, rooms).length >= 1, `${k}: ${r.name}`);
  }
});

test("ennemis: les plus gros vaisseaux sont plus lourds, les petits plus esquivants", () => {
  const stats = Object.fromEntries(ENEMY_KEYS.map((k) => [k, statsOf(k)]));
  const hull = (k) => ENEMIES[k].hull;
  assert.ok(hull("drone-swarm") < hull("scout") && hull("scout") < hull("assault") && hull("assault") < hull("shield-frigate") && hull("shield-frigate") < hull("torpedo-cruiser"));
  assert.ok(stats["drone-swarm"].evasion > stats["shield-frigate"].evasion && stats["shield-frigate"].evasion > stats["torpedo-cruiser"].evasion);
  assert.ok(stats["armed-cargo"].evasion < stats.scout.evasion);
  assert.ok(stats["torpedo-cruiser"].firepower > stats.scout.firepower);
  // le croiseur lourd est le seul à embarquer la torpille de niveau III
  assert.ok(layoutOf("torpedo-cruiser").roomList.some((r) => r.line.id === "torpedo-heavy" && r.level === 3));
});

test("ennemis: le plus facile du panneau est bien le moins armé, le plus dur le mieux armé", () => {
  const easy = ENEMY_KEYS.filter((k) => ENEMIES[k].difficulty === 1).map((k) => statsOf(k).firepower);
  const hard = ENEMY_KEYS.filter((k) => ENEMIES[k].difficulty === 4).map((k) => statsOf(k).firepower);
  assert.ok(Math.max(...easy) < Math.min(...hard));
});

test("fitShape: retrouve la rotation d'une forme en L", () => {
  const ell = lineOf("missile-rack").shape;
  assert.deepEqual(fitShape(ell, [[2, 3], [2, 4], [3, 4]]), { x: 2, y: 3, rotation: 0 });
  assert.equal(fitShape(ell, [[0, 0], [1, 0], [2, 0]]), null);
  assert.ok(fitShape(ell, [[1, 0], [0, 0], [0, 1]]) !== null);
});

test("layoutOf: erreurs claires pour un dessin incohérent", () => {
  assert.throws(() => layoutOf("inconnu"), /inconnu/);
});

test("enemyActorData: acteur ennemi, salles du catalogue avec leur _id, placements qui les référencent", () => {
  let n = 0;
  for (const k of ENEMY_KEYS) {
    const { actor, items } = enemyActorData(k, (seed) => `${seed}#${n++}`);
    assert.equal(actor.system.side, "enemy");
    assert.equal(actor.prototypeToken.disposition, -1);
    assert.equal(actor.system.hull.value, actor.system.hull.max);
    assert.equal(items.length, actor.system.placements.length);
    for (const pl of actor.system.placements) {
      const item = items.find((i) => i._id === pl.roomId);
      assert.ok(item, `${k}: salle du placement ${pl.id}`);
      assert.equal(pl.hp, item.system.hp);
      assert.match(item.name, / Mk (I|II|III)$/);
      assert.ok(item.system.catalog.id && item.system.catalog.level >= 1, "objet du catalogue (améliorable, fusionnable)");
    }
    assert.equal(new Set(items.map((i) => i._id)).size, items.length);
  }
});

test("compendium d'ennemis: déclaré dans system.json et à jour avec les sources générées", () => {
  const system = JSON.parse(readFileSync(new URL("../system.json", import.meta.url), "utf8"));
  const pack = system.packs.find((p) => p.name === "ennemis");
  assert.equal(pack.type, "Actor");
  for (const k of ENEMY_KEYS) {
    const src = JSON.parse(readFileSync(new URL(`../packs/_source/ennemis/${k}.json`, import.meta.url), "utf8"));
    assert.equal(src.name, ENEMIES[k].name);
    assert.equal(src.items.length, layoutOf(k).roomList.length);
    assert.equal(src.system.placements.length, src.items.length);
  }
});

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test("pickLevel: respecte les poids (un poids nul n'est jamais tiré)", () => {
  assert.equal(pickLevel([0, 0, 1], () => 0), 3);
  assert.equal(pickLevel([1, 1, 1], () => 0), 1);
  assert.equal(pickLevel([1, 1, 1], () => 0.5), 2);
  assert.equal(pickLevel([1, 1, 1], () => 0.99), 3);
  assert.equal(pickLevel([0, 1, 4], () => 0), 2);
});

test("rollLevels: chaque tirage reste jouable (énergie suffisante, niveaux de 1 à 3)", () => {
  for (const k of ENEMY_KEYS) {
    for (let seed = 1; seed <= 300; seed++) {
      const levels = rollLevels(k, seeded(seed));
      assert.deepEqual(Object.keys(levels).sort(), Object.keys(ENEMIES[k].rooms).sort());
      assert.ok(Object.values(levels).every((lv) => [1, 2, 3].includes(lv)), k);
      const s = statsOf(k, levels);
      assert.ok(s.energy.used <= s.energy.available, `${k} seed ${seed}: énergie ${s.energy.used}/${s.energy.available}`);
      assert.equal(s.bridges, 1);
      assert.ok(s.weapons.length >= 1);
    }
  }
});

test("rollLevels: les ennemis faciles mélangent les niveaux 1 à 3, les durs ont surtout du Mk III", () => {
  const mean = (k) => {
    let sum = 0; let n = 0; const seen = new Set();
    for (let seed = 1; seed <= 300; seed++) for (const lv of Object.values(rollLevels(k, seeded(seed)))) { sum += lv; n++; seen.add(lv); }
    return { avg: sum / n, seen };
  };
  const easy = mean("scout");
  assert.deepEqual([...easy.seen].sort(), [1, 2, 3]);
  const hard = mean("torpedo-cruiser");
  assert.ok(hard.avg > 2.4, `croiseur: ${hard.avg}`);
  assert.ok(hard.avg > mean("drone-swarm").avg + 0.3);
});

test("rollLevels: les poids existent pour chaque difficulté", () => {
  for (const k of ENEMY_KEYS) assert.equal(LEVEL_WEIGHTS[ENEMIES[k].difficulty].length, 3);
});

test("enemyActorData: les niveaux tirés changent les salles (nom Mk et chiffres du catalogue) et gardent les placements valides", () => {
  const levels = rollLevels("shield-frigate", seeded(7));
  const { actor, items } = enemyActorData("shield-frigate", (seed) => seed, levels);
  for (const pl of actor.system.placements) {
    const item = items.find((i) => i._id === pl.roomId);
    assert.equal(pl.hp, item.system.hp);
  }
  const e = layoutOf("shield-frigate", levels);
  assert.deepEqual(items.map((i) => i.system.catalog.level), e.roomList.map((r) => levels[r.letter]));
});
