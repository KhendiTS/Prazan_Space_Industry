import { DIFFICULTIES, OBSTACLES, generateMap, pickEnemies, spawnCells } from "../logic/encounter.mjs";
import { ENEMIES } from "../logic/enemies.mjs";
import { createEnemy } from "../prefabs.mjs";
import { shipTargetable } from "./actions.mjs";
import { openBattle } from "../apps/battle-panel.mjs";

const CELL = 100;
const t = (key, data) => game.i18n.format(key, data);

/** Couleurs des obstacles (carte de la scène et aperçu du dialogue). */
export const OBSTACLE_STYLE = {
  asteroid: { fill: "#8c8173", stroke: "#d6c7b0", alpha: 0.95 },
  wreck: { fill: "#b45f2a", stroke: "#ffb070", alpha: 0.9 },
  debris: { fill: "#9aa3ad", stroke: "#cfd6dd", alpha: 0.5 },
  nebula: { fill: "#9b4dff", stroke: "#d0a6ff", alpha: 0.28 }
};

/** Vaisseaux joueurs engagés dans un combat: côté joueur, hors drones, encore en état. */
export const combatPlayers = () => game.actors.filter((a) => a.type === "ship" && a.system.side === "player" && !a.system.drone.isDrone && a.system.hull.value > 0);

/** Combat en cours (réglage du monde) ou null. */
export const currentBattle = () => game.settings.get("prazan", "battle");

/** Plan complet de la rencontre pour une graine: carte, ennemis et départs (utilisé par l'aperçu et le lancement). */
export function planBattle({ seed, size, difficulty, playerCount }) {
  const map = generateMap({ seed, size, difficulty });
  const enemies = pickEnemies({ seed, difficulty, playerCount });
  return {
    map, enemies,
    playerCells: spawnCells({ cols: map.cols, rows: map.rows, side: "player", count: playerCount }),
    enemyCells: spawnCells({ cols: map.cols, rows: map.rows, side: "enemy", count: enemies.length })
  };
}

const drawingOf = (o) => {
  const style = OBSTACLE_STYLE[o.type];
  const big = o.w * o.h >= 4;
  return {
    x: o.x * CELL, y: o.y * CELL, locked: true, hidden: false,
    shape: { type: OBSTACLES[o.type].shape === "ellipse" ? "e" : "r", width: o.w * CELL, height: o.h * CELL },
    fillType: 1, fillColor: style.fill, fillAlpha: style.alpha, strokeWidth: 3, strokeColor: style.stroke, strokeAlpha: 0.9,
    text: big ? game.i18n.localize(`PRAZAN.Obstacle.${o.type}`) : "", fontSize: 28, textColor: "#ffffff",
    flags: { prazan: { obstacle: o.type } }
  };
};

/** Lance un combat (MJ): scène de combat, ennemis, jetons, tour 1. */
export async function launchBattle({ seed, size, difficulty }) {
  if (!game.user.isGM) return;
  if (currentBattle()) return ui.notifications.warn(t("PRAZAN.Encounter.AlreadyRunning"));
  const players = combatPlayers();
  if (!players.length) return ui.notifications.warn(t("PRAZAN.Encounter.NoPlayers"));
  const plan = planBattle({ seed, size, difficulty, playerCount: players.length });
  const { map } = plan;
  const previousSceneId = game.scenes.active?.id ?? null;

  const scene = await Scene.create({
    name: t("PRAZAN.Encounter.SceneName", { difficulty: game.i18n.localize(`PRAZAN.Difficulty.${difficulty}`), seed }),
    width: map.cols * CELL, height: map.rows * CELL, padding: 0, backgroundColor: "#04060d",
    grid: { type: 1, size: CELL, color: "#ffffff", alpha: 0.18 }, tokenVision: false, fog: { exploration: false }, navigation: true,
    drawings: map.obstacles.map(drawingOf),
    flags: { prazan: { battle: { seed, size, difficulty, cols: map.cols, rows: map.rows, obstacles: map.obstacles } } }
  });

  // ennemis du catalogue (niveaux Mk tirés selon leur difficulté), un nom différent par exemplaire
  const enemies = [];
  const seen = {};
  for (const key of plan.enemies) {
    const ship = await createEnemy(key, { random: true, flags: { prazan: { battleScene: scene.id } } });
    seen[key] = (seen[key] ?? 0) + 1;
    if (plan.enemies.filter((k) => k === key).length > 1) {
      const name = `${ENEMIES[key].name} ${seen[key]}`;
      await ship.update({ name, "prototypeToken.name": name });
    }
    enemies.push(ship);
  }

  // début de combat propre: drones rangés, tour 1, recharges et actions remises à zéro
  const everyone = game.actors.filter((a) => a.type === "ship");
  for (const ship of everyone) {
    const placements = ship.system.placements.map((p) => ({ ...p, cooldown: 0 }));
    await ship.update({
      "system.placements": placements, "system.moved": 0, "system.actions.engineer": 0, "system.boost.aim": false, "system.boost.evasion": false,
      ...(ship.system.drone.isDrone ? { "system.drone.deployed": false } : {})
    });
  }
  await game.settings.set("prazan", "round", 1);

  const docs = [];
  for (const [ships, cells] of [[players, plan.playerCells], [enemies, plan.enemyCells]]) {
    for (const [i, ship] of ships.entries()) {
      docs.push((await ship.getTokenDocument({ x: cells[i].x * CELL, y: cells[i].y * CELL })).toObject());
    }
  }
  await scene.createEmbeddedDocuments("Token", docs);

  await game.settings.set("prazan", "battle", { sceneId: scene.id, previousSceneId, enemyIds: enemies.map((e) => e.id), difficulty, seed });
  await scene.activate();
  await ChatMessage.create({
    content: [
      `<strong>⚔ ${t("PRAZAN.Encounter.Started", { difficulty: game.i18n.localize(`PRAZAN.Difficulty.${difficulty}`) })}</strong>`,
      t("PRAZAN.Encounter.Fleet", { players: players.length, enemies: enemies.map((e) => e.name).join(", ") }),
      `<strong>${t("PRAZAN.Chat.Round", { round: 1 })}</strong>`
    ].join("<br>")
  });
  openBattle(players[0]);
}

/** Termine le combat (MJ): revient à la scène d'avant; propose de supprimer la scène et les ennemis générés. */
export async function endBattle() {
  if (!game.user.isGM) return;
  const battle = currentBattle();
  if (!battle) return;
  const previous = game.scenes.get(battle.previousSceneId);
  const scene = game.scenes.get(battle.sceneId);
  const content = `<p>${t("PRAZAN.End.Prompt")}</p>
    <div class="form-group"><label><input type="checkbox" name="deleteEnemies" checked> ${t("PRAZAN.End.DeleteEnemies")}</label></div>
    ${scene && previous ? `<div class="form-group"><label><input type="checkbox" name="deleteScene" checked> ${t("PRAZAN.End.DeleteScene")}</label></div>` : ""}`;
  const choice = await foundry.applications.api.DialogV2.prompt({
    window: { title: t("PRAZAN.End.Title") }, content, rejectClose: false,
    ok: { label: t("PRAZAN.End.Confirm"), icon: "fa-solid fa-flag-checkered", callback: (ev, button) => new foundry.applications.ux.FormDataExtended(button.form).object }
  });
  if (!choice) return;
  if (previous) await previous.activate();
  await game.settings.set("prazan", "battle", null);
  if (choice.deleteEnemies) {
    const ids = battle.enemyIds.filter((id) => game.actors.get(id)?.getFlag("prazan", "battleScene") === battle.sceneId);
    if (ids.length) await Actor.deleteDocuments(ids);
  }
  if (choice.deleteScene && scene && previous) await scene.delete();
  await ChatMessage.create({ content: `<strong>🏁 ${t("PRAZAN.End.Done")}</strong>` });
}
