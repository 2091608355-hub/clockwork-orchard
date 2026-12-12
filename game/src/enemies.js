'use strict';
/* Enemy definitions for The Clockwork Orchard.
   moves is the intent cycle the enemy repeats: each move is one of
   { kind:'atk', dmg, hits } { kind:'def', block } { kind:'buff', str }
   { kind:'debuff', weak, vuln } { kind:'atkdebuff', dmg, weak }.
   art picks the SVG body shape and palette used by art.js. */

const ENEMIES = {
  applebot:  { name: 'Apple Bot', hp: [24, 30], art: { shape: 'apple', body: '#c73e3a', belly: '#e8b04b', leaf: '#4d9e57' },
               moves: [{ kind: 'atk', dmg: 7 }, { kind: 'atk', dmg: 7 }, { kind: 'def', block: 8 }] },
  pearbot:   { name: 'Pear Sentry', hp: [30, 38], art: { shape: 'pear', body: '#9db84a', belly: '#e6d98a', leaf: '#3f7d44' },
               moves: [{ kind: 'def', block: 9 }, { kind: 'atk', dmg: 9 }, { kind: 'atk', dmg: 6, hits: 2 }] },
  grapebot:  { name: 'Grape Cluster', hp: [20, 26], art: { shape: 'grapes', body: '#7a4fa3', belly: '#b18fd6', leaf: '#4d9e57' },
               moves: [{ kind: 'atk', dmg: 4, hits: 3 }, { kind: 'debuff', weak: 1 }, { kind: 'atk', dmg: 8 }] },
  lemonbot:  { name: 'Sour Lemon', hp: [22, 28], art: { shape: 'lemon', body: '#e3c93f', belly: '#f6e58a', leaf: '#5da85f' },
               moves: [{ kind: 'debuff', vuln: 2 }, { kind: 'atk', dmg: 10 }, { kind: 'atk', dmg: 6 }] },
  cherrybot: { name: 'Cherry Twins', hp: [26, 32], art: { shape: 'cherries', body: '#b02a4a', belly: '#e57a93', leaf: '#3f7d44' },
               moves: [{ kind: 'atk', dmg: 5, hits: 2 }, { kind: 'buff', str: 2 }, { kind: 'atk', dmg: 5, hits: 2 }] },
  melonbot:  { name: 'Melon Bulwark', hp: [48, 58], art: { shape: 'melon', body: '#3e8e5a', belly: '#a8d8a8', leaf: '#2f6b3e' },
               moves: [{ kind: 'def', block: 12 }, { kind: 'atk', dmg: 12 }, { kind: 'def', block: 8 }, { kind: 'atk', dmg: 9, hits: 2 }] },
  peachbot:  { name: 'Peach Duelist', hp: [34, 42], art: { shape: 'peach', body: '#e58a5a', belly: '#f6c39a', leaf: '#4d9e57' },
               moves: [{ kind: 'atk', dmg: 11 }, { kind: 'atkdebuff', dmg: 7, weak: 1 }, { kind: 'buff', str: 2 }] },
  plumbot:   { name: 'Plum Sapper', hp: [28, 34], art: { shape: 'plum', body: '#5a3d8a', belly: '#9a7fc4', leaf: '#3f7d44' },
               moves: [{ kind: 'atk', dmg: 8 }, { kind: 'debuff', weak: 2 }, { kind: 'atk', dmg: 13 }] },
  // elites
  sawtree:   { name: 'Sawmill Tree', hp: [78, 88], elite: true, art: { shape: 'tree', body: '#6b4a2f', belly: '#a87c50', leaf: '#7a3b2e' },
               moves: [{ kind: 'atk', dmg: 9, hits: 2 }, { kind: 'buff', str: 3 }, { kind: 'atk', dmg: 16 }, { kind: 'def', block: 14 }] },
  hivequeen: { name: 'Hive Queen', hp: [70, 80], elite: true, art: { shape: 'hive', body: '#d99a2b', belly: '#f2cd7e', leaf: '#8a5a1d' },
               moves: [{ kind: 'atk', dmg: 5, hits: 3 }, { kind: 'debuff', vuln: 2, weak: 1 }, { kind: 'atk', dmg: 15 }, { kind: 'buff', str: 2 }] },
  // boss
  orchardmother: { name: 'The Orchard Mother', hp: [165, 165], boss: true,
               art: { shape: 'mother', body: '#7a3b4f', belly: '#d98a9a', leaf: '#2f6b3e' },
               moves: [{ kind: 'atk', dmg: 12, hits: 2 }, { kind: 'debuff', weak: 2, vuln: 1 },
                       { kind: 'atk', dmg: 20 }, { kind: 'def', block: 18 }, { kind: 'buff', str: 3 },
                       { kind: 'atk', dmg: 8, hits: 3 }] },
};

/* Encounter tables by depth: early floors are gentle, later floors mix
   tougher fruit and larger groups. Returns a list of enemy ids. */
function pickEncounter(rng, floor, kind) {
  if (kind === 'boss') return ['orchardmother'];
  if (kind === 'elite') return [rng() < 0.5 ? 'sawtree' : 'hivequeen'];
  const early = [['applebot'], ['grapebot', 'applebot'], ['lemonbot'], ['pearbot'], ['cherrybot']];
  const mid = [['applebot', 'pearbot'], ['cherrybot', 'grapebot'], ['peachbot'], ['melonbot'],
               ['plumbot', 'lemonbot'], ['applebot', 'applebot', 'grapebot']];
  const late = [['peachbot', 'plumbot'], ['melonbot', 'lemonbot'], ['cherrybot', 'cherrybot'],
                ['peachbot', 'grapebot', 'applebot'], ['melonbot', 'plumbot'], ['pearbot', 'peachbot']];
  const table = floor <= 3 ? early : (floor <= 7 ? mid : late);
  return table[Math.floor(rng() * table.length)].slice();
}

/* Build one live enemy: hp scales a little with depth so late fights bite. */
function spawnEnemy(rng, id, floor) {
  const def = ENEMIES[id];
  const span = def.hp[1] - def.hp[0];
  let hp = def.hp[0] + Math.floor(rng() * (span + 1));
  if (!def.boss) hp += Math.floor(floor * 0.9);
  return {
    id: id, name: def.name, def: def, hp: hp, maxHp: hp, block: 0,
    poison: 0, weak: 0, vuln: 0, str: 0, moveIndex: Math.floor(rng() * def.moves.length),
    intent: null, flash: 0, dead: false,
  };
}
function nextIntent(enemy) {
  enemy.intent = enemy.def.moves[enemy.moveIndex % enemy.def.moves.length];
  enemy.moveIndex += 1;
  return enemy.intent;
}
function intentLabel(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  if (m.kind === 'atk') {
    let dmg = m.dmg + enemy.str;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    return 'Attack ' + dmg + (m.hits > 1 ? ' x' + m.hits : '');
  }
  if (m.kind === 'atkdebuff') {
    let dmg = m.dmg + enemy.str;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    return 'Attack ' + dmg + ' + Weak';
  }
  if (m.kind === 'def') return 'Defend ' + m.block;
  if (m.kind === 'buff') return 'Strength +' + m.str;
  if (m.kind === 'debuff') {
    const parts = [];
    if (m.weak) parts.push('Weak ' + m.weak);
    if (m.vuln) parts.push('Vulnerable ' + m.vuln);
    return parts.join(' + ');
  }
  return '';
}
function intentIconKind(enemy) {
  const m = enemy.intent;
  if (!m) return 'none';
  if (m.kind === 'atk' || m.kind === 'atkdebuff') return 'sword';
  if (m.kind === 'def') return 'shield';
  if (m.kind === 'buff') return 'up';
  return 'down';
}
