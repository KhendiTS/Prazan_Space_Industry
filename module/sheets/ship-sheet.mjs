import { canPlace, cellsOf, findNearestFit, pruneOrphans, rotateShape, toggleHullCell } from "../logic/grid.mjs";
import { canPowerOn } from "../logic/power.mjs";
import { buildShipView } from "./ship-view.mjs";
import { ROOM_STATUSES } from "../data/ship.mjs";
import { fuseRooms, fusionFor } from "../fusion.mjs";
import { fusionProgress, FUSION_COUNT } from "../logic/fusion.mjs";
import { lineOf } from "../logic/catalog.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

const DRAG_TYPE = "text/prazan-room";
const copy = (pl) => ({ ...pl });

export class ShipSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["prazan", "ship"],
    position: { width: 900, height: "auto" },
    form: { submitOnChange: true },
    actions: {
      selectRoom: ShipSheet.#onSelectRoom,
      rotatePending: ShipSheet.#onRotatePending,
      rotatePlacement: ShipSheet.#onRotatePlacement,
      removePlacement: ShipSheet.#onRemovePlacement,
      openRoom: ShipSheet.#onOpenRoom,
      deleteRoom: ShipSheet.#onDeleteRoom,
      fuseRoom: ShipSheet.#onFuseRoom,
      toggleConstruct: ShipSheet.#onToggleConstruct,
      toggleHullEdit: ShipSheet.#onToggleHullEdit,
      togglePower: ShipSheet.#onTogglePower,
      openBattle: ShipSheet.#onOpenBattle,
      openShipMap: ShipSheet.#onOpenShipMap
    }
  };

  static PARTS = {
    body: { template: "systems/prazan/templates/actor/ship-sheet.hbs" }
  };

  /** Salle choisie dans la liste, prête à être posée d'un clic sur la grille. */
  #selectedRoomId = null;
  /** Rotation appliquée à la salle choisie avant sa pose. */
  #pendingRotation = 0;
  /** Mode « créateur de vaisseau »: un clic sur la grille ajoute ou retire une case de coque. */
  #editHull = false;
  /** Outils de construction (MJ): masqués par défaut pour ne montrer que l'état du vaisseau. */
  #construct = false;

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.document;
    const view = buildShipView(actor);
    Object.assign(context, view);
    context.actor = actor;
    context.system = actor.system;
    context.isGM = game.user.isGM;
    context.construct = game.user.isGM && this.#construct;
    context.editHull = context.construct && this.#editHull;
    const free = actor.items.filter((i) => i.type === "room" && !view.placed.has(i.id));
    const freeData = free.map((i) => ({ id: i.id, catalog: i.system.catalog }));
    context.unplaced = free.map((i) => {
      const line = lineOf(i.system.catalog.id);
      const fusable = !!line && i.system.catalog.level < line.levels.length;
      return {
        id: i.id, name: i.name, img: i.img, count: i.system.shape.length,
        selected: i.id === this.#selectedRoomId, rotation: this.#pendingRotation,
        fusable, canFuse: !!fusionFor(i),
        fuseHave: fusable ? fusionProgress({ id: i.id, catalog: i.system.catalog }, freeData) : 0, fuseNeed: FUSION_COUNT
      };
    });
    context.carriers = game.actors.filter((a) => a.type === "ship" && !a.system.drone.isDrone && a.id !== actor.id).map((a) => ({ id: a.id, name: a.name, selected: a.id === actor.system.drone.carrier }));
    context.statuses = ROOM_STATUSES.map((id) => ({ id, label: game.i18n.localize(`PRAZAN.Status.${id}`) }));
    return context;
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const root = this.element;
    const grid = root.querySelector(".ship-grid");

    for (const el of root.querySelectorAll("[data-room-drag]")) {
      el.addEventListener("dragstart", (ev) => {
        const data = el.dataset.placementId
          ? { kind: "move", placementId: el.dataset.placementId, grab: grid ? this.#cellAt(grid, ev) : { x: 0, y: 0 } }
          : { kind: "new", roomId: el.dataset.roomId };
        ev.dataTransfer.setData(DRAG_TYPE, JSON.stringify(data));
      });
    }
    if (!grid) return;
    grid.addEventListener("dragover", (ev) => {
      if (ev.dataTransfer.types.includes(DRAG_TYPE)) ev.preventDefault();
    });
    grid.addEventListener("drop", (ev) => {
      const raw = ev.dataTransfer.getData(DRAG_TYPE);
      if (!raw) return; // objet de la barre latérale: le comportement de base le copie sur le vaisseau
      ev.preventDefault();
      ev.stopPropagation();
      this.#drop(JSON.parse(raw), this.#cellAt(grid, ev));
    });
    grid.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-action]") || ev.target.closest("select")) return;
      const cell = this.#cellAt(grid, ev);
      if (!this.#construct) return;
      if (this.#editHull) return this.#toggleHull(cell);
      if (this.#selectedRoomId) this.#drop({ kind: "new", roomId: this.#selectedRoomId }, cell);
    });
  }

  #cellAt(grid, ev) {
    const rect = grid.getBoundingClientRect();
    const sys = this.document.system.grid;
    const x = Math.min(sys.width - 1, Math.max(0, Math.floor(((ev.clientX - rect.left) / rect.width) * sys.width)));
    const y = Math.min(sys.height - 1, Math.max(0, Math.floor(((ev.clientY - rect.top) / rect.height) * sys.height)));
    return { x, y };
  }

  async #drop(data, cell) {
    const system = this.document.system;
    const defs = system.roomDefs();
    const grid = system.gridDef();
    const placements = system.placements.map(copy);
    if (data.kind === "move") {
      const current = placements.find((pl) => pl.id === data.placementId);
      if (!current) return;
      const candidate = { roomId: current.roomId, rotation: current.rotation, x: current.x + cell.x - data.grab.x, y: current.y + cell.y - data.grab.y };
      const result = canPlace(grid, placements, defs, candidate, current.id);
      if (!result.ok) return this.#warn(result.reason);
      current.x = candidate.x;
      current.y = candidate.y;
    } else {
      const item = this.document.items.get(data.roomId);
      if (!item || placements.some((pl) => pl.roomId === item.id)) return;
      // la première case de la forme tournée tombe sur la case visée
      const [fx, fy] = rotateShape(defs[item.id].shape, this.#pendingRotation)[0];
      const candidate = { roomId: item.id, rotation: this.#pendingRotation, x: cell.x - fx, y: cell.y - fy };
      const result = canPlace(grid, placements, defs, candidate);
      if (!result.ok) return this.#warn(result.reason);
      placements.push({ id: foundry.utils.randomID(), roomId: item.id, x: candidate.x, y: candidate.y, rotation: candidate.rotation, status: "ok", hp: item.system.hp });
      this.#selectedRoomId = null;
      this.#pendingRotation = 0;
    }
    await this.document.update({ "system.placements": placements });
  }

  async #toggleHull({ x, y }) {
    const system = this.document.system;
    const defs = system.roomDefs();
    const grid = system.gridDef();
    const occupied = system.placements.some((pl) => defs[pl.roomId] && cellsOf(pl, defs[pl.roomId]).some(([cx, cy]) => cx === x && cy === y));
    const inHull = !grid.hull.length || grid.hull.some(([hx, hy]) => hx === x && hy === y);
    if (inHull && occupied) return ui.notifications.warn(game.i18n.localize("PRAZAN.HullOccupied"));
    const hull = toggleHullCell(grid.hull, grid, x, y);
    if (!hull.length) return;
    await this.document.update({ "system.grid.hull": hull.map(([hx, hy]) => ({ x: hx, y: hy })) });
  }

  #warn(reason) {
    ui.notifications.warn(game.i18n.localize(reason === "bounds" ? "PRAZAN.PlaceBounds" : "PRAZAN.PlaceOverlap"));
  }

  _onChangeForm(formConfig, event) {
    const el = event.target;
    if (el?.dataset?.statusFor) {
      event.stopPropagation();
      const placements = this.document.system.placements.map(copy);
      const pl = placements.find((p) => p.id === el.dataset.statusFor);
      if (pl) {
        pl.status = el.value;
        this.document.update({ "system.placements": placements });
      }
      return;
    }
    return super._onChangeForm(formConfig, event);
  }

  static #onSelectRoom(event, target) {
    const id = target.dataset.roomId;
    this.#selectedRoomId = this.#selectedRoomId === id ? null : id;
    this.#pendingRotation = 0;
    this.render();
  }

  static #onRotatePending(event, target) {
    event.stopPropagation();
    this.#pendingRotation = (this.#pendingRotation + 90) % 360;
    this.render();
  }

  /** Tourne une salle déjà posée, en la décalant au plus près si la nouvelle forme ne tient pas. */
  static async #onRotatePlacement(event, target) {
    const system = this.document.system;
    const placements = system.placements.map(copy);
    const pl = placements.find((p) => p.id === target.dataset.placementId);
    if (!pl) return;
    const fit = findNearestFit(system.gridDef(), placements, system.roomDefs(), { ...pl, rotation: (pl.rotation + 90) % 360 }, pl.id);
    if (!fit) return this.#warn("overlap");
    pl.x = fit.x;
    pl.y = fit.y;
    pl.rotation = fit.rotation;
    await this.document.update({ "system.placements": placements });
  }

  static async #onRemovePlacement(event, target) {
    const placements = this.document.system.placements
      .map(copy)
      .filter((pl) => pl.id !== target.dataset.placementId);
    await this.document.update({ "system.placements": placements });
  }

  /** Supprime définitivement une salle non posée de la liste « Salles à placer » (après confirmation). */
  static async #onDeleteRoom(event, target) {
    event.stopPropagation();
    const item = this.document.items.get(target.dataset.roomId);
    if (!item) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("PRAZAN.DeleteRoom") },
      content: `<p>${game.i18n.format("PRAZAN.DeleteRoomConfirm", { name: foundry.utils.escapeHTML(item.name) })}</p>`,
      rejectClose: false
    });
    if (!ok) return;
    if (this.#selectedRoomId === item.id) this.#selectedRoomId = null;
    await item.delete();
  }

  /** Fusionne 3 salles identiques non posées de la liste: celle du clic monte d'un niveau, deux autres disparaissent. */
  static async #onFuseRoom(event, target) {
    event.stopPropagation();
    const item = this.document.items.get(target.dataset.roomId);
    if (!item) return;
    if (this.#selectedRoomId === item.id) this.#selectedRoomId = null;
    await fuseRooms(item);
  }

  static #onOpenRoom(event, target) {
    const pl = this.document.system.placements.find((p) => p.id === target.dataset.placementId);
    this.document.items.get(pl?.roomId)?.sheet.render(true);
  }

  static async #onTogglePower(event, target) {
    const system = this.document.system;
    const defs = system.roomDefs();
    const placements = system.placements.map(copy);
    const pl = placements.find((p) => p.id === target.dataset.placementId);
    if (!pl) return;
    if (!pl.powered && !canPowerOn(placements, defs, pl.id)) {
      return ui.notifications.warn(game.i18n.localize("PRAZAN.NoPower"));
    }
    pl.powered = !pl.powered;
    await this.document.update({ "system.placements": placements });
  }

  static #onOpenBattle() {
    game.prazan.openBattle(this.document);
  }

  static #onOpenShipMap() {
    game.prazan.openShipMap(this.document);
  }

  static #onToggleConstruct() {
    this.#construct = !this.#construct;
    if (!this.#construct) this.#editHull = false;
    this.render();
  }

  static #onToggleHullEdit() {
    this.#editHull = !this.#editHull;
    this.render();
  }
}

/** Retire les placements d'une salle supprimée du vaisseau. */
export function registerShipHooks() {
  Hooks.on("deleteItem", async (item, options, userId) => {
    const actor = item.parent;
    if (userId !== game.user.id || actor?.type !== "ship" || item.type !== "room") return;
    const ids = actor.items.map((i) => i.id);
    const kept = pruneOrphans(actor.system.placements.map(copy), ids);
    if (kept.length !== actor.system.placements.length) await actor.update({ "system.placements": kept });
  });
}
