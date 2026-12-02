// beds.js — the twenty-four soil beds: what is planted in each, how wet the
// soil is, whether a row cover is on, and the three things a day does to
// them — growth, rain, and the frost that the forecast warns about.

import { CROPS, isRipe } from './crops.js';

export const BED_COUNT = 24;

export function makeBeds() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) {
    beds.push({ crop: null, moisture: 0.55, cover: false });
  }
  return beds;
}

export function plantCrop(bed, typeId) {
  bed.crop = { type: typeId, progress: 0 };
}

export function waterBed(bed) {
  bed.moisture = 1;
}

// Growth runs on days, not seconds: a watered crop grows at full pace, a
// thirsty one (soil under 0.3) creeps at a quarter pace, and every bed's
// soil dries a little as the day passes.
export function tickBeds(beds, dtDays) {
  for (const bed of beds) {
    if (bed.crop) {
      const pace = bed.moisture >= 0.3 ? 1 : 0.25;
      bed.crop.progress += dtDays * pace;
    }
    bed.moisture = Math.max(0, bed.moisture - dtDays * 0.32);
  }
}

// Picking a ripe crop pays its price and clears the bed; the row cover, a
// physical thing, stays where it was stretched.
export function harvestBed(bed) {
  if (!bed.crop || !isRipe(bed.crop)) return 0;
  const price = CROPS[bed.crop.type].sellPrice;
  bed.crop = null;
  return price;
}

// Rain needs no can: every bed drinks to full.
export function rainSoak(beds) {
  for (const bed of beds) bed.moisture = 1;
}

// A frost night. A ripe crop is too tender to survive it bare, and a
// frostberry dies bare at any stage; a row cover takes the frost instead
// and is spent. Young sproutleaf and sunmelon sleep through it.
export function frostNight(beds) {
  let deaths = 0;
  let saved = 0;
  for (const bed of beds) {
    if (!bed.crop) continue;
    const tender = isRipe(bed.crop) || CROPS[bed.crop.type].frostFragile;
    if (!tender) continue;
    if (bed.cover) {
      bed.cover = false;
      saved += 1;
    } else {
      bed.crop = null;
      deaths += 1;
    }
  }
  return { deaths, saved };
}
