import { canPlace, pruneOrphans } from "../logic/grid.mjs";
import { neighborEffects } from "../logic/adjacency.mjs";
import { ROOM_STATUSES } from "../data/ship.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

const DRAG_TYPE = "text/prazan-room";

export class ShipSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["prazan", "ship"],
    position: { width: 640, height: "auto" },
    form: { submitOnChange: true },
    actions: {
      selectRoom: ShipSheet.#onSelectRoom,
      removePlacement: ShipSheet.#onRemovePlacement,
      openRoom: ShipSheet.#onOpenRoom
    }
  };

  static PARTS = {
    body: { template: "systems/prazan/templates/actor/ship-sheet.hbs" }
  };

  /** Id de la salle choisie dans la liste, prête à être posée d'un clic sur la grille. */
  #selectedRoomId = null;

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.document;
    const system = actor.system;
    const defs = system.roomDefs();
    const placements = system.placements.filter((pl) => defs[pl.roomId]).map((pl) => ({ ...pl }));
    const effects = neighborEffects(placements, defs);
    const label = (key) => game.i18n.localize(key);
    const placedIds = new Set(placements.map((pl) => pl.roomId));

    context.actor = actor;
    context.system = system;
    context.isGM = game.user.isGM;
    context.cols = system.grid.width;
    context.rows = system.grid.height;
    context.cells = Array.from({ length: system.grid.width * system.grid.height }, (_, i) => ({
      x: i % system.grid.width, y: Math.floor(i / system.grid.width),
      col: (i % system.grid.width) + 1, row: Math.floor(i / system.grid.width) + 1
    }));
    context.unplaced = actor.items
      .filter((i) => i.type === "room" && !placedIds.has(i.id))
      .map((i) => ({ id: i.id, name: i.name, img: i.img, size: `${i.system.width}×${i.system.height}`, selected: i.id === this.#selectedRoomId }));
    context.statuses = ROOM_STATUSES.map((id) => ({ id, label: label(`PRAZAN.Status.${id}`) }));
    context.rooms = placements.map((pl) => {
      const item = actor.items.get(pl.roomId);
      const received = effects[pl.id];
      const summary = received.map((e) => `${label(`PRAZAN.Stat.${e.stat}`)} ${e.value >= 0 ? "+" : ""}${e.value}`);
      const given = item.system.neighborEffect.enabled
        ? `${label("PRAZAN.Gives")}: ${label(`PRAZAN.Stat.${item.system.neighborEffect.stat}`)} ${item.system.neighborEffect.value >= 0 ? "+" : ""}${item.system.neighborEffect.value}`
        : "";
      const sources = received.map((e) => actor.items.get(placements.find((p) => p.id === e.from).roomId)?.name).join(", ");
      const tooltip = [label(`PRAZAN.Role.${item.system.role}`), given, sources ? `${label("PRAZAN.ReceivedFrom")}: ${sources}` : ""].filter(Boolean).join(" · ");
      return {
        id: pl.id, name: item.name, img: item.img, x: pl.x, y: pl.y,
        col: pl.x + 1, row: pl.y + 1, w: item.system.width, h: item.system.height,
        status: pl.status, statusLabel: label(`PRAZAN.Status.${pl.status}`), hp: pl.hp, maxHp: item.system.hp,
        statusOptions: ROOM_STATUSES.map((id) => ({ id, label: label(`PRAZAN.Status.${id}`), selected: id === pl.status })),
        summary, tooltip, disabled: pl.status !== "ok"
      };
    });
    return context;
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const root = this.element;
    for (const el of root.querySelectorAll("[data-room-drag]")) {
      el.addEventListener("dragstart", (ev) => {
        const data = el.dataset.placementId
          ? { kind: "move", placementId: el.dataset.placementId }
          : { kind: "new", roomId: el.dataset.roomId };
        ev.dataTransfer.setData(DRAG_TYPE, JSON.stringify(data));
      });
    }
    const grid = root.querySelector(".ship-grid");
    if (!grid) return;
    grid.addEventListener("dragover", (ev) => {
      if (ev.dataTransfer.types.includes(DRAG_TYPE)) ev.preventDefault();
    });
    grid.addEventListener("drop", (ev) => {
      const raw = ev.dataTransfer.getData(DRAG_TYPE);
      if (!raw) return; // objet venant de la barre latérale: le comportement de base le copie sur le vaisseau
      ev.preventDefault();
      ev.stopPropagation();
      const cell = this.#cellAt(grid, ev);
      this.#drop(JSON.parse(raw), cell);
    });
    grid.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-action]") || ev.target.closest("select")) return;
      if (!this.#selectedRoomId) return;
      const cell = this.#cellAt(grid, ev);
      this.#drop({ kind: "new", roomId: this.#selectedRoomId }, cell);
    });
  }

  #cellAt(grid, ev) {
    const rect = grid.getBoundingClientRect();
    const sys = this.document.system.grid;
    const x = Math.min(sys.width - 1, Math.max(0, Math.floor(((ev.clientX - rect.left) / rect.width) * sys.width)));
    const y = Math.min(sys.height - 1, Math.max(0, Math.floor(((ev.clientY - rect.top) / rect.height) * sys.height)));
    return { x, y };
  }

  async #drop(data, { x, y }) {
    const system = this.document.system;
    const defs = system.roomDefs();
    const placements = system.placements.map((pl) => ({ ...pl }));
    if (data.kind === "move") {
      const current = placements.find((pl) => pl.id === data.placementId);
      if (!current) return;
      const result = canPlace(system.grid, placements, defs, { roomId: current.roomId, x, y }, current.id);
      if (!result.ok) return this.#warn(result.reason);
      current.x = x;
      current.y = y;
    } else {
      const item = this.document.items.get(data.roomId);
      if (!item || placements.some((pl) => pl.roomId === item.id)) return;
      const result = canPlace(system.grid, placements, defs, { roomId: item.id, x, y });
      if (!result.ok) return this.#warn(result.reason);
      placements.push({ id: foundry.utils.randomID(), roomId: item.id, x, y, status: "ok", hp: item.system.hp });
      this.#selectedRoomId = null;
    }
    await this.document.update({ "system.placements": placements });
  }

  #warn(reason) {
    ui.notifications.warn(game.i18n.localize(reason === "bounds" ? "PRAZAN.PlaceBounds" : "PRAZAN.PlaceOverlap"));
  }

  _onChangeForm(formConfig, event) {
    const el = event.target;
    if (el?.dataset?.statusFor) {
      event.stopPropagation();
      const placements = this.document.system.placements.map((pl) => ({ ...pl }));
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
    this.render();
  }

  static async #onRemovePlacement(event, target) {
    const placements = this.document.system.placements
      .map((pl) => ({ ...pl }))
      .filter((pl) => pl.id !== target.dataset.placementId);
    await this.document.update({ "system.placements": placements });
  }

  static #onOpenRoom(event, target) {
    const pl = this.document.system.placements.find((p) => p.id === target.dataset.placementId);
    this.document.items.get(pl?.roomId)?.sheet.render(true);
  }
}

/** Retire les placements d'une salle supprimée du vaisseau. */
export function registerShipHooks() {
  Hooks.on("deleteItem", async (item, options, userId) => {
    const actor = item.parent;
    if (userId !== game.user.id || actor?.type !== "ship" || item.type !== "room") return;
    const ids = actor.items.map((i) => i.id);
    const kept = pruneOrphans(actor.system.placements.map((pl) => ({ ...pl })), ids);
    if (kept.length !== actor.system.placements.length) await actor.update({ "system.placements": kept });
  });
}
