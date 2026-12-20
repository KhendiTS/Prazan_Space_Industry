/** Score de tir: compétence du tireur + précision de l'arme - évasion de la cible. */
export function shotScore({ skill, accuracy, evasion }) {
  return skill + accuracy - evasion;
}

/**
 * Résultat d'un jet d100 contre un score.
 * 90-100: échec critique. 1-10 et ≤ score: réussite critique. ≤ score: touché. Sinon raté.
 */
export function outcomeOf(roll, score) {
  if (roll >= 90) return "fumble";
  if (roll <= score) return roll <= 10 ? "crit" : "hit";
  return "miss";
}

export function damageOf(outcome, base) {
  if (outcome === "crit") return base * 2;
  if (outcome === "hit") return base;
  return 0;
}

/** Chance (en %) qu'un tir déclenche un incendie dans la salle touchée. */
export function fireChance(outcome) {
  if (outcome === "crit") return 40;
  if (outcome === "hit") return 10;
  return 0;
}

/** Applique des dégâts à une salle: le bouclier absorbe d'abord, l'excédent après 0 PV va à la coque. */
export function applyDamage({ hp, shield }, damage) {
  const absorbed = Math.min(shield, damage);
  const through = damage - absorbed;
  const hpLost = Math.min(hp, through);
  return { absorbed, hpLost, hp: hp - hpLost, broken: hp - hpLost === 0 && through > 0, overflow: through - hpLost };
}

export function tickCooldown(n) {
  return Math.max(0, n - 1);
}
