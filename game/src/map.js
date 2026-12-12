'use strict';
/* Map generation and events for The Clockwork Orchard.
   A run climbs 11 branching rows and then faces the boss. Row 5 is all
   treasure, row 10 is all rest sites before the boss, matching the rhythm
   players expect from the genre. Everything is driven by a seeded RNG so
   ?seed=123 replays the same orchard. */

function hashSeedString(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function makeRng(seed) {
  let state = (typeof seed === 'number' ? seed : hashSeedString(seed)) >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return function () {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rngInt(rng, min, max) { return min + Math.floor(rng() * (max - min + 1)); }
function rngPick(rng, list) { return list[Math.floor(rng() * list.length)]; }
function shuffleInPlace(rng, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
  }
  return list;
}

const MAP_ROWS = 11; /* plus the boss row on top */
const NODE_ICONS = {
  battle: 'sword', elite: 'skull', event: 'question', rest: 'campfire',
  shop: 'shop', treasure: 'chest', boss: 'crown',
};
const NODE_LABELS = {
  battle: 'Battle', elite: 'Elite', event: 'Mystery', rest: 'Rest Site',
  shop: 'Shop', treasure: 'Treasure', boss: 'The Orchard Mother',
};

function pickNodeType(rng, row) {
  if (row === 0) return 'battle';
  if (row === 5) return 'treasure';
  if (row === MAP_ROWS - 1) return 'rest';
  const roll = rng();
  if (row >= 3 && roll < 0.13) return 'elite';
  if (roll < 0.30) return 'event';
  if (roll < 0.42) return 'rest';
  if (roll < 0.54) return 'shop';
  return 'battle';
}

function generateMap(rng) {
  const rows = [];
  let nextId = 0;
  for (let row = 0; row < MAP_ROWS; row++) {
    const count = row === 0 ? 3 : rngInt(rng, 3, 4);
    const nodes = [];
    let shopsInRow = 0, restsInRow = 0;
    for (let col = 0; col < count; col++) {
      let type = pickNodeType(rng, row);
      if (type === 'shop' && shopsInRow >= 1) type = 'battle';
      if (type === 'rest' && restsInRow >= 1) type = 'event';
      if (type === 'shop') shopsInRow++;
      if (type === 'rest') restsInRow++;
      const spread = count === 1 ? 0.5 : col / (count - 1);
      nodes.push({
        id: nextId++, row: row, col: col, type: type,
        x: 0.12 + spread * 0.76 + (rng() - 0.5) * 0.05,
        next: [], visited: false,
      });
    }
    rows.push(nodes);
  }
  const boss = { id: nextId++, row: MAP_ROWS, col: 0, type: 'boss', x: 0.5, next: [], visited: false };
  rows.push([boss]);

  /* Connect each row to the next: every node gets 1-2 outgoing paths to
     nearby nodes above, and every node above is guaranteed an incoming
     path, so the whole map is climbable. */
  for (let row = 0; row < rows.length - 1; row++) {
    const here = rows[row], above = rows[row + 1];
    for (const node of here) {
      const sorted = above.slice().sort(function (a, b) {
        return Math.abs(a.x - node.x) - Math.abs(b.x - node.x);
      });
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.45 && Math.abs(sorted[1].x - node.x) < 0.34) {
        node.next.push(sorted[1].id);
      }
    }
    for (const target of above) {
      const hasIncoming = here.some(function (n) { return n.next.indexOf(target.id) >= 0; });
      if (!hasIncoming) {
        const nearest = here.slice().sort(function (a, b) {
          return Math.abs(a.x - target.x) - Math.abs(b.x - target.x);
        })[0];
        if (nearest.next.indexOf(target.id) < 0) nearest.next.push(target.id);
      }
    }
  }
  const byId = {};
  for (const rowNodes of rows) for (const node of rowNodes) byId[node.id] = node;
  return { rows: rows, byId: byId, bossId: boss.id };
}

/* Events: options carry effect codes the main screen interprets:
   heal, loseHp, gold, maxHp, relic, potion, cardRare, upgradeRandom,
   removeRandom, gamble (coin flip for gold or pain), nothing. */
const EVENTS = [
  { title: 'The Wishing Well', icon: 'drop',
    text: 'A brass well hums in a clearing. Gears turn far below, and the water smells of rain and pennies.',
    options: [
      { label: 'Toss in 30 gold', desc: 'Something glitters back.', effects: [['gold', -30], ['relic']] },
      { label: 'Drink deep', desc: 'Heal 18 HP.', effects: [['heal', 18]] },
      { label: 'Walk away', desc: 'Nothing happens.', effects: [['nothing']] },
    ] },
  { title: 'Abandoned Greenhouse', icon: 'sprout',
    text: 'Glass panes, warm air, and rows of seedlings still ticking over on their own. One bed is marked with your name.',
    options: [
      { label: 'Take the marked seedling', desc: 'Gain a rare card.', effects: [['cardRare']] },
      { label: 'Rest among the rows', desc: 'Heal 12 HP and gain a potion.', effects: [['heal', 12], ['potion']] },
      { label: 'Strip the copper pipes', desc: 'Gain 70 gold, lose 6 HP.', effects: [['gold', 70], ['loseHp', 6]] },
    ] },
  { title: 'The Clockwork Beekeeper', icon: 'bee',
    text: 'A round brass keeper tends hives that buzz in perfect time. "Trade?" it clicks. "Or taste?"',
    options: [
      { label: 'Taste the honey', desc: 'Heal 10 HP, gain 4 Max HP.', effects: [['heal', 10], ['maxHp', 4]] },
      { label: 'Buy a jar (40 gold)', desc: 'Gain a relic.', effects: [['gold', -40], ['relic']] },
      { label: 'Ask about the Mother', desc: 'Upgrade a random card.', effects: [['upgradeRandom']] },
    ] },
  { title: 'Rusty Fountain', icon: 'mist',
    text: 'The fountain sprays in a slow spiral. Coins from a hundred gardeners shine under the water.',
    options: [
      { label: 'Fish for coins', desc: 'Gain 55 gold, lose 5 HP.', effects: [['gold', 55], ['loseHp', 5]] },
      { label: 'Wash your tools', desc: 'Remove a random card from your deck.', effects: [['removeRandom']] },
      { label: 'Leave it be', desc: 'Nothing happens.', effects: [['nothing']] },
    ] },
  { title: 'The Talking Scarecrow', icon: 'question',
    text: '"Heads or tails, gardener?" The scarecrow spins a golden gear on one straw finger.',
    options: [
      { label: 'Flip the gear', desc: 'Win 90 gold, or lose 10 HP.', effects: [['gamble']] },
      { label: 'Trade stories', desc: 'Heal 8 HP.', effects: [['heal', 8]] },
    ] },
  { title: 'Seed Vault', icon: 'seed',
    text: 'A vault door stands ajar. Inside: labeled drawers, a sleeping alarm bell, and one drawer glowing faintly.',
    options: [
      { label: 'Open the glowing drawer', desc: 'Gain a rare card, lose 7 HP.', effects: [['cardRare'], ['loseHp', 7]] },
      { label: 'Take the plain drawers', desc: 'Gain 45 gold and a potion.', effects: [['gold', 45], ['potion']] },
    ] },
  { title: 'Broken Irrigation', icon: 'pipes',
    text: 'A burst main floods the path. Your wrench hand twitches. The orchard, for once, seems to be asking.',
    options: [
      { label: 'Fix it properly', desc: 'Gain 6 Max HP and heal 6.', effects: [['maxHp', 6], ['heal', 6]] },
      { label: 'Patch it fast', desc: 'Gain 35 gold.', effects: [['gold', 35]] },
      { label: 'Splash through', desc: 'Lose 4 HP, gain a potion.', effects: [['loseHp', 4], ['potion']] },
    ] },
];
