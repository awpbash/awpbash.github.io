import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Policy = 'split' | 'stand';
type Finish = 'paint' | 'steel' | 'glass' | 'leaves';
type Point = [number, number, number];

const bone = '#f7f4e9', stone = '#c6c6bd', shadow = '#858e8d';
const ink = '#171d22', iron = '#354149', silver = '#a6b4b4';
const orange = '#ff520a', yellow = '#ffbf19', aqua = '#6ac8cb';

/** Bake the small model parts into a single draw per finish. Only the signs
 * need UVs. Their faces are unlit so lettering survives a small viewport. */
function model(scene: THREE.Scene) {
  const batches: Record<Finish, THREE.BufferGeometry[]> = { paint: [], steel: [], glass: [], leaves: [] };
  function place(shape: THREE.BufferGeometry, color: string, finish: Finish, x: number, y: number, z: number) {
    const part = shape.index ? shape.toNonIndexed() : shape;
    part.deleteAttribute('uv');
    part.translate(x, y, z);
    const tint = new THREE.Color(color);
    const rgb = new Float32Array(part.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    part.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    batches[finish].push(part);
  }
  function box(color: string, x: number, y: number, z: number, w: number, h: number, d: number,
               radius = 0, finish: Finish = 'paint', incline = 0) {
    const part = radius ? new RoundedBoxGeometry(w, h, d, radius > .15 ? 3 : 1, radius)
      : new THREE.BoxGeometry(w, h, d);
    if (incline) part.rotateZ(incline);
    place(part, color, finish, x, y, z);
  }
  function pipe(color: string, radius: number, points: Point[], finish: Finish = 'steel') {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    place(new THREE.TubeGeometry(path, points.length === 2 ? 1 : points.length * 4, radius, 8),
      color, finish, 0, 0, 0);
  }
  function display(x: number, y: number, z: number, w: number, h: number, tilt = 0) {
    const surface = document.createElement('canvas');
    surface.width = 1024;
    surface.height = Math.round(1024 * h / w);
    const ctx = surface.getContext('2d')!;
    const map = new THREE.CanvasTexture(surface);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    face.position.set(x, y, z);
    face.rotation.z = tilt;
    scene.add(face);
    return (draw: (ctx: CanvasRenderingContext2D, height: number) => void) => {
      ctx.fillStyle = '#101618';
      ctx.fillRect(0, 0, 1024, surface.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      draw(ctx, surface.height);
      map.needsUpdate = true;
    };
  }
  function finish() {
    const settings: Record<Finish, THREE.MeshStandardMaterialParameters> = {
      paint: { roughness: .65 },
      steel: { roughness: .31, metalness: .32 },
      glass: { transparent: true, opacity: .37, depthWrite: false, roughness: .14, side: THREE.DoubleSide },
      leaves: { side: THREE.DoubleSide, roughness: .83 },
    };
    for (const type of Object.keys(batches) as Finish[]) {
      const mesh = new THREE.Mesh(mergeGeometries(batches[type]),
        new THREE.MeshStandardMaterial({ vertexColors: true, ...settings[type] }));
      mesh.name = 'station-' + type;
      mesh.receiveShadow = mesh.castShadow = type !== 'glass';
      if (type === 'glass') mesh.material.forceSinglePass = true;
      scene.add(mesh);
    }
  }
  return { place, box, pipe, display, finish };
}

type Model = ReturnType<typeof model>;

function concourse({ box, display }: Model) {
  // Exposed layers around the section cut. The upper platform is a separate slab.
  box(iron, -.85, -.895, 0, 21.38, .21, 7.1, .09);
  box(stone, -.85, -.6, 0, 21.72, .48, 7.4, .095);
  box(orange, -.85, -.39, 0, 21.73, .106, 7.41, .045);
  box(bone, -.85, -.205, 0, 21.72, .277, 7.4, .055);
  box(iron, 7.4, 4.67, 0, 5.16, .23, 6.64, .045, 'steel');
  box(bone, 7.4, 4.9, 0, 5.2, .28, 6.8, .06);
  box(orange, 7.4, 4.82, 0, 5.21, .11, 6.81, .03);
  for (let x = -10.58; x < 10; x += 1.12) box(shadow, x, -.6, 3.704, .017, .334, .009);

  // Fine grout breaks up the podium and gives scale to the commuters.
  function tiles(x: number, y: number, w: number, d: number, cols: number, rows: number) {
    box('#aaaead', x, y - .048, 0, w, .06, d);
    const tints = ['#ebe9e0', '#e2e1da', '#f0eee4', '#e5e5df', '#e8e8e4'];
    const dx = w / cols, dz = d / rows;
    for (let i = 0; i < cols; ++i) for (let j = 0; j < rows; ++j) {
      const tint = tints[(i * 3 + j + i * j * 2) % tints.length];
      box(tint, x + dx * (i + .5) - w / 2, y - .017, dz * (j + .5) - d / 2, dx - .021, .034, dz - .021);
    }
  }
  tiles(-.85, 0, 21.64, 7.32, 24, 8);
  tiles(7.4, 5.1, 5.14, 6.72, 6, 8);
  for (const [x, y, len] of [[-8.48, 0, 6.29], [7.7, 5.1, 4.52]]) {
    box(yellow, x, y + .009, 0, len, .018, .275);
    for (let z = -.09; z < .12; z += .09) box('#f8d165', x, y + .022, z, len, .013, .028);
  }
  for (const [x, y] of [[-5.23, 0], [5.47, 5.1]]) {
    box(yellow, x, y + .01, 0, .38, .019, 2.16);
    for (let i = -10; i <= 10; i++) box('#df9200', x, y + .021, i * .1, .31, .01, .04);
  }

  // Platform wall, orange enamel frieze and illuminated line identifiers.
  box('#a1aaa9', -7.68, 1.52, -3.56, 8.02, 3.08, .35, .05, 'steel');
  for (let i = 0; i < 10; ++i) {
    box(bone, -11.28 + i * .8, 1.52, -3.335, .782, 2.94, .12, .017);
  }
  box(iron, -7.68, .137, -3.24, 8.01, .273, .12);
  box(orange, -7.68, 1.06, -3.25, 8.01, .41, .094);
  box(stone, -7.68, 3.1, -3.56, 8.08, .26, .87, .07);
  box('#ffffff', -7.68, 2.965, -3.21, 7.9, .065, .12);
  box(ink, -7.68, 2.07, -3.177, 7.67, 1.35, .22, .066);
  display(-7.68, 2.07, -3.061, 7.58, 1.25)((ctx, h) => {
    for (const [i, code] of ['NS25', 'EW13'].entries()) {
      ctx.fillStyle = i ? '#008452' : '#df1e31';
      ctx.beginPath();
      ctx.roundRect(19 + i * 208, (h - 104) / 2, 207, 104, i ? [0, 30, 30, 0] : [30, 0, 0, 30]);
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.font = 'bold 68px Arial, sans-serif';
      ctx.fillText(code, 122 + i * 208, h / 2 + 5, 188);
    }
    ctx.font = 'bold 123px Arial, sans-serif';
    ctx.fillText('City Hall', 721, h / 2 + 6, 520);
  });
}

function escalator({ box, pipe, display }: Model) {
  const bottom = -3.85, top = 4.8, low = .12, high = 5.14;
  const angle = Math.atan2(high - low, top - bottom), length = Math.hypot(high - low, top - bottom);
  const x = (top + bottom) / 2, y = (low + high) / 2;
  box(iron, x, y - .66, 0, length, .72, 2.59, .07, 'steel', angle);
  for (const direction of [-1, 1]) {
    const z = direction * 1.166;
    // Stainless skirts, segmented glass infill and a continuous rubber return.
    box(silver, x, y - .48, z, length + .18, .975, .29, .04, 'steel', angle);
    box(bone, x, y - .8, z * 1.13, length - .02, .085, .04, 0, 'steel', angle);
    box(iron, x, y + .09, z, length + .12, .13, .205, .02, 'paint', angle);
    box(aqua, x, y + .417, z, length + .26, .54, .055, 0, 'glass', angle);
    for (let i = 1; i < 6; ++i) {
      box('#cedad5', bottom + (top - bottom) * i / 6, low + (high - low) * i / 6 + .41, z, .02, .555, .066);
    }
    for (const [ax, ay, end] of [[bottom, low, -1], [top, high, 1]]) {
      box(silver, ax + .36 * end, ay + .008, z, .91, .24, .27, .078, 'steel');
      box(aqua, ax + .29 * end, ay + .4, z, .79, .61, .052, .023, 'glass');
      box(ink, ax + .76 * end, ay + .046, z, .19, .18, .2, .03);
    }
    pipe(ink, .072, [
      [bottom - .73, low + .05, z], [bottom - .91, low + .29, z],
      [bottom - .9, low + .56, z], [bottom - .68, low + .74, z],
      [bottom - .11, low + .75, z], [bottom + .2, low + .843, z],
      [top - .24, high + .61, z], [top + .08, high + .73, z],
      [top + .57, high + .74, z], [top + .8, high + .54, z],
      [top + .8, high + .27, z], [top + .66, high + .08, z],
    ], 'paint');
  }
  for (const [ax, ay] of [[bottom - .434, .018], [top + .31, 5.12]]) {
    box(silver, ax, ay, 0, .87, .035, 2.1, 0, 'steel');
    for (let i = -10; i <= 10; i++) box(shadow, ax, ay + .021, i * .098, .86, .01, .023);
  }
  // This face remains in the same place as the people change lanes.
  box(ink, x + .35, y - .275, 1.331, 6.1, .66, .073, .03, 'paint', angle);
  const setNotice = display(x + .35, y - .275, 1.37, 6.04, .615, angle);
  return (policy: Policy) => setNotice((ctx, h) => {
    ctx.font = 'bold 80px Arial, sans-serif';
    ctx.fillStyle = '#ffb123';
    ctx.fillText('»', 65, h / 2);
    ctx.fillText('»', 959, h / 2);
    ctx.fillStyle = '#fff9db';
    ctx.fillText(policy === 'stand' ? 'Stand on both sides' : 'Stand left, walk right', 512, h / 2 + 5, 801);
  });
}

function upperDeck({ box, pipe, display }: Model) {
  for (const d of [-1, 1]) {
    const z = d * 3.23;
    box(iron, 7.42, 5.165, z, 5.04, .125, .13, .022);
    box(aqua, 7.45, 5.51, z, 4.85, .565, .036, 0, 'glass');
    pipe(silver, .049, [[4.92, 5.83, z], [9.95, 5.83, z]]);
    for (let k = 0; k <= 5; k++) box(silver, 4.974 + k * .98, 5.507, z, .06, .628, .068, 0, 'steel');
    box(aqua, 4.924, 5.5, d * 2.24, .046, .63, 1.94, 0, 'glass');
    pipe(silver, .045, [[4.92, 5.83, d * 1.25], [4.92, 5.83, z]]);
    box(silver, 4.924, 5.474, d * 1.28, .09, .723, .09, 0, 'steel');
    // Tap-in stands leave an open path through the middle of the platform.
    box(silver, 8.26, 5.487, d * 1.35, 1.61, .774, .431, .13, 'steel');
    box(ink, 8.26, 5.844, d * 1.35, 1.58, .137, .431, .059);
    box('#23ddb2', 7.73, 5.917, d * 1.35, .27, .016, .30);
    box('#114653', 7.73, 5.928, d * 1.35, .201, .009, .23);
    box(yellow, 8.67, 5.917, d * 1.35, .23, .016, .28);
  }
  for (const x of [5.36, 8.94]) box(iron, x, 6.38, -2.85, .11, 2.56, .15, 0, 'steel');
  box(ink, 7.15, 7.169, -2.83, 4.15, 1.13, .27, .065);
  display(7.15, 7.169, -2.688, 4.045, 1.03)((ctx, h) => {
    ctx.fillStyle = '#ffca23';
    ctx.font = 'bold 203px Arial, sans-serif';
    ctx.fillText('Exit', 237, h / 2 + 8);
    ctx.fillRect(487, 33, 190, h - 66);
    ctx.fillStyle = '#13191e';
    ctx.font = 'bold 182px Arial, sans-serif';
    ctx.fillText('A', 582, h / 2 + 10);
    ctx.strokeStyle = '#ffca23';
    ctx.lineWidth = 33;
    ctx.beginPath();
    ctx.moveTo(735, h / 2); ctx.lineTo(959, h / 2);
    ctx.moveTo(872, h / 2 - 83); ctx.lineTo(955, h / 2); ctx.lineTo(872, h / 2 + 83);
    ctx.stroke();
  });
}

/** A short cross section through the tracks. The rounded cab faces the viewer. */
function train({ box, pipe, display }: Model) {
  const x = 7.22;
  for (const side of [-1, 1]) {
    const col = x + side * 2.07;
    for (const z of [-2.77, .14, 2.74]) {
      box(stone, col, 2.27, z, .496, 4.56, .541, .055);
      box(iron, col, .26, z, .552, .52, .604, .032);
      box(orange, col, 1.023, z, .51, .27, .558);
    }
    box(stone, col, 4.269, 0, .613, .58, 6.44, .063);
    box(silver, x + side * .707, .103, .15, .093, .135, 6.94, 0, 'steel');
    pipe(iron, .12, [[col, 4.2, -2.5], [col, 4.2, 2.49]]);
  }
  box(iron, x, 4.33, 2.89, 4.7, .49, .46, .06);
  box('#feeabb', x, 4.086, 2.89, 3.68, .042, .16);
  for (let i = 0; i < 17; i++) box(iron, x, .045, -3.21 + i * .422, 2.22, .072, .25);
  box('#171b20', x, .456, -.221, 2.266, .563, 6.097, .1);
  box('#e7ede8', x, 1.838, -.185, 2.916, 2.61, 6.727, .37);
  box('#d73328', x, 1.215, -.124, 2.966, .378, 6.72, .173);
  box(ink, x, 2.237, -.09, 2.982, 1.513, 6.748, .369);
  box('#183643', x, 2.198, 3.28, 2.331, .882, .053, .024, 'steel');
  box('#fcfaef', x, 3.05, -.2, 2.57, .236, 5.268, .1);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      box('#1c3942', x + side * 1.5, 2.166, i * 1.729 - 2.0, .04, .829, 1.112);
    }
    box(ink, x + side * .993, .978, 3.163, .608, .328, .235, .108);
    box('#fff6bd', x + side * .993, .989, 3.283, .365, .171, .052, .02);
    box(iron, x + .17 * side, .47, 2.9, .233, .302, .932, .06);
    pipe(ink, .022, [[x + side * .546, 1.775, 3.326], [x + side * .9, 2.248, 3.326]]);
  }
  display(x, 2.812, 3.287, 1.88, .305)((ctx, h) => {
    ctx.font = 'bold 137px monospace';
    ctx.fillStyle = '#ffc552';
    ctx.fillText('Marina Bay', 512, h / 2 + 7);
  });
}

/** Each frond bends down toward its tip and folds around the midrib. */
function plants({ box, place, pipe }: Model) {
  const colours = ['#295741', '#528048', '#688d38', '#358363', '#86af52', '#32633e'];
  function plant(x: number, y: number, z: number, height: number, spread: number, palm = false) {
    if (palm) {
      pipe('#927153', .104, [[x, y, z], [x - .12, y + height * .39, z], [x, y + height, z]], 'paint');
    }
    const count = palm ? 15 : 10;
    for (let n = 0; n < count; ++n) {
      const angle = 2.4 * n + x + z, ratio = n / count;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const vertices: number[] = [];
      const rise = palm ? .56 + ratio : height;
      const width = spread * (palm ? .085 : .19);
      for (let step = 0; step <= 7; ++step) {
        const t = step / 7;
        const distance = spread * t * (1.1 - ratio * .69);
        const level = y + (palm ? height : 0) + rise * (t * 1.55 - t * t * (1.45 - ratio * .91));
        const w = width * Math.sin(Math.PI * t);
        for (const s of [-1, 0, 1]) {
          vertices.push(x + dx * distance - dz * s * w, level - Math.abs(s) * w * .47,
            z + dz * distance + dx * s * w);
        }
      }
      const indices: number[] = [];
      for (let i = 0; i < 21; i += 3) {
        indices.push(i, i + 3, i + 1, i + 1, i + 3, i + 4,
          i + 1, i + 4, i + 2, i + 2, i + 4, i + 5);
      }
      const frond = new THREE.BufferGeometry();
      frond.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      frond.setIndex(indices);
      frond.computeVertexNormals();
      place(frond, colours[(n * 5 + Math.floor(Math.abs(x * 8))) % colours.length], 'leaves', 0, 0, 0);
    }
  }
  function bed(x: number, y: number, z: number, length: number, depth: number, h: number) {
    box(bone, x, y + h / 2, z, length, h, depth, .105);
    box('#695335', x, y + h, z, length - .16, .02, depth - .16, .01);
    for (let at = 0; at < Math.ceil(length / .55); at++) {
      plant(x - length * .5 + .31 + at * .52, y + h, z + Math.sin(at * 7) * .12,
        .51 + Math.cos(at * 1.42) * .2, .45 + .1 * (at % 3));
    }
  }
  bed(.55, 0, 2.56, 7.77, 1.48, .55);
  bed(.68, 0, -2.63, 7.94, 1.38, .58);
  plant(-2.55, .57, -2.71, 3.35, 1.39, true);
  plant(-.96, .57, -2.46, 2.3, 1.23, true);
  bed(7.675, 5.1, -2.3, 4.01, 1, .52);
  plant(9.51, 5.61, -2.24, 1.92, 1.22, true);
  bed(-10.21, 0, 3.21, 2.7, .74, .45);
}

export function buildStation(scene: THREE.Scene): (policy: Policy) => void {
  const kit = model(scene);
  concourse(kit);
  upperDeck(kit);
  train(kit);
  plants(kit);
  const setPolicy = escalator(kit);
  kit.finish();
  setPolicy('split');
  return setPolicy;
}
