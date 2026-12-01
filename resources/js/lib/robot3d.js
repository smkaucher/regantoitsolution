/* The little AI robot in the bottom-right corner (Three.js). Our own model, built from simple shapes: a glossy pearl-white
   body and head, a dark glass visor with two glowing eyes and a smile, a teal antenna, a glowing chest light,
   dark grey joints, two arms and two legs.

   It lives there: it looks towards the mouse, blinks, and between idle moments does something on its own: waves "hi",
   walks along the corner, sits down for a nap (zzz), dances, jumps, spins, scratches its head, flexes, or takes out a big
   tablet and scrolls it (headphones on). Weak phones get a lighter 3D (no environment map, fewer segments, 30 fps). Hovering it
   makes it wave. Each activity can say a short line in the speech bubble (onSay).

   bootRobot({ canvas, onSay, onLost }) -> { wave(), dispose() } or null when there is no WebGL.
   Three.js is bundled into this file's own chunk, so it only loads after the page has finished loading.
   With reduced motion it draws one still frame and only waves (briefly) on hover. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lowEnd } from './perf';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (u) => u * u * (3 - 2 * u);
const TAU = Math.PI * 2;
const WALK_X = 0.95;       // how far it strolls to each side (model units)
const GROUND = -1.53;      // the floor under its feet

export function bootRobot({ canvas, onSay, onLost }) {
  const light = lowEnd();
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !light, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(light ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;

  const scene = new THREE.Scene();
  // the reflection map (strong devices only) is fetched after the first frame, so the robot shows up at once
  let pmrem = null;
  if (!light) import('three/addons/environments/RoomEnvironment.js').then(({ RoomEnvironment }) => { if (disposed) return; pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; });
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.4, 8.6);
  camera.lookAt(0, 0.3, 0);

  const key = new THREE.DirectionalLight(0xffffff, 1.3);
  key.position.set(2.5, 4, 5);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x7fd8ff, 1.2);   // cool rim light from behind-left: a soft glow along the edges
  rim.position.set(-3, 2, -4);
  scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xbfd9e8, 1.4));   // soft fill so the white shell reads white, not grey

  // fewer segments on weak phones: the shapes look the same at this size, but cost half as much to draw
  const q = (n) => (light ? Math.max(5, Math.round(n * 0.55)) : n);

  // glossy pearl-white shell, brand-teal joints, a deep navy glass visor, glowing cyan eyes and a little blush
  // (weak devices get plain standard materials: no clear-coat pass and no environment map)
  const shell = light
    ? new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.35, metalness: 0.05 })
    : new THREE.MeshPhysicalMaterial({ color: 0xf4f7fa, roughness: 0.24, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.12 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xb7cad6, roughness: 0.3, metalness: 0.45 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x06141f, roughness: 0.08, metalness: 0.5 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x7ff3ff });
  const gold = new THREE.MeshStandardMaterial({ color: 0x0a7ba6, roughness: 0.3, metalness: 0.5, emissive: 0x04384d });
  const joint = new THREE.MeshStandardMaterial({ color: 0x1d7da3, roughness: 0.34, metalness: 0.55 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff9fb8, transparent: true, opacity: 0.6 });
  const geos = [];
  const geo = (g) => { geos.push(g); return g; };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo(g), m); o.position.set(x, y, z); return o; };

  const robot = new THREE.Group();
  scene.add(robot);

  // body: one smooth egg-shaped torso, a glowing heart light in a ring, and a short neck
  const body = mesh(new RoundedBoxGeometry(1.0, 1.0, 0.72, q(7), 0.38), shell, 0, -0.1, 0);
  robot.add(body);
  const chest = mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.04, q(28)), glow, 0, 0.1, 0.355);
  chest.rotation.x = Math.PI / 2;
  body.add(chest);
  const chestRing = mesh(new THREE.TorusGeometry(0.17, 0.028, 8, q(36)), joint, 0, 0.1, 0.34);
  body.add(chestRing);
  robot.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.16, q(20)), joint, 0, 0.42, 0));

  // head (turns towards the mouse): big and round for a friendly look, visor, eyes, smile, blush, antenna
  const head = new THREE.Group();
  head.position.set(0, 0.95, 0);
  robot.add(head);
  head.add(mesh(new RoundedBoxGeometry(1.6, 1.2, 1.1, q(8), 0.48), shell));
  head.add(mesh(new RoundedBoxGeometry(1.3, 0.8, 0.2, q(6), 0.28), glass, 0, 0.02, 0.47));
  const eyeG = geo(new THREE.CapsuleGeometry(0.085, 0.14, 4, q(12)));
  const eyeL = new THREE.Mesh(eyeG, glow), eyeR = new THREE.Mesh(eyeG, glow);
  eyeL.position.set(-0.3, 0.08, 0.585); eyeR.position.set(0.3, 0.08, 0.585);
  head.add(eyeL, eyeR);
  const mouth = mesh(new THREE.TorusGeometry(0.13, 0.024, 6, q(22), Math.PI), glow, 0, -0.13, 0.585);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  for (const s of [-1, 1]) {
    const cheek = mesh(new THREE.CircleGeometry(0.075, q(20)), cheekMat, s * 0.47, -0.1, 0.581);
    cheek.scale.y = 0.65;
    head.add(cheek);
  }
  head.add(mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 8), joint, 0, 0.74, 0));
  const ball = mesh(new THREE.SphereGeometry(0.11, q(22), q(22)), gold, 0, 0.93, 0);
  head.add(ball);

  // headphones: a teal band over the head (a little behind the antenna), big cushioned cups with a glowing ring, and a mic boom
  const band = mesh(new THREE.TorusGeometry(0.88, 0.055, 8, q(44), Math.PI), joint, 0, 0, -0.1);
  band.scale.y = 0.76;
  head.add(band);
  const pad = mesh(new THREE.TorusGeometry(0.88, 0.07, 8, q(36), Math.PI * 0.5), shell, 0, 0, -0.1);   // white cushion under the top of the band
  pad.scale.y = 0.76; pad.rotation.z = Math.PI * 0.25;
  head.add(pad);
  for (const s of [-1, 1]) {
    const cup = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, q(28)), joint, s * 0.88, 0, -0.1);
    cup.rotation.z = Math.PI / 2;
    head.add(cup);
    const plate = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, q(28)), shell, s * 0.99, 0, -0.1);
    plate.rotation.z = Math.PI / 2;
    head.add(plate);
    const ring = mesh(new THREE.TorusGeometry(0.13, 0.014, 6, q(28)), glow, s * 1.03, 0, -0.1);
    ring.rotation.y = Math.PI / 2;
    head.add(ring);
  }
  {
    const a = new THREE.Vector3(-0.95, -0.2, 0.05), b = new THREE.Vector3(-0.42, -0.42, 0.66);   // mic boom: left cup -> in front of the mouth
    const len = a.distanceTo(b);
    const boom = mesh(new THREE.CylinderGeometry(0.02, 0.02, len, 6), trim, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    boom.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    head.add(boom);
    head.add(mesh(new THREE.SphereGeometry(0.06, q(14), q(14)), joint, b.x, b.y, b.z));
  }

  // arms: shoulder pivot -> thick upper arm -> elbow pivot -> forearm + big round white glove
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.72, 0.12, 0);
    shoulder.add(mesh(new THREE.SphereGeometry(0.19, q(20), q(20)), joint));
    shoulder.add(mesh(new THREE.CapsuleGeometry(0.145, 0.3, 6, q(18)), shell, 0, -0.26, 0));    // upper arm
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.52, 0);
    elbow.add(mesh(new THREE.SphereGeometry(0.14, q(16), q(16)), joint));
    elbow.add(mesh(new THREE.CapsuleGeometry(0.13, 0.22, 6, q(18)), shell, 0, -0.2, 0));        // forearm
    elbow.add(mesh(new THREE.SphereGeometry(0.19, q(22), q(22)), shell, 0, -0.46, 0));          // hand
    shoulder.add(elbow);
    robot.add(shoulder);
    return { shoulder, elbow, ikS: new THREE.Quaternion(), ikE: new THREE.Quaternion() };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // legs: hip pivot (under the body) -> thick thigh -> knee pivot -> shin -> ankle pivot -> chunky rounded white shoe
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.29, -0.62, 0);
    hip.add(mesh(new THREE.SphereGeometry(0.17, q(18), q(18)), joint));
    hip.add(mesh(new THREE.CapsuleGeometry(0.16, 0.2, 6, q(18)), shell, 0, -0.2, 0));           // thigh
    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    knee.add(mesh(new THREE.SphereGeometry(0.15, q(16), q(16)), joint));
    knee.add(mesh(new THREE.CapsuleGeometry(0.14, 0.2, 6, q(18)), shell, 0, -0.2, 0));          // shin
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.4, 0);
    ankle.add(mesh(new RoundedBoxGeometry(0.42, 0.2, 0.56, q(5), 0.1), shell, 0, -0.015, 0.1));
    ankle.add(mesh(new RoundedBoxGeometry(0.43, 0.05, 0.57, 3, 0.02), joint, 0, -0.095, 0.1));   // teal sole
    knee.add(ankle);
    hip.add(knee);
    robot.add(hip);
    return { hip, knee, ankle };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // the big tablet: it only appears while the robot reads it. The screen is a tiny canvas picture of a web page, drawn once,
  // and "scrolling" just slides the texture, so it costs next to nothing.
  function makeScreen() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 640;
    const g = c.getContext('2d');
    g.scale(0.8, 0.8);
    g.fillStyle = '#f4f8fb'; g.fillRect(0, 0, 320, 800);
    const rr = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
    for (let p = 0; p < 2; p++) {
      const o = p * 400;
      rr(0, o, 320, 46, 0, '#1d7da3'); rr(16, o + 18, 70, 10, 5, '#fff'); rr(250, o + 16, 14, 14, 7, '#fff'); rr(272, o + 16, 14, 14, 7, '#7ff3ff');
      const gr = g.createLinearGradient(0, o + 62, 320, o + 170); gr.addColorStop(0, '#2f8fb5'); gr.addColorStop(1, '#7ff3ff');
      rr(16, o + 62, 288, 108, 12, gr); rr(32, o + 86, 150, 14, 7, '#fff'); rr(32, o + 110, 100, 10, 5, 'rgba(255,255,255,.7)'); rr(32, o + 134, 70, 22, 11, '#fff');
      rr(16, o + 188, 288, 12, 6, '#cfdde7'); rr(16, o + 210, 230, 10, 5, '#dbe6ee');
      rr(16, o + 236, 138, 92, 12, '#e2eef5'); rr(166, o + 236, 138, 92, 12, '#d4e8f1');
      rr(30, o + 250, 60, 10, 5, '#1d7da3'); rr(180, o + 250, 60, 10, 5, '#1d7da3'); rr(30, o + 270, 100, 8, 4, '#9db6c6'); rr(180, o + 270, 100, 8, 4, '#9db6c6');
      rr(16, o + 346, 288, 38, 19, '#1d7da3'); rr(100, o + 360, 120, 10, 5, '#fff');
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 0.5);
    return tex;
  }
  const screenTex = makeScreen();
  // iPad / iPhone look: a slim space-grey aluminium frame with big rounded corners, thin black bezels, a front camera dot
  // and a white home bar at the bottom of the glass
  const tabMat = new THREE.MeshStandardMaterial({ color: 0x8d949c, roughness: 0.28, metalness: 0.85 });
  const bezelMat = new THREE.MeshBasicMaterial({ color: 0x05080b });
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const tablet = new THREE.Group();
  tablet.add(mesh(new RoundedBoxGeometry(0.98, 1.2, 0.055, 4, 0.11), tabMat));
  tablet.add(mesh(new RoundedBoxGeometry(0.93, 1.15, 0.01, 3, 0.085), bezelMat, 0, 0, 0.0285));         // black glass
  tablet.add(mesh(new THREE.PlaneGeometry(0.85, 1.03), screenMat, 0, -0.02, 0.0345));                     // the screen
  tablet.add(mesh(new THREE.CircleGeometry(0.014, 12), new THREE.MeshBasicMaterial({ color: 0x1b2a38 }), 0, 0.555, 0.0348));   // camera
  tablet.add(mesh(new THREE.PlaneGeometry(0.26, 0.016), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, -0.5, 0.0352));   // home bar
  tablet.position.set(0, -0.02, 0.55);
  tablet.rotation.x = -0.12;
  tablet.visible = false;
  robot.add(tablet);

  // soft shadow on the floor
  const halo = mesh(new THREE.CircleGeometry(0.8, 32), new THREE.MeshBasicMaterial({ color: 0x0a2f4a, transparent: true, opacity: 0.2 }), 0, GROUND - 0.02, 0);
  halo.rotation.x = -Math.PI / 2;
  scene.add(halo);

  // ---- size ----
  function resize() {
    const w = canvas.clientWidth || 210, h = canvas.clientHeight || 200;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  // ---- mouse: the head looks towards it ----
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  let over = false;
  const onMove = (e) => {
    if (e.pointerType === 'touch') return;
    const r = canvas.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / Math.max(260, window.innerWidth * 0.4);
    const dy = (e.clientY - (r.top + r.height * 0.35)) / Math.max(260, window.innerHeight * 0.4);
    look.tx = clamp(dx, -1, 1) * 0.55;
    look.ty = clamp(dy, -1, 1) * 0.3;
  };
  const onEnter = () => { over = true; if (act.name !== 'wave') begin('wave'); };
  const onLeave = () => { over = false; };
  window.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('pointerenter', onEnter);
  canvas.addEventListener('pointerleave', onLeave);
  window.addEventListener('resize', resize);

  /* ---------- Pose: every joint has a current value P and a wanted value T; the activity sets T each frame ---------- */
  const DEF = {
    y: 0, ry: 0, rz: 0, lean: 0,                // whole robot: height, turn, roll, lean forward
    hl: 0, hr: 0, kl: 0, kr: 0,                 // hips and knees (x rotation, negative = forward)
    upL: 0.22, upR: 0.22, sxL: 0, sxR: 0,       // arms: raised sideways / swung forward (negative = forward)
    elL: 0.1, elR: 0.1,                         // elbow bend
    hx: 0, hz: 0, hy: 0,                        // head: nod, tilt, extra turn
    eye: 1,                                     // eye height (1 = open, 0.08 = shut)
    tb: 0,                                      // tablet: 0 = away, 1 = held up (both arms reach it)
  };
  const P = { ...DEF };
  let T = { ...DEF };
  let x = 0;                                    // where it stands along the corner
  let t = 0;                                    // clock
  let phase = 0;                                // walking cycle
  let spinning = false;

  const ACTS = { idle: 0, wave: 2.6, walk: 99, sit: 7.4, dance: 4.6, jump: 2.4, spin: 2.0, scratch: 3.4, flex: 2.8, tablet: 6.4 };
  // Only the very first wave says anything ("Hi!", above the robot's head, on its left); every other move is silent.
  const SAY = { wave: ['Hi!', null] };
  let greeted = false;
  let act = { name: 'idle', t: 0, len: 2, tx: 0, said: false };
  let last = 'wave';
  function begin(name) {
    act = { name, t: 0, len: name === 'idle' ? 1.6 + Math.random() * 2.4 : ACTS[name], tx: 0, said: false };
    if (name === 'walk') {
      const far = x > 0 ? -WALK_X : WALK_X;
      act.tx = Math.random() < 0.65 ? far : (Math.random() * 2 - 1) * WALK_X;
      if (Math.abs(act.tx - x) < 0.45) act.tx = far;
    }
    const s = SAY[name];
    if (s && onSay && !greeted) { greeted = true; onSay(s[0], s[1], 3200); }
    if (name !== 'idle') last = name;
  }
  function wave() { if (act.name !== 'wave') begin('wave'); }
  const MENU = ['walk', 'walk', 'dance', 'sit', 'jump', 'spin', 'scratch', 'flex', 'wave', 'tablet', 'tablet'];
  function pickNext() {
    let n; do { n = MENU[Math.floor(Math.random() * MENU.length)]; } while (n === last);
    begin(n);
  }

  function legsStand() { T.hl = T.hr = 0; T.kl = T.kr = 0; }

  function plan(dt) {
    T = { ...DEF };
    const a = act, tt = a.t;
    // always a little alive: breathing
    T.y = Math.sin(t * 2.2) * 0.012;
    switch (a.name) {
      case 'idle':
        T.rz = Math.sin(t * 0.8) * 0.025;
        if (a.t >= a.len) { if (!reduce && !over) pickNext(); else a.t = 0; }
        break;

      case 'wave': {
        const p = tt / a.len;
        let up = Math.min(1, p * 5, (1 - p) * 5);
        up = smooth(clamp(up, 0, 1));
        T.upR = 0.22 + up * 2.35;
        T.sxR = -up * 0.15;
        T.elR = 0.1 + Math.sin(tt * 11) * 0.55 * up;
        T.eye = 1 + 0.18 * up;
        T.hz = Math.sin(tt * 5.5) * 0.06 * up;
        if (tt >= a.len) begin('idle');
        break;
      }

      case 'walk': {
        const dx = a.tx - x, dir = dx >= 0 ? 1 : -1;
        const arrived = Math.abs(dx) < 0.03;
        if (!arrived) { x += dir * Math.min(Math.abs(dx), 0.72 * dt); phase += dt * 9; }
        T.ry = arrived ? 0 : dir * 1.05;
        const s = Math.sin(phase), c = Math.cos(phase);
        if (!arrived) {
          T.hl = -s * 0.7; T.hr = s * 0.7;
          T.kl = 0.9 * Math.max(0, c); T.kr = 0.9 * Math.max(0, -c);
          T.sxL = s * 0.6; T.sxR = -s * 0.6;
          T.y += Math.abs(s) * 0.05;
          T.lean = 0.05;
          T.hz = s * 0.03;
        }
        if (arrived && tt > 0.1) begin('idle');
        break;
      }

      case 'sit': {
        const sitting = tt > 0.5 && tt < 6.3;
        if (sitting) {
          T.y = -0.62; T.hl = T.hr = -1.45; T.kl = T.kr = 0.12;
          T.sxL = T.sxR = -0.5; T.upL = T.upR = 0.18; T.elL = T.elR = 0.35;
          T.ry = 0.35; T.lean = 0.04;
          if (tt < 2.0) { T.hy = Math.sin(tt * 2.2) * 0.45; }                       // looks around
          else if (tt < 5.0) {                                                       // dozes off
            T.eye = 0.08; T.hx = 0.5; T.hz = Math.sin(tt * 1.4) * 0.07;
            T.y += Math.sin(tt * 1.6) * 0.015;
          } else if (tt < 5.5) { T.eye = 1.55; T.y += 0.05; T.hx = -0.1; }          // wakes with a start
        } else if (tt >= 6.3) { T.hy = 0; }
        if (tt >= a.len) begin('idle');
        break;
      }

      case 'dance': {
        const w = tt * TAU * 2.2, s = Math.sin(w), c = Math.cos(w);
        T.y += Math.abs(s) * 0.12;
        T.hl = -0.45 + s * 0.35; T.hr = -0.45 - s * 0.35;
        T.kl = 0.5 + Math.max(0, -s) * 0.5; T.kr = 0.5 + Math.max(0, s) * 0.5;
        T.upL = 1.0 + s * 0.9; T.upR = 1.0 - s * 0.9;
        T.elL = 0.6 + c * 0.4; T.elR = 0.6 - c * 0.4;
        T.rz = s * 0.12; T.ry = Math.sin(w * 0.5) * 0.5; T.hz = -s * 0.12; T.hx = Math.abs(c) * 0.1;
        if (tt >= a.len) begin('idle');
        break;
      }

      case 'jump': {
        const per = 1.2, u = (tt % per) / per;
        let y = 0, crouch = 0, air = 0;
        if (u < 0.22) crouch = Math.sin((u / 0.22) * Math.PI / 2);
        else if (u < 0.82) { const v = (u - 0.22) / 0.6; y = 0.8 * 4 * v * (1 - v); air = 1; }
        else crouch = 1 - (u - 0.82) / 0.18 > 0 ? (1 - (u - 0.82) / 0.18) * 0.8 : 0;
        T.y += y - crouch * 0.16;
        if (air) { T.hl = -0.35; T.hr = -0.2; T.kl = 0.7; T.kr = 0.55; T.upL = T.upR = 2.5; T.elL = T.elR = 0.2; T.eye = 1.3; }
        else { T.hl = T.hr = -crouch * 0.75; T.kl = T.kr = crouch * 1.3; T.sxL = T.sxR = crouch * 0.5; T.upL = T.upR = 0.22 + crouch * 0.1; T.lean = crouch * 0.1; }
        if (tt >= a.len) begin('idle');
        break;
      }

      case 'spin': {
        const p = clamp(tt / a.len, 0, 1);
        spinning = true;
        robot.rotation.y = smooth(p) * TAU * 2;
        T.y += Math.sin(p * Math.PI) * 0.4;
        T.upL = T.upR = 1.4; T.elL = T.elR = 0.15;
        T.hl = -0.2; T.hr = 0.1; T.kl = 0.5; T.kr = 0.2;
        T.eye = 1.25;
        if (tt >= a.len) { spinning = false; robot.rotation.y = 0; P.ry = 0; begin('idle'); }
        break;
      }

      case 'scratch': {
        const g = smooth(clamp(Math.min(tt / 0.4, (a.len - tt) / 0.4), 0, 1));
        T.upR = 0.22 + g * 2.1; T.elR = 0.1 + g * (1.35 + Math.sin(tt * 14) * 0.16);
        T.hz = -0.18 * g; T.hy = Math.sin(tt * 1.5) * 0.25 * g; T.hx = -0.12 * g;
        T.eye = 1 - 0.25 * g; T.rz = 0.03 * g;
        if (tt >= a.len) begin('idle');
        break;
      }

      case 'flex': {
        const g = smooth(clamp(Math.min(tt / 0.35, (a.len - tt) / 0.35), 0, 1));
        const pump = Math.sin(tt * 9) * 0.5 + 0.5;
        T.upL = T.upR = 0.22 + g * 1.35;
        T.elL = T.elR = 0.1 + g * (1.15 + pump * 0.3);
        T.hl = -0.12 * g; T.hr = -0.12 * g; T.kl = T.kr = 0.25 * g;
        T.y += g * pump * 0.05 - g * 0.04;
        T.hx = -0.15 * g; T.eye = 1 + 0.2 * g;
        if (tt >= a.len) begin('idle');
        break;
      }
      case 'tablet': {
        const on = tt > 0.15 && tt < a.len - 0.7;
        T.tb = on ? 1 : 0;
        if (on) {
          const touching = tt > 0.9 && ((tt - 0.9) * 1.7) % 1 < 0.55;
          const cyc = ((tt - 0.9) * 1.7) % 1;
          const u = tt <= 0.9 ? 0 : touching ? cyc / 0.55 : 1 - (cyc - 0.55) / 0.45;     // a finger swipe up, lift, back down
          tgtR.set(0.32, -0.28 + 0.48 * u, touching ? 0.72 : 0.86);
          if (touching) screenTex.offset.y -= dt * 0.76;
          T.hx = 0.3; T.eye = 0.8; T.hz = Math.sin(tt * 1.3) * 0.04; T.lean = 0.04;
        }
        if (tt >= a.len) begin('idle');
        break;
      }
      default: begin('idle');
    }
  }

  // two-bone arm IK (shoulder -> elbow -> hand centre) so the hands really reach the tablet; targets are in the robot's own space
  const V = THREE.Vector3, QT = THREE.Quaternion;
  const tgtL = new V(-0.5, -0.1, 0.4), tgtR = new V(0.32, -0.1, 0.72);
  const _S = new V(), _d = new V(), _p = new V(), _e = new V(), _u = new V(), _f = new V(), _down = new V(0, -1, 0), _q = new QT();
  function ik(arm, side, target) {
    const L1 = 0.52, L2 = 0.46;
    _S.copy(arm.shoulder.position);
    _d.copy(target).sub(_S);
    const D = clamp(_d.length(), 0.2, L1 + L2 - 0.03);
    _d.normalize();
    const al = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - al * al));
    _p.set(side * 0.6, -1, -0.25).normalize();
    _p.addScaledVector(_d, -_p.dot(_d)).normalize();                 // elbow bends outwards and down
    _e.copy(_S).addScaledVector(_d, al).addScaledVector(_p, h);
    _u.copy(_e).sub(_S).normalize();
    arm.ikS.setFromUnitVectors(_down, _u);
    _f.copy(_S).addScaledVector(_d, D).sub(_e).normalize().applyQuaternion(_q.copy(arm.ikS).invert());
    arm.ikE.setFromUnitVectors(_down, _f);
  }

  let raf = 0, lastT = 0, disposed = false, nextBlink = 2.5, blink = -1;

  function pose(dt) {
    t += dt;
    act.t += dt;
    plan(dt);
    const kk = 1 - Math.exp(-dt * (act.name === 'sit' ? 9 : 16));
    for (const k in P) { if (k === 'ry' && spinning) continue; P[k] += (T[k] - P[k]) * kk; }
    const lk = 1 - Math.pow(0.0025, dt);
    look.x += (look.tx - look.x) * lk; look.y += (look.ty - look.y) * lk;

    robot.position.set(x, P.y, 0);
    if (!spinning) robot.rotation.y = P.ry + look.x * 0.3;
    robot.rotation.z = P.rz;
    robot.rotation.x = P.lean;
    halo.position.x = x;
    const lift = clamp(P.y + 0.62, 0, 2);                       // the shadow shrinks as it jumps and grows as it sits
    halo.scale.setScalar(clamp(1 - Math.max(0, P.y) * 0.45, 0.5, 1));
    halo.material.opacity = 0.2 - clamp(P.y, 0, 0.8) * 0.12;
    void lift;

    head.rotation.set(look.y + P.hx, look.x * 0.7 + P.hy, P.hz + Math.sin(t * 1.3) * 0.02);
    ball.material.emissiveIntensity = 0.6 + Math.sin(t * 4) * 0.4;

    armL.shoulder.rotation.set(P.sxL, 0, -P.upL);
    armL.elbow.rotation.z = -P.elL;
    armR.shoulder.rotation.set(P.sxR, 0, P.upR);
    armR.elbow.rotation.z = P.elR;
    legL.hip.rotation.x = P.hl; legL.knee.rotation.x = P.kl; legL.ankle.rotation.x = -(P.hl + P.kl) * 0.7;
    legR.hip.rotation.x = P.hr; legR.knee.rotation.x = P.kr; legR.ankle.rotation.x = -(P.hr + P.kr) * 0.7;

    // the tablet: pops up as the arms reach for it
    if (P.tb > 0.004) {
      ik(armL, -1, tgtL); ik(armR, 1, tgtR);
      const w = clamp(P.tb, 0, 1);
      armL.shoulder.quaternion.slerp(armL.ikS, w); armL.elbow.quaternion.slerp(armL.ikE, w);
      armR.shoulder.quaternion.slerp(armR.ikS, w); armR.elbow.quaternion.slerp(armR.ikE, w);
    }
    tablet.visible = P.tb > 0.02;
    tablet.scale.setScalar(Math.max(0.001, smooth(clamp(P.tb, 0, 1))));

    // blinking (not while the eyes are shut on purpose)
    nextBlink -= dt;
    if (nextBlink <= 0 && blink < 0 && P.eye > 0.5) { blink = 0; nextBlink = 2.5 + Math.random() * 3; }
    let by = P.eye;
    if (blink >= 0) { blink += dt; by *= Math.max(0.1, 1 - Math.sin((blink / 0.18) * Math.PI)); if (blink >= 0.18) blink = -1; }
    eyeL.scale.y = eyeR.scale.y = by;
  }

  function render() { renderer.render(scene, camera); }

  function tick(now) {
    raf = 0;
    if (disposed) return;
    if (light && lastT && now - lastT < 30) { raf = requestAnimationFrame(tick); return; }   // weak phones: 30 frames a second is plenty
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
    lastT = now;
    pose(dt);
    render();
    raf = requestAnimationFrame(tick);
  }
  function run() { if (!raf && !disposed && !document.hidden) { lastT = 0; raf = requestAnimationFrame(tick); } }
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!reduce) run(); };
  document.addEventListener('visibilitychange', onVis);

  const onLostCtx = (e) => { e.preventDefault(); dispose(); if (onLost) onLost(); };
  canvas.addEventListener('webglcontextlost', onLostCtx);

  if (reduce) {
    pose(0.016); render();                // one still frame; a short wave only on hover (its own small loop)
    const still = () => { if (disposed) return; let n = 0; const step = () => { if (disposed) return; pose(0.03); render(); if (act.name === 'wave' && n++ < 120) requestAnimationFrame(step); }; step(); };
    canvas.addEventListener('pointerenter', still);
  } else {
    run();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVis);
    canvas.removeEventListener('pointerenter', onEnter);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('webglcontextlost', onLostCtx);
    geos.forEach((g) => g.dispose());
    [shell, trim, glass, glow, gold, joint, cheekMat, tabMat, screenMat, halo.material].forEach((m) => m.dispose());
    screenTex.dispose();
    if (scene.environment) scene.environment.dispose();
    if (pmrem) pmrem.dispose();
    renderer.dispose();
  }
  return { wave, dispose };
}
