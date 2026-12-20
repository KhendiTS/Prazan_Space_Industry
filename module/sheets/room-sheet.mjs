import { ROOM_ROLES, NEIGHBOR_STATS } from "../data/room.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class RoomSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["prazan", "room"],
    position: { width: 420, height: "auto" },
    form: { submitOnChange: true }
  };

  static PARTS = {
    body: { template: "systems/prazan/templates/item/room-sheet.hbs" }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    context.item = this.document;
    context.system = this.document.system;
    context.roles = ROOM_ROLES.map((id) => ({ id, label: game.i18n.localize(`PRAZAN.Role.${id}`), selected: id === this.document.system.role }));
    context.stats = NEIGHBOR_STATS.map((id) => ({ id, label: game.i18n.localize(`PRAZAN.Stat.${id}`), selected: id === this.document.system.neighborEffect.stat }));
    return context;
  }
}
