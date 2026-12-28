// Génère les compendiums « Catalogue Prazan » (packs/catalogue, depuis module/logic/catalog.mjs) et « Ennemis Prazan » (packs/ennemis, depuis module/logic/enemies.mjs).
// Usage: npm install && npm run build:packs   (les sources JSON lisibles vont dans packs/_source/catalogue)
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { compilePack } from "@foundryvtt/foundryvtt-cli";
import { CATALOG, allItems } from "../module/logic/catalog.mjs";
import { ENEMY_KEYS, enemyActorData } from "../module/logic/enemies.mjs";

const SRC = fileURLToPath(new URL("../packs/_source/catalogue/", import.meta.url));
const OUT = fileURLToPath(new URL("../packs/catalogue", import.meta.url));

/** Identifiant stable de 16 caractères (les mêmes objets gardent le même id à chaque génération). */
const idOf = (key) => createHash("sha1").update(`prazan:${key}`).digest("base64").replace(/[^A-Za-z0-9]/g, "").slice(0, 16);

const FOLDERS = { engine: "Moteurs", reactor: "Générateurs", bridge: "Ponts", shield: "Boucliers", laser: "Canons laser", missile: "Lance-missiles", torpedo: "Lance-torpilles" };
const IMG = { engine: "icons/svg/upgrade.svg", reactor: "icons/svg/sun.svg", bridge: "icons/svg/eye.svg", shield: "icons/svg/shield.svg", laser: "icons/svg/lightning.svg", missile: "icons/svg/target.svg", torpedo: "icons/svg/explosion.svg" };
const folderKey = (line) => (line.kind === "weapon" ? line.type : line.kind);
const stats = { coreVersion: "14.371", systemId: "prazan", systemVersion: "0.1.0", createdTime: 0, modifiedTime: 0, lastModifiedBy: null };

rmSync(SRC, { recursive: true, force: true });
mkdirSync(SRC, { recursive: true });

const folderIds = {};
Object.entries(FOLDERS).forEach(([key, name], i) => {
  const _id = (folderIds[key] = idOf(`folder:${key}`));
  writeFileSync(`${SRC}folder_${key}.json`, JSON.stringify({ _id, name, type: "Item", folder: null, sorting: "a", sort: (i + 1) * 100, color: null, flags: {}, description: "", _stats: stats, _key: `!folders!${_id}` }, null, 2));
});

allItems().forEach(({ name, line, level, system }, i) => {
  const _id = idOf(`${line.id}:${level}`);
  const doc = {
    _id, name, type: "room", img: IMG[folderKey(line)], system,
    folder: folderIds[folderKey(line)], sort: i * 100, ownership: { default: 0 }, flags: {}, effects: [], _stats: stats,
    _key: `!items!${_id}`
  };
  writeFileSync(`${SRC}${line.id}_mk${level}.json`, JSON.stringify(doc, null, 2));
});

rmSync(OUT, { recursive: true, force: true });
await compilePack(SRC, OUT, { log: false });
console.log(`${CATALOG.length} lignes, ${allItems().length} objets -> ${OUT}`);

// Compendium d'acteurs: les ennemis du catalogue, salles embarquées et déjà placées (mêmes ids à chaque génération).
const ENEMY_SRC = fileURLToPath(new URL("../packs/_source/ennemis/", import.meta.url));
const ENEMY_OUT = fileURLToPath(new URL("../packs/ennemis", import.meta.url));
rmSync(ENEMY_SRC, { recursive: true, force: true });
mkdirSync(ENEMY_SRC, { recursive: true });
ENEMY_KEYS.forEach((enemyKey, i) => {
  const { actor, items } = enemyActorData(enemyKey, (k) => idOf(k));
  const _id = idOf(`actor:${enemyKey}`);
  const doc = {
    _id, ...actor, folder: null, sort: (i + 1) * 100, flags: {},
    items: items.map((item, n) => ({ ...item, img: "icons/svg/item-bag.svg", folder: null, sort: (n + 1) * 100, ownership: { default: 0 }, flags: {}, effects: [], _stats: stats, _key: `!actors.items!${_id}.${item._id}` })),
    effects: [], _stats: stats, _key: `!actors!${_id}`
  };
  writeFileSync(`${ENEMY_SRC}${enemyKey}.json`, JSON.stringify(doc, null, 2));
});
rmSync(ENEMY_OUT, { recursive: true, force: true });
await compilePack(ENEMY_SRC, ENEMY_OUT, { log: false });
console.log(`${ENEMY_KEYS.length} ennemis -> ${ENEMY_OUT}`);
