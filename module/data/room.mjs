import { rectShape } from "../logic/grid.mjs";
import { WEAPON_TYPES } from "../logic/weapons.mjs";

const { SchemaField, NumberField, StringField, BooleanField, ArrayField } = foundry.data.fields;

export const ROOM_ROLES = ["weapon", "shield", "engine", "reactor", "bridge", "workshop", "drone", "other"];
export const NEIGHBOR_STATS = ["shield", "evasion", "repair"];

export class RoomData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      // Cases de la salle, relatives à son coin supérieur gauche (voir normalizeShape).
      shape: new ArrayField(new SchemaField({
        x: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        y: new NumberField({ required: true, integer: true, min: 0, initial: 0 })
      }), { initial: () => [{ x: 0, y: 0 }] }),
      hp: new NumberField({ required: true, integer: true, min: 1, initial: 4 }),
      power: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      // Énergie produite (réacteurs) et bonus d'évasion (moteurs) quand la salle est active.
      output: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      evasion: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      // Cases de déplacement ajoutées par ce moteur quand il est actif (2 par défaut, comme avant le catalogue).
      speed: new NumberField({ required: true, integer: true, min: 0, initial: 2 }),
      // Objet du catalogue (voir logic/catalog.mjs): identifiant de la ligne et niveau (Mk). Vide = salle sur mesure, non améliorable.
      catalog: new SchemaField({
        id: new StringField({ required: true, blank: true, initial: "" }),
        level: new NumberField({ required: true, integer: true, min: 1, initial: 1 })
      }),
      weapon: new SchemaField({
        type: new StringField({ required: true, choices: WEAPON_TYPES, initial: "laser" }),
        damage: new NumberField({ required: true, integer: true, min: 0, initial: 3 }),
        accuracy: new NumberField({ required: true, integer: true, initial: 0 }),
        range: new NumberField({ required: true, integer: true, min: 1, initial: 6 }),
        cooldown: new NumberField({ required: true, integer: true, min: 0, initial: 0 })
      }),
      role: new StringField({ required: true, choices: ROOM_ROLES, initial: "other" }),
      neighborEffect: new SchemaField({
        enabled: new BooleanField({ initial: false }),
        stat: new StringField({ required: true, choices: NEIGHBOR_STATS, initial: "shield" }),
        value: new NumberField({ required: true, integer: true, initial: 1 })
      })
    };
  }

  /** Phase 1: les salles avaient `width` et `height`; on les convertit en liste de cases. */
  static migrateData(source) {
    if (!source.shape && (source.width || source.height)) {
      source.shape = rectShape(source.width ?? 1, source.height ?? 1).map(([x, y]) => ({ x, y }));
    }
    delete source.width;
    delete source.height;
    return super.migrateData(source);
  }
}
