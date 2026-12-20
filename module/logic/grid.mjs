const key = ([x, y]) => `${x},${y}`;
const rowMajor = (a, b) => a[1] - b[1] || a[0] - b[0];

/** Rectangle `width` x `height` sous forme de liste de cases. */
export function rectShape(width, height) {
  const cells = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) cells.push([x, y]);
  return cells;
}

/** Décale la forme à l'origine (min x = min y = 0), retire les doublons, trie par lignes. */
export function normalizeShape(cells) {
  if (!cells.length) return [];
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  const seen = new Map(cells.map(([x, y]) => [key([x - minX, y - minY]), [x - minX, y - minY]]));
  return [...seen.values()].sort(rowMajor);
}

/** Tourne la forme par pas de 90° dans le sens horaire (0, 90, 180, 270) et la normalise. */
export function rotateShape(cells, rotation = 0) {
  let out = cells;
  for (let i = 0; i < (((rotation % 360) + 360) % 360) / 90; i++) out = out.map(([x, y]) => [-y, x]);
  return normalizeShape(out);
}

/** Cases occupées par une salle posée en `pos` ({x, y, rotation?}); la salle a `shape` ou `width`/`height`. */
export function cellsOf(pos, room) {
  const shape = room.shape ?? rectShape(room.width, room.height);
  return rotateShape(shape, pos.rotation ?? 0).map(([dx, dy]) => [pos.x + dx, pos.y + dy]);
}

/** Vérifie que la salle tient dans la grille et sa coque (`grid.hull`, vide = rectangle plein) sans chevaucher. */
export function canPlace(grid, placements, rooms, candidate, ignoreId) {
  const cells = cellsOf(candidate, rooms[candidate.roomId]);
  const hull = grid.hull?.length ? new Set(grid.hull.map(key)) : null;
  if (cells.some(([x, y]) => x < 0 || y < 0 || x >= grid.width || y >= grid.height || (hull && !hull.has(`${x},${y}`)))) {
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

/** Garde les cases de coque qui tiennent dans la grille. */
export function pruneHull(grid) {
  return (grid.hull ?? []).filter(([x, y]) => x < grid.width && y < grid.height);
}

/** Vrai si toutes les salles tiennent encore dans la nouvelle grille (coque élaguée comprise). */
export function canResize(newGrid, placements, rooms) {
  const hull = pruneHull(newGrid);
  if (newGrid.hull?.length && !hull.length) return false;
  return placements.every((pl) => canPlace({ ...newGrid, hull }, [], rooms, pl).ok);
}

/** Ajoute ou retire une case de la coque. Une coque vide vaut rectangle plein: on la matérialise d'abord. */
export function toggleHullCell(hull, grid, x, y) {
  const current = hull.length ? hull : rectShape(grid.width, grid.height);
  const has = current.some((c) => c[0] === x && c[1] === y);
  return (has ? current.filter((c) => !(c[0] === x && c[1] === y)) : [...current, [x, y]]).sort(rowMajor);
}

/**
 * Cherche la position valide la plus proche du candidat (même rotation), dans un rayon de 2 cases.
 * Renvoie le candidat ajusté, ou null si rien ne convient.
 */
export function findNearestFit(grid, placements, rooms, candidate, ignoreId, radius = 2) {
  const offsets = [];
  for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) offsets.push([dx, dy]);
  offsets.sort((a, b) => Math.abs(a[0]) + Math.abs(a[1]) - (Math.abs(b[0]) + Math.abs(b[1])) || a[1] - b[1] || a[0] - b[0]);
  for (const [dx, dy] of offsets) {
    const moved = { ...candidate, x: candidate.x + dx, y: candidate.y + dy };
    if (canPlace(grid, placements, rooms, moved, ignoreId).ok) return moved;
  }
  return null;
}
