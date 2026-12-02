// render.js — everything the player sees, drawn on one canvas with plain
// canvas 2D: the sky and grass of the current season, the cottage and the
// well, twenty-four beds with crops at every growth stage, aphid clouds,
// and the panels — coin purse and season calendar above, the forecast
// ribbon under them, the seed pouch, watering can, row cover and harvest
// basket along the bottom. Title, win and lose screens draw over the same
// garden so the screenshots always show the game itself.

import { CROPS, CROP_ORDER, cropStage, STAGE_LABELS } from './crops.js';
import { WEATHER_KINDS } from './weather.js';
import { SEASONS, GOAL_COINS, COVER_COST, CAN_CAPACITY, TOTAL_DAYS, dayOfSeason } from './seasons.js';
import {
  HUD, RIBBON, TOOLBAR, COTTAGE, WELL, TOOL_CARDS, BASKET_PANEL,
  START_BUTTON, AGAIN_BUTTON, bedRect, inside,
} from './layout.js';
import { mealProgress } from './pests.js';

const CREAM = '#f7ecd2';
const INK = '#2c2416';
const PARCHMENT = '#f2e3b3';

function label(ctx, text, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function mix(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---- small icons ----------------------------------------------------------

export function drawWeatherIcon(ctx, kind, x, y, size) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'sun') {
    ctx.strokeStyle = '#e8a91c';
    ctx.lineWidth = s * 0.09;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.34, Math.sin(a) * s * 0.34);
      ctx.lineTo(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'rain') {
    ctx.fillStyle = '#8fa8bf';
    ctx.beginPath();
    ctx.arc(-s * 0.16, -s * 0.06, s * 0.24, 0, Math.PI * 2);
    ctx.arc(s * 0.14, -s * 0.1, s * 0.28, 0, Math.PI * 2);
    ctx.arc(0, s * 0.06, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f7fbf';
    ctx.lineWidth = s * 0.08;
    for (const dx of [-0.22, 0, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(dx * s, s * 0.22);
      ctx.lineTo(dx * s - s * 0.07, s * 0.44);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#5aa7d6';
    ctx.lineWidth = s * 0.08;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -s * 0.42, Math.sin(a) * -s * 0.42);
      ctx.lineTo(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42);
      ctx.stroke();
    }
    ctx.fillStyle = '#bfe2f7';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f2b53a';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c07f14';
  ctx.lineWidth = 2;
  ctx.stroke();
  label(ctx, 'c', x, y + r * 0.42, `700 ${r * 1.15}px Georgia, serif`, '#8a5a08', 'center');
}

function drawDrop(ctx, x, y, s, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.bezierCurveTo(x + s * 0.7, y - s * 0.1, x + s * 0.55, y + s * 0.6, x, y + s * 0.6);
  ctx.bezierCurveTo(x - s * 0.55, y + s * 0.6, x - s * 0.7, y - s * 0.1, x, y - s);
  ctx.closePath();
  ctx.fillStyle = filled ? '#4aa3df' : 'rgba(120,160,190,0.35)';
  ctx.fill();
}

// ---- plants ---------------------------------------------------------------

function leafShape(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, wid / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One plant, drawn at a bed's centre: cx is the middle, baseY the soil line.
// Every crop reads differently at every stage — dots for seed, a sprout,
// a budding plant, then the ripe thing itself.
function drawPlant(ctx, type, stage, cx, baseY, time, bedIndex) {
  const def = CROPS[type];
  const sway = Math.sin(time * 1.4 + bedIndex * 1.7) * 0.03;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(sway);
  if (stage === 0) {
    ctx.fillStyle = '#4a2f18';
    for (const dx of [-13, 0, 13]) {
      ctx.beginPath();
      ctx.ellipse(dx, -2, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'sproutleaf') {
    if (stage === 1) {
      ctx.strokeStyle = def.leaf;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -16);
      ctx.stroke();
      leafShape(ctx, 0, -14, 17, 8, -0.6, def.leaf);
      leafShape(ctx, 0, -14, 17, 8, Math.PI + 0.6, def.leafLight);
    } else if (stage === 2) {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.42;
        leafShape(ctx, 0, -6, 24, 11, a, i % 2 ? def.leaf : def.leafLight);
      }
    } else {
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.34;
        leafShape(ctx, 0, -8, 34, 15, a, i % 2 ? def.leaf : def.leafLight);
      }
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.arc(0, -26, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'sunmelon') {
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.bezierCurveTo(-10, -10, 8, 2, 24, -4);
    ctx.stroke();
    if (stage === 1) {
      leafShape(ctx, 0, -4, 16, 9, -0.9, def.leaf);
      leafShape(ctx, 0, -4, 16, 9, Math.PI + 0.9, def.leafLight);
    } else {
      leafShape(ctx, -16, -6, 20, 11, -0.7, def.leaf);
      leafShape(ctx, 14, -8, 20, 11, Math.PI + 0.7, def.leafLight);
      leafShape(ctx, 0, -12, 18, 10, -Math.PI / 2, def.leaf);
      if (stage === 2) {
        ctx.fillStyle = '#7fae4c';
        ctx.beginPath();
        ctx.arc(10, -8, 8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = def.fruit;
        ctx.beginPath();
        ctx.arc(10, -13, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d18f16';
        ctx.lineWidth = 2;
        for (const dx of [-7, 0, 7]) {
          ctx.beginPath();
          ctx.moveTo(10 + dx, -27);
          ctx.quadraticCurveTo(10 + dx * 1.5, -13, 10 + dx, 1);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(4, -19, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // frostberry: pale stems and, when ripe, clusters of icy berries
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 2.5;
    for (const dx of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.moveTo(dx * 0.5, 0);
      ctx.quadraticCurveTo(dx, -16, dx, stage === 1 ? -18 : -30);
      ctx.stroke();
    }
    if (stage === 1) {
      leafShape(ctx, -6, -14, 13, 7, -0.7, def.leafLight);
      leafShape(ctx, 6, -14, 13, 7, Math.PI + 0.7, def.leaf);
    } else if (stage === 2) {
      leafShape(ctx, -9, -18, 15, 8, -0.7, def.leaf);
      leafShape(ctx, 9, -18, 15, 8, Math.PI + 0.7, def.leafLight);
      ctx.fillStyle = '#dceefb';
      for (const [bx, by] of [[-11, -30], [0, -34], [11, -30]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      leafShape(ctx, -9, -18, 15, 8, -0.7, def.leaf);
      leafShape(ctx, 9, -18, 15, 8, Math.PI + 0.7, def.leafLight);
      for (const [bx, by, r] of [[-12, -30, 5], [-5, -36, 5.6], [2, -31, 5], [10, -36, 5.4], [13, -27, 4.4], [-1, -40, 4.2]]) {
        ctx.fillStyle = def.fruit;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(bx - r * 0.3, by - r * 0.3, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// A small ripe plant, for the toolbar cards and the basket panel.
function drawCropIcon(ctx, type, x, y) {
  ctx.save();
  ctx.translate(x, y + 14);
  ctx.scale(0.62, 0.62);
  drawPlant(ctx, type, 3, 0, 0, 0, 0);
  ctx.restore();
}

// ---- the garden -----------------------------------------------------------

function drawCottage(ctx, time) {
  const { x, y, w, h } = COTTAGE;
  // chimney smoke
  ctx.fillStyle = 'rgba(240,240,235,0.5)';
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.24 + i / 3) % 1;
    ctx.beginPath();
    ctx.arc(x + w - 38 + t * 16, y - 58 - t * 34, 6 + t * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#8a8a84';
  ctx.fillRect(x + w - 48, y - 52, 20, 34);
  // walls and roof
  ctx.fillStyle = '#f3e2c7';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#b5533c';
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 4);
  ctx.lineTo(x + w / 2, y - 52);
  ctx.lineTo(x + w + 14, y + 4);
  ctx.closePath();
  ctx.fill();
  // door and window
  ctx.fillStyle = '#7a4a26';
  roundRect(ctx, x + 22, y + h - 96, 46, 96, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(x + 58, y + h - 48, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x + w - 78, y + 52, 52, 46);
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + w - 78, y + 52, 52, 46);
  ctx.beginPath();
  ctx.moveTo(x + w - 52, y + 52);
  ctx.lineTo(x + w - 52, y + 98);
  ctx.stroke();
  label(ctx, 'SEASONKEEPER', x + w / 2, y + h + 24, '700 14px Georgia, serif', '#33512a', 'center');
  label(ctx, 'COTTAGE', x + w / 2, y + h + 42, '600 10px system-ui, sans-serif', '#4c6b3a', 'center');
}

function drawWell(ctx) {
  const { x, y, w, h } = WELL;
  ctx.fillStyle = '#9a9a92';
  roundRect(ctx, x, y + 26, w, h - 26, 8);
  ctx.fill();
  ctx.fillStyle = '#7c7c74';
  roundRect(ctx, x, y + 26, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#5d4126';
  ctx.fillRect(x + 8, y, 8, 40);
  ctx.fillRect(x + w - 16, y, 8, 40);
  ctx.fillStyle = '#8a4a32';
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 4);
  ctx.lineTo(x + w / 2, y - 20);
  ctx.lineTo(x + w + 6, y + 4);
  ctx.closePath();
  ctx.fill();
  // the bucket
  ctx.fillStyle = '#6f7f8c';
  roundRect(ctx, x + w / 2 - 13, y + 44, 26, 20, 3);
  ctx.fill();
  ctx.fillStyle = '#4aa3df';
  ctx.fillRect(x + w / 2 - 13, y + 44, 26, 6);
  label(ctx, 'WELL — click to refill', x + w / 2, y + h + 16, '600 10.5px system-ui, sans-serif', '#33512a', 'center');
}

function drawBed(ctx, bed, index, state) {
  const r = bedRect(index);
  const soil = mix('#8a5a33', '#5f3d21', bed.moisture);
  ctx.fillStyle = soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#4a2f18';
  ctx.lineWidth = 2;
  ctx.stroke();
  // furrows
  ctx.strokeStyle = 'rgba(50,30,12,0.35)';
  ctx.lineWidth = 2;
  for (const fy of [0.3, 0.55, 0.8]) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + r.h * fy);
    ctx.lineTo(r.x + r.w - 10, r.y + r.h * fy);
    ctx.stroke();
  }
  if (bed.crop) {
    const stage = cropStage(bed.crop);
    if (stage === 3) {
      const pulse = 0.16 + 0.07 * Math.sin(state.time * 2.4 + index);
      const grad = ctx.createRadialGradient(r.x + r.w / 2, r.y + r.h / 2, 8, r.x + r.w / 2, r.y + r.h / 2, 66);
      grad.addColorStop(0, `rgba(255,214,80,${pulse + 0.12})`);
      grad.addColorStop(1, 'rgba(255,214,80,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(r.x - 8, r.y - 8, r.w + 16, r.h + 16);
    }
    drawPlant(ctx, bed.crop.type, stage, r.x + r.w / 2, r.y + r.h - 20, state.time, index);
    // name and stage chip
    ctx.fillStyle = 'rgba(24,32,16,0.72)';
    roundRect(ctx, r.x + 6, r.y + r.h - 19, r.w - 12, 14, 4);
    ctx.fill();
    label(ctx, `${CROPS[bed.crop.type].name} · ${STAGE_LABELS[stage]}`, r.x + r.w / 2, r.y + r.h - 8, '600 10px system-ui, sans-serif', '#f7ecd2', 'center');
    if (bed.moisture < 0.3) drawDrop(ctx, r.x + r.w - 14, r.y + 14, 7, false);
  }
  if (bed.cover) {
    ctx.fillStyle = 'rgba(240,248,255,0.34)';
    roundRect(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 26, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    label(ctx, 'COVERED', r.x + r.w / 2, r.y + 16, '700 9px system-ui, sans-serif', 'rgba(255,255,255,0.9)', 'center');
  }
  if (state.screen === 'play' && inside(state.mouse.x, state.mouse.y, r)) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 11);
    ctx.stroke();
  }
}

function drawPests(ctx, state) {
  for (const pest of state.pests) {
    ctx.save();
    ctx.translate(pest.x, pest.y + Math.sin(pest.wobble) * 3);
    const flap = Math.sin(pest.wobble * 3) * 0.5;
    ctx.fillStyle = 'rgba(230,240,220,0.65)';
    ctx.beginPath();
    ctx.ellipse(-12, -10, 10, 5, -0.6 + flap * 0.4, 0, Math.PI * 2);
    ctx.ellipse(12, -10, 10, 5, 0.6 - flap * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f4a1e';
    for (const [bx, by, r] of [[-11, 2, 7], [0, -3, 8.5], [11, 2, 7], [-5, 6, 6.5], [6, 6, 6.5]]) {
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(-3, -4, 1.8, 0, Math.PI * 2);
    ctx.arc(4, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (pest.state === 'eat') {
      ctx.strokeStyle = '#e2543e';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(pest.x, pest.y, 24, -Math.PI / 2, -Math.PI / 2 + mealProgress(pest) * Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawFx(ctx, state) {
  for (const p of state.fx) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'drop') {
      drawDrop(ctx, p.x, p.y, 5.5, true);
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,214,80,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.4 * a + 1, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'poof') {
      ctx.fillStyle = `rgba(220,228,205,${a * 0.8})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13 * (1.4 - a) + 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const f of state.floats) {
    const a = Math.max(0, f.life / f.maxLife);
    label(ctx, f.text, f.x, f.y, '700 17px system-ui, sans-serif', `rgba(255,217,77,${a})`, 'center');
  }
}

// ---- panels ---------------------------------------------------------------

function drawHud(ctx, state) {
  ctx.fillStyle = '#1f4020';
  ctx.fillRect(HUD.x, HUD.y, HUD.w, HUD.h);
  ctx.fillStyle = '#0f260e';
  ctx.fillRect(0, HUD.h - 3, HUD.w, 3);
  const season = SEASONS[state.seasonIdx];
  // purse and the valley fund
  drawCoin(ctx, 34, 32, 15);
  label(ctx, `${state.coins}`, 56, 44, '700 30px system-ui, sans-serif', CREAM);
  label(ctx, 'coins', 58, 66, '600 11px system-ui, sans-serif', '#b9d2a4');
  label(ctx, 'VALLEY FUND — the winter goal', 128, 30, '700 11px system-ui, sans-serif', '#b9d2a4');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 128, 40, 250, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#f2b53a';
  roundRect(ctx, 128, 40, Math.min(250, (250 * state.coins) / GOAL_COINS), 16, 8);
  ctx.fill();
  label(ctx, `${state.coins} / ${GOAL_COINS}`, 392, 53, '700 13px system-ui, sans-serif', CREAM);
  label(ctx, `score so far: ${state.coins + state.harvests}`, 128, 74, '600 11px system-ui, sans-serif', '#b9d2a4');
  // the season calendar
  label(ctx, season.name, 640, 34, '700 25px Georgia, serif', CREAM, 'center');
  label(ctx, `Day ${dayOfSeason(state.dayIndex)} of ${season.days} · day ${state.dayIndex + 1} of ${TOTAL_DAYS}`, 640, 56, '600 12px system-ui, sans-serif', '#b9d2a4', 'center');
  for (let i = 0; i < season.days; i++) {
    const px = 640 + (i - (season.days - 1) / 2) * 21;
    ctx.beginPath();
    ctx.arc(px, 72, 5.4, 0, Math.PI * 2);
    if (i < dayOfSeason(state.dayIndex) - 1) ctx.fillStyle = '#8fd07a';
    else if (i === dayOfSeason(state.dayIndex) - 1) ctx.fillStyle = '#ffd94d';
    else ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  // today's weather, large
  drawWeatherIcon(ctx, state.today, 1152, 34, 40);
  label(ctx, `Today: ${WEATHER_KINDS[state.today].label}`, 1152, 68, '700 13.5px system-ui, sans-serif', CREAM, 'center');
  // the day's own progress, a gold thread under the ribbon
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(0, RIBBON.y + RIBBON.h - 3, 1280 * state.dayFrac, 3);
}

function drawRibbon(ctx, state) {
  ctx.fillStyle = PARCHMENT;
  ctx.fillRect(RIBBON.x, RIBBON.y, RIBBON.w, RIBBON.h);
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(0, RIBBON.y + RIBBON.h - 2, 1280, 2);
  label(ctx, 'FORECAST', 18, RIBBON.y + 28, '700 14px Georgia, serif', INK);
  const names = ['Today', 'Tomorrow', 'Day after'];
  for (let i = 0; i < 3; i++) {
    const kind = state.book.peek(i);
    const cx = 128 + i * 384;
    const frost = kind === 'frost';
    ctx.fillStyle = frost ? '#d8ecfa' : 'rgba(255,255,255,0.5)';
    roundRect(ctx, cx, RIBBON.y + 5, 368, 34, 7);
    ctx.fill();
    if (frost) {
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    drawWeatherIcon(ctx, kind, cx + 26, RIBBON.y + 22, 26);
    label(ctx, `${names[i]}: ${WEATHER_KINDS[kind].label}`, cx + 48, RIBBON.y + 21, '700 13.5px system-ui, sans-serif', INK);
    label(ctx, frost ? 'cover ripe crops tonight!' : WEATHER_KINDS[kind].blurb, cx + 48, RIBBON.y + 35, '600 10.5px system-ui, sans-serif', frost ? '#c0392b' : '#6b5a33');
  }
}

function drawToolbar(ctx, state) {
  ctx.fillStyle = '#5d4126';
  ctx.fillRect(TOOLBAR.x, TOOLBAR.y, TOOLBAR.w, TOOLBAR.h);
  ctx.fillStyle = '#3c2a16';
  ctx.fillRect(0, TOOLBAR.y, 1280, 4);
  for (const card of TOOL_CARDS) {
    const selected = state.tool === card.id;
    ctx.fillStyle = selected ? '#fff6da' : CREAM;
    roundRect(ctx, card.x, card.y - (selected ? 4 : 0), card.w, card.h, 9);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3.4;
      ctx.stroke();
    }
    const top = card.y - (selected ? 4 : 0);
    if (card.id === 'endday') {
      label(ctx, 'End day ▸', card.x + card.w / 2, top + 40, '700 19px system-ui, sans-serif', INK, 'center');
      label(ctx, 'let the night fall', card.x + card.w / 2, top + 60, '600 11px system-ui, sans-serif', '#6b5a33', 'center');
      label(ctx, 'E', card.x + card.w - 12, top + 80, '700 11px system-ui, sans-serif', '#a08c5a', 'right');
    } else if (card.id === 'can') {
      drawCan(ctx, card.x + 34, top + 42, 0);
      label(ctx, 'Watering can', card.x + 62, top + 30, '700 14.5px system-ui, sans-serif', INK);
      for (let i = 0; i < CAN_CAPACITY; i++) {
        drawDrop(ctx, card.x + 70 + i * 15, top + 52, 6, i < state.water);
      }
      label(ctx, state.water > 0 ? 'water a bed' : 'empty — click well', card.x + 62, top + 76, '600 10px system-ui, sans-serif', '#6b5a33');
      label(ctx, 'W', card.x + card.w - 12, top + 80, '700 11px system-ui, sans-serif', '#a08c5a', 'right');
    } else if (card.id === 'cover') {
      ctx.fillStyle = 'rgba(190,220,245,0.8)';
      roundRect(ctx, card.x + 12, top + 22, 40, 30, 9);
      ctx.fill();
      ctx.strokeStyle = '#7fa8c9';
      ctx.lineWidth = 2;
      ctx.stroke();
      label(ctx, 'Row cover', card.x + 62, top + 30, '700 14.5px system-ui, sans-serif', INK);
      label(ctx, `${COVER_COST}c · stops frost`, card.x + 62, top + 50, '600 10.5px system-ui, sans-serif', '#6b5a33');
      label(ctx, 'spent as it bites', card.x + 62, top + 66, '600 10.5px system-ui, sans-serif', '#6b5a33');
      label(ctx, 'C', card.x + card.w - 12, top + 80, '700 11px system-ui, sans-serif', '#a08c5a', 'right');
    } else {
      const def = CROPS[card.id];
      drawCropIcon(ctx, card.id, card.x + 30, top + 16);
      label(ctx, def.name, card.x + 58, top + 28, '700 14px system-ui, sans-serif', INK);
      label(ctx, `pouch: ${state.seedStock[card.id]} seeds`, card.x + 58, top + 47, '600 11px system-ui, sans-serif', '#4c6b3a');
      label(ctx, `${def.seedCost}c→${def.sellPrice}c · ${def.growDays} days`, card.x + 58, top + 64, '600 10.5px system-ui, sans-serif', '#6b5a33');
      label(ctx, `${CROP_ORDER.indexOf(card.id) + 1}`, card.x + card.w - 12, top + 80, '700 11px system-ui, sans-serif', '#a08c5a', 'right');
    }
  }
  // the harvest basket: what the season has paid so far
  const p = BASKET_PANEL;
  ctx.fillStyle = '#f2e3b3';
  roundRect(ctx, p.x, p.y, p.w, p.h, 9);
  ctx.fill();
  label(ctx, 'HARVEST BASKET', p.x + 14, p.y + 24, '700 12.5px Georgia, serif', INK);
  CROP_ORDER.forEach((id, i) => {
    const bx = p.x + 34 + i * 78;
    drawCropIcon(ctx, id, bx, p.y + 30);
    label(ctx, `× ${state.basket[id]}`, bx + 16, p.y + 58, '700 14px system-ui, sans-serif', INK);
  });
  label(ctx, `${state.harvests} picked this year`, p.x + 14, p.y + 80, '600 11px system-ui, sans-serif', '#6b5a33');
}

// The watering can itself — in the toolbar, and in the keeper's hand over
// the beds when it is the chosen tool.
function drawCan(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#7fa8c9';
  roundRect(ctx, -13, -11, 26, 24, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(-24, 8);
  ctx.lineTo(-18, 12);
  ctx.lineTo(-8, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d84a6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(4, -12, 9, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#5d84a6';
  ctx.beginPath();
  ctx.arc(-21, 10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCanInHand(ctx, state) {
  if (state.screen !== 'play') return;
  const { x, y } = state.mouse;
  if (y > 686) return;
  if (state.tool === 'can') {
    drawCan(ctx, x, y - 6, -0.35);
    if (state.canPour > 0) {
      for (let i = 0; i < 5; i++) {
        const dx = -26 + i * 4 + Math.sin(state.time * 22 + i * 2.1) * 2;
        drawDrop(ctx, x + dx, y + 16 + ((state.time * 130 + i * 17) % 30), 4.6, true);
      }
    }
  } else if (state.tool === 'cover') {
    ctx.fillStyle = 'rgba(240,248,255,0.55)';
    roundRect(ctx, x - 20, y - 14, 40, 26, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    ctx.save();
    ctx.globalAlpha = 0.9;
    drawCropIcon(ctx, state.tool, x - 4, y - 26);
    ctx.restore();
  }
}

// ---- screens --------------------------------------------------------------

function drawGarden(ctx, state, beds) {
  const season = SEASONS[state.seasonIdx];
  const grad = ctx.createLinearGradient(0, 130, 0, 686);
  grad.addColorStop(0, season.skyBottom);
  grad.addColorStop(0.25, season.grass);
  grad.addColorStop(1, mix(season.grass, '#3c6b2f', 0.25));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 130, 1280, 556);
  // grass speckle, fixed pattern so the field looks tended, not flat
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 60; i++) {
    const gx = (i * 173) % 1260 + 8;
    const gy = 140 + ((i * 89) % 530);
    ctx.fillRect(gx, gy, 9, 2.4);
  }
  // a low hedge along the east edge, where the aphids come from
  ctx.fillStyle = '#3c6b2f';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(1268, 160 + i * 62, 24, 0, Math.PI * 2);
    ctx.fill();
  }
  drawCottage(ctx, state.time);
  drawWell(ctx);
  beds.forEach((bed, i) => drawBed(ctx, bed, i, state));
  drawPests(ctx, state);
  drawFx(ctx, state);
}

function drawTitle(ctx, state) {
  drawGarden(ctx, state, state.demoBeds);
  ctx.fillStyle = 'rgba(18,30,12,0.42)';
  ctx.fillRect(0, 130, 1280, 556);
  ctx.fillStyle = PARCHMENT;
  roundRect(ctx, 250, 108, 780, 560, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.stroke();
  label(ctx, 'S E A S O N K E E P E R', 640, 196, '700 57px Georgia, serif', '#2c4a22', 'center');
  label(ctx, 'a gardening game of forecasts and frost', 640, 234, 'italic 600 19px Georgia, serif', '#6b5a33', 'center');
  const lines = [
    'Plant seeds from the pouch, water them from the well,',
    'and click a ripe crop to harvest it into the basket.',
    '',
    'The forecast ribbon never lies: rain waters every bed free,',
    'and frost kills ripe crops left bare — stretch a row cover',
    'over the beds you cannot bear to lose.',
    '',
    'Aphid clouds drift in from the east hedge. Click to flick them away.',
  ];
  lines.forEach((line, i) => {
    label(ctx, line, 640, 282 + i * 27, '600 16.5px system-ui, sans-serif', INK, 'center');
  });
  label(ctx, `Raise ${GOAL_COINS} coins before Autumn ends — or winter comes hungry.`, 640, 282 + lines.length * 27 + 12, '700 17.5px Georgia, serif', '#8a3b12', 'center');
  ctx.fillStyle = '#2e7d46';
  roundRect(ctx, START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 12);
  ctx.fill();
  label(ctx, 'Start keeping ▶', 640, START_BUTTON.y + 41, '700 22px system-ui, sans-serif', '#ffffff', 'center');
}

function drawEnd(ctx, state) {
  drawGarden(ctx, state, state.beds);
  ctx.fillStyle = state.screen === 'win' ? 'rgba(24,44,16,0.5)' : 'rgba(30,26,34,0.55)';
  ctx.fillRect(0, 130, 1280, 556);
  ctx.fillStyle = PARCHMENT;
  roundRect(ctx, 290, 150, 700, 470, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.stroke();
  const won = state.screen === 'win';
  label(ctx, won ? 'The valley is fed' : 'Winter came hungry', 640, 248, '700 46px Georgia, serif', won ? '#2c4a22' : '#5a2d20', 'center');
  label(
    ctx,
    won ? 'Three seasons of keeping, and the fund is full.' : `The fund reached ${state.coins} of ${GOAL_COINS} coins when the snow came.`,
    640, 290, 'italic 600 16.5px Georgia, serif', '#6b5a33', 'center',
  );
  const rows = [
    ['Coins in the valley fund', `${state.coins}`],
    ['Crops harvested', `${state.harvests}`],
    ['Beds planted', `${state.planted}`],
    ['Final score (coins + harvests)', `${state.coins + state.harvests}`],
  ];
  rows.forEach((row, i) => {
    const y = 348 + i * 42;
    label(ctx, row[0], 380, y, '600 17px system-ui, sans-serif', INK);
    label(ctx, row[1], 900, y, '700 19px system-ui, sans-serif', INK, 'right');
  });
  ctx.fillStyle = '#2e7d46';
  roundRect(ctx, AGAIN_BUTTON.x, AGAIN_BUTTON.y, AGAIN_BUTTON.w, AGAIN_BUTTON.h, 12);
  ctx.fill();
  label(ctx, 'Plant again', 640, AGAIN_BUTTON.y + 39, '700 21px system-ui, sans-serif', '#ffffff', 'center');
}

export function drawGame(ctx, state) {
  if (state.screen === 'title') {
    // the title still wears the full panels, so the cover shows the game
    const keep = state.screen;
    state.screen = 'play';
    drawHud(ctx, state);
    drawRibbon(ctx, state);
    drawToolbar(ctx, state);
    state.screen = keep;
    drawTitle(ctx, state);
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    drawHud(ctx, state);
    drawRibbon(ctx, state);
    drawToolbar(ctx, state);
    drawEnd(ctx, state);
    return;
  }
  drawGarden(ctx, state, state.beds);
  drawHud(ctx, state);
  drawRibbon(ctx, state);
  drawToolbar(ctx, state);
  if (state.messageT > 0 && state.message) {
    ctx.font = '700 15.5px system-ui, sans-serif';
    const w = ctx.measureText(state.message).width + 34;
    ctx.fillStyle = 'rgba(24,32,16,0.85)';
    roundRect(ctx, 640 - w / 2, 640, w, 32, 9);
    ctx.fill();
    label(ctx, state.message, 640, 661, '700 15.5px system-ui, sans-serif', '#ffe9a8', 'center');
  }
  drawCanInHand(ctx, state);
}
