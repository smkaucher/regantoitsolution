/* Home page: the laptop as a real 3D model (Three.js), the logic of public/assets/js/home2-3d.js. Our own model,
   built here from simple shapes. laptopTravel.js decides where the laptop is and what it is doing, and calls
   apply(state) with
     { x, y, w }   where the top-left corner and width of the screen (lid) should be, in CSS px
     lid           lid angle in degrees (90 = shut, 0 = open)
     base          0 = laptop, 1 = keyboard folded behind the screen (a monitor)
     tilt          a turn while it travels, degrees
     anchor        the slot it rests in (it then scrolls with the page), or null (drawn over the window)
   It renders only when something changed, lowers its own resolution if frames get slow, and calls onLost() (back to
   the CSS laptop) if the GPU drops the 3D context. dispose() frees everything when the page is left.
   The screen itself stays HTML (.dv-screen): every frame it is mapped onto the 3D screen's four corners, so its
   text stays sharp and translatable. The laptop turns towards the mouse when hovered.
   Three.js is bundled by Vite into this file's own chunk, so only the desktops that show the 3D laptop download it. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { isDoomsday } from './siteTheme';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SCREEN_W = 572, SCREEN_H = 346;            // the HTML screen's own size
const LID_W = 3.0, LID_H = 1.9, LID_T = 0.04;      // model units (1.9/3 = the slot's 380/600)
const BASE_W = 3.04, BASE_D = 1.9, BASE_T = 0.085;
const rad = (d) => d * Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function bootLaptop3D({ dv: dvEl, screenEl, onLost }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null; // no WebGL: the CSS laptop stays
  }
  if (!screenEl) { renderer.dispose(); return null; }
  let pixelRatio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 1001 ? 1.25 : 1.5); // phones: lighter
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.className = 'h2-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  // The 3D layer (canvas + the laptop's HTML screen) lives in a host box: over the whole window while the laptop
  // travels between sections, or inside a section's slot while it rests there, so the page scrolls it natively.
  const host = document.createElement('div');
  host.className = 'h2-host';
  host.appendChild(canvas);
  document.body.appendChild(host);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    stopped = true;
    host.remove();
    if (onLost) onLost();
  });
  let stopped = false;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const FOV = 28, CAM_Z = 24;
  const camera = new THREE.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(-4, 7, 9);
  scene.add(key, new THREE.AmbientLight(0xdfe8f0, 0.35));

  /* ---------- Materials ---------- */
  // Doomsday theme: a rugged gunmetal laptop with armour bumpers, a frame round the screen, green glow strips and
  // a green-lit keyboard (built below). Basic: the slim silver aluminium laptop.
  const dd = isDoomsday();
  const alu = new THREE.MeshStandardMaterial(dd ? { color: 0x353b39, metalness: 0.8, roughness: 0.48, envMapIntensity: 0.45 } : { color: 0xd3d8dd, metalness: 0.92, roughness: 0.3 });
  const aluDark = new THREE.MeshStandardMaterial(dd ? { color: 0x1d2220, metalness: 0.75, roughness: 0.55, envMapIntensity: 0.4 } : { color: 0xaab3bb, metalness: 0.9, roughness: 0.35 });
  const keyMat = new THREE.MeshStandardMaterial(dd ? { color: 0x101513, metalness: 0.3, roughness: 0.6, emissive: 0x05200e, emissiveIntensity: 0.7, envMapIntensity: 0.3 } : { color: 0x2b3036, metalness: 0.25, roughness: 0.55 });
  const padMat = new THREE.MeshStandardMaterial(dd ? { color: 0x232927, metalness: 0.6, roughness: 0.4, envMapIntensity: 0.4 } : { color: 0xc3cad0, metalness: 0.7, roughness: 0.18 });
  const bezel = new THREE.MeshStandardMaterial({ color: dd ? 0x080b0a : 0x0c1014, metalness: 0.2, roughness: 0.35 });
  if (dd) {
    key.intensity = 1.6;
    const rimG = new THREE.DirectionalLight(0x3dff8f, 0.9);   // green light from behind and below: the glow of the ruins
    rimG.position.set(3, -2, -6);
    scene.add(rimG);
  }
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a0f14, metalness: 0.1, roughness: 0.15 });

  /* ---------- The model: root (position/scale/turn) > lid (hinged) + base (hinged) ---------- */
  const root = new THREE.Group();
  scene.add(root);

  // Lid: hinge at the origin, the screen faces +z when open
  const lid = new THREE.Group();
  root.add(lid);
  // A modern lid: a thin aluminium shell, a black glass front with rounded corners, and a screen that fills almost
  // all of it (slim even bezels), with the camera in the top bezel.
  const lidBody = new THREE.Mesh(new RoundedBoxGeometry(LID_W, LID_H, LID_T, 4, 0.05), alu);
  lidBody.position.set(0, LID_H / 2 + 0.012, -LID_T / 2 - 0.004);
  lid.add(lidBody);
  const bezelMesh = new THREE.Mesh(new RoundedBoxGeometry(LID_W - 0.016, LID_H - 0.016, 0.006, 3, 0.045), bezel);
  bezelMesh.position.set(0, LID_H / 2 + 0.012, -0.001);   // its front face sits at z = 0.002
  lid.add(bezelMesh);
  // The screen area: same proportions as the HTML screen; its corners are where that screen is drawn
  const SW = 2.92, SH = SW * SCREEN_H / SCREEN_W;           // 0.04 bezel left/right
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), glass);
  const BOTTOM_BEZEL = 0.046;
  const screenCenterY = 0.012 + 0.008 + BOTTOM_BEZEL + SH / 2; // thin chin; the top bezel (a little taller) holds the camera
  screenMesh.position.set(0, screenCenterY, 0.0028);
  lid.add(screenMesh);
  const camY = (screenCenterY + SH / 2 + LID_H + 0.012) / 2;  // centred in the top bezel
  const camRing = new THREE.Mesh(new THREE.CircleGeometry(0.02, 24), new THREE.MeshStandardMaterial({ color: 0x1a2128, roughness: 0.3 }));
  camRing.position.set(0, camY, 0.0026);
  lid.add(camRing);
  const camLens = new THREE.Mesh(new THREE.CircleGeometry(0.011, 20), new THREE.MeshStandardMaterial({ color: 0x0e2a44, metalness: 0.6, roughness: 0.1, emissive: 0x0a1c30 }));
  camLens.position.set(0, camY, 0.0029);
  lid.add(camLens);
  const camGlint = new THREE.Mesh(new THREE.CircleGeometry(0.0035, 10), new THREE.MeshBasicMaterial({ color: 0x9fd4ff }));
  camGlint.position.set(-0.004, camY + 0.004, 0.003);
  lid.add(camGlint);
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, LID_W * 0.86, 20), aluDark);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, -0.005, -0.03);
  root.add(hinge);

  // Base: hinge at the origin, extends towards the viewer (+z)
  const base = new THREE.Group();
  root.add(base);
  const baseBody = new THREE.Mesh(new RoundedBoxGeometry(BASE_W, BASE_T, BASE_D, 4, 0.035), alu);
  baseBody.position.set(0, -BASE_T / 2, BASE_D / 2);
  base.add(baseBody);
  // keyboard: 5 rows x 13 keys plus a space bar
  const keyGeo = new THREE.BoxGeometry(0.165, 0.016, 0.15);
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, 5 * 13 + 1);
  const m = new THREE.Matrix4();
  let k = 0;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 13; col++) {
      m.makeTranslation(-1.14 + col * 0.19, 0.004, 0.2 + row * 0.18);
      keys.setMatrixAt(k++, m);
    }
  }
  m.compose(new THREE.Vector3(0, 0.004, 0.2 + 5 * 0.18), new THREE.Quaternion(), new THREE.Vector3(5.2, 1, 1));
  keys.setMatrixAt(k, m);
  base.add(keys);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.006, 0.52), padMat);
  pad.position.set(0, 0.001, 1.45);
  base.add(pad);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.03), aluDark);
  lip.position.set(0, -BASE_T + 0.03, BASE_D + 0.005);
  base.add(lip);

  // Soft shadow under the laptop
  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  const g = sc.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, dd ? 'rgba(0,0,0,.7)' : 'rgba(15,34,54,.42)');
  grad.addColorStop(1, dd ? 'rgba(0,0,0,0)' : 'rgba(15,34,54,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -BASE_T - 0.02, BASE_D / 2);
  root.add(shadow);
  if (dd) addArmour();

  /* Doomsday: the rugged laptop. All of it hangs on the lid or the base, so it opens, folds and travels with them.
     Lid: a thick gunmetal frame with cut corners, a raised tab on top (camera + name plate), a bevelled inner edge,
     rails and bolts down the sides. Base: a body with cut front corners, a full keyboard of grey keys in a dark tray,
     a big bevelled touchpad and angled bumpers on the front corners. */
  function addArmour() {
    const rubber = new THREE.MeshStandardMaterial({ color: 0x141917, metalness: 0.45, roughness: 0.7, envMapIntensity: 0.35 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x3a413e, metalness: 0.82, roughness: 0.42, envMapIntensity: 0.55 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x59625e, metalness: 0.85, roughness: 0.32, envMapIntensity: 0.7 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0c100e, metalness: 0.4, roughness: 0.6 });
    const keyTop = new THREE.MeshStandardMaterial({ color: 0x2b312f, metalness: 0.35, roughness: 0.5, envMapIntensity: 0.5 });
    const box = (w, h, d, mat, x, y, z, parent, r = 0.02) => {
      const o = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), mat);
      o.position.set(x, y, z); parent.add(o); return o;
    };
    // a closed outline from points, with optional holes, extruded with a crisp chamfer
    const shapeOf = (pts) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath(); return sh; };
    const pathOf = (pts) => { const p = new THREE.Path(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
    const cut = (l, b, r, t, c) => [[l + c, b], [r - c, b], [r, b + c], [r, t - c], [r - c, t], [l + c, t], [l, t - c], [l, b + c]];
    const extrude = (shape, depth, bevel, mat) => new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1 }), mat);

    // ----- lid -----
    camRing.visible = camLens.visible = camGlint.visible = false;   // the camera moves up onto the tab
    const L = -1.7, R = 1.7, B = -0.11, T = LID_H + 0.012 + 0.15, TAB = 0.075;
    const HX = SW / 2 + 0.018, HB = screenCenterY - SH / 2 - 0.016, HT = screenCenterY + SH / 2 + 0.016;   // the window round the screen
    const outer = [
      [L + 0.17, B], [-0.56, B], [-0.5, B - 0.05], [0.5, B - 0.05], [0.56, B], [R - 0.17, B], [R, B + 0.17],
      [R, T - 0.17], [R - 0.17, T], [0.7, T], [0.62, T + TAB], [-0.62, T + TAB], [-0.7, T], [L + 0.17, T], [L, T - 0.17], [L, B + 0.17],
    ];
    const frameShape = shapeOf(outer);
    frameShape.holes.push(pathOf(cut(-HX, HB, HX, HT, 0.05).reverse()));
    const frame = extrude(frameShape, 0.03, 0.014, frameMat);
    frame.position.z = -0.03;
    lid.add(frame);
    // the bevelled inner edge: a lighter ring just round the window
    const ring = shapeOf(cut(-HX - 0.045, HB - 0.045, HX + 0.045, HT + 0.045, 0.085));
    ring.holes.push(pathOf(cut(-HX, HB, HX, HT, 0.05).reverse()));
    const ringM = extrude(ring, 0.012, 0.008, edgeMat);
    ringM.position.z = 0.01;
    lid.add(ringM);
    // a groove line along the frame, inset from the outside
    const groove = shapeOf(cut(L + 0.05, B + 0.05, R - 0.05, T - 0.05, 0.13));
    groove.holes.push(pathOf(cut(L + 0.065, B + 0.065, R - 0.065, T - 0.065, 0.12).reverse()));
    const grooveM = extrude(groove, 0.004, 0, darkMat);
    grooveM.position.z = 0.0145;
    lid.add(grooveM);
    // the name plate on the top bar and the camera on the tab
    const plate = shapeOf([[-0.5, -0.045], [0.5, -0.045], [0.56, 0.045], [-0.56, 0.045]]);
    const plateM = extrude(plate, 0.008, 0.004, darkMat);
    plateM.position.set(0, (HT + T) / 2 + 0.005, 0.012);
    lid.add(plateM);
    const lc = document.createElement('canvas'); lc.width = 512; lc.height = 48;
    const lg = lc.getContext('2d');
    lg.fillStyle = '#3dff8f'; lg.shadowColor = '#3dff8f'; lg.shadowBlur = 8;
    lg.font = '700 26px Consolas, ui-monospace, monospace'; lg.textAlign = 'center'; lg.textBaseline = 'middle';
    lg.fillText('REGANTO  //  SYSTEM  CORE', 256, 25);
    const labelTex = new THREE.CanvasTexture(lc); labelTex.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.086), new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, depthWrite: false }));
    label.position.set(0, plateM.position.y, 0.026);
    lid.add(label);
    const cam = new THREE.Mesh(new THREE.CircleGeometry(0.026, 24), darkMat);
    cam.position.set(0, T + TAB * 0.45, 0.0155);
    lid.add(cam);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.012, 20), new THREE.MeshBasicMaterial({ color: 0x1d5a3a }));
    lens.position.set(0, T + TAB * 0.45, 0.016);
    lid.add(lens);
    // rails down the sides (two slots each) and bolts in the cut corners
    for (const sx of [-1, 1]) {
      for (const off of [0.025, -0.025]) box(0.018, LID_H * 0.5, 0.006, darkMat, sx * (R - 0.11) + off, LID_H / 2 + 0.05, 0.0155, lid, 0);
      for (const sy of [B + 0.15, T - 0.15]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 6), edgeMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(sx * (R - 0.15), sy, 0.02);
        lid.add(bolt);
      }
    }
    // heavy hinge blocks
    for (const sx of [-1, 1]) box(0.5, 0.17, 0.17, frameMat, sx * (LID_W / 2 - 0.32), -0.02, -0.04, root, 0.03);

    // ----- base -----
    baseBody.visible = keys.visible = pad.visible = lip.visible = false;
    const BD = BASE_D + 0.08, BH = BASE_T + 0.03;
    // the body, drawn from above (shape y = towards the viewer), extruded downwards
    const body = extrude(shapeOf([[-1.62, 0], [1.62, 0], [1.66, 0.05], [1.66, BD - 0.2], [1.46, BD], [-1.46, BD], [-1.66, BD - 0.2], [-1.66, 0.05]]), BH - 0.024, 0.012, frameMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = -0.012;
    base.add(body);
    // keyboard tray and keys: a function row, four rows of 14, and the bottom row with a space bar
    box(2.82, 0.006, 1.08, darkMat, 0, 0.001, 0.66, base, 0);
    const KW = 0.17, KG = 0.026, x0 = -(14 * KW + 13 * KG) / 2 + KW / 2;
    const rows = [];
    for (let c = 0; c < 14; c++) rows.push([x0 + c * (KW + KG), 0.2, KW, 0.09]);                      // function row
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) rows.push([x0 + c * (KW + KG), 0.36 + r * 0.17, KW, 0.145]);
    const bottomZ = 0.36 + 4 * 0.17;
    [[0, 1], [1, 1], [2, 1], [3, 6], [9, 1], [10, 1], [11, 1], [12, 1], [13, 1]].forEach(([c, span]) => {
      const w = span * KW + (span - 1) * KG;
      rows.push([x0 + c * (KW + KG) - KW / 2 + w / 2, bottomZ, w, 0.145]);
    });
    const keyGeo2 = new THREE.BoxGeometry(1, 0.026, 1);
    const keys2 = new THREE.InstancedMesh(keyGeo2, keyTop, rows.length);
    const mm = new THREE.Matrix4();
    rows.forEach(([x, z, w, d], i) => { mm.compose(new THREE.Vector3(x, 0.014, z), new THREE.Quaternion(), new THREE.Vector3(w, 1, d)); keys2.setMatrixAt(i, mm); });
    base.add(keys2);
    // the touchpad: a lighter bevelled rim round a dark pad
    const padZ = 1.58, PW = 0.62, PD = 0.27;
    const padRim = extrude(shapeOf(cut(-PW - 0.035, -PD - 0.035, PW + 0.035, PD + 0.035, 0.07)), 0.004, 0.006, edgeMat);
    padRim.rotation.x = Math.PI / 2;
    padRim.position.set(0, 0.006, padZ);
    base.add(padRim);
    const padTop = extrude(shapeOf(cut(-PW, -PD, PW, PD, 0.05)), 0.004, 0, new THREE.MeshStandardMaterial({ color: 0x1b201e, metalness: 0.5, roughness: 0.35, envMapIntensity: 0.5 }));
    padTop.rotation.x = Math.PI / 2;
    padTop.position.set(0, 0.0135, padZ);
    base.add(padTop);
    // angled bumpers on the front corners and blocks at the back corners
    for (const sx of [-1, 1]) {
      const bump = extrude(shapeOf([[0, 0], [0.26, 0], [0.26, 0.12], [0.12, 0.3], [0, 0.3]].map(([x, y]) => [sx * x, y])), BH + 0.03, 0.012, rubber);
      bump.rotation.x = Math.PI / 2;
      bump.position.set(sx * 1.5, 0.028, BD - 0.32);
      base.add(bump);
      box(0.24, BH + 0.05, 0.22, rubber, sx * 1.6, -BH / 2 + 0.01, 0.12, base, 0.04);
      // vents along the sides
      for (let i = 0; i < 5; i++) box(0.006, 0.03, 0.09, darkMat, sx * 1.665, -BH / 2, 0.6 + i * 0.13, base, 0);
    }
    // front edge: grooves either side of the centre
    for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) box(0.05, 0.03, 0.008, darkMat, sx * (0.7 + i * 0.09), -BH / 2, BD + 0.012, base, 0);
  }

  /* ---------- State from home2.js ---------- */
  let state = null;
  const hover = { x: 0, y: 0, tx: 0, ty: 0 }; // the turn towards the mouse (eased)
  let bbox = null; // the screen's area inside the host, for hover

  /* ---------- Where the layer lives ---------- */
  let anchorEl = null, anchorW = -1, hostW = 0, hostH = 0, slotLocal = null;
  function sizeTo(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (w === hostW && h === hostH) return;
    hostW = w; hostH = h;
    renderer.setSize(w, h);
  }
  function rehost(anchor) {
    if (anchor) {
      // inside the slot, with room around it for the keyboard, the shadow and the hover turn
      const w = anchor.clientWidth, h = w * 380 / 600;
      // the room at the sides never reaches past the screen (it would widen the page on a phone)
      const ar = anchor.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      const mx = Math.max(0, Math.min(Math.round(w * .5), Math.floor(ar.left), Math.floor(vw - ar.right))), mt = Math.round(w * .35), mb = Math.round(w * .62);
      host.className = 'h2-host is-anchored';
      host.style.left = -mx + 'px';
      host.style.top = -mt + 'px';
      host.style.width = (w + 2 * mx) + 'px';
      host.style.height = Math.round(h + mt + mb) + 'px';
      if (host.parentNode !== anchor) anchor.appendChild(host);
      slotLocal = { x: mx, y: mt, w };
      sizeTo(w + 2 * mx, h + mt + mb);
    } else {
      host.className = 'h2-host';
      host.style.left = host.style.top = '0px';
      host.style.width = window.innerWidth + 'px';
      host.style.height = window.innerHeight + 'px';
      if (host.parentNode !== document.body) document.body.appendChild(host);
      slotLocal = null;
      sizeTo(window.innerWidth, window.innerHeight);
    }
    if (dvEl && dvEl.parentNode !== host) host.appendChild(dvEl);
    anchorEl = anchor;
    anchorW = anchor ? anchor.clientWidth : -1;
  }

  // Draws right away, in the same frame as the scroll that asked for it (so the laptop and the page never drift).
  function apply(s) {
    const a = s.anchor || null;
    // resting in a slot with nothing changed: the page scrolls it, nothing to redraw
    if (state && a && a === anchorEl && a.clientWidth === anchorW && s.lid === state.lid && s.base === state.base && s.tilt === state.tilt) { state = s; return; }
    state = s;
    if (a !== anchorEl || (a && a.clientWidth !== anchorW) || (!a && (hostW !== window.innerWidth || hostH !== window.innerHeight))) rehost(a);
    draw();
  }

  function layout() {
    const s = state;
    const W = hostW, H = hostH;
    const ppu = H / (2 * CAM_Z * Math.tan(rad(FOV) / 2));
    const r = slotLocal || { x: s.x, y: s.y, w: s.w };        // the slot inside the host
    // the slot is the whole lid (frame included): its width sets the size, its top is the lid's top edge
    const scale = r.w / (LID_W * ppu);
    const hingeX = r.x + r.w / 2;
    const hingeY = r.y + (LID_H + 0.012) * scale * ppu;
    root.position.set((hingeX - W / 2) / ppu, -(hingeY - H / 2) / ppu, 0);
    root.scale.setScalar(scale);

    // The camera looks straight at the laptop (at the middle of its screen) wherever it is on the page, so it is
    // always seen dead centre, never from the side. A lens shift (setViewOffset) keeps it drawn at its spot.
    const ax = hingeX, ay = hingeY - (LID_H / 2) * scale * ppu;
    camera.position.set((ax - W / 2) / ppu, -(ay - H / 2) / ppu, CAM_Z);
    camera.aspect = W / H;
    camera.setViewOffset(W, H, W / 2 - ax, H / 2 - ay, W, H); // (also updates the projection)

    const fold = clamp(s.base);
    // a touch from above as a laptop (the keyboard just shows), straight on as a monitor; plus the travel turn
    root.rotation.set(lerp(0.07, 0.0, fold) + hover.y, rad(s.tilt) + hover.x, 0);
    lid.rotation.x = rad(s.lid) - 0.1 * (1 - s.lid / 90);
    // the keyboard swings down, back and up behind the screen (like a 360-degree convertible)
    base.rotation.x = rad(270 * fold);
    base.position.z = -0.15 * clamp((fold - 0.6) / 0.4);
    shadow.material.opacity = (1 - fold) * 0.9;
  }

  /* The HTML screen follows the 3D screen: project its four corners and map the element onto them. */
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let lastPts = null;
  function placeScreen() {
    const hw = SW / 2, hh = SH / 2;
    const local = [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]]; // TL TR BR BL
    const W = hostW, H = hostH;
    const pts = local.map(([x, y], i) => {
      const v = corners[i].set(x, y, 0.0031); // on the glass
      screenMesh.localToWorld(v);
      v.project(camera);
      return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H];
    });
    // facing away (lid shut or turned) -> hide the HTML screen
    const area = (pts[1][0] - pts[0][0]) * (pts[3][1] - pts[0][1]) - (pts[3][0] - pts[0][0]) * (pts[1][1] - pts[0][1]);
    const facing = area > 40 && state.lid < 78; // (the HTML screen hides while the lid is nearly shut)
    screenEl.style.visibility = facing ? 'visible' : 'hidden';
    lastPts = pts;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    bbox = { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
    if (!facing) return;
    screenEl.style.transform = homography([[0, 0], [SCREEN_W, 0], [SCREEN_W, SCREEN_H], [0, SCREEN_H]], pts);
  }

  /* ---------- Hover: the laptop turns towards the mouse while it is over it, and settles back after ---------- */
  // while someone is typing in a field on the screen it must hold still (no turning towards the mouse)
  const typing = () => screenEl.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
  const onPointer = (e) => {
      if (!bbox || e.pointerType === 'touch') return;
      if (typing() || (e.target && e.target.closest && e.target.closest('[data-scr=cta].on'))) { hover.tx = 0; hover.ty = 0; return; } // over the live form: hold still
      const hr = host.getBoundingClientRect(), px = e.clientX - hr.left, py = e.clientY - hr.top; // into the host
      const padX = (bbox.r - bbox.l) * 0.35, padY = (bbox.b - bbox.t) * 0.6;
      const inside = px > bbox.l - padX && px < bbox.r + padX && py > bbox.t - padY && py < bbox.b + padY;
      if (inside) {
        hover.tx = ((px - (bbox.l + bbox.r) / 2) / (bbox.r - bbox.l)) * 0.7;
        hover.ty = ((py - (bbox.t + bbox.b) / 2) / (bbox.b - bbox.t)) * 0.22;
      } else {
        hover.tx = 0; hover.ty = 0;
      }
  };
  const onLeave = () => { hover.tx = 0; hover.ty = 0; };
  if (!reduce) {
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerleave', onLeave);
  }

  const onResize = () => {
    if (!state || stopped) return;
    rehost(anchorEl);
    draw();
  };
  window.addEventListener('resize', onResize);

  let slow = 0;
  function draw() {
    if (!state || stopped) return;
    layout();
    const t0 = performance.now();
    renderer.render(scene, camera);
    placeScreen();
    // Slow frames several times in a row: draw at a lower resolution (down to 1x) to stay smooth
    slow = performance.now() - t0 > 10 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 8 && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.25);
      renderer.setPixelRatio(pixelRatio);
      const w = hostW, h = hostH;
      hostW = hostH = 0;
      sizeTo(w, h);
      slow = 0;
    }
  }

  // corners(): the screen's four corners on the page (for checks)
  const pageCorners = () => {
    if (!lastPts) return null;
    const hr = host.getBoundingClientRect();
    return lastPts.map(([x, y]) => [x + hr.left, y + hr.top]);
  };
  // The hover turn eases on its own (same speed at any frame rate) and redraws only while it is moving
  let last = 0;
  function frame(now) {
    if (stopped) return;
    const dt = last ? Math.min(64, now - last) : 16.7;
    last = now;
    const dx = hover.tx - hover.x, dy = hover.ty - hover.y;
    if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
      const k = 1 - Math.pow(0.92, dt / 16.7);
      hover.x += dx * k;
      hover.y += dy * k;
      draw();
    }
    rafId = window.requestAnimationFrame(frame);
  }
  let rafId = window.requestAnimationFrame(frame);

  /* Leaving the page: stop drawing, free the GPU memory and take the layer out of the page. */
  function dispose() {
    if (stopped && !host.isConnected) return;
    stopped = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointer);
    document.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('resize', onResize);
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? [].concat(o.material) : [];
      mats.forEach((mt) => { if (mt.map) mt.map.dispose(); mt.dispose(); });
    });
    if (scene.environment) scene.environment.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    host.remove();
  }

  window.H2_3D = { corners: pageCorners }; // for checks in the browser console
  return { apply, corners: pageCorners, dispose };
}

/* Maps a rectangle (src corners) onto any four points (dst) with a CSS matrix3d, the same maths the home page hero
   uses for its screens. Corner order: TL, TR, BR, BL. */
function homography(src, dst) {
  const adj = (m) => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
  const mul = (a, b) => {
    const c = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[3 * i + j] = a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j];
    return c;
  };
  const mulv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const basis = (p) => {
    const mm = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
    const v = mulv(adj(mm), [p[3][0], p[3][1], 1]);
    return mul(mm, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
  };
  // corner order for the maths: TL, TR, BL, BR
  const s = basis([src[0], src[1], src[3], src[2]]);
  const d = basis([dst[0], dst[1], dst[3], dst[2]]);
  const t = mul(d, adj(s));
  for (let i = 0; i < 9; i++) t[i] = t[i] / t[8];
  return 'matrix3d(' + [t[0], t[3], 0, t[6], t[1], t[4], 0, t[7], 0, 0, 1, 0, t[2], t[5], 0, t[8]].join(',') + ')';
}
