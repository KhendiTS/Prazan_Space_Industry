/**
 * Catalogue d'objets « Salle »: moteurs, canons, générateurs (réacteurs), ponts et boucliers, chacun en 3 niveaux (Mk I, II, III), pour cinq classes de vaisseau.
 * Pure donnée + fonctions sans Foundry, pour pouvoir la tester et générer le compendium (voir tools/build-packs.mjs).
 *
 * Une « ligne » garde la même forme à tous les niveaux: améliorer une salle ne change que ses chiffres, jamais sa place dans la grille.
 */
export const SHIP_CLASSES = ["drone", "fighter", "frigate", "cruiser", "cargo"];
export const MAX_LEVEL = 3;
const ROMAN = ["", "I", "II", "III"];

/** Formes (cases [x, y]) */
const ONE = [[0, 0]];
const BAR = [[0, 0], [1, 0]];
const SQUARE = [[0, 0], [1, 0], [0, 1], [1, 1]];
const ELL = [[0, 0], [0, 1], [1, 1]];
const BIG_ELL = [[0, 0], [0, 1], [0, 2], [1, 2]];
const LINE3 = [[0, 0], [1, 0], [2, 0]];
const TEE = [[0, 0], [1, 0], [2, 0], [1, 1]];
const PLUS = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]];

const engine = (id, name, classes, shape, levels) => ({ id, kind: "engine", name, classes, shape, levels });
const reactor = (id, name, classes, shape, levels) => ({ id, kind: "reactor", name, classes, shape, levels });
const bridge = (id, name, classes, shape, levels) => ({ id, kind: "bridge", name, classes, shape, levels });
const shield = (id, name, classes, shape, levels) => ({ id, kind: "shield", name, classes, shape, levels });
const gun = (id, name, type, classes, shape, levels) => ({ id, kind: "weapon", name, type, classes, shape, levels });

/** Un niveau de moteur: [PV, énergie, évasion, déplacement en plus]. */
const eng = ([hp, power, evasion, speed]) => ({ hp, power, evasion, speed });
/** Un niveau de réacteur: [PV, énergie produite]. */
const gen = ([hp, output]) => ({ hp, output });
/** Un niveau de pont: [PV, bonus d'évasion du vaisseau quand le pont est en état]. */
const brg = ([hp, evasion]) => ({ hp, evasion });
/** Un niveau de générateur de bouclier: [PV, énergie, bouclier donné à chaque salle voisine]. */
const shd = ([hp, power, shield]) => ({ hp, power, shield });
/** Un niveau d'arme: [PV, énergie, dégâts, précision, portée, recharge]. */
const wpn = (type) => ([hp, power, damage, accuracy, range, cooldown]) => ({ hp, power, weapon: { type, damage, accuracy, range, cooldown } });
const laser = wpn("laser");
const missile = wpn("missile");
const torpedo = wpn("torpedo");

export const CATALOG = [
  // Moteurs: l'évasion aide à esquiver, le déplacement s'ajoute à la vitesse du vaisseau sur la carte (2 par moteur actif avant le catalogue).
  engine("engine-micro", "Micro-propulseur", ["drone"], ONE, [[2, 1, 6, 1], [2, 1, 9, 2], [3, 1, 12, 2]].map(eng)),
  engine("engine-fighter", "Moteur de chasse", ["fighter"], ONE, [[3, 1, 10, 2], [3, 1, 14, 3], [4, 2, 18, 4]].map(eng)),
  engine("engine-frigate", "Propulseur de frégate", ["frigate"], BAR, [[4, 1, 8, 2], [5, 1, 11, 3], [6, 2, 14, 3]].map(eng)),
  engine("engine-cruiser", "Tuyère de croiseur", ["cruiser"], BIG_ELL, [[6, 2, 5, 2], [8, 2, 7, 3], [10, 3, 9, 4]].map(eng)),
  engine("engine-cargo", "Réacteur de manœuvre cargo", ["cargo"], SQUARE, [[8, 2, 2, 2], [10, 2, 3, 3], [12, 3, 4, 3]].map(eng)),

  // Générateurs: produisent de l'énergie tant qu'ils sont en état ok (rien à allumer). Les gros vaisseaux ont plus de PV et de cases à protéger.
  reactor("reactor-micro", "Noyau compact", ["drone"], ONE, [[2, 2], [2, 3], [3, 4]].map(gen)),
  reactor("reactor-fighter", "Réacteur de chasse", ["fighter"], ONE, [[3, 3], [3, 4], [4, 5]].map(gen)),
  reactor("reactor-frigate", "Réacteur de frégate", ["frigate"], BAR, [[4, 5], [5, 6], [6, 8]].map(gen)),
  reactor("reactor-cruiser", "Cœur de croiseur", ["cruiser"], SQUARE, [[6, 7], [8, 9], [10, 11]].map(gen)),
  reactor("reactor-cargo", "Centrale de cargo", ["cargo"], LINE3, [[8, 6], [10, 8], [12, 10]].map(gen)),

  // Ponts: le rôle « Pont » permet de piloter (quelqu'un à bord). Le bonus d'évasion est celui d'une salle active (0 au niveau I).
  bridge("bridge-micro", "Module de pilotage", ["drone"], ONE, [[2, 0], [2, 2], [3, 4]].map(brg)),
  bridge("bridge-fighter", "Cockpit", ["fighter"], ONE, [[3, 0], [3, 3], [4, 5]].map(brg)),
  bridge("bridge-frigate", "Passerelle de frégate", ["frigate"], BAR, [[4, 0], [5, 2], [6, 4]].map(brg)),
  bridge("bridge-cruiser", "Pont de commandement", ["cruiser"], TEE, [[5, 0], [6, 1], [8, 2]].map(brg)),
  bridge("bridge-cargo", "Cabine de cargo", ["cargo"], BAR, [[5, 0], [6, 1], [8, 2]].map(brg)),

  // Boucliers: donnent du bouclier à chaque salle voisine par un côté (voir logic/adjacency.mjs). Plus la forme a de côtés, plus il protège de salles.
  shield("shield-micro", "Micro-bouclier", ["drone"], ONE, [[2, 1, 1], [3, 1, 1], [3, 1, 2]].map(shd)),
  shield("shield-fighter", "Bouclier de chasse", ["fighter"], ONE, [[3, 1, 1], [3, 1, 2], [4, 1, 2]].map(shd)),
  shield("shield-frigate", "Générateur de bouclier", ["frigate"], ELL, [[4, 1, 2], [5, 1, 2], [6, 2, 3]].map(shd)),
  shield("shield-cruiser", "Dôme de croiseur", ["cruiser"], PLUS, [[6, 2, 2], [7, 2, 3], [8, 3, 4]].map(shd)),
  shield("shield-cargo", "Écran de cargo", ["cargo"], SQUARE, [[6, 1, 1], [8, 2, 2], [10, 2, 3]].map(shd)),

  // Lasers: touchent toujours, +1 dégât par point d'énergie ajouté.
  gun("laser-light", "Laser léger", "laser", ["drone", "fighter", "cargo"], ONE, [[2, 1, 2, 0, 4, 0], [3, 1, 3, 5, 5, 0], [3, 1, 4, 10, 6, 0]].map(laser)),
  gun("laser-medium", "Canon laser", "laser", ["frigate", "cruiser"], BAR, [[4, 1, 3, 0, 8, 0], [5, 1, 4, 5, 9, 0], [6, 2, 5, 10, 10, 0]].map(laser)),
  gun("laser-heavy", "Laser lourd", "laser", ["cruiser", "cargo"], SQUARE, [[6, 2, 5, 0, 8, 0], [7, 2, 6, 5, 9, 0], [8, 3, 8, 10, 10, 0]].map(laser)),

  // Missiles: ignorent la moitié du bouclier, jet de tir, recharge de 1 tour.
  gun("missile-light", "Lance-missiles léger", "missile", ["drone", "fighter"], ONE, [[3, 1, 3, 0, 8, 1], [3, 1, 4, 5, 9, 1], [4, 1, 5, 10, 10, 1]].map(missile)),
  gun("missile-medium", "Lance-missiles", "missile", ["frigate", "cargo"], BAR, [[4, 1, 5, 0, 12, 1], [5, 1, 6, 5, 12, 1], [6, 2, 7, 10, 12, 1]].map(missile)),
  gun("missile-rack", "Rack de missiles", "missile", ["cruiser"], ELL, [[5, 2, 4, 5, 9, 1], [6, 2, 5, 10, 10, 1], [7, 2, 6, 15, 12, 1]].map(missile)),

  // Torpilles: lourdes, dégâts de zone, esquivables, longue recharge.
  gun("torpedo-medium", "Lance-torpilles", "torpedo", ["frigate", "cargo"], BAR, [[4, 1, 8, 0, 12, 3], [5, 2, 10, 0, 12, 3], [6, 2, 12, 5, 12, 2]].map(torpedo)),
  gun("torpedo-heavy", "Torpilleur lourd", "torpedo", ["cruiser"], SQUARE, [[6, 2, 10, 0, 10, 4], [7, 2, 12, 0, 12, 3], [8, 3, 15, 5, 14, 3]].map(torpedo))
];

const ROLE_OF = { engine: "engine", weapon: "weapon", reactor: "reactor", bridge: "bridge", shield: "shield" };

/** Chiffres comparés à l'amélioration, par genre de ligne (chemin dans levelSystem). */
const DIFF_ROWS = {
  engine: ["hp", "power", "evasion", "speed"],
  reactor: ["hp", "output"],
  bridge: ["hp", "evasion"],
  shield: ["hp", "power", "shield"],
  weapon: ["hp", "power", "damage", "accuracy", "range", "cooldown"]
};

export const lineOf = (id) => CATALOG.find((l) => l.id === id) ?? null;

export const levelName = (line, level) => `${line.name} Mk ${ROMAN[level]}`;

/** Nom d'une salle au niveau donné: son nom sans l'ancien « Mk … », suivi du nouveau. */
export const renamedForLevel = (name, level) => `${name.replace(/ Mk (I|II|III)$/, "")} Mk ${ROMAN[level]}`;

/** Champs `system` d'une salle du catalogue à un niveau donné (forme, rôle, chiffres, identité du catalogue). */
export function levelSystem(line, level) {
  const lv = line.levels[level - 1];
  const common = {
    role: ROLE_OF[line.kind],
    shape: line.shape.map(([x, y]) => ({ x, y })),
    hp: lv.hp, power: lv.power ?? 0,
    output: lv.output ?? 0, evasion: lv.evasion ?? 0, speed: lv.speed ?? 0,
    neighborEffect: line.kind === "shield" ? { enabled: true, stat: "shield", value: lv.shield } : { enabled: false, stat: "shield", value: 1 },
    catalog: { id: line.id, level }
  };
  if (line.kind === "weapon") common.weapon = { ...lv.weapon };
  return common;
}

/** Modification de `system` pour passer une salle au niveau suivant, ou null si elle est au maximum ou hors catalogue. */
export function upgradeOf(catalog) {
  const line = lineOf(catalog?.id);
  const level = catalog?.level ?? 1;
  if (!line || level >= line.levels.length) return null;
  const { shape, role, ...patch } = levelSystem(line, level + 1);
  return { line, level: level + 1, patch };
}

/** Écarts affichés pour une amélioration: liste de { key, from, to } sur les chiffres qui changent. */
export function upgradeDiff(line, level) {
  const a = levelSystem(line, level);
  const b = levelSystem(line, level + 1);
  const pick = (sys, key) => (key === "shield" ? sys.neighborEffect.value : ["damage", "accuracy", "range", "cooldown"].includes(key) ? sys.weapon[key] : sys[key]);
  const rows = DIFF_ROWS[line.kind].map((key) => [key, pick(a, key), pick(b, key)]);
  return rows.filter(([, from, to]) => from !== to).map(([key, from, to]) => ({ key, from, to }));
}

/** Tous les objets du catalogue à plat (une entrée par ligne et par niveau), pour le compendium. */
export function allItems() {
  return CATALOG.flatMap((line) => line.levels.map((_, i) => ({
    name: levelName(line, i + 1), line, level: i + 1, system: levelSystem(line, i + 1)
  })));
}
