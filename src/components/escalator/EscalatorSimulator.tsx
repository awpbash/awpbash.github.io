import { useEffect, useRef, useState } from 'react';
import { EscalatorScene } from './EscalatorScene';
import type { SceneOptions, SceneCounts } from './EscalatorScene';
import { liveMetrics } from '../../lib/escalator/liveMetrics';
import FlowTrace from './FlowTrace';
import './simulator.css';

const initial: SceneOptions = { policy: 'split', crowd: 110, walkers: .35, pace: .55 };

function Choices({ label, values, value, onChange }: {
  label: string; values: { label: string; value: number }[]; value: number; onChange: (n: number) => void;
}) {
  return <fieldset className="es-choices"><legend>{label}</legend><div>{values.map(option =>
    <button type="button" key={option.value} aria-pressed={option.value === value} onClick={() => onChange(option.value)}>{option.label}</button>
  )}</div></fieldset>;
}

export default function EscalatorSimulator() {
  const [options, setOptions] = useState<SceneOptions>(initial);
  const [paused, setPaused] = useState(false), [counts, setCounts] = useState<SceneCounts>({ waiting: 0, exited: 0, time: 0, metricsSince: 0, metrics: liveMetrics([], 0) });
  const [error, setError] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null), world = useRef<EscalatorScene | null>(null);
  useEffect(() => {
    if (!canvas.current) return;
    try {
      const scene = new EscalatorScene(canvas.current, initial, setCounts);
      world.current = scene; setPaused(!scene.running);
      return () => { scene.dispose(); world.current = null; };
    } catch {
      setError('The 3D scene could not load. Try refreshing this page in a browser with WebGL enabled.');
    }
  }, []);
  useEffect(() => { world.current?.setOptions(options); }, [options]);
  useEffect(() => { if (world.current) world.current.running = !paused; }, [paused]);
  const change = (key: keyof SceneOptions, value: number) => setOptions(previous => ({ ...previous, [key]: value }));
  const togglePause = () => {
    const scene = world.current;
    if (scene) {
      scene.running = paused;
      setCounts(scene.getCounts());
    }
    setPaused(p => !p);
  };
  return <section id="escalator-simulator" className="es-simulator not-prose" aria-label="Animated 3D escalator playground">
    <div className="es-heading"><h2>Watch the entrance.</h2><p>People arrive together, sort themselves out, and head upstairs. Try changing the rule.</p></div>
    <div className="es-toolbar">
      <div className="es-policy" role="group" aria-label="Escalator rule">
        <button type="button" aria-pressed={options.policy === 'split'} onClick={() => setOptions(o => ({ ...o, policy: 'split' }))}>Stand left, walk right</button>
        <button type="button" aria-pressed={options.policy === 'stand'} onClick={() => setOptions(o => ({ ...o, policy: 'stand' }))}>Stand on both sides</button>
      </div>
      <div className="es-actions"><button type="button" onClick={togglePause}>{paused ? 'Play' : 'Pause'}</button><button type="button" onClick={() => world.current?.reset()}>Reset</button></div>
    </div>
    <div className="es-stage">
      <canvas ref={canvas} aria-label="Side-angle 3D view of a shared crowd at the entrance, people riding the escalator, then walking away across the upper landing." role="img">A 3D escalator crowd animation. Use the controls to change the rule, crowd size, and walking behaviour.</canvas>
      {error && <p className="es-error" role="alert">{error}</p>}
      <div className="es-scene-note" aria-hidden="true"><span>{counts.waiting} at entrance</span><span>{counts.exited} exited</span></div>
    </div>
    <dl className="es-live-metrics" aria-label="Live flow and journey time">
      <div>
        <dt>People reaching the top</dt>
        <dd title="Actual departures at the top. After a setting change, early departures include people who were already riding; let the window settle before comparing.">{counts.metrics.flow === null ? '—' : Math.round(counts.metrics.flow)}<span> / simulated min</span></dd>
        <p>{counts.metrics.flow === null ? 'Measuring the first 15 simulated seconds…' : `Last ${Math.floor(counts.metrics.windowSeconds)} simulated seconds${counts.metrics.settling ? ' · settling' : ''}`}</p>
      </div>
      <div>
        <dt>Average entrance → top</dt>
        <dd title={`Based on ${counts.metrics.samples} recent finishers who entered under the current settings.`}>{counts.metrics.journey === null ? '—' : Math.round(counts.metrics.journey)}<span> seconds</span></dd>
        <p>{counts.metrics.journey === null ? 'Waiting for new arrivals to reach the top…' : `${Math.round(counts.metrics.beforeBoard!)}s before boarding + ${Math.round(counts.metrics.ride!)}s riding`}</p>
      </div>
    </dl>
    <p className="es-metric-note">Times use recent finishers; people still queueing are not counted yet. Measurements start fresh when you change a setting.</p>
    <div className="es-controls">
      <Choices label="Crowd" value={options.crowd} onChange={n => change('crowd', n)} values={[{ label: 'Quiet', value: 40 }, { label: 'Busy', value: 110 }, { label: 'Rush hour', value: 170 }]} />
      <Choices label="People who want to walk" value={options.walkers} onChange={n => change('walkers', n)} values={[{ label: 'Few', value: .15 }, { label: 'Some', value: .35 }, { label: 'Most', value: .8 }]} />
      <Choices label="Walking pace" value={options.pace} onChange={n => change('pace', n)} values={[{ label: 'Easy', value: .3 }, { label: 'Normal', value: .55 }, { label: 'Rushing', value: .9 }]} />
    </div>
    <p className="es-caption">Try Busy and switch rules. People crossing in either direction interrupt boarding, letting empty steps slip past.</p>
    <FlowTrace counts={counts} />
    <noscript>Enable JavaScript to play with the escalator.</noscript>
  </section>;
}
