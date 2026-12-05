import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const COLORS = {
  red: 0xff4747, blue: 0x2f7dff, green: 0x2ecc5b, yellow: 0xffc21f, purple: 0x9d5cff, orange: 0xff8a1f,
};

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);
document.body.appendChild(renderer.domElement);

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.05, ...opts });
}
const glass = () => mat(0x35557f, { roughness: 0.08, metalness: 0.35 });
const white = () => mat(0xffffff, { roughness: 0.5 });
const dark = () => mat(0x2a2f3a, { roughness: 0.7 });

function lighten(hex, amt) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color(0xffffff), amt);
  return c;
}

function rbox(w, h, d, r, material, segs = 4) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, segs, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), material);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function arrowShape(s) {
  const sh = new THREE.Shape();
  sh.moveTo(0, -1.25 * s);
  sh.lineTo(1.05 * s, -0.1 * s);
  sh.lineTo(0.4 * s, -0.1 * s);
  sh.lineTo(0.4 * s, 1.1 * s);
  sh.lineTo(-0.4 * s, 1.1 * s);
  sh.lineTo(-0.4 * s, -0.1 * s);
  sh.lineTo(-1.05 * s, -0.1 * s);
  sh.closePath();
  return sh;
}

// Veicolo con il muso verso -Z (verso l'alto dello schermo).
function vehicle(colorName, len, withArrow = true) {
  const color = COLORS[colorName];
  const g = new THREE.Group();
  const W = 0.76;
  const L = len - 0.2;
  const bodyMat = mat(color, { roughness: 0.32 });
  const roofMat = mat(lighten(color, 0.12), { roughness: 0.3 });
  const darkBody = mat(new THREE.Color(color).multiplyScalar(0.62), { roughness: 0.5 });
  const H0 = 0.1; // altezza da terra
  // gonna scura e paraurti
  const skirt = rbox(W - 0.02, 0.14, L - 0.02, 0.06, darkBody);
  skirt.position.y = H0 + 0.07; g.add(skirt);
  // carrozzeria bassa
  const low = rbox(W, 0.26, L, 0.09, bodyMat);
  low.position.y = H0 + 0.2; g.add(low);
  // fascia vetri
  const band = rbox(W - 0.02, 0.2, L - 0.06, 0.07, glass());
  band.position.y = H0 + 0.42; g.add(band);
  // montanti tra i finestrini
  const nPill = Math.max(1, Math.round(L / 0.45));
  for (let i = 1; i < nPill; i++) {
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.19, 0.06), bodyMat);
      p.position.set(side * (W / 2 - 0.005), H0 + 0.42, -L / 2 + 0.25 + (i * (L - 0.5)) / nPill);
      g.add(p);
    }
  }
  // tetto
  // tetto più corto davanti e dietro: si vedono parabrezza e lunotto dall'alto
  const roofL = L - 0.5;
  const roof = rbox(W, 0.1, roofL, 0.05, roofMat);
  roof.position.set(0, H0 + 0.55, 0.04); g.add(roof);
  const front = rbox(W - 0.04, 0.08, 0.3, 0.05, mat(0x6fa8e8, { roughness: 0.05, metalness: 0.3 }));
  front.position.set(0, H0 + 0.53, -L / 2 + 0.16); front.rotation.x = -0.25; g.add(front);
  const rear = rbox(W - 0.08, 0.08, 0.18, 0.04, mat(0x6fa8e8, { roughness: 0.05, metalness: 0.3 }));
  rear.position.set(0, H0 + 0.52, L / 2 - 0.1); g.add(rear);
  // parabrezza grande sul muso
  const ws = rbox(W - 0.1, 0.26, 0.04, 0.03, glass());
  ws.position.set(0, H0 + 0.37, -L / 2 - 0.005); g.add(ws);
  // fari e fanali
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.03), mat(0xfff6c8, { emissive: 0xfff0a0, emissiveIntensity: 0.6 }));
    hl.position.set(side * 0.25, H0 + 0.16, -L / 2 - 0.01); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.03), mat(0xff3030, { emissive: 0xff2020, emissiveIntensity: 0.4 }));
    tl.position.set(side * 0.27, H0 + 0.2, L / 2 + 0.01); g.add(tl);
    // specchietti
    const mir = rbox(0.06, 0.08, 0.05, 0.02, darkBody);
    mir.position.set(side * (W / 2 + 0.03), H0 + 0.42, -L / 2 + 0.12); g.add(mir);
  }
  // ruote
  const wheelGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.08, 18);
  const wheelMat = dark();
  const axles = len >= 3 ? [-L / 2 + 0.38, L / 2 - 0.55, L / 2 - 0.3] : [-L / 2 + 0.3, L / 2 - 0.3];
  for (const z of axles) for (const side of [-1, 1]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2; w.position.set(side * (W / 2 - 0.02), 0.12, z); w.castShadow = true; g.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.09, 12), mat(0xd8dde6, { metalness: 0.6, roughness: 0.3 }));
    hub.rotation.z = Math.PI / 2; hub.position.set(side * (W / 2 - 0.015), 0.12, z); g.add(hub);
  }
  // dettagli sul tetto
  if (len >= 3) {
    for (const z of [-L / 2 + 0.35, L / 2 - 0.35]) {
      const ac = rbox(0.42, 0.06, 0.32, 0.03, mat(0xe8edf4));
      ac.position.set(0, H0 + 0.62, z); g.add(ac);
    }
  }
  if (withArrow) {
    const s = 0.2;
    const geo = new THREE.ExtrudeGeometry(arrowShape(s), { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 2 });
    const a = new THREE.Mesh(geo, white());
    a.rotation.x = -Math.PI / 2;
    a.position.y = H0 + 0.605;
    a.rotation.z = 0;
    // la forma punta verso -Y; ruotata di -90° su X diventa -Z (avanti)
    a.scale.set(1, -1, 1);
    a.castShadow = true;
    g.add(a);
  }
  return g;
}

function person(colorName) {
  const color = COLORS[colorName];
  const g = new THREE.Group();
  const m = mat(color, { roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.26, 8, 16), m);
  body.position.y = 0.36; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), mat(lighten(color, 0.15), { roughness: 0.35 }));
  head.position.y = 0.8; head.castShadow = true; g.add(head);
  return g;
}

function tree(s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.08 * s, 0.4 * s, 8), mat(0x8a5a3b));
  trunk.position.y = 0.2 * s; trunk.castShadow = true; g.add(trunk);
  const leaves = mat(0x3dbe5c, { roughness: 0.6 });
  for (const [x, y, z, r] of [[0, 0.62, 0, 0.32], [-0.14, 0.5, 0.08, 0.22], [0.15, 0.55, -0.05, 0.22], [0.02, 0.85, 0, 0.2]]) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), leaves);
    b.position.set(x * s, y * s, z * s); b.castShadow = true; g.add(b);
  }
  return g;
}

function signTexture(text) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#2f7dff'; x.fillRect(0, 0, 1024, 128);
  x.fillStyle = '#ffffff'; x.font = 'bold 84px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 512, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function station(label) {
  const g = new THREE.Group();
  const W = 5.2, D = 1.6, H = 1.5;
  const wall = rbox(W, H, D, 0.08, mat(0xfff4e2, { roughness: 0.6 }));
  wall.position.set(0, H / 2, 0); g.add(wall);
  // fascia di base
  const base = rbox(W + 0.06, 0.18, D + 0.06, 0.04, mat(0xc9d3e0));
  base.position.y = 0.09; g.add(base);
  // tetto
  const roof = rbox(W + 0.3, 0.22, D + 0.3, 0.08, mat(0x3b8cff, { roughness: 0.4 }));
  roof.position.y = H + 0.11; g.add(roof);
  // insegna
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 0.06), [mat(0x1b54c0), mat(0x1b54c0), mat(0x1b54c0), mat(0x1b54c0), new THREE.MeshStandardMaterial({ map: signTexture(label), roughness: 0.4 }), mat(0x1b54c0)]);
  sign.position.set(0, H - 0.02, D / 2 + 0.2); sign.castShadow = true; g.add(sign);
  // vetrate
  for (let i = 0; i < 4; i++) {
    if (i === 2) continue;
    const x = -W / 2 + 0.75 + i * ((W - 1.5) / 3);
    const win = rbox(0.9, 0.7, 0.05, 0.04, mat(0x8fc6ff, { roughness: 0.1, metalness: 0.3 }));
    win.position.set(x, 0.85, D / 2 + 0.01); g.add(win);
  }
  // porta
  const door = rbox(0.9, 1.0, 0.05, 0.03, mat(0x5a9be0, { roughness: 0.15, metalness: 0.3 }));
  door.position.set(-W / 2 + 0.75 + 2 * ((W - 1.5) / 3), 0.6, D / 2 + 0.01); g.add(door);
  // pensilina arancione
  const can = rbox(W - 0.4, 0.07, 0.42, 0.03, mat(0xff8a1f, { roughness: 0.4 }));
  can.position.set(0, 1.22, D / 2 + 0.21); g.add(can);
  for (const sx of [-W / 2 + 0.3, W / 2 - 0.3]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.22, 8), mat(0x9aa6ba, { metalness: 0.5 }));
    p.position.set(sx, 0.61, D / 2 + 0.38); p.castShadow = true; g.add(p);
  }
  const t1 = tree(1.3); t1.position.set(-W / 2 - 0.6, 0, 0.6); g.add(t1);
  const t2 = tree(1.1); t2.position.set(W / 2 + 0.55, 0, 0.5); g.add(t2);
  const t3 = tree(0.9); t3.position.set(-W / 2 - 1.5, 0, 0.2); g.add(t3);
  const t4 = tree(1.0); t4.position.set(W / 2 + 1.4, 0, 0.1); g.add(t4);
  return g;
}

function setupScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9fb0c8, 1.25));
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.1);
  sun.position.set(-3, 8, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -6; sun.shadow.camera.right = 6; sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
  sun.shadow.radius = 6; sun.shadow.bias = -0.0005;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.28 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  return scene;
}

/**
 * Renderizza un oggetto con camera ortografica inclinata.
 * fw, fh: impronta a terra in celle; m: margine in celle; px: pixel per cella.
 * La scala verticale è corretta così che 1 cella a terra = px pixel anche in verticale.
 */
function shoot(obj, { fw, fh, m = 0.3, px = 128, tilt = 24, extraTop = 0 }) {
  const scene = setupScene();
  scene.add(obj);
  const t = THREE.MathUtils.degToRad(tilt);
  const wU = fw + 2 * m;
  const hU = fh + 2 * m + extraTop;
  const W = Math.round(wU * px), H = Math.round(hU * px);
  renderer.setSize(W, H, false);
  const cam = new THREE.OrthographicCamera(-wU / 2, wU / 2, (hU * Math.cos(t)) / 2, (-hU * Math.cos(t)) / 2, 0.1, 100);
  // centro dell'impronta, spostato in su di extraTop/2 per lasciare spazio all'altezza
  const cz = -extraTop / 2;
  cam.position.set(0, 20 * Math.cos(t), cz + 20 * Math.sin(t));
  cam.lookAt(0, 0, cz);
  renderer.render(scene, cam);
  return renderer.domElement.toDataURL('image/png');
}

export const TILT = 32;
export const EXTRA = 0.5;
const ROT = { up: 0, left: Math.PI / 2, down: Math.PI, right: -Math.PI / 2 };

window.renderJob = (job) => {
  if (job.kind === 'vehicle') {
    const v = vehicle(job.color, job.len, job.arrow !== false);
    v.rotation.y = ROT[job.dir];
    const horizontal = job.dir === 'left' || job.dir === 'right';
    return shoot(v, { fw: horizontal ? job.len : 1, fh: horizontal ? 1 : job.len, m: 0.25, px: job.px || 128, tilt: TILT, extraTop: EXTRA });
  }
  if (job.kind === 'person') {
    return shoot(person(job.color), { fw: 0.56, fh: 0.56, m: 0.06, px: job.px || 160, extraTop: 0.62, tilt: TILT });
  }
  if (job.kind === 'station') {
    return shoot(station(job.label), { fw: 9, fh: 2.2, m: 0.05, px: job.px || 110, tilt: 64, extraTop: 2.7 });
  }
  if (job.kind === 'tree') {
    return shoot(tree(1), { fw: 1, fh: 1, m: 0.1, px: 128, extraTop: 0.6, tilt: 40 });
  }
  return null;
};
window.ready = true;
