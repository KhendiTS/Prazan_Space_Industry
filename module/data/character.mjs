const { SchemaField, NumberField } = foundry.data.fields;

export class CharacterData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      skills: new SchemaField({
        gunnery: new NumberField({ required: true, integer: true, min: 0, max: 100, initial: 40 }),
        engineering: new NumberField({ required: true, integer: true, min: 0, max: 100, initial: 40 })
      }),
      // Cases parcourues par tour dans un vaisseau.
      speed: new NumberField({ required: true, integer: true, min: 0, initial: 3 }),
      hp: new SchemaField({
        value: new NumberField({ required: true, integer: true, min: 0, initial: 10 }),
        max: new NumberField({ required: true, integer: true, min: 1, initial: 10 })
      })
    };
  }
}
