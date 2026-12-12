import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const graphite = 0x252c33, silver = 0xa2acaf, chalk = 0xfffef5;
const red = 0xe32415, orange = 0xff6011, green = 0x00885d;

// Combine the immobile parts of each assembly. The rotors remain independently animated.
function assembly(parent: THREE.Object3D) {
  const parts: THREE.BufferGeometry[] = [];
  function add(geo: THREE.BufferGeometry, hex: number, x: number, y: number, z: number) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.translate(x, y, z);
    const c = new THREE.Color(hex), rgb = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    parts.push(g);
  }
  function box(hex: number, x: number, y: number, z: number, w: number, h: number, d: number, r = 0, yaw = 0) {
    add((r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)).rotateY(yaw),
      hex, x, y, z);
  }
  function disk(hex: number, x: number, y: number, z: number, r: number, h: number, front = false) {
    add(new THREE.CylinderGeometry(r, r, h, 32).rotateX(front ? Math.PI / 2 : 0), hex, x, y, z);
  }
  function finish() {
    const mesh = new THREE.Mesh(mergeGeometries(parts),
      new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.46, metalness:.13 }));
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  }
  return { add, box, disk, finish };
}

const home = new THREE.Vector3(-3.1, 1.35, 1.18);
const stops = [[-4.11, 3.1], [-2, 4.53], [.02, 1.85], [2.03, 3.87], [4.12, 2.36]];

function inspectionRig(scene: THREE.Scene) {
  const { box, disk, finish } = assembly(scene);
  box(graphite, 0, -.41, 0, 12.15, .19, 5.15, .08);
  box(0xd7d6ce, 0, -.235, 0, 12.55, .27, 5.51, .097);
  box(orange, 0, -.13, 0, 12.56, .057, 5.52, .021);
  box(0xe7e5db, 0, -.045, 0, 12.55, .112, 5.51, .033);
  for (let i = -5; i <= 5; i++) box(0xbebeb6, i, .014, 0, .016, .005, 5.43);
  for (let i = -2; i <= 2; i++) box(0xbebeb6, 0, .013, i, 12.47, .005, .016);
  // Landing pad and measuring marks along the front of the plinth.
  disk(graphite, home.x, .042, home.z, 1.19, .052);
  disk(orange, home.x, .075, home.z, 1.1, .018);
  disk(0x424a4b, home.x, .087, home.z, .99, .016);
  for (const dx of [-.32, .32]) box(chalk, home.x + dx, .1, home.z, .17, .012, 1.11);
  box(chalk, home.x, .1, home.z, .67, .012, .154);
  for (let i = -20; i <= 20; ++i) box(graphite, i * .279, .018, 2.5, .03, .006, i % 4 ? .102 : .24);
  const z = -1.45;
  for (const x of [-5.42, 5.42]) {
    box(graphite, x, .137, -.14, .305, .258, 4.206, .047);
    for (const f of [-2.13, 1.74]) {
      box(silver, x, .156, f, .466, .303, .452, .063);
      disk(graphite, x, .32, f, .092, .036);
    }
    box(graphite, x, 2.9, z, .197, 5.52, .197, .031);
    for (const y of [.42, 5.58]) {
      box(silver, x, y, z, .353, .335, .353, .035);
      disk(graphite, x, y, z + .189, .073, .039, true);
    }
    for (const y of [.87, 1.2, 5.04]) box(orange, x, y, z, .213, .165, .213);
  }
  for (const y of [.42, 5.58]) {
    box(graphite, 0, y, z, 10.78, .242, .24, .027);
    box(silver, 0, y, z + .123, 10.47, .019, .01);
  }
  const balls = stops.map(([x,y]) => {
    box(0x6e7572, x, (5.47 + y) / 2, z, .024, 5.47 - y, .024);
    box(chalk, x, 5.58, z, .23, .299, .289, .034);
    disk(silver, x, y + .332, z, .071, .105);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.313, 24, 16),
      new THREE.MeshStandardMaterial({ color:orange, roughness:.375 }));
    ball.castShadow = true;
    ball.position.set(x, y, z);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(.46,.037,8,36),
      new THREE.MeshBasicMaterial({ color:green }));
    halo.position.copy(ball.position);
    scene.add(ball, halo);
    return { ball, halo };
  });
  finish();
  return balls;
}

function quadcopter(scene: THREE.Scene) {
  const drone = new THREE.Group();
  scene.add(drone);
  const { box, disk, add, finish } = assembly(drone);
  box(graphite, 0, -.041, 0, .89, .41, 1.42, .165);
  box(red, 0, .132, 0, .935, .339, 1.49, .145);
  for (const x of [-.181, .181]) box(chalk, x, .304, 0, .093, .012, 1.177);
  box(graphite, 0, .044, .71, .677, .289, .179, .068);
  disk(silver, 0, .029, .8, .132, .081, true);
  disk(0x14191c, 0, .029, .845, .092, .027, true);
  disk(0x9ebff9, .028, .064, .861, .028, .01, true);
  const rotors: THREE.Mesh[] = [];
  const blade = new THREE.CapsuleGeometry(.07, .912, 3, 8).rotateZ(Math.PI / 2).scale(1, .32, 1);
  const paint = new THREE.MeshStandardMaterial({ color:0x171b20, roughness:.42 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const x = a * .96, z = b * .895;
    box(0xa31c12, x * .53, -.04, z * .53, 1.31, .142, .178, .048, -a * b * .751);
    disk(graphite, x, -.069, z, .152, .446);
    disk(red, x, .052, z, .163, .263);
    disk(silver, x, .195, z, .108, .118);
    disk(graphite, x, .293, z, .079, .059);
    add(new THREE.TorusGeometry(.61, .047, 8, 40).rotateX(Math.PI / 2), red, x, .202, z);
    for (const angle of [0, Math.PI * .6667, Math.PI * 1.3333]) {
      const rib = new THREE.BoxGeometry(.61,.047,.071).rotateZ(.274).rotateY(angle);
      add(rib, red, x + Math.cos(angle)*.306, .106, z - Math.sin(angle)*.306);
    }
    const rotor = new THREE.Mesh(blade, paint);
    rotor.position.set(x,.256,z);
    rotors.push(rotor);
    drone.add(rotor);
  }
  finish();
  return { drone, rotors };
}

export function buildRoute(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const camera = new THREE.OrthographicCamera(-7.62, 7.62, 4.916, -4.916, .1, 70);
  camera.position.set(8, 12, 22);
  camera.lookAt(0, 2.47, 0);
  const scene = new THREE.Scene();
  const light = new THREE.DirectionalLight(0xfff9ec, 2.4);
  light.position.set(-2, 18, 4);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left:-9, right:9, top:9, bottom:-9, far:40 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.mapSize.set(1024,1024);
  light.shadow.normalBias = .015;
  light.shadow.bias = -.0003;
  const rim = new THREE.DirectionalLight(0xe4f7ff, 1.12);
  rim.position.set(6,7,-4);
  scene.add(light, rim, new THREE.HemisphereLight(0xfffdf6, 0xebe4d9, 1.82));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 14),
    new THREE.ShadowMaterial({color:0x18160e, opacity:.17}));
  floor.receiveShadow = true;
  floor.position.y = -.51;
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const balls = inspectionRig(scene);
  const { drone, rotors } = quadcopter(scene);
  const waypoints = [home, ...stops.map(([x, y]) => new THREE.Vector3(x, y, .93)), home];
  const leg = 1.11, duration = leg * (waypoints.length - 1);
  let width = 0, height = 0;
  return {
    duration,
    draw(time: number, quiet: boolean) {
      if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        renderer.setSize(width, height, false);
      }
      // Pause briefly at each target. A visible lateral offset keeps its ball in view.
      const i = Math.min(waypoints.length - 2, Math.floor(time / leg));
      const fraction = time / leg - i;
      const u = Math.min(1, fraction / (i === stops.length ? 1 : .71));
      const visits = Math.min(stops.length, i + Number(u >= 1));
      const from = waypoints[i], to = waypoints[i+1];
      const bank = quiet ? 0 : Math.sin(u * 2 * Math.PI);
      const arc = quiet ? 0 : Math.sin(u * Math.PI);
      drone.position.lerpVectors(from, to, quiet ? Number(u === 1) : u * u * (3 - 2*u));
      drone.position.y += arc * (i === stops.length ? 2.34 : .32);
      drone.rotation.set(.066 + .102 * bank, -.265 + .1 * arc, -Math.sign(to.x-from.x) * bank * .243);
      rotors.forEach((rotor, k) => {
        rotor.rotation.y = k * 2.1 + (quiet ? 0 : time * (k === 0 || k === 3 ? -47 : 47));
      });
      balls.forEach(({ball, halo}, k) => {
        ball.material.color.setHex(k < visits ? green : orange);
        halo.visible = k === visits - 1;
        halo.scale.setScalar(1 + (quiet || !halo.visible || k !== i ? 0 : (1 - fraction) * 1.85));
      });
      renderer.render(scene, camera);
      return visits;
    },
    dispose() {
      light.shadow.dispose();
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
