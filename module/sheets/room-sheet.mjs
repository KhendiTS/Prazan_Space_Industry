import { ROOM_ROLES, NEIGHBOR_STATS } from "../data/room.mjs";
import { WEAPON_TYPES } from "../logic/weapons.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class RoomSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["prazan", "room"],
    position: { width: 520, height: "auto" },
    form: { submitOnChange: true },
    actions: { toggleShapeCell: RoomSheet.#onToggleShapeCell }
  };

  /** Taille de la zone de dessin de la forme (cases). */
  static SHAPE_CANVAS = 6;

  static PARTS = {
    body: { template: "systems/prazan/templates/item/room-sheet.hbs" }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.item = this.document;
    context.system = this.document.system;
    context.weaponTypes = WEAPON_TYPES.map((id) => ({ id, label: game.i18n.localize(`PRAZAN.WeaponType.${id}`), selected: id === this.document.system.weapon.type }));
    context.roles = ROOM_ROLES.map((id) => ({ id, label: game.i18n.localize(`PRAZAN.Role.${id}`), selected: id === this.document.system.role }));
    context.stats = NEIGHBOR_STATS.map((id) => ({ id, label: game.i18n.localize(`PRAZAN.Stat.${id}`), selected: id === this.document.system.neighborEffect.stat }));
    const on = new Set(this.document.system.shape.map((c) => `${c.x},${c.y}`));
    const n = RoomSheet.SHAPE_CANVAS;
    context.canvas = n;
    context.shapeCells = Array.from({ length: n * n }, (_, i) => ({ x: i % n, y: Math.floor(i / n), on: on.has(`${i % n},${Math.floor(i / n)}`) }));
    context.shapeCount = on.size;
    return context;
  }

  /** Ajoute ou retire une case de la forme; une salle garde toujours au moins une case. */
  static async #onToggleShapeCell(event, target) {
    const x = Number(target.dataset.x);
    const y = Number(target.dataset.y);
    const shape = this.document.system.shape.map((c) => ({ x: c.x, y: c.y }));
    const idx = shape.findIndex((c) => c.x === x && c.y === y);
    if (idx >= 0) {
      if (shape.length === 1) return;
      shape.splice(idx, 1);
    } else {
      shape.push({ x, y });
    }
    await this.document.update({ "system.shape": shape });
  }
}
