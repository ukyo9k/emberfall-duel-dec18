// ai.js — Vesper's brain. Pure decisions over the duel state, so the
// intent reader can peek at the same plans the player must counter.
import { cardValue } from './cards.js';

const boardCreatures = (hero) => hero.board.filter(Boolean);
const emptyLane = (hero) => hero.board.findIndex((slot) => !slot);
const guardsOf = (hero) => hero.board.map((c, lane) => (c && c.kw === 'guard' ? lane : -1)).filter((l) => l >= 0);

// Which lane Vesper prefers for a fresh creature: opposite your weakest
// creature (to win the lane), or an open lane for a swift striker.
export function pickLaneFor(enemy, player, card) {
  const open = [0, 1, 2].filter((lane) => !enemy.board[lane]);
  if (!open.length) return -1;
  let best = open[0], bestScore = -Infinity;
  for (const lane of open) {
    const opposite = player.board[lane];
    let score = Math.random() * 0.6;
    if (!opposite) score += card.kw === 'swift' ? 3 : 1.4;         // open lane = face damage
    else if (card.atk >= opposite.curHp) score += 2.6;             // wins the lane outright
    else if (opposite.atk < card.hp) score += 1.2;                 // survives the trade
    if (card.kw === 'guard') score += opposite ? 1 : 2;            // guards shield the face
    if (score > bestScore) { bestScore = score; best = lane; }
  }
  return best;
}

// Target for a damage spell: finish a big creature, else go face when
// the player is low, else soften the strongest threat.
export function pickSpellTarget(enemy, player, card) {
  const threats = player.board.map((c, lane) => ({ c, lane })).filter((t) => t.c);
  const killable = threats.filter((t) => t.c.curHp <= card.amount)
    .sort((a, b) => cardValue(b.c) - cardValue(a.c))[0];
  if (killable && cardValue(killable.c) >= 4.5) return { kind: 'creature', lane: killable.lane };
  if (player.hp + player.shield <= card.amount + 4) return { kind: 'hero' };
  const biggest = threats.sort((a, b) => b.c.atk - a.c.atk)[0];
  if (biggest && biggest.c.atk >= 4) return { kind: 'creature', lane: biggest.lane };
  return { kind: 'hero' };
}

function spellWorthPlaying(enemy, player, card, sharp) {
  switch (card.spell) {
    case 'sweep': return boardCreatures(player).length >= 2 || boardCreatures(player).some((c) => c.curHp <= 2);
    case 'heal': return enemy.hp <= enemy.maxHp - 5;
    case 'shield': return enemy.hp <= 14 || boardCreatures(player).some((c) => c.ready);
    case 'grow': return boardCreatures(enemy).length >= 1;
    case 'starlight': return enemy.hand.some((c) => c !== card && c.cost > enemy.energy && c.cost <= enemy.energy + 1);
    case 'bolt': case 'bolt-draw': case 'moonfall': {
      const target = pickSpellTarget(enemy, player, card);
      if (target.kind === 'hero') return sharp ? player.hp <= 16 : player.hp <= 11;
      return true;
    }
    default: return true;
  }
}

// The next card Vesper would play with her current energy, or null.
// Creatures first while lanes are open, then worthwhile spells, always
// favouring value per energy; a second card of one suit earns a bonus
// so she hunts Resonance too — and the intent reader can warn you.
export function nextPlay(state, suitsPlayed = {}) {
  const { enemy, player } = state;
  const sharp = state.difficulty === 'brutal';
  const affordable = enemy.hand.filter((c) => c.cost <= enemy.energy);
  let best = null, bestScore = 0;
  for (const card of affordable) {
    let score = cardValue(card) - card.cost * 0.55;
    if (suitsPlayed[card.suit] === 1) score += 1.6; // completes a Resonance
    if (card.type === 'creature') {
      if (emptyLane(enemy) === -1) continue;
      if (card.kw === 'swift' && !player.board.some((c) => c)) score += 0.8;
    } else if (!spellWorthPlaying(enemy, player, card, sharp)) {
      continue;
    }
    if (score > bestScore) { bestScore = score; best = card; }
  }
  if (!best) return null;
  if (best.type === 'creature') return { card: best, lane: pickLaneFor(enemy, player, best) };
  if (['bolt', 'bolt-draw', 'moonfall'].includes(best.spell)) {
    return { card: best, target: pickSpellTarget(enemy, player, best) };
  }
  return { card: best };
}

// Where a ready enemy creature attacks: guards first (weakest guard),
// then a winning trade in its lane, then the face through an open lane,
// then a chump trade only if it removes something bigger.
export function chooseAttack(state, lane) {
  const { enemy, player } = state;
  const attacker = enemy.board[lane];
  if (!attacker || !attacker.ready) return null;
  const guards = guardsOf(player);
  if (guards.length) {
    const lane2 = guards.sort((a, b) => player.board[a].curHp - player.board[b].curHp)[0];
    return { kind: 'creature', lane: lane2 };
  }
  const opposite = player.board[lane];
  if (!opposite) return { kind: 'hero' };
  const kills = attacker.atk >= opposite.curHp;
  const survives = opposite.atk < attacker.curHp;
  if (kills && survives) return { kind: 'creature', lane };
  if (kills && cardValue(opposite) > cardValue(attacker) + 1) return { kind: 'creature', lane };
  if (player.hp + player.shield <= attacker.atk) return { kind: 'creature', lane }; // must clear the lane
  if (state.difficulty === 'story') return { kind: 'creature', lane };
  return null; // hold the creature; a bad trade is worse than waiting
}

// One readable sentence about Vesper's coming turn, from her actual hand
// and board — the counterplay the whole duel is built around.
export function describeIntent(state) {
  const { enemy, player } = state;
  const parts = [];
  const readyAtk = boardCreatures(enemy).filter((c) => c.ready).reduce((s, c) => s + c.atk, 0);
  const guards = guardsOf(player).length;
  if (readyAtk > 0) {
    parts.push(guards ? `her ready creatures must chew through your 🛡 Guard (${readyAtk} attack)`
                      : `her ready creatures threaten <b>${readyAtk} damage</b>`);
  }
  // Simulate her plays on a shallow copy to name what is coming.
  const sim = {
    ...state,
    enemy: { ...enemy, energy: Math.min(2 + state.round, 8), hand: [...enemy.hand], board: [...enemy.board] },
    player: { ...player, board: [...player.board] },
  };
  const suits = {};
  const plays = [];
  for (let guard = 0; guard < 6; guard++) {
    const play = nextPlay(sim, suits);
    if (!play) break;
    plays.push(play.card);
    suits[play.card.suit] = (suits[play.card.suit] || 0) + 1;
    sim.enemy.energy -= play.card.cost;
    sim.enemy.hand = sim.enemy.hand.filter((c) => c !== play.card);
    if (play.card.type === 'creature' && play.lane >= 0) sim.enemy.board[play.lane] = play.card;
    if (play.card.spell === 'starlight') sim.enemy.energy += 2;
  }
  const summons = plays.filter((c) => c.type === 'creature');
  const spells = plays.filter((c) => c.type === 'spell');
  if (summons.length) parts.push(`she will summon <b>${summons.map((c) => c.name).join(' + ')}</b>`);
  if (spells.length) parts.push(`she holds <b>${spells.map((c) => c.name).join(' + ')}</b>`);
  const resonance = Object.entries(suits).find(([, n]) => n >= 2);
  if (resonance) parts.push(`watch for a <b>${resonance[0]}</b> Resonance`);
  if (!parts.length) return '👁 Intent: Vesper has no strong play — press your advantage!';
  return '👁 Intent: ' + parts.join('; ') + '.';
}
