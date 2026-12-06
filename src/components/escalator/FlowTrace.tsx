import { useEffect, useRef, useState } from 'react';
import type { SceneCounts } from './EscalatorScene';

interface Sample { time: number; exited: number }
export default function FlowTrace({ counts }: { counts: SceneCounts }) {
  const session = useRef({ since: counts.metricsSince, baseline: counts.exited, last: counts.time });
  const [samples, setSamples] = useState<Sample[]>([]);
  useEffect(() => {
    const current = session.current;
    if (counts.metricsSince !== current.since || counts.time < current.last) {
      session.current = { since: counts.metricsSince, baseline: counts.exited, last: counts.time };
      setSamples([{ time: counts.time, exited: 0 }]);
      return;
    }
    current.last = counts.time;
    setSamples(previous => {
      if (previous.length && counts.time - previous[previous.length - 1].time < 1) return previous;
      return [...previous, { time: counts.time, exited: counts.exited - current.baseline }].filter(p => p.time >= counts.time - 60);
    });
  }, [counts]);
  const first = samples[0] ?? { time: counts.time, exited: 0 };
  // Common axes keep a given physical flow rate at the same slope across rules.
  // Rebase the rolling window, including after the scene's 14s warm-start.
  const points = samples.map(p => ({ x: 48 + (p.time - first.time) / 60 * 500, y: 125 - (p.exited - first.exited) / 200 * 95 }));
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ');
  const departures = (samples.at(-1)?.exited ?? 0) - first.exited;
  const seconds = (samples.at(-1)?.time ?? first.time) - first.time;
  return <figure className="es-flow-trace" aria-label="Live cumulative departures graph">
    <figcaption>People reaching the top over time <span>A steeper line means more people per minute.</span></figcaption>
    <svg viewBox="0 0 580 165" role="img" aria-label={`${departures} people reached the top over ${Math.round(seconds)} simulated seconds in this window. Fixed axes: 60 seconds and 200 people.`}>
      <path d="M48 30 H548 M48 77.5 H548 M48 125 H548" stroke="var(--es-line)" strokeWidth="1" fill="none" />
      <text x="37" y="34" textAnchor="end">200</text><text x="37" y="82" textAnchor="end">100</text><text x="37" y="129" textAnchor="end">0</text>
      <path d={path} fill="none" stroke="var(--es-green)" strokeWidth="2.5" strokeLinejoin="round" />
      {points.length > 0 && <circle cx={points.at(-1)!.x} cy={points.at(-1)!.y} r="3" fill="var(--es-green)" />}
      <text x="48" y="153">0s</text><text x="548" y="153" textAnchor="end">60s simulated</text>
    </svg>
    <p>Actual top exits over the most recent simulated minute, including people already aboard. Each window starts at zero, with the same axes for either rule. Changing a setting restarts the graph.</p>
  </figure>;
}
