import { neighborsOf } from "./grid.mjs";

/**
 * Effets de voisinage reçus par chaque placement.
 * Seules les sources au statut "ok" donnent leur effet; les effets se cumulent.
 */
export function neighborEffects(placements, rooms) {
  const result = Object.fromEntries(placements.map((pl) => [pl.id, []]));
  for (const source of placements) {
    const effect = rooms[source.roomId]?.neighborEffect;
    if (!effect || source.status !== "ok") continue;
    for (const id of neighborsOf(source.id, placements, rooms)) {
      result[id].push({ stat: effect.stat, value: effect.value, from: source.id });
    }
  }
  return result;
}
