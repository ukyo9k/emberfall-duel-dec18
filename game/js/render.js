// render.js — draws the whole table from state: hero bars, hands,
// lanes, intent, combo pips and the duel log. No game rules live here.
import { SUITS } from './cards.js';

const $ = (id) => document.getElementById(id);

export function cardElement(card, { faceDown = false } = {}) {
  const el = document.createElement('div');
  if (faceDown) { el.className = 'card back'; el.title = "Vesper's card"; return el; }
  const suit = SUITS[card.suit];
  el.className = `card suit-${card.suit}`;
  el.dataset.uid = card.uid;
  const stats = card.type === 'creature'
    ? `<span class="badge atk" title="Attack">${card.atk}</span>
       <span class="kw">${card.kw ? { guard: '🛡 Guard', swift: '⚡ Swift', thorns: '🌵 Thorns', drain: '🩸 Drain' }[card.kw] : ''}</span>
       <span class="badge hp${card.curHp < card.hp ? ' hurt' : ''}" title="Health">${card.curHp}</span>`
    : `<span class="kw">✦ SPELL ✦</span>`;
  el.innerHTML = `
    <span class="cost" title="Energy cost">${card.cost}</span>
    <div class="suitband"><span>${suit.shape} ${card.name}</span><span>${suit.shape}</span></div>
    <div class="art">${card.art}</div>
    <div class="kind">${suit.name.toUpperCase()} ${card.type.toUpperCase()}</div>
    <div class="text">${card.text}</div>
    <div class="stats">${stats}</div>`;
  el.title = `${card.name} — ${card.cost} energy. ${card.text}`;
  return el;
}

function energyPips(hero) {
  let out = '';
  for (let i = 0; i < Math.max(hero.maxEnergy, hero.energy); i++) out += i < hero.energy ? '◆' : '<span class="spent">◆</span>';
  return out + ` ${hero.energy}/${hero.maxEnergy}`;
}

function renderHero(prefix, hero) {
  $(prefix + '-hp').textContent = `♥ ${Math.max(0, hero.hp)}`;
  $(prefix + '-shield').textContent = `🛡 ${hero.shield}`;
  $(prefix + '-energy').innerHTML = energyPips(hero);
  $(prefix + '-deck').textContent = `🂠 ${hero.deck.length} in deck`;
}

function renderBoard(state, handlers) {
  for (const side of ['enemy', 'player']) {
    const row = $(side + '-board');
    row.className = 'board-row' + (side === 'enemy' ? ' enemy-row' : '');
    row.innerHTML = '';
    state[side].board.forEach((card, lane) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.dataset.side = side;
      slot.dataset.lane = lane;
      const ui = state.ui;
      if (!card) {
        slot.innerHTML = `<span class="ghost">${['▲', '●', '◆'][lane]}</span>`;
        if (side === 'player' && ui.selectedUid && ui.selectedType === 'creature' && state.turn === 'player' && !state.busy) {
          slot.classList.add('open-target');
        }
      } else {
        const el = cardElement(card);
        if (side === 'player') {
          if (card.ready && state.turn === 'player' && !state.busy) el.classList.add('ready');
          if (!card.ready) el.classList.add('exhausted');
          if (ui.attackerLane === lane) el.classList.add('attacker');
        } else if (ui.targetLanes.includes(lane)) {
          el.classList.add('targetable');
        }
        if (!card.ready && card.justPlayed) el.insertAdjacentHTML('beforeend', '<span class="zzz">💤</span>');
        slot.appendChild(el);
      }
      slot.addEventListener('click', () => handlers.onSlot(side, lane));
      row.appendChild(slot);
    });
  }
}

function renderHands(state, handlers) {
  const enemyHand = $('enemy-hand');
  enemyHand.innerHTML = '';
  state.enemy.hand.forEach(() => enemyHand.appendChild(cardElement(null, { faceDown: true })));

  const playerHand = $('player-hand');
  playerHand.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    const el = cardElement(card);
    el.style.animationDelay = `${i * 0.06}s`;
    if (card.cost > state.player.energy || state.turn !== 'player') el.classList.add('unaffordable');
    if (state.ui.selectedUid === card.uid) el.classList.add('selected');
    el.addEventListener('click', () => handlers.onHandCard(card));
    playerHand.appendChild(el);
  });
}

export function renderAll(state, handlers) {
  renderHero('enemy', state.enemy);
  renderHero('player', state.player);
  renderBoard(state, handlers);
  renderHands(state, handlers);
  $('intent').innerHTML = state.intent;
  $('round-banner').textContent = `ROUND ${state.round}`;
  $('turn-banner').textContent = state.screen !== 'play' ? ''
    : state.turn === 'player' ? '✦ Your turn — play cards, then attack ✦' : "🦉 Vesper's turn…";
  $('end-turn').disabled = state.turn !== 'player' || state.busy || state.screen !== 'play';
  $('enemy-portrait').classList.toggle('targetable', state.ui.heroTargetable);
  const suits = Object.entries(SUITS).map(([key, suit]) =>
    `<span class="pip${state.suitsThisTurn[key] ? ' lit' : ''}" style="color:${suit.color}" title="${suit.resonance}">${suit.shape}</span>`).join('');
  $('combo-meter').innerHTML = suits + '<span style="color:#ffe9a8;font-size:13px">Resonance</span>';
  $('log').innerHTML = '<h3>📜 DUEL LOG</h3>' + state.log.slice(-9)
    .map((line, i, arr) => `<p class="${i === arr.length - 1 ? 'fresh' : ''}">${line}</p>`).join('');
}

// Floating damage / heal numbers and other one-shot effects.
export function floatNumber(text, color, anchorEl) {
  const layer = $('fx-layer');
  const table = $('table').getBoundingClientRect();
  const rect = anchorEl ? anchorEl.getBoundingClientRect() : table;
  const scale = table.width / 1280;
  const el = document.createElement('div');
  el.className = 'float-num';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${(rect.left - table.left) / scale + rect.width / scale / 2 - 18}px`;
  el.style.top = `${(rect.top - table.top) / scale + 6}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function slotElement(side, lane) {
  return document.querySelector(`.slot[data-side="${side}"][data-lane="${lane}"] .card`);
}
export function portraitElement(side) { return $(side + '-portrait'); }

let toastTimer = null;
export function toast(message, ms = 1500) {
  const el = $('toast');
  el.innerHTML = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

export function confettiBurst() {
  const layer = $('fx-layer');
  const colors = ['#ff7a2f', '#2fb7ff', '#58d977', '#b78cff', '#f4c95d'];
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti';
    piece.style.left = `${Math.random() * 1260}px`;
    piece.style.top = `${-30 - Math.random() * 160}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = `${1.8 + Math.random() * 1.8}s`;
    piece.style.animationDelay = `${Math.random() * 0.7}s`;
    layer.appendChild(piece);
    setTimeout(() => piece.remove(), 4600);
  }
}

export function fitStage() {
  const scale = Math.min(window.innerWidth / 1300, window.innerHeight / 820, 1.15);
  $('table').style.transform = `scale(${scale})`;
}
