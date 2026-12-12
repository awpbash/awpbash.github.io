import * as THREE from "three";
import { buildStation } from "./architecture";
import { Commuters } from "./commuters";
import type { Policy } from "../../lib/escalator/model";

function makeTreads(scene: THREE.Scene) {
  const stair = new THREE.InstancedMesh(
    new THREE.BoxGeometry(.349, .225, 2.09),
    new THREE.MeshStandardMaterial({ color: 0x465257, roughness: .53, metalness: .15 }), 25
  );
  stair.receiveShadow = true;
  const nosing = new THREE.InstancedMesh(
    new THREE.BoxGeometry(.04, .01, 2.06),
    new THREE.MeshStandardMaterial({ color: 0xffcd41 }), 25
  );
  const matrix = new THREE.Matrix4();
  scene.add(stair, nosing);
  return (travel: number) => {
    for (let i = 0; i < stair.count; i++) {
      const u = (i / stair.count + travel) % 1;
      const x = -3.85 + 8.65 * u, y = .12 + 5.02 * u;
      stair.setMatrixAt(i, matrix.makeTranslation(x, y - .1125, 0));
      nosing.setMatrixAt(i, matrix.makeTranslation(x - .15, y, 0));
    }
    stair.instanceMatrix.needsUpdate = nosing.instanceMatrix.needsUpdate = true;
  };
}

function lightModel(scene: THREE.Scene, shadowSize: number) {
  const key = new THREE.DirectionalLight(0xfff6e4, 2.25);
  key.position.set(-5, 16, 7);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left:-14, right:14, top:14, bottom:-14, near:.3, far:44 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.normalBias = .018;
  key.shadow.bias = -.0002;
  key.shadow.radius = 2;
  const rim = new THREE.DirectionalLight(0xe0f7ff, 1.25);
  rim.position.set(4, 8, -8);
  scene.add(key, rim, new THREE.HemisphereLight(0xfffcf4, 0xe5dbc9, 1.72));
  // Feather the model's footprint into the unprinted paper around the canvas.
  const paper = document.createElement("canvas");
  paper.width = 640; paper.height = 256;
  const ctx = paper.getContext("2d")!;
  ctx.fillStyle = "#17130e";
  ctx.filter = "blur(18px)";
  ctx.fillRect(56, 60, 533, 148);
  ctx.filter = "blur(6px)";
  ctx.fillRect(43, 49, 540, 149);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(25.6, 12),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paper), transparent:true, opacity:.47, depthWrite:false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(-.5, -1.01, .15);
  scene.add(shadow);
}

export class StationScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-13, 13, 8, -8, .1, 90);
  private readonly focus = new THREE.Vector3();
  private readonly crowd: Commuters;
  private readonly setNotice: (policy: Policy) => void;
  private readonly moveSteps: (travel: number) => void;
  private aspect = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    lightModel(this.scene, canvas.clientWidth < 600 ? 1024 : 1536);
    this.setNotice = buildStation(this.scene);
    this.moveSteps = makeTreads(this.scene);
    this.crowd = new Commuters(this.scene);
  }

  setPolicy(policy: Policy) {
    this.crowd.setPolicy(policy);
    this.setNotice(policy);
  }

  resize(w: number, h: number) {
    if (w <= 0 || h <= 0) return;
    this.aspect = w / h;
    this.renderer.setSize(w, h, false);
  }

  draw(seconds: number, yaw: number) {
    const camera = this.camera;
    const halfWidth = Math.max(12.55, this.aspect * (6.45 + Math.abs(yaw) * 3.55));
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfWidth / this.aspect;
    camera.bottom = -camera.top;
    camera.position.set(-.75 + Math.sin(yaw) * 33, 20, Math.cos(yaw) * 33);
    camera.lookAt(-.75, 3.45, 0);
    camera.updateProjectionMatrix();
    if (seconds > 0) this.crowd.advance(seconds);
    this.moveSteps(this.crowd.travel);
    this.renderer.render(this.scene, camera);
    const head = this.crowd.focus;
    return { waiting:this.crowd.waiting, marker:head ? this.focus.copy(head).project(camera) : null };
  }

  dispose() {
    this.crowd.dispose();
    this.scene.traverse(object => {
      if (object instanceof THREE.DirectionalLight) object.shadow.dispose();
      if (!(object instanceof THREE.Mesh)) return;
      if (object instanceof THREE.InstancedMesh) object.dispose();
      object.geometry.dispose();
      object.material.map?.dispose();
      object.material.dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
