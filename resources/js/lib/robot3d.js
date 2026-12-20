/* The little AI robot in the bottom-right corner (Three.js). Our own model, built from simple shapes: a glossy pearl-white
   body and head, a dark glass visor with two glowing eyes and a smile, a teal antenna, a glowing chest light,
   dark grey joints, two arms and two legs.

   It lives there: it looks towards the mouse, blinks, and between idle moments does something on its own: waves "hi",
   walks along the corner, sits down for a nap (zzz), dances, jumps, spins, scratches its head, flexes, or takes out a big
   tablet and scrolls it (headphones on). [Now: one hello jump, the tablet scroll, then a loop of listening to a song, dancing
   and walking, with the tablet always in its left hand.] Weak phones get a lighter 3D (no environment map, fewer segments, 30 fps). Hovering it
   makes it wave. Each activity can say a short line in the speech bubble (onSay).

   bootRobot({ canvas, onSay, onLost }) -> { wave(), dispose() } or null when there is no WebGL.
   Three.js is bundled into this file's own chunk, so it only loads after the page has finished loading.
   With reduced motion it draws one still frame and nothing moves. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lowEnd } from './perf';
import { isDoomsday } from './siteTheme';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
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

  // Doomsday theme: a dark gunmetal robot with green glowing eyes, chest light and antenna, lit green from behind
  const dd = isDoomsday();
  const rim = new THREE.DirectionalLight(dd ? 0x3dff8f : 0x7fd8ff, dd ? 1.8 : 1.2);   // cool rim light from behind-left: a soft glow along the edges
  rim.position.set(-3, 2, -4);
  scene.add(rim);
  scene.add(dd ? new THREE.HemisphereLight(0xdfe8e3, 0x10301f, 1.1) : new THREE.HemisphereLight(0xffffff, 0xbfd9e8, 1.4));   // soft fill so the white shell reads white, not grey

  // fewer segments on weak phones: the shapes look the same at this size, but cost half as much to draw
  const q = (n) => (light ? Math.max(5, Math.round(n * 0.55)) : n);

  // glossy pearl-white shell, brand-teal joints, a deep navy glass visor, glowing cyan eyes and a little blush
  // (weak devices get plain standard materials: no clear-coat pass and no environment map)
  const SHELL = dd ? 0x5d6663 : 0xf4f7fa;
  const shell = light
    ? new THREE.MeshStandardMaterial({ color: SHELL, roughness: dd ? 0.4 : 0.35, metalness: dd ? 0.7 : 0.05 })
    : new THREE.MeshPhysicalMaterial({ color: SHELL, roughness: dd ? 0.32 : 0.24, metalness: dd ? 0.75 : 0.08, clearcoat: dd ? 0.4 : 1, clearcoatRoughness: dd ? 0.3 : 0.12 });
  const trim = new THREE.MeshStandardMaterial({ color: dd ? 0x2c3331 : 0xb7cad6, roughness: 0.3, metalness: dd ? 0.7 : 0.45 });
  const glass = new THREE.MeshStandardMaterial({ color: dd ? 0x020504 : 0x06141f, roughness: 0.08, metalness: 0.5 });
  const glow = new THREE.MeshBasicMaterial({ color: dd ? 0x3dff8f : 0x7ff3ff });
  const gold = new THREE.MeshStandardMaterial(dd ? { color: 0x2ee87a, roughness: 0.3, metalness: 0.3, emissive: 0x1fb85c } : { color: 0x0a7ba6, roughness: 0.3, metalness: 0.5, emissive: 0x04384d });
  const joint = new THREE.MeshStandardMaterial({ color: dd ? 0x1e2422 : 0x1d7da3, roughness: dd ? 0.45 : 0.34, metalness: dd ? 0.7 : 0.55 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff9fb8, transparent: true, opacity: dd ? 0 : 0.6, visible: !dd });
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
  const eyeG = geo(dd ? new THREE.CapsuleGeometry(0.12, 0.02, 4, q(16)) : new THREE.CapsuleGeometry(0.085, 0.14, 4, q(12)));   // Doomsday: big round eyes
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
  robot.add(tablet);

  // music notes: two tiny canvas pictures used as sprites, shown only while a song plays
  function noteTex(ch) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1d7da3';
    g.fillText(ch, 32, 34);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  }
  const noteTexs = [noteTex('\u266A'), noteTex('\u266B')];
  const notes = [0, 1, 2, 3].map((i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTexs[i % 2], transparent: true, opacity: 0, depthWrite: false }));
    sp.scale.set(0.36, 0.36, 1);
    sp.visible = false;
    robot.add(sp);
    return sp;
  });

  // the music player shown on the tablet while a song plays: a spinning record, dancing equaliser bars and a moving progress
  // bar, redrawn on a small canvas a few times a second (and only while the song plays)
  const musicCanvas = document.createElement('canvas');
  musicCanvas.width = 256; musicCanvas.height = 320;
  const mg = musicCanvas.getContext('2d');
  const musicTex = new THREE.CanvasTexture(musicCanvas);
  musicTex.colorSpace = THREE.SRGBColorSpace;
  let showingMusic = false, mFrame = 0;
  const mrr = (x, y, w, h, r, fill) => { mg.fillStyle = fill; mg.beginPath(); if (mg.roundRect) mg.roundRect(x, y, w, h, r); else mg.rect(x, y, w, h); mg.fill(); };
  function drawMusic(tm) {
    const bg = mg.createLinearGradient(0, 0, 0, 320); bg.addColorStop(0, '#0c2233'); bg.addColorStop(1, '#14506b');
    mg.fillStyle = bg; mg.fillRect(0, 0, 256, 320);
    mg.save(); mg.translate(128, 100); mg.rotate(tm * 1.6);                          // the record, spinning
    mg.fillStyle = '#0a1620'; mg.beginPath(); mg.arc(0, 0, 70, 0, TAU); mg.fill();
    mg.strokeStyle = 'rgba(127,243,255,.25)'; mg.lineWidth = 2;
    for (const r of [58, 48, 38]) { mg.beginPath(); mg.arc(0, 0, r, 0, TAU); mg.stroke(); }
    const lab = mg.createLinearGradient(-26, -26, 26, 26); lab.addColorStop(0, '#2f8fb5'); lab.addColorStop(1, '#7ff3ff');
    mg.fillStyle = lab; mg.beginPath(); mg.arc(0, 0, 26, 0, TAU); mg.fill();
    mg.fillStyle = '#0a1620'; mg.beginPath(); mg.arc(0, 0, 5, 0, TAU); mg.fill();
    mg.strokeStyle = 'rgba(255,255,255,.55)'; mg.lineWidth = 5; mg.beginPath(); mg.arc(0, 0, 64, 0.3, 1.0); mg.stroke();   // a shine, so the spin shows
    mg.restore();
    mrr(54, 188, 148, 11, 5, 'rgba(255,255,255,.92)'); mrr(86, 208, 84, 7, 3, 'rgba(255,255,255,.45)');
    for (let i = 0; i < 16; i++) {                                                   // equaliser bars
      const h = 8 + (Math.abs(Math.sin(tm * 5.2 + i * 0.8)) * 0.6 + Math.abs(Math.sin(tm * 3.3 + i * 1.7)) * 0.4) * 44;
      mrr(24 + i * 14, 262 - h, 9, h, 3, i % 3 === 0 ? '#7ff3ff' : '#4cc3e6');
    }
    mrr(28, 276, 200, 5, 2, 'rgba(255,255,255,.2)');                                 // progress
    const pw = 200 * ((tm * 0.04) % 1);
    mrr(28, 276, pw, 5, 2, '#7ff3ff');
    mg.fillStyle = '#fff'; mg.beginPath(); mg.arc(28 + pw, 278.5, 6, 0, TAU); mg.fill();
    mrr(116, 292, 8, 20, 2, '#fff'); mrr(134, 292, 8, 20, 2, '#fff');               // pause button: it is playing
    mg.fillStyle = 'rgba(255,255,255,.8)';
    mg.beginPath(); mg.moveTo(84, 302); mg.lineTo(98, 293); mg.lineTo(98, 311); mg.fill();
    mg.beginPath(); mg.moveTo(172, 302); mg.lineTo(158, 293); mg.lineTo(158, 311); mg.fill();
    musicTex.needsUpdate = true;
  }

  // soft shadow on the floor
  const halo = mesh(new THREE.CircleGeometry(0.8, 32), new THREE.MeshBasicMaterial({ color: dd ? 0x2ee87a : 0x0a2f4a, transparent: true, opacity: dd ? 0.18 : 0.2 }), 0, GROUND - 0.02, 0);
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
  const onMove = (e) => {
    if (e.pointerType === 'touch') return;
    const r = canvas.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / Math.max(260, window.innerWidth * 0.4);
    const dy = (e.clientY - (r.top + r.height * 0.35)) / Math.max(260, window.innerHeight * 0.4);
    look.tx = clamp(dx, -1, 1) * 0.55;
    look.ty = clamp(dy, -1, 1) * 0.3;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('resize', resize);

  /* ---------- Pose: every joint has a current value P and a wanted value T; the activity sets T each frame ---------- */
  const DEF = {
    y: 0, ry: 0, rz: 0, lean: 0,                // whole robot: height, turn, roll, lean forward
    hl: 0, hr: 0, kl: 0, kr: 0,                 // hips and knees (x rotation, negative = forward)
    upL: 0.22, upR: 0.22, sxL: 0, sxR: 0,       // arms: raised sideways / swung forward (negative = forward)
    elL: 0.1, elR: 0.1,                         // elbow bend
    hx: 0, hz: 0, hy: 0,                        // head: nod, tilt, extra turn
    eye: 1,                                     // eye height (1 = open, 0.08 = shut)
    nt: 0,                                      // music notes: 0 = none, 1 = floating up
    tb: 0,                                      // tablet: 0 = away, 1 = held up (both arms reach it)
  };
  const P = { ...DEF };
  let T = { ...DEF };
  let x = 0;                                    // where it stands along the corner
  let t = 0;                                    // clock
  let phase = 0;                                // walking cycle
  let spinning = false;
  let bob = 0;                                  // the tablet bouncing in the hand (dance)

  // The show: a hello jump, the tablet scroll, then a loop of: turn to itself + scroll + play a song and listen, dance, walk about
  // (the tablet is always in its left hand). Nothing else.
  const ACTS = { idle: 0, walk: 99, dance: 4.6, jump: 1.5, tablet: 6.4, music: 12 };
  const SAY = { jump: ['Hi!', null] };          // the hello jump says "Hi!" once, above the robot's head
  let greeted = false;
  let act = { name: 'idle', t: 0, len: 1.2, tx: 0, said: false };
  function begin(name) {
    act = { name, t: 0, len: name === 'idle' ? 0.5 + Math.random() * 0.5 : ACTS[name], tx: 0, said: false };
    if (name === 'walk') {
      const far = x > 0 ? -WALK_X : WALK_X;
      act.tx = Math.random() < 0.65 ? far : (Math.random() * 2 - 1) * WALK_X;
      if (Math.abs(act.tx - x) < 0.45) act.tx = far;
    }
    const s = SAY[name];
    if (s && onSay && !greeted) { greeted = true; onSay(s[0], s[1], 3200); }
  }
  const INTRO = ['jump', 'tablet'];
  const LOOP = ['music', 'dance', 'walk', 'tablet'];
  let step = 0;
  function pickNext() { begin(step < INTRO.length ? INTRO[step] : LOOP[(step - INTRO.length) % LOOP.length]); step++; }
  function wave() { if (step === 0) pickNext(); }     // the page calls this once the robot has appeared: start the show

  function legsStand() { T.hl = T.hr = 0; T.kl = T.kr = 0; }

  function plan(dt) {
    T = { ...DEF };
    bob = 0;
    const a = act, tt = a.t;
    // always a little alive: breathing
    T.y = Math.sin(t * 2.2) * 0.012;
    switch (a.name) {
      case 'idle':
        T.rz = Math.sin(t * 0.8) * 0.025;
        if (a.t >= a.len && !reduce) pickNext();
        break;

      case 'walk': {
        const dx = a.tx - x, dir = dx >= 0 ? 1 : -1;
        const arrived = Math.abs(dx) < 0.03;
        if (!arrived) { x += dir * Math.min(Math.abs(dx), 0.72 * dt); phase += dt * 9; }
        T.ry = arrived ? 0 : dir * 1.05;
        const s = Math.sin(phase), c = Math.cos(phase);
        if (!arrived) {
          T.hl = -s * 0.7; T.hr = s * 0.7;
          T.kl = 0.9 * Math.max(0, c); T.kr = 0.9 * Math.max(0, -c);
          T.sxR = -s * 0.6;                       // the right arm swings; the left hand carries the tablet
          T.y += Math.abs(s) * 0.05;
          T.lean = 0.05;
          T.hz = s * 0.03;
        }
        if (arrived && tt > 0.1) begin('idle');
        break;
      }

      case 'dance': {
        const w = tt * TAU * 2.2, s = Math.sin(w), c = Math.cos(w);
        T.y += Math.abs(s) * 0.12;
        bob = Math.abs(s) * 0.1;                  // the tablet bounces with the beat
        T.hl = -0.45 + s * 0.35; T.hr = -0.45 - s * 0.35;
        T.kl = 0.5 + Math.max(0, -s) * 0.5; T.kr = 0.5 + Math.max(0, s) * 0.5;
        T.upR = 1.0 - s * 0.9;
        T.elR = 0.6 - c * 0.4;
        T.rz = s * 0.12; T.ry = Math.sin(w * 0.5) * 0.5; T.hz = -s * 0.12; T.hx = Math.abs(c) * 0.1;
        if (tt >= a.len) begin('idle');
        break;
      }

      case 'jump': {                              // the hello jump: one big hop with the right hand waving in the air
        const per = 1.2, u = clamp(tt / per, 0, 1);
        let y = 0, crouch = 0, air = 0;
        if (u < 0.22) crouch = Math.sin((u / 0.22) * Math.PI / 2);
        else if (u < 0.82) { const v = (u - 0.22) / 0.6; y = 0.8 * 4 * v * (1 - v); air = 1; }
        else crouch = (1 - (u - 0.82) / 0.18) * 0.8;
        T.y += y - crouch * 0.16;
        if (air) { T.hl = -0.35; T.hr = -0.2; T.kl = 0.7; T.kr = 0.55; T.upR = 2.5; T.elR = 0.2 + Math.sin(tt * 22) * 0.45; T.eye = 1.3; T.hz = Math.sin(tt * 14) * 0.06; }
        else { T.hl = T.hr = -crouch * 0.75; T.kl = T.kr = crouch * 1.3; T.sxL = T.sxR = crouch * 0.5; T.lean = crouch * 0.1; }
        if (tt >= a.len) begin('idle');
        break;
      }

      case 'tablet': {                            // lift the tablet and scroll it with the right hand
        const on = tt > 0.15 && tt < a.len - 0.7;
        T.tb = on ? 1 : 0;
        if (on) {
          swipe(tt - 0.9, dt);
          T.hx = 0.3; T.eye = 0.8; T.hz = Math.sin(tt * 1.3) * 0.04; T.lean = 0.04;
        }
        if (tt >= a.len) begin('idle');
        break;
      }

      case 'music': {                             // turn towards itself, scroll, press play, then close its eyes and listen
        const on = tt > 0.15 && tt < a.len - 0.9;
        T.tb = on ? 1 : 0;
        if (on) {
          T.ry = 0.55; T.hx = 0.28; T.lean = 0.04;
          if (tt < 4.2) {
            swipe(tt - 0.9, dt);
            T.eye = 0.8;
          } else if (tt < 4.8) {                  // a tap on the play button
            const p = smooth(clamp((tt - 4.2) / 0.3, 0, 1)) * (1 - smooth(clamp((tt - 4.5) / 0.3, 0, 1)));
            tgtR.set(0.0, -0.42, 0.9 - p * 0.17);
            T.eye = 0.8;
          } else {                                // listening: eyes shut, notes floating, a gentle sway to the beat
            tgtR.set(0.66, -0.15, 0.42);
            const b = Math.sin(tt * 3.3);
            T.eye = 0.15; T.nt = 1;
            T.rz = b * 0.05; T.hz = Math.sin(tt * 3.3 + 1) * 0.12;
            T.y += Math.abs(b) * 0.035;
            T.hl = T.hr = -0.06 * Math.abs(b); T.kl = T.kr = 0.12 * Math.abs(b);
            screenTex.offset.y -= dt * 0.08;
          }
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
  // a finger swipe up the screen, lift, back down; k = seconds since swiping began
  function swipe(k, dt) {
    const cyc = (k * 1.7) % 1, touching = k > 0 && cyc < 0.55;
    const u = k <= 0 ? 0 : touching ? cyc / 0.55 : 1 - (cyc - 0.55) / 0.45;
    tgtR.set(0.32, -0.28 + 0.48 * u, touching ? 0.73 : 0.9);
    if (touching) screenTex.offset.y -= dt * 0.76;
  }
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

    // the tablet is always in the left hand: carried at the side, or lifted in front of the chest when it is being read
    const wv = smooth(clamp(P.tb, 0, 1));
    tgtL.set(lerp(-0.74, -0.6, wv), lerp(-0.3, -0.12, wv) + bob, lerp(0.15, 0.4, wv));          // the hand grips from behind, never inside
    tablet.position.set(lerp(-0.86, 0, wv), lerp(-0.55, -0.02, wv) + bob, lerp(0.22, 0.5, wv));
    tablet.rotation.set(-0.12 * wv, -1.05 * (1 - wv), 0.1 * (1 - wv));
    ik(armL, -1, tgtL);
    armL.shoulder.quaternion.copy(armL.ikS); armL.elbow.quaternion.copy(armL.ikE);
    if (P.tb > 0.004) {                         // the right hand joins in to scroll
      ik(armR, 1, tgtR);
      const w = clamp(P.tb, 0, 1);
      armR.shoulder.quaternion.slerp(armR.ikS, w); armR.elbow.quaternion.slerp(armR.ikE, w);
    }

    // the screen shows the music player while the song plays, and the page of scrolling content otherwise
    const wantMusic = P.nt > 0.5 && P.tb > 0.5;
    if (wantMusic !== showingMusic) { showingMusic = wantMusic; screenMat.map = wantMusic ? musicTex : screenTex; screenMat.needsUpdate = true; }
    if (showingMusic && mFrame++ % (light ? 4 : 2) === 0) drawMusic(t);

    // music notes drifting up from the headphones while the song plays
    const nv = clamp(P.nt, 0, 1);
    for (let i = 0; i < notes.length; i++) {
      const sp = notes[i];
      sp.visible = nv > 0.02;
      if (!sp.visible) continue;
      const ph = (t * 0.55 + i / notes.length) % 1;
      sp.position.set((i % 2 ? 0.95 : -0.95) + Math.sin(ph * 7 + i) * 0.18, 1.2 + ph * 1.1, 0.25);
      sp.material.opacity = nv * Math.sin(ph * Math.PI);
    }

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
    pose(0.016); render();                // one still frame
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
    canvas.removeEventListener('webglcontextlost', onLostCtx);
    geos.forEach((g) => g.dispose());
    [shell, trim, glass, glow, gold, joint, cheekMat, tabMat, screenMat, halo.material].forEach((m) => m.dispose());
    screenTex.dispose();
    noteTexs.forEach((x) => x.dispose());
    notes.forEach((n) => n.material.dispose());
    musicTex.dispose();
    if (scene.environment) scene.environment.dispose();
    if (pmrem) pmrem.dispose();
    renderer.dispose();
  }
  return { wave, dispose };
}
