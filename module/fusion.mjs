import { renamedForLevel, upgradeOf } from "./logic/catalog.mjs";
import { fusionMates } from "./logic/fusion.mjs";

/**
 * Salles qui comptent pour une fusion: celles du même vaisseau (ou du même monde si la salle n'est pas sur un vaisseau)
 * qui ne sont pas posées dans la grille. Pour fusionner une salle posée, on la retire d'abord de la grille.
 */
export function availableRooms(room) {
  const parent = room.parent;
  const items = parent ? parent.items : game.items;
  const placed = parent?.type === "ship" ? new Set(parent.system.placements.map((p) => p.roomId)) : new Set();
  return items.filter((i) => i.type === "room" && (!placed.has(i.id) || i.id === room.id)).map((i) => ({ id: i.id, catalog: i.system.catalog }));
}

/** Les 2 salles à consommer, ou null (voir logic/fusion.mjs). Une salle posée dans la grille ne fusionne pas. */
export function fusionFor(room) {
  const parent = room.parent;
  if (parent?.type === "ship" && parent.system.placements.some((p) => p.roomId === room.id)) return null;
  return fusionMates({ id: room.id, catalog: room.system.catalog }, availableRooms(room));
}

/** Fusionne `room` avec 2 salles identiques: la salle monte d'un niveau, les 2 autres sont supprimées. Renvoie true si fait. */
export async function fuseRooms(room) {
  const mates = fusionFor(room);
  const next = upgradeOf(room.system.catalog);
  if (!mates || !next) {
    ui.notifications.warn(game.i18n.localize("PRAZAN.FusionImpossible"));
    return false;
  }
  await room.update({ name: renamedForLevel(room.name, next.level), system: next.patch });
  const collection = room.parent?.items ?? game.items;
  for (const m of mates) await collection.get(m.id)?.delete();
  ui.notifications.info(game.i18n.format("PRAZAN.FusionDone", { name: room.name, level: next.level }));
  return true;
}
