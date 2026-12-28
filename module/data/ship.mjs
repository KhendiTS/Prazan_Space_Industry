import { canResize, pruneHull } from "../logic/grid.mjs";

const { SchemaField, NumberField, StringField, ArrayField, BooleanField } = foundry.data.fields;

export const ROOM_STATUSES = ["ok", "panne", "feu"];

export class ShipData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      side: new StringField({ required: true, choices: ["player", "enemy"], initial: "player" }),
      evasion: new NumberField({ required: true, integer: true, min: 0, initial: 10 }),
      // Déplacement sur la carte: vitesse de base (cases par tour) et cases déjà parcourues ce tour.
      speed: new NumberField({ required: true, integer: true, min: 0, initial: 4 }),
      moved: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      // Actions de l'ingénieur utilisées ce tour, et bonus accordés jusqu'à la fin du tour.
      actions: new SchemaField({ engineer: new NumberField({ required: true, integer: true, min: 0, initial: 0 }) }),
      // Un drone est un petit vaisseau indépendant lié à un porteur (acteur) et lancé depuis son hangar.
      drone: new SchemaField({
        isDrone: new BooleanField({ initial: false }),
        carrier: new StringField({ required: true, blank: true, initial: "" }),
        deployed: new BooleanField({ initial: false })
      }),
      // Équipage présent dans la grille du vaisseau (personnages et abordeurs). `home` = vaisseau d'origine: un autre que celui-ci = abordeur.
      crew: new ArrayField(new SchemaField({
        id: new StringField({ required: true }),
        actorId: new StringField({ required: true, blank: true, initial: "" }),
        name: new StringField({ required: true, blank: true, initial: "" }),
        home: new StringField({ required: true, blank: true, initial: "" }),
        x: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        y: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        moved: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        acted: new BooleanField({ initial: false })
      })),
      boost: new SchemaField({ aim: new BooleanField({ initial: false }), evasion: new BooleanField({ initial: false }) }),
      hull: new SchemaField({
        value: new NumberField({ required: true, integer: true, min: 0, initial: 20 }),
        max: new NumberField({ required: true, integer: true, min: 1, initial: 20 })
      }),
      grid: new SchemaField({
        width: new NumberField({ required: true, integer: true, min: 1, initial: 6 }),
        height: new NumberField({ required: true, integer: true, min: 1, initial: 4 }),
        // Cases utilisables de la coque; vide = rectangle plein.
        hull: new ArrayField(new SchemaField({
          x: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
          y: new NumberField({ required: true, integer: true, min: 0, initial: 0 })
        }))
      }),
      placements: new ArrayField(new SchemaField({
        id: new StringField({ required: true }),
        roomId: new StringField({ required: true }),
        x: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        y: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        rotation: new NumberField({ required: true, integer: true, choices: [0, 90, 180, 270], initial: 0 }),
        status: new StringField({ required: true, choices: ROOM_STATUSES, initial: "ok" }),
        powered: new BooleanField({ initial: true }),
        cooldown: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        // Énergie supplémentaire allouée à un laser (1 dégât de plus par point).
        energy: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        hp: new NumberField({ required: true, integer: true, min: 0, initial: 1 })
      }))
    };
  }

  /** Définitions de salles (pour la logique pure), indexées par id d'objet embarqué. */
  roomDefs() {
    const defs = {};
    for (const item of this.parent.items.filter((i) => i.type === "room")) {
      const s = item.system;
      defs[item.id] = {
        shape: s.shape.map((c) => [c.x, c.y]),
        power: s.power,
        output: s.output,
        evasion: s.evasion,
        speed: s.speed,
        weapon: { type: s.weapon.type, damage: s.weapon.damage, accuracy: s.weapon.accuracy, cooldown: s.weapon.cooldown, range: s.weapon.range },
        role: s.role,
        hp: s.hp,
        neighborEffect: s.neighborEffect.enabled
          ? { stat: s.neighborEffect.stat, value: s.neighborEffect.value }
          : null
      };
    }
    return defs;
  }

  /** Grille courante sous forme simple, avec la coque en paires [x, y]. */
  gridDef() {
    return { width: this.grid.width, height: this.grid.height, hull: this.grid.hull.map((c) => [c.x, c.y]) };
  }

  async _preUpdate(changes, options, user) {
    const grid = changes.system?.grid;
    if (!grid || (grid.width === undefined && grid.height === undefined)) return;
    const defs = this.roomDefs();
    const next = { ...this.gridDef(), width: grid.width ?? this.grid.width, height: grid.height ?? this.grid.height };
    const placed = this.placements.filter((pl) => defs[pl.roomId]);
    if (!canResize(next, placed, defs)) {
      ui.notifications.warn(game.i18n.localize("PRAZAN.ResizeBlocked"));
      return false;
    }
    // Retire de la coque les cases qui sortent de la nouvelle grille.
    if (next.hull.length) changes.system.grid.hull = pruneHull(next).map(([x, y]) => ({ x, y }));
  }
}
