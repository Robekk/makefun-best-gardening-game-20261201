// seasons.js — the calendar the whole game hangs on: three seasons of
// twelve days, a day of about thirty-five seconds, and the valley fund of
// 300 coins the keeper must raise before Autumn ends.

export const SEASONS = [
  { name: 'Spring', days: 12, skyTop: '#a8d8f0', skyBottom: '#e8f5da', grass: '#6fae4e' },
  { name: 'Summer', days: 12, skyTop: '#8ec9ee', skyBottom: '#f0f8dc', grass: '#5da244' },
  { name: 'Autumn', days: 12, skyTop: '#e8b06a', skyBottom: '#f7e3bb', grass: '#93a04e' },
];

export const DAY_SECONDS = 35;
export const GOAL_COINS = 300;
export const COVER_COST = 8;
export const CAN_CAPACITY = 6;
export const TOTAL_DAYS = SEASONS.reduce((sum, s) => sum + s.days, 0);

export function seasonIndexForDay(dayIndex) {
  let left = dayIndex;
  for (let i = 0; i < SEASONS.length; i++) {
    if (left < SEASONS[i].days) return i;
    left -= SEASONS[i].days;
  }
  return SEASONS.length - 1;
}

export function dayOfSeason(dayIndex) {
  let left = dayIndex;
  for (let i = 0; i < SEASONS.length; i++) {
    if (left < SEASONS[i].days) return left + 1;
    left -= SEASONS[i].days;
  }
  return SEASONS[SEASONS.length - 1].days;
}
