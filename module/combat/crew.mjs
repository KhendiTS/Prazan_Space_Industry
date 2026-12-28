import { atPost, canBoard, entryCell, pathLength, stepToward, sabotage } from "../logic/crew.mjs";
import { canMove } from "../logic/map.mjs";
import { outcomeOf } from "../logic/combat.mjs";
import { buildShipView } from "../sheets/ship-view.mjs";
import { distanceBetween } from "./map.mjs";
import { shipTargetable } from "./actions.mjs";

export const DEFAULT_CREW_SPEED = 3;
const copy = (c) => ({ ...c });
const t = (key, data) => game.i18n.format(key, data);
const cellsOfRoom = (room) => room.cells.map((c) => [c.x, c.y]);
const roll100 = async () => (await new Roll("1d100").evaluate()).total;

export const crewOf = (ship, actorId) => (actorId ? ship.system.crew.find((c) => c.actorId === actorId) : undefined);
export const speedOf = (entry) => game.actors.get(entry.actorId)?.system.speed ?? DEFAULT_CREW_SPEED;

/** Vrai si la personne est à son poste: dans la salle (reach 0) ou dans/à côté de la salle (reach 1). */
export function isAtPost(ship, actorId, placementId, reach = 0) {
  const entry = crewOf(ship, actorId);
  const room = buildShipView(ship).rooms.find((r) => r.id === placementId);
  return !!entry && !!room && atPost(entry, cellsOfRoom(room), reach);
}

/** Le vaisseau est-il piloté? Faux s'il a un pont actif sans personne dedans (sans pont ni équipage possible: toujours vrai). */
export function hasPilot(ship) {
  if (ship.system.drone.isDrone) return true;
  const bridges = buildShipView(ship).rooms.filter((r) => r.role === "bridge" && r.active);
  if (!bridges.length) return true;
  return ship.system.crew.some((c) => c.actorId && c.home === ship.id && bridges.some((b) => atPost(c, cellsOfRoom(b), 0)));
}

const blockedBy = (ship, exceptId) => ship.system.crew.filter((c) => c.id !== exceptId).map((c) => ({ x: c.x, y: c.y }));

/** Place ou déplace un membre d'équipage (à exécuter côté MJ). */
export async function resolveCrewMove({ shipId, actorId, x, y }) {
  const ship = game.actors.get(shipId);
  const actor = game.actors.get(actorId);
  if (!ship || !actor || ship.system.hull.value <= 0) return null;
  const crew = ship.system.crew.map(copy);
  let entry = crew.find((c) => c.actorId === actorId);
  const grid = ship.system.gridDef();
  const warn = (key) => { ui.notifications.warn(t(key)); return null; };

  if (!entry) {
    // embarquement initial: libre, mais pas si la personne est déjà dans un autre vaisseau
    if (game.actors.some((a) => a.type === "ship" && a.id !== shipId && a.system.crew.some((c) => c.actorId === actorId))) return warn("PRAZAN.AlreadyAboard");
    if (pathLength(grid, { x, y }, { x, y }, blockedBy(ship)) === null) return warn("PRAZAN.CellBlocked");
    crew.push({ id: foundry.utils.randomID(), actorId, name: actor.name, home: shipId, x, y, moved: 0, acted: false });
  } else {
    const steps = pathLength(grid, entry, { x, y }, blockedBy(ship, entry.id));
    if (steps === null) return warn("PRAZAN.CellBlocked");
    const budget = speedOf(entry);
    if (!canMove({ budget, used: entry.moved, step: steps })) {
      ui.notifications.warn(t("PRAZAN.CrewMoveBlocked", { used: entry.moved, budget }));
      return null;
    }
    Object.assign(entry, { x, y, moved: entry.moved + steps });
  }
  await ship.update({ "system.crew": crew });
  return true;
}

/** Passe à bord d'un autre vaisseau (le MJ peut y envoyer un abordeur PNJ sans `actorId`). */
export async function resolveBoard({ fromId, toId, actorId = "" }) {
  const from = game.actors.get(fromId);
  const to = game.actors.get(toId);
  if (!from || !to || from.id === to.id || !shipTargetable(to)) return null;
  const warn = (key) => { ui.notifications.warn(t(key)); return null; };
  if (!canBoard(distanceBetween(from, to))) return warn("PRAZAN.BoardTooFar");
  const spot = entryCell(to.system.gridDef(), to.system.crew);
  if (!spot) return warn("PRAZAN.NoEntry");
  const fromCrew = from.system.crew.map(copy);
  let entry;
  if (actorId) {
    const i = fromCrew.findIndex((c) => c.actorId === actorId);
    if (i < 0) return warn("PRAZAN.NotAboard");
    [entry] = fromCrew.splice(i, 1);
    await from.update({ "system.crew": fromCrew });
  } else {
    entry = { id: foundry.utils.randomID(), actorId: "", name: t("PRAZAN.Boarder"), home: fromId, acted: false };
  }
  Object.assign(entry, spot, { moved: speedOf(entry) });
  await to.update({ "system.crew": [...to.system.crew.map(copy), entry] });
  await ChatMessage.create({ content: `⚔ ${t("PRAZAN.Chat.Board", { name: entry.name, from: from.name, to: to.name })}`, speaker: { alias: from.name } });
  return true;
}

/** Un défenseur repousse un abordeur voisin: d100 sous la compétence de tir (une fois par tour). */
export async function resolveRepel({ shipId, actorId, targetCrewId }) {
  const ship = game.actors.get(shipId);
  if (!ship) return null;
  const crew = ship.system.crew.map(copy);
  const me = crew.find((c) => c.actorId === actorId);
  const foe = crew.find((c) => c.id === targetCrewId);
  if (!me || !foe || foe.home === shipId || me.acted) return null;
  if (Math.max(Math.abs(me.x - foe.x), Math.abs(me.y - foe.y)) > 1) {
    ui.notifications.warn(t("PRAZAN.TooFar"));
    return null;
  }
  const skill = game.actors.get(actorId)?.system.skills.gunnery ?? 40;
  const roll = await roll100();
  const outcome = outcomeOf(roll, skill);
  me.acted = true;
  const won = outcome === "hit" || outcome === "crit";
  await ship.update({ "system.crew": won ? crew.filter((c) => c.id !== foe.id) : crew });
  await ChatMessage.create({
    content: `<strong>${me.name}</strong> → ${foe.name}: d100 = <strong>${roll}</strong> / ${skill} — <strong>${t(`PRAZAN.Outcome.${outcome}`)}</strong>${won ? ` — ${t("PRAZAN.Chat.Repelled", { name: foe.name })}` : ""}`,
    speaker: { alias: ship.name }
  });
  return true;
}

/** Fin de tour d'un vaisseau (MJ): les abordeurs sabotent leur salle et les PNJ avancent; déplacements remis à zéro. */
export function crewTurn(ship, placements) {
  const view = buildShipView(ship);
  const grid = ship.system.gridDef();
  const lines = [];
  const crew = ship.system.crew.map(copy);
  for (const c of crew.filter((m) => m.home !== ship.id)) {
    const room = view.rooms.find((r) => cellsOfRoom(r).some(([x, y]) => x === c.x && y === c.y));
    const pl = room && placements.find((p) => p.id === room.id);
    if (pl && pl.hp > 0) {
      Object.assign(pl, sabotage(pl));
      lines.push(`⚔ ${ship.name}: ${t("PRAZAN.Chat.Sabotage", { name: c.name, room: room.name, hp: pl.hp })}`);
    }
  }
  for (const c of crew.filter((m) => m.home !== ship.id && !m.actorId)) {
    const standing = view.rooms.some((r) => placements.find((p) => p.id === r.id)?.hp > 0 && cellsOfRoom(r).some(([x, y]) => x === c.x && y === c.y));
    if (standing) continue;
    const targets = view.rooms.filter((r) => placements.find((p) => p.id === r.id)?.hp > 0).flatMap((r) => r.cells.map(({ x, y }) => ({ x, y })));
    Object.assign(c, stepToward(grid, c, targets, 3, blockedBy(ship, c.id)));
  }
  crew.forEach((c) => { c.moved = 0; c.acted = false; });
  return { crew, lines };
}
