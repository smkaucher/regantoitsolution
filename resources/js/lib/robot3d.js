/* The little AI robot in the bottom-right corner (Three.js). Our own model, built from simple shapes: a brushed-silver
   metal body and head, a dark glass visor with two glowing eyes and a smile, a teal antenna, a glowing chest light,
   dark grey joints, two arms and two legs.

   It lives there: it looks towards the mouse, blinks, and between idle moments does something on its own: waves "hi",
   walks along the corner, sits down for a nap (zzz), dances, jumps, spins, scratches its head or flexes. Hovering it
   makes it wave. Each activity can say a short line in the speech bubble (onSay).

   bootRobot({ canvas, onSay, onLost }) -> { wave(), dispose() } or null when there is no WebGL.
   Three.js is bundled into this file's own chunk, so it only loads after the page has finished loading.
   With reduced motion it draws one still frame and only waves (briefly) on hover. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (u) => u * u * (3 - 2 * u);
const TAU = Math.PI * 2;
const WALK_X = 0.95;       // how far it strolls to each side (model units)
const GROUND = -1.53;      // the floor under its feet

export function bootRobot({ canvas, onSay, onLost }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.4, 8.6);
  camera.lookAt(0, 0.3, 0);

  const key = new THREE.DirectionalLight(0xffffff, 1.3);
  key.position.set(2.5, 4, 5);
  scene.add(key);

  const shell = new THREE.MeshStandardMaterial({ color: 0xcfd4d9, roughness: 0.32, metalness: 0.88 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8e979f, roughness: 0.36, metalness: 0.85 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b1c2a, roughness: 0.08, metalness: 0.6 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x6af0ff });
  const gold = new THREE.MeshStandardMaterial({ color: 0x0a7ba6, roughness: 0.3, metalness: 0.5, emissive: 0x04384d });
  const joint = new THREE.MeshStandardMaterial({ color: 0x4a5057, roughness: 0.5, metalness: 0.7 });
  const geos = [];
  const geo = (g) => { geos.push(g); return g; };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo(g), m); o.position.set(x, y, z); return o; };

  const robot = new THREE.Group();
  scene.add(robot);

  // body: a strong V-shape (broad chest and shoulders, narrower waist), pecs, abs, and the chest light between the pecs
  const body = mesh(new RoundedBoxGeometry(0.8, 0.85, 0.62, 5, 0.22), shell, 0, -0.2, 0);   // waist / abs block
  robot.add(body);
  const chestBlock = mesh(new RoundedBoxGeometry(1.26, 0.6, 0.8, 6, 0.26), shell, 0, 0.2, 0);
  body.add(chestBlock);
  for (const s of [-1, 1]) {
    const pec = mesh(new THREE.SphereGeometry(1, 20, 16), shell, s * 0.34, 0.2, 0.3);       // pectoral
    pec.scale.set(0.3, 0.22, 0.17);
    body.add(pec);
    const trap = mesh(new THREE.SphereGeometry(1, 16, 12), shell, s * 0.42, 0.52, -0.02);    // trapezius, rising to the neck
    trap.scale.set(0.3, 0.14, 0.26);
    body.add(trap);
    const lat = mesh(new THREE.SphereGeometry(1, 16, 12), trim, s * 0.5, 0.05, -0.12);       // lat flare behind the arms
    lat.scale.set(0.16, 0.3, 0.2);
    body.add(lat);
  }
  const abs = mesh(new RoundedBoxGeometry(0.34, 0.5, 0.1, 3, 0.04), trim, 0, -0.05, 0.3);     // abs plate
  body.add(abs);
  const chest = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 28), glow, 0, 0.2, 0.43);
  chest.rotation.x = Math.PI / 2;
  body.add(chest);
  body.add(mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 24), trim, 0, -0.42, 0)); // belt

  // head (turns towards the mouse): shell, visor, eyes, mouth, ears, antenna
  const head = new THREE.Group();
  head.position.set(0, 0.95, 0);
  robot.add(head);
  head.add(mesh(new RoundedBoxGeometry(1.45, 1.1, 1.05, 6, 0.36), shell));
  head.add(mesh(new RoundedBoxGeometry(1.15, 0.7, 0.2, 5, 0.18), glass, 0, 0.02, 0.45));
  const eyeG = geo(new THREE.CapsuleGeometry(0.075, 0.12, 6, 12));
  const eyeL = new THREE.Mesh(eyeG, glow), eyeR = new THREE.Mesh(eyeG, glow);
  eyeL.position.set(-0.26, 0.06, 0.56); eyeR.position.set(0.26, 0.06, 0.56);
  head.add(eyeL, eyeR);
  const mouth = mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 20, Math.PI), glow, 0, -0.13, 0.56);
  mouth.rotation.z = Math.PI;
  head.add(mouth);
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 24), trim, s * 0.76, 0, 0);
    ear.rotation.z = Math.PI / 2;
    head.add(ear);
  }
  head.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10), joint, 0, 0.72, 0));
  const ball = mesh(new THREE.SphereGeometry(0.1, 20, 20), gold, 0, 0.93, 0);
  head.add(ball);

  // arms: shoulder pivot -> upper arm -> elbow pivot -> forearm + hand (big deltoid, bicep and forearm, a heavy fist)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.82, 0.07, 0);
    shoulder.add(mesh(new THREE.SphereGeometry(0.2, 20, 20), joint));
    const delt = mesh(new THREE.SphereGeometry(1, 20, 16), shell, 0, 0.02, 0);                // deltoid cap
    delt.scale.set(0.25, 0.24, 0.25);
    shoulder.add(delt);
    shoulder.add(mesh(new THREE.CapsuleGeometry(0.155, 0.32, 8, 18), shell, 0, -0.27, 0));      // upper arm
    const bicep = mesh(new THREE.SphereGeometry(1, 20, 16), shell, 0, -0.22, 0.05);            // bicep bulge
    bicep.scale.set(0.2, 0.24, 0.2);
    shoulder.add(bicep);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.52, 0);
    elbow.add(mesh(new THREE.SphereGeometry(0.12, 16, 16), joint));
    elbow.add(mesh(new THREE.CapsuleGeometry(0.125, 0.24, 8, 18), shell, 0, -0.2, 0));         // forearm
    const fore = mesh(new THREE.SphereGeometry(1, 18, 14), shell, 0, -0.12, 0.02);             // forearm muscle
    fore.scale.set(0.17, 0.22, 0.17);
    elbow.add(fore);
    elbow.add(mesh(new THREE.SphereGeometry(0.21, 22, 22), trim, 0, -0.47, 0));                // fist
    shoulder.add(elbow);
    robot.add(shoulder);
    return { shoulder, elbow };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // legs: hip pivot (under the body) -> thigh -> knee pivot -> shin -> ankle pivot -> foot (thick thighs, calves and boots)
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.3, -0.62, 0);
    hip.add(mesh(new THREE.SphereGeometry(0.17, 18, 18), joint));
    hip.add(mesh(new THREE.CapsuleGeometry(0.15, 0.2, 8, 18), shell, 0, -0.2, 0));              // thigh
    const quad = mesh(new THREE.SphereGeometry(1, 18, 14), shell, 0, -0.17, 0.05);             // quad muscle
    quad.scale.set(0.2, 0.27, 0.2);
    hip.add(quad);
    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    knee.add(mesh(new THREE.SphereGeometry(0.14, 16, 16), joint));
    knee.add(mesh(new THREE.CapsuleGeometry(0.12, 0.2, 8, 18), shell, 0, -0.2, 0));            // shin
    const calf = mesh(new THREE.SphereGeometry(1, 18, 14), shell, 0, -0.13, -0.04);            // calf muscle
    calf.scale.set(0.16, 0.22, 0.17);
    knee.add(calf);
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.4, 0);
    ankle.add(mesh(new RoundedBoxGeometry(0.38, 0.2, 0.54, 4, 0.09), trim, 0, -0.015, 0.1));
    knee.add(ankle);
    hip.add(knee);
    robot.add(hip);
    return { hip, knee, ankle };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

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
  };
  const P = { ...DEF };
  let T = { ...DEF };
  let x = 0;                                    // where it stands along the corner
  let t = 0;                                    // clock
  let phase = 0;                                // walking cycle
  let spinning = false;

  const ACTS = { idle: 0, wave: 2.6, walk: 99, sit: 7.4, dance: 4.6, jump: 2.4, spin: 2.0, scratch: 3.4, flex: 2.8 };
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
  const MENU = ['walk', 'walk', 'dance', 'sit', 'jump', 'spin', 'scratch', 'flex', 'wave'];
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
      default: begin('idle');
    }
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
    [shell, trim, glass, glow, gold, joint, halo.material].forEach((m) => m.dispose());
    if (scene.environment) scene.environment.dispose();
    pmrem.dispose();
    renderer.dispose();
  }
  return { wave, dispose };
}
