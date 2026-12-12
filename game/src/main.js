'use strict';
/* The Clockwork Orchard - main screen flow.
   Screens: title -> branching map -> battle / event / rest / shop /
   treasure -> card draft -> map ... -> boss -> victory or defeat.
   This file owns the run state and all rendering; rules live in
   battle.js, data in cards.js / enemies.js, art in art.js. */

const SAVE_KEY = 'clockwork-orchard-run-v1';
let run = null;          /* the current run, or null on the title screen */
let battle = null;       /* live battle state while fighting */
let screen = 'title';    /* title | map | battle */
let selectedHand = -1;   /* hand index waiting for a target, or -1 */
let busy = false;        /* true while the enemy phase animates */
let modalOpen = false;

const $screen = document.getElementById('screen');
const $topbar = document.getElementById('topbar');
const $modalRoot = document.getElementById('modal-root');
const $floaters = document.getElementById('floaters');
document.getElementById('backdrop').innerHTML = orchardBackdropSvg();

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function delay(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

/* ---------------- run setup and saving ---------------- */
function newRun(seedText) {
  const seed = seedText && String(seedText).trim() ? String(seedText).trim()
    : String(Math.floor(Math.random() * 900000) + 100000);
  const rng = makeRng(seed);
  run = {
    seed: seed, rng: rng,
    hp: 72, maxHp: 72, gold: 99,
    deck: starterDeck(), relics: [], potions: ['heal'],
    map: generateMap(rng), currentNodeId: null, floor: 0,
    battlesWon: 0, elitesWon: 0, cardsTaken: 0, goldEarned: 0,
  };
  battle = null;
  screen = 'map';
  saveRun();
  renderAll();
}
function saveRun() {
  if (!run || screen === 'battle') return;
  try {
    const data = {
      seed: run.seed, hp: run.hp, maxHp: run.maxHp, gold: run.gold,
      deck: run.deck, relics: run.relics, potions: run.potions,
      rows: run.map.rows, currentNodeId: run.currentNodeId, floor: run.floor,
      battlesWon: run.battlesWon, elitesWon: run.elitesWon,
      cardsTaken: run.cardsTaken, goldEarned: run.goldEarned,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) { /* storage may be unavailable; the run still plays */ }
}
function loadSavedRun() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const byId = {};
    for (const row of data.rows) for (const node of row) byId[node.id] = node;
    data.map = { rows: data.rows, byId: byId };
    data.rng = makeRng(data.seed + '-resume-' + data.floor + '-' + data.gold);
    return data;
  } catch (e) { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

/* ---------------- shared rendering ---------------- */
function cardHtml(inst, opts) {
  opts = opts || {};
  const def = cardDef(inst);
  const classes = ['card', 'rarity-' + def.rarity, 'type-' + def.type];
  if (opts.extraClass) classes.push(opts.extraClass);
  const style = opts.style ? ' style="' + opts.style + '"' : '';
  const data = opts.data ? ' ' + opts.data : '';
  return '<div class="' + classes.join(' ') + '"' + style + data + '>' +
    '<div class="card-cost">' + cardCost(inst) + '</div>' +
    (opts.keyHint ? '<div class="card-key">' + opts.keyHint + '</div>' : '') +
    '<div class="card-name">' + esc(cardTitle(inst)) + '</div>' +
    '<div class="card-art">' + iconSvg(def.icon, 44) + '</div>' +
    '<div class="card-type">' + def.type + '</div>' +
    '<div class="card-desc">' + esc(describeCard(inst)) + '</div>' +
    '<div class="card-rarity-dot">' + def.rarity + '</div></div>';
}
function relicBadgeHtml(id, size) {
  return '<div class="relic-badge" title="' + esc(RELICS[id].name + ' - ' + RELICS[id].desc) + '">' +
    iconSvg(RELICS[id].icon, size || 19) + '</div>';
}
function renderTopbar() {
  if (!run) {
    $topbar.innerHTML = '<div class="brand">The Clockwork Orchard<small>A ROGUELIKE DECKBUILDER</small></div>' +
      '<div class="topbar-spacer"></div>' +
      '<button class="top-btn" id="mute-btn">' + (SoundBox.muted ? 'Unmute' : 'Mute') + '</button>';
  } else {
    const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
    let potions = '';
    for (let i = 0; i < 3; i++) {
      if (run.potions[i]) {
        const usable = screen === 'battle' && battle && !busy && !battle.over;
        potions += '<div class="potion-badge' + (usable ? ' usable' : '') + '" data-potion="' + i +
          '" title="' + esc(POTIONS[run.potions[i]].name + ' - ' + POTIONS[run.potions[i]].desc) + '">' +
          iconSvg(POTIONS[run.potions[i]].icon, 19) + '</div>';
      } else {
        potions += '<div class="potion-slot-empty"></div>';
      }
    }
    $topbar.innerHTML =
      '<div class="brand">The Clockwork Orchard<small>SEED ' + esc(run.seed) + '</small></div>' +
      '<div class="stat-chip hp-chip">' + iconSvg('heart', 18, '#ff8a7a') +
        '<div class="hp-bar"><div class="hp-fill" style="width:' + hpPct + '%"></div></div>' +
        '<span>' + run.hp + '/' + run.maxHp + '</span></div>' +
      '<div class="stat-chip">' + iconSvg('coin', 18, '#ffd97a') + run.gold + '</div>' +
      '<div class="stat-chip">' + iconSvg('sprout', 18, '#9be15d') + 'Floor ' + Math.max(1, run.floor) + '</div>' +
      '<div class="relic-row">' + run.relics.map(function (id) { return relicBadgeHtml(id); }).join('') + '</div>' +
      '<div class="relic-row">' + potions + '</div>' +
      '<div class="topbar-spacer"></div>' +
      '<button class="top-btn" id="deck-btn">' + iconSvg('deck', 16) + ' Deck (' + run.deck.length + ')</button>' +
      '<button class="top-btn" id="help-btn">How to Play</button>' +
      '<button class="top-btn" id="mute-btn">' + (SoundBox.muted ? 'Unmute' : 'Mute') + '</button>';
  }
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn) muteBtn.onclick = function () { SoundBox.toggleMute(); renderTopbar(); };
  const deckBtn = document.getElementById('deck-btn');
  if (deckBtn) deckBtn.onclick = function () { SoundBox.click(); showDeckModal(); };
  const helpBtn = document.getElementById('help-btn');
  if (helpBtn) helpBtn.onclick = function () { SoundBox.click(); showHelpModal(); };
  $topbar.querySelectorAll('[data-potion]').forEach(function (el) {
    el.onclick = function () { drinkPotion(parseInt(el.getAttribute('data-potion'), 10)); };
  });
}
function showModal(html) {
  modalOpen = true;
  $modalRoot.innerHTML = '<div class="modal-veil"><div class="panel modal-panel">' + html + '</div></div>';
}
function closeModal() {
  modalOpen = false;
  $modalRoot.innerHTML = '';
}
function renderAll() {
  renderTopbar();
  if (screen === 'title') renderTitle();
  else if (screen === 'map') renderMap();
  else if (screen === 'battle') renderBattle();
}

/* ---------------- title screen ---------------- */
function renderTitle() {
  const saved = loadSavedRun();
  const hero = heroSpriteSvg();
  const apple = enemySpriteSvg({ name: 'Apple Bot', def: ENEMIES.applebot });
  const grape = enemySpriteSvg({ name: 'Grape Cluster', def: ENEMIES.grapebot });
  $screen.innerHTML =
    '<div class="title-wrap"><div class="panel title-panel">' +
    '<h1>The Clockwork Orchard</h1>' +
    '<p class="subtitle">You are the last gardener-automaton. The orchard has wound itself ' +
    'into a frenzy of hostile fruit-machines - prune your way up twelve floors and face the Orchard Mother.</p>' +
    '<div class="title-art"><div class="sprite small">' + grape + '</div>' + hero +
    '<div class="sprite small">' + apple + '</div></div>' +
    '<div class="howto">' +
    '<div><b>1. Climb the map</b>Choose your path through battles, elites, shops, rest sites and mysteries. The boss waits at the top.</div>' +
    '<div><b>2. Play your cards</b>3 Energy a turn, 5 cards a hand. Click a card, then click an enemy. Keys 1-9 play cards, E ends the turn.</div>' +
    '<div><b>3. Grow your deck</b>Draft a card after every battle, collect relics and potions, upgrade at rest sites, and cut weak cards at shops.</div>' +
    '</div>' +
    '<div class="title-actions">' +
    '<button class="big-btn" id="start-btn">Start a New Run</button>' +
    (saved ? '<button class="ghost-btn" id="continue-btn">Continue (Floor ' + Math.max(1, saved.floor) + ')</button>' : '') +
    '<span class="seed-label">Seed <input class="seed-input" id="seed-input" placeholder="random"></span>' +
    '</div></div></div>';
  document.getElementById('start-btn').onclick = function () {
    SoundBox.ensureContext(); SoundBox.startMusic(); SoundBox.buff();
    newRun(document.getElementById('seed-input').value);
  };
  const cont = document.getElementById('continue-btn');
  if (cont) cont.onclick = function () {
    SoundBox.ensureContext(); SoundBox.startMusic();
    run = saved; battle = null; screen = 'map'; renderAll();
  };
}

/* ---------------- map screen ---------------- */
function availableNodeIds() {
  if (!run.currentNodeId && run.currentNodeId !== 0) {
    return run.map.rows[0].map(function (n) { return n.id; });
  }
  return run.map.byId[run.currentNodeId].next;
}
function nodePosition(node) {
  const totalRows = MAP_ROWS + 1;
  const y = 94 - (node.row / (totalRows - 1)) * 88; /* percent, boss at top */
  return { x: node.x * 100, y: y };
}
function renderMap() {
  const available = availableNodeIds();
  let paths = '';
  for (const row of run.map.rows) {
    for (const node of row) {
      const from = nodePosition(node);
      for (const nextId of node.next) {
        const to = nodePosition(run.map.byId[nextId]);
        const isOpen = node.id === run.currentNodeId && available.indexOf(nextId) >= 0;
        const isWalked = node.visited && run.map.byId[nextId].visited;
        paths += '<line x1="' + from.x + '" y1="' + from.y + '" x2="' + to.x + '" y2="' + to.y +
          '" stroke="' + (isOpen ? '#ffd97a' : isWalked ? '#9be15d' : 'rgba(246,234,210,0.34)') +
          '" stroke-width="' + (isOpen ? 0.85 : 0.5) + '" stroke-dasharray="' + (isOpen || isWalked ? 'none' : '1.6 1.4') +
          '" stroke-linecap="round"/>';
      }
    }
  }
  let nodes = '';
  for (const row of run.map.rows) {
    for (const node of row) {
      const pos = nodePosition(node);
      const classes = ['map-node'];
      if (node.type === 'boss') classes.push('boss-node');
      if (node.type === 'elite') classes.push('elite-node');
      if (node.type === 'treasure') classes.push('treasure-node');
      if (node.visited) classes.push('visited');
      if (node.id === run.currentNodeId) classes.push('current');
      if (available.indexOf(node.id) >= 0) classes.push('available');
      nodes += '<div class="' + classes.join(' ') + '" data-node="' + node.id +
        '" title="' + NODE_LABELS[node.type] + '" style="left:' + pos.x + '%;top:' + pos.y + '%">' +
        iconSvg(NODE_ICONS[node.type], node.type === 'boss' ? 30 : 23) + '</div>';
    }
  }
  const legend = ['battle', 'elite', 'event', 'rest', 'shop', 'treasure', 'boss'].map(function (type) {
    return '<div class="legend-row"><div class="legend-dot">' + iconSvg(NODE_ICONS[type], 16) + '</div>' +
      NODE_LABELS[type] + '</div>';
  }).join('');
  $screen.innerHTML =
    '<div class="map-wrap"><div class="map-board">' +
    '<svg class="map-paths" viewBox="0 0 100 100" preserveAspectRatio="none">' + paths + '</svg>' +
    nodes + '</div>' +
    '<aside class="map-side"><div class="panel"><h2>Choose your path</h2>' +
    '<p>Glowing nodes are reachable. Elites guard relics, rest sites heal or upgrade, ' +
    'and the Orchard Mother waits at the crown of the tree.</p></div>' +
    '<div class="panel">' + legend + '</div></aside></div>';
  $screen.querySelectorAll('[data-node]').forEach(function (el) {
    el.onclick = function () {
      const id = parseInt(el.getAttribute('data-node'), 10);
      if (available.indexOf(id) >= 0) enterNode(run.map.byId[id]);
    };
  });
}
function enterNode(node) {
  SoundBox.ensureContext(); SoundBox.startMusic(); SoundBox.click();
  node.visited = true;
  run.currentNodeId = node.id;
  run.floor = node.row + 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    battle = startBattle(run, node.type, node.row);
    selectedHand = -1; busy = false;
    screen = 'battle';
    renderAll();
  } else {
    screen = 'map';
    renderAll();
    if (node.type === 'event') showEventModal();
    else if (node.type === 'rest') showRestModal();
    else if (node.type === 'shop') showShopModal();
    else if (node.type === 'treasure') showTreasureModal();
    saveRun();
  }
}
function backToMap() {
  battle = null; selectedHand = -1; busy = false;
  screen = 'map';
  saveRun();
  renderAll();
}

/* ---------------- battle screen ---------------- */
function statusChipsHtml(pairs) {
  return pairs.filter(function (p) { return p[1] > 0; }).map(function (p) {
    return '<span class="status-chip ' + p[0] + '">' + p[2] + ' ' + p[1] + '</span>';
  }).join('');
}
function intentClass(enemy) {
  const kind = enemy.intent ? enemy.intent.kind : '';
  if (kind === 'atk' || kind === 'atkdebuff') return 'atk';
  if (kind === 'def') return 'def';
  if (kind === 'buff') return 'buff';
  return 'debuff';
}
function renderBattle() {
  if (!battle) return;
  const heroChips = statusChipsHtml([
    ['str', battle.str, 'Strength'], ['dex', battle.dex, 'Dexterity'],
    ['thorns', battle.thorns, 'Thorns'], ['regen', battle.regen, 'Regen'],
    ['weak', battle.playerWeak, 'Weak'], ['vuln', battle.playerVuln, 'Vulnerable'],
  ]);
  const heroHpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const heroHtml =
    '<div class="combatant hero-zone" id="hero-zone">' +
    '<div class="intent-bubble def" style="visibility:hidden">.</div>' +
    '<div class="sprite-box" id="hero-sprite">' + heroSpriteSvg() + '</div>' +
    '<div class="name-plate">The Gardener</div>' +
    '<div class="plate-bar-row">' +
    (battle.playerBlock > 0 ? '<div class="block-badge">' + iconSvg('shield', 16) + battle.playerBlock + '</div>' : '') +
    '<div class="plate-hp"><div class="plate-hp-fill hero-plate-fill" style="width:' + heroHpPct + '%"></div>' +
    '<div class="plate-hp-text">' + run.hp + ' / ' + run.maxHp + '</div></div></div>' +
    '<div class="status-row">' + heroChips + '</div></div>';

  const enemiesHtml = battle.enemies.map(function (enemy, idx) {
    const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    const chips = statusChipsHtml([
      ['poison', enemy.poison, 'Poison'], ['weak', enemy.weak, 'Weak'],
      ['vuln', enemy.vuln, 'Vulnerable'], ['str', enemy.str, 'Strength'],
    ]);
    const targetable = selectedHand >= 0 && !enemy.dead && !busy;
    const boxClass = enemy.def.boss ? 'boss-box' : enemy.def.elite ? 'elite-box' : '';
    const plateClass = enemy.def.boss ? 'boss-plate' : 'enemy-box-plate';
    return '<div class="combatant enemy-box ' + boxClass + (enemy.dead ? ' dead' : '') +
      (targetable ? ' targetable' : '') + '" data-enemy="' + idx + '" id="enemy-' + idx + '">' +
      (enemy.dead ? '<div class="intent-bubble" style="visibility:hidden">.</div>'
        : '<div class="intent-bubble ' + intentClass(enemy) + '">' +
          iconSvg(intentIconKind(enemy) === 'sword' ? 'sword' :
            intentIconKind(enemy) === 'shield' ? 'shield' :
            intentIconKind(enemy) === 'up' ? 'up' : 'down', 18) +
          esc(intentLabel(enemy)) + '</div>') +
      '<div class="sprite-box" id="enemy-sprite-' + idx + '">' + enemySpriteSvg(enemy) + '</div>' +
      '<div class="name-plate">' + esc(enemy.name) + '</div>' +
      '<div class="plate-bar-row ' + plateClass + '">' +
      (enemy.block > 0 ? '<div class="block-badge">' + iconSvg('shield', 16) + enemy.block + '</div>' : '') +
      '<div class="plate-hp"><div class="plate-hp-fill" style="width:' + hpPct + '%"></div>' +
      '<div class="plate-hp-text">' + enemy.hp + ' / ' + enemy.maxHp + '</div></div></div>' +
      '<div class="status-row">' + chips + '</div></div>';
  }).join('');

  const center = (battle.hand.length - 1) / 2;
  const handHtml = battle.hand.map(function (inst, idx) {
    const playable = cardPlayable(battle, inst) && !busy;
    const offset = idx - center;
    const style = 'transform: rotate(' + (offset * 3.6).toFixed(1) + 'deg) translateY(' +
      Math.round(Math.abs(offset) * 5) + 'px); z-index:' + (idx + 1);
    return cardHtml(inst, {
      style: style, keyHint: idx + 1,
      extraClass: (playable ? 'playable' : 'unplayable') + (idx === selectedHand ? ' selected' : ''),
      data: 'data-hand="' + idx + '"',
    });
  }).join('');

  const lastLog = battle.log.length ? battle.log[battle.log.length - 1] : '';
  $screen.innerHTML =
    '<div class="battle-wrap" id="battle-wrap">' +
    '<div class="battle-log">' + esc(lastLog) + '</div>' +
    '<div class="battle-stage">' + heroHtml +
    '<div class="enemies-zone">' + enemiesHtml + '</div></div>' +
    (selectedHand >= 0 ? '<div class="target-hint">Choose a target for ' +
      esc(cardTitle(battle.hand[selectedHand])) + ' (Esc to cancel)</div>' : '') +
    '<div class="hand-bar">' +
    '<div class="energy-orb"><div class="energy-num">' + battle.energy + '/' + battle.maxEnergy + '</div>' +
    '<div class="energy-label">ENERGY</div></div>' +
    '<div class="pile-box"><div class="pile-stack">' + battle.drawPile.length + '</div>' +
    '<div class="pile-label">Draw Pile</div></div>' +
    '<div class="hand-fan">' + handHtml + '</div>' +
    '<div class="pile-box discard"><div class="pile-stack">' + battle.discardPile.length + '</div>' +
    '<div class="pile-label">Discard' + (battle.exhaustPile.length ? ' · Exhaust ' + battle.exhaustPile.length : '') + '</div></div>' +
    '<button class="end-turn-btn" id="end-turn-btn"' + (busy || battle.over ? ' disabled' : '') +
    '>End Turn<small>press E or Space</small></button>' +
    '</div></div>';

  $screen.querySelectorAll('[data-hand]').forEach(function (el) {
    el.onclick = function () { clickHandCard(parseInt(el.getAttribute('data-hand'), 10)); };
  });
  $screen.querySelectorAll('[data-enemy]').forEach(function (el) {
    el.onclick = function () {
      if (selectedHand >= 0) {
        const idx = parseInt(el.getAttribute('data-enemy'), 10);
        playSelectedCard(battle.enemies[idx]);
      }
    };
  });
  const endBtn = document.getElementById('end-turn-btn');
  if (endBtn) endBtn.onclick = function () { endTurn(); };
  renderTopbar();
}

function clickHandCard(idx) {
  if (busy || !battle || battle.over) return;
  const inst = battle.hand[idx];
  if (!inst || !cardPlayable(battle, inst)) { SoundBox.click(); return; }
  const def = cardDef(inst);
  if (def.target === 'enemy' && livingEnemies(battle).length > 1) {
    selectedHand = selectedHand === idx ? -1 : idx;
    SoundBox.click();
    renderBattle();
    return;
  }
  selectedHand = idx;
  playSelectedCard(livingEnemies(battle)[0]);
}
async function playSelectedCard(targetEnemy) {
  const idx = selectedHand;
  selectedHand = -1;
  if (idx < 0 || busy) return;
  SoundBox.playCard();
  const events = playCard(run, battle, idx, targetEnemy);
  if (!events) { renderBattle(); return; }
  renderBattle();
  processEvents(events);
  if (battle.over) { await delay(850); finishBattle(); }
}
async function endTurn() {
  if (busy || !battle || battle.over) return;
  busy = true;
  selectedHand = -1;
  renderBattle();
  const phase = enemyPhase(run, battle);
  let step = phase.next();
  while (!step.done) {
    renderBattle();
    processEvents(step.value);
    await delay(step.value.some(function (e) { return e.kind === 'turnBanner'; }) ? 620 : 720);
    if (battle.over) break;
    step = phase.next();
  }
  busy = false;
  renderBattle();
  if (battle.over) { await delay(700); finishBattle(); }
}
function drinkPotion(slot) {
  if (screen !== 'battle' || !battle || busy || battle.over) return;
  const potionId = run.potions[slot];
  if (!potionId) return;
  run.potions.splice(slot, 1);
  SoundBox.heal();
  const events = usePotion(run, battle, potionId);
  renderBattle();
  processEvents(events);
}

/* Turn engine events into floaters, particles, shakes and sounds. */
function floaterAt(elementId, text, cls) {
  const el = document.getElementById(elementId);
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const x = rect.left + rect.width / 2 + (Math.random() - 0.5) * 44;
  const y = rect.top + rect.height * 0.32;
  const div = document.createElement('div');
  div.className = 'floater ' + (cls || '');
  div.textContent = text;
  div.style.left = x + 'px';
  div.style.top = y + 'px';
  $floaters.appendChild(div);
  setTimeout(function () { div.remove(); }, 1100);
  const colors = ['#ffd97a', '#ff8a5a', '#9be15d', '#ffb347'];
  for (let i = 0; i < 9; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 170) + 'px');
    p.style.setProperty('--dy', Math.round((Math.random() - 0.75) * 170) + 'px');
    $floaters.appendChild(p);
    setTimeout(function () { p.remove(); }, 800);
  }
}
function enemyElementId(enemy) {
  return 'enemy-sprite-' + battle.enemies.indexOf(enemy);
}
function processEvents(events) {
  for (const ev of events) {
    if (ev.kind === 'dmgEnemy') {
      if (ev.amount > 0) {
        floaterAt(enemyElementId(ev.enemy), '-' + ev.amount, ev.amount >= 14 ? 'big' : '');
        SoundBox.hit(ev.amount >= 14);
        flashSprite(enemyElementId(ev.enemy));
        if (ev.amount >= 16) shakeScreen();
      } else if (ev.blocked > 0) {
        floaterAt(enemyElementId(ev.enemy), 'Blocked ' + ev.blocked, 'blocked');
        SoundBox.blocked();
      }
    } else if (ev.kind === 'dmgPlayer') {
      if (ev.amount > 0) {
        floaterAt('hero-sprite', '-' + ev.amount, ev.amount >= 12 ? 'big' : '');
        SoundBox.hurt();
        flashSprite('hero-sprite');
        if (ev.amount >= 12) shakeScreen();
      } else if (ev.blocked > 0) {
        floaterAt('hero-sprite', 'Blocked ' + ev.blocked, 'blocked');
        SoundBox.blocked();
      }
    } else if (ev.kind === 'poisonTick') {
      floaterAt(enemyElementId(ev.enemy), 'Poison -' + ev.amount, 'poison');
      SoundBox.poisonTick();
      flashSprite(enemyElementId(ev.enemy));
    } else if (ev.kind === 'poisonApplied') {
      floaterAt(enemyElementId(ev.enemy), 'Poison +' + ev.amount, 'poison');
    } else if (ev.kind === 'blockPlayer') {
      floaterAt('hero-sprite', 'Block +' + ev.amount, 'blocked');
      SoundBox.blocked();
    } else if (ev.kind === 'blockEnemy') {
      floaterAt(enemyElementId(ev.enemy), 'Block +' + ev.amount, 'blocked');
    } else if (ev.kind === 'heal') {
      floaterAt('hero-sprite', '+' + ev.amount + ' HP', 'heal');
      SoundBox.heal();
    } else if (ev.kind === 'buff') {
      floaterAt('hero-sprite', ev.note, 'buff');
      SoundBox.buff();
    } else if (ev.kind === 'buffEnemy') {
      floaterAt(enemyElementId(ev.enemy), ev.note, 'buff');
    } else if (ev.kind === 'debuffPlayer') {
      floaterAt('hero-sprite', ev.note, 'buff');
    } else if (ev.kind === 'energy') {
      floaterAt('hero-sprite', 'Energy +' + ev.amount, 'buff');
    } else if (ev.kind === 'turnBanner') {
      const wrap = document.getElementById('battle-wrap');
      if (wrap) {
        const banner = document.createElement('div');
        banner.className = 'turn-banner';
        banner.textContent = ev.text;
        wrap.appendChild(banner);
        setTimeout(function () { banner.remove(); }, 920);
      }
    }
  }
}
function flashSprite(elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.classList.remove('hit-flash');
  void el.offsetWidth;
  el.classList.add('hit-flash');
}
function shakeScreen() {
  const wrap = document.getElementById('battle-wrap');
  if (!wrap) return;
  wrap.classList.remove('screen-shake');
  void wrap.offsetWidth;
  wrap.classList.add('screen-shake');
}

/* ---------------- rewards and drafting ---------------- */
function rollRarity(eliteBonus) {
  const roll = run.rng();
  const rareAt = eliteBonus ? 0.78 : 0.92;
  const uncommonAt = eliteBonus ? 0.42 : 0.62;
  if (roll >= rareAt) return 'rare';
  if (roll >= uncommonAt) return 'uncommon';
  return 'common';
}
function draftChoices(count, eliteBonus) {
  const pool = draftPoolIds();
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard < 200) {
    guard++;
    const rarity = rollRarity(eliteBonus);
    const ofRarity = pool.filter(function (id) {
      return CARDS[id].rarity === rarity && chosen.indexOf(id) < 0;
    });
    if (ofRarity.length) chosen.push(rngPick(run.rng, ofRarity));
  }
  return chosen.map(function (id) { return makeCard(id); });
}
function gainRelic(id) {
  run.relics.push(id);
  if (id === 'goldenapple') {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  }
}
function randomUnownedRelic() {
  const pool = Object.keys(RELICS).filter(function (id) { return run.relics.indexOf(id) < 0; });
  return pool.length ? rngPick(run.rng, pool) : null;
}
function gainPotion() {
  if (run.potions.length >= 3) return null;
  const id = rngPick(run.rng, Object.keys(POTIONS));
  run.potions.push(id);
  return id;
}
function finishBattle() {
  if (!battle) return;
  if (!battle.won) {
    SoundBox.defeat();
    clearSave();
    showEndModal(false);
    return;
  }
  const kind = battle.kind;
  run.battlesWon += 1;
  if (kind === 'elite') run.elitesWon += 1;
  if (hasRelic(run, 'brasscan')) run.hp = Math.min(run.maxHp, run.hp + 2);
  if (kind === 'boss') {
    SoundBox.victory();
    clearSave();
    showEndModal(true);
    return;
  }
  SoundBox.victory();
  const goldGain = kind === 'elite' ? rngInt(run.rng, 35, 55) : rngInt(run.rng, 14, 28);
  run.gold += goldGain;
  run.goldEarned += goldGain;
  const potionId = run.rng() < 0.38 ? gainPotion() : null;
  const relicId = kind === 'elite' ? randomUnownedRelic() : null;
  if (relicId) gainRelic(relicId);
  const choices = draftChoices(3, kind === 'elite');
  showDraftModal(goldGain, potionId, relicId, choices);
}
function showDraftModal(goldGain, potionId, relicId, choices) {
  let rewards = '<p class="reward-line">You found <b>' + goldGain + ' gold</b>';
  if (potionId) rewards += ' and a <b>' + POTIONS[potionId].name + '</b> potion';
  rewards += '.</p>';
  if (relicId) {
    rewards += '<p class="reward-line">Elite relic: <b>' + RELICS[relicId].name + '</b> - ' +
      RELICS[relicId].desc + '</p>';
  }
  showModal(
    '<h2>Victory!</h2>' + rewards +
    '<p class="modal-sub">Choose a card to add to your deck (' + run.deck.length + ' cards), or skip.</p>' +
    '<div class="draft-row">' + choices.map(function (inst, i) {
      return cardHtml(inst, { data: 'data-draft="' + i + '"' });
    }).join('') + '</div>' +
    '<button class="ghost-btn" id="skip-draft">Skip - keep the deck lean</button>');
  $modalRoot.querySelectorAll('[data-draft]').forEach(function (el) {
    el.onclick = function () {
      const inst = choices[parseInt(el.getAttribute('data-draft'), 10)];
      run.deck.push(inst);
      run.cardsTaken += 1;
      SoundBox.coin();
      closeModal();
      backToMap();
    };
  });
  document.getElementById('skip-draft').onclick = function () {
    SoundBox.click();
    closeModal();
    backToMap();
  };
  renderTopbar();
}
function showEndModal(won) {
  const title = won ? 'The Orchard Rests' : 'The Gardener Falls';
  const text = won
    ? 'The Orchard Mother\'s gears slow, sigh, and stop. Sunlight returns to the rows. ' +
      'Somewhere below, seeds begin to tick - gently, this time.'
    : 'Your spring winds down among the rows on floor ' + Math.max(1, run.floor) +
      '. The orchard keeps your tools. It always does.';
  showModal(
    '<h2>' + title + '</h2><p class="modal-sub">' + text + '</p>' +
    '<div class="end-stats">' +
    '<div class="end-stat"><b>' + Math.max(1, run.floor) + '</b>Floor reached</div>' +
    '<div class="end-stat"><b>' + run.battlesWon + '</b>Battles won</div>' +
    '<div class="end-stat"><b>' + run.elitesWon + '</b>Elites felled</div>' +
    '<div class="end-stat"><b>' + run.deck.length + '</b>Cards in deck</div>' +
    '<div class="end-stat"><b>' + run.relics.length + '</b>Relics</div>' +
    '<div class="end-stat"><b>' + run.goldEarned + '</b>Gold earned</div></div>' +
    '<button class="big-btn" id="again-btn">Start a New Run</button>');
  document.getElementById('again-btn').onclick = function () {
    closeModal();
    run = null; battle = null; screen = 'title';
    renderAll();
  };
}

/* ---------------- rest, shop, treasure, events ---------------- */
function showRestModal() {
  const healAmount = Math.floor(run.maxHp * 0.3);
  showModal(
    '<div class="event-icon">' + iconSvg('campfire', 46) + '</div>' +
    '<h2>Rest Site</h2><p class="modal-sub">A quiet bench under a pear tree. ' +
    'Your gears cool. Choose one:</p>' +
    '<button class="choice-btn" id="rest-heal"><b>Rest</b><span>Heal ' + healAmount +
    ' HP (30% of max). You are at ' + run.hp + '/' + run.maxHp + '.</span></button>' +
    '<button class="choice-btn" id="rest-upgrade"><b>Sharpen</b><span>Upgrade a card in your deck permanently.</span></button>');
  document.getElementById('rest-heal').onclick = function () {
    run.hp = Math.min(run.maxHp, run.hp + healAmount);
    SoundBox.heal();
    closeModal(); saveRun(); renderAll();
  };
  document.getElementById('rest-upgrade').onclick = function () {
    showCardPickerModal('Choose a card to upgrade', function (inst) { return !inst.up; },
      function (inst) {
        inst.up = true;
        SoundBox.buff();
        closeModal(); saveRun(); renderAll();
      });
  };
}
function showCardPickerModal(title, filterFn, onPick) {
  const picks = run.deck.filter(filterFn);
  if (!picks.length) {
    showModal('<h2>' + esc(title) + '</h2><p class="modal-sub">No eligible cards.</p>' +
      '<button class="ghost-btn" id="picker-back">Back</button>');
    document.getElementById('picker-back').onclick = function () { closeModal(); renderAll(); };
    return;
  }
  showModal('<h2>' + esc(title) + '</h2><div class="deck-grid">' +
    picks.map(function (inst, i) {
      return cardHtml(inst, { extraClass: 'pickable', data: 'data-pick="' + i + '"' });
    }).join('') + '</div>');
  $modalRoot.querySelectorAll('[data-pick]').forEach(function (el) {
    el.onclick = function () { onPick(picks[parseInt(el.getAttribute('data-pick'), 10)]); };
  });
}
function shopPrice(base) {
  return hasRelic(run, 'merchantcog') ? Math.round(base * 0.75) : base;
}
function showShopModal() {
  const cardIds = draftChoices(5, false);
  const cardPrices = cardIds.map(function (inst) {
    const rarity = cardDef(inst).rarity;
    return shopPrice(rarity === 'rare' ? 145 : rarity === 'uncommon' ? 78 : 48) + rngInt(run.rng, -6, 8);
  });
  const relicId = randomUnownedRelic();
  const relicPrice = shopPrice(155);
  const potionId = rngPick(run.rng, Object.keys(POTIONS));
  const potionPrice = shopPrice(52);
  let removeCost = shopPrice(75);
  const sold = { cards: {}, relic: false, potion: false, removed: false };

  function renderShop() {
    const cardsHtml = cardIds.map(function (inst, i) {
      const isSold = sold.cards[i];
      const afford = run.gold >= cardPrices[i];
      return '<div class="shop-item' + (isSold ? ' sold' : '') + '">' +
        cardHtml(inst, { extraClass: isSold ? '' : 'pickable', data: 'data-shop-card="' + i + '"' }) +
        '<div><span class="price-tag">' + iconSvg('coin', 15, '#ffd97a') +
        (isSold ? 'SOLD' : cardPrices[i]) + '</span></div></div>';
    }).join('');
    showModal(
      '<div class="event-icon">' + iconSvg('shop', 44) + '</div>' +
      '<h2>The Wandering Stall</h2>' +
      '<p class="modal-sub">"Fresh cards, honest prices," clicks the merchant. You have <b>' +
      run.gold + ' gold</b>.</p>' +
      '<div class="shop-grid">' + cardsHtml + '</div>' +
      '<div class="shop-grid">' +
      (relicId ? '<div class="shop-item' + (sold.relic ? ' sold' : '') + '"><div class="shop-relic">' +
        relicBadgeHtml(relicId, 28) + '<b>' + RELICS[relicId].name + '</b><span>' + RELICS[relicId].desc +
        '</span></div><div><span class="price-tag">' + iconSvg('coin', 15, '#ffd97a') +
        (sold.relic ? 'SOLD' : relicPrice) + '</span></div></div>' : '') +
      '<div class="shop-item' + (sold.potion ? ' sold' : '') + '"><div class="shop-relic">' +
      '<div class="potion-badge" style="margin:0 auto 8px;width:52px;height:52px">' +
      iconSvg(POTIONS[potionId].icon, 28) + '</div><b>' + POTIONS[potionId].name + '</b><span>' +
      POTIONS[potionId].desc + '</span></div><div><span class="price-tag">' +
      iconSvg('coin', 15, '#ffd97a') + (sold.potion ? 'SOLD' : potionPrice) + '</span></div></div>' +
      '</div>' +
      '<button class="choice-btn" id="shop-remove"' + (sold.removed || run.gold < removeCost ? ' disabled' : '') +
      '><b>Card removal - ' + removeCost + ' gold</b><span>Cut one card from your deck for good.</span></button>' +
      '<button class="big-btn" id="shop-leave">Leave the stall</button>');
    $modalRoot.querySelectorAll('[data-shop-card]').forEach(function (el) {
      el.onclick = function () {
        const i = parseInt(el.getAttribute('data-shop-card'), 10);
        if (sold.cards[i] || run.gold < cardPrices[i]) return;
        run.gold -= cardPrices[i];
        run.deck.push(cardIds[i]);
        run.cardsTaken += 1;
        sold.cards[i] = true;
        SoundBox.coin();
        renderTopbar(); renderShop();
      };
    });
    const relicEl = $modalRoot.querySelector('.shop-relic');
    if (relicEl && relicId) {
      relicEl.style.cursor = 'pointer';
      relicEl.onclick = function () {
        if (sold.relic || run.gold < relicPrice) return;
        run.gold -= relicPrice;
        gainRelic(relicId);
        sold.relic = true;
        SoundBox.coin();
        renderTopbar(); renderShop();
      };
    }
    document.getElementById('shop-remove').onclick = function () {
      if (sold.removed || run.gold < removeCost) return;
      showCardPickerModal('Choose a card to remove', function () { return true; }, function (inst) {
        run.gold -= removeCost;
        run.deck.splice(run.deck.indexOf(inst), 1);
        sold.removed = true;
        SoundBox.coin();
        renderTopbar();
        renderShop();
      });
    };
    document.getElementById('shop-leave').onclick = function () {
      SoundBox.click();
      closeModal(); saveRun(); renderAll();
    };
    /* potion purchase via its price tag area */
    const potionBox = $modalRoot.querySelectorAll('.shop-relic')[relicId ? 1 : 0];
    if (potionBox) {
      potionBox.style.cursor = 'pointer';
      potionBox.onclick = function () {
        if (sold.potion || run.gold < potionPrice || run.potions.length >= 3) return;
        run.gold -= potionPrice;
        run.potions.push(potionId);
        sold.potion = true;
        SoundBox.coin();
        renderTopbar(); renderShop();
      };
    }
  }
  renderShop();
}
function showTreasureModal() {
  const relicId = randomUnownedRelic();
  const goldGain = rngInt(run.rng, 25, 45);
  run.gold += goldGain;
  run.goldEarned += goldGain;
  if (relicId) gainRelic(relicId);
  SoundBox.coin();
  showModal(
    '<div class="event-icon">' + iconSvg('chest', 50) + '</div>' +
    '<h2>Treasure</h2><p class="modal-sub">A gardener\'s cache, buried and forgotten: <b>' +
    goldGain + ' gold</b>' +
    (relicId ? ' and the <b>' + RELICS[relicId].name + '</b> - ' + RELICS[relicId].desc : '') +
    '</p><button class="big-btn" id="treasure-ok">Take it and climb on</button>');
  document.getElementById('treasure-ok').onclick = function () {
    closeModal(); saveRun(); renderAll();
  };
  renderTopbar();
}
function applyEventEffects(effects) {
  const messages = [];
  for (const effect of effects) {
    const kind = effect[0], amount = effect[1] || 0;
    if (kind === 'heal') {
      run.hp = Math.min(run.maxHp, run.hp + amount);
      messages.push('Healed ' + amount + ' HP.');
    } else if (kind === 'loseHp') {
      run.hp = Math.max(1, run.hp - amount);
      messages.push('Lost ' + amount + ' HP.');
    } else if (kind === 'gold') {
      run.gold = Math.max(0, run.gold + amount);
      if (amount > 0) run.goldEarned += amount;
      messages.push(amount >= 0 ? 'Gained ' + amount + ' gold.' : 'Paid ' + (-amount) + ' gold.');
    } else if (kind === 'maxHp') {
      run.maxHp += amount;
      run.hp += amount;
      messages.push('Max HP +' + amount + '.');
    } else if (kind === 'relic') {
      const id = randomUnownedRelic();
      if (id) { gainRelic(id); messages.push('Gained relic: ' + RELICS[id].name + '.'); }
      else { run.gold += 60; messages.push('No relics left - took 60 gold instead.'); }
    } else if (kind === 'potion') {
      const id = gainPotion();
      messages.push(id ? 'Gained potion: ' + POTIONS[id].name + '.' : 'Potion slots full.');
    } else if (kind === 'cardRare') {
      const rares = draftPoolIds().filter(function (id) { return CARDS[id].rarity === 'rare'; });
      const inst = makeCard(rngPick(run.rng, rares));
      run.deck.push(inst);
      run.cardsTaken += 1;
      messages.push('Added ' + cardTitle(inst) + ' to your deck.');
    } else if (kind === 'upgradeRandom') {
      const candidates = run.deck.filter(function (c) { return !c.up; });
      if (candidates.length) {
        const inst = rngPick(run.rng, candidates);
        inst.up = true;
        messages.push('Upgraded ' + cardTitle(inst) + '.');
      } else messages.push('Every card is already upgraded.');
    } else if (kind === 'removeRandom') {
      if (run.deck.length > 5) {
        const inst = rngPick(run.rng, run.deck);
        run.deck.splice(run.deck.indexOf(inst), 1);
        messages.push('Removed ' + cardTitle(inst) + ' from your deck.');
      } else messages.push('Your deck is too lean to cut.');
    } else if (kind === 'gamble') {
      if (run.rng() < 0.5) {
        run.gold += 90; run.goldEarned += 90;
        messages.push('Heads! Gained 90 gold.');
      } else {
        run.hp = Math.max(1, run.hp - 10);
        messages.push('Tails. Lost 10 HP.');
      }
    } else if (kind === 'nothing') {
      messages.push('You walk on.');
    }
  }
  return messages.join(' ');
}
function showEventModal() {
  const event = rngPick(run.rng, EVENTS);
  const optionsHtml = event.options.map(function (option, i) {
    const cost = option.effects.filter(function (e) { return e[0] === 'gold' && e[1] < 0; })
      .reduce(function (sum, e) { return sum - e[1]; }, 0);
    const disabled = run.gold < cost ? ' disabled' : '';
    return '<button class="choice-btn" data-event-option="' + i + '"' + disabled + '><b>' +
      esc(option.label) + '</b><span>' + esc(option.desc) + '</span></button>';
  }).join('');
  showModal(
    '<div class="event-icon">' + iconSvg(event.icon, 48) + '</div>' +
    '<h2>' + esc(event.title) + '</h2><p class="modal-sub">' + esc(event.text) + '</p>' +
    optionsHtml);
  $modalRoot.querySelectorAll('[data-event-option]').forEach(function (el) {
    el.onclick = function () {
      const option = event.options[parseInt(el.getAttribute('data-event-option'), 10)];
      const message = applyEventEffects(option.effects);
      SoundBox.buff();
      showModal('<div class="event-icon">' + iconSvg(event.icon, 48) + '</div>' +
        '<h2>' + esc(event.title) + '</h2><p class="modal-sub">' + esc(message) + '</p>' +
        '<button class="big-btn" id="event-ok">Climb on</button>');
      document.getElementById('event-ok').onclick = function () {
        closeModal(); saveRun(); renderAll();
      };
      renderTopbar();
    };
  });
}

/* ---------------- deck and help modals ---------------- */
function showDeckModal() {
  const sorted = run.deck.slice().sort(function (a, b) {
    return cardTitle(a).localeCompare(cardTitle(b));
  });
  showModal('<h2>Your Deck (' + run.deck.length + ' cards)</h2>' +
    '<p class="modal-sub">Seed ' + esc(run.seed) + ' · Floor ' + Math.max(1, run.floor) +
    ' · ' + run.relics.length + ' relics</p>' +
    '<div class="deck-grid">' + sorted.map(function (inst) { return cardHtml(inst); }).join('') + '</div>' +
    '<button class="big-btn" id="deck-close">Close</button>');
  document.getElementById('deck-close').onclick = function () { closeModal(); };
}
function showHelpModal() {
  showModal('<h2>How to Play</h2>' +
    '<p class="modal-sub" style="text-align:left">' +
    '<b>Goal:</b> climb 11 floors of branching paths and defeat the Orchard Mother.<br><br>' +
    '<b>Battle:</b> you draw 5 cards and gain 3 Energy each turn. Click a card to play it; ' +
    'attack cards then ask for a target when several enemies stand. Number keys 1-9 play cards, ' +
    'E or Space ends the turn, Esc cancels targeting. The bubble above each enemy is its intent - ' +
    'plan your Block around it.<br><br>' +
    '<b>Keywords:</b> Block absorbs damage and fades each turn. Poison ticks at the start of the ' +
    'enemy turn, ignoring Block. Weak cuts attack damage by 25%. Vulnerable makes attacks hit ' +
    '50% harder. Strength adds damage to every hit; Dexterity adds Block. Exhaust cards leave ' +
    'the battle; Retain cards stay in hand. Powers stay active all battle.<br><br>' +
    '<b>Growth:</b> draft 1 of 3 cards after each battle, take relics from elites and treasure, ' +
    'heal or upgrade at rest sites, and buy or remove cards at shops. Potions (top bar) can be ' +
    'drunk any time during battle. Add ?seed=123 to the address to replay the same orchard.</p>' +
    '<button class="big-btn" id="help-close">Back to the orchard</button>');
  document.getElementById('help-close').onclick = function () { closeModal(); };
}

/* ---------------- keyboard ---------------- */
document.addEventListener('keydown', function (event) {
  if (screen !== 'battle' || modalOpen || busy || !battle || battle.over) return;
  if (event.key >= '1' && event.key <= '9') {
    const idx = parseInt(event.key, 10) - 1;
    if (idx < battle.hand.length) clickHandCard(idx);
  } else if (event.key === 'e' || event.key === 'E' || event.key === ' ') {
    event.preventDefault();
    endTurn();
  } else if (event.key === 'Escape') {
    selectedHand = -1;
    renderBattle();
  }
});

/* ---------------- screenshot staging (?shot=...) ----------------
   Jumps straight into a rich, representative state using the real game
   rendering, so screenshots show actual gameplay. */
function stageShotMode(mode) {
  newRun('orchard-7');
  run.hp = 54; run.gold = 187;
  run.deck = starterDeck().concat([
    makeCard('sawtooth'), makeCard('hedge', true), makeCard('chainsaw', true),
    makeCard('thornvine'), makeCard('watering'), makeCard('fertilizer'),
    makeCard('bees'), makeCard('mulch'),
  ]);
  run.relics = ['luckygear', 'whetstone', 'barkcharm', 'seedpouch'];
  run.potions = ['heal', 'poison'];
  /* walk a path up the map so visited/current nodes look lived-in */
  let node = run.map.rows[0][1];
  for (let row = 0; row < 5; row++) {
    node.visited = true;
    run.currentNodeId = node.id;
    run.floor = node.row + 1;
    const nextRow = run.map.rows[row + 1];
    node = run.map.byId[node.next[0]] || nextRow[0];
  }
  run.floor = 6;
  if (mode === 'map') {
    screen = 'map';
    renderAll();
    return;
  }
  if (mode === 'draft') {
    screen = 'map';
    renderAll();
    showDraftModal(24, 'energy', null,
      [makeCard('chainsaw'), makeCard('acidrain'), makeCard('mothergear')]);
    return;
  }
  const kind = mode === 'boss' ? 'boss' : 'battle';
  battle = startBattle(run, kind, mode === 'boss' ? 11 : 5);
  if (mode === 'boss') {
    run.floor = 12; run.hp = 61;
    run.relics = ['luckygear', 'whetstone', 'barkcharm', 'seedpouch', 'thorngloves', 'poisonvial'];
    battle.enemies[0].hp = 118;
    battle.enemies[0].poison = 6;
    battle.enemies[0].intent = { kind: 'atk', dmg: 12, hits: 2 };
    battle.hand = [makeCard('chainsaw', true), makeCard('perfectprune'), makeCard('hedge', true),
      makeCard('thornvine'), makeCard('overwind')];
    battle.str = 2; battle.playerBlock = 11; battle.energy = 3;
  } else {
    battle.enemies = [spawnEnemy(run.rng, 'peachbot', 5), spawnEnemy(run.rng, 'lemonbot', 5)];
    battle.enemies[0].hp = 27; battle.enemies[0].poison = 4; battle.enemies[0].vuln = 2;
    battle.enemies[0].intent = { kind: 'atk', dmg: 11 };
    battle.enemies[1].hp = 19; battle.enemies[1].block = 6;
    battle.enemies[1].intent = { kind: 'debuff', vuln: 2 };
    battle.hand = [makeCard('chainsaw', true), makeCard('seedbomb'), makeCard('hedge', true),
      makeCard('thornvine'), makeCard('watering')];
    battle.str = 2; battle.playerBlock = 9; battle.energy = 3;
    battle.log = ['Peach Duelist winds up a heavy cut.'];
  }
  battle.drawPile = run.deck.slice(0, 9).map(function (c) { return makeCard(c.id, c.up); });
  battle.discardPile = run.deck.slice(9, 13).map(function (c) { return makeCard(c.id, c.up); });
  screen = 'battle';
  selectedHand = -1; busy = false;
  renderAll();
}

/* ---------------- boot ---------------- */
(function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    stageShotMode(shot);
    return;
  }
  const seedParam = params.get('seed');
  if (seedParam) {
    newRun(seedParam);
    return;
  }
  screen = 'title';
  renderAll();
})();
