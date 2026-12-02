// pests.js — the aphid clouds. A cloud drifts in from the east hedge, settles
// on a bed and starts eating; left alone for a few seconds it finishes the
// crop. One click flicks it away. That is the whole contract.

import { bedCenter } from './layout.js';

const EAT_SECONDS = 6;

export function makePest(targetBed, startX, startY) {
  return {
    targetBed,
    x: startX,
    y: startY,
    state: 'fly', // fly -> eat -> leave
    eatTime: 0,
    wobble: Math.random() * Math.PI * 2,
  };
}

export function pestHit(pest, x, y) {
  const dx = x - pest.x;
  const dy = y - pest.y;
  return dx * dx + dy * dy < 34 * 34;
}

// Move every cloud one step. Eating is reported back through the bed: when
// a cloud's meal finishes it clears the crop itself and drifts away.
export function tickPests(state, dt) {
  const kept = [];
  for (const pest of state.pests) {
    pest.wobble += dt * 7;
    if (pest.state === 'fly') {
      const c = bedCenter(pest.targetBed);
      const dx = c.x - pest.x;
      const dy = c.y - 26 - pest.y;
      const dist = Math.hypot(dx, dy) || 1;
      const step = 95 * dt;
      if (dist < 8) {
        pest.state = 'eat';
      } else {
        pest.x += (dx / dist) * step;
        pest.y += (dy / dist) * step;
      }
      kept.push(pest);
    } else if (pest.state === 'eat') {
      pest.eatTime += dt;
      const bed = state.beds[pest.targetBed];
      if (!bed.crop) {
        pest.state = 'leave';
      } else if (pest.eatTime >= EAT_SECONDS) {
        bed.crop = null;
        pest.state = 'leave';
        state.say('The aphids finished a crop!');
        state.flickSound();
      }
      kept.push(pest);
    } else {
      pest.x += 130 * dt;
      pest.y -= 42 * dt;
      if (pest.x < 1340 && pest.y > -60) kept.push(pest);
    }
  }
  state.pests = kept;
}

// How close a settled cloud is to finishing its meal, 0 to 1 — the renderer
// draws the crop shrinking under it.
export function mealProgress(pest) {
  return pest.state === 'eat' ? Math.min(1, pest.eatTime / EAT_SECONDS) : 0;
}
