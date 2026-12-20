/**
 * Types d'armes.
 * - laser: touche toujours (100 %), le bouclier de la salle l'arrête normalement, les dégâts montent avec l'énergie allouée.
 * - torpille: gros dégâts de zone (salles voisines), jet de l'artificier, la cible peut esquiver (1 point de mouvement).
 * - missile: jet de l'artificier, une partie du bouclier est ignorée.
 */
export const WEAPON_TYPES = ["laser", "torpedo", "missile"];

/** Énergie supplémentaire maximale qu'on peut allouer à un laser, et dégâts gagnés par point d'énergie. */
export const LASER_MAX_ENERGY = 3;
export const LASER_DAMAGE_PER_ENERGY = 1;

/** Part du bouclier ignorée par un missile (en %), arrondie au bouclier restant vers le haut. */
export const MISSILE_SHIELD_IGNORED = 50;

/** Part des dégâts de la torpille subie par chaque salle voisine de la cible (en %), arrondie au supérieur. */
export const TORPEDO_SPLASH = 50;

/** Bonus d'évasion donné par une manœuvre d'esquive contre une torpille, et son coût en points de mouvement. */
export const TORPEDO_DODGE_BONUS = 20;
export const TORPEDO_DODGE_COST = 1;

export const WEAPON_ICONS = { laser: "fa-bolt-lightning", torpedo: "fa-bomb", missile: "fa-rocket" };

export const typeOf = (weapon) => (WEAPON_TYPES.includes(weapon?.type) ? weapon.type : "laser");

/** Dégâts d'un laser: base plus l'énergie allouée en plus (bornée). */
export function laserDamage(base, energy) {
  return base + LASER_DAMAGE_PER_ENERGY * Math.min(LASER_MAX_ENERGY, Math.max(0, energy));
}

/** Bouclier qui compte contre ce type d'arme: le missile en ignore une partie, les autres le subissent en entier. */
export function effectiveShield(type, shield) {
  if (type !== "missile") return shield;
  return shield - Math.floor((shield * MISSILE_SHIELD_IGNORED) / 100);
}

/** Dégâts d'éclaboussure sur une salle voisine d'une torpille. */
export function splashDamage(damage) {
  return Math.ceil((damage * TORPEDO_SPLASH) / 100);
}

/** Un laser touche toujours; les autres armes lancent le d100 contre le score de tir. */
export const needsRoll = (type) => type !== "laser";

/** Une esquive est possible s'il reste au moins 1 point de mouvement et que quelqu'un pilote. */
export function canDodge({ budget, moved, hasPilot, hull }) {
  return hull > 0 && hasPilot && budget - moved >= TORPEDO_DODGE_COST;
}
