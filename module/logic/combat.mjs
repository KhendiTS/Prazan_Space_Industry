import { neighborsOf } from "./grid.mjs";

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

/** Actions de l'ingénieur par tour et chance (en %) qu'un feu gagne une salle voisine en fin de tour. */
export const ENGINEER_ACTIONS = 2;
export const SPREAD_CHANCE = 30;

/** Applique un bonus au jet d100 (un bonus vaut -10: plus le jet est bas, mieux c'est). Reste entre 1 et 100. */
export function boostedRoll(roll, modifier) {
  return Math.min(100, Math.max(1, roll + modifier));
}

/**
 * Fin de tour: chaque salle en feu perd 1 PV (à 0 elle tombe en panne) et peut enflammer ses voisines en état ok.
 * `d100` est une fonction qui renvoie un jet. Renvoie les nouveaux placements et la liste des événements.
 */
export function burnTurn(placements, rooms, d100) {
  const next = placements.map((p) => ({ ...p }));
  const events = [];
  for (const burning of placements.filter((p) => p.status === "feu")) {
    const self = next.find((p) => p.id === burning.id);
    self.hp = Math.max(0, self.hp - 1);
    events.push({ type: "burn", id: self.id, hp: self.hp });
    if (self.hp === 0) {
      self.status = "panne";
      events.push({ type: "burnedOut", id: self.id });
    }
    for (const id of neighborsOf(burning.id, placements, rooms)) {
      const neighbor = next.find((p) => p.id === id);
      if (neighbor.status === "ok" && d100() <= SPREAD_CHANCE) {
        neighbor.status = "feu";
        events.push({ type: "spread", id, from: burning.id });
      }
    }
  }
  return { placements: next, events };
}

const succeeded = (outcome) => outcome === "hit" || outcome === "crit";

/** Réparation: une réussite rend 3 PV (6 en critique) et sort une salle de la panne. */
export function repairRoom({ hp, status }, maxHp, outcome) {
  if (!succeeded(outcome)) return { hp, status };
  const newHp = Math.min(maxHp, hp + (outcome === "crit" ? 6 : 3));
  return { hp: newHp, status: status === "panne" && newHp > 0 ? "ok" : status };
}

/** Extinction: une réussite éteint le feu. */
export function extinguish({ status }, outcome) {
  return { status: status === "feu" && succeeded(outcome) ? "ok" : status };
}

/**
 * Arme armée pour le prochain tir: on garde la courante si elle peut encore tirer,
 * sinon la première qui le peut (null s'il n'y en a aucune).
 */
export function pickWeapon(weapons, currentId) {
  const usable = weapons.filter((w) => w.usable);
  return (usable.find((w) => w.id === currentId) ?? usable[0])?.id ?? null;
}
