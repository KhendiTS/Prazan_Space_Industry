import { buildShipView } from "../sheets/ship-view.mjs";
import { requestBoard, requestCrewMove, requestRepel } from "../combat/actions.mjs";
import { crewOf, hasPilot, speedOf } from "../combat/crew.mjs";
import { POST_ICONS, reachableCells } from "../logic/crew.mjs";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

/**
 * Carte du vaisseau: grande vue de l'intérieur où chaque personne est un jeton (portrait, PV, poste).
 * On y glisse un jeton (ou on clique le jeton puis la case) pour le déplacer; les règles sont celles de `resolveCrewMove`.
 */
export class ShipMap extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "prazan-ship-map",
    classes: ["prazan", "ship-map"],
    window: { title: "PRAZAN.ShipMap", resizable: true },
    position: { width: 640, height: "auto" },
    actions: { selectCrew: ShipMap.#onSelectCrew, selectCell: ShipMap.#onSelectCell, selectNewcomer: ShipMap.#onSelectNewcomer }
  };

  static PARTS = { body: { template: "systems/prazan/templates/apps/ship-map.hbs" } };

  shipId = null;
  /** Personnage choisi: celui qu'on déplace ou qu'on embarque. */
  selectedId = null;

  get ship() { return game.actors.get(this.shipId); }

  #mine(actor) { return !!actor && (game.user.isGM || actor.isOwner); }

  async _prepareContext() {
    const ship = this.ship;
    if (!ship) return { ship: null };
    const view = buildShipView(ship);
    const grid = ship.system.gridDef();
    const aboard = ship.system.crew.filter((c) => c.actorId);
    const characters = game.actors.filter((a) => a.type === "character" && this.#mine(a));
    if (!characters.some((a) => a.id === this.selectedId)) {
      this.selectedId = (aboard.find((c) => this.#mine(game.actors.get(c.actorId)))?.actorId) ?? game.user.character?.id ?? characters[0]?.id ?? null;
    }
    const me = crewOf(ship, this.selectedId);
    const others = ship.system.crew.filter((c) => c.id !== me?.id).map((c) => ({ x: c.x, y: c.y }));
    const budget = me ? Math.max(0, speedOf(me) - me.moved) : 0;
    const reach = new Set(me ? reachableCells(grid, me, budget, others).map((c) => `${c.x},${c.y}`) : []);
    const embarkable = !me && !!this.selectedId;
    const taken = new Set(others.concat(me ? [{ x: me.x, y: me.y }] : []).map((c) => `${c.x},${c.y}`));
    const inAnyShip = (id) => game.actors.some((a) => a.type === "ship" && a.system.crew.some((c) => c.actorId === id));
    const bridge = view.rooms.find((r) => r.role === "bridge" && r.active);
    const pilot = view.crew.find((c) => !c.boarder && bridge?.cells.some((cell) => cell.x === c.x && cell.y === c.y));
    const canReach = (c) => reach.has(`${c.x},${c.y}`) || (embarkable && !taken.has(`${c.x},${c.y}`));
    for (const r of view.rooms) {
      r.icon = POST_ICONS[r.role] ?? POST_ICONS.other;
      for (const c of r.cells) c.reach = canReach(c);
    }
    return {
      ship, view,
      pilot: pilot?.name ?? "",
      hasBridge: !!bridge, noPilot: !hasPilot(ship),
      cells: view.cells.map((c) => ({ ...c, reach: !c.void && canReach(c) })),
      crew: view.crew.map((c) => ({
        ...c, mine: !c.boarder && this.#mine(game.actors.get(c.actorId)), selected: c.actorId && c.actorId === this.selectedId,
        low: c.hpPct !== null && c.hpPct <= 30
      })),
      newcomers: characters.filter((a) => !inAnyShip(a.id)).map((a) => ({ id: a.id, name: a.name, img: a.img, selected: a.id === this.selectedId })),
      info: me ? { name: me.name, used: me.moved, speed: speedOf(me) } : null,
      selectedName: game.actors.get(this.selectedId)?.name ?? ""
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const root = this.element;
    for (const el of root.querySelectorAll("[data-drag-actor]")) {
      el.addEventListener("dragstart", (ev) => {
        this.selectedId = el.dataset.dragActor;
        ev.dataTransfer.setData("text/plain", JSON.stringify({ prazanActor: el.dataset.dragActor }));
      });
    }
    for (const el of root.querySelectorAll("[data-cell]")) {
      el.addEventListener("dragover", (ev) => ev.preventDefault());
      el.addEventListener("drop", (ev) => {
        ev.preventDefault();
        let data;
        try { data = JSON.parse(ev.dataTransfer.getData("text/plain")); } catch { return; }
        if (!data?.prazanActor) return;
        this.selectedId = data.prazanActor;
        this.#move(Number(el.dataset.x), Number(el.dataset.y));
      });
    }
  }

  #move(x, y) {
    if (!this.selectedId) return;
    return requestCrewMove({ shipId: this.shipId, actorId: this.selectedId, x, y });
  }

  static #onSelectCrew(event, target) {
    event.stopPropagation();
    if (target.dataset.boarder === "true") return requestRepel({ shipId: this.shipId, actorId: this.selectedId, targetCrewId: target.dataset.crewId });
    if (target.dataset.mine !== "true") return;
    this.selectedId = target.dataset.actorId;
    this.render();
  }

  static #onSelectNewcomer(event, target) {
    this.selectedId = target.dataset.actorId;
    this.render();
  }

  static #onSelectCell(event, target) {
    if (target.dataset.reach !== "true") return;
    return this.#move(Number(target.dataset.x), Number(target.dataset.y));
  }
}

let map = null;

/** Ouvre la carte du vaisseau (une seule fenêtre à la fois). */
export function openShipMap(actor) {
  map ??= new ShipMap();
  map.shipId = actor.id;
  map.render({ force: true });
  return map;
}

export function refreshShipMap() {
  if (map?.rendered) map.render();
}
