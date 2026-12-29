import { describe, expect, it } from 'vitest';
import { Ephem, Ephemerides } from '@tsastronomy/ephemerides';
import {
  Astronomy,
  AstronomicalModelFactory,
  ExactDateModelCache,
} from './astronomy';

const BASE_URL = 'http://localhost:8080/bench/';
const LAT = 53.5304709;
const LON = -113.455572;
const BODIES: Array<[string, Ephem]> = [
  ['Sun', Ephem.Sun],
  ['Moon', Ephem.Moon],
  ['Mercury', Ephem.Mercury],
  ['Venus', Ephem.Venus],
  ['Mars', Ephem.Mars],
  ['Jupiter', Ephem.Jupiter],
  ['Saturn', Ephem.Saturn],
  ['Uranus', Ephem.Uranus],
  ['Neptune', Ephem.Neptune],
  ['Pluto', Ephem.Pluto],
];
const MODELS = ['iau1980', 'iau2000a', 'iau2000b', 'iau2006a'] as const;
const DEFLECTORS: Record<'none' | 'sun' | 'all', Ephem[]> = {
  none: [],
  sun: [Ephem.Sun],
  all: [Ephem.Sun, Ephem.Jupiter, Ephem.Saturn],
};

async function sha256Prefix(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 16);
}

async function runOnce(
  modelName: (typeof MODELS)[number],
  deflectors: keyof typeof DEFLECTORS
) {
  const ephem = new Ephemerides('440', BASE_URL);
  const model = AstronomicalModelFactory[modelName](
    DEFLECTORS[deflectors],
    new ExactDateModelCache()
  );
  const astro = new Astronomy(ephem, model);
  const rts: Array<[number, string, number | null, number, number | null]> = [];
  let nullRise = 0;
  let nullSet = 0;
  const fractions: Array<[number, number]> = [];
  const t0 = performance.now();
  for (let day = 1; day <= 31; day++) {
    const date = new Date(Date.UTC(2027, 2, day));
    for (const [name, body] of BODIES) {
      const r = await astro.getRiseTransitSet(body, date, LAT, LON);
      if (r.rise === null) nullRise++;
      if (r.set === null) nullSet++;
      rts.push([
        day,
        name,
        r.rise?.getTime() ?? null,
        r.transit.getTime(),
        r.set?.getTime() ?? null,
      ]);
    }
  }
  for (let day = 1; day <= 31; day++) {
    const date = new Date(Date.UTC(2027, 2, day));
    fractions.push([day, await astro.getIlluminatedFraction(Ephem.Moon, date)]);
  }
  const totalMs = performance.now() - t0;
  const checksum = await sha256Prefix(JSON.stringify({ rts, fractions }));
  return {
    totalMs,
    rtsCount: rts.length,
    fractionCount: fractions.length,
    nullRise,
    nullSet,
    checksum,
    firstRts: rts[0],
    lastSun: rts[rts.length - 10],
    firstFraction: fractions[0],
    lastFraction: fractions[fractions.length - 1],
  };
}

describe('Browser benchmark (DE440, March 2027)', () => {
  it('runs all 12 configs five times with identical results', async () => {
    const summary: Array<{
      checksum: string;
      config: string;
      maxMs: number;
      medianMs: number;
      minMs: number;
    }> = [];
    for (const model of MODELS) {
      for (const deflectors of Object.keys(DEFLECTORS) as Array<
        keyof typeof DEFLECTORS
      >) {
        const config = `${model}/${deflectors}`;
        const times: number[] = [];
        let checksum = '';
        for (let repeat = 0; repeat < 5; repeat++) {
          const result = await runOnce(model, deflectors);
          expect(result.rtsCount).toBe(310);
          expect(result.fractionCount).toBe(31);
          expect(result.nullRise).toBe(0);
          expect(result.nullSet).toBe(0);
          expect(Math.abs(result.firstRts[2]! - 1803910896871)).toBeLessThan(
            1000
          );
          expect(Math.abs(result.lastSun[2]! - 1806498575521)).toBeLessThan(
            1000
          );
          expect(
            Math.abs(result.firstFraction[1] - 0.4266125912812178)
          ).toBeLessThan(0.01);
          expect(
            Math.abs(result.lastFraction[1] - 0.4108555443453611)
          ).toBeLessThan(0.01);
          if (!checksum) checksum = result.checksum;
          expect(result.checksum).toBe(checksum);
          times.push(result.totalMs);
        }
        const sorted = times.slice().sort((a, b) => a - b);
        const medianMs = sorted[Math.floor(sorted.length / 2)];
        summary.push({
          config,
          medianMs,
          minMs: sorted[0],
          maxMs: sorted[sorted.length - 1],
          checksum,
        });
      }
    }
    expect(summary).toHaveLength(12);
    expect(new Set(summary.map((entry) => entry.checksum)).size).toBe(12);
    console.log('BROWSER_BENCH ' + JSON.stringify(summary));
  }, 300_000);
});
