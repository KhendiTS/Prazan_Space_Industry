/** Une salle est active si elle est en état ok et allumée (ou si elle ne consomme rien). */
export function isActive(placement, room) {
  return placement.status === "ok" && (room.power === 0 || placement.powered);
}

/** Énergie produite par les réacteurs en état ok. */
export function availablePower(placements, rooms) {
  return placements.filter((pl) => pl.status === "ok").reduce((sum, pl) => sum + rooms[pl.roomId].output, 0);
}

/** Énergie consommée par les salles actives. */
export function usedPower(placements, rooms) {
  return placements.filter((pl) => isActive(pl, rooms[pl.roomId])).reduce((sum, pl) => sum + rooms[pl.roomId].power, 0);
}

/** Vrai si allumer cette salle ne dépasse pas l'énergie disponible. */
export function canPowerOn(placements, rooms, placementId) {
  const pl = placements.find((p) => p.id === placementId);
  return usedPower(placements, rooms) + rooms[pl.roomId].power <= availablePower(placements, rooms);
}

/** Évasion du vaisseau: base plus les salles actives. */
export function shipEvasion(base, placements, rooms) {
  return base + placements.filter((pl) => isActive(pl, rooms[pl.roomId])).reduce((sum, pl) => sum + rooms[pl.roomId].evasion, 0);
}
