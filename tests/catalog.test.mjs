import test from "node:test";
import assert from "node:assert/strict";
import { CATALOG, SHIP_CLASSES, MAX_LEVEL, allItems, levelName, levelSystem, lineOf, upgradeDiff, upgradeOf } from "../module/logic/catalog.mjs";
import { normalizeShape } from "../module/logic/grid.mjs";
import { WEAPON_TYPES } from "../module/logic/weapons.mjs";

test("catalogue: identifiants uniques, classes connues, trois niveaux partout", () => {
  const ids = CATALOG.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const line of CATALOG) {
    assert.equal(line.levels.length, MAX_LEVEL, line.id);
    assert.ok(line.classes.length > 0 && line.classes.every((c) => SHIP_CLASSES.includes(c)), line.id);
  }
});

test("catalogue: chaque classe de vaisseau a au moins un moteur et un canon", () => {
  for (const cls of SHIP_CLASSES) {
    assert.ok(CATALOG.some((l) => l.kind === "engine" && l.classes.includes(cls)), `moteur ${cls}`);
    assert.ok(CATALOG.some((l) => l.kind === "weapon" && l.classes.includes(cls)), `canon ${cls}`);
  }
  for (const type of WEAPON_TYPES) assert.ok(CATALOG.some((l) => l.type === type), type);
});

test("catalogue: formes normalisées et d'un seul tenant", () => {
  for (const line of CATALOG) {
    assert.deepEqual(normalizeShape(line.shape), line.shape, line.id);
    const key = (c) => c.join(",");
    const seen = new Set([key(line.shape[0])]);
    const todo = [line.shape[0]];
    while (todo.length) {
      const [x, y] = todo.pop();
      for (const n of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (line.shape.some((c) => key(c) === key(n)) && !seen.has(key(n))) { seen.add(key(n)); todo.push(n); }
      }
    }
    assert.equal(seen.size, line.shape.length, `${line.id} d'un seul tenant`);
  }
});

test("catalogue: un niveau n'est jamais pire que le précédent (hors énergie consommée et recharge)", () => {
  for (const line of CATALOG) {
    for (let lv = 1; lv < MAX_LEVEL; lv++) {
      const a = levelSystem(line, lv);
      const b = levelSystem(line, lv + 1);
      assert.ok(b.hp >= a.hp, `${line.id} PV`);
      assert.ok(b.power >= a.power, `${line.id} énergie ne baisse pas`);
      if (line.kind === "engine") {
        assert.ok(b.evasion >= a.evasion && b.speed >= a.speed, `${line.id} moteur`);
      } else {
        assert.ok(b.weapon.damage >= a.weapon.damage && b.weapon.accuracy >= a.weapon.accuracy && b.weapon.range >= a.weapon.range, `${line.id} arme`);
        assert.ok(b.weapon.cooldown <= a.weapon.cooldown, `${line.id} recharge`);
      }
      assert.ok(upgradeDiff(line, lv).length > 0, `${line.id} niveau ${lv}: l'amélioration change au moins un chiffre`);
    }
  }
});

test("catalogue: les armes respectent la règle de leur type", () => {
  for (const line of CATALOG.filter((l) => l.kind === "weapon")) {
    for (let lv = 1; lv <= MAX_LEVEL; lv++) {
      const { weapon, role } = levelSystem(line, lv);
      assert.equal(role, "weapon");
      assert.equal(weapon.type, line.type);
      if (line.type === "laser") assert.equal(weapon.cooldown, 0, `${line.id}: un laser tire à chaque tour`);
      else assert.ok(weapon.cooldown >= 1, `${line.id}: missiles et torpilles ont une recharge`);
    }
  }
});

test("upgradeOf: passe au niveau suivant, garde la forme, s'arrête au maximum", () => {
  const up = upgradeOf({ id: "laser-light", level: 1 });
  assert.equal(up.level, 2);
  assert.equal(up.patch.catalog.level, 2);
  assert.equal(up.patch.weapon.damage, 3);
  assert.equal("shape" in up.patch, false);
  assert.equal(upgradeOf({ id: "laser-light", level: MAX_LEVEL }), null);
  assert.equal(upgradeOf({ id: "", level: 1 }), null);
  assert.equal(upgradeOf({ id: "inconnu", level: 1 }), null);
});

test("upgradeDiff: liste les chiffres qui changent", () => {
  const diff = upgradeDiff(lineOf("engine-fighter"), 1);
  assert.deepEqual(diff.find((d) => d.key === "speed"), { key: "speed", from: 2, to: 3 });
  assert.equal(diff.some((d) => d.key === "power"), false);
});

test("allItems: un objet par ligne et par niveau, noms en Mk I à III", () => {
  const items = allItems();
  assert.equal(items.length, CATALOG.length * MAX_LEVEL);
  assert.equal(new Set(items.map((i) => i.name)).size, items.length);
  assert.equal(levelName(lineOf("laser-medium"), 3), "Canon laser Mk III");
});
