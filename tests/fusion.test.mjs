import test from "node:test";
import assert from "node:assert/strict";
import { fusionMates, fusionProgress, FUSION_COUNT } from "../module/logic/fusion.mjs";
import { renamedForLevel, upgradeOf } from "../module/logic/catalog.mjs";

const room = (id, catalogId, level) => ({ id, catalog: { id: catalogId, level } });

test("fusion: 3 salles identiques du même niveau, les 2 autres sont consommées", () => {
  const rooms = [room("a", "laser-light", 1), room("b", "laser-light", 1), room("c", "laser-light", 1)];
  assert.equal(FUSION_COUNT, 3);
  assert.deepEqual(fusionMates(rooms[0], rooms).map((r) => r.id), ["b", "c"]);
});

test("fusion: pas assez de salles, ou ni même objet ni même niveau", () => {
  const a = room("a", "laser-light", 1);
  assert.equal(fusionMates(a, [a, room("b", "laser-light", 1)]), null);
  assert.equal(fusionMates(a, [a, room("b", "laser-light", 1), room("c", "laser-light", 2)]), null);
  assert.equal(fusionMates(a, [a, room("b", "laser-light", 1), room("c", "laser-medium", 1)]), null);
});

test("fusion: refusée au niveau maximum et hors catalogue", () => {
  const top = [room("a", "laser-light", 3), room("b", "laser-light", 3), room("c", "laser-light", 3)];
  assert.equal(fusionMates(top[0], top), null);
  const custom = [room("a", "", 1), room("b", "", 1), room("c", "", 1)];
  assert.equal(fusionMates(custom[0], custom), null);
});

test("fusion: s'il y a plus de 3 salles, seules 2 sont consommées", () => {
  const rooms = ["a", "b", "c", "d"].map((id) => room(id, "engine-fighter", 2));
  assert.equal(fusionMates(rooms[0], rooms).length, 2);
});

test("fusionProgress: compte les salles identiques jusqu'à 3", () => {
  const rooms = [room("a", "laser-light", 1), room("b", "laser-light", 1), room("c", "laser-light", 2)];
  assert.equal(fusionProgress(rooms[0], rooms), 2);
  assert.equal(fusionProgress(rooms[2], rooms), 1);
  assert.equal(fusionProgress(rooms[0], [...rooms, room("d", "laser-light", 1), room("e", "laser-light", 1)]), 3);
});

test("fusion de bout en bout: 3 Mk I donnent 1 Mk II, 3 Mk II donnent 1 Mk III", () => {
  const up1 = upgradeOf({ id: "laser-light", level: 1 });
  assert.equal(up1.level, 2);
  assert.equal(renamedForLevel("Laser léger Mk I", up1.level), "Laser léger Mk II");
  const up2 = upgradeOf({ id: "laser-light", level: 2 });
  assert.equal(renamedForLevel("Laser léger Mk II", up2.level), "Laser léger Mk III");
  assert.equal(renamedForLevel("Ma salle", 2), "Ma salle Mk II");
});
