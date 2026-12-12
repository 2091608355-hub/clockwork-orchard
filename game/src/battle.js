'use strict';
/* Battle engine for The Clockwork Orchard.
   Pure rules, no DOM: functions mutate the battle state and return a list
   of events ({kind, ...}) that the UI turns into damage numbers, shakes
   and sounds. The enemy phase is a generator so the UI can pause between
   each enemy action and let the player read what happened. */

function hasRelic(run, id) { return run.relics.indexOf(id) >= 0; }

function startBattle(run, kind, floor) {
  const enemyIds = pickEncounter(run.rng, floor, kind);
  const battle = {
    kind: kind, floor: floor,
    enemies: enemyIds.map(function (id) { return spawnEnemy(run.rng, id, floor); }),
    drawPile: shuffleInPlace(run.rng, run.deck.map(function (c) { return makeCard(c.id, c.up); })),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, turn: 1,
    playerBlock: 0, str: 0, dex: 0, thorns: 0, regen: 0,
    playerWeak: 0, playerVuln: 0, energyEachTurn: 0,
    firstAttackUsed: false, over: false, won: false, log: [],
  };
  if (hasRelic(run, 'whetstone')) battle.str += 1;
  if (hasRelic(run, 'barkcharm')) battle.playerBlock += 7;
  if (hasRelic(run, 'poisonvial')) {
    for (const e of battle.enemies) e.poison += 3;
  }
  if (hasRelic(run, 'luckygear')) battle.energy += 1;
  const openingDraw = 5 + (hasRelic(run, 'seedpouch') ? 1 : 0);
  drawCards(run, battle, openingDraw, []);
  for (const e of battle.enemies) nextIntent(e);
  battle.log.push(kind === 'boss' ? 'The Orchard Mother wakes.' :
    kind === 'elite' ? 'An elite machine blocks the path!' : 'Hostile fruit-machines rustle closer.');
  return battle;
}

function drawCards(run, battle, count, events) {
  for (let i = 0; i < count; i++) {
    if (battle.hand.length >= 10) break;
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) break;
      battle.drawPile = shuffleInPlace(run.rng, battle.discardPile);
      battle.discardPile = [];
      events.push({ kind: 'shuffle' });
      if (hasRelic(run, 'hourglass')) {
        battle.playerBlock += 8;
        events.push({ kind: 'blockPlayer', amount: 8, note: 'Hourglass' });
      }
    }
    battle.hand.push(battle.drawPile.pop());
  }
}

function livingEnemies(battle) { return battle.enemies.filter(function (e) { return !e.dead; }); }

function damageEnemy(run, battle, enemy, rawAmount, events, opts) {
  if (enemy.dead) return;
  let amount = rawAmount;
  if (!opts || !opts.ignoreVuln) {
    if (enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  }
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  events.push({ kind: 'dmgEnemy', enemy: enemy, amount: dealt, blocked: blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0;
    enemy.dead = true;
    events.push({ kind: 'die', enemy: enemy });
    battle.log.push(enemy.name + ' breaks apart into gears and seeds.');
  }
  checkBattleEnd(run, battle, events);
}

function damagePlayer(run, battle, rawAmount, events) {
  let amount = rawAmount;
  if (battle.playerVuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(battle.playerBlock, amount);
  battle.playerBlock -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  events.push({ kind: 'dmgPlayer', amount: dealt, blocked: blocked });
  if (run.hp <= 0) {
    run.hp = 0;
    battle.over = true;
    battle.won = false;
    events.push({ kind: 'defeat' });
  }
}

function checkBattleEnd(run, battle, events) {
  if (!battle.over && livingEnemies(battle).length === 0) {
    battle.over = true;
    battle.won = true;
    events.push({ kind: 'victory' });
  }
}

function healPlayer(run, amount, events) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  if (run.hp > before) events.push({ kind: 'heal', amount: run.hp - before });
}

/* Can this hand card be played right now, and does it need a target? */
function cardPlayable(battle, inst) {
  return !battle.over && cardCost(inst) <= battle.energy;
}

function playCard(run, battle, handIndex, targetEnemy) {
  const inst = battle.hand[handIndex];
  if (!inst || !cardPlayable(battle, inst)) return null;
  const def = cardDef(inst);
  const eff = cardEffect(inst);
  const events = [];
  battle.energy -= cardCost(inst);
  battle.hand.splice(handIndex, 1);

  const targets = def.target === 'all' ? livingEnemies(battle)
    : def.target === 'enemy' ? [targetEnemy || livingEnemies(battle)[0]] : [];

  if (def.type === 'attack') {
    let base = eff.dmg || 0;
    if (eff.special === 'perRelic') base += run.relics.length * 2;
    for (const target of targets) {
      if (!target || target.dead) continue;
      let perHit = base + battle.str;
      if (eff.special === 'poisonFinisher') perHit += target.poison * 2;
      if (!battle.firstAttackUsed && hasRelic(run, 'thorngloves')) perHit += 5;
      if (battle.playerWeak > 0) perHit = Math.floor(perHit * 0.75);
      const hits = eff.hits || 1;
      for (let h = 0; h < hits; h++) {
        if (target.dead) break;
        damageEnemy(run, battle, target, perHit, events);
      }
      if (eff.poison && !target.dead) {
        target.poison += eff.poison;
        events.push({ kind: 'poisonApplied', enemy: target, amount: eff.poison });
      }
      if (eff.weak && !target.dead) target.weak += eff.weak;
      if (eff.vuln && !target.dead) target.vuln += eff.vuln;
    }
    battle.firstAttackUsed = true;
  } else {
    /* skills and powers: status effects can still hit all enemies */
    if (def.target === 'all') {
      for (const target of targets) {
        if (eff.poison) {
          target.poison += eff.poison;
          events.push({ kind: 'poisonApplied', enemy: target, amount: eff.poison });
        }
        if (eff.weak) target.weak += eff.weak;
        if (eff.vuln) target.vuln += eff.vuln;
      }
    }
    if (eff.dmg) { /* hybrid cards like Four Seasons */
      for (const target of targets) {
        let perHit = eff.dmg + battle.str;
        if (battle.playerWeak > 0) perHit = Math.floor(perHit * 0.75);
        damageEnemy(run, battle, target, perHit, events);
      }
    }
  }

  if (eff.block) {
    const gained = eff.block + battle.dex;
    battle.playerBlock += gained;
    events.push({ kind: 'blockPlayer', amount: gained });
  }
  if (eff.str) { battle.str += eff.str; events.push({ kind: 'buff', note: 'Strength +' + eff.str }); }
  if (eff.dex) { battle.dex += eff.dex; events.push({ kind: 'buff', note: 'Dexterity +' + eff.dex }); }
  if (eff.thorns) { battle.thorns += eff.thorns; events.push({ kind: 'buff', note: 'Thorns +' + eff.thorns }); }
  if (eff.regen) { battle.regen += eff.regen; events.push({ kind: 'buff', note: 'Regen +' + eff.regen }); }
  if (eff.special === 'energyEachTurn') {
    battle.energyEachTurn += 1;
    events.push({ kind: 'buff', note: 'Mother Gear hums' });
  }
  if (eff.energy) {
    battle.energy += eff.energy;
    events.push({ kind: 'energy', amount: eff.energy });
  }
  if (eff.heal) healPlayer(run, eff.heal, events);
  if (eff.draw) drawCards(run, battle, eff.draw, events);

  if (def.type === 'power' || eff.exhaust) battle.exhaustPile.push(inst);
  else battle.discardPile.push(inst);
  battle.log.push('Played ' + cardTitle(inst) + '.');
  checkBattleEnd(run, battle, events);
  return events;
}

function usePotion(run, battle, potionId) {
  const events = [];
  if (potionId === 'heal') healPlayer(run, 15, events);
  else if (potionId === 'energy') { battle.energy += 2; events.push({ kind: 'energy', amount: 2 }); }
  else if (potionId === 'block') { battle.playerBlock += 12; events.push({ kind: 'blockPlayer', amount: 12 }); }
  else if (potionId === 'str') { battle.str += 2; events.push({ kind: 'buff', note: 'Strength +2' }); }
  else if (potionId === 'draw') drawCards(run, battle, 3, events);
  else if (potionId === 'poison') {
    for (const e of livingEnemies(battle)) {
      e.poison += 10;
      events.push({ kind: 'poisonApplied', enemy: e, amount: 10 });
    }
  }
  battle.log.push('Used ' + POTIONS[potionId].name + '.');
  return events;
}

/* Enemy phase as a generator: yields one event batch per sub-step so the
   UI can animate poison ticks and each enemy action in turn. After the
   generator finishes, the next player turn has already been set up. */
function* enemyPhase(run, battle) {
  /* discard the hand, keeping Retain cards */
  const kept = [];
  for (const inst of battle.hand) {
    if (cardEffect(inst).retain) kept.push(inst);
    else battle.discardPile.push(inst);
  }
  battle.hand = kept;
  if (battle.playerWeak > 0) battle.playerWeak -= 1;
  if (battle.playerVuln > 0) battle.playerVuln -= 1;
  yield [{ kind: 'turnBanner', text: 'Enemy Turn' }];

  for (const enemy of battle.enemies) {
    if (enemy.dead || battle.over) continue;
    if (enemy.poison > 0) {
      const tick = enemy.poison;
      enemy.poison -= 1;
      enemy.hp -= tick;
      enemy.flash = 1;
      const events = [{ kind: 'poisonTick', enemy: enemy, amount: tick }];
      if (enemy.hp <= 0) {
        enemy.hp = 0;
        enemy.dead = true;
        events.push({ kind: 'die', enemy: enemy });
        battle.log.push(enemy.name + ' wilts from poison.');
      }
      checkBattleEnd(run, battle, events);
      yield events;
      if (battle.over) return;
    }
    if (enemy.dead) continue;
    enemy.block = 0; /* enemy block expires as its turn begins */
    const move = enemy.intent;
    const events = [];
    if (move.kind === 'atk' || move.kind === 'atkdebuff') {
      let dmg = move.dmg + enemy.str;
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        damagePlayer(run, battle, dmg, events);
        if (battle.thorns > 0 && !enemy.dead) {
          damageEnemy(run, battle, enemy, battle.thorns, events, { ignoreVuln: true });
        }
        if (battle.over) break;
      }
      if (move.weak) battle.playerWeak += move.weak;
      battle.log.push(enemy.name + ' attacks for ' + dmg + (hits > 1 ? ' x' + hits : '') + '.');
    } else if (move.kind === 'def') {
      enemy.block += move.block;
      events.push({ kind: 'blockEnemy', enemy: enemy, amount: move.block });
      battle.log.push(enemy.name + ' defends.');
    } else if (move.kind === 'buff') {
      enemy.str += move.str;
      events.push({ kind: 'buffEnemy', enemy: enemy, note: 'Strength +' + move.str });
      battle.log.push(enemy.name + ' winds itself tighter.');
    } else if (move.kind === 'debuff') {
      if (move.weak) battle.playerWeak += move.weak;
      if (move.vuln) battle.playerVuln += move.vuln;
      events.push({ kind: 'debuffPlayer', note: intentLabel(enemy) });
      battle.log.push(enemy.name + ' sprays sap: ' + intentLabel(enemy) + '.');
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    nextIntent(enemy);
    yield events;
    if (battle.over) return;
  }

  /* set up the next player turn */
  battle.turn += 1;
  battle.playerBlock = 0;
  const startEvents = [{ kind: 'turnBanner', text: 'Your Turn' }];
  if (battle.regen > 0) healPlayer(run, battle.regen, startEvents);
  battle.energy = battle.maxEnergy + battle.energyEachTurn;
  drawCards(run, battle, 5, startEvents);
  yield startEvents;
}
