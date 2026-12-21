import { ENEMIES, ENEMY_KEYS, enemyActorData, rollLevels } from "./logic/enemies.mjs";

const room = (name, role, at, extra = {}) => ({ name, role, at, ...extra });
const gun = (name, at, type, damage, cooldown, accuracy = 0, range = 6) => room(name, "weapon", at, { power: 1, weapon: { type, damage, accuracy, cooldown, range }, hp: 4 });

const TOKEN_IMG = { player: "icons/svg/upgrade.svg", enemy: "icons/svg/downgrade.svg", drone: "icons/svg/target.svg" };

/** Vaisseaux prêts à l'emploi (le MJ peut les créer puis les modifier). Cases de salle en [x, y]. */
export const PREFABS = {
  starter: {
    name: "Prazan I", side: "player", evasion: 10, hull: 20, grid: { width: 6, height: 4 },
    rooms: [
      room("Pont", "bridge", { x: 2, y: 0 }, { hp: 4 }),
      room("Réacteur", "reactor", { x: 1, y: 1 }, { output: 8, hp: 5 }),
      room("Générateur de bouclier", "shield", { x: 2, y: 1 }, { power: 1, hp: 3, neighbor: { stat: "shield", value: 2 } }),
      room("Moteur", "engine", { x: 3, y: 1 }, { power: 1, evasion: 8, hp: 4 }),
      gun("Canon laser", { x: 0, y: 1 }, "laser", 3, 0, 0, 8),
      gun("Lance-torpilles", { x: 4, y: 1 }, "torpedo", 8, 3, 0, 12),
      gun("Lance-missiles", { x: 4, y: 2 }, "missile", 5, 1, 0, 12),
      room("Hangar à drone", "drone", { x: 5, y: 1 }, { power: 1, hp: 4 })
    ]
  },
  drone: {
    name: "Drone d'attaque", side: "player", evasion: 30, hull: 5, grid: { width: 2, height: 2 }, drone: true,
    rooms: [
      room("Noyau", "reactor", { x: 0, y: 0 }, { output: 2, hp: 2 }),
      gun("Laser léger", { x: 1, y: 0 }, "laser", 2, 0, 0, 4)
    ]
  },
  fighter: {
    name: "Chasseur pirate", side: "enemy", evasion: 25, hull: 10, grid: { width: 4, height: 3 },
    rooms: [
      room("Cockpit", "bridge", { x: 1, y: 0 }, { hp: 3 }),
      room("Réacteur", "reactor", { x: 1, y: 1 }, { output: 3, hp: 3 }),
      room("Moteur", "engine", { x: 2, y: 1 }, { power: 1, evasion: 10, hp: 3 }),
      gun("Laser de chasse", { x: 0, y: 1 }, "laser", 2, 0, 0, 5)
    ]
  },
  cruiser: {
    name: "Croiseur pirate", side: "enemy", evasion: 5, hull: 25, grid: { width: 6, height: 4 },
    rooms: [
      room("Pont", "bridge", { x: 2, y: 0 }, { hp: 5 }),
      room("Réacteur", "reactor", { x: 2, y: 1 }, { output: 6, hp: 6 }),
      room("Générateur de bouclier", "shield", { x: 3, y: 1 }, { power: 1, hp: 4, neighbor: { stat: "shield", value: 2 } }),
      gun("Lance-missiles avant", { x: 1, y: 1 }, "missile", 4, 1, 5, 9),
      gun("Laser arrière", { x: 4, y: 1 }, "laser", 3, 0, 0, 6),
      gun("Torpilleur", { x: 3, y: 2 }, "torpedo", 7, 3, 0, 10),
      room("Moteur", "engine", { x: 2, y: 2 }, { power: 1, evasion: 4, hp: 4 })
    ]
  }
};

/** Crée un acteur vaisseau, ses salles et leur placement. */
export async function createPrefab(key, { carrierId = "", random = false } = {}) {
  if (ENEMIES[key]) return createEnemy(key, { random });
  const prefab = PREFABS[key];
  if (!prefab) throw new Error(`Vaisseau prêt à l'emploi inconnu: ${key}`);
  const ship = await Actor.create({
    name: prefab.name, type: "ship", img: TOKEN_IMG[prefab.drone ? "drone" : prefab.side],
    prototypeToken: { actorLink: true, displayName: 50, disposition: prefab.side === "enemy" ? -1 : 1, texture: { src: TOKEN_IMG[prefab.drone ? "drone" : prefab.side] } },
    ownership: { default: prefab.side === "enemy" ? 2 : 3 },
    system: { side: prefab.side, evasion: prefab.evasion, drone: { isDrone: !!prefab.drone, carrier: prefab.drone ? carrierId : "", deployed: false }, hull: { value: prefab.hull, max: prefab.hull }, grid: prefab.grid }
  });
  const items = await ship.createEmbeddedDocuments("Item", prefab.rooms.map((r) => ({
    name: r.name, type: "room",
    system: {
      role: r.role, hp: r.hp ?? 4, power: r.power ?? 0, output: r.output ?? 0, evasion: r.evasion ?? 0,
      shape: [{ x: 0, y: 0 }],
      weapon: r.weapon ?? { type: "laser", damage: 3, accuracy: 0, cooldown: 0, range: 6 },
      neighborEffect: r.neighbor ? { enabled: true, ...r.neighbor } : { enabled: false }
    }
  })));
  // createEmbeddedDocuments ne garantit pas l'ordre: on associe par nom
  const placements = prefab.rooms.map((r) => {
    const item = items.find((i) => i.name === r.name);
    return {
    id: foundry.utils.randomID(), roomId: item.id, x: r.at.x, y: r.at.y,
    rotation: 0, status: "ok", powered: true, cooldown: 0, hp: item.system.hp
    };
  });
  await ship.update({ "system.placements": placements });
  return ship;
}

/** Ennemis construits avec les objets du catalogue (voir logic/enemies.mjs): liste pour le sélecteur du panneau. */
export const ENEMY_PREFABS = ENEMY_KEYS.map((key) => ({ key, name: ENEMIES[key].name, difficulty: ENEMIES[key].difficulty, shipClass: ENEMIES[key].class }));

/** Crée un vaisseau ennemi du catalogue, salles déjà placées. `random`: niveaux Mk tirés au sort selon la difficulté. */
export async function createEnemy(key, { random = false, flags = {} } = {}) {
  const { actor, items } = enemyActorData(key, () => foundry.utils.randomID(), random ? rollLevels(key) : {});
  const ship = await Actor.create({ ...actor, items, flags });
  // les salles gardent leur _id; si Foundry en avait donné d'autres, on rattache les placements dans l'ordre
  const ids = new Set(ship.items.map((i) => i.id));
  if (items.every((i) => ids.has(i._id))) return ship;
  const created = [...ship.items];
  await ship.update({ "system.placements": actor.system.placements.map((pl, i) => ({ ...pl, roomId: created[i].id })) });
  return ship;
}
