// weather.js — the valley's weather: a seeded dice roll per day, weighted by
// season, and the WeatherBook that queues the days ahead so the forecast
// ribbon can honestly show today, tomorrow and the day after.

export const WEATHER_KINDS = {
  sun: { id: 'sun', label: 'Sunshine', blurb: 'A bright working day' },
  rain: { id: 'rain', label: 'Rain', blurb: 'Every bed drinks free' },
  frost: { id: 'frost', label: 'Frost', blurb: 'Bare ripe crops die' },
};

// Sunshine / rain / frost odds for Spring, Summer, Autumn.
const SEASON_ODDS = [
  { sun: 0.55, rain: 0.35, frost: 0.1 },
  { sun: 0.68, rain: 0.27, frost: 0.05 },
  { sun: 0.45, rain: 0.3, frost: 0.25 },
];

// A small deterministic random generator, so a seed grows the same valley
// every time it is planted.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollWeather(rng, seasonIdx) {
  const odds = SEASON_ODDS[seasonIdx];
  const r = rng();
  if (r < odds.sun) return 'sun';
  if (r < odds.sun + odds.rain) return 'rain';
  return 'frost';
}

// The queue of coming days. peek(n) never lies: the forecast ribbon shows
// exactly what advance() will hand the valley when the day turns.
export class WeatherBook {
  constructor(rng, seasonOfDay) {
    this.rng = rng;
    this.seasonOfDay = seasonOfDay;
    this.day = 0;
    this.queue = [];
  }

  fill() {
    while (this.queue.length < 5) {
      const dayIndex = this.day + this.queue.length;
      this.queue.push(rollWeather(this.rng, this.seasonOfDay(dayIndex)));
    }
  }

  peek(ahead) {
    this.fill();
    return this.queue[ahead];
  }

  // Turn the day: drop the day that ended and return the new today's kind,
  // which is what the forecast showed as "Tomorrow" until now.
  advance() {
    this.fill();
    this.queue.shift();
    this.day += 1;
    this.fill();
    return this.queue[0];
  }
}
