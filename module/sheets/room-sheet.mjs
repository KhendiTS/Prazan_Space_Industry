import { ROOM_ROLES, NEIGHBOR_STATS } from "../data/room.mjs";
import { WEAPON_TYPES } from "../logic/weapons.mjs";
import { lineOf, MAX_LEVEL, renamedForLevel, upgradeDiff, upgradeOf } from "../logic/catalog.mjs";
import { FUSION_COUNT } from "../logic/fusion.mjs";
import { availableRooms, fuseRooms, fusionFor } from "../fusion.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class RoomSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["prazan", "room"],
    position: { width: 520, height: "auto" },
    form: { submitOnChange: true },
    actions: { toggleShapeCell: RoomSheet.#onToggleShapeCell, upgradeRoom: RoomSheet.#onUpgradeRoom, fuseRoom: RoomSheet.#onFuseRoom }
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
    context.catalog = this.#catalogContext();
    return context;
  }

  /** Bloc « Catalogue »: niveau actuel, classes de vaisseau conseillées et amélioration possible. */
  #catalogContext() {
    const { id, level } = this.document.system.catalog;
    const line = lineOf(id);
    if (!line) return null;
    const label = (key) => game.i18n.localize(key);
    const next = upgradeOf({ id, level });
    return {
      level, max: line.levels.length,
      classes: line.classes.map((c) => label(`PRAZAN.ShipClass.${c}`)).join(", "),
      // L'amélioration directe est réservée au MJ: les joueurs montent de niveau en fusionnant 3 salles identiques.
      canUpgrade: !!next && game.user.isGM,
      canFuse: !!next, fuseCount: FUSION_COUNT,
      fuseReady: !!fusionFor(this.document), fuseHave: availableRooms(this.document).filter((r) => r.catalog.id === id && r.catalog.level === level).length,
      canFuseNow: !!fusionFor(this.document) && this.document.isOwner,
      maxed: !next && level >= MAX_LEVEL,
      diff: next ? upgradeDiff(line, level).map((d) => `${label(`PRAZAN.Upgrade.${d.key}`)} ${d.from} → ${d.to}`).join(" · ") : ""
    };
  }

  /** Passe la salle au niveau suivant du catalogue; ses PV actuels dans la grille montent du gain de PV max. */
  static async #onUpgradeRoom() {
    const item = this.document;
    const next = upgradeOf(item.system.catalog);
    if (!next) return;
    const gain = next.patch.hp - item.system.hp;
    await item.update({ name: renamedForLevel(item.name, next.level), system: next.patch });
    const ship = item.parent;
    if (ship?.type === "ship" && gain > 0) {
      const placements = ship.system.placements.map((pl) => ({ ...pl }));
      for (const pl of placements) if (pl.roomId === item.id && pl.hp > 0) pl.hp += gain;
      await ship.update({ "system.placements": placements });
    }
  }

  /** Fusionne cette salle avec 2 salles identiques non posées: elles disparaissent, celle-ci monte d'un niveau. */
  static async #onFuseRoom() {
    await fuseRooms(this.document);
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
