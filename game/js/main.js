// main.js — Seasonkeeper's running game: the state, the pointer and keys,
// the day cycle (growth, weather, aphids, the turning season), and the
// ?shot= setups that pose a seeded mid-game state for the maker's
// screenshots. Everything is drawn by render.js; this file only decides.

import { CROPS, CROP_ORDER, isRipe } from './crops.js';
import { makeBeds, plantCrop, waterBed, tickBeds, harvestBed, rainSoak, frostNight } from './beds.js';
import { makePest, tickPests, pestHit } from './pests.js';
import { WeatherBook, mulberry32 } from './weather.js';
import {
  SEASONS, DAY_SECONDS, GOAL_COINS, COVER_COST, CAN_CAPACITY, TOTAL_DAYS,
  seasonIndexForDay, dayOfSeason,
} from './seasons.js';
import { Sound } from './audio.js';
import { drawGame } from './render.js';
import { bedRect, bedCenter, inside, TOOL_CARDS, WELL, START_BUTTON, AGAIN_BUTTON } from './layout.js';

const canvas = document.getElementById('field');
const ctx = canvas.getContext('2d');

function setBed(beds, index, type, progress, moisture = 0.8, cover = false) {
  beds[index].crop = { type, progress };
  beds[index].moisture = moisture;
  beds[index].cover = cover;
}

// A dressed garden for the title backdrop and the win screen: beds at every
// stage, so even the cover screenshot shows a working garden.
function dressShowBeds(beds) {
  setBed(beds, 0, 'sproutleaf', 2, 0.9);
  setBed(beds, 1, 'sunmelon', 2.8, 0.85);
  setBed(beds, 2, 'frostberry', 3, 0.8, true);
  setBed(beds, 3, 'sproutleaf', 0.6, 0.7);
  setBed(beds, 4, 'sunmelon', 5, 0.75);
  setBed(beds, 7, 'frostberry', 1.7, 0.9);
  setBed(beds, 8, 'sproutleaf', 1.3, 0.65);
  setBed(beds, 9, 'sunmelon', 0.4, 0.8);
  setBed(beds, 13, 'frostberry', 0.2, 0.7);
  setBed(beds, 14, 'sproutleaf', 2, 0.85);
  // the east column stays visible beside the title panel
  setBed(beds, 5, 'sunmelon', 5, 0.8);
  setBed(beds, 11, 'frostberry', 1.8, 0.85);
  setBed(beds, 17, 'sproutleaf', 2, 0.9);
  setBed(beds, 23, 'sunmelon', 0.3, 0.7);
}

function baseState(seed) {
  const rng = mulberry32(seed);
  const book = new WeatherBook(rng, seasonIndexForDay);
  const st = {
    screen: 'title',
    time: 0,
    rng,
    book,
    today: book.peek(0),
    dayIndex: 0,
    seasonIdx: 0,
    dayFrac: 0,
    coins: 24,
    seedStock: { sproutleaf: 5, sunmelon: 2, frostberry: 3 },
    basket: { sproutleaf: 0, sunmelon: 0, frostberry: 0 },
    harvests: 0,
    planted: 0,
    water: CAN_CAPACITY,
    tool: 'sproutleaf',
    beds: makeBeds(),
    demoBeds: makeBeds(),
    pests: [],
    fx: [],
    floats: [],
    mouse: { x: 640, y: 400 },
    canPour: 0,
    frozen: false,
    message: '',
    messageT: 0,
    say(text) {
      this.message = text;
      this.messageT = 3.6;
    },
    flickSound() {
      Sound.flick();
    },
  };
  dressShowBeds(st.demoBeds);
  return st;
}

let state = baseState(20261202);

function burst(x, y, kind, n, spread = 26) {
  for (let i = 0; i < n; i++) {
    state.fx.push({
      kind,
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread * 0.6,
      vx: (Math.random() - 0.5) * 24,
      vy: kind === 'drop' ? 60 + Math.random() * 40 : -14 - Math.random() * 22,
      life: 0.55 + Math.random() * 0.4,
      maxLife: 0.9,
    });
  }
}

function floatText(x, y, text) {
  state.floats.push({ x, y, text, life: 1.15, maxLife: 1.15 });
}

// ---- the day cycle ----------------------------------------------------------

function spawnPests(st) {
  const grown = [];
  st.beds.forEach((bed, i) => {
    if (bed.crop) grown.push(i);
  });
  if (grown.length === 0) return;
  let count = st.rng() < 0.5 ? 1 : 0;
  if (st.seasonIdx === 1 && st.rng() < 0.4) count += 1;
  if (st.seasonIdx === 2 && st.rng() < 0.25) count += 1;
  for (let k = 0; k < count; k++) {
    const target = grown[Math.floor(st.rng() * grown.length)];
    st.pests.push(makePest(target, 1305, 190 + st.rng() * 420));
  }
  if (count > 0) st.say('Aphids on the wind — flick them off your crops!');
}

function endDay(st) {
  st.dayIndex += 1;
  st.dayFrac = 0;
  if (st.dayIndex >= TOTAL_DAYS) {
    st.screen = st.coins >= GOAL_COINS ? 'win' : 'lose';
    if (st.screen === 'win') Sound.win();
    else Sound.lose();
    return;
  }
  st.seasonIdx = seasonIndexForDay(st.dayIndex);
  st.today = st.book.advance();
  if (st.today === 'rain') {
    rainSoak(st.beds);
    st.say('Rain! Every bed drinks free today.');
    Sound.chime();
  } else if (st.today === 'frost') {
    const r = frostNight(st.beds);
    Sound.frost();
    if (r.deaths > 0) st.say(`Frost bit ${r.deaths} bare crop${r.deaths > 1 ? 's' : ''}${r.saved ? ` — covers saved ${r.saved}` : ''}.`);
    else if (r.saved > 0) st.say(`Frost came in the night — row covers saved ${r.saved} crop${r.saved > 1 ? 's' : ''}.`);
    else st.say('A frosty dawn, but nothing tender stood bare.');
  } else {
    st.say(`${SEASONS[st.seasonIdx].name}, day ${dayOfSeason(st.dayIndex)} — sunshine.`);
    Sound.chime();
  }
  spawnPests(st);
}

function startGame(st) {
  st.screen = 'play';
  if (st.today === 'rain') {
    rainSoak(st.beds);
    st.say('Spring opens with rain — every bed is soaked. Plant!');
  } else if (st.today === 'frost') {
    st.say('Spring opens cold. Nothing tender is planted yet — good.');
  } else {
    st.say('Spring! Plant from the pouch, water from the well.');
  }
  Sound.chime();
}

function restart() {
  const fresh = baseState((Date.now() % 90000) + 7);
  Object.assign(state, fresh);
  startGame(state);
}

// ---- one click on one bed ---------------------------------------------------

function clickBed(index) {
  const bed = state.beds[index];
  const c = bedCenter(index);
  if (bed.crop && isRipe(bed.crop)) {
    const type = bed.crop.type;
    const price = harvestBed(bed);
    state.coins += price;
    state.basket[type] += 1;
    state.harvests += 1;
    burst(c.x, c.y - 16, 'spark', 7);
    floatText(c.x, c.y - 44, `+${price}c`);
    Sound.harvest();
    Sound.coin();
    if (state.coins >= GOAL_COINS) {
      state.screen = 'win';
      Sound.win();
    }
    return;
  }
  const tool = state.tool;
  if (tool === 'can') {
    if (state.water <= 0) {
      state.say('The can is empty — click the well to refill.');
      return;
    }
    if (!bed.crop && bed.moisture >= 0.99) {
      state.say('That soil is soaked already.');
      return;
    }
    state.water -= 1;
    waterBed(bed);
    state.canPour = 0.8;
    burst(c.x, c.y - 10, 'drop', 6);
    Sound.water();
    return;
  }
  if (tool === 'cover') {
    if (bed.cover) {
      state.say('That bed is covered already.');
      return;
    }
    if (state.coins < COVER_COST) {
      state.say(`A row cover costs ${COVER_COST}c.`);
      return;
    }
    state.coins -= COVER_COST;
    bed.cover = true;
    Sound.cover();
    state.say('Covered — frost will spend the cover, not the crop.');
    return;
  }
  // a seed tool
  if (bed.crop) {
    state.say('That bed is taken.');
    return;
  }
  const def = CROPS[tool];
  if (state.seedStock[tool] > 0) {
    state.seedStock[tool] -= 1;
  } else if (state.coins >= def.seedCost) {
    state.coins -= def.seedCost;
    Sound.buy();
  } else {
    state.say(`No ${def.name} seeds left, and ${def.seedCost}c is too much.`);
    return;
  }
  plantCrop(bed, tool);
  state.planted += 1;
  burst(c.x, c.y - 6, 'spark', 3, 14);
  Sound.plant();
}

// ---- input ------------------------------------------------------------------

function toLocal(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * canvas.width) / r.width,
    y: ((e.clientY - r.top) * canvas.height) / r.height,
  };
}

canvas.addEventListener('mousemove', (e) => {
  state.mouse = toLocal(e);
});

canvas.addEventListener('mousedown', (e) => {
  Sound.ensure();
  state.mouse = toLocal(e);
  const { x, y } = state.mouse;
  if (state.screen === 'title') {
    if (inside(x, y, START_BUTTON)) startGame(state);
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    if (inside(x, y, AGAIN_BUTTON)) restart();
    return;
  }
  for (let i = state.pests.length - 1; i >= 0; i--) {
    if (state.pests[i].state !== 'leave') {
      const dx = x - state.pests[i].x;
      const dy = y - state.pests[i].y;
      if (dx * dx + dy * dy < 36 * 36) {
        burst(state.pests[i].x, state.pests[i].y, 'poof', 4, 10);
        state.pests.splice(i, 1);
        Sound.flick();
        state.say('Flicked away!');
        return;
      }
    }
  }
  for (const card of TOOL_CARDS) {
    if (inside(x, y, card)) {
      if (card.id === 'endday') endDay(state);
      else state.tool = card.id;
      return;
    }
  }
  if (inside(x, y, WELL)) {
    if (state.water < CAN_CAPACITY) {
      state.water = CAN_CAPACITY;
      Sound.refill();
      state.say('The can is full again.');
    } else {
      state.say('The can is already full.');
    }
    return;
  }
  for (let i = 0; i < state.beds.length; i++) {
    if (inside(x, y, bedRect(i))) {
      clickBed(i);
      return;
    }
  }
});

window.addEventListener('keydown', (e) => {
  Sound.ensure();
  if (state.screen === 'title') {
    if (e.key === 'Enter') startGame(state);
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    if (e.key === 'Enter' || e.key.toLowerCase() === 'r') restart();
    return;
  }
  if (e.key === '1') state.tool = CROP_ORDER[0];
  else if (e.key === '2') state.tool = CROP_ORDER[1];
  else if (e.key === '3') state.tool = CROP_ORDER[2];
  else if (e.key.toLowerCase() === 'w') state.tool = 'can';
  else if (e.key.toLowerCase() === 'c') state.tool = 'cover';
  else if (e.key.toLowerCase() === 'e') endDay(state);
});

// ---- ?shot= setups: seeded, frozen mid-game states for the screenshots ------

function applyShot(st, shot) {
  st.frozen = true;
  if (shot === 'garden') {
    st.screen = 'play';
    st.dayIndex = 14;
    st.seasonIdx = 1;
    st.dayFrac = 0.45;
    st.book.day = 14;
    st.book.queue = ['sun', 'rain', 'frost', 'sun', 'rain'];
    st.today = 'sun';
    st.coins = 86;
    st.water = 4;
    st.tool = 'can';
    st.canPour = 1;
    st.seedStock = { sproutleaf: 3, sunmelon: 1, frostberry: 2 };
    st.basket = { sproutleaf: 6, sunmelon: 1, frostberry: 2 };
    st.harvests = 9;
    st.planted = 17;
    setBed(st.beds, 0, 'sproutleaf', 2, 0.9);
    setBed(st.beds, 1, 'sproutleaf', 0.5, 0.7);
    setBed(st.beds, 2, 'sunmelon', 2.8, 0.85);
    setBed(st.beds, 3, 'sunmelon', 5, 0.6);
    setBed(st.beds, 4, 'frostberry', 1.8, 0.9);
    setBed(st.beds, 5, 'frostberry', 3, 0.75, true);
    setBed(st.beds, 6, 'sproutleaf', 0.1, 0.5);
    setBed(st.beds, 7, 'sunmelon', 1.2, 0.25);
    setBed(st.beds, 9, 'frostberry', 0.6, 0.8);
    setBed(st.beds, 10, 'sproutleaf', 1.3, 0.95);
    const c = bedCenter(2);
    st.mouse = { x: c.x - 8, y: c.y - 26 };
    st.say('Rain tomorrow, frost the day after — cover the ripe beds.');
    st.messageT = 999;
  } else if (shot === 'harvest') {
    st.screen = 'play';
    st.dayIndex = 29;
    st.seasonIdx = 2;
    st.dayFrac = 0.3;
    st.book.day = 29;
    st.book.queue = ['rain', 'sun', 'frost', 'rain', 'sun'];
    st.today = 'rain';
    st.coins = 264;
    st.water = 5;
    st.tool = 'frostberry';
    st.seedStock = { sproutleaf: 2, sunmelon: 1, frostberry: 4 };
    st.basket = { sproutleaf: 14, sunmelon: 5, frostberry: 7 };
    st.harvests = 26;
    st.planted = 38;
    setBed(st.beds, 0, 'sunmelon', 5, 0.85);
    setBed(st.beds, 1, 'frostberry', 3, 0.8);
    setBed(st.beds, 2, 'sproutleaf', 2, 0.9);
    setBed(st.beds, 3, 'sunmelon', 5, 0.7, true);
    setBed(st.beds, 5, 'frostberry', 3, 0.85);
    setBed(st.beds, 8, 'sunmelon', 3.4, 0.6);
    setBed(st.beds, 9, 'sproutleaf', 1.2, 0.75);
    setBed(st.beds, 13, 'frostberry', 1.9, 0.9);
    setBed(st.beds, 14, 'sunmelon', 5, 0.65);
    const flyer = makePest(8, 1085, 268);
    st.pests.push(flyer);
    const eater = makePest(14, 0, 0);
    const c14 = bedCenter(14);
    eater.x = c14.x;
    eater.y = c14.y - 26;
    eater.state = 'eat';
    eater.eatTime = 2.4;
    st.pests.push(eater);
    const c0 = bedCenter(0);
    st.mouse = { x: c0.x + 20, y: c0.y - 10 };
    st.say('Aphids on the sunmelons — and the basket is nearly worth a winter!');
    st.messageT = 999;
  } else if (shot === 'win') {
    st.screen = 'win';
    st.dayIndex = 33;
    st.seasonIdx = 2;
    st.dayFrac = 0.8;
    st.book.day = 33;
    st.book.queue = ['sun', 'sun', 'rain', 'sun', 'frost'];
    st.today = 'sun';
    st.coins = 342;
    st.harvests = 41;
    st.planted = 52;
    st.basket = { sproutleaf: 18, sunmelon: 9, frostberry: 14 };
    st.seedStock = { sproutleaf: 2, sunmelon: 0, frostberry: 1 };
    dressShowBeds(st.beds);
  }
}

const params = new URLSearchParams(window.location.search);
if (params.get('shot')) applyShot(state, params.get('shot'));

// ---- the loop -----------------------------------------------------------------

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  if (state.screen === 'play' && !state.frozen) {
    state.dayFrac += dt / DAY_SECONDS;
    tickBeds(state.beds, dt / DAY_SECONDS);
    tickPests(state, dt);
    if (state.dayFrac >= 1) endDay(state);
    if (state.messageT > 0) state.messageT -= dt;
    if (state.canPour > 0) state.canPour -= dt;
  }
  if (!state.frozen) {
    for (const p of state.fx) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'drop' ? 260 : -8) * dt;
    }
    state.fx = state.fx.filter((p) => p.life > 0);
    for (const f of state.floats) {
      f.life -= dt;
      f.y -= 26 * dt;
    }
    state.floats = state.floats.filter((f) => f.life > 0);
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
