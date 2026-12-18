// All canvas drawing for Lantern Court: the lantern-lit table, readable cards with
// suit colour + shape, both hands, life/shield/energy, intent, combo and overlays.
import { W, H, SUITS, BEATS, describeCard } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 700, font = 'Georgia, serif') {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawBackdrop(ctx, S) {
  const g = ctx.createRadialGradient(640, 330, 120, 640, 360, 820);
  g.addColorStop(0, '#175263');
  g.addColorStop(0.55, '#0d3342');
  g.addColorStop(1, '#05141d');
  ctx.fillStyle = g;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  // hanging lanterns
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 142;
    const sway = Math.sin(S.time * 0.9 + i * 1.7) * 5;
    const y = 34 + (i % 3) * 16;
    ctx.strokeStyle = 'rgba(242,193,78,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x + sway, y); ctx.stroke();
    const glow = ctx.createRadialGradient(x + sway, y + 16, 2, x + sway, y + 16, 46);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x + sway, y + 16, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i % 2 ? '#e4572e' : '#f2c14e';
    ctx.beginPath(); ctx.ellipse(x + sway, y + 16, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,10,0.6)';
    ctx.lineWidth = 1;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath(); ctx.ellipse(x + sway, y + 16, Math.abs(dx) || 3, 19, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // the felt table
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  const felt = ctx.createRadialGradient(640, 350, 80, 640, 360, 560);
  felt.addColorStop(0, '#1d6a5c');
  felt.addColorStop(0.75, '#144e43');
  felt.addColorStop(1, '#0c352d');
  ctx.fillStyle = felt;
  ctx.beginPath(); ctx.ellipse(640, 362, 548, 252, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(640, 362, 548, 252, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,193,78,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(640, 362, 520, 230, 0, 0, Math.PI * 2); ctx.stroke();
  // suit medallion at centre
  ctx.save();
  ctx.translate(640, 362);
  ctx.rotate(S.time * 0.05);
  Object.values(SUITS).forEach((suit, i) => {
    const a = (i / 4) * Math.PI * 2;
    text(ctx, suit.glyph, Math.cos(a) * 52, Math.sin(a) * 30, 26, suit.color);
  });
  ctx.restore();
}

function drawCardFace(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = opts.selected ? 22 : 10;
  ctx.shadowOffsetY = 5;
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fff8e8');
  body.addColorStop(1, suit.pale);
  ctx.fillStyle = body;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = opts.selected ? '#ffd95e' : suit.deep;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.strokeStyle = suit.color;
  ctx.lineWidth = 1.5;
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 9); ctx.stroke();
  // cost orb
  ctx.fillStyle = '#173a4d';
  ctx.beginPath(); ctx.arc(x + 19, y + 19, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(card.cost), x + 19, y + 20, 17, '#ffd95e');
  text(ctx, '⚡', x + w - 18, y + 19, 13, suit.deep);
  // big value + glyph
  text(ctx, String(card.value), x + w / 2, y + h * 0.34, Math.round(w * 0.42), suit.deep);
  text(ctx, suit.glyph, x + w / 2, y + h * 0.56, Math.round(w * 0.3), suit.color);
  // name band
  ctx.fillStyle = suit.deep;
  rr(ctx, x + 7, y + h - 52, w - 14, 45, 8); ctx.fill();
  const nameSize = card.name.length > 13 ? 12 : 14;
  text(ctx, card.name, x + w / 2, y + h - 39, nameSize, '#fff8e8', 'center', 700, 'Verdana, sans-serif');
  text(ctx, `${suit.name} · ${suit.role}`, x + w / 2, y + h - 20, 11, suit.pale, 'center', 700, 'Verdana, sans-serif');
  if (opts.dim) { ctx.fillStyle = 'rgba(10,20,28,0.45)'; rr(ctx, x, y, w, h, 12); ctx.fill(); }
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h, angle = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2); ctx.rotate(angle); ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#274b63'); g.addColorStop(1, '#122c3d');
  ctx.fillStyle = g;
  rr(ctx, 0, 0, w, h, 10); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5; rr(ctx, 0, 0, w, h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,193,78,0.5)'; ctx.lineWidth = 1.5; rr(ctx, 6, 6, w - 12, h - 12, 8); ctx.stroke();
  text(ctx, '✦', w / 2, h / 2 - 8, 34, '#f2c14e');
  text(ctx, 'LANTERN', w / 2, h / 2 + 22, 11, '#cfe3ee', 'center', 700, 'Verdana, sans-serif');
  text(ctx, 'COURT', w / 2, h / 2 + 37, 11, '#cfe3ee', 'center', 700, 'Verdana, sans-serif');
  ctx.restore();
}

function drawPortrait(ctx, x, y, r, kind) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.2, x, y, r);
  if (kind === 'keeper') { g.addColorStop(0, '#4a2c5a'); g.addColorStop(1, '#1d1029'); }
  else { g.addColorStop(0, '#2c6e7f'); g.addColorStop(1, '#123440'); }
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.clip();
  if (kind === 'keeper') {
    // hooded keeper with a lantern mask
    ctx.fillStyle = '#2a1838';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 0.85, r * 0.7, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f6d9a8';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.05, r * 0.42, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2150';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.42, r * 0.55, r * 0.34, 0, Math.PI, 0); ctx.fill();
    text(ctx, '✦', x, y - r * 0.55, r * 0.4, '#f2c14e');
    ctx.fillStyle = '#241233';
    ctx.beginPath(); ctx.ellipse(x - r * 0.16, y - r * 0.08, r * 0.07, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + r * 0.16, y - r * 0.08, r * 0.07, r * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y + r * 0.16, r * 0.18, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.ellipse(x + r * 0.62, y + r * 0.42, r * 0.2, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    text(ctx, '▲', x + r * 0.62, y + r * 0.42, r * 0.24, '#ffe1a8');
  } else {
    ctx.fillStyle = '#173f4d';
    ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 0.85, r * 0.7, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.05, r * 0.42, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a1e';
    ctx.beginPath(); ctx.ellipse(x, y - r * 0.45, r * 0.5, r * 0.3, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#241a12';
    ctx.beginPath(); ctx.arc(x - r * 0.15, y - r * 0.08, r * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.15, y - r * 0.08, r * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y + r * 0.12, r * 0.17, 0.3, Math.PI - 0.3); ctx.stroke();
    text(ctx, '★', x, y + r * 0.58, r * 0.34, '#f2c14e');
  }
  ctx.restore();
}

function drawLifeBar(ctx, x, y, w, side, label) {
  text(ctx, label, x, y - 16, 17, '#ffe9b8', 'left');
  ctx.fillStyle = 'rgba(4,18,24,0.75)';
  rr(ctx, x, y - 4, w, 20, 10); ctx.fill();
  const frac = Math.max(0, side.hp / side.maxHp);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, frac > 0.35 ? '#63c96b' : '#e4572e');
  g.addColorStop(1, frac > 0.35 ? '#2f9e5f' : '#b63a1e');
  ctx.fillStyle = g;
  if (frac > 0) { rr(ctx, x + 2, y - 2, Math.max(14, (w - 4) * frac), 16, 8); ctx.fill(); }
  ctx.strokeStyle = 'rgba(242,193,78,0.7)'; ctx.lineWidth = 1.5;
  rr(ctx, x, y - 4, w, 20, 10); ctx.stroke();
  text(ctx, `♥ ${side.hp} / ${side.maxHp}`, x + w / 2, y + 6, 15, '#ffffff', 'center', 800, 'Verdana, sans-serif');
  const tags = [];
  if (side.shield > 0) tags.push(`🛡 ${side.shield}`);
  if (side.poison > 0) tags.push(`☠ poison ${side.poison}`);
  if (side.burn > 0) tags.push(`🔥 burn ${side.burn}`);
  if (tags.length) text(ctx, tags.join('   '), x, y + 30, 14, '#bfe6f2', 'left', 700, 'Verdana, sans-serif');
}

function drawEnergy(ctx, x, y, side, label) {
  text(ctx, label, x, y - 18, 13, '#ffe9b8', 'left', 700, 'Verdana, sans-serif');
  for (let i = 0; i < Math.max(3, side.energy); i++) {
    const on = i < side.energy;
    ctx.fillStyle = on ? '#ffd95e' : 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(x + 14 + i * 34, y + 6, 13, 0, Math.PI * 2); ctx.fill();
    if (on) { ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, '⚡', x + 14 + i * 34, y + 7, 14, on ? '#6e4d0d' : 'rgba(255,255,255,0.35)');
  }
}

function drawButton(ctx, rect, label, sub, enabled = true, hot = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (!enabled) { g.addColorStop(0, '#3c4a52'); g.addColorStop(1, '#26323a'); }
  else if (hot) { g.addColorStop(0, '#e4572e'); g.addColorStop(1, '#b63a1e'); }
  else { g.addColorStop(0, '#2c6e7f'); g.addColorStop(1, '#17404f'); }
  ctx.fillStyle = g;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = enabled ? '#f2c14e' : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2.5;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14); ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 10 : 0), 20, enabled ? '#fff8e8' : '#9db3bd');
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 15, 12, 'rgba(255,248,232,0.75)', 'center', 600, 'Verdana, sans-serif');
  ctx.restore();
}

function drawBattle(ctx, S, helpers) {
  // Keeper row: portrait, life, face-up hand (its choices are readable), deck
  drawPortrait(ctx, 104, 148, 56, 'keeper');
  drawLifeBar(ctx, 176, 118, 196, S.keeper, 'THE KEEPER');
  drawEnergy(ctx, 176, 182, S.keeper, 'KEEPER ENERGY');
  const kh = S.keeper.hand;
  kh.forEach((card, i) => {
    const x = 668 - (kh.length * 92 + (kh.length - 1) * 10) / 2 + i * 102;
    const isIntent = S.intent && card.id === S.intent.id;
    drawCardFace(ctx, card, x, 84, 92, 128, { selected: isIntent });
    if (isIntent) text(ctx, '▼ INTENT', x + 46, 70, 14, '#ffd95e', 'center', 800, 'Verdana, sans-serif');
  });
  drawCardBack(ctx, 1096, 92, 76, 106, 0.06);
  text(ctx, `deck ${S.keeper.deck.length}`, 1134, 216, 13, '#cfe3ee', 'center', 700, 'Verdana, sans-serif');

  // intent / counter hint
  if (S.intent && S.turn === 'player') {
    const counter = Object.keys(BEATS).find((k) => BEATS[k] === S.intent.suit);
    const msg = counter
      ? `Intent: ${SUITS[S.intent.suit].glyph} ${SUITS[S.intent.suit].name} ${S.intent.value} — counter with ${SUITS[counter].glyph} ${SUITS[counter].name} for +3`
      : `Intent: ★ Star ${S.intent.value} — no counter; chain a combo instead`;
    ctx.fillStyle = 'rgba(5,20,28,0.72)';
    rr(ctx, 340, 228, 600, 34, 17); ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.65)'; ctx.lineWidth = 1.5; rr(ctx, 340, 228, 600, 34, 17); ctx.stroke();
    text(ctx, msg, 640, 246, 16, '#ffe9b8', 'center', 700, 'Verdana, sans-serif');
  }

  // played piles at centre
  S.keeper.played.forEach((card, i) => drawCardFace(ctx, card, 520 + i * 88, 274, 80, 110, { angle: -0.05 + i * 0.04 }));
  S.player.played.forEach((card, i) => drawCardFace(ctx, card, 520 + i * 88, 392, 80, 110, { angle: 0.05 - i * 0.04 }));
  if (!S.keeper.played.length && !S.player.played.length) {
    text(ctx, 'the table awaits the first card', 640, 362, 17, 'rgba(255,233,184,0.65)');
  }

  // round + combo, left; log, right
  ctx.fillStyle = 'rgba(5,20,28,0.66)';
  rr(ctx, 28, 262, 196, 118, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.5)'; ctx.lineWidth = 1.5; rr(ctx, 28, 262, 196, 118, 14); ctx.stroke();
  text(ctx, `ROUND ${S.round}`, 126, 288, 20, '#ffe9b8');
  text(ctx, S.turn === 'player' ? 'Your turn' : "Keeper's turn", 126, 314, 15, '#bfe6f2', 'center', 700, 'Verdana, sans-serif');
  if (S.combo > 0 && S.chainSuit) {
    text(ctx, `${SUITS[S.chainSuit].glyph} COMBO x${S.combo + 1}`, 126, 344, 18, SUITS[S.chainSuit].color, 'center', 800, 'Verdana, sans-serif');
  } else text(ctx, 'chain a suit: +2 each', 126, 344, 13, 'rgba(255,255,255,0.65)', 'center', 600, 'Verdana, sans-serif');

  ctx.fillStyle = 'rgba(5,20,28,0.66)';
  rr(ctx, 952, 262, 300, 118, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.5)'; ctx.lineWidth = 1.5; rr(ctx, 952, 262, 300, 118, 14); ctx.stroke();
  S.log.slice(-4).forEach((line, i) => {
    const shown = line.length > 42 ? line.slice(0, 41) + '…' : line;
    text(ctx, shown, 968, 288 + i * 24, 13, i === S.log.slice(-4).length - 1 ? '#fff3d6' : 'rgba(255,255,255,0.62)', 'left', 600, 'Verdana, sans-serif');
  });

  // player row
  drawPortrait(ctx, 104, 560, 56, 'player');
  drawLifeBar(ctx, 28, 642, 216, S.player, 'YOU — LANTERNBEARER');
  drawEnergy(ctx, 176, 542, S.player, 'YOUR ENERGY');
  drawCardBack(ctx, 1096, 404, 76, 106, -0.06);
  text(ctx, `deck ${S.player.deck.length}`, 1134, 528, 13, '#cfe3ee', 'center', 700, 'Verdana, sans-serif');

  const hand = S.player.hand;
  hand.forEach((card, i) => {
    const r = helpers.handCardRect(i, hand.length);
    const affordable = card.cost <= S.player.energy && S.turn === 'player';
    drawCardFace(ctx, card, r.x, r.y, r.w, r.h, { selected: i === S.selected, dim: !affordable });
    text(ctx, String(i + 1), r.x + r.w - 14, r.y + r.h - 12, 12, 'rgba(20,40,50,0.55)', 'center', 800, 'Verdana, sans-serif');
  });
  if (S.selected >= 0 && hand[S.selected]) {
    const card = hand[S.selected];
    ctx.fillStyle = 'rgba(5,20,28,0.82)';
    rr(ctx, 390, 462, 500, 36, 18); ctx.fill();
    ctx.strokeStyle = SUITS[card.suit].color; ctx.lineWidth = 2; rr(ctx, 390, 462, 500, 36, 18); ctx.stroke();
    text(ctx, `${card.name}: ${describeCard(card)}  Click again / Enter to play`, 640, 481, 15, '#fff3d6', 'center', 700, 'Verdana, sans-serif');
  }

  drawButton(ctx, helpers.BUTTONS.discard, 'Discard + Draw', 'select a card, then D', S.selected >= 0 && S.turn === 'player');
  drawButton(ctx, helpers.BUTTONS.endTurn, 'End Turn', 'or press E', S.turn === 'player', true);

  if (S.bannerT > 0 && S.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, S.bannerT);
    ctx.fillStyle = 'rgba(5,16,22,0.78)';
    rr(ctx, 340, 330, 600, 58, 16); ctx.fill();
    ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2; rr(ctx, 340, 330, 600, 58, 16); ctx.stroke();
    text(ctx, S.banner, 640, 360, 24, '#ffe9b8');
    ctx.restore();
  }
}

function drawTitle(ctx, S, helpers) {
  drawBattleGhost(ctx, S);
  ctx.fillStyle = 'rgba(4,14,20,0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, '✦  LANTERN COURT  ✦', 640, 150, 72, '#ffd95e');
  text(ctx, 'Duel of Four Suits', 640, 212, 34, '#ffe9b8');
  // four suit cards as the emblem
  const demo = [
    { suit: 'ember', value: 8, cost: 3, name: 'Dragon Breath' },
    { suit: 'tide', value: 7, cost: 3, name: 'Undertow' },
    { suit: 'thorn', value: 6, cost: 2, name: 'Nightshade' },
    { suit: 'star', value: 9, cost: 3, name: 'First Star' },
  ];
  demo.forEach((card, i) => {
    const bob = Math.sin(S.time * 1.6 + i * 1.3) * 7;
    drawCardFace(ctx, card, 392 + i * 128, 258 + bob, 112, 156, { angle: -0.06 + i * 0.04 });
  });
  text(ctx, 'Read the Keeper’s intent. Counter its suit for +3. Chain one suit to grow a combo.', 640, 462, 19, '#eaf6fb', 'center', 600, 'Verdana, sans-serif');
  text(ctx, 'Ember ▲ burns Thorn ✿ · Thorn drinks Tide ◆ · Tide quenches Ember · Star ★ answers to no one', 640, 492, 16, '#bfe6f2', 'center', 600, 'Verdana, sans-serif');
  drawButton(ctx, helpers.BUTTONS.start, '▶  Begin the Duel', 'click or press Enter', true, true);
  text(ctx, 'Click a card, click again to play · keys 1–5 + Enter · E ends turn · D discards', 640, 622, 14, 'rgba(255,255,255,0.7)', 'center', 600, 'Verdana, sans-serif');
}

function drawBattleGhost(ctx, S) {
  // a quiet table behind title/end overlays: portraits and a few face-down cards
  drawPortrait(ctx, 128, 148, 62, 'keeper');
  drawPortrait(ctx, 128, 572, 62, 'player');
  for (let i = 0; i < 5; i++) drawCardBack(ctx, 440 + i * 84, 96, 76, 106, -0.08 + i * 0.04);
  for (let i = 0; i < 5; i++) drawCardBack(ctx, 440 + i * 84, 520, 76, 106, 0.08 - i * 0.04);
}

function drawEnd(ctx, S, helpers) {
  const won = S.screen === 'win';
  ctx.fillStyle = won ? 'rgba(20,26,6,0.62)' : 'rgba(24,6,10,0.66)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, won ? '🏮 VICTORY 🏮' : '🌑 DEFEAT', 640, 190, 76, won ? '#ffd95e' : '#c9b8d9');
  text(ctx, won ? 'The Keeper bows. Every lantern in the court burns for you.'
    : 'The Keeper dims your lantern… this time. Shuffle up and read its intent again.',
    640, 256, 21, '#fff3d6', 'center', 600, 'Verdana, sans-serif');
  const r = S.result || { rounds: S.round, hpLeft: S.player.hp, score: S.score };
  ctx.fillStyle = 'rgba(5,20,28,0.8)';
  rr(ctx, 440, 300, 400, 168, 18); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.5; rr(ctx, 440, 300, 400, 168, 18); ctx.stroke();
  text(ctx, `Rounds played      ${r.rounds}`, 640, 342, 21, '#eaf6fb', 'center', 700, 'Verdana, sans-serif');
  text(ctx, `Your life left       ${r.hpLeft} / 30`, 640, 384, 21, '#eaf6fb', 'center', 700, 'Verdana, sans-serif');
  text(ctx, `Keeper life left   ${S.keeper.hp} / 34`, 640, 426, 21, '#eaf6fb', 'center', 700, 'Verdana, sans-serif');
  text(ctx, `SCORE  ${r.score}`, 640, 500, 34, '#ffd95e');
  drawButton(ctx, helpers.BUTTONS.again, '↻  Duel Again', 'click or press R', true, true);
}

export function draw(ctx, S, helpers) {
  drawBackdrop(ctx, S);
  if (S.screen === 'title') drawTitle(ctx, S, helpers);
  else {
    drawBattle(ctx, S, helpers);
    if (S.screen === 'win' || S.screen === 'loss') drawEnd(ctx, S, helpers);
  }
  for (const p of S.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p.t / 1.1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const f of S.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.5);
    text(ctx, f.text, f.x, f.y, f.big ? 40 : 26, f.color, 'center', 800, 'Verdana, sans-serif');
    ctx.restore();
  }
}
