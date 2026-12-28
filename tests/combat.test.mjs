import test from "node:test";
import assert from "node:assert/strict";
import { shotScore, outcomeOf, damageOf, fireChance, applyDamage, tickCooldown, pickWeapon } from "../module/logic/combat.mjs";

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

import { boostedRoll, burnTurn, repairRoom, extinguish, SPREAD_CHANCE, ENGINEER_ACTIONS } from "../module/logic/combat.mjs";

test("boostedRoll: un bonus de -10 baisse le jet, jamais sous 1", () => {
  assert.equal(boostedRoll(47, -10), 37);
  assert.equal(boostedRoll(5, -10), 1);
  assert.equal(boostedRoll(47, 0), 47);
});

test("boostedRoll: un jet de 95 devient 85 et n'est plus un échec critique", () => {
  assert.equal(outcomeOf(boostedRoll(95, -10), 90), "hit");
});

test("l'ingénieur a 2 actions par tour et le feu se propage à 30 %", () => {
  assert.equal(ENGINEER_ACTIONS, 2);
  assert.equal(SPREAD_CHANCE, 30);
});

const rooms = { one: { shape: [[0, 0]] } };
const pl = (id, x, status = "ok", hp = 4) => ({ id, roomId: "one", x, y: 0, status, hp });

test("burnTurn: une salle en feu perd 1 PV", () => {
  const { placements, events } = burnTurn([pl("a", 0, "feu")], rooms, () => 100);
  assert.equal(placements[0].hp, 3);
  assert.deepEqual(events, [{ type: "burn", id: "a", hp: 3 }]);
});

test("burnTurn: à 0 PV la salle brûlée tombe en panne", () => {
  const { placements, events } = burnTurn([pl("a", 0, "feu", 1)], rooms, () => 100);
  assert.equal(placements[0].status, "panne");
  assert.ok(events.some((e) => e.type === "burnedOut" && e.id === "a"));
});

test("burnTurn: le feu gagne une voisine ok si le jet est ≤ 30, sinon non", () => {
  const start = [pl("a", 0, "feu"), pl("b", 1)];
  assert.equal(burnTurn(start, rooms, () => 30).placements[1].status, "feu");
  assert.equal(burnTurn(start, rooms, () => 31).placements[1].status, "ok");
});

test("burnTurn: pas de propagation en diagonale ni vers une salle déjà en panne", () => {
  const start = [pl("a", 0, "feu"), pl("c", 1, "panne"), pl("d", 5)];
  const r = burnTurn(start, rooms, () => 1).placements;
  assert.equal(r[1].status, "panne");
  assert.equal(r[2].status, "ok");
});

test("repairRoom: réussite rend 3 PV, critique 6, plafonnée aux PV max, et sort de panne", () => {
  assert.deepEqual(repairRoom({ hp: 0, status: "panne" }, 5, "hit"), { hp: 3, status: "ok" });
  assert.deepEqual(repairRoom({ hp: 1, status: "ok" }, 5, "crit"), { hp: 5, status: "ok" });
});

test("repairRoom: un échec ne change rien, et ne soigne pas le feu", () => {
  assert.deepEqual(repairRoom({ hp: 0, status: "panne" }, 5, "miss"), { hp: 0, status: "panne" });
  assert.deepEqual(repairRoom({ hp: 2, status: "feu" }, 5, "hit"), { hp: 5, status: "feu" });
});

test("extinguish: une réussite éteint le feu, un échec non", () => {
  assert.equal(extinguish({ status: "feu" }, "hit").status, "ok");
  assert.equal(extinguish({ status: "feu" }, "fumble").status, "feu");
  assert.equal(extinguish({ status: "ok" }, "hit").status, "ok");
});

test("pickWeapon: garde l'arme courante si elle peut tirer, sinon la première prête", () => {
  const ws = [{ id: "a", usable: false }, { id: "b", usable: true }, { id: "c", usable: true }];
  assert.equal(pickWeapon(ws, "c"), "c");
  assert.equal(pickWeapon(ws, "a"), "b");
  assert.equal(pickWeapon(ws, null), "b");
  assert.equal(pickWeapon([{ id: "a", usable: false }], "a"), null);
  assert.equal(pickWeapon([], null), null);
});
