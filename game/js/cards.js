// cards.js — the four suits, the card pool, and deck building.
// Every name, creature and spell here is original to Emberfall Duel.

export const SUITS = {
  ember: { name: 'Ember', shape: '▲', color: '#ff7a2f', resonance: 'Ember Resonance: 2 damage to Vesper' },
  tide:  { name: 'Tide',  shape: '●', color: '#2fb7ff', resonance: 'Tide Resonance: heal 3' },
  thorn: { name: 'Thorn', shape: '◆', color: '#58d977', resonance: 'Thorn Resonance: gain 4 shield' },
  moon:  { name: 'Moon',  shape: '☾', color: '#b78cff', resonance: 'Moon Resonance: draw a card' },
};

export const KEYWORDS = {
  guard:  { label: '🛡 Guard',  blurb: 'Enemies must attack this first.' },
  swift:  { label: '⚡ Swift',  blurb: 'Can attack the turn it is played.' },
  thorns: { label: '🌵 Thorns', blurb: 'Attackers take 1 damage.' },
  drain:  { label: '🩸 Drain',  blurb: 'Damage it deals heals its hero.' },
};

// type: 'creature' (atk/hp, sits in a lane) or 'spell' (resolves, then discarded).
// spell kinds: bolt = targeted damage, sweep = damage all enemy creatures,
// heal = heal + draw, shield = gain shield, grow = buff your board,
// starlight = energy + draw, moonfall = targeted damage + heal.
export const CARD_POOL = [
  // ---- ▲ Ember: fast, hot, face-hungry ----
  { id: 'cinder-imp',   name: 'Cinder Imp',   suit: 'ember', cost: 1, type: 'creature', atk: 2, hp: 1, kw: 'swift',  art: '👺', text: '⚡ Swift. First to the fire, first to burn.' },
  { id: 'ash-hound',    name: 'Ash Hound',    suit: 'ember', cost: 2, type: 'creature', atk: 3, hp: 2, kw: null,     art: '🐺', text: 'It fetches sparks and brings back smoke.' },
  { id: 'magma-brute',  name: 'Magma Brute',  suit: 'ember', cost: 4, type: 'creature', atk: 5, hp: 4, kw: null,     art: '🌋', text: 'Slow feet. Very final fists.' },
  { id: 'cinder-roc',   name: 'Cinder Roc',   suit: 'ember', cost: 5, type: 'creature', atk: 4, hp: 4, kw: 'swift',  art: '🦅', text: '⚡ Swift. It nests in chimneys and grudges.' },
  { id: 'kindled-bolt', name: 'Kindled Bolt', suit: 'ember', cost: 2, type: 'spell', spell: 'bolt', amount: 3, art: '🔥', text: 'Deal 3 damage to any enemy.' },
  { id: 'wildfire',     name: 'Wildfire',     suit: 'ember', cost: 4, type: 'spell', spell: 'sweep', amount: 2, art: '☄️', text: 'Deal 2 damage to ALL enemy creatures.' },

  // ---- ● Tide: sustain, draw, big walls ----
  { id: 'mist-sprite',  name: 'Mist Sprite',  suit: 'tide', cost: 1, type: 'creature', atk: 1, hp: 2, kw: 'drain',  art: '🧚', text: '🩸 Drain. It sips the fight and shares.' },
  { id: 'reef-guardian',name: 'Reef Guardian',suit: 'tide', cost: 3, type: 'creature', atk: 2, hp: 5, kw: 'guard',  art: '🐢', text: '🛡 Guard. The reef does not move. You do.' },
  { id: 'tide-serpent', name: 'Tide Serpent', suit: 'tide', cost: 3, type: 'creature', atk: 3, hp: 4, kw: null,     art: '🐍', text: 'It counts your lanterns. Then your ribs.' },
  { id: 'storm-leviathan', name: 'Storm Leviathan', suit: 'tide', cost: 6, type: 'creature', atk: 6, hp: 6, kw: null, art: '🐋', text: 'The harbour bell rings itself when it wakes.' },
  { id: 'healing-rain', name: 'Healing Rain', suit: 'tide', cost: 2, type: 'spell', spell: 'heal', amount: 5, art: '🌧️', text: 'Heal 5. Draw a card.' },
  { id: 'riptide',      name: 'Riptide',      suit: 'tide', cost: 3, type: 'spell', spell: 'bolt-draw', amount: 2, art: '🌊', text: 'Deal 2 damage to any enemy. Draw a card.' },

  // ---- ◆ Thorn: shields, thorns, growing boards ----
  { id: 'bramble-cub',  name: 'Bramble Cub',  suit: 'thorn', cost: 1, type: 'creature', atk: 1, hp: 3, kw: 'thorns', art: '🦔', text: '🌵 Thorns. Hug at your own risk.' },
  { id: 'thorn-knight', name: 'Thorn Knight', suit: 'thorn', cost: 3, type: 'creature', atk: 3, hp: 3, kw: 'guard',  art: '🦌', text: '🛡 Guard. Sworn to the hedge, not the crown.' },
  { id: 'elder-oak',    name: 'Elder Oak',    suit: 'thorn', cost: 5, type: 'creature', atk: 3, hp: 7, kw: 'thorns', art: '🌳', text: '🌵 Thorns. It was old when the valley was young.' },
  { id: 'barkskin',     name: 'Barkskin',     suit: 'thorn', cost: 1, type: 'spell', spell: 'shield', amount: 4, art: '🪵', text: 'Gain 4 shield.' },
  { id: 'overgrowth',   name: 'Overgrowth',   suit: 'thorn', cost: 3, type: 'spell', spell: 'grow', amount: 1, art: '🌿', text: 'Your creatures gain +1/+1. Gain 3 shield.' },

  // ---- ☾ Moon: tricks, energy, card draw ----
  { id: 'moon-moth',    name: 'Moon Moth',    suit: 'moon', cost: 1, type: 'creature', atk: 2, hp: 1, kw: null,      art: '🦋', text: 'It only flies toward stolen light.' },
  { id: 'night-oracle', name: 'Night Oracle', suit: 'moon', cost: 2, type: 'creature', atk: 1, hp: 3, kw: null,      art: '🔮', text: 'When played: draw a card.' },
  { id: 'umbral-cat',   name: 'Umbral Cat',   suit: 'moon', cost: 3, type: 'creature', atk: 4, hp: 2, kw: 'swift',   art: '🐈‍⬛', text: '⚡ Swift. Nine lives, all of them rude.' },
  { id: 'eclipse-warden', name: 'Eclipse Warden', suit: 'moon', cost: 5, type: 'creature', atk: 4, hp: 6, kw: 'guard', art: '🦇', text: '🛡 Guard. It stands where the light was.' },
  { id: 'starlight',    name: 'Starlight',    suit: 'moon', cost: 1, type: 'spell', spell: 'starlight', amount: 2, art: '✨', text: 'Gain 2 energy this turn. Draw a card.' },
  { id: 'moonfall',     name: 'Moonfall',     suit: 'moon', cost: 4, type: 'spell', spell: 'moonfall', amount: 4, art: '🌙', text: 'Deal 4 damage to any enemy. Heal 3.' },
];

let uid = 0;
// A live card instance: pool definition plus per-duel state.
export function makeCard(defId) {
  const def = CARD_POOL.find((c) => c.id === defId);
  if (!def) throw new Error('unknown card ' + defId);
  return { ...def, uid: ++uid, curHp: def.hp ?? null, ready: false, justPlayed: false };
}

export function shuffle(deck, rng = Math.random) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// 36 cards: every pool card, with the cheap staples doubled so early turns sing.
export function buildDeck(rng = Math.random) {
  const deck = [];
  for (const def of CARD_POOL) {
    deck.push(makeCard(def.id));
    if (def.cost <= 3) deck.push(makeCard(def.id));
  }
  return shuffle(deck, rng);
}

export function cardValue(card) {
  // Rough worth used by the AI and the intent reader.
  if (card.type === 'creature') {
    let v = card.atk * 1.15 + card.curHp + (card.kw ? 1.2 : 0);
    if (card.id === 'night-oracle') v += 1.5;
    return v;
  }
  return { bolt: 4.2, sweep: 5, heal: 4.4, 'bolt-draw': 4.6, shield: 3.2, grow: 4.8, starlight: 3.4, moonfall: 6 }[card.spell] ?? 3;
}
