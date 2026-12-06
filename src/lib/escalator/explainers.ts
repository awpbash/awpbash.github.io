/** Deliberately small teaching examples, independent of the crowd simulation. */
export function routeExample(coordinated: boolean) {
  const a = coordinated ? 40 : 80, b = 100 - a;
  const timeA = a / 20, timeB = 4;
  return { a, b, timeA, timeB, total: a * timeA + b * timeB };
}

export interface PointLoad { x: number; force: number }

/** Passenger contribution on a 1 m simply supported beam; no step self-weight.
 * x is metres from the left support. Real steps have different load paths. */
export function supportedStep(loads: readonly PointLoad[]) {
  const right = loads.reduce((sum, p) => sum + p.force * p.x, 0);
  const total = loads.reduce((sum, p) => sum + p.force, 0);
  const left = total - right;
  const momentAt = (x: number) => left * x - loads.reduce((sum, p) => sum + p.force * Math.max(0, x - p.x), 0);
  const points = [0, ...loads.map(p => p.x), 1].sort((a, b) => a - b);
  return { left, right, total, maximum: Math.max(...points.map(momentAt)), points: points.map(x => ({ x, moment: momentAt(x) })) };
}

export function illustrativeLoads(mode: 'one' | 'stand' | 'walk', phase: number): PointLoad[] {
  const weight = 70 * 9.81;
  const loads = [{ x: .25, force: weight }];
  if (mode !== 'one') loads.push({ x: .75, force: weight * (mode === 'walk' ? 1 + .3 * Math.sin(phase * Math.PI * 2) : 1) });
  return loads;
}
