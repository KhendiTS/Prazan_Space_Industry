import test from "node:test";
import assert from "node:assert/strict";
import { shotScore, outcomeOf, damageOf, fireChance, applyDamage, tickCooldown } from "../module/logic/combat.mjs";

test("shotScore: compétence + précision - évasion", () => {
  assert.equal(shotScore({ skill: 40, accuracy: 10, evasion: 15 }), 35);
});

test("outcomeOf: 90 à 100 est un échec critique même sous le score", () => {
  assert.equal(outcomeOf(89, 95), "hit");
  assert.equal(outcomeOf(90, 95), "fumble");
  assert.equal(outcomeOf(100, 120), "fumble");
});

test("outcomeOf: 1 à 10 est critique seulement si le jet est aussi ≤ au score", () => {
  assert.equal(outcomeOf(10, 50), "crit");
  assert.equal(outcomeOf(11, 50), "hit");
  assert.equal(outcomeOf(8, 5), "miss");
  assert.equal(outcomeOf(5, 5), "crit");
});

test("outcomeOf: touché si jet ≤ score, raté sinon", () => {
  assert.equal(outcomeOf(35, 35), "hit");
  assert.equal(outcomeOf(36, 35), "miss");
});

test("damageOf: critique double, touché normal, raté zéro", () => {
  assert.equal(damageOf("crit", 3), 6);
  assert.equal(damageOf("hit", 3), 3);
  assert.equal(damageOf("miss", 3), 0);
  assert.equal(damageOf("fumble", 3), 0);
});

test("fireChance: 10 % touché, 40 % critique, 0 sinon", () => {
  assert.equal(fireChance("hit"), 10);
  assert.equal(fireChance("crit"), 40);
  assert.equal(fireChance("miss"), 0);
  assert.equal(fireChance("fumble"), 0);
});

test("applyDamage: le bouclier absorbe d'abord", () => {
  assert.deepEqual(applyDamage({ hp: 5, shield: 2 }, 3), { absorbed: 2, hpLost: 1, hp: 4, broken: false, overflow: 0 });
});

test("applyDamage: à 0 PV la salle est en panne et l'excédent va à la coque", () => {
  assert.deepEqual(applyDamage({ hp: 2, shield: 0 }, 5), { absorbed: 0, hpLost: 2, hp: 0, broken: true, overflow: 3 });
});

test("applyDamage: un bouclier plus fort que les dégâts annule tout", () => {
  assert.deepEqual(applyDamage({ hp: 5, shield: 4 }, 3), { absorbed: 3, hpLost: 0, hp: 5, broken: false, overflow: 0 });
});

test("tickCooldown: baisse de 1 sans passer sous 0", () => {
  assert.equal(tickCooldown(2), 1);
  assert.equal(tickCooldown(0), 0);
});
