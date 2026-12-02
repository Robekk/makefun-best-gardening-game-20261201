// crops.js — the three crops of Seasonkeeper: what a seed costs, how many
// days it takes to ripen, what the harvest pays, and which growth stage a
// growing crop has reached. Every other file reads crop facts from here.

export const CROPS = {
  sproutleaf: {
    id: 'sproutleaf',
    name: 'Sproutleaf',
    seedCost: 3,
    growDays: 2,
    sellPrice: 8,
    frostFragile: false,
    tagline: 'Fast and forgiving',
    leaf: '#3f9e4d',
    leafLight: '#8fd07a',
    fruit: '#bfe89a',
  },
  sunmelon: {
    id: 'sunmelon',
    name: 'Sunmelon',
    seedCost: 10,
    growDays: 5,
    sellPrice: 30,
    frostFragile: false,
    tagline: 'Slow, thirsty, golden',
    leaf: '#2e7d46',
    leafLight: '#69b96a',
    fruit: '#f2b53a',
  },
  frostberry: {
    id: 'frostberry',
    name: 'Frostberry',
    seedCost: 6,
    growDays: 3,
    sellPrice: 16,
    frostFragile: true,
    tagline: 'Rich, but frost kills it bare',
    leaf: '#4a7d5c',
    leafLight: '#7fb069',
    fruit: '#7ec8e3',
  },
};

export const CROP_ORDER = ['sproutleaf', 'sunmelon', 'frostberry'];

export const STAGE_LABELS = ['Seed', 'Sprout', 'Budding', 'Ripe'];

// A crop's stage, 0 (seed) to 3 (ripe), from how far its progress has run
// against the days its kind needs.
export function cropStage(crop) {
  const def = CROPS[crop.type];
  const f = crop.progress / def.growDays;
  if (f >= 1) return 3;
  if (f >= 0.55) return 2;
  if (f >= 0.2) return 1;
  return 0;
}

export function isRipe(crop) {
  return crop !== null && cropStage(crop) === 3;
}
