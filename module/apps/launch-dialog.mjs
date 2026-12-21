import { DIFFICULTY_KEYS, SIZE_KEYS, OBSTACLE_KEYS, ENEMY_COST, OBSTACLES, randomSeed } from "../logic/encounter.mjs";
import { ENEMIES } from "../logic/enemies.mjs";
import { OBSTACLE_STYLE, combatPlayers, launchBattle, planBattle } from "../combat/encounter.mjs";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

/** Aperçu SVG de la carte: obstacles, zones de départ, vaisseaux joueurs (bleu) et ennemis (rouge). */
function previewSvg({ map, playerCells, enemyCells }) {
  const shapes = map.obstacles.map((o) => {
    const s = OBSTACLE_STYLE[o.type];
    const attrs = `fill="${s.fill}" fill-opacity="${s.alpha}" stroke="${s.stroke}" stroke-width="0.08"`;
    return OBSTACLES[o.type].shape === "ellipse"
      ? `<ellipse cx="${o.x + o.w / 2}" cy="${o.y + o.h / 2}" rx="${o.w / 2}" ry="${o.h / 2}" ${attrs}/>`
      : `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" ${attrs}/>`;
  });
  const dot = (c, color) => `<circle cx="${c.x + 0.5}" cy="${c.y + 0.5}" r="0.38" fill="${color}" stroke="#fff" stroke-width="0.06"/>`;
  return `<svg viewBox="0 0 ${map.cols} ${map.rows}" class="launch-map" role="img">
    <rect width="${map.cols}" height="${map.rows}" fill="#04060d"/>
    ${shapes.join("")}
    ${playerCells.map((c) => dot(c, "#3b82f6")).join("")}${enemyCells.map((c) => dot(c, "#ef4444")).join("")}
  </svg>`;
}

/** Dialogue « Lancer un combat »: difficulté, taille, graine, aperçu de la carte et des ennemis. */
export class LaunchDialog extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "prazan-launch",
    classes: ["prazan", "launch"],
    window: { title: "PRAZAN.Encounter.Title", resizable: true },
    position: { width: 560, height: "auto" },
    actions: { reroll: LaunchDialog.#onReroll, start: LaunchDialog.#onStart }
  };

  static PARTS = { body: { template: "systems/prazan/templates/apps/launch-dialog.hbs" } };

  difficulty = "normal";
  size = "medium";
  seed = randomSeed();

  async _prepareContext() {
    const playerCount = combatPlayers().length;
    const plan = planBattle({ seed: this.seed, size: this.size, difficulty: this.difficulty, playerCount: Math.max(1, playerCount) });
    const counts = {};
    for (const k of plan.enemies) counts[k] = (counts[k] ?? 0) + 1;
    return {
      seed: this.seed, playerCount,
      difficulties: DIFFICULTY_KEYS.map((key) => ({ key, label: game.i18n.localize(`PRAZAN.Difficulty.${key}`), selected: key === this.difficulty })),
      sizes: SIZE_KEYS.map((key) => ({ key, label: game.i18n.localize(`PRAZAN.MapSize.${key}`), selected: key === this.size })),
      svg: previewSvg(plan),
      legend: OBSTACLE_KEYS.map((key) => ({ key, label: game.i18n.localize(`PRAZAN.Obstacle.${key}`), hint: game.i18n.localize(`PRAZAN.Obstacle.${key}Hint`), color: OBSTACLE_STYLE[key].fill })),
      enemies: Object.entries(counts).map(([key, n]) => ({ n, name: ENEMIES[key].name, stars: "★".repeat(ENEMIES[key].difficulty) })),
      threat: plan.enemies.reduce((sum, k) => sum + ENEMY_COST[k], 0)
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const el = this.element;
    el.querySelector("[name=difficulty]").addEventListener("change", (ev) => { this.difficulty = ev.target.value; this.render(); });
    el.querySelector("[name=size]").addEventListener("change", (ev) => { this.size = ev.target.value; this.render(); });
    el.querySelector("[name=seed]").addEventListener("change", (ev) => {
      const n = Number.parseInt(ev.target.value, 10);
      if (Number.isFinite(n) && n >= 0) this.seed = n;
      this.render();
    });
  }

  static #onReroll() {
    this.seed = randomSeed();
    this.render();
  }

  static async #onStart() {
    const { difficulty, size, seed } = this;
    await this.close();
    await launchBattle({ difficulty, size, seed });
  }
}

let dialog = null;

export function openLaunchDialog() {
  dialog ??= new LaunchDialog();
  dialog.render({ force: true });
  return dialog;
}
