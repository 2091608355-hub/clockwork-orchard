'use strict';
/* The Clockwork Orchard - card, relic and potion definitions.
   Every card is plain data. The battle engine interprets the effect fields:
   dmg, hits, block, draw, energy, poison, weak, vuln, str, dex, heal,
   thorns, regen, exhaust, retain, and a few named specials. The "up"
   object overrides fields when the card has been upgraded at a rest site. */

const CARDS = {
  // ---- starter deck ----
  prune:      { name: 'Prune', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: 'shears',
                eff: { dmg: 6 }, up: { dmg: 9 }, desc: 'Deal {dmg} damage.' },
  barkplate:  { name: 'Bark Plate', cost: 1, type: 'skill', rarity: 'starter', target: 'self', icon: 'bark',
                eff: { block: 5 }, up: { block: 8 }, desc: 'Gain {block} Block.' },

  // ---- common ----
  sawtooth:   { name: 'Sawtooth Edge', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'saw',
                eff: { dmg: 4, hits: 2 }, up: { dmg: 5 }, desc: 'Deal {dmg} damage {hits} times.' },
  seedbomb:   { name: 'Seed Bomb', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'seed',
                eff: { dmg: 3, poison: 4 }, up: { dmg: 4, poison: 6 }, desc: 'Deal {dmg} damage. Apply {poison} Poison.' },
  nettle:     { name: 'Nettle Sting', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', icon: 'nettle',
                eff: { dmg: 3, weak: 1 }, up: { dmg: 4, weak: 2 }, desc: 'Deal {dmg} damage. Apply {weak} Weak.' },
  spade:      { name: 'Iron Spade', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'spade',
                eff: { dmg: 8 }, up: { dmg: 11 }, desc: 'Deal {dmg} damage.' },
  shears:     { name: 'Brass Shears', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'shears',
                eff: { dmg: 5, vuln: 2 }, up: { dmg: 7, vuln: 3 }, desc: 'Deal {dmg} damage. Apply {vuln} Vulnerable.' },
  sprout:     { name: 'Quick Sprout', cost: 0, type: 'attack', rarity: 'common', target: 'enemy', icon: 'sprout',
                eff: { dmg: 4, retain: true }, up: { dmg: 6 }, desc: 'Retain. Deal {dmg} damage.' },
  bees:       { name: 'Bee Swarm', cost: 1, type: 'attack', rarity: 'common', target: 'all', icon: 'bee',
                eff: { dmg: 4 }, up: { dmg: 6 }, desc: 'Deal {dmg} damage to ALL enemies.' },
  hedge:      { name: 'Hedge Wall', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'hedge',
                eff: { block: 7 }, up: { block: 10 }, desc: 'Gain {block} Block.' },
  mulch:      { name: 'Deep Mulch', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'mulch',
                eff: { block: 6, retain: true }, up: { block: 9 }, desc: 'Retain. Gain {block} Block.' },
  rootwall:   { name: 'Root Wall', cost: 2, type: 'skill', rarity: 'common', target: 'self', icon: 'roots',
                eff: { block: 13 }, up: { block: 17 }, desc: 'Gain {block} Block.' },
  watering:   { name: 'Watering Can', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'can',
                eff: { draw: 2 }, up: { draw: 3 }, desc: 'Draw {draw} cards.' },
  compost:    { name: 'Compost Heap', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: 'compost',
                eff: { energy: 1, exhaust: true }, up: { energy: 2 }, desc: 'Gain {energy} Energy. Exhaust.' },
  sunlight:   { name: 'First Sunlight', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'sun',
                eff: { energy: 1, draw: 1, exhaust: true }, up: { draw: 2 }, desc: 'Gain {energy} Energy. Draw {draw}. Exhaust.' },
  graft:      { name: 'Careful Graft', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'graft',
                eff: { block: 4, heal: 3, exhaust: true }, up: { block: 6, heal: 5 }, desc: 'Gain {block} Block. Heal {heal}. Exhaust.' },
  pesticide:  { name: 'Pesticide Mist', cost: 1, type: 'skill', rarity: 'common', target: 'all', icon: 'mist',
                eff: { poison: 5 }, up: { poison: 7 }, desc: 'Apply {poison} Poison to ALL enemies.' },

  // ---- uncommon ----
  chainsaw:   { name: 'Orchard Chainsaw', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'chainsaw',
                eff: { dmg: 14 }, up: { dmg: 18 }, desc: 'Deal {dmg} damage.' },
  thornvine:  { name: 'Thorn Vine', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'vine',
                eff: { dmg: 2, hits: 4 }, up: { dmg: 3 }, desc: 'Deal {dmg} damage {hits} times.' },
  goldenshears:{ name: 'Golden Shears', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'shears',
                eff: { dmg: 7, special: 'perRelic' }, up: { dmg: 9 }, desc: 'Deal {dmg} damage, +2 for each Relic you own.' },
  acidrain:   { name: 'Acid Rain', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', icon: 'rain',
                eff: { dmg: 3, poison: 8 }, up: { dmg: 5, poison: 10 }, desc: 'Deal {dmg} damage and apply {poison} Poison to ALL enemies.' },
  fertilizer: { name: 'Rich Fertilizer', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'bag',
                eff: { str: 2 }, up: { str: 3 }, desc: 'Gain {str} Strength.' },
  orchardshield:{ name: 'Orchard Aegis', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'shield',
                eff: { dex: 2 }, up: { dex: 3 }, desc: 'Gain {dex} Dexterity.' },
  bramble:    { name: 'Bramble Coat', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'bramble',
                eff: { thorns: 3 }, up: { thorns: 5 }, desc: 'Gain {thorns} Thorns.' },
  irrigation: { name: 'Irrigation Lines', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'pipes',
                eff: { block: 4, draw: 2 }, up: { block: 6, draw: 3 }, desc: 'Gain {block} Block. Draw {draw} cards.' },
  overwind:   { name: 'Overwind Spring', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'spring',
                eff: { energy: 2, draw: 1, exhaust: true }, up: { energy: 3 }, desc: 'Gain {energy} Energy. Draw {draw}. Exhaust.' },
  secondspring:{ name: 'Second Spring', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'blossom',
                eff: { heal: 8, draw: 1, exhaust: true }, up: { heal: 12, draw: 2 }, desc: 'Heal {heal}. Draw {draw}. Exhaust.' },

  // ---- rare ----
  pumpkin:    { name: 'Giant Pumpkin', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', icon: 'pumpkin',
                eff: { dmg: 30 }, up: { dmg: 38 }, desc: 'Deal {dmg} damage.' },
  perfectprune:{ name: 'Perfect Prune', cost: 1, type: 'attack', rarity: 'rare', target: 'enemy', icon: 'shears',
                eff: { dmg: 8, special: 'poisonFinisher' }, up: { dmg: 11 }, desc: 'Deal {dmg} damage, +2 for each Poison on the target.' },
  seasons:    { name: 'Four Seasons', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: 'seasons',
                eff: { dmg: 11, poison: 5, heal: 5, exhaust: true }, up: { dmg: 14, poison: 7, heal: 7 },
                desc: 'Deal {dmg} damage and apply {poison} Poison to ALL enemies. Heal {heal}. Exhaust.' },
  mothergear: { name: 'Mother Gear', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: 'gear',
                eff: { special: 'energyEachTurn' }, up: { costDown: 1 }, desc: 'Gain 1 extra Energy at the start of each turn.' },
  clockheart: { name: 'Clockwork Heart', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: 'heart',
                eff: { regen: 4, str: 1 }, up: { regen: 6, str: 2 }, desc: 'Gain {regen} Regen and {str} Strength.' },
  timebloom:  { name: 'Time Bloom', cost: 0, type: 'skill', rarity: 'rare', target: 'self', icon: 'bloom',
                eff: { draw: 3, exhaust: true }, up: { draw: 4 }, desc: 'Draw {draw} cards. Exhaust.' },
};

const RELICS = {
  brasscan:    { name: 'Brass Watering Can', icon: 'can',    desc: 'Heal 2 HP after each battle.' },
  luckygear:   { name: 'Lucky Gear',        icon: 'gear',   desc: 'Gain 1 Energy on the first turn of each battle.' },
  seedpouch:   { name: 'Seed Pouch',        icon: 'seed',   desc: 'Draw 1 extra card on the first turn of each battle.' },
  goldenapple: { name: 'Golden Apple',      icon: 'apple',  desc: 'Raise Max HP by 10 and heal 10.' },
  merchantcog: { name: 'Merchant Cog',      icon: 'cog',    desc: 'Shop prices are 25% lower.' },
  whetstone:   { name: 'Whetstone',         icon: 'stone',  desc: 'Start each battle with 1 Strength.' },
  barkcharm:   { name: 'Bark Charm',        icon: 'bark',   desc: 'Start each battle with 7 Block.' },
  poisonvial:  { name: 'Poison Vial',       icon: 'vial',   desc: 'ALL enemies start each battle with 3 Poison.' },
  thorngloves: { name: 'Thorn Gloves',      icon: 'glove',  desc: 'Your first Attack each battle deals 5 extra damage.' },
  hourglass:   { name: 'Orchard Hourglass', icon: 'glass',  desc: 'Gain 8 Block whenever you shuffle your discard pile.' },
};

const POTIONS = {
  heal:    { name: 'Sap Tonic',     icon: 'vial',  desc: 'Heal 15 HP.' },
  energy:  { name: 'Wound Spring',  icon: 'spring', desc: 'Gain 2 Energy.' },
  block:   { name: 'Bark Elixir',   icon: 'bark',  desc: 'Gain 12 Block.' },
  str:     { name: 'Fertilizer Shot', icon: 'bag', desc: 'Gain 2 Strength.' },
  poison:  { name: 'Pesticide Flask', icon: 'mist', desc: 'Apply 10 Poison to ALL enemies.' },
  draw:    { name: 'Pollen Snuff',  icon: 'blossom', desc: 'Draw 3 cards.' },
};

/* A card instance in a deck is { id, up } so upgrades travel with the card. */
function makeCard(id, upgraded) { return { id: id, up: !!upgraded }; }
function cardDef(inst) { return CARDS[inst.id]; }
function cardCost(inst) {
  const def = cardDef(inst);
  if (inst.up && def.up && def.up.costDown) return Math.max(0, def.cost - def.up.costDown);
  return def.cost;
}
function cardEffect(inst) {
  const def = cardDef(inst);
  const eff = Object.assign({}, def.eff);
  if (inst.up && def.up) {
    for (const key of Object.keys(def.up)) {
      if (key !== 'costDown') eff[key] = def.up[key];
    }
  }
  return eff;
}
function cardTitle(inst) { return cardDef(inst).name + (inst.up ? '+' : ''); }
function describeCard(inst) {
  const eff = cardEffect(inst);
  return cardDef(inst).desc.replace(/\{(\w+)\}/g, function (m, key) {
    return eff[key] !== undefined ? String(eff[key]) : m;
  });
}
function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(makeCard('prune'));
  for (let i = 0; i < 4; i++) deck.push(makeCard('barkplate'));
  deck.push(makeCard('seedbomb'));
  return deck;
}
function draftPoolIds() {
  return Object.keys(CARDS).filter(function (id) { return CARDS[id].rarity !== 'starter'; });
}
