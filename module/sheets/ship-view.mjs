import { cellsOf } from "../logic/grid.mjs";
import { neighborEffects } from "../logic/adjacency.mjs";
import { availablePower, canAddEnergy, canPowerOn, isActive, shipEvasion, usedPower } from "../logic/power.mjs";
import { ROOM_STATUSES } from "../data/ship.mjs";
import { laserDamage, typeOf, WEAPON_ICONS } from "../logic/weapons.mjs";
import { POST_ICONS } from "../logic/crew.mjs";

const signed = (v) => `${v >= 0 ? "+" : ""}${v}`;

/**
 * Données d'affichage d'un vaisseau (grille, salles posées, énergie), partagées par la fiche et le panneau de combat.
 * Une salle inactive (en panne, en feu ou éteinte) ne donne plus son effet de voisinage.
 */
export function buildShipView(actor) {
  const system = actor.system;
  const defs = system.roomDefs();
  const grid = system.gridDef();
  const label = (key) => game.i18n.localize(key);
  const placements = system.placements.filter((pl) => defs[pl.roomId]).map((pl) => ({ ...pl }));
  const effective = placements.map((pl) => ({ ...pl, status: isActive(pl, defs[pl.roomId]) ? "ok" : "panne" }));
  const effects = neighborEffects(effective, defs);
  const hull = grid.hull.length ? new Set(grid.hull.map(([x, y]) => `${x},${y}`)) : null;
  const available = availablePower(placements, defs);

  const rooms = placements.map((pl) => {
    const item = actor.items.get(pl.roomId);
    const def = defs[pl.roomId];
    const cells = cellsOf(pl, def);
    const own = new Set(cells.map(([x, y]) => `${x},${y}`));
    const received = effects[pl.id];
    const given = item.system.neighborEffect.enabled
      ? `${label("PRAZAN.Gives")}: ${label(`PRAZAN.Stat.${item.system.neighborEffect.stat}`)} ${signed(item.system.neighborEffect.value)}`
      : "";
    const sources = received.map((e) => actor.items.get(placements.find((p) => p.id === e.from).roomId)?.name).join(", ");
    const active = isActive(pl, def);
    return {
      id: pl.id, name: item.name, role: item.system.role, hp: pl.hp, maxHp: item.system.hp,
      status: pl.status, statusLabel: label(`PRAZAN.Status.${pl.status}`),
      active, disabled: !active, powered: pl.powered, power: def.power, speed: def.speed,
      canToggle: def.power > 0 && pl.status === "ok" && (pl.powered || canPowerOn(placements, defs, pl.id)),
      isWeapon: item.system.role === "weapon", weapon: def.weapon, cooldown: pl.cooldown,
      weaponType: typeOf(def.weapon), weaponIcon: WEAPON_ICONS[typeOf(def.weapon)], weaponLabel: label(`PRAZAN.WeaponType.${typeOf(def.weapon)}`), weaponHint: label(`PRAZAN.WeaponHint.${typeOf(def.weapon)}`), energy: pl.energy ?? 0,
      isLaser: typeOf(def.weapon) === "laser" && item.system.role === "weapon",
      shownDamage: typeOf(def.weapon) === "laser" ? laserDamage(def.weapon.damage, pl.energy ?? 0) : def.weapon.damage,
      canAddEnergy: canAddEnergy(placements, defs, pl.id), canRemoveEnergy: (pl.energy ?? 0) > 0,
      ready: active && item.system.role === "weapon" && pl.cooldown === 0,
      statusOptions: ROOM_STATUSES.map((id) => ({ id, label: label(`PRAZAN.Status.${id}`), selected: id === pl.status })),
      summary: received.map((e) => `${label(`PRAZAN.Stat.${e.stat}`)} ${signed(e.value)}`),
      shield: received.filter((e) => e.stat === "shield").reduce((sum, e) => sum + e.value, 0),
      tooltip: [label(`PRAZAN.Role.${item.system.role}`), given, sources ? `${label("PRAZAN.ReceivedFrom")}: ${sources}` : ""].filter(Boolean).join(" · "),
      cells: cells.map(([x, y], i) => ({
        x, y, col: x + 1, row: y + 1, anchor: i === 0,
        top: !own.has(`${x},${y - 1}`), bottom: !own.has(`${x},${y + 1}`),
        left: !own.has(`${x - 1},${y}`), right: !own.has(`${x + 1},${y}`)
      }))
    };
  });

  return {
    cols: grid.width,
    rows: grid.height,
    cells: Array.from({ length: grid.width * grid.height }, (_, i) => {
      const x = i % grid.width;
      const y = Math.floor(i / grid.width);
      return { x, y, col: x + 1, row: y + 1, void: hull ? !hull.has(`${x},${y}`) : false };
    }),
    rooms,
    crew: system.crew.map((c) => {
      const person = c.actorId ? game.actors.get(c.actorId) : null;
      const room = rooms.find((r) => r.cells.some((cell) => cell.x === c.x && cell.y === c.y));
      const hp = person?.system.hp;
      return {
        id: c.id, actorId: c.actorId, name: c.name, initial: (c.name || "?")[0].toUpperCase(), x: c.x, y: c.y, col: c.x + 1, row: c.y + 1,
        boarder: c.home !== actor.id, acted: c.acted, moved: c.moved,
        img: person?.img ?? "", hp: hp?.value ?? null, maxHp: hp?.max ?? null, hpPct: hp ? Math.round((100 * hp.value) / hp.max) : null,
        post: room ? { name: room.name, role: room.role, icon: POST_ICONS[room.role] ?? POST_ICONS.other } : null
      };
    }),
    energy: { available, used: usedPower(placements, defs) },
    evasion: shipEvasion(system.evasion, placements, defs) + (system.boost.evasion ? 5 : 0),
    placed: new Set(placements.map((pl) => pl.roomId))
  };
}
