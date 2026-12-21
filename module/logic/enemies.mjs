/**
 * Vaisseaux ennemis construits avec les objets du catalogue (module/logic/catalog.mjs).
 * Pure donnée + fonctions sans Foundry: testables, et réutilisées par le panneau de combat (module/prefabs.mjs)
 * et par le générateur du compendium d'acteurs (tools/build-packs.mjs).
 *
 * Chaque ennemi est dessiné en ASCII: `.` = vide (hors de la coque), `#` = case de coque libre (couloir),
 * une lettre = une salle de la légende `rooms` ([ligne du catalogue, niveau Mk]). La forme et la rotation
 * de chaque salle sont retrouvées depuis les cases de sa lettre (voir `layoutOf`).
 */
import { lineOf, levelName, levelSystem } from "./catalog.mjs";
import { cellsOf } from "./grid.mjs";
import { moveBudgetFrom } from "./map.mjs";
import { availablePower, usedPower } from "./power.mjs";

export const ENEMY_KEYS = ["drone-swarm", "scout", "armed-cargo", "assault", "shield-frigate", "torpedo-cruiser"];

export const ENEMIES = {
  "drone-swarm": {
    name: "Drone d'essaim", class: "drone", difficulty: 1, evasion: 25, speed: 4, hull: 4,
    rooms: { B: ["bridge-micro", 1], R: ["reactor-micro", 1], E: ["engine-micro", 1], L: ["laser-light", 1] },
    map: ["BR", "EL"]
  },
  scout: {
    name: "Chasseur éclaireur", class: "fighter", difficulty: 1, evasion: 20, speed: 6, hull: 8,
    rooms: { B: ["bridge-fighter", 1], R: ["reactor-fighter", 1], E: ["engine-fighter", 1], L: ["laser-light", 2] },
    map: [".##.", "LRBE", ".##."]
  },
  "armed-cargo": {
    name: "Cargo armé", class: "cargo", difficulty: 2, evasion: 0, speed: 2, hull: 22,
    rooms: {
      B: ["bridge-cargo", 1], R: ["reactor-cargo", 1], E: ["engine-cargo", 1], S: ["shield-cargo", 2],
      M: ["missile-medium", 1], L: ["laser-light", 1]
    },
    map: [".#BB#..", "EERRRMM", "EESSL#.", "..SS#.."]
  },
  assault: {
    name: "Chasseur d'assaut", class: "fighter", difficulty: 3, evasion: 12, speed: 5, hull: 12,
    rooms: {
      B: ["bridge-fighter", 2], R: ["reactor-fighter", 2], E: ["engine-fighter", 2], S: ["shield-fighter", 2],
      L: ["laser-light", 2], M: ["missile-light", 2]
    },
    map: ["MS#.", "LRBE", ".#.."]
  },
  "shield-frigate": {
    name: "Frégate de bouclier", class: "frigate", difficulty: 3, evasion: 5, speed: 3, hull: 18,
    rooms: {
      B: ["bridge-frigate", 2], R: ["reactor-frigate", 2], E: ["engine-frigate", 2], S: ["shield-frigate", 2], T: ["shield-frigate", 2],
      L: ["laser-medium", 2], M: ["missile-medium", 2]
    },
    map: [".BB#LL", "EERRS#", ".TT#SS", "..T#MM"]
  },
  "torpedo-cruiser": {
    name: "Croiseur lourd torpilleur", class: "cruiser", difficulty: 4, evasion: 0, speed: 2, hull: 28,
    rooms: {
      B: ["bridge-cruiser", 2], R: ["reactor-cruiser", 3], E: ["engine-cruiser", 1], S: ["shield-cruiser", 1],
      T: ["torpedo-heavy", 3], K: ["missile-rack", 2], L: ["laser-medium", 1]
    },
    map: ["...#S#B.", "ERRSSSBB", "ERR#S#B.", "EE#TTKLL", "...TTKK."]
  }
};

const key = ([x, y]) => `${x},${y}`;

/** Lit le dessin ASCII: taille de la grille, cases de coque et cases de chaque lettre de salle. */
export function parseMap(map) {
  const hull = [];
  const letters = {};
  map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === ".") return;
    hull.push([x, y]);
    if (ch !== "#") (letters[ch] ??= []).push([x, y]);
  }));
  return { width: Math.max(...map.map((r) => r.length)), height: map.length, hull, letters };
}

/** Retrouve la rotation et le coin (x, y) qui posent la forme sur exactement ces cases; null si impossible. */
export function fitShape(shape, cells) {
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  const wanted = new Set(cells.map(key));
  for (const rotation of [0, 90, 180, 270]) {
    const got = cellsOf({ x: minX, y: minY, rotation }, { shape });
    if (got.length === cells.length && got.every((c) => wanted.has(key(c)))) return { x: minX, y: minY, rotation };
  }
  return null;
}

/** Ennemi complet: grille, coque et salles (objet du catalogue, système, position, rotation). */
export function layoutOf(enemyKey) {
  const def = ENEMIES[enemyKey];
  if (!def) throw new Error(`Ennemi inconnu: ${enemyKey}`);
  const { width, height, hull, letters } = parseMap(def.map);
  const unknown = Object.keys(letters).filter((l) => !def.rooms[l]);
  if (unknown.length) throw new Error(`${enemyKey}: lettres sans salle (${unknown.join(", ")})`);
  const rooms = Object.entries(def.rooms).map(([letter, [lineId, level]]) => {
    const line = lineOf(lineId);
    if (!line) throw new Error(`${enemyKey}: objet inconnu ${lineId}`);
    const fit = letters[letter] && fitShape(line.shape, letters[letter]);
    if (!fit) throw new Error(`${enemyKey}: la salle ${letter} (${lineId}) ne tient pas sur ses cases`);
    return { letter, line, level, name: levelName(line, level), system: levelSystem(line, level), at: { x: fit.x, y: fit.y }, rotation: fit.rotation };
  });
  return { ...def, key: enemyKey, grid: { width, height, hull }, roomList: rooms };
}

/** Définitions de salles au format de la logique pure (comme ShipData#roomDefs). */
const defOf = (r) => ({
  shape: r.line.shape, power: r.system.power, output: r.system.output, evasion: r.system.evasion, speed: r.system.speed,
  weapon: r.system.weapon, role: r.system.role, hp: r.system.hp,
  neighborEffect: r.system.neighborEffect.enabled ? { stat: r.system.neighborEffect.stat, value: r.system.neighborEffect.value } : null
});

/** Chiffres de jeu d'un ennemi, pour la doc et les tests (énergie, évasion, déplacement, puissance de feu). */
export function statsOf(enemyKey) {
  const e = layoutOf(enemyKey);
  const rooms = Object.fromEntries(e.roomList.map((r) => [r.letter, defOf(r)]));
  const placements = e.roomList.map((r) => ({ id: r.letter, roomId: r.letter, x: r.at.x, y: r.at.y, rotation: r.rotation, status: "ok", powered: true, cooldown: 0, energy: 0 }));
  const bridges = e.roomList.filter((r) => r.system.role === "bridge");
  const engines = e.roomList.filter((r) => r.system.role === "engine");
  const weapons = e.roomList.filter((r) => r.system.role === "weapon");
  return {
    energy: { available: availablePower(placements, rooms), used: usedPower(placements, rooms) },
    evasion: e.evasion + e.roomList.reduce((sum, r) => sum + (r.system.role === "engine" || r.system.role === "bridge" ? r.system.evasion : 0), 0),
    move: moveBudgetFrom(e.speed, engines.map((r) => r.system.speed)),
    // dégâts par tour si toutes les armes tirent à chaque occasion (recharge comprise), sans bouclier ni jet
    firepower: weapons.reduce((sum, r) => sum + r.system.weapon.damage / (r.system.weapon.cooldown + 1), 0),
    maxRange: Math.max(...weapons.map((r) => r.system.weapon.range)),
    minRange: Math.min(...weapons.map((r) => r.system.weapon.range)),
    weapons: weapons.map((r) => ({ name: r.name, type: r.system.weapon.type, damage: r.system.weapon.damage, range: r.system.weapon.range })),
    bridges: bridges.length, engines: engines.length,
    shields: e.roomList.filter((r) => r.system.role === "shield").length,
    rooms: e.roomList.length, roomHp: e.roomList.reduce((sum, r) => sum + r.system.hp, 0)
  };
}

const TOKEN_IMG = "icons/svg/downgrade.svg";

/**
 * Données Foundry d'un ennemi: acteur, objets « Salle » (avec leur _id) et placements dans la grille.
 * `newId` fournit les identifiants (aléatoires en jeu, stables pour le compendium).
 */
export function enemyActorData(enemyKey, newId) {
  const e = layoutOf(enemyKey);
  const items = e.roomList.map((r) => ({ _id: newId(`item:${enemyKey}:${r.letter}`), name: r.name, type: "room", system: r.system, letter: r.letter }));
  const placements = e.roomList.map((r, i) => ({
    id: newId(`placement:${enemyKey}:${r.letter}`), roomId: items[i]._id, x: r.at.x, y: r.at.y, rotation: r.rotation,
    status: "ok", powered: true, cooldown: 0, energy: 0, hp: r.system.hp
  }));
  return {
    actor: {
      name: e.name, type: "ship", img: TOKEN_IMG,
      prototypeToken: { actorLink: true, displayName: 50, disposition: -1, texture: { src: TOKEN_IMG } },
      ownership: { default: 2 },
      system: {
        side: "enemy", evasion: e.evasion, speed: e.speed, hull: { value: e.hull, max: e.hull },
        grid: { width: e.grid.width, height: e.grid.height, hull: e.grid.hull.map(([x, y]) => ({ x, y })) },
        placements
      }
    },
    items: items.map(({ letter, ...item }) => item)
  };
}
