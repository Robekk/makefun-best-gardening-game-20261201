// layout.js — where everything sits on the 1280x800 field. Pure geometry:
// the HUD band, the forecast ribbon, the garden, the toolbar, and the rect of
// every bed, tool card and button, shared by the renderer and the input code.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const HUD = { x: 0, y: 0, w: 1280, h: 86 };
export const RIBBON = { x: 0, y: 86, w: 1280, h: 44 };
export const TOOLBAR = { x: 0, y: 686, w: 1280, h: 114 };

export const COTTAGE = { x: 24, y: 200, w: 198, h: 218 };
export const WELL = { x: 58, y: 478, w: 118, h: 92 };

export const BED_COLS = 6;
export const BED_ROWS = 4;
export const BEDS_X = 262;
export const BEDS_Y = 166;
export const BED_W = 152;
export const BED_H = 112;
export const BED_GAP = 11;

export function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: BEDS_X + col * (BED_W + BED_GAP),
    y: BEDS_Y + row * (BED_H + BED_GAP),
    w: BED_W,
    h: BED_H,
  };
}

export function bedCenter(index) {
  const r = bedRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// The toolbar cards, left to right: the seed pouch, the watering can, the row
// cover, the end-of-day button, and the harvest basket readout.
export const TOOL_CARDS = [
  { id: 'sproutleaf', x: 16, y: 700, w: 148, h: 88 },
  { id: 'sunmelon', x: 176, y: 700, w: 148, h: 88 },
  { id: 'frostberry', x: 336, y: 700, w: 148, h: 88 },
  { id: 'can', x: 496, y: 700, w: 168, h: 88 },
  { id: 'cover', x: 676, y: 700, w: 148, h: 88 },
  { id: 'endday', x: 836, y: 700, w: 148, h: 88 },
];

export const BASKET_PANEL = { x: 996, y: 700, w: 268, h: 88 };

export const START_BUTTON = { x: 470, y: 566, w: 340, h: 62 };
export const AGAIN_BUTTON = { x: 470, y: 578, w: 340, h: 60 };

export function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
