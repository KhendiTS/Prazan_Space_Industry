import { CharacterData } from "./data/character.mjs";
import { ShipData } from "./data/ship.mjs";
import { RoomData } from "./data/room.mjs";
import { CharacterSheet } from "./sheets/character-sheet.mjs";
import { ShipSheet, registerShipHooks } from "./sheets/ship-sheet.mjs";
import { RoomSheet } from "./sheets/room-sheet.mjs";
import { openBattle, refreshBattle, setBattleTarget } from "./apps/battle-panel.mjs";
import { openShipMap, refreshShipMap } from "./apps/ship-map.mjs";
import { registerSocket, endTurn, resolveFire } from "./combat/actions.mjs";
import { createPrefab } from "./prefabs.mjs";
import { placeAllTokens, registerMapHooks } from "./combat/map.mjs";
import { openLaunchDialog } from "./apps/launch-dialog.mjs";
import { endBattle, launchBattle } from "./combat/encounter.mjs";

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

  game.settings.register("prazan", "round", { scope: "world", config: false, type: Number, default: 1 });
  game.settings.register("prazan", "battle", { scope: "world", config: false, type: Object, default: null });
  game.prazan = { openBattle, openShipMap, endTurn, createPrefab, resolveFire, placeAllTokens, openLaunchDialog, launchBattle, endBattle };
  registerMapHooks();
});

Hooks.once("ready", () => registerSocket());

// Cibler un jeton ennemi sur la carte (touche T ou icône de cible) le choisit comme cible dans le panneau de combat.
Hooks.on("targetToken", (user, token, targeted) => {
  if (targeted && user.id === game.user.id) setBattleTarget(token.actor?.id);
});

// Tient le panneau de combat à jour quand un vaisseau, une salle ou le tour change.
for (const hook of ["updateActor", "updateItem", "createActor", "deleteActor", "createItem", "deleteItem", "updateSetting", "updateToken", "createToken", "deleteToken"]) {
  Hooks.on(hook, () => { refreshBattle(); refreshShipMap(); });
}
