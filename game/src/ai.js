// The Keeper's brain. It telegraphs an intent suit (its strongest affordable card),
// then on its turn spends its energy greedily: finish the player if it can, shield
// when hurt, favour countering the suit the player chained last, and keep a cheap
// card back when the player's shield is already high.
import { BEATS } from './config.js';

export function keeperIntent(state) {
  const affordable = state.keeper.hand.filter((c) => c.cost <= 3);
  if (!affordable.length) return null;
  return [...affordable].sort((a, b) => b.value - a.value)[0];
}

function scoreCard(state, card) {
  const k = state.keeper;
  const p = state.player;
  let score = card.value;
  if (card.suit === 'ember' || card.suit === 'star') {
    score += 2;
    if (card.value >= p.hp + p.shield) score += 50; // lethal
    if (p.shield >= 8) score -= 4; // don't waste a haymaker on a wall
  }
  if (card.suit === 'tide') {
    score += k.hp <= 12 ? 6 : 1;
    if (k.shield >= 10) score -= 6;
  }
  if (card.suit === 'thorn') {
    score += p.poison === 0 ? 4 : 1;
    if (card.value >= 7 && k.hp <= 14) score += 5; // heal window
  }
  if (state.lastPlayerSuit && BEATS[card.suit] === state.lastPlayerSuit) score += 3;
  if (card.suit === state.keeperChainSuit) score += 2; // keep its own combo alive
  score -= card.cost; // efficiency
  return score;
}

export function keeperPlan(state) {
  const plan = [];
  let energy = state.keeper.energy;
  const hand = [...state.keeper.hand];
  while (energy > 0) {
    const options = hand.filter((c) => c.cost <= energy);
    if (!options.length) break;
    options.sort((a, b) => scoreCard(state, b) - scoreCard(state, a));
    const pick = options[0];
    if (scoreCard(state, pick) < 0 && plan.length) break;
    plan.push(pick);
    energy -= pick.cost;
    hand.splice(hand.indexOf(pick), 1);
    if (pick.suit === 'star' && pick.value >= 6) energy += 1;
  }
  return plan;
}
