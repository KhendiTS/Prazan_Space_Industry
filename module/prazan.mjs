import { CharacterData } from "./data/character.mjs";
import { ShipData } from "./data/ship.mjs";
import { RoomData } from "./data/room.mjs";
import { CharacterSheet } from "./sheets/character-sheet.mjs";
import { ShipSheet, registerShipHooks } from "./sheets/ship-sheet.mjs";
import { RoomSheet } from "./sheets/room-sheet.mjs";

Hooks.once("init", () => {
  CONFIG.Actor.dataModels.character = CharacterData;
  CONFIG.Actor.dataModels.ship = ShipData;
  CONFIG.Item.dataModels.room = RoomData;

  const { Actors, Items } = foundry.documents.collections;
  Actors.unregisterSheet("core", foundry.appv1.sheets.ActorSheet);
  Actors.registerSheet("prazan", CharacterSheet, {
    types: ["character"],
    makeDefault: true,
    label: "PRAZAN.SheetCharacter"
  });
  Actors.registerSheet("prazan", ShipSheet, {
    types: ["ship"],
    makeDefault: true,
    label: "PRAZAN.SheetShip"
  });

  Items.unregisterSheet("core", foundry.appv1.sheets.ItemSheet);
  Items.registerSheet("prazan", RoomSheet, {
    types: ["room"],
    makeDefault: true,
    label: "PRAZAN.SheetRoom"
  });

  registerShipHooks();
});
