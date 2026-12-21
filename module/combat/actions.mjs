import { applyDamage, boostedRoll, burnTurn, damageOf, ENGINEER_ACTIONS, extinguish, fireChance, outcomeOf, repairRoom, shotScore } from "../logic/combat.mjs";
import { neighborsOf } from "../logic/grid.mjs";
import { canDodge, effectiveShield, laserDamage, needsRoll, splashDamage, TORPEDO_DODGE_BONUS, TORPEDO_DODGE_COST, typeOf } from "../logic/weapons.mjs";
import { canAddEnergy } from "../logic/power.mjs";
import { buildShipView } from "../sheets/ship-view.mjs";
import { canToggleDrone, isTargetable } from "../logic/drone.mjs";
import { budgetOf, distanceBetween, fireBlockedBetween, setDroneToken, weaponInRange } from "./map.mjs";
import { crewTurn, hasPilot, isAtPost, resolveBoard, resolveCrewMove, resolveRepel } from "./crew.mjs";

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
  const blocked = fireBlockedBetween(attacker, target);
  if (blocked) {
    ui.notifications.warn(t(`PRAZAN.FireBlocked.${blocked}`));
    return null;
  }
  const tView = buildShipView(target);
  const targetRoom = tView.rooms.find((r) => r.id === targetPlacementId);
  if (!targetRoom) return null;

  const type = typeOf(weaponRoom.weapon);
  const skill = game.actors.get(shooterId)?.system.skills?.gunnery ?? DEFAULT_SKILL;
  // une torpille visée peut être esquivée en dépensant un point de mouvement (la cible décide)
  const dodged = type === "torpedo" ? await askDodge({ target, attacker, weaponName: weaponRoom.name }) : false;
  const evasion = tView.evasion + (dodged ? TORPEDO_DODGE_BONUS : 0);
  const score = shotScore({ skill, accuracy: weaponRoom.weapon.accuracy, evasion });
  const result = { type, dodged, roll: null, rawRoll: null, boosted: false, score, outcome: "hit", damage: 0, absorbed: 0, hpLost: 0, overflow: 0, broken: false, fire: false, splash: [] };
  let base = weaponRoom.weapon.damage;
  if (needsRoll(type)) {
    const rawRoll = await d100();
    const boosted = attacker.system.boost.aim;
    const roll = boosted ? boostedRoll(rawRoll, -10) : rawRoll;
    Object.assign(result, { rawRoll, roll, boosted, outcome: outcomeOf(roll, score) });
  } else {
    // le laser touche toujours; son énergie allouée augmente les dégâts
    const energy = attacker.system.placements.find((p) => p.id === placementId)?.energy ?? 0;
    base = laserDamage(base, energy);
    result.energy = energy;
  }
  result.damage = damageOf(result.outcome, base);
  const outcome = result.outcome;
  const boosted = result.boosted;

  const targetPlacements = target.system.placements.map(copy);
  const tp = targetPlacements.find((p) => p.id === targetPlacementId);
  let overflow = 0;
  if (result.damage > 0) {
    const dmg = applyDamage({ hp: tp.hp, shield: effectiveShield(type, targetRoom.shield) }, result.damage);
    Object.assign(result, { absorbed: dmg.absorbed, hpLost: dmg.hpLost, overflow: dmg.overflow, broken: dmg.broken });
    overflow += dmg.overflow;
    tp.hp = dmg.hp;
    if (dmg.broken && tp.status === "ok") tp.status = "panne";
    const chance = fireChance(outcome);
    if (chance && (await d100()) <= chance && tp.status !== "feu") {
      tp.status = "feu";
      result.fire = true;
    }
    // la torpille souffle aussi les salles voisines de la salle visée
    if (type === "torpedo") {
      const splash = splashDamage(result.damage);
      for (const id of neighborsOf(targetPlacementId, targetPlacements, target.system.roomDefs())) {
        const np = targetPlacements.find((p) => p.id === id);
        const view = tView.rooms.find((r) => r.id === id);
        const d = applyDamage({ hp: np.hp, shield: view.shield }, splash);
        np.hp = d.hp;
        if (d.broken && np.status === "ok") np.status = "panne";
        overflow += d.overflow;
        result.splash.push({ name: view.name, damage: splash, absorbed: d.absorbed, hpLost: d.hpLost, broken: d.broken });
      }
    }
  }
  result.overflowTotal = overflow;
  const hull = Math.max(0, target.system.hull.value - overflow);
  await target.update({ "system.placements": targetPlacements, "system.hull.value": hull });

  const attackerPlacements = attacker.system.placements.map(copy);
  // la recharge baisse en fin de tour: cooldown + 1 pour que « 0 » veuille dire « tire à chaque tour »
  attackerPlacements.find((p) => p.id === placementId).cooldown = weaponRoom.weapon.cooldown + 1;
  await attacker.update({ "system.placements": attackerPlacements, ...(boosted ? { "system.boost.aim": false } : {}) });

  await postFireMessage({ attacker, target, weaponRoom, targetRoom, result, hull });
  return result;
}

async function postFireMessage({ attacker, target, weaponRoom, targetRoom, result, hull }) {
  const type = result.type;
  const outcome = t(`PRAZAN.Outcome.${result.outcome}`);
  const lines = [
    `<strong>${attacker.name}</strong> → <strong>${target.name}</strong> (${targetRoom.name})`
  ];
  if (result.dodged) lines.push(`💨 ${t("PRAZAN.Chat.Dodge", { name: target.name, bonus: TORPEDO_DODGE_BONUS, cost: TORPEDO_DODGE_COST })}`);
  const typeLabel = t(`PRAZAN.WeaponType.${type}`);
  if (needsRoll(type)) {
    lines.push(`${weaponRoom.name} (${typeLabel}): d100 = ${result.boosted ? `${result.rawRoll} -10 = ` : ""}<strong>${result.roll}</strong> / ${result.score} — <strong>${outcome}</strong>`);
  } else {
    lines.push(`${weaponRoom.name} (${typeLabel}): ${t("PRAZAN.Chat.LaserHit", { damage: result.damage, energy: result.energy })}`);
  }
  if (result.damage) {
    lines.push(t("PRAZAN.Chat.Damage", { damage: result.damage, absorbed: result.absorbed, lost: result.hpLost }));
    if (result.broken) lines.push(`⚠ ${targetRoom.name}: ${t("PRAZAN.Status.panne")}`);
    if (result.fire) lines.push(`🔥 ${targetRoom.name}: ${t("PRAZAN.Status.feu")}`);
    for (const s of result.splash) {
      lines.push(`💥 ${t("PRAZAN.Chat.Splash", { room: s.name, damage: s.damage, absorbed: s.absorbed, lost: s.hpLost })}${s.broken ? ` ⚠ ${t("PRAZAN.Status.panne")}` : ""}`);
    }
    if (result.overflowTotal) lines.push(t("PRAZAN.Chat.Hull", { damage: result.overflowTotal, hull }));
  }
  if (hull <= 0) lines.push(`💥 ${t("PRAZAN.Chat.Destroyed", { name: target.name })}`);
  await ChatMessage.create({ content: lines.join("<br>"), speaker: { alias: attacker.name } });
}

// --- Esquive d'une torpille -------------------------------------------------------------------
const DODGE_TIMEOUT_MS = 30000;
const pendingDodges = new Map();

async function promptDodge(data, requestId) {
  const answer = await foundry.applications.api.DialogV2.wait({
    id: `prazan-dodge-${requestId}`,
    window: { title: t("PRAZAN.Dodge.Title") },
    content: `<p>${t("PRAZAN.Dodge.Prompt", data)}</p><p>${t("PRAZAN.Dodge.Left", { left: data.left })}</p>`,
    buttons: [
      { action: "yes", label: t("PRAZAN.Dodge.Yes", { cost: TORPEDO_DODGE_COST }), icon: "fa-solid fa-wind", default: true },
      { action: "no", label: t("PRAZAN.Dodge.No"), icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  return answer === "yes";
}

/**
 * Demande à la cible d'une torpille si elle esquive (à exécuter côté MJ). Elle décide: les joueurs propriétaires connectés,
 * sinon le MJ. Pas de réponse en 30 s = pas d'esquive. Une esquive coûte 1 point de mouvement du vaisseau.
 */
async function askDodge({ target, attacker, weaponName }) {
  const left = budgetOf(target) - target.system.moved;
  if (!canDodge({ budget: budgetOf(target), moved: target.system.moved, hasPilot: hasPilot(target), hull: target.system.hull.value })) return false;
  const data = { ship: target.name, attacker: attacker.name, weapon: weaponName, bonus: TORPEDO_DODGE_BONUS, cost: TORPEDO_DODGE_COST, left };
  const players = game.users.filter((u) => u.active && !u.isGM && target.testUserPermission(u, "OWNER"));
  let dodge;
  if (!players.length) {
    dodge = await promptDodge(data, "gm");
  } else {
    const requestId = foundry.utils.randomID();
    dodge = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), DODGE_TIMEOUT_MS);
      pendingDodges.set(requestId, { users: players.map((u) => u.id), resolve: (v) => { clearTimeout(timer); resolve(v); } });
      game.socket.emit(SOCKET, { type: "dodgePrompt", requestId, users: players.map((u) => u.id), data });
    });
    pendingDodges.delete(requestId);
    game.socket.emit(SOCKET, { type: "dodgeDone", requestId });
  }
  if (dodge) await target.update({ "system.moved": target.system.moved + TORPEDO_DODGE_COST });
  return dodge;
}

/** Ajoute ou retire 1 énergie à un laser (à exécuter côté MJ). */
export async function resolveLaserEnergy({ shipId, placementId, delta }) {
  const ship = game.actors.get(shipId);
  if (!ship || ship.system.hull.value <= 0) return null;
  const defs = ship.system.roomDefs();
  const placements = ship.system.placements.map(copy);
  const pl = placements.find((p) => p.id === placementId);
  if (!pl || defs[pl.roomId]?.weapon.type !== "laser") return null;
  if (delta > 0) {
    if (!canAddEnergy(placements, defs, placementId)) {
      ui.notifications.warn(t("PRAZAN.NoLaserEnergy"));
      return null;
    }
    pl.energy += 1;
  } else {
    pl.energy = Math.max(0, pl.energy - 1);
  }
  await ship.update({ "system.placements": placements });
  return true;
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

const HANDLERS = { fire: resolveFire, laserEnergy: resolveLaserEnergy, engineer: resolveEngineer, drone: resolveDrone, crewMove: resolveCrewMove, board: resolveBoard, repel: resolveRepel };
// quel acteur un joueur doit posséder pour demander chaque action
const OWNED = { fire: (p) => p.attackerId, laserEnergy: (p) => p.shipId, engineer: (p) => p.shipId, drone: (p) => p.shipId, crewMove: (p) => p.actorId, board: (p) => p.actorId, repel: (p) => p.actorId };

/** Demande une action: le MJ la résout directement, un joueur l'envoie au MJ par socket. */
export function requestAction(type, payload) {
  if (game.user.isGM) return HANDLERS[type](payload);
  game.socket.emit(SOCKET, { type, payload });
}
export const requestFire = (payload) => requestAction("fire", payload);
export const requestEngineer = (payload) => requestAction("engineer", payload);

export const requestLaserEnergy = (payload) => requestAction("laserEnergy", payload);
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
    if (message.type === "dodgePrompt") {
      if (message.users.includes(game.user.id)) {
        const dodge = await promptDodge(message.data, message.requestId);
        game.socket.emit(SOCKET, { type: "dodgeReply", requestId: message.requestId, dodge });
      }
      return;
    }
    if (message.type === "dodgeDone") {
      foundry.applications.instances.get(`prazan-dodge-${message.requestId}`)?.close();
      return;
    }
    if (message.type === "dodgeReply") {
      const pending = game.user.isGM ? pendingDodges.get(message.requestId) : null;
      // seul un joueur sollicité peut répondre; la première réponse décide
      if (pending?.users.includes(userId)) pending.resolve(!!message.dodge);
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
