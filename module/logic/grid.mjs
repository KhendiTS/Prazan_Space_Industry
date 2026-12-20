/** Cases occupées par une salle posée en `pos`. */
export function cellsOf(pos, room) {
  const cells = [];
  for (let dy = 0; dy < room.height; dy++) {
    for (let dx = 0; dx < room.width; dx++) cells.push([pos.x + dx, pos.y + dy]);
  }
  return cells;
}

const key = ([x, y]) => `${x},${y}`;

/** Vérifie qu'une salle tient dans la grille sans chevaucher les autres. */
export function canPlace(grid, placements, rooms, candidate, ignoreId) {
  const cells = cellsOf(candidate, rooms[candidate.roomId]);
  if (cells.some(([x, y]) => x < 0 || y < 0 || x >= grid.width || y >= grid.height)) {
    return { ok: false, reason: "bounds" };
  }
  const taken = new Set();
  for (const pl of placements) {
    if (pl.id === ignoreId) continue;
    cellsOf(pl, rooms[pl.roomId]).forEach((c) => taken.add(key(c)));
  }
  if (cells.some((c) => taken.has(key(c)))) return { ok: false, reason: "overlap" };
  return { ok: true };
}

/** Ids des placements qui touchent `placementId` par un côté (pas en diagonale). */
export function neighborsOf(placementId, placements, rooms) {
  const self = placements.find((pl) => pl.id === placementId);
  if (!self) return [];
  const mine = cellsOf(self, rooms[self.roomId]);
  return placements
    .filter((other) => other.id !== placementId)
    .filter((other) => {
      const theirs = cellsOf(other, rooms[other.roomId]);
      return mine.some(([ax, ay]) => theirs.some(([bx, by]) => Math.abs(ax - bx) + Math.abs(ay - by) === 1));
    })
    .map((other) => other.id);
}

/** Retire les placements dont la salle n'existe plus. */
export function pruneOrphans(placements, itemIds) {
  return placements.filter((pl) => itemIds.includes(pl.roomId));
}

/** Vrai si toutes les salles tiennent encore dans la nouvelle grille. */
export function canResize(newGrid, placements, rooms) {
  return placements.every(
    (pl) => canPlace(newGrid, [], rooms, pl).ok
  );
}
