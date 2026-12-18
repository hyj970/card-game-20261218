// Deck building and the seeded shuffle. A deck is the four suits, values 1-9,
// one copy each: 36 cards whose names and costs come from config.js.
import { SUIT_KEYS, CARD_NAMES, costOf } from './config.js';

let nextId = 1;

export function makeCard(suit, value) {
  return {
    id: nextId++,
    suit,
    value,
    cost: costOf(value),
    name: CARD_NAMES[suit][value - 1],
  };
}

export function buildDeck() {
  const deck = [];
  for (const suit of SUIT_KEYS) {
    for (let value = 1; value <= 9; value++) deck.push(makeCard(suit, value));
  }
  return deck;
}

// Small deterministic RNG so ?seed= screenshots and replays deal the same hands.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(deck, rng) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function drawCards(state, who, count) {
  const side = state[who];
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      if (side.discard.length === 0) return;
      side.deck = shuffle(side.discard.splice(0), state.rng);
      state.log.push(`${who === 'player' ? 'You reshuffle' : 'The Keeper reshuffles'} the discard.`);
    }
    if (side.hand.length < 7) side.hand.push(side.deck.pop());
  }
}
