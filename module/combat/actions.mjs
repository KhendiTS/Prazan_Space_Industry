import { applyDamage, damageOf, fireChance, outcomeOf, shotScore } from "../logic/combat.mjs";
import { buildShipView } from "../sheets/ship-view.mjs";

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
  if (!attacker || !target || target.system.hull.value <= 0) return null;
  const aView = buildShipView(attacker);
  const weaponRoom = aView.rooms.find((r) => r.id === placementId);
  if (!weaponRoom?.ready) return null;

  const tView = buildShipView(target);
  const targetRoom = tView.rooms.find((r) => r.id === targetPlacementId);
  if (!targetRoom) return null;

  const skill = game.actors.get(shooterId)?.system.skills?.gunnery ?? DEFAULT_SKILL;
  const score = shotScore({ skill, accuracy: weaponRoom.weapon.accuracy, evasion: tView.evasion });
  const roll = await d100();
  const outcome = outcomeOf(roll, score);
  const damage = damageOf(outcome, weaponRoom.weapon.damage);
  const result = { roll, score, outcome, damage, absorbed: 0, hpLost: 0, overflow: 0, broken: false, fire: false };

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
  await attacker.update({ "system.placements": attackerPlacements });

  await postFireMessage({ attacker, target, weaponRoom, targetRoom, result, hull });
  return result;
}

async function postFireMessage({ attacker, target, weaponRoom, targetRoom, result, hull }) {
  const outcome = t(`PRAZAN.Outcome.${result.outcome}`);
  const lines = [
    `<strong>${attacker.name}</strong> → <strong>${target.name}</strong> (${targetRoom.name})`,
    `${weaponRoom.name}: d100 = <strong>${result.roll}</strong> / ${result.score} — <strong>${outcome}</strong>`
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

/** Demande un tir: le MJ le résout directement, un joueur l'envoie au MJ par socket. */
export function requestFire(payload) {
  if (game.user.isGM) return resolveFire(payload);
  game.socket.emit(SOCKET, { type: "fire", payload });
}

export function registerSocket() {
  game.socket.on(SOCKET, async (message) => {
    if (message.type !== "fire" || game.users.activeGM?.id !== game.user.id) return;
    await resolveFire(message.payload);
  });
}

export const getRound = () => game.settings.get("prazan", "round");

/** Fin du tour d'équipe (MJ): recharges, nouveau tour, puis tirs des vaisseaux ennemis. */
export async function endTurn() {
  if (!game.user.isGM) return;
  const ships = game.actors.filter((a) => a.type === "ship");
  for (const ship of ships) {
    const placements = ship.system.placements.map(copy);
    if (placements.some((p) => p.cooldown > 0)) {
      placements.forEach((p) => { p.cooldown = Math.max(0, p.cooldown - 1); });
      await ship.update({ "system.placements": placements });
    }
  }
  const round = getRound() + 1;
  await game.settings.set("prazan", "round", round);
  await ChatMessage.create({ content: `<strong>${t("PRAZAN.Chat.Round", { round })}</strong>` });

  const players = ships.filter((s) => s.system.side === "player" && s.system.hull.value > 0);
  for (const enemy of ships.filter((s) => s.system.side === "enemy" && s.system.hull.value > 0)) {
    for (const weapon of buildShipView(enemy).rooms.filter((r) => r.ready)) {
      const target = players[Math.floor(Math.random() * players.length)];
      if (!target || target.system.hull.value <= 0) break;
      const candidates = buildShipView(target).rooms;
      if (!candidates.length) continue;
      const room = candidates[Math.floor(Math.random() * candidates.length)];
      await resolveFire({ attackerId: enemy.id, placementId: weapon.id, targetId: target.id, targetPlacementId: room.id });
    }
  }
}
