// Lantern Court — game state, turn flow and input. Rendering lives in render.js,
// the Keeper's choices in ai.js, card data in cards.js/config.js, sound in audio.js.
import { PLAYER_HP, KEEPER_HP, ENERGY_PER_TURN, HAND_SIZE, BEATS, COUNTER_BONUS, COMBO_STEP, SUITS } from './config.js';
import { buildDeck, shuffle, makeRng, drawCards, makeCard } from './cards.js';
import { keeperIntent, keeperPlan } from './ai.js';
import { draw } from './render.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

function freshSide(hp, rng) {
  return { hp, maxHp: hp, shield: 0, poison: 0, burn: 0, energy: ENERGY_PER_TURN,
    deck: shuffle(buildDeck(), rng), hand: [], discard: [], played: [] };
}

export function newGame() {
  const rng = makeRng(seed * 7919 + Math.floor(Math.random() * 0));
  const state = {
    screen: 'title', round: 1, turn: 'player', rng,
    player: freshSide(PLAYER_HP, rng), keeper: freshSide(KEEPER_HP, rng),
    selected: -1, hover: -1, combo: 0, chainSuit: null, keeperChainSuit: null,
    lastPlayerSuit: null, intent: null, log: [], floaters: [], particles: [],
    banner: '', bannerT: 0, shake: 0, score: 0, busyUntil: 0, time: 0,
    mouse: { x: -99, y: -99 }, result: null,
  };
  drawCards(state, 'player', HAND_SIZE);
  drawCards(state, 'keeper', HAND_SIZE);
  state.intent = keeperIntent(state);
  return state;
}

let S = newGame();

function log(msg) {
  S.log.push(msg);
  if (S.log.length > 5) S.log.shift();
  statusEl.textContent = msg;
}

function floater(x, y, text, color, big = false) {
  S.floaters.push({ x, y, text, color, big, t: 0 });
}

function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 150;
    S.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, t: 0, color, r: 2 + Math.random() * 3 });
  }
}

function dealDamage(target, amount, x, y, label) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  const through = amount - blocked;
  target.hp = Math.max(0, target.hp - through);
  floater(x, y, through > 0 ? `-${through}` : 'BLOCKED', through > 0 ? '#ff8a70' : '#9fd8e8', amount >= 8);
  if (blocked > 0 && through > 0) floater(x, y + 30, `shield -${blocked}`, '#9fd8e8');
  log(`${label} for ${amount}${blocked ? ` (${blocked} blocked)` : ''}.`);
  if (amount >= 8) S.shake = Math.max(S.shake, 7);
  sfx.hit(amount >= 8);
  checkEnd();
}

function checkEnd() {
  if (S.screen !== 'battle') return;
  if (S.keeper.hp <= 0) endGame(true);
  else if (S.player.hp <= 0) endGame(false);
}

function endGame(won) {
  S.screen = won ? 'win' : 'loss';
  S.score = Math.max(0, S.player.hp * 25 + (won ? 500 : 0) - S.round * 10 + S.combo * 15);
  S.result = { won, rounds: S.round, hpLeft: S.player.hp, score: S.score };
  if (won) { sfx.win(); burst(640, 300, '#f2c14e', 60); burst(440, 260, '#ff6b4a', 40); burst(840, 260, '#39b6d9', 40); }
  else sfx.lose();
}

function playCard(who, card) {
  const me = S[who];
  const foe = who === 'player' ? S.keeper : S.player;
  const foeName = who === 'player' ? 'the Keeper' : 'you';
  const myName = who === 'player' ? 'You play' : 'Keeper plays';
  const idx = me.hand.indexOf(card);
  if (idx < 0 || me.energy < card.cost) return false;
  me.hand.splice(idx, 1);
  me.energy -= card.cost;
  me.played.push(card);
  if (me.played.length > 4) me.discard.push(me.played.shift());

  let bonus = 0;
  const notes = [];
  if (who === 'player') {
    if (S.chainSuit === card.suit) { S.combo += 1; bonus += S.combo * COMBO_STEP; notes.push(`combo x${S.combo + 1}`); }
    else { S.combo = 0; S.chainSuit = card.suit; }
    if (S.intent && BEATS[card.suit] === S.intent.suit) { bonus += COUNTER_BONUS; notes.push('COUNTER!'); }
    S.lastPlayerSuit = card.suit;
  } else if (S.keeperChainSuit === card.suit) {
    bonus += COMBO_STEP; notes.push('Keeper combo');
  } else S.keeperChainSuit = card.suit;

  const v = card.value + bonus;
  const fx = who === 'player' ? 640 : 640;
  const fy = who === 'player' ? 150 : 470;
  sfx.play(card.suit);
  burst(fx, fy + 60, SUITS[card.suit].color, 14);
  log(`${myName} ${card.name} (${SUITS[card.suit].name} ${card.value})${notes.length ? ' — ' + notes.join(', ') : ''}.`);

  if (card.suit === 'ember') {
    dealDamage(foe, v, fx, fy, `${card.name} hits ${foeName}`);
    if (card.value >= 7) { foe.burn += 2; floater(fx + 90, fy, 'BURN 2', '#ff6b4a'); }
  } else if (card.suit === 'tide') {
    me.shield += v;
    floater(fx, who === 'player' ? 470 : 150, `+${v} shield`, '#9fd8e8');
    sfx.shield();
    if (card.value >= 6) { drawCards(S, who, 1); sfx.draw(); }
  } else if (card.suit === 'thorn') {
    dealDamage(foe, Math.ceil(v / 2), fx, fy, `${card.name} stings ${foeName}`);
    foe.poison += 2;
    floater(fx + 90, fy + 6, 'POISON 2', '#8fe388');
    if (card.value >= 7) { me.hp = Math.min(me.maxHp, me.hp + 3); floater(fx - 110, fy, '+3 HP', '#8fe388'); sfx.heal(); }
  } else { // star
    dealDamage(foe, v, fx, fy, `${card.name} strikes ${foeName}`);
    if (card.value >= 6) { me.energy += 1; floater(fx - 110, fy, '+1 energy', '#f2c14e'); }
    else if (who === 'player') { S.combo += 1; floater(fx - 110, fy, 'combo grows', '#f2c14e'); }
  }
  if (S.selected >= S.player.hand.length) S.selected = -1;
  return true;
}

function tickStatuses(who) {
  const side = S[who];
  const name = who === 'player' ? 'You' : 'The Keeper';
  if (side.poison > 0) {
    side.hp = Math.max(0, side.hp - side.poison);
    floater(640, who === 'player' ? 470 : 150, `poison -${side.poison}`, '#8fe388', true);
    log(`${name} suffer${who === 'player' ? '' : 's'} ${side.poison} poison.`);
    side.poison = Math.max(0, side.poison - 1);
  }
  if (side.burn > 0) {
    side.hp = Math.max(0, side.hp - side.burn);
    floater(730, who === 'player' ? 470 : 150, `burn -${side.burn}`, '#ff6b4a');
    side.burn = Math.max(0, side.burn - 1);
  }
  checkEnd();
}

function startPlayerTurn() {
  S.round += 1;
  S.turn = 'player';
  S.player.energy = ENERGY_PER_TURN;
  S.player.shield = Math.floor(S.player.shield / 2);
  S.chainSuit = null; S.combo = 0; S.selected = -1;
  drawCards(S, 'player', Math.max(0, HAND_SIZE - S.player.hand.length));
  S.intent = keeperIntent(S);
  S.banner = `Round ${S.round} — your move`;
  S.bannerT = 1.4;
  tickStatuses('player');
}

function endTurn() {
  if (S.screen !== 'battle' || S.turn !== 'player') return;
  ensureAudio(); sfx.endTurn();
  S.turn = 'keeper';
  S.selected = -1;
  S.keeper.energy = ENERGY_PER_TURN;
  S.keeper.shield = Math.floor(S.keeper.shield / 2);
  S.keeperChainSuit = null;
  drawCards(S, 'keeper', Math.max(0, HAND_SIZE - S.keeper.hand.length));
  S.banner = "The Keeper answers…";
  S.bannerT = 1.1;
  tickStatuses('keeper');
  if (S.screen !== 'battle') return;
  const plan = keeperPlan(S);
  plan.forEach((card, i) => {
    setTimeout(() => { if (S.screen === 'battle') playCard('keeper', card); }, 650 + i * 750);
  });
  setTimeout(() => { if (S.screen === 'battle') startPlayerTurn(); }, 750 + plan.length * 750);
}

function startBattle() {
  const keepShot = shot;
  S = newGame();
  S.screen = 'battle';
  S.banner = 'Round 1 — read the intent, play the counter';
  S.bannerT = 2;
  log('The Keeper shows its intent. Counter its suit for +3.');
  if (keepShot) applyShot(keepShot);
}

// Curated deterministic states for the four screenshots: a rich mid-duel cover,
// the title, and the win and loss screens over the same table.
function applyShot(name) {
  const give = (who, list) => { S[who].hand = list.map(([s, v]) => makeCard(s, v)); };
  if (name === 'title') { S.screen = 'title'; return; }
  S.screen = 'battle';
  S.round = 4;
  S.player.hp = 24; S.player.shield = 6; S.player.energy = 3;
  S.keeper.hp = 21; S.keeper.shield = 4; S.keeper.poison = 2;
  S.combo = 1; S.chainSuit = 'ember';
  give('player', [['ember', 8], ['tide', 7], ['thorn', 6], ['star', 9], ['ember', 5]]);
  give('keeper', [['thorn', 8], ['ember', 6], ['tide', 5], ['star', 4], ['thorn', 3]]);
  S.player.played = [makeCard('ember', 4), makeCard('ember', 7)];
  S.keeper.played = [makeCard('tide', 6), makeCard('thorn', 5)];
  S.intent = S.keeper.hand[0];
  S.selected = 0;
  S.log = ['Keeper: Nightshade — poison 2.',
    'You: Emberfall — combo x2, COUNTER!',
    'Emberfall hits Keeper for 12.'];
  if (name === 'win') { S.keeper.hp = 0; S.player.hp = 18; endGame(true); }
  if (name === 'loss') { S.player.hp = 0; S.keeper.hp = 9; endGame(false); }
}

// ---- layout helpers shared with render via state ----
export function handCardRect(i, count) {
  const cw = 124, ch = 172, gap = 12;
  const total = count * cw + (count - 1) * gap;
  const x = 668 - total / 2 + i * (cw + gap);
  const lift = (i === S.hover || i === S.selected) ? 24 : 0;
  return { x, y: 524 - lift, w: cw, h: ch };
}

function hit(rect, x, y) { return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h; }

const BUTTONS = {
  endTurn: { x: 1078, y: 600, w: 168, h: 52 },
  discard: { x: 1078, y: 536, w: 168, h: 52 },
  start: { x: 490, y: 520, w: 300, h: 64 },
  again: { x: 490, y: 540, w: 300, h: 60 },
};

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / 1280, r.height / 720);
  const ox = (r.width - 1280 * scale) / 2, oy = (r.height - 720 * scale) / 2;
  return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale };
}

canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e);
  S.mouse = p;
  S.hover = -1;
  if (S.screen === 'battle' && S.turn === 'player') {
    S.player.hand.forEach((_, i) => { if (hit(handCardRect(i, S.player.hand.length), p.x, p.y)) S.hover = i; });
  }
});

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = toGame(e);
  if (S.screen === 'title') { if (hit(BUTTONS.start, p.x, p.y)) startBattle(); return; }
  if (S.screen === 'win' || S.screen === 'loss') { if (hit(BUTTONS.again, p.x, p.y)) startBattle(); return; }
  if (S.turn !== 'player') return;
  if (hit(BUTTONS.endTurn, p.x, p.y)) { endTurn(); return; }
  if (hit(BUTTONS.discard, p.x, p.y) && S.selected >= 0) {
    const [gone] = S.player.hand.splice(S.selected, 1);
    S.player.discard.push(gone);
    S.selected = -1;
    drawCards(S, 'player', 1);
    log(`You discard ${gone.name} and draw a fresh card.`);
    sfx.draw();
    return;
  }
  for (let i = 0; i < S.player.hand.length; i++) {
    if (!hit(handCardRect(i, S.player.hand.length), p.x, p.y)) continue;
    if (S.selected === i) {
      const card = S.player.hand[i];
      if (card.cost > S.player.energy) { log(`Not enough energy for ${card.name} (cost ${card.cost}).`); return; }
      playCard('player', card);
      S.selected = -1;
    } else { S.selected = i; sfx.select(); }
    return;
  }
});

window.addEventListener('keydown', (e) => {
  ensureAudio();
  if (S.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { startBattle(); return; }
  if ((S.screen === 'win' || S.screen === 'loss') && (e.key === 'Enter' || e.key.toLowerCase() === 'r')) { startBattle(); return; }
  if (S.screen !== 'battle' || S.turn !== 'player') return;
  const n = Number(e.key);
  if (n >= 1 && n <= S.player.hand.length) { S.selected = n - 1; sfx.select(); }
  else if (e.key === 'Enter' && S.selected >= 0) {
    const card = S.player.hand[S.selected];
    if (card && card.cost <= S.player.energy) { playCard('player', card); S.selected = -1; }
    else log('Not enough energy for that card.');
  } else if (e.key.toLowerCase() === 'e') endTurn();
  else if (e.key.toLowerCase() === 'd' && S.selected >= 0) {
    const [gone] = S.player.hand.splice(S.selected, 1);
    S.player.discard.push(gone); S.selected = -1; drawCards(S, 'player', 1);
  }
});

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

if (shot) { S.screen = 'battle'; applyShot(shot === 'battle' ? 'battle' : shot); if (shot === 'title') S.screen = 'title'; }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  S.time += dt;
  if (S.bannerT > 0) S.bannerT -= dt;
  S.shake = Math.max(0, S.shake - dt * 26);
  for (const f of S.floaters) { f.t += dt; f.y -= dt * 42; }
  S.floaters = S.floaters.filter((f) => f.t < 1.5);
  for (const p of S.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; }
  S.particles = S.particles.filter((p) => p.t < 1.1);
  const scale = Math.min(canvas.width / 1280, canvas.height / 720);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - 1280 * scale) / 2, (canvas.height - 720 * scale) / 2);
  if (S.shake > 0) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
  draw(ctx, S, { handCardRect, BUTTONS });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
