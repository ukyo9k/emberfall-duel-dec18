// main.js — duel state and turn flow for Emberfall Duel.
// Rules in one place: energy, lanes, Guard/Swift/Thorns/Drain,
// suit Resonance, targeted spells, Vesper's animated turn, win/loss.
import { SUITS, makeCard, buildDeck } from './cards.js';
import { nextPlay, chooseAttack, describeIntent } from './ai.js';
import { renderAll, cardElement, floatNumber, slotElement, portraitElement, toast, confettiBurst, fitStage } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const TARGETED = ['bolt', 'bolt-draw', 'moonfall'];
const maxEnergyForRound = (round) => Math.min(2 + round, 8);

function freshHero(hp) {
  return { hp, maxHp: hp, shield: 0, energy: 3, maxEnergy: 3, hand: [], deck: [], board: [null, null, null], fatigue: 0 };
}

let state = null;
function freshState(difficulty = 'standard') {
  const enemyHp = { story: 20, standard: 24, brutal: 30 }[difficulty];
  return {
    screen: 'title', difficulty, round: 1, turn: 'player', busy: false,
    player: freshHero(24), enemy: freshHero(enemyHp),
    suitsThisTurn: {}, intent: '👁 Intent: Vesper is watching…',
    log: ['🏮 The lantern hangs between you.'],
    stats: { played: 0, damage: 0, kills: 0, resonances: 0 },
    ui: { selectedUid: null, selectedType: null, attackerLane: null, targetLanes: [], heroTargetable: false },
  };
}
const render = () => renderAll(state, handlers);
const other = (side) => (side === 'player' ? 'enemy' : 'player');
const heroName = (side) => (side === 'player' ? 'You' : 'Vesper');
function log(line) { state.log.push(line); }

function clearSelection() {
  state.ui = { selectedUid: null, selectedType: null, attackerLane: null, targetLanes: [], heroTargetable: false };
}

// ---------- core effects ----------
function drawCards(side, count) {
  const hero = state[side];
  for (let i = 0; i < count; i++) {
    if (!hero.deck.length) {
      hero.fatigue += 1;
      log(`🂠 ${heroName(side)}'s deck is empty — fatigue ${hero.fatigue}!`);
      damageHero(side, hero.fatigue, 'fatigue');
      continue;
    }
    const card = hero.deck.pop();
    if (hero.hand.length >= 8) { log(`🔥 ${heroName(side)}'s hand is full — ${card.name} burns away.`); continue; }
    hero.hand.push(card);
    if (side === 'player') sfx.deal();
  }
}

function damageHero(side, amount, source = '') {
  const hero = state[side];
  const absorbed = Math.min(hero.shield, amount);
  hero.shield -= absorbed;
  hero.hp -= amount - absorbed;
  if (side === 'enemy') state.stats.damage += amount - absorbed;
  floatNumber(absorbed ? `-${amount} 🛡` : `-${amount} ♥`, side === 'enemy' ? '#ffb199' : '#ff8a8a', portraitElement(side));
  if (amount - absorbed > 0) sfx.hurt();
  log(`${source ? source + ': ' : ''}${heroName(side)} takes ${amount} damage${absorbed ? ` (${absorbed} blocked by shield)` : ''}.`);
  checkEnd();
}

function healHero(side, amount) {
  const hero = state[side];
  const healed = Math.min(amount, hero.maxHp - hero.hp);
  hero.hp += healed;
  if (healed > 0) { floatNumber(`+${healed} ♥`, '#a5d6a7', portraitElement(side)); sfx.heal(); }
  log(`${heroName(side)} heals ${healed}.`);
}

function damageCreature(side, lane, amount, source = '') {
  const card = state[side].board[lane];
  if (!card) return;
  card.curHp -= amount;
  floatNumber(`-${amount}`, '#ffe082', slotElement(side, lane));
  log(`${source ? source + ' hits ' : ''}${card.name} for ${amount}.`);
  if (card.curHp <= 0) {
    state[side].board[lane] = null;
    if (side === 'enemy') state.stats.kills += 1;
    log(`💀 ${card.name} is destroyed!`);
    sfx.death();
  }
}

function checkEnd() {
  if (state.screen !== 'play') return;
  if (state.enemy.hp <= 0) endDuel(true);
  else if (state.player.hp <= 0) endDuel(false);
}

function endDuel(won) {
  state.screen = won ? 'win' : 'loss';
  state.busy = false;
  clearSelection();
  const end = $('end-screen');
  end.classList.remove('hidden');
  end.querySelector('.end-inner').classList.toggle('loss', !won);
  $('end-glyph').textContent = won ? '🏮' : '🌑';
  $('end-title').textContent = won ? 'THE LANTERN IS YOURS!' : 'THE LANTERN GOES DARK…';
  $('end-text').textContent = won
    ? 'Vesper bows, tips her hat, and vanishes into the pines. The valley glows again — because of your hand of cards.'
    : 'Vesper hangs your lantern beside a hundred others and hoots softly. Shuffle up. The valley still needs its light.';
  $('end-stats').innerHTML = [
    [state.round, 'ROUNDS'], [state.stats.played, 'CARDS PLAYED'],
    [state.stats.damage, 'DAMAGE DEALT'], [state.stats.kills, 'CREATURES FELLED'],
    [state.stats.resonances, 'RESONANCES'],
  ].map(([n, label]) => `<div class="stat"><b>${n}</b><span>${label}</span></div>`).join('');
  if (won) { sfx.win(); confettiBurst(); } else sfx.loss();
  render();
}

// Resonance: the second card of one suit in a turn fires its bonus, once.
function noteSuitPlayed(side, card) {
  state.suitsThisTurn[card.suit] = (state.suitsThisTurn[card.suit] || 0) + 1;
  if (state.suitsThisTurn[card.suit] !== 2) return;
  const suit = SUITS[card.suit];
  if (side === 'player') state.stats.resonances += 1;
  toast(`${suit.shape} ${suit.resonance}!`, 1400);
  log(`✨ ${suit.resonance} (${heroName(side)}).`);
  sfx.resonance();
  if (card.suit === 'ember') damageHero(other(side), 2, 'Ember Resonance');
  if (card.suit === 'tide') healHero(side, 3);
  if (card.suit === 'thorn') { state[side].shield += 4; sfx.shield(); }
  if (card.suit === 'moon') drawCards(side, 1);
}

// ---------- playing cards ----------
function resolveSpell(side, card, target) {
  const foe = other(side);
  sfx.spell();
  log(`${heroName(side)} cast${side === 'player' ? '' : 's'} ${card.art} ${card.name}.`);
  switch (card.spell) {
    case 'bolt': case 'bolt-draw': case 'moonfall': {
      if (target?.kind === 'creature') damageCreature(foe, target.lane, card.amount, card.name);
      else damageHero(foe, card.amount, card.name);
      if (card.spell === 'bolt-draw') drawCards(side, 1);
      if (card.spell === 'moonfall') healHero(side, 3);
      break;
    }
    case 'sweep':
      [0, 1, 2].forEach((lane) => { if (state[foe].board[lane]) damageCreature(foe, lane, card.amount, card.name); });
      break;
    case 'heal': healHero(side, card.amount); drawCards(side, 1); break;
    case 'shield': state[side].shield += card.amount; sfx.shield(); log(`${heroName(side)} gain${side === 'player' ? '' : 's'} ${card.amount} shield.`); break;
    case 'grow':
      state[side].board.forEach((c) => { if (c) { c.atk += 1; c.hp += 1; c.curHp += 1; } });
      state[side].shield += 3; sfx.shield();
      log(`${heroName(side)}'s creatures grow +1/+1.`);
      break;
    case 'starlight': state[side].energy += card.amount; drawCards(side, 1); break;
  }
}

function playCard(side, card, { lane = -1, target = null } = {}) {
  const hero = state[side];
  hero.energy -= card.cost;
  hero.hand = hero.hand.filter((c) => c !== card);
  if (side === 'player') state.stats.played += 1;
  if (card.type === 'creature') {
    card.ready = card.kw === 'swift';
    card.justPlayed = true;
    hero.board[lane] = card;
    sfx.summon();
    log(`${heroName(side)} play${side === 'player' ? '' : 's'} ${card.art} ${card.name} (${card.atk}/${card.curHp}) in the ${['left', 'centre', 'right'][lane]} lane.`);
    if (card.id === 'night-oracle') drawCards(side, 1);
  } else {
    resolveSpell(side, card, target);
  }
  noteSuitPlayed(side, card);
  checkEnd();
  render();
}

// ---------- combat ----------
function legalTargets(side, lane) {
  const foe = state[other(side)];
  const guards = [0, 1, 2].filter((l) => foe.board[l]?.kw === 'guard');
  if (guards.length) return { lanes: guards, hero: false };
  if (foe.board[lane]) return { lanes: [lane], hero: false };
  return { lanes: [], hero: true };
}

async function attack(side, lane, target) {
  const attacker = state[side].board[lane];
  if (!attacker || !attacker.ready || state.screen !== 'play') return;
  attacker.ready = false;
  attacker.justPlayed = false;
  const el = slotElement(side, lane);
  if (el) el.classList.add('lunging');
  sfx.attack();
  await sleep(260);
  const foe = other(side);
  if (target.kind === 'hero') {
    log(`${attacker.art} ${attacker.name} strikes ${heroName(foe)} for ${attacker.atk}!`);
    damageHero(foe, attacker.atk, attacker.name);
    if (attacker.kw === 'drain') healHero(side, attacker.atk);
  } else {
    const defender = state[foe].board[target.lane];
    if (defender) {
      log(`${attacker.art} ${attacker.name} attacks ${defender.name}.`);
      const defenderAtk = defender.atk;
      const hadThorns = defender.kw === 'thorns';
      damageCreature(foe, target.lane, attacker.atk, attacker.name);
      if (attacker.kw === 'drain') healHero(side, attacker.atk);
      // The defender strikes back, and Thorns bite on top.
      if (state[side].board[lane] === attacker) {
        damageCreature(side, lane, defenderAtk + (hadThorns ? 1 : 0), defender.name + (hadThorns ? ' + 🌵' : ''));
      }
    }
  }
  checkEnd();
  render();
}

// ---------- turn flow ----------
function beginTurn(side) {
  const hero = state[side];
  state.turn = side;
  state.suitsThisTurn = {};
  hero.maxEnergy = maxEnergyForRound(state.round);
  hero.energy = hero.maxEnergy;
  hero.board.forEach((c) => { if (c) { c.ready = true; c.justPlayed = false; } });
  drawCards(side, 1);
  if (side === 'player') {
    state.intent = describeIntent(state);
    sfx.turn();
    log(`— Round ${state.round}: your turn. Energy ${hero.energy}. —`);
  }
  render();
}

async function enemyTurn() {
  state.busy = true;
  clearSelection();
  beginTurn('enemy');
  log(`🦉 Vesper's turn (round ${state.round}).`);
  render();
  await sleep(650);
  const suits = {};
  for (let step = 0; step < 8 && state.screen === 'play'; step++) {
    const play = nextPlay(state, suits);
    if (!play) break;
    suits[play.card.suit] = (suits[play.card.suit] || 0) + 1;
    playCard('enemy', play.card, play);
    await sleep(720);
  }
  for (let lane = 0; lane < 3 && state.screen === 'play'; lane++) {
    const target = chooseAttack(state, lane);
    if (target) { await attack('enemy', lane, target); await sleep(420); }
  }
  if (state.screen !== 'play') return;
  state.round += 1;
  state.busy = false;
  beginTurn('player');
  toast(`⚔ Round ${state.round} — your turn!`, 1100);
}

function startDuel(difficulty) {
  state = freshState(difficulty);
  state.screen = 'play';
  state.player.deck = buildDeck();
  state.enemy.deck = buildDeck();
  drawCards('player', 5);
  drawCards('enemy', 5);
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  log('🏮 Vesper: "Win my lantern, Keeper — if your hand is honest."');
  beginTurn('player'); // draws the 6th card, sets intent
  toast('⚔ Your turn — click a card, then a lane!', 1700);
}

// ---------- player input ----------
const handlers = {
  onHandCard(card) {
    if (state.screen !== 'play' || state.turn !== 'player' || state.busy) return;
    if (card.cost > state.player.energy) {
      toast(`◆ Not enough energy — ${card.name} costs ${card.cost}.`, 1200);
      sfx.denied();
      return;
    }
    if (card.type === 'spell' && !TARGETED.includes(card.spell)) {
      clearSelection();
      playCard('player', card);
      return;
    }
    if (state.ui.selectedUid === card.uid) { clearSelection(); render(); return; }
    clearSelection();
    state.ui.selectedUid = card.uid;
    state.ui.selectedType = card.type;
    if (card.type === 'spell') {
      state.ui.targetLanes = [0, 1, 2].filter((l) => state.enemy.board[l]);
      state.ui.heroTargetable = true;
      toast(`🎯 ${card.name}: click an enemy creature or Vesper.`, 1300);
    } else if (!state.player.board.includes(null)) {
      toast('All 3 lanes are full — attack to make room!', 1300);
      sfx.denied();
      clearSelection();
      return;
    } else {
      toast(`${card.art} ${card.name}: click a glowing lane.`, 1100);
    }
    sfx.deal();
    render();
  },
  async onSlot(side, lane) {
    if (state.screen !== 'play' || state.turn !== 'player' || state.busy) return;
    const ui = state.ui;
    // Playing a selected creature into a lane.
    if (ui.selectedUid && ui.selectedType === 'creature' && side === 'player' && !state.player.board[lane]) {
      const card = state.player.hand.find((c) => c.uid === ui.selectedUid);
      clearSelection();
      if (card) playCard('player', card, { lane });
      return;
    }
    // Casting a targeted spell.
    if (ui.selectedUid && ui.selectedType === 'spell' && side === 'enemy' && state.enemy.board[lane]) {
      const card = state.player.hand.find((c) => c.uid === ui.selectedUid);
      clearSelection();
      if (card) playCard('player', card, { target: { kind: 'creature', lane } });
      return;
    }
    // Choosing an attacker.
    if (side === 'player') {
      const card = state.player.board[lane];
      if (card && card.ready) {
        clearSelection();
        const legal = legalTargets('player', lane);
        state.ui.attackerLane = lane;
        state.ui.targetLanes = legal.lanes;
        state.ui.heroTargetable = legal.hero;
        toast(legal.hero ? `⚔ ${card.name} can strike Vesper — click her portrait!`
          : `⚔ ${card.name}: click the glowing enemy.`, 1200);
        render();
      } else if (card) {
        toast(card.justPlayed ? `💤 ${card.name} is settling in — it attacks next turn (Swift aside).`
          : `${card.name} has already attacked this turn.`, 1300);
        sfx.denied();
      }
      return;
    }
    // Attacking an enemy creature.
    if (side === 'enemy' && ui.attackerLane !== null && ui.targetLanes.includes(lane)) {
      const from = ui.attackerLane;
      clearSelection();
      state.busy = true;
      await attack('player', from, { kind: 'creature', lane });
      state.busy = false;
      render();
    }
  },
};

$('enemy-portrait').addEventListener('click', async () => {
  if (state.screen !== 'play' || state.turn !== 'player' || state.busy) return;
  const ui = state.ui;
  if (ui.selectedUid && ui.selectedType === 'spell') {
    const card = state.player.hand.find((c) => c.uid === ui.selectedUid);
    clearSelection();
    if (card) playCard('player', card, { target: { kind: 'hero' } });
  } else if (ui.attackerLane !== null && ui.heroTargetable) {
    const from = ui.attackerLane;
    clearSelection();
    state.busy = true;
    await attack('player', from, { kind: 'hero' });
    state.busy = false;
    render();
  }
});

$('end-turn').addEventListener('click', () => {
  if (state.screen === 'play' && state.turn === 'player' && !state.busy) enemyTurn();
});
$('mute').addEventListener('click', (e) => {
  e.currentTarget.textContent = setMuted(!isMuted()) ? '🔇' : '🔊';
});
$('help-btn').addEventListener('click', () => {
  toast('Play cards into lanes · attack opposite or Vesper · 🛡 Guard first · 2 of a suit = Resonance · read the 👁 Intent!', 3400);
});

let chosenDifficulty = 'standard';
document.querySelectorAll('.difficulty button').forEach((btn) => {
  btn.addEventListener('click', () => {
    chosenDifficulty = btn.dataset.diff;
    document.querySelectorAll('.difficulty button').forEach((b) => b.classList.toggle('chosen', b === btn));
    sfx.deal();
  });
});
$('start-btn').addEventListener('click', () => startDuel(chosenDifficulty));
$('again-btn').addEventListener('click', () => startDuel(state.difficulty));

document.addEventListener('keydown', (e) => {
  if (state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { startDuel(chosenDifficulty); return; }
  if ((state.screen === 'win' || state.screen === 'loss') && (e.key === 'Enter' || e.key.toLowerCase() === 'r')) { startDuel(state.difficulty); return; }
  if (state.screen !== 'play' || state.turn !== 'player' || state.busy) return;
  if (e.key === ' ' || e.key.toLowerCase() === 'e') { e.preventDefault(); enemyTurn(); return; }
  if (e.key.toLowerCase() === 'r') { startDuel(state.difficulty); return; }
  if (e.key === 'Escape') { clearSelection(); render(); return; }
  const index = Number(e.key) - 1;
  if (index >= 0 && index < state.player.hand.length) { handlers.onHandCard(state.player.hand[index]); return; }
  if (e.key === 'Enter' && state.ui.selectedUid) {
    const card = state.player.hand.find((c) => c.uid === state.ui.selectedUid);
    if (!card) return;
    if (card.type === 'creature') {
      const lane = state.player.board.findIndex((slot) => !slot);
      if (lane >= 0) handlers.onSlot('player', lane);
    } else {
      const strongest = [0, 1, 2].filter((l) => state.enemy.board[l])
        .sort((a, b) => state.enemy.board[b].atk - state.enemy.board[a].atk)[0];
      if (strongest !== undefined && state.enemy.board[strongest].curHp <= card.amount) handlers.onSlot('enemy', strongest);
      else $('enemy-portrait').click();
    }
  }
});

// ---------- screenshot presets (?shot=cover|title|win|loss) ----------
// Deterministic, rich mid-duel boards so the maker's screenshots show
// the real game at its best. Harmless in normal play (no parameter).
function shotState(kind) {
  state = freshState('standard');
  state.screen = 'play';
  state.round = 6;
  const put = (side, lane, id, { hp = null, ready = true } = {}) => {
    const card = makeCard(id);
    if (hp !== null) card.curHp = hp;
    card.ready = ready;
    card.justPlayed = !ready && side === 'player';
    state[side].board[lane] = card;
    return card;
  };
  put('enemy', 0, 'magma-brute', { hp: 3 });
  put('enemy', 1, 'reef-guardian', { hp: 4 });
  put('enemy', 2, 'moon-moth');
  put('player', 0, 'thorn-knight');
  put('player', 1, 'tide-serpent', { hp: 3 });
  state.player.hp = 17; state.player.shield = 4;
  state.enemy.hp = 13; state.enemy.shield = 2;
  state.player.maxEnergy = 7; state.player.energy = 5;
  state.enemy.maxEnergy = 7; state.enemy.energy = 7;
  state.player.hand = ['kindled-bolt', 'cinder-roc', 'healing-rain', 'umbral-cat', 'barkskin'].map(makeCard);
  state.enemy.hand = ['ash-hound', 'wildfire', 'night-oracle', 'elder-oak'].map(makeCard);
  state.player.deck = buildDeck(() => 0.42).slice(0, 19);
  state.enemy.deck = buildDeck(() => 0.42).slice(0, 18);
  state.suitsThisTurn = { ember: 1, moon: 1 };
  state.intent = '👁 Intent: her ready creatures must chew through your 🛡 Guard (9 attack); she will summon <b>Ash Hound + Night Oracle</b>; watch for a <b>moon</b> Resonance.';
  state.log = [
    '🏮 Vesper: "Win my lantern, Keeper — if your hand is honest."',
    '🦉 Vesper plays 🌋 Magma Brute (5/4) in the left lane.',
    'You play 🦌 Thorn Knight (3/3) in the left lane.',
    '✨ Thorn Resonance: gain 4 shield (You).',
    '🐍 Tide Serpent attacks 🐢 Reef Guardian.',
    '— Round 6: your turn. Energy 7. —',
  ];
  state.stats = { played: 11, damage: 14, kills: 4, resonances: 3 };
  if (kind === 'cover') {
    const selected = state.player.hand[1];
    state.ui.selectedUid = selected.uid;
    state.ui.selectedType = 'creature';
  }
  if (kind === 'win' || kind === 'loss') {
    state.enemy.hp = kind === 'win' ? 0 : 9;
    state.player.hp = kind === 'win' ? 11 : 0;
    state.screen = 'play';
    $('title-screen').classList.add('hidden');
    render();
    endDuel(kind === 'win');
    return;
  }
  $('title-screen').classList.add('hidden');
  render();
}

// ---------- boot ----------
state = freshState('standard');
state.player.deck = buildDeck();
state.enemy.deck = buildDeck();
drawCards('player', 5);
drawCards('enemy', 5);
$('title-fan').innerHTML = '';
['cinder-roc', 'storm-leviathan', 'elder-oak', 'eclipse-warden'].forEach((id) => {
  $('title-fan').appendChild(cardElement(makeCard(id)));
});
fitStage();
window.addEventListener('resize', fitStage);
render();

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'cover' || shot === 'win' || shot === 'loss') shotState(shot);
