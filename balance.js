// Every number that decides how hard the game is lives in this file.
// tools/simulate.js plays thousands of games with these same rules.
const Balance = {
  WIN_SQUARE: 100,
  MAX_LEVELS: [8, 8, 10],                          // weapon, armour, vitality

  // What each upgrade level gives you.
  maxHit: level => Math.round(10 * 1.55 ** level),
  block: level => 1 - 0.84 ** level,               // share of damage armour stops
  maxHealth: level => Math.round(100 * 1.2 ** level),
  // Cost to go from this level to the next. Every upgrade starts at 25 and its last level costs 38,400.
  price: (level, upgrade) => Math.round(25 * 1536 ** (level / (Balance.MAX_LEVELS[upgrade] - 1)) / 5) * 5,

  // Random loot. Every slain monster rolls once for each item. All of it is lost when the run ends.
  LOOT: [
    { id: 'chicken', name: 'Chicken Tenders', chance: 1 / 25 },   // restores a share of full health right away
    { id: 'sword', name: 'Excalibur', chance: 1 / 40 },           // takes the weapon's place for a while
    { id: 'armour', name: 'Old God Armor', chance: 1 / 40 },      // takes the armour's place for a while
    { id: 'ring', name: 'Ring of Wealth', chance: 1 / 100 },      // more gold for the rest of the run, one per run
  ],
  LOOT_LEVEL: 9,                                   // Excalibur and Old God Armor: one above Elder Runite
  LOOT_SQUARES: 10,                                // and how many squares they last
  CHICKEN: 0.25,
  RING: 2,
  // Nothing drops while you already have it. Looted gear can drop again from the first kill after it breaks.
  rollLoot: (held, random = Math.random) => Balance.LOOT.filter(l => random() < l.chance && !held[l.id]),

  // Elvargo flies over and burns you, which ends the run. Rolled on reaching each square except the last.
  FLYOVER: 1 / 1000,
  fliesOver: (square, random = Math.random) => square < Balance.WIN_SQUARE && random() < Balance.FLYOVER,

  isBoss: square => square % 10 === 0,

  monster(square) {
    const boss = square % 10 === 0;
    const health = 11 * 1.02 ** square * (1 + square * 0.05);
    const hit = 5 * 1.014 ** square * (1 + square * 0.03);
    return {
      boss,
      health: Math.round(health * (boss ? 3 : 1)),
      maxHit: Math.round(hit * (boss ? 1.5 : 1)),
      gold: square * (boss ? 10 : 1),
    };
  },

  // A blow lands for anything from 0 up to its maximum.
  roll: (max, random = Math.random) => Math.floor(random() * (max + 1)),
  rollAgainstArmour(max, armourLevel, random = Math.random) {
    return Math.round(Balance.roll(max, random) * (1 - Balance.block(armourLevel)));
  },
};
if (typeof module !== 'undefined') module.exports = Balance;
