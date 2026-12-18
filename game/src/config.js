// Lantern Court — shared constants: the four suits, their colours and the counter cycle.
export const W = 1280;
export const H = 720;

export const SUITS = {
  ember: { key: 'ember', name: 'Ember', glyph: '▲', color: '#ff6b4a', deep: '#7a2413', pale: '#ffd9c9', role: 'Strike' },
  tide:  { key: 'tide',  name: 'Tide',  glyph: '◆', color: '#39b6d9', deep: '#124e63', pale: '#c9eef8', role: 'Guard' },
  thorn: { key: 'thorn', name: 'Thorn', glyph: '✿', color: '#63c96b', deep: '#1e5226', pale: '#d8f3d2', role: 'Venom' },
  star:  { key: 'star',  name: 'Star',  glyph: '★', color: '#f2c14e', deep: '#6e4d0d', pale: '#fbeec4', role: 'Wild' },
};
export const SUIT_KEYS = Object.keys(SUITS);

// The counter cycle the whole duel turns on: Ember burns Thorn, Thorn drinks Tide,
// Tide quenches Ember. Star answers to no one. Playing the counter suit against the
// Keeper's telegraphed intent adds COUNTER_BONUS to the card's main number.
export const BEATS = { ember: 'thorn', thorn: 'tide', tide: 'ember', star: null };
export const COUNTER_BONUS = 3;
export const COMBO_STEP = 2;

export const PLAYER_HP = 30;
export const KEEPER_HP = 34;
export const ENERGY_PER_TURN = 3;
export const HAND_SIZE = 5;

export const CARD_NAMES = {
  ember: ['Cinder Jab', 'Spark Lash', 'Coal Toss', 'Flame Arc', 'Pyre Kiss', 'Emberfall', 'Dragon Breath', 'Sunforge', 'Last Lantern'],
  tide: ['Mist Veil', 'Ripple Ward', 'Cold Current', 'Tidewall', 'Moonpool', 'Deep Shelter', 'Undertow', 'Glass Tsunami', 'Still Ocean'],
  thorn: ['Thorn Prick', 'Ivy Snare', 'Briar Bite', 'Venom Bloom', 'Root Grasp', 'Nightshade', 'Thorn Crown', 'Elder Venom', 'Worldroot'],
  star: ['Falling Spark', 'Lucky Comet', 'Star Thread', 'Nova Step', 'Constellation', 'Meteor Waltz', 'Aurora Veil', 'Supernova', 'First Star'],
};

export function costOf(value) {
  return value <= 3 ? 1 : value <= 6 ? 2 : 3;
}

export function describeCard(card) {
  const v = card.value;
  switch (card.suit) {
    case 'ember': return v >= 7 ? `Deal ${v}. Burn 2.` : `Deal ${v} damage.`;
    case 'tide': return v >= 6 ? `Gain ${v} shield. Draw 1.` : `Gain ${v} shield.`;
    case 'thorn': return v >= 7 ? `Poison 3. Heal 3.` : `Deal ${Math.ceil(v / 2)}. Poison 2.`;
    case 'star': return v >= 6 ? `Deal ${v}. Gain 1 energy.` : `Deal ${v}. Combo +1.`;
    default: return '';
  }
}
