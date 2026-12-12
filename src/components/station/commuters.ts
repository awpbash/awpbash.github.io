import * as THREE from 'three';
import type { Policy } from '../../lib/escalator/model.ts';
import type { Commuter } from './commuter-model.ts';
import { StationFlow } from './commuter-model.ts';

const shirts = [0x223353, 0x3e6dc7, 0xebe9d8, 0x538d79, 0xf1b633, 0xd35557, 0x9ebad2, 0xfffdf8, 0x444b41];
const trousers = [0x243751, 0x263238, 0xb79d7a, 0x4b6381, 0x373242];
const complexions = [0xc68257, 0xf4be92, 0xb46c47, 0xe8a576, 0x814b35, 0xf0b88b];
const hair = [0x242122, 0x332622, 0x242122, 0x443029, 0x665143, 0x272324, 0x1b2024, 0xb2ada5];
const orange = 0xff4b00;

// Two draw calls for the whole crowd. A softened cube keeps the small
// silhouettes of shoes, jackets and backpacks distinct from faces and hands.
function shape(box: boolean) {
  const geometry = new THREE.SphereGeometry(.5, 8, 5, Math.PI / 8);
  if (box) {
    const v = geometry.getAttribute('position');
    const flat = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), .36) * .5;
    for (let i = 0; i < v.count; i++) {
      v.setXYZ(i, flat(v.getX(i) * 2), flat(v.getY(i) * 2), flat(v.getZ(i) * 2));
    }
    geometry.computeVertexNormals();
  }
  return geometry;
}

const shades = new Map<number, THREE.Color>();
function color(hex: number) {
  let c = shades.get(hex);
  if (!c) { c = new THREE.Color(hex); shades.set(hex, c); }
  return c;
}

export class Commuters {
  private readonly flow = new StationFlow();
  private readonly marker = new THREE.Vector3();
  private readonly root = new THREE.Matrix4();
  private readonly local = new THREE.Matrix4();
  private readonly scale = new THREE.Vector3();
  private readonly paint = new THREE.MeshStandardMaterial({ roughness: .79 });
  private readonly soft = new THREE.InstancedMesh(shape(true), this.paint, 64 * 28);
  private readonly round = new THREE.InstancedMesh(shape(false), this.paint, 64 * 16);

  constructor(scene: THREE.Scene) {
    for (const mesh of [this.soft, this.round]) {
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.setColorAt(0, color(orange));
      mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);
    }
    this.advance(0);
  }

  get waiting() { return this.flow.sim.waiting; }
  get exited() { return this.flow.exited; }
  get time() { return this.flow.sim.time; }
  get travel() { return this.time * this.flow.sim.config.beltSpeed / this.flow.sim.config.length; }
  get focus(): THREE.Vector3 | null {
    return this.flow.people.has(this.flow.featured) ? this.marker : null;
  }

  setPolicy(policy: Policy) { this.flow.setPolicy(policy); }

  private part(batch: THREE.InstancedMesh, hex: number, x: number, y: number, z: number,
    depth: number, height: number, width: number, tilt = 0) {
    this.local.makeRotationZ(tilt).scale(this.scale.set(depth, height, width)).setPosition(x, y, z);
    this.local.premultiply(this.root);
    batch.setMatrixAt(batch.count, this.local);
    batch.setColorAt(batch.count++, color(hex));
  }

  private limb(hex: number, x: number, y: number, x2: number, y2: number, z: number, diameter: number) {
    this.part(this.soft, hex, (x + x2) / 2, (y + y2) / 2, z,
      diameter, Math.hypot(x2 - x, y2 - y) + diameter * .38, diameter, Math.atan2(x2 - x, y - y2));
  }

  private draw(id: number, p: Commuter) {
    const featured = id === this.flow.featured;
    const shirt = featured ? orange : shirts[id % shirts.length];
    const pants = trousers[(id * 3 + 1) % trousers.length];
    const skin = complexions[(id * 5 + Math.floor(id / 7)) % complexions.length];
    const locks = hair[(id * 3) % hair.length];
    const longHair = id % 5 === 1 || id % 7 === 3;
    const bag = !featured && id % 3 === 0;
    const size = featured ? 1.045 : p.size;
    const x = this.flow.worldX(p);
    this.root.makeRotationY(p.yaw).scale(this.scale.setScalar(size)).setPosition(x, p.height, p.z);

    const bounce = .013 * p.stride * Math.cos(p.phase * 2);
    const hip = .47 - bounce;
    const shoulder = hip + .34;
    const head = hip + .502;
    this.part(this.soft, pants, 0, hip, 0, .17, .12, .23);
    this.part(this.soft, shirt, .008, hip + .2, 0, .196, .383, .27, -.043);
    this.part(this.round, skin, .02, head - .115, 0, .1, .117, .105);
    this.part(this.round, skin, .03, head, 0, .202, .232, .204);
    this.part(this.round, locks, .006, head + .068, 0, .25, .16, .234);
    this.part(this.round, locks, -.048, head, 0, .126, .19, .226);
    if (longHair) {
      this.part(this.soft, locks, -.081, head - .026, 0, .105, .259, .22, -.11);
    } else if (id % 6 === 0) {
      const hat = featured ? 0x28221e : 0xe8dfc7;
      this.part(this.round, hat, .015, head + .09, 0, .259, .129, .239);
      this.part(this.soft, hat, .122, head + .06, 0, .174, .028, .21, -.12);
    }
    if (bag) {
      this.part(this.soft, 0x26333c, -.14, hip + .218, 0, .137, .304, .216);
      this.part(this.soft, 0x3c4854, -.212, hip + .172, 0, .048, .126, .172);
    }

    for (let side = -1; side <= 1; side += 2) {
      // Solve the knee from the planted ankle and the hip. Only the foot
      // moving forwards lifts. The opposite arm swings with that foot.
      const phase = side === 1 ? p.phase : p.phase + Math.PI;
      const ankleX = -Math.cos(phase) * .156 * p.stride;
      const ankleY = .063 + Math.max(0, Math.sin(phase)) * p.stride * .078;
      const span = Math.hypot(ankleX, hip - ankleY);
      const bend = Math.sqrt(Math.max(0, .208 ** 2 - span ** 2 / 4)) / span;
      const kneeX = ankleX / 2 + bend * (hip - ankleY);
      const kneeY = (ankleY + hip) / 2 + bend * ankleX;
      const leg = side * .064;
      this.limb(pants, 0, hip, kneeX, kneeY, leg, .108);
      this.limb(pants, kneeX, kneeY, ankleX, ankleY, leg, .089);
      this.part(this.soft, id % 3 ? 0x252422 : 0xece9dc, ankleX + .032, ankleY - .025, leg, .17, .078, .099);

      const arm = side * .161;
      const swing = -ankleX * .53;
      const elbowY = shoulder - .163 + swing * swing * 3;
      const handX = swing * 2 + .039;
      const handY = elbowY - .143 + (swing + .039) ** 2 * 3;
      this.limb(shirt, .005, shoulder, swing, elbowY, arm, .088);
      this.limb(id % 4 === 1 ? shirt : skin, swing, elbowY, handX, handY, arm, .064);
      this.part(this.round, skin, handX, handY - .023, arm, .079, .094, .076);
      if (bag) this.part(this.soft, 0x26333c, .102, shoulder - .07, side * .101, .034, .199, .03, -.08);
    }
    if (featured) this.marker.set(x, p.height + (head + .23) * size, p.z);
  }

  advance(seconds: number) {
    this.flow.advance(seconds);
    this.soft.count = this.round.count = 0;
    for (const [id, actor] of this.flow.people) this.draw(id, actor);
    for (const mesh of [this.soft, this.round]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  dispose() {
    for (const mesh of [this.soft, this.round]) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.paint.dispose();
  }
}
