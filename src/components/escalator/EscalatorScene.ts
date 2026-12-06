import * as THREE from 'three';
import { DEFAULTS, Escalator, makeCrowd, random, PITCH } from '../../lib/escalator/model';
import type { Person, Policy } from '../../lib/escalator/model';
import { START, LANES as LANE, QUEUE_PITCH, standingLane, moveEntrance } from '../../lib/escalator/entrance';
import type { Pedestrian } from '../../lib/escalator/entrance';
import { liveMetrics } from '../../lib/escalator/liveMetrics';
import type { LiveMetrics } from '../../lib/escalator/liveMetrics';

export interface SceneOptions { policy: Policy; crowd: number; walkers: number; pace: number }
export interface SceneCounts { waiting: number; exited: number; time: number; metricsSince: number; metrics: LiveMetrics }
interface Actor extends Pedestrian {
  group: THREE.Group; legs: THREE.Mesh[]; arms: THREE.Mesh[];
  materials: THREE.MeshStandardMaterial[]; x: number; z: number;
  phase: number; exitAt: number | null; lane: number; size: number;
}
const END = 4.8, LOW = .2, HIGH = 5.1;
const DT = .05;

export class EscalatorScene {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-14, 14, 7, -7, .1, 100);
  engine: Escalator;
  options: SceneOptions;
  actors = new Map<number, Actor>();
  steps: THREE.Mesh[] = [];
  resources = new Set<{ dispose(): void }>();
  frame = 0; running = true; visible = true; disposed = false;
  last = 0; accumulator = 0; lastUI = 0; batch = 0; handledTrips = 0;
  metricsSince = 0;
  observer: ResizeObserver; visibility: IntersectionObserver;
  onCounts: (counts: SceneCounts) => void;
  head: THREE.SphereGeometry; body: THREE.CapsuleGeometry;
  limb: THREE.CapsuleGeometry; arm: THREE.CapsuleGeometry;
  seed = 17;
  constructor(canvas: HTMLCanvasElement, options: SceneOptions, onCounts: (counts: SceneCounts) => void) {
    this.options = { ...options }; this.onCounts = onCounts;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.setClearColor('#f4f6f1');
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.scene.fog = new THREE.Fog('#f4f6f1', 47, 75);
    this.camera.position.set(9, 19, 23); this.camera.lookAt(-1, 1.65, 0);
    this.head = this.keep(new THREE.SphereGeometry(.145, 10, 8));
    this.body = this.keep(new THREE.CapsuleGeometry(.145, .31, 4, 8));
    this.limb = this.keep(new THREE.CapsuleGeometry(.058, .29, 3, 6));
    this.arm = this.keep(new THREE.CapsuleGeometry(.043, .29, 3, 6));
    this.buildStation();
    this.engine = this.createEngine();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas.parentElement!);
    this.visibility = new IntersectionObserver(entries => { this.visible = entries[0].isIntersecting; });
    // The clock must keep moving while readers watch the graph below the canvas.
    this.visibility.observe(canvas.closest('.es-simulator') ?? canvas);
    this.resize();
    // Begin with a small arriving crowd rather than an empty stage.
    for (let i = 0; i < 280; i++) this.advance(DT);
    this.running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.animate(0);
  }
  keep<T extends { dispose(): void }>(resource: T): T { this.resources.add(resource); return resource; }
  material(colour: string, extra: THREE.MeshStandardMaterialParameters = {}) {
    return this.keep(new THREE.MeshStandardMaterial({ color: colour, roughness: .72, ...extra }));
  }
  box(w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(this.keep(new THREE.BoxGeometry(w, h, d)), material);
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
    this.scene.add(mesh); return mesh;
  }
  buildStation() {
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#b7c5b9', 2.6));
    const light = new THREE.DirectionalLight('#fff8eb', 3.2);
    light.position.set(-5, 16, 10); light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: .1, far: 45 });
    light.shadow.normalBias = .035; light.shadow.bias = -.00015; this.scene.add(light);
    const floor = this.material('#e4e9df'), upper = this.material('#e7ebe2');
    this.box(21.8, .28, 7.7, floor, -.8, -.14, 0);
    this.box(4.65, .24, 6.1, upper, 7.05, HIGH - .05, 0);
    const support = this.material('#ccd6cb');
    this.box(.3, HIGH, .3, support, 8.4, HIGH / 2, -2.5);
    this.box(.3, HIGH, .3, support, 8.4, HIGH / 2, 2.5);
    const angle = Math.atan2(HIGH - LOW, END - START), length = Math.hypot(END - START, HIGH - LOW);
    const structure = this.material('#526e60', { roughness: .45, metalness: .25 });
    const base = this.box(length, .45, 2.35, structure, 0, (LOW + HIGH) / 2 - .25, 0);
    base.rotation.z = angle;
    const tread = this.material('#a8b9ac', { roughness: .5, metalness: .3 });
    const geometry = this.keep(new THREE.BoxGeometry(.35, .15, 2.05));
    for (let i = 0; i < this.config().length / PITCH; i++) {
      const step = new THREE.Mesh(geometry, tread); step.receiveShadow = true; step.castShadow = true;
      this.scene.add(step); this.steps.push(step);
    }
    const skirt = this.material('#718b79', { roughness: .4, metalness: .35 });
    const glass = this.material('#b9d9c7', { transparent: true, opacity: .24, depthWrite: false, roughness: .15 });
    const rail = this.material('#293d34', { roughness: .5 });
    for (const side of [-1.15, 1.15]) {
      const wall = this.box(length, .65, .045, glass, 0, (LOW + HIGH) / 2 + .43, side);
      wall.rotation.z = angle; wall.castShadow = false;
      const edge = this.box(length, .2, .1, skirt, 0, (LOW + HIGH) / 2, side);
      edge.rotation.z = angle;
      const points = [new THREE.Vector3(START - .65, LOW + .81, side), new THREE.Vector3(START, LOW + .94, side), new THREE.Vector3(END, HIGH + .94, side), new THREE.Vector3(END + .65, HIGH + .88, side)];
      const handrail = new THREE.Mesh(this.keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, .055, 6, false)), rail);
      handrail.castShadow = true; this.scene.add(handrail);
    }
    this.box(.7, .1, 2.2, this.material('#747f72'), START - .22, .1, 0);
    this.box(.7, .08, 2.2, this.material('#747f72'), END + .2, HIGH + .06, 0);
    // Floor arrows mark the sorting point, rather than imposing two long queue rails.
    const arrowMaterial = this.material('#fafbf6');
    const arrow = new THREE.Shape(); arrow.moveTo(.3, 0); arrow.lineTo(-.1, -.17); arrow.lineTo(-.1, -.06); arrow.lineTo(-.5, -.06); arrow.lineTo(-.5, .06); arrow.lineTo(-.1, .06); arrow.lineTo(-.1, .17); arrow.closePath();
    for (const z of LANE) {
      const mesh = new THREE.Mesh(this.keep(new THREE.ShapeGeometry(arrow)), arrowMaterial);
      mesh.rotation.x = -Math.PI / 2; mesh.position.set(START - .85, .013, z); this.scene.add(mesh);
    }
    const label = document.createElement('canvas'); label.width = 256; label.height = 96;
    const ctx = label.getContext('2d')!; ctx.fillStyle = '#315741'; ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = '#ffffff'; ctx.font = '600 42px system-ui'; ctx.textAlign = 'center'; ctx.fillText('EXIT  →', 128, 63);
    const texture = this.keep(new THREE.CanvasTexture(label));
    const sign = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map: texture, depthTest: true })));
    sign.position.set(7.8, HIGH + 1.55, -2.35); sign.scale.set(1.6, .6, 1); this.scene.add(sign);
    this.box(.055, 1.6, .055, rail, 7.8, HIGH + .8, -2.35);
  }
  config() {
    return { ...DEFAULTS, count: 40, length: 12, rate: this.options.crowd, walkFraction: this.options.walkers, standGap: PITCH,
      walkSpeed: this.options.pace, arrival: 'steady' as const };
  }
  createEngine() {
    this.batch = 0; this.handledTrips = 0; this.metricsSince = 0;
    const engine = new Escalator(this.config(), [], this.options.policy);
    engine.canBoard = (person, lane) => {
      const actor = this.actors.get(person.id);
      return !!actor && Math.hypot(actor.x - (START - .23), actor.z - LANE[lane]) < .3;
    };
    engine.selectStandingLane = person => {
      const rnd = random(person.id * 827 + this.seed); rnd();
      const z = this.actors.get(person.id)?.z ?? (rnd() - .5) * 5.5;
      return standingLane(engine.queues, z);
    };
    this.appendCrowd(engine); return engine;
  }
  wantsWalk(id: number) { return random(id * 7919 + this.seed)() < this.options.walkers; }
  appendCrowd(engine: Escalator) {
    const offset = Math.max(engine.time, engine.crowd.at(-1)?.arrival ?? 0);
    const id = engine.crowd.length;
    const crowd = makeCrowd(this.config(), this.seed + this.batch++ * 3571).map((p, i) => ({
      // Standers can use consecutive treads in either policy. Empty treads
      // result from entrance interruptions, not a policy-specific gap penalty.
      ...p, id: id + i, gapFactor: 1, wantsWalk: this.wantsWalk(id + i), arrival: p.arrival + offset,
    }));
    engine.crowd.push(...crowd);
  }
  createActor(person: Person) {
    const palette = ['#e7a57e', '#81a8bc', '#91ae86', '#bc9ec1', '#dbbe77', '#8faaa6'];
    const skin = ['#e5b994', '#b77e59', '#f0ccae', '#81543e'];
    const shirt = new THREE.MeshStandardMaterial({ color: palette[person.id % palette.length], roughness: .92 });
    const face = new THREE.MeshStandardMaterial({ color: skin[person.id % skin.length], roughness: 1 });
    const trousers = new THREE.MeshStandardMaterial({ color: '#465951', roughness: 1 });
    const group = new THREE.Group();
    const mesh = (geometry: THREE.BufferGeometry, material: THREE.MeshStandardMaterial, x: number, y: number, z: number) => {
      const part = new THREE.Mesh(geometry, material); part.position.set(x, y, z); part.castShadow = true; group.add(part); return part;
    };
    mesh(this.body, shirt, 0, .69, 0); mesh(this.head, face, .015, 1.12, 0);
    const legs = [-.095, .095].map(z => mesh(this.limb, trousers, 0, .22, z));
    const arms = [-.21, .21].map(z => mesh(this.arm, face, .015, .69, z));
    const rnd = random(person.id * 827 + this.seed);
    let x = -11.4 - rnd() * .5;
    const z = (rnd() - .5) * 5.5, size = .9 + rnd() * .16;
    if (this.engine.policy === 'stand') {
      const queue = this.engine.queues.find(q => q.some(p => p.id === person.id));
      const rank = queue?.findIndex(p => p.id === person.id) ?? 0;
      x = Math.min(x, START - .23 - rank * QUEUE_PITCH - .9);
    }
    group.position.set(x, .01, z); group.scale.setScalar(size); this.scene.add(group);
    const actor: Actor = { group, legs, arms, materials: [shirt, face, trousers], x, z,
      phase: person.phase, exitAt: null, lane: 0, size,
      entrySide: Math.sign(z) || 1, routeLane: null, routeSide: Math.sign(z) || 1, committed: false };
    this.actors.set(person.id, actor); return actor;
  }
  removeActor(id: number, actor: Actor) {
    this.scene.remove(actor.group); actor.materials.forEach(m => m.dispose()); this.actors.delete(id);
  }
  advance(dt: number) {
    const sim = this.engine;
    if (sim.crowd.length - sim.next < 12 && sim.waiting < 55) this.appendCrowd(sim);
    sim.tick(dt);
    for (const person of sim.queues.flat()) if (!this.actors.has(person.id)) this.createActor(person);
    const motion = moveEntrance(sim.policy, sim.queues, this.actors, dt);
    for (const { id, vx, vz } of motion) {
      const actor = this.actors.get(id)!;
      // The queue can continue beyond the edge of this small station cutaway.
      actor.group.visible = actor.x > -11.65;
      actor.group.position.set(actor.x, .01, actor.z);
      if (Math.hypot(vx, vz) > .08) actor.group.rotation.y = THREE.MathUtils.lerp(actor.group.rotation.y, -Math.atan2(vz, vx), .2);
      this.pose(actor, Math.hypot(vx, vz) * dt * 8, Math.hypot(vx, vz) > .08);
    }
    for (const rider of sim.lanes.flat()) {
      const actor = this.actors.get(rider.id) ?? this.createActor(rider);
      actor.lane = rider.lane; actor.group.visible = true;
      const u = Math.min(1, rider.y / sim.config.length);
      actor.x = START + (END - START) * u; actor.z = LANE[rider.lane];
      actor.group.position.set(actor.x, LOW + (HIGH - LOW) * u + .08, actor.z);
      actor.group.rotation.y *= .75;
      this.pose(actor, rider.relativeSpeed * dt * 9, rider.walking && rider.relativeSpeed > .02);
    }
    while (this.handledTrips < sim.trips.length) {
      const trip = sim.trips[this.handledTrips++];
      const actor = this.actors.get(trip.id);
      if (actor) { actor.exitAt = sim.time; actor.x = END; actor.group.position.y = HIGH + .08; }
    }
    for (const [id, actor] of this.actors) if (actor.exitAt !== null) {
      actor.x += dt * 1.25;
      actor.z += (Math.sin(id * 4.5) * .8 - actor.z) * dt * .65;
      actor.group.position.set(actor.x, HIGH + .08, actor.z); actor.group.rotation.y *= .8;
      this.pose(actor, dt * 9, true);
      const opacity = THREE.MathUtils.clamp((9.2 - actor.x) / .9, 0, 1);
      for (const mat of actor.materials) if (opacity < 1) { mat.transparent = true; mat.opacity = opacity; }
      if (actor.x > 9.25) this.removeActor(id, actor);
    }
    for (let i = 0; i < this.steps.length; i++) {
      const u = (i / this.steps.length + sim.time * sim.config.beltSpeed / sim.config.length) % 1;
      this.steps[i].position.set(START + (END - START) * u, LOW + (HIGH - LOW) * u, 0);
    }
  }
  pose(actor: Actor, delta: number, walking: boolean) {
    actor.phase += delta;
    const swing = walking ? Math.sin(actor.phase) * .5 : 0;
    actor.legs[0].rotation.z = swing; actor.legs[1].rotation.z = -swing;
    actor.arms[0].rotation.z = -swing * .7; actor.arms[1].rotation.z = swing * .7;
  }
  setOptions(options: SceneOptions) {
    const previous = this.options;
    const oldRate = previous.crowd;
    const changed = previous.policy !== options.policy || previous.crowd !== options.crowd
      || previous.walkers !== options.walkers || previous.pace !== options.pace;
    this.options = { ...options };
    const sim = this.engine; sim.config = { ...sim.config, ...this.config() }; sim.policy = options.policy;
    const queued = sim.queues.flat().sort((a, b) => a.arrival - b.arrival);
    for (const person of [...queued, ...sim.crowd.slice(sim.next)]) {
      person.wantsWalk = this.wantsWalk(person.id);
      person.speed = options.pace * (.75 + random(person.id + 639)() * .5);
    }
    const reroute = previous.policy !== options.policy || (options.policy === 'split' && previous.walkers !== options.walkers);
    if (reroute) {
      sim.queues = [[], []];
      // Preserve the people already nearest the mouth when changing the rule.
      if (options.policy === 'stand') queued.sort((a, b) => (this.actors.get(b.id)?.x ?? -100) - (this.actors.get(a.id)?.x ?? -100));
      for (const person of queued) {
        const lane = options.policy === 'split' ? (person.wantsWalk ? 1 : 0) : standingLane(sim.queues, this.actors.get(person.id)?.z ?? 0);
        sim.queues[lane].push(person);
        const actor = this.actors.get(person.id);
        if (actor) {
          actor.entrySide = Math.sign(actor.z) || actor.entrySide;
          actor.routeLane = null; actor.committed = false;
        }
      }
    }
    for (const rider of sim.lanes.flat()) {
      rider.walking = options.policy === 'split' && rider.lane === 1 && rider.wantsWalk;
      rider.speed = options.pace * (.75 + random(rider.id + 639)() * .5);
    }
    if (oldRate !== options.crowd) {
      let nextArrival = sim.time;
      for (const person of sim.crowd.slice(sim.next)) {
        nextArrival += -Math.log(Math.max(1e-8, 1 - random(person.id + 739)())) * 60 / options.crowd;
        person.arrival = nextArrival;
      }
    }
    if (changed) {
      this.metricsSince = sim.time;
      this.onCounts(this.getCounts());
    }
  }
  getCounts(): SceneCounts {
    return { waiting: this.engine.waiting, exited: this.engine.trips.length, time: this.engine.time, metricsSince: this.metricsSince,
      metrics: liveMetrics(this.engine.trips, this.engine.time, this.metricsSince) };
  }
  reset() {
    for (const [id, actor] of this.actors) this.removeActor(id, actor);
    this.seed++; this.engine = this.createEngine();
    for (let i = 0; i < 280; i++) this.advance(DT);
    this.onCounts(this.getCounts());
  }
  resize() {
    const canvas = this.renderer.domElement, parent = canvas.parentElement!;
    const w = parent.clientWidth, h = parent.clientHeight;
    this.renderer.setSize(w, h, false);
    const aspect = w / Math.max(1, h), width = Math.max(22, Math.min(27, 13.8 * aspect)), height = width / aspect;
    this.camera.left = -width / 2; this.camera.right = width / 2;
    this.camera.top = height / 2; this.camera.bottom = -height / 2;
    this.camera.updateProjectionMatrix();
  }
  animate = (now: number) => {
    if (this.disposed) return;
    const elapsed = this.last ? Math.min(.08, (now - this.last) / 1000) : 0; this.last = now;
    if (this.running && this.visible && !document.hidden) {
      this.accumulator += elapsed * 2.8;
      while (this.accumulator >= DT) { this.advance(DT); this.accumulator -= DT; }
    } else this.accumulator = 0;
    if (this.visible) this.renderer.render(this.scene, this.camera);
    if (now - this.lastUI > 250) {
      this.onCounts(this.getCounts()); this.lastUI = now;
    }
    this.frame = requestAnimationFrame(this.animate);
  };
  dispose() {
    this.disposed = true; cancelAnimationFrame(this.frame); this.observer.disconnect(); this.visibility.disconnect();
    for (const [id, actor] of this.actors) this.removeActor(id, actor);
    this.resources.forEach(r => r.dispose()); this.renderer.dispose(); this.renderer.forceContextLoss();
  }
}
