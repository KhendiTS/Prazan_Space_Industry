import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const load = (lang) => JSON.parse(readFileSync(new URL(`../lang/${lang}.json`, import.meta.url), "utf8"));

test("lang: fr et en ont les mêmes clés", () => {
  assert.deepEqual(Object.keys(load("fr")).sort(), Object.keys(load("en")).sort());
});

for (const lang of ["fr", "en"]) {
  test(`lang ${lang}: aucune clé n'est aussi le préfixe d'une autre (Foundry les imbrique)`, () => {
    const keys = Object.keys(load(lang));
    const clashes = keys.filter((k) => keys.some((o) => o.startsWith(`${k}.`)));
    assert.deepEqual(clashes, []);
  });
}
