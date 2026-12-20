/** Portée maximale (en cases de carte) entre deux vaisseaux pour passer à bord. */
export const BOARD_RANGE = 1;
/** Dégâts infligés en fin de tour par un abordeur à la salle où il se trouve. */
export const SABOTAGE_DAMAGE = 2;

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Vrai si la case est dans la grille et sur la coque (coque vide = rectangle plein). */
export function walkable(grid, x, y) {
  if (x < 0 || y < 0 || x >= grid.width || y >= grid.height) return false;
  return !grid.hull.length || grid.hull.some(([hx, hy]) => hx === x && hy === y);
}

/** Distances (4 directions) depuis `from` sur toutes les cases atteignables, sans traverser `blocked`. */
function distances(grid, from, blocked = []) {
  const block = new Set(blocked.map((c) => `${c.x},${c.y}`));
  const dist = new Map([[`${from.x},${from.y}`, 0]]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    const d = dist.get(`${cur.x},${cur.y}`);
    for (const [dx, dy] of DIRS) {
      const next = { x: cur.x + dx, y: cur.y + dy };
      const key = `${next.x},${next.y}`;
      if (dist.has(key) || block.has(key) || !walkable(grid, next.x, next.y)) continue;
      dist.set(key, d + 1);
      queue.push(next);
    }
  }
  return dist;
}

/** Cases où l'on peut finir son déplacement: au plus `budget` pas, sans traverser `blocked` ni s'arrêter dessus, sans la case de départ. */
export function reachableCells(grid, from, budget, blocked = []) {
  if (budget <= 0) return [];
  return [...distances(grid, from, blocked)]
    .filter(([, d]) => d > 0 && d <= budget)
    .map(([key]) => { const [x, y] = key.split(",").map(Number); return { x, y }; });
}

/** Icône Font Awesome du poste (rôle de la salle où se tient la personne). */
export const POST_ICONS = {
  weapon: "fa-crosshairs", shield: "fa-shield-halved", engine: "fa-rocket", reactor: "fa-bolt",
  bridge: "fa-tower-observation", workshop: "fa-wrench", drone: "fa-plane", other: "fa-door-open"
};

/** Longueur du plus court chemin, ou null si la case est inaccessible. */
export function pathLength(grid, from, to, blocked = []) {
  if (!walkable(grid, to.x, to.y) || blocked.some((c) => c.x === to.x && c.y === to.y)) return null;
  return distances(grid, from, blocked).get(`${to.x},${to.y}`) ?? null;
}

/** Case atteinte en avançant de `steps` cases vers la cible la plus proche (reste sur place sans cible). */
export function stepToward(grid, from, targets, steps, blocked = []) {
  const dist = distances(grid, from, blocked);
  let best = null;
  for (const t of targets) {
    const d = dist.get(`${t.x},${t.y}`);
    if (d !== undefined && (!best || d < best.d)) best = { t, d };
  }
  if (!best) return { ...from };
  // on remonte le chemin depuis la cible jusqu'à la case située à `steps` du départ
  let cell = best.t;
  let d = best.d;
  while (d > steps) {
    const prev = DIRS.map(([dx, dy]) => ({ x: cell.x + dx, y: cell.y + dy })).find((c) => dist.get(`${c.x},${c.y}`) === d - 1);
    cell = prev;
    d -= 1;
  }
  return cell;
}

/** Vrai si la case est dans la salle (reach 0) ou dans la salle ou juste à côté sans diagonale (reach 1). */
export function atPost(cell, roomCells, reach = 0) {
  return roomCells.some(([x, y]) => Math.abs(x - cell.x) + Math.abs(y - cell.y) <= reach);
}

/** Distance inconnue (pas de jetons sur la carte) = abordage permis. */
export function canBoard(distance) {
  return distance === null || distance <= BOARD_RANGE;
}

/** Première case libre du bord de la coque, ou null. */
export function entryCell(grid, occupied) {
  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      if (!walkable(grid, x, y) || occupied.some((c) => c.x === x && c.y === y)) continue;
      if (DIRS.some(([dx, dy]) => !walkable(grid, x + dx, y + dy))) return { x, y };
    }
  }
  return null;
}

/** Dégâts d'un abordeur sur une salle: à 0 PV elle tombe en panne (un feu en cours reste). */
export function sabotage({ hp, status }) {
  if (hp <= 0) return { hp: 0, status };
  const next = Math.max(0, hp - SABOTAGE_DAMAGE);
  return { hp: next, status: next === 0 && status === "ok" ? "panne" : status };
}
