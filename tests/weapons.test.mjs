import test from "node:test";
import assert from "node:assert/strict";
import { laserDamage, effectiveShield, splashDamage, needsRoll, canDodge, typeOf, LASER_MAX_ENERGY } from "../module/logic/weapons.mjs";
import { applyDamage } from "../module/logic/combat.mjs";

test("laserDamage: +1 par énergie allouée, bornée", () => {
  assert.equal(laserDamage(3, 0), 3);
  assert.equal(laserDamage(3, 2), 5);
  assert.equal(laserDamage(3, 99), 3 + LASER_MAX_ENERGY);
  assert.equal(laserDamage(3, -4), 3);
});

test("effectiveShield: le laser et la torpille subissent tout le bouclier, le missile en ignore la moitié", () => {
  assert.equal(effectiveShield("laser", 4), 4);
  assert.equal(effectiveShield("torpedo", 4), 4);
  assert.equal(effectiveShield("missile", 4), 2);
  assert.equal(effectiveShield("missile", 3), 2);
  assert.equal(effectiveShield("missile", 0), 0);
});

test("un missile passe davantage de dégâts qu'un laser de même puissance contre un bouclier", () => {
  const laser = applyDamage({ hp: 5, shield: 4 }, 5 - 0);
  const missile = applyDamage({ hp: 5, shield: effectiveShield("missile", 4) }, 5);
  assert.equal(laser.hpLost, 1);
  assert.equal(missile.hpLost, 3);
});

test("splashDamage: la moitié des dégâts arrondie au supérieur", () => {
  assert.equal(splashDamage(8), 4);
  assert.equal(splashDamage(7), 4);
  assert.equal(splashDamage(1), 1);
});

test("needsRoll: seul le laser touche sans jet", () => {
  assert.equal(needsRoll("laser"), false);
  assert.equal(needsRoll("torpedo"), true);
  assert.equal(needsRoll("missile"), true);
});

test("canDodge: il faut un pilote, 1 point de mouvement restant et un vaisseau en vie", () => {
  assert.equal(canDodge({ budget: 4, moved: 3, hasPilot: true, hull: 5 }), true);
  assert.equal(canDodge({ budget: 4, moved: 4, hasPilot: true, hull: 5 }), false);
  assert.equal(canDodge({ budget: 4, moved: 0, hasPilot: false, hull: 5 }), false);
  assert.equal(canDodge({ budget: 4, moved: 0, hasPilot: true, hull: 0 }), false);
});

test("typeOf: une arme sans type connu est un laser", () => {
  assert.equal(typeOf({}), "laser");
  assert.equal(typeOf({ type: "torpedo" }), "torpedo");
  assert.equal(typeOf({ type: "bof" }), "laser");
});
