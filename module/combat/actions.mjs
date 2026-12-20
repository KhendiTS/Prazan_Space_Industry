import { applyDamage, boostedRoll, burnTurn, damageOf, ENGINEER_ACTIONS, extinguish, fireChance, outcomeOf, repairRoom, shotScore } from "../logic/combat.mjs";
import { buildShipView } from "../sheets/ship-view.mjs";
import { canToggleDrone, isTargetable } from "../logic/drone.mjs";
import { distanceBetween, setDroneToken, weaponInRange } from "./map.mjs";
import { crewTurn, isAtPost, resolveBoard, resolveCrewMove, resolveRepel } from "./crew.mjs";

const SOCKET = "system.prazan";
const copy = (pl) => ({ ...pl });
const t = (key, data) => game.i18n.format(key, data);

export const DEFAULT_SKILL = 40;

async function d100() {
  return (await new Roll("1d100").evaluate()).total;
}

/** Résout un tir (à exécuter côté MJ). Renvoie le résultat, ou null si le tir n'est pas permis. */
export async function resolveFire({ attackerId, placementId, targetId, targetPlacementId, shooterId }) {
  const attacker = game.actors.get(attackerId);
  const target = game.actors.get(targetId);
  if (!attacker || !target || attacker.system.hull.value <= 0 || !shipTargetable(target)) return null;
  if (attacker.system.drone.isDrone && !attacker.system.drone.deployed) return null;
  const aView = buildShipView(attacker);
  const weaponRoom = aView.rooms.find((r) => r.id === placementId);
  if (!weaponRoom?.ready) return null;
  // le tireur doit être dans la salle de l'arme (un drone se pilote à distance, l'ennemi automatique n'a pas de tireur)
  if (shooterId && !attacker.system.drone.isDrone && !isAtPost(attacker, shooterId, placementId, 0)) {
    ui.notifications.warn(t("PRAZAN.NotAtPost", { room: weaponRoom.name }));
    return null;
  }

  if (!weaponInRange(distanceBetween(attacker, target), weaponRoom.weapon.range)) {
    ui.notifications.warn(t("PRAZAN.OutOfRange"));
    return null;
  }
  const tView = buildShipView(target);
  const targetRoom = tView.rooms.find((r) => r.id === targetPlacementId);
  if (!targetRoom) return null;

  const skill = game.actors.get(shooterId)?.system.skills?.gunnery ?? DEFAULT_SKILL;
  const score = shotScore({ skill, accuracy: weaponRoom.weapon.accuracy, evasion: tView.evasion });
  const rawRoll = await d100();
  const boosted = attacker.system.boost.aim;
  const roll = boosted ? boostedRoll(rawRoll, -10) : rawRoll;
  const outcome = outcomeOf(roll, score);
  const damage = damageOf(outcome, weaponRoom.weapon.damage);
  const result = { roll, rawRoll, boosted, score, outcome, damage, absorbed: 0, hpLost: 0, overflow: 0, broken: false, fire: false };

  const targetPlacements = target.system.placements.map(copy);
  const tp = targetPlacements.find((p) => p.id === targetPlacementId);
  if (damage > 0) {
    const dmg = applyDamage({ hp: tp.hp, shield: targetRoom.shield }, damage);
    Object.assign(result, { absorbed: dmg.absorbed, hpLost: dmg.hpLost, overflow: dmg.overflow, broken: dmg.broken });
    tp.hp = dmg.hp;
    if (dmg.broken && tp.status === "ok") tp.status = "panne";
    const chance = fireChance(outcome);
    if (chance && (await d100()) <= chance && tp.status !== "feu") {
      tp.status = "feu";
      result.fire = true;
    }
  }
  const hull = Math.max(0, target.system.hull.value - result.overflow);
  await target.update({ "system.placements": targetPlacements, "system.hull.value": hull });

  const attackerPlacements = attacker.system.placements.map(copy);
  // la recharge baisse en fin de tour: cooldown + 1 pour que « 0 » veuille dire « tire à chaque tour »
  attackerPlacements.find((p) => p.id === placementId).cooldown = weaponRoom.weapon.cooldown + 1;
  await attacker.update({ "system.placements": attackerPlacements, ...(boosted ? { "system.boost.aim": false } : {}) });

  await postFireMessage({ attacker, target, weaponRoom, targetRoom, result, hull });
  return result;
}

async function postFireMessage({ attacker, target, weaponRoom, targetRoom, result, hull }) {
  const outcome = t(`PRAZAN.Outcome.${result.outcome}`);
  const lines = [
    `<strong>${attacker.name}</strong> → <strong>${target.name}</strong> (${targetRoom.name})`,
    `${weaponRoom.name}: d100 = ${result.boosted ? `${result.rawRoll} -10 = ` : ""}<strong>${result.roll}</strong> / ${result.score} — <strong>${outcome}</strong>`
  ];
  if (result.damage) {
    lines.push(t("PRAZAN.Chat.Damage", { damage: result.damage, absorbed: result.absorbed, lost: result.hpLost }));
    if (result.broken) lines.push(`⚠ ${targetRoom.name}: ${t("PRAZAN.Status.panne")}`);
    if (result.fire) lines.push(`🔥 ${targetRoom.name}: ${t("PRAZAN.Status.feu")}`);
    if (result.overflow) lines.push(t("PRAZAN.Chat.Hull", { damage: result.overflow, hull }));
  }
  if (hull <= 0) lines.push(`💥 ${t("PRAZAN.Chat.Destroyed", { name: target.name })}`);
  await ChatMessage.create({ content: lines.join("<br>"), speaker: { alias: attacker.name } });
}

/** Action de l'ingénieur (2 par tour): réparer, éteindre un feu, ou accorder un bonus (à exécuter côté MJ). */
export async function resolveEngineer({ shipId, kind, placementId, engineerId }) {
  const ship = game.actors.get(shipId);
  if (!ship || ship.system.hull.value <= 0 || ship.system.actions.engineer >= ENGINEER_ACTIONS) return null;
  const skill = game.actors.get(engineerId)?.system.skills?.engineering ?? DEFAULT_SKILL;
  // l'ingénieur doit être à bord; pour réparer ou éteindre, dans la salle ou juste à côté
  if (engineerId && !ship.system.drone.isDrone) {
    const aboard = !!ship.system.crew.find((c) => c.actorId === engineerId);
    const near = placementId ? isAtPost(ship, engineerId, placementId, 1) : aboard;
    if (!near) {
      ui.notifications.warn(t("PRAZAN.EngineerNotNear"));
      return null;
    }
  }
  const update = { "system.actions.engineer": ship.system.actions.engineer + 1 };
  const lines = [];

  if (kind === "boostAim" || kind === "boostEvasion") {
    const key = kind === "boostAim" ? "aim" : "evasion";
    update[`system.boost.${key}`] = true;
    lines.push(t(`PRAZAN.Chat.Boost.${key}`, { name: ship.name }));
  } else {
    const placements = ship.system.placements.map(copy);
    const pl = placements.find((p) => p.id === placementId);
    const room = buildShipView(ship).rooms.find((r) => r.id === placementId);
    if (!pl || !room) return null;
    const roll = await d100();
    const outcome = outcomeOf(roll, skill);
    if (kind === "repair") Object.assign(pl, repairRoom(pl, room.maxHp, outcome));
    else Object.assign(pl, extinguish(pl, outcome));
    update["system.placements"] = placements;
    lines.push(`<strong>${ship.name}</strong>: ${t(`PRAZAN.Chat.${kind}`, { room: room.name })}`,
      `d100 = <strong>${roll}</strong> / ${skill} — <strong>${t(`PRAZAN.Outcome.${outcome}`)}</strong> (${room.name}: ${pl.hp}/${room.maxHp}, ${t(`PRAZAN.Status.${pl.status}`)})`);
  }
  await ship.update(update);
  await ChatMessage.create({ content: lines.join("<br>"), speaker: { alias: ship.name } });
  return true;
}

export const shipTargetable = (ship) => isTargetable({ hull: ship.system.hull.value, isDrone: ship.system.drone.isDrone, deployed: ship.system.drone.deployed });

/** Lance ou rappelle un drone depuis le hangar de son porteur (à exécuter côté MJ). */
export async function resolveDrone({ shipId, droneId, deploy }) {
  const carrier = game.actors.get(shipId);
  const drone = game.actors.get(droneId);
  if (!carrier || !drone || drone.system.drone.carrier !== carrier.id) return null;
  const hangar = buildShipView(carrier).rooms.find((r) => r.role === "drone");
  if (!canToggleDrone({ hangarActive: !!hangar?.active, carrierHull: carrier.system.hull.value })) {
    ui.notifications.warn(t("PRAZAN.NoHangar"));
    return null;
  }
  await drone.update({ "system.drone.deployed": deploy });
  await setDroneToken(drone, carrier, deploy);
  await ChatMessage.create({ content: t(deploy ? "PRAZAN.Chat.Launch" : "PRAZAN.Chat.Recall", { carrier: carrier.name, drone: drone.name }), speaker: { alias: carrier.name } });
  return true;
}

const HANDLERS = { fire: resolveFire, engineer: resolveEngineer, drone: resolveDrone, crewMove: resolveCrewMove, board: resolveBoard, repel: resolveRepel };
// quel acteur un joueur doit posséder pour demander chaque action
const OWNED = { fire: (p) => p.attackerId, engineer: (p) => p.shipId, drone: (p) => p.shipId, crewMove: (p) => p.actorId, board: (p) => p.actorId, repel: (p) => p.actorId };

/** Demande une action: le MJ la résout directement, un joueur l'envoie au MJ par socket. */
export function requestAction(type, payload) {
  if (game.user.isGM) return HANDLERS[type](payload);
  game.socket.emit(SOCKET, { type, payload });
}
export const requestFire = (payload) => requestAction("fire", payload);
export const requestEngineer = (payload) => requestAction("engineer", payload);

export const requestDrone = (payload) => requestAction("drone", payload);
export const requestCrewMove = (payload) => requestAction("crewMove", payload);
export const requestBoard = (payload) => requestAction("board", payload);
export const requestRepel = (payload) => requestAction("repel", payload);

export function registerSocket() {
  game.socket.on(SOCKET, async (message, userId) => {
    if (message.type === "notice") {
      if (message.to === game.user.id) message.messages.forEach((m) => ui.notifications.warn(m));
      return;
    }
    if (!HANDLERS[message.type] || game.users.activeGM?.id !== game.user.id) return;
    // un joueur ne peut agir qu'avec un vaisseau qu'il possède
    const actor = game.actors.get(OWNED[message.type](message.payload));
    const sender = game.users.get(userId);
    if (!actor || !sender || !actor.testUserPermission(sender, "OWNER")) return;
    // les avertissements de la résolution (poste, portée…) sont aussi renvoyés au joueur qui a fait la demande
    const warn = ui.notifications.warn;
    const warnings = [];
    ui.notifications.warn = (m, ...rest) => { warnings.push(m); return warn.call(ui.notifications, m, ...rest); };
    try {
      await HANDLERS[message.type](message.payload);
    } finally {
      ui.notifications.warn = warn;
    }
    if (warnings.length) game.socket.emit(SOCKET, { type: "notice", to: userId, messages: warnings });
  });
}

export const getRound = () => game.settings.get("prazan", "round");

/** Fin du tour d'équipe (MJ): recharges, nouveau tour, puis tirs des vaisseaux ennemis. */
export async function endTurn() {
  if (!game.user.isGM) return;
  const ships = game.actors.filter((a) => a.type === "ship");
  const burnLines = [];
  for (const ship of ships) {
    // incendies: dégâts et propagation, puis recharge des armes, actions et bonus remis à zéro
    const defs = ship.system.roomDefs();
    const names = Object.fromEntries(ship.system.placements.map((p) => [p.id, ship.items.get(p.roomId)?.name]));
    const burned = burnTurn(ship.system.placements.map(copy), defs, () => Math.ceil(CONFIG.Dice.randomUniform() * 100));
    for (const e of burned.events) {
      if (e.type === "burn") burnLines.push(`🔥 ${ship.name}: ${t("PRAZAN.Chat.Burn", { room: names[e.id], hp: e.hp })}`);
      if (e.type === "burnedOut") burnLines.push(`⚠ ${ship.name}: ${t("PRAZAN.Chat.BurnedOut", { room: names[e.id] })}`);
      if (e.type === "spread") burnLines.push(`🔥 ${ship.name}: ${t("PRAZAN.Chat.Spread", { room: names[e.id] })}`);
    }
    const placements = burned.placements;
    placements.forEach((p) => { p.cooldown = Math.max(0, p.cooldown - 1); });
    const crew = crewTurn(ship, placements);
    burnLines.push(...crew.lines);
    await ship.update({ "system.placements": placements, "system.crew": crew.crew, "system.moved": 0, "system.actions.engineer": 0, "system.boost.aim": false, "system.boost.evasion": false });
  }
  const round = getRound() + 1;
  await game.settings.set("prazan", "round", round);
  await ChatMessage.create({ content: [`<strong>${t("PRAZAN.Chat.Round", { round })}</strong>`, ...burnLines].join("<br>") });

  const players = ships.filter((s) => s.system.side === "player" && shipTargetable(s));
  for (const enemy of ships.filter((s) => s.system.side === "enemy" && s.system.hull.value > 0 && (!s.system.drone.isDrone || s.system.drone.deployed))) {
    for (const weapon of buildShipView(enemy).rooms.filter((r) => r.ready)) {
      const target = players[Math.floor(Math.random() * players.length)];
      if (!target || !shipTargetable(target)) break;
      const candidates = buildShipView(target).rooms;
      if (!candidates.length) continue;
      const room = candidates[Math.floor(Math.random() * candidates.length)];
      await resolveFire({ attackerId: enemy.id, placementId: weapon.id, targetId: target.id, targetPlacementId: room.id });
    }
  }
}
