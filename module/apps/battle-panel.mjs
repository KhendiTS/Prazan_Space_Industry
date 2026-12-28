import { buildShipView } from "../sheets/ship-view.mjs";
import { endTurn, getRound, requestBoard, requestDrone, requestEngineer, requestFire, requestLaserEnergy, shipTargetable, DEFAULT_SKILL } from "../combat/actions.mjs";
import { ENGINEER_ACTIONS, pickWeapon } from "../logic/combat.mjs";
import { budgetOf, distanceBetween, fireBlockedBetween, placeAllTokens, weaponInRange } from "../combat/map.mjs";
import { crewOf, speedOf } from "../combat/crew.mjs";
import { ENEMY_PREFABS, PREFABS, createPrefab } from "../prefabs.mjs";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

/** Panneau de combat: vaisseau du joueur, vaisseau cible (plan en lecture seule) et tirs. */
export class BattlePanel extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "prazan-battle",
    classes: ["prazan", "battle"],
    window: { title: "PRAZAN.Battle", resizable: true },
    position: { width: 760, height: "auto" },
    actions: {
      targetRoom: BattlePanel.#onTargetRoom,
      selectWeapon: BattlePanel.#onSelectWeapon,
      laserEnergy: BattlePanel.#onLaserEnergy,
      engineer: BattlePanel.#onEngineer,
      toggleDrone: BattlePanel.#onToggleDrone,
      openShipMap: BattlePanel.#onOpenShipMap,
      board: BattlePanel.#onBoard,
      sendBoarder: BattlePanel.#onSendBoarder,
      placeTokens: BattlePanel.#onPlaceTokens,
      pilotDrone: BattlePanel.#onPilotDrone,
      endTurn: BattlePanel.#onEndTurn,
      createPrefab: BattlePanel.#onCreatePrefab,
      launchBattle: () => game.prazan.openLaunchDialog(),
      endBattle: () => game.prazan.endBattle()
    }
  };

  static PARTS = {
    body: { template: "systems/prazan/templates/apps/battle-panel.hbs" }
  };

  attackerId = null;
  targetId = null;
  targetPlacementId = null;
  shooterId = null;
  /** Arme armée: un clic sur une salle ennemie tire avec elle. */
  weaponId = null;
  noWeaponReason = null;
  /** Sections repliables ouvertes, gardées d'un rendu à l'autre. */
  #open = new Set();

  async _prepareContext(options) {
    const attacker = game.actors.get(this.attackerId);
    const others = game.actors.filter((a) => a.type === "ship" && a.id !== this.attackerId && a.testUserPermission(game.user, "OBSERVER") && shipTargetable(a) && a.system.side !== attacker?.system.side);
    if (!others.some((a) => a.id === this.targetId)) {
      this.targetId = others[0]?.id ?? null;
      this.targetPlacementId = null;
    }
    const target = game.actors.get(this.targetId);
    const characters = game.actors.filter((a) => a.type === "character" && (game.user.isGM || a.isOwner));
    if (!characters.some((a) => a.id === this.shooterId)) this.shooterId = game.user.character?.id ?? characters[0]?.id ?? null;

    const distance = attacker && target ? distanceBetween(attacker, target) : null;
    const fireBlocked = attacker && target ? fireBlockedBetween(attacker, target) : null;
    const attackerView = attacker ? buildShipView(attacker) : null;
    const targetView = target ? buildShipView(target) : null;
    if (targetView) {
      for (const r of targetView.rooms) r.targeted = r.id === this.targetPlacementId;
    }
    const targetRoom = targetView?.rooms.find((r) => r.targeted);
    const weapons = (attackerView?.rooms.filter((r) => r.isWeapon) ?? []).map((r) => ({
      ...r, inRange: weaponInRange(distance, r.weapon.range), usable: r.ready && weaponInRange(distance, r.weapon.range) && !fireBlocked
    }));
    this.weaponId = pickWeapon(weapons, this.weaponId);
    for (const w of weapons) w.armed = w.id === this.weaponId;
    const armed = weapons.find((w) => w.armed);
    this.noWeaponReason = fireBlocked ? `PRAZAN.FireBlocked.${fireBlocked}` : weapons.length && weapons.every((w) => !w.inRange) ? "PRAZAN.OutOfRange" : "PRAZAN.NoWeaponReady";
    const me = attacker ? crewOf(attacker, this.shooterId) : null;
    const crewInfo = me
      ? { aboard: true, x: me.x + 1, y: me.y + 1, used: me.moved, speed: speedOf(me), acted: me.acted }
      : { aboard: false };
    return {
      isGM: game.user.isGM,
      crewInfo,
      canBoard: !!me && !!target,
      myCrewId: me?.id,
      round: getRound(),
      attacker, attackerView,
      distance,
      fireBlocked, fireBlockedText: fireBlocked ? game.i18n.localize(`PRAZAN.FireBlocked.${fireBlocked}`) : "",
      battleOn: !!game.settings.get("prazan", "battle"),
      move: attacker ? { used: attacker.system.moved, budget: budgetOf(attacker) } : null,
      weapons, armed,
      targets: others.map((a) => ({ id: a.id, name: `${a.name} (${game.i18n.localize(`PRAZAN.Side.${a.system.side}`)})`, selected: a.id === this.targetId })),
      target, targetView,
      targetRoom,
      targetHull: target ? `${target.system.hull.value} / ${target.system.hull.max}` : "",
      shooters: characters.map((a) => ({ id: a.id, name: `${a.name} (${a.system.skills.gunnery})`, selected: a.id === this.shooterId })),
      skill: game.actors.get(this.shooterId)?.system.skills.gunnery ?? DEFAULT_SKILL,
      engineering: game.actors.get(this.shooterId)?.system.skills.engineering ?? DEFAULT_SKILL,
      engineerUsed: attacker?.system.actions.engineer ?? 0,
      engineerMax: ENGINEER_ACTIONS,
      needsCare: (attackerView?.rooms ?? []).some((r) => r.hp < r.maxHp || r.status === "panne" || r.status === "feu"),
      engineerLeft: ENGINEER_ACTIONS - (attacker?.system.actions.engineer ?? 0),
      boost: attacker?.system.boost,
      drones: game.actors.filter((a) => a.type === "ship" && a.system.drone.isDrone && a.system.drone.carrier === this.attackerId && a.testUserPermission(game.user, "OBSERVER"))
        .map((a) => ({ id: a.id, name: a.name, hull: `${a.system.hull.value} / ${a.system.hull.max}`, deployed: a.system.drone.deployed })),
      isDrone: attacker?.system.drone.isDrone ?? false,
      // seules les salles qui ont besoin de l'ingénieur sont listées
      careRooms: (attackerView?.rooms ?? []).map((r) => ({
        ...r, canRepair: r.hp < r.maxHp || r.status === "panne", onFire: r.status === "feu"
      })).filter((r) => r.canRepair || r.onFire),
      prefabs: Object.entries(PREFABS).map(([key, p]) => ({ key, name: `${p.name} (${game.i18n.localize(`PRAZAN.Side.${p.side}`)})` })),
      enemyPrefabs: ENEMY_PREFABS.map((e) => ({ key: e.key, name: `${e.name} · ${"★".repeat(e.difficulty)}`, title: game.i18n.localize(`PRAZAN.Enemy.${e.key}.role`) }))
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    for (const d of this.element.querySelectorAll("details[data-section]")) {
      d.open = this.#open.has(d.dataset.section);
      d.addEventListener("toggle", () => d.open ? this.#open.add(d.dataset.section) : this.#open.delete(d.dataset.section));
    }
    this.element.querySelector("[name=target]")?.addEventListener("change", (ev) => {
      this.targetId = ev.target.value;
      this.targetPlacementId = null;
      this.render();
    });
    this.element.querySelector("[name=shooter]")?.addEventListener("change", (ev) => {
      this.shooterId = ev.target.value;
      this.render();
    });
  }

  /** Un clic sur une salle ennemie: tire tout de suite avec l'arme armée (sinon dit pourquoi on ne peut pas). */
  static async #onTargetRoom(event, target) {
    this.targetPlacementId = target.dataset.placementId;
    if (!this.weaponId) {
      this.render();
      return ui.notifications.warn(game.i18n.localize(this.noWeaponReason ?? "PRAZAN.NoWeaponReady"));
    }
    const placementId = this.weaponId;
    this.weaponId = null;
    await requestFire({
      attackerId: this.attackerId, placementId,
      targetId: this.targetId, targetPlacementId: this.targetPlacementId, shooterId: this.shooterId
    });
    this.render();
  }

  static #onSelectWeapon(event, target) {
    this.weaponId = target.dataset.placementId;
    this.render();
  }

  static async #onLaserEnergy(event, target) {
    await requestLaserEnergy({ shipId: this.attackerId, placementId: target.dataset.placementId, delta: Number(target.dataset.delta) });
  }

  static #onOpenShipMap() {
    game.prazan.openShipMap(game.actors.get(this.attackerId));
  }

  static async #onBoard() {
    await requestBoard({ fromId: this.attackerId, toId: this.targetId, actorId: this.shooterId });
  }

  static async #onSendBoarder() {
    await requestBoard({ fromId: this.attackerId, toId: this.targetId });
  }

  static async #onPlaceTokens() {
    await placeAllTokens();
  }

  static async #onToggleDrone(event, target) {
    await requestDrone({ shipId: this.attackerId, droneId: target.dataset.droneId, deploy: target.dataset.deploy === "true" });
  }

  static #onPilotDrone(event, target) {
    this.attackerId = target.dataset.droneId;
    this.targetId = null;
    this.targetPlacementId = null;
    this.render();
  }

  static async #onEngineer(event, target) {
    await requestEngineer({
      shipId: this.attackerId, kind: target.dataset.kind, placementId: target.dataset.placementId, engineerId: this.shooterId
    });
  }

  static async #onEndTurn() {
    await endTurn();
  }

  static async #onCreatePrefab() {
    const key = this.element.querySelector("[name=prefab]").value;
    const random = this.element.querySelector("[name=randomLevels]")?.checked ?? false;
    await createPrefab(key, { carrierId: this.attackerId, random });
  }
}

let panel = null;

/** Ouvre le panneau de combat pour un vaisseau (un seul panneau à la fois). */
export function openBattle(actor) {
  panel ??= new BattlePanel();
  panel.attackerId = actor.id;
  panel.render({ force: true });
  return panel;
}

/** Vise un vaisseau depuis la carte (jeton ciblé): le panneau le montre à droite. Ignoré si le vaisseau n'est pas une cible valide. */
export function setBattleTarget(actorId) {
  if (!panel?.rendered || !actorId || actorId === panel.attackerId || actorId === panel.targetId) return;
  const attacker = game.actors.get(panel.attackerId);
  const ship = game.actors.get(actorId);
  if (!ship || ship.type !== "ship" || !shipTargetable(ship) || ship.system.side === attacker?.system.side) return;
  panel.targetId = actorId;
  panel.targetPlacementId = null;
  panel.render();
}

export function refreshBattle() {
  if (panel?.rendered) panel.render();
}
