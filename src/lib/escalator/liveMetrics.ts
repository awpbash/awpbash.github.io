import type { Trip } from './model';

export interface LiveMetrics {
  flow: number | null;
  journey: number | null;
  beforeBoard: number | null;
  ride: number | null;
  samples: number;
  windowSeconds: number;
  settling: boolean;
}

/** Throughput is actual top departures per SIMULATED minute, over at most
 * 60 simulated seconds. Time averages use recent finishers who entered after
 * the latest setting change, so previous-rule journeys do not contaminate them.
 * These live completion averages are not full-cohort policy estimates. */
export function liveMetrics(trips: readonly Trip[], now: number, since = 0): LiveMetrics {
  const windowSeconds = Math.min(60, Math.max(0, now - since));
  const start = Math.max(since, now - 60);
  const departures = trips.filter(t => t.exit > start && t.exit <= now + 1e-8);
  const recent = departures.filter(t => t.exit - t.total >= since - 1e-8);
  const average = (key: 'total' | 'wait' | 'ride') => recent.length
    ? recent.reduce((sum, t) => sum + t[key], 0) / recent.length : null;
  return {
    // A few seconds with a single departure gives an unhelpfully noisy rate.
    flow: windowSeconds >= 15 ? departures.length * 60 / windowSeconds : null,
    journey: average('total'), beforeBoard: average('wait'), ride: average('ride'),
    samples: recent.length, windowSeconds, settling: windowSeconds < 60,
  };
}
