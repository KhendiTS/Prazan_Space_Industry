/**
 * Rencontre de combat: difficulté, composition des ennemis, carte avec obstacles et règles des obstacles.
 * Logique pure (sans Foundry), testable: la même graine donne toujours la même carte et les mêmes ennemis.
 *
 * Positions en cases de la grille de la scène. Un obstacle est un rectangle { type, x, y, w, h } en cases.
 */
import { ENEMIES, ENEMY_KEYS } from "./enemies.mjs";

/**
 * Difficultés. `budgetPerShip`: points d'ennemis par vaisseau joueur (voir ENEMY_COST). `maxStars`: plus forte
 * difficulté (★) d'ennemi permise. `density`: part de la zone centrale couverte d'astéroïdes et d'épaves.
 */
export const DIFFICULTIES = {
  easy: { budgetPerShip: 3, maxStars: 2, density: 0.06 },
  normal: { budgetPerShip: 5, maxStars: 3, density: 0.09 },
  hard: { budgetPerShip: 7, maxStars: 4, density: 0.12 },
  deadly: { budgetPerShip: 10, maxStars: 4, density: 0.14 }
};
export const DIFFICULTY_KEYS = Object.keys(DIFFICULTIES);

/** Taille de la carte en cases. */
export const MAP_SIZES = {
  small: { cols: 16, rows: 10 },
  medium: { cols: 22, rows: 14 },
  large: { cols: 30, rows: 18 }
};
export const SIZE_KEYS = Object.keys(MAP_SIZES);

/** Points qu'un ennemi coûte dans le budget de la difficulté. */
export const ENEMY_COST = { "drone-swarm": 1, scout: 2, "armed-cargo": 3, assault: 4, "shield-frigate": 5, "torpedo-cruiser": 7 };

/** Largeur (en cases) de chaque zone de départ, libre d'obstacles. */
export const SPAWN_MARGIN = 3;

/** Nébuleuse: un vaisseau dedans ne peut être visé (ni tirer) qu'à cette distance au plus. */
export const NEBULA_SIGHT = 4;
/** Débris: chaque case de débris traversée coûte ce nombre de cases de déplacement en plus. */
export const DEBRIS_EXTRA_COST = 1;

/**
 * Effet de chaque type d'obstacle.
 * blocksMove: on ne le traverse pas et on ne s'y arrête pas. blocksFire: un tir dont la ligne le traverse est impossible.
 */
export const OBSTACLES = {
  asteroid: { blocksMove: true, blocksFire: true, shape: "ellipse" },
  wreck: { blocksMove: true, blocksFire: false, shape: "rect" },
  debris: { blocksMove: false, blocksFire: false, shape: "ellipse" },
  nebula: { blocksMove: false, blocksFire: false, shape: "rect" }
};
export const OBSTACLE_KEYS = Object.keys(OBSTACLES);

/** Générateur pseudo-aléatoire à graine (mulberry32): renvoie des nombres dans [0, 1). */
export function seededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Graine lisible (6 chiffres) pour le bouton « Regénérer ». */
export const randomSeed = (rng = Math.random) => Math.floor(rng() * 900000) + 100000;

const int = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

// --- Ennemis -----------------------------------------------------------------------------------

/** Budget d'ennemis: points par vaisseau joueur de la difficulté. */
export const budgetFor = (difficulty, playerCount) => DIFFICULTIES[difficulty].budgetPerShip * Math.max(1, playerCount);

/** Nombre maximal d'ennemis: un peu plus que les joueurs, jamais plus de 8 (lisibilité de la carte). */
export const maxEnemies = (playerCount) => Math.min(8, 2 + Math.max(1, playerCount));

/**
 * Choisit les ennemis de la rencontre (liste de clés, un ennemi peut revenir). On tire au sort parmi les ennemis
 * permis par la difficulté qui tiennent encore dans le budget, les plus gros étant plus probables.
 */
export function pickEnemies({ seed, difficulty, playerCount }) {
  const rng = seededRng(seed ^ 0x9e3779b9);
  const { maxStars } = DIFFICULTIES[difficulty];
  const allowed = ENEMY_KEYS.filter((k) => ENEMIES[k].difficulty <= maxStars);
  let left = budgetFor(difficulty, playerCount);
  const chosen = [];
  while (chosen.length < maxEnemies(playerCount)) {
    const fits = allowed.filter((k) => ENEMY_COST[k] <= left);
    if (!fits.length) break;
    const total = fits.reduce((sum, k) => sum + ENEMY_COST[k], 0);
    let r = rng() * total;
    const key = fits.find((k) => (r -= ENEMY_COST[k]) < 0) ?? fits.at(-1);
    chosen.push(key);
    left -= ENEMY_COST[key];
  }
  return chosen;
}

// --- Cases et obstacles ------------------------------------------------------------------------

export const cellKey = ({ x, y }) => `${x},${y}`;

/** Cases couvertes par un obstacle. */
export function cellsOfObstacle(o) {
  const cells = [];
  for (let dx = 0; dx < o.w; dx++) for (let dy = 0; dy < o.h; dy++) cells.push({ x: o.x + dx, y: o.y + dy });
  return cells;
}

/** Effets cumulés des obstacles sur une case. */
export function effectsAt(cell, obstacles) {
  const fx = { blocksMove: false, blocksFire: false, debris: false, nebula: false };
  for (const o of obstacles) {
    if (cell.x < o.x || cell.x >= o.x + o.w || cell.y < o.y || cell.y >= o.y + o.h) continue;
    if (OBSTACLES[o.type].blocksMove) fx.blocksMove = true;
    if (OBSTACLES[o.type].blocksFire) fx.blocksFire = true;
    if (o.type === "debris") fx.debris = true;
    if (o.type === "nebula") fx.nebula = true;
  }
  return fx;
}

/**
 * Cases traversées en ligne droite de `a` (exclue) à `b` (incluse). Le tracé ne dépend pas du sens
 * (de A vers B ou de B vers A passe par les mêmes cases), et compte autant de cases que la distance.
 */
export function lineCells(a, b) {
  const swap = a.x > b.x || (a.x === b.x && a.y > b.y);
  const [p, q] = swap ? [b, a] : [a, b];
  const n = Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y));
  const cells = [];
  for (let i = 0; i <= n; i++) {
    cells.push({ x: Math.round(p.x + ((q.x - p.x) * i) / n || p.x), y: Math.round(p.y + ((q.y - p.y) * i) / n || p.y) });
  }
  const ordered = swap ? cells.reverse() : cells;
  return ordered.slice(1);
}

/** Déplacement d'une case à une autre: bloqué par un obstacle plein, sinon coût en cases (débris = +1 par case). */
export function moveCost({ from, to, obstacles }) {
  let cost = 0;
  for (const cell of lineCells(from, to)) {
    const fx = effectsAt(cell, obstacles);
    if (fx.blocksMove) return { blocked: true, cost: Infinity };
    cost += 1 + (fx.debris ? DEBRIS_EXTRA_COST : 0);
  }
  return { blocked: false, cost };
}

/**
 * Un tir est-il empêché par la carte? Renvoie null (libre), "wall" (un astéroïde est sur la ligne de tir)
 * ou "nebula" (tireur ou cible dans une nébuleuse, à plus de NEBULA_SIGHT cases).
 */
export function fireBlock({ from, to, distance, obstacles }) {
  const line = lineCells(from, to);
  if (line.slice(0, -1).some((c) => effectsAt(c, obstacles).blocksFire)) return "wall";
  const foggy = effectsAt(from, obstacles).nebula || effectsAt(to, obstacles).nebula;
  if (foggy && distance > NEBULA_SIGHT) return "nebula";
  return null;
}

// --- Génération de la carte --------------------------------------------------------------------

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Vrai s'il existe un chemin (8 directions) sans obstacle plein entre les deux zones de départ. */
export function hasPath({ cols, rows, obstacles }) {
  const blocked = new Set(obstacles.filter((o) => OBSTACLES[o.type].blocksMove).flatMap(cellsOfObstacle).map(cellKey));
  const seen = new Set();
  const queue = [];
  for (let y = 0; y < rows; y++) { queue.push({ x: 0, y }); seen.add(cellKey({ x: 0, y })); }
  while (queue.length) {
    const c = queue.shift();
    if (c.x === cols - 1) return true;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const n = { x: c.x + dx, y: c.y + dy };
      if (n.x < 0 || n.y < 0 || n.x >= cols || n.y >= rows || blocked.has(cellKey(n)) || seen.has(cellKey(n))) continue;
      seen.add(cellKey(n));
      queue.push(n);
    }
  }
  return false;
}

function tryGenerate({ cols, rows, density }, rng) {
  const obstacles = [];
  const x0 = SPAWN_MARGIN + 1;
  const x1 = cols - SPAWN_MARGIN - 1; // exclu
  const area = (x1 - x0) * rows;
  const place = (type, w, h, { avoid = true } = {}) => {
    for (let attempt = 0; attempt < 30; attempt++) {
      const o = { type, x: int(rng, x0, x1 - w), y: int(rng, 0, rows - h), w, h };
      // une case de marge entre deux obstacles pleins; les nébuleuses peuvent en recouvrir d'autres
      const padded = { ...o, x: o.x - 1, y: o.y - 1, w: w + 2, h: h + 2 };
      if (avoid && obstacles.some((p) => p.type !== "nebula" && overlaps(padded, p))) continue;
      obstacles.push(o);
      return o;
    }
    return null;
  };

  const nebulae = cols >= 30 ? 2 : cols >= 22 ? int(rng, 1, 2) : 1;
  for (let i = 0; i < nebulae; i++) place("nebula", int(rng, 3, 5), int(rng, 3, Math.min(5, rows - 2)), { avoid: false });

  let covered = 0;
  const target = Math.round(area * density);
  while (covered < target) {
    const roll = rng();
    const [w, h] = roll < 0.6 ? [1, 1] : roll < 0.85 ? (rng() < 0.5 ? [2, 1] : [1, 2]) : [2, 2];
    const o = place("asteroid", w, h);
    if (!o) break;
    covered += w * h;
  }
  const wrecks = cols >= 22 ? int(rng, 1, 2) : 1;
  for (let i = 0; i < wrecks; i++) {
    const [w, h] = pick(rng, [[3, 1], [1, 3], [2, 1], [1, 2]]);
    place("wreck", w, h);
  }
  const patches = cols >= 22 ? int(rng, 2, 4) : 2;
  for (let i = 0; i < patches; i++) place("debris", ...pick(rng, [[2, 2], [3, 2], [2, 3]]));
  return obstacles;
}

/**
 * Carte de combat: taille et obstacles, avec un passage libre d'un camp à l'autre. Même graine, même carte.
 * Les zones de départ (SPAWN_MARGIN cases de chaque côté) ne contiennent jamais d'obstacle.
 */
export function generateMap({ seed, size, difficulty }) {
  const { cols, rows } = MAP_SIZES[size];
  const { density } = DIFFICULTIES[difficulty];
  const rng = seededRng(seed);
  let obstacles = [];
  for (let attempt = 0; attempt < 20; attempt++) {
    obstacles = tryGenerate({ cols, rows, density }, rng);
    if (hasPath({ cols, rows, obstacles })) break;
    obstacles = [];
  }
  return { seed, size, difficulty, cols, rows, obstacles };
}

/** Cases de départ d'un camp (`count` vaisseaux), réparties sur la hauteur; les joueurs à gauche, les ennemis à droite. */
export function spawnCells({ cols, rows, side, count }) {
  const taken = new Set();
  const cells = [];
  for (let i = 0; i < count; i++) {
    const y = Math.min(rows - 1, Math.max(0, Math.round(((i + 0.5) * rows) / count - 0.5)));
    let depth = 1;
    let cell;
    do {
      cell = { x: side === "enemy" ? cols - 1 - depth : depth, y };
      depth++;
    } while (taken.has(cellKey(cell)) && depth <= SPAWN_MARGIN);
    taken.add(cellKey(cell));
    cells.push(cell);
  }
  return cells;
}
