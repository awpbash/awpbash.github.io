import { useState } from 'react';
import { routeExample } from '../../lib/escalator/explainers';
import './explainers.css';

export default function RouteChoice() {
  const [coordinated, setCoordinated] = useState(false);
  const route = routeExample(coordinated);
  return <figure className="es-explainer not-prose" aria-label="Interactive road example of user equilibrium and system optimum">
    <h3>Same roads. Different choices.</h3>
    <p>100 travellers, two routes. Route A slows down as more people use it. Route B always takes four minutes.</p>
    <div className="ex-switch" role="group" aria-label="Route assignment">
      <button type="button" aria-pressed={!coordinated} onClick={() => setCoordinated(false)}>Individual choices · UE</button>
      <button type="button" aria-pressed={coordinated} onClick={() => setCoordinated(true)}>Lowest combined time · SO</button>
    </div>
    <svg className="ex-route" viewBox="0 0 600 270" role="img" aria-label={`Route A: ${route.a} travellers, ${route.timeA} minutes each. Route B: ${route.b} travellers, 4 minutes each.`}>
      <path d="M55 135 L135 65 H465 L545 135 M55 135 L135 205 H465 L545 135" fill="none" stroke="var(--ex-line)" strokeWidth="8" strokeLinejoin="round" />
      <circle cx="55" cy="135" r="12" fill="var(--ex-ink)" /><circle cx="545" cy="135" r="12" fill="var(--ex-ink)" />
      <text x="55" y="168" textAnchor="middle">Start</text><text x="545" y="168" textAnchor="middle">Finish</text>
      <text x="145" y="30">A · time = travellers ÷ 20</text>
      <text x="145" y="176">B · time = 4 minutes</text>
      {Array.from({ length: route.a / 10 }, (_, i) => <circle key={`a${i}`} cx={300 + (i - (route.a / 10 - 1) / 2) * 31} cy="65" r="9" fill="var(--ex-green)" />)}
      {Array.from({ length: route.b / 10 }, (_, i) => <circle key={`b${i}`} cx={300 + (i - (route.b / 10 - 1) / 2) * 31} cy="205" r="9" fill="var(--ex-orange)" />)}
      <text x="300" y="102" textAnchor="middle" className="ex-svg-strong">{route.a} travellers · {route.timeA} min each</text>
      <text x="300" y="243" textAnchor="middle" className="ex-svg-strong">{route.b} travellers · 4 min each</text>
    </svg>
    <div className="ex-route-result" aria-live="polite"><strong>{route.total} traveller-minutes combined</strong><span>{(route.total / 100).toFixed(1)} minutes per person on average</span></div>
    <p className="ex-insight">{coordinated
      ? 'The total falls from 400 to 320. But someone on B could switch to A and arrive sooner: the coordinated arrangement gives them a reason to defect.'
      : 'Both routes take four minutes. Nobody can arrive sooner by switching alone, even though this is not the lowest combined travel time.'}</p>
    <figcaption>Each dot represents 10 travellers. These are invented road travel times to explain the idea, not results from the escalator.</figcaption>
    <noscript>The initial diagram shows user equilibrium. Enable JavaScript to compare it with the system optimum.</noscript>
  </figure>;
}
