import { CharacterData } from "./data/character.mjs";
import { CharacterSheet } from "./sheets/character-sheet.mjs";

Hooks.once("init", () => {
  CONFIG.Actor.dataModels.character = CharacterData;

  foundry.documents.collections.Actors.unregisterSheet("core", foundry.appv1.sheets.ActorSheet);
  foundry.documents.collections.Actors.registerSheet("prazan", CharacterSheet, {
    types: ["character"],
    makeDefault: true,
    label: "PRAZAN.SheetCharacter"
  });
});
