// Every number that decides how hard the game is lives in this file.
// tools/simulate.js plays thousands of games with these same rules.
const Balance = {
  WIN_SQUARE: 100,
  MAX_LEVELS: [8, 8, 10],                          // weapon, armour, vitality

  // What each upgrade level gives you.
  maxHit: level => Math.round(10 * 1.55 ** level),
  block: level => 1 - 0.84 ** level,               // share of damage armour stops
  maxHealth: level => Math.round(100 * 1.2 ** level),
  // Cost to go from this level to the next. Every upgrade starts at 25 and its last level costs 12,800.
  price: (level, upgrade) => Math.round(25 * 512 ** (level / (Balance.MAX_LEVELS[upgrade] - 1)) / 5) * 5,

  isBoss: square => square % 10 === 0,

  monster(square) {
    const boss = square % 10 === 0;
    const health = 11 * 1.02 ** square * (1 + square * 0.05);
    const hit = 5 * 1.01 ** square * (1 + square * 0.03);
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
