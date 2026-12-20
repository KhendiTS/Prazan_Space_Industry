const { SchemaField, NumberField, StringField, BooleanField } = foundry.data.fields;

export const ROOM_ROLES = ["weapon", "shield", "engine", "reactor", "bridge", "workshop", "drone", "other"];
export const NEIGHBOR_STATS = ["shield", "evasion", "repair"];

export class RoomData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      width: new NumberField({ required: true, integer: true, min: 1, initial: 1 }),
      height: new NumberField({ required: true, integer: true, min: 1, initial: 1 }),
      hp: new NumberField({ required: true, integer: true, min: 1, initial: 4 }),
      power: new NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      role: new StringField({ required: true, choices: ROOM_ROLES, initial: "other" }),
      neighborEffect: new SchemaField({
        enabled: new BooleanField({ initial: false }),
        stat: new StringField({ required: true, choices: NEIGHBOR_STATS, initial: "shield" }),
        value: new NumberField({ required: true, integer: true, initial: 1 })
      })
    };
  }
}
