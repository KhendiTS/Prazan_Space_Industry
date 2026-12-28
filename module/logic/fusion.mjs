/**
 * Fusion de salles: 3 salles du même objet du catalogue et du même niveau donnent 1 salle du niveau suivant.
 * Pure donnée, sans Foundry, pour pouvoir la tester.
 */
import { lineOf } from "./catalog.mjs";

export const FUSION_COUNT = 3;

/**
 * Les deux salles à consommer avec `room` pour la fusionner, ou null si c'est impossible.
 * `candidates`: salles disponibles `{ id, catalog: { id, level } }` (les salles déjà posées dans la grille n'en font pas partie).
 * Impossible si la salle est hors catalogue, au niveau maximum, ou s'il n'y a pas assez de salles identiques.
 */
export function fusionMates(room, candidates) {
  const { id, level } = room.catalog ?? {};
  const line = lineOf(id);
  if (!line || level >= line.levels.length) return null;
  const mates = candidates.filter((c) => c.id !== room.id && c.catalog?.id === id && c.catalog.level === level);
  return mates.length >= FUSION_COUNT - 1 ? mates.slice(0, FUSION_COUNT - 1) : null;
}

/** Nombre de salles identiques disponibles (celle-ci comprise), pour afficher « 2/3 ». */
export function fusionProgress(room, candidates) {
  const { id, level } = room.catalog ?? {};
  const same = candidates.filter((c) => c.id === room.id || (c.catalog?.id === id && c.catalog.level === level)).length;
  return Math.min(same, FUSION_COUNT);
}
