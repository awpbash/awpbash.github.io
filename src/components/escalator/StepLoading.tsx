import { useId, useState } from 'react';
import { illustrativeLoads, supportedStep } from '../../lib/escalator/explainers';
import './explainers.css';

export default function StepLoading() {
  const [mode, setMode] = useState<'one' | 'stand' | 'walk'>('one');
  const [phase, setPhase] = useState(25);
  const id = useId().replace(/:/g, '');
  const loads = illustrativeLoads(mode, phase / 100), result = supportedStep(loads);
  const beamX = (x: number) => 80 + x * 440;
  const momentY = (m: number) => 245 + m * .22;
  const path = result.points.map((p, i) => `${i ? 'L' : 'M'}${beamX(p.x)},${momentY(p.moment)}`).join(' ');
  return <figure className="es-explainer not-prose" aria-label="Interactive illustration of passenger loads across one step">
    <h3>Where does the weight go?</h3>
    <p>A front view across one step, simplified to a beam with a support at each end. Each passenger is 70 kg.</p>
    <div className="ex-switch" role="group" aria-label="Passenger loading">
      <button type="button" aria-pressed={mode === 'one'} onClick={() => setMode('one')}>One standing left</button>
      <button type="button" aria-pressed={mode === 'stand'} onClick={() => setMode('stand')}>Two standing</button>
      <button type="button" aria-pressed={mode === 'walk'} onClick={() => setMode('walk')}>One standing, one walking</button>
    </div>
    <svg className="ex-step" viewBox="0 0 600 350" role="img" aria-label={`Passenger load: ${Math.round(result.total)} newtons. Left support: ${Math.round(result.left)} newtons. Right support: ${Math.round(result.right)} newtons. Maximum bending moment: ${Math.round(result.maximum)} newton metres.`}>
      <defs><marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="context-stroke" /></marker></defs>
      {loads.map((load, i) => <g key={i}>
        <text x={beamX(load.x)} y="32" textAnchor="middle" className="ex-svg-strong">{Math.round(load.force)} N</text>
        <line x1={beamX(load.x)} y1={135 - load.force * .08} x2={beamX(load.x)} y2="130" stroke={i ? 'var(--ex-orange)' : 'var(--ex-green)'} strokeWidth="4" markerEnd={`url(#${id}-arrow)`} />
        <text x={beamX(load.x)} y="55" textAnchor="middle">{i && mode === 'walk' ? 'Changing force' : 'Standing'}</text>
      </g>)}
      <path d="M80 140 H520" stroke="var(--ex-ink)" strokeWidth="10" />
      <path d="M80 150 l-14 24 h28 Z M520 150 l-14 24 h28 Z" fill="none" stroke="var(--ex-ink)" strokeWidth="2" />
      <text x="80" y="201" textAnchor="middle">Left support</text><text x="520" y="201" textAnchor="middle">Right support</text>
      <text x="80" y="223" textAnchor="middle" className="ex-svg-strong">{Math.round(result.left)} N</text><text x="520" y="223" textAnchor="middle" className="ex-svg-strong">{Math.round(result.right)} N</text>
      <path d="M80 245 H520" stroke="var(--ex-line)" strokeWidth="1" />
      <path d={`${path} Z`} fill="var(--ex-fill)" stroke="var(--ex-green)" strokeWidth="2" />
      <text x="300" y="328" textAnchor="middle">Bending moment · peak {Math.round(result.maximum)} N·m</text>
    </svg>
    <div className="ex-cycle">
      <label htmlFor={`${id}-cycle`}>Walking load cycle <span>{mode === 'walk' ? `${phase}%` : 'Select walking to scrub'}</span></label>
      <input id={`${id}-cycle`} type="range" min="0" max="100" value={phase} disabled={mode !== 'walk'} onChange={e => setPhase(Number(e.target.value))} />
    </div>
    <p className="ex-insight">{mode === 'one'
      ? 'One passenger near the left puts more load into the left support.'
      : mode === 'stand'
        ? 'The supports now share the load equally. But the total passenger load has doubled, and the peak bending moment is higher than with one person.'
        : 'Scrub the cycle: the right-hand force changes while the standing passenger stays steady. Watch the support loads and bending moment respond.'}</p>
    <figcaption>Illustration only: 1 m span, quarter-point passenger positions, no step self-weight. The walking force varies from 0.7× to 1.3× body weight by assumption. The shaded plot shows bending moment, not deformation. This does not calculate stress, fatigue life or repair intervals.</figcaption>
    <noscript>Enable JavaScript to change the passenger loading.</noscript>
  </figure>;
}
