import { inRange, moveBudgetFrom, squareDistance, canMove } from "../logic/map.mjs";
import { buildShipView } from "../sheets/ship-view.mjs";
import { shipTargetable } from "./actions.mjs";
import { hasPilot } from "./crew.mjs";
import { fireBlock, moveCost } from "../logic/encounter.mjs";

const scene = () => canvas?.scene ?? game.scenes.current;

/** Jeton d'un vaisseau sur la scène active (les jetons sont liés à l'acteur), ou undefined. */
export function tokenOf(actor) {
  return scene()?.tokens.find((t) => t.actorId === actor.id);
}

/** Position d'un jeton en cases de la grille de la scène. */
function cellOf(token) {
  const size = token.parent.grid.size;
  return { x: Math.round(token.x / size), y: Math.round(token.y / size) };
}

/** Obstacles de la scène active (vide hors d'un combat lancé par l'outil du MJ). */
export const obstaclesOf = () => scene()?.getFlag("prazan", "battle")?.obstacles ?? [];

/** Le tir de `a` sur `b` est-il empêché par un obstacle? null, "wall" ou "nebula" (voir logic/encounter.mjs). */
export function fireBlockedBetween(a, b) {
  const ta = tokenOf(a);
  const tb = tokenOf(b);
  const obstacles = obstaclesOf();
  if (!ta || !tb || !obstacles.length) return null;
  const from = cellOf(ta);
  const to = cellOf(tb);
  return fireBlock({ from, to, distance: squareDistance(from, to), obstacles });
}

/** Distance en cases entre deux vaisseaux, ou null si l'un n'a pas de jeton (la portée n'est alors pas appliquée). */
export function distanceBetween(a, b) {
  const ta = tokenOf(a);
  const tb = tokenOf(b);
  return ta && tb ? squareDistance(cellOf(ta), cellOf(tb)) : null;
}

export const weaponInRange = (distance, range) => distance === null || inRange(distance, range);

/** Cases de déplacement par tour: vitesse de base plus les moteurs actifs. */
export function budgetOf(ship) {
  const speeds = buildShipView(ship).rooms.filter((r) => r.role === "engine" && r.active).map((r) => r.speed);
  return moveBudgetFrom(ship.system.speed, speeds);
}

/** Place sur la scène active les vaisseaux qui n'ont pas de jeton: joueurs à gauche, ennemis à droite. */
export async function placeAllTokens() {
  const s = scene();
  if (!s) return ui.notifications.warn(game.i18n.localize("PRAZAN.NoScene"));
  const size = s.grid.size;
  const cols = Math.floor(s.width / size);
  const ships = game.actors.filter((a) => a.type === "ship" && shipTargetable(a) && !tokenOf(a));
  const columns = { player: 0, enemy: 0 };
  const docs = [];
  for (const ship of ships) {
    const side = ship.system.side;
    const row = columns[side]++;
    const x = side === "enemy" ? cols - 6 : 4;
    docs.push(await ship.getTokenDocument({ x: x * size, y: (3 + row * 3) * size }));
  }
  if (docs.length) await s.createEmbeddedDocuments("Token", docs.map((d) => d.toObject()));
}

/** Place le jeton d'un drone à côté de son porteur, ou le retire. */
export async function setDroneToken(drone, carrier, deployed) {
  const s = scene();
  if (!s) return;
  const existing = tokenOf(drone);
  if (!deployed) return existing?.delete();
  if (existing) return;
  const home = tokenOf(carrier);
  const size = s.grid.size;
  const doc = await drone.getTokenDocument(home ? { x: home.x + size, y: home.y + size } : {});
  await s.createEmbeddedDocuments("Token", [doc.toObject()]);
}

/** Limite le déplacement des jetons de vaisseaux au budget du tour (le MJ déplace sans limite). */
export function registerMapHooks() {
  Hooks.on("preCreateActor", (actor) => {
    if (actor.type === "ship") actor.updateSource({ "prototypeToken.actorLink": true, "prototypeToken.displayName": 50 });
  });
  Hooks.on("preUpdateToken", (token, changes, options, userId) => {
    if (!("x" in changes || "y" in changes) || userId !== game.user.id || game.user.isGM) return;
    const ship = token.actor;
    if (ship?.type !== "ship") return;
    if (!hasPilot(ship)) {
      ui.notifications.warn(game.i18n.localize("PRAZAN.NoPilot"));
      return false;
    }
    const size = token.parent.grid.size;
    const from = { x: Math.round(token.x / size), y: Math.round(token.y / size) };
    const to = { x: Math.round((changes.x ?? token.x) / size), y: Math.round((changes.y ?? token.y) / size) };
    const move = moveCost({ from, to, obstacles: obstaclesOf() });
    if (move.blocked) {
      ui.notifications.warn(game.i18n.localize("PRAZAN.MoveObstacle"));
      return false;
    }
    const step = move.cost;
    const budget = budgetOf(ship);
    const used = ship.system.moved;
    if (!canMove({ budget, used, step })) {
      ui.notifications.warn(game.i18n.format("PRAZAN.MoveBlocked", { used, budget }));
      return false;
    }
    if (step) ship.update({ "system.moved": used + step });
  });
}
