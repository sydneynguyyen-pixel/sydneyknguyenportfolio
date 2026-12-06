// Keychain bunch, fully 3D. One carabiner (GLB), six charms on chains, each a damped pendulum.
// Hovering a charm shifts its neighbours' rest angle (no impulse, so nothing swings back into
// the cursor), and the hovered one stays hot until the pointer has clearly left it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const CS = 'assets/case studies/';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// the same script runs twice on the page: the keychain ring, and (loaded as cs-lab-3d.js?archive) the archive,
// where the smaller projects float on their own with the same pick-up
const FLOAT = new URL(import.meta.url).searchParams.has('archive');
const ARCHIVE = ['iterait', 'soundbite', 'room2talk', 'glyphsong'];
const root = document.querySelector(FLOAT ? '[data-lab3d="archive"]' : '[data-lab3d="ring"]');
const canvas = root.querySelector('canvas.main');
const canvas2 = root.querySelector('canvas.lift');
const info = root.querySelector('.info3d');
const pill = root.querySelector('.pill3d');

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf2f2f0);
// dark mode: the page is flipped with a CSS filter, but the canvas is flipped back, so the scene follows the theme
// itself: a dark backdrop, and the pen ink (chain, carabiner) turns light like the other doodles
const INK_INV = { value: 0 };
const isDark = () => document.documentElement.classList.contains('dark');
function applyTheme() { const d = isDark(); INK_INV.value = d ? 1 : 0;
  // light: the page's own background, so the scene has no visible box around it
  const bg = getComputedStyle(document.body).backgroundColor; scene.background.set(d ? 0x0e0e0f : (/^rgb\(/.test(bg) ? bg : 0xf2f2f0)); }
applyTheme();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;

// the lifted charm renders on its own transparent canvas above the blurred scene
const renderer2 = new THREE.WebGLRenderer({ canvas: canvas2, antialias: true, alpha: true });
renderer2.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer2.toneMapping = THREE.NeutralToneMapping; renderer2.toneMappingExposure = 1.0;
const scene2 = new THREE.Scene();
scene2.environment = new THREE.PMREMGenerator(renderer2).fromScene(new RoomEnvironment(), 0.04).texture; scene2.environmentIntensity = 0.55;
scene2.add(new THREE.AmbientLight(0xffffff, 0.5));
{ const l = new THREE.DirectionalLight(0xffffff, 1.1); l.position.set(0.9, 4.5, 9); scene2.add(l); }

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
camera.position.set(0, 1.1, 10.5);
camera.lookAt(0, 1.1, 0);

const sun = new THREE.DirectionalLight(0xffffff, 1.1);
sun.position.set(0.9, 4.5, 9);
scene.add(sun);
scene.add(new THREE.AmbientLight(0xffffff, 0.5));

const PIVOT = new THREE.Vector3(0, 2.35, 0);
// chains hang close to straight down from the ring: each charm's rest angle is scaled down from its listed fan angle
// on touch screens there's no hover to fan them apart, so they rest further out and are easier to tap
const HANG = matchMedia('(hover: none)').matches ? 1.3 : 0.5;
const YAW = 0.3; // charms sit at a three-quarter turn

// ---------- materials ----------
const acrylic = new THREE.MeshPhysicalMaterial({
  color: 0xffffff, transmission: 1, thickness: 0.2, roughness: 0.02, ior: 1.49,
  clearcoat: 0.6, clearcoatRoughness: 0.04, envMapIntensity: 0.9, specularIntensity: 0.6, side: THREE.DoubleSide
});

// ---------- helpers ----------
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const loadTex = (src) => new Promise((ok, no) => new THREE.TextureLoader().load(src, (t) => { t.colorSpace = THREE.SRGBColorSpace; ok(t); }, undefined, no));

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function cover(ctx, img, x, y, w, h, fx = .5, fy = .5) {
  const s = Math.max(w / img.width, h / img.height), iw = img.width * s, ih = img.height * s;
  ctx.drawImage(img, x - (iw - w) * fx, y - (ih - h) * fy, iw, ih);
}
function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function hole(shape, cx, cy, r) { const p = new THREE.Path(); p.absarc(cx, cy, r, 0, Math.PI * 2, true); shape.holes.push(p); }
// extruded slab whose front/back faces map a texture across the shape's bounds
function slab(shape, depth, mat, w, h) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 24 });
  g.translate(0, 0, -depth / 2);
  if (mat.map) { mat.map.repeat.set(1 / w, 1 / h); mat.map.offset.set(0.5, 0.5); }
  const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}
function qrDraw(ctx, x, y, size) {
  const n = 21, u = size / n; let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, size, size);
  const finder = (fx, fy) => { ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x + fx * u, y + fy * u, 7 * u, 7 * u); ctx.fillStyle = '#fff'; ctx.fillRect(x + (fx + 1) * u, y + (fy + 1) * u, 5 * u, 5 * u); ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x + (fx + 2) * u, y + (fy + 2) * u, 3 * u, 3 * u); };
  finder(0, 0); finder(14, 0); finder(0, 14);
  ctx.fillStyle = '#1a1a1a';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    if ((i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12)) continue;
    if (rnd() < .46) ctx.fillRect(x + i * u, y + j * u, u, u);
  }
}

// ---------- charm builders ----------
// Each project is a different object, the way a real bunch collects odd charms: a jar, a clay pouch, a card,
// a ticket, a framed painting, a cursor. Origin = the hole / hanging point; the body hangs below it.
const HOLE_R = 0.05;
function withHole(shape, hy, hx = 0) { hole(shape, hx, hy, HOLE_R); return shape; }
function fitTex(t, w, h) { t.repeat.set(1 / w, 1 / h); t.offset.set(0.5, 0.5); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }
function bodyGeo(shape, depth, bevel, segs = 2) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segs, curveSegments: 28 });
  g.translate(0, 0, -depth / 2); return g;
}
function finish(g, hit, hy) { g.userData.hit = hit; g.userData.cy = -hy; return g; }
function circleShape(r) { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false); return s; }
function ticketShape(W, H) {
  const R = 0.1, ny = H / 2 - 0.62 * H, nr = 0.07, s = new THREE.Shape(), x = -W / 2, y = -H / 2;
  s.moveTo(x + R, y); s.lineTo(x + W - R, y); s.quadraticCurveTo(x + W, y, x + W, y + R);
  s.lineTo(x + W, ny - nr); s.absarc(x + W, ny, nr, -Math.PI / 2, Math.PI / 2, true);
  s.lineTo(x + W, y + H - R); s.quadraticCurveTo(x + W, y + H, x + W - R, y + H);
  s.lineTo(x + R, y + H); s.quadraticCurveTo(x, y + H, x, y + H - R);
  s.lineTo(x, ny + nr); s.absarc(x, ny, nr, Math.PI / 2, 3 * Math.PI / 2, true);
  s.lineTo(x, y + R); s.quadraticCurveTo(x, y, x + R, y);
  return s;
}
// a snack pouch: pillow with crimped (zigzag) ends
function pouchShape(W, H) {
  const s = new THREE.Shape(), x = -W / 2, y = -H / 2, z = 0.03, n = 9, step = W / n;
  s.moveTo(x, y);
  for (let i = 0; i < n; i++) s.lineTo(x + step * (i + .5), y + (i % 2 ? 0 : z)), s.lineTo(x + step * (i + 1), y);
  s.lineTo(x + W, y + H);
  for (let i = n; i > 0; i--) s.lineTo(x + step * (i - .5), y + H - (i % 2 ? 0 : z)), s.lineTo(x + step * (i - 1), y + H);
  s.closePath(); return s;
}
// the macOS arrow, ~1.2 tall, tip at the origin
function cursorShape(k = 1) {
  const pts = [[0, 0], [0, -1.0], [.235, -.78], [.42, -1.16], [.57, -1.09], [.39, -.72], [.69, -.72]];
  const s = new THREE.Shape(); pts.forEach(([px, py], i) => i ? s.lineTo(px * k, py * k) : s.moveTo(px * k, py * k)); s.closePath(); return s;
}
function insetCursor(k, sc) { // the same arrow scaled about a point inside it
  const cx = .2, cy = -.6, pts = [[0, 0], [0, -1.0], [.235, -.78], [.42, -1.16], [.57, -1.09], [.39, -.72], [.69, -.72]];
  const s = new THREE.Shape(); pts.forEach(([px, py], i) => { const X = (cx + (px - cx) * sc) * k, Y = (cy + (py - cy) * sc) * k; i ? s.lineTo(X, Y) : s.moveTo(X, Y); }); s.closePath(); return s;
}
const P = 560; // print px per world unit
function holeRing(c, w, h, hyPx, hxPx = w / 2) {
  c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 6; c.beginPath(); c.arc(hxPx, hyPx, HOLE_R * P + 8, 0, Math.PI * 2); c.stroke();
}
function textPlane(w, h, draw, px = P) {
  const t = canvasTex(w * px, h * px, draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
}

async function buildCharms() {
  await document.fonts.ready;
  await Promise.all(['600 16px Manrope', '700 16px Manrope', '500 12px "JetBrains Mono"', '400 20px "Sydney Hand"'].map(f => document.fonts.load(f).catch(() => {})));
  const [kitchen, voqaPoster, tfHome, itOmbre, sbWrap] = await Promise.all([
    loadImg(CS + 'room2talk/cover/kitchen.jpg'), loadImg(CS + 'voqa/voqa-cover-poster.jpg'), loadImg(CS + 'tour-finder/demo/home.jpg'), loadImg(CS + 'iterait/ombre.webp'), loadImg(CS + 'soundbite/wrapper-recharge.webp')
  ]);
  const dewSvg = await fetch('assets/dewpath/mark.svg').then((r) => r.text());
  const out = [];

  // Shoal — a squat mason jar with a cork, full of frosted stones that glow blue, warm yellow and white
  { const g = new THREE.Group(), rnd = (a, b) => a + Math.random() * (b - a);
    // jar body, lathed: lip, threaded neck, shoulder, wide body, rounded foot
    const prof = [[0, -.8], [.22, -.8], [.3, -.78], [.345, -.7], [.35, -.2], [.33, -.12], [.27, -.07], [.27, -.03], [.285, -.03], [.285, .0], [.265, .0]];
    const glassMat = acrylic.clone(); glassMat.thickness = .06; glassMat.roughness = .02;
    const glass = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 56), glassMat); g.add(glass);
    [-.045, -.085].forEach((y) => { const t = new THREE.Mesh(new THREE.TorusGeometry(.278, .008, 8, 56), glassMat); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); });
    // cork
    const corkTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d2b07a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = Math.random() < .5 ? 'rgba(120,80,30,.35)' : 'rgba(255,240,210,.5)'; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, rnd(1, 4), 0, 6.3); c.fill(); } });
    corkTex.wrapS = corkTex.wrapT = THREE.RepeatWrapping; corkTex.repeat.set(2, 1);
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(.25, .235, .16, 48), new THREE.MeshPhysicalMaterial({ map: corkTex, roughness: .95, bumpMap: corkTex, bumpScale: .01 }));
    cork.position.y = -.02; g.add(cork);
    // stones: smooth frosted eggs that glow from inside, in the app's three tones (blue, warm yellow, white)
    const egg = new THREE.SphereGeometry(.112, 32, 24), pos = egg.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), u = y / .112, t = 1 - .12 * u; pos.setXYZ(i, x * t, y * (u > 0 ? 1.08 : .9), z * t); }
    egg.computeVertexNormals();
    const stoneMat = (color, glow, k) => new THREE.MeshPhysicalMaterial({ color, emissive: glow, emissiveIntensity: k, roughness: .62, sheen: .6, sheenColor: 0xffffff, sheenRoughness: .5, clearcoat: .2, clearcoatRoughness: .6 });
    const mats = { b: stoneMat(0x5fb2f4, 0x2f9cff, 1.0), y: stoneMat(0xf7e1a8, 0xffbf55, .55), w: stoneMat(0xf6f7f9, 0xe8f0ff, .35) };
    // packed by hand in three layers so they sit on each other like the kit's photo
    [['w', -.15, -.69, .1, .4, .2], ['b', .14, -.68, .12, -.3, -.4], ['y', .0, -.7, -.16, .5, .1],
     ['y', -.16, -.5, .04, -.4, .5], ['w', .13, -.49, .08, .3, -.2], ['b', -.02, -.52, -.14, .2, 1.2],
     ['b', -.13, -.31, .06, .6, -.3], ['y', .12, -.32, -.02, -.2, .4], ['w', .0, -.3, .16, .1, .9]]
      .forEach(([m, x, y, z, rx, rz]) => { const e = new THREE.Mesh(egg, mats[m]); e.position.set(x, y, z); e.rotation.set(rx, rx * 3, rz); g.add(e); });
    // a paper label, tied on
    const label = textPlane(.36, .17, (c, w, h) => { c.fillStyle = '#fbfbf9'; rr(c, 0, 0, w, h, 8); c.fill(); c.fillStyle = '#1a1a1a'; c.font = '400 54px "Sydney Hand"'; c.textAlign = 'center'; c.fillText('shoal', w / 2, h * .68); });
    label.position.set(0, -.42, .35 - .002); g.add(label);
    // the lead project: a size up from the rest, so it reads first
    const jar = new THREE.Group(); jar.scale.setScalar(1.19); [...g.children].forEach((c) => jar.add(c)); g.add(jar);
    out.push({ href: 'shoal', name: 'Shoal', tags: ['Mobile app', 'Hardware kit', 'Caregiving', 'Fall 2026'], role: 'UX research, UX/UI design', meta: 'Team · Fall 2026', line: 'A shared task app and a home kit so a family can split the work of caring for someone who is dying.',
      len: 1.35, rest: -22, z: 0.75, g: finish(g, glass, .42 * 1.32), bg: `url('${CS}shoal/phone-bg.jpg'), linear-gradient(180deg, #2f8fe0 0%, #9fd0f3 55%, #cfe6f6 100%)`, media: [['the pebble', 'shoal/clip-pebble.mp4', 'shoal/clip-pebble-poster.jpg'], ['hand-off', 'shoal/clip-handoff.mp4'], ['done', 'shoal/clip-done.mp4', 'shoal/clip-done-poster.jpg'], ['home', 'shoal/app-home.mp4']],
        extras: { l: ['shoal/x-glow.webp', 'shoal/x-kit.webp'], r: ['shoal/x-pack.webp', ['shoal/brand/logo-icon.png', 'shoal/brand/pebble_base_front.png', 'shoal/brand/pebble_offer_open_hands.png']] } }); }

  // soundbite — a little clay pouch of the recharge flavour, her wrapper art pressed into the face
  { const W = .56, H = 1.62, hy = H / 2 - .1, pw = W * P, ph = H * P, mint = '#b9e096';
    const crop = [496, 150, 586, 1700]; // the pouch itself in the wrapper render, same proportions as the charm
    const tex = canvasTex(pw, ph, (c, w, h) => { c.fillStyle = mint; c.fillRect(0, 0, w, h); c.filter = 'saturate(1.3) contrast(1.05)'; c.drawImage(sbWrap, ...crop, 0, 0, w, h); c.filter = 'none'; });
    // raise the print: the wrapper's darker ink stands proud of the clay
    const bump = canvasTex(pw, ph, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); c.globalAlpha = .55; c.drawImage(sbWrap, ...crop, 0, 0, w, h); c.globalAlpha = 1; c.globalCompositeOperation = 'luminosity'; c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); });
    const face = new THREE.MeshPhysicalMaterial({ map: fitTex(tex, W, H), bumpMap: fitTex(bump, W, H), bumpScale: .02, roughness: .75, sheen: .12, sheenColor: new THREE.Color(0xffffff), sheenRoughness: .9 });
    const side = new THREE.MeshPhysicalMaterial({ color: mint, roughness: .85, sheen: .5, sheenColor: new THREE.Color(0xffffff) });
    const body = new THREE.Mesh(bodyGeo(withHole(pouchShape(W, H), hy), .16, .06, 5), [face, side]); body.position.y = -hy;
    const g = new THREE.Group(); g.add(body);
    out.push({ href: 'soundbite', name: 'soundbite', tags: ['Mobile app', 'Packaging', 'Food + audio', 'Spring 2026'], role: 'UX/UI, packaging + brand', meta: 'Solo · Spring 2026', line: 'A snack that pairs mood-based flavours with QR-triggered 3D audio.',
      len: 0.95, rest: -30, z: 0.25, g: finish(g, body, hy), bg: 'linear-gradient(180deg, #1fb3ea 0%, #7fd4f3 60%, #d7f0fb 100%)', crop: 1.18, media: [['customise', 'soundbite/soundbite - customize your soundbite experience video.mp4'], ['scan the QR', 'soundbite/soundbite screens - scanning qr code.mp4'], ['guided mode', 'soundbite/soundbite video - turning on guided mode.mp4']] }); }

  // room2talk — one of the actual prompt cards, thin and glossy like a gift card
  { const W = .9, H = 1.26, hy = H / 2 - .1, pw = W * P, ph = H * P;
    const tex = canvasTex(pw, ph, (c, w, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#f6c3d0'); gr.addColorStop(1, '#f7d2b5'); c.fillStyle = gr; c.fillRect(0, 0, w, 88);
      c.fillStyle = '#3a3a3a'; c.font = '700 22px Manrope'; c.textAlign = 'center'; c.fillText('I N D I V I D U A L', w / 2, 56); c.textAlign = 'left';
      holeRing(c, w, h, (H / 2 - hy) * P);
      c.fillStyle = '#1a1a1a'; c.font = '400 46px Georgia, "Times New Roman", serif';
      ['A place where I have', 'always been able to', 'breathe a little easier', 'and just be myself is…'].forEach((t, i) => c.fillText(t, 40, 170 + i * 54));
      c.fillStyle = '#9a9a9a'; c.font = 'italic 400 24px Manrope';
      ['Một nơi mà tôi luôn có thể thở tự do', 'hơn và chỉ là chính mình là…'].forEach((t, i) => c.fillText(t, 40, 410 + i * 32));
      c.strokeStyle = '#ececec'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h - 150); c.lineTo(w, h - 150); c.stroke();
      c.fillStyle = '#c0557a'; c.font = 'italic 600 24px Manrope'; c.fillText('How might we understand what', 86, h - 100); c.fillText('makes it easier to open up?', 86, h - 68);
      c.fillStyle = '#8a8a8a'; c.font = '700 30px Georgia, serif'; c.fillText('“', 44, h - 72);
    });
    const face = new THREE.MeshPhysicalMaterial({ map: fitTex(tex, W, H), roughness: .2, clearcoat: 1, clearcoatRoughness: .08 });
    const side = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3 });
    const body = new THREE.Mesh(bodyGeo(withHole(roundedRect(W, H, .07), hy), .035, .004), [face, side]); body.position.y = -hy;
    const g = new THREE.Group(); g.add(body);
    out.push({ href: 'room2talk', name: 'room2talk', tags: ['Web prototype', 'Family + culture', 'Thesis research', 'March 2026'], role: 'UX/UI design, UX research', meta: 'Solo · Spring 2026', line: 'Reflection cards that help Vietnamese American families connect without forcing the conversation.',
      len: 1.4, rest: -10, z: -0.15, g: finish(g, body, hy), media: [['cover', 'room2talk/room2talk cover video.mp4'], ['choosing cards', 'room2talk/choosing-cards.mp4'], ['the reveal', 'room2talk/seeing-reveal.mp4'], ['ending', 'room2talk/ending-session.mp4']] }); }

  // Tour Finder — a clear acrylic ticket, the welcome tile and wordmark printed sharp on the back
  { const W = 1.0, H = 1.8, hy = H / 2 - .11, PX2 = 800, pw = W * PX2, ph = H * PX2;
    const tex = canvasTex(pw, ph, (c, w, h) => {
      const py = 0.62 * h;
      // top: the home tile edge to edge
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      c.filter = 'saturate(1.15)'; const th = h * .46; const sc = Math.max(w / 524, th / 466); c.save(); c.beginPath(); c.rect(0, 0, w, th); c.clip();
      c.drawImage(tfHome, 77, 252, 524, 466, (w - 524 * sc) / 2, (th - 466 * sc) / 2, 524 * sc, 466 * sc); c.restore(); c.filter = 'none';
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, (H / 2 - hy) * PX2, HOLE_R * PX2 + 10, 0, Math.PI * 2); c.stroke();
      // middle: wordmark and ADMIT ONE
      const lw = w * .56, lh = lw * 52 / 263; c.drawImage(tfHome, 77, 55, 263, 52, 44, th + 44, lw, lh);
      c.fillStyle = '#8a8a8a'; c.font = '500 24px "JetBrains Mono"'; c.textAlign = 'right'; c.fillText('ADMIT ONE', w - 44, th + 44 + lh - 4); c.textAlign = 'left';
      c.fillStyle = '#1a1a1a'; c.font = '600 30px Manrope'; c.fillText('Jvke · top lead · 100', 44, th + 44 + lh + 56);
      // stub: black, white text, white barcode
      c.fillStyle = '#111'; c.fillRect(0, py, w, h - py);
      c.setLineDash([12, 10]); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, py + 2); c.lineTo(w, py + 2); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#fff'; c.font = '500 26px "JetBrains Mono"'; c.fillText('ROW 1', 44, py + 70); c.textAlign = 'right'; c.fillText('SEAT 100', w - 44, py + 70); c.textAlign = 'left';
      c.font = '700 48px Manrope'; c.fillText('Tour Finder', 44, py + 140);
      let x = 44; for (const bw of [3, 6, 3, 9, 6, 3, 12, 3, 6, 9, 3, 6, 3, 12, 6, 3, 9, 3, 6, 3, 9, 6, 3, 12, 3, 6, 3, 9, 6, 3, 12, 3, 6, 9]) { c.fillRect(x, py + 180, bw * 1.3, 110); x += bw * 1.3 + 8; if (x > w - 44) break; }
    });
    const mat = acrylic.clone(); mat.thickness = .14;
    const body = new THREE.Mesh(bodyGeo(withHole(ticketShape(W, H), hy), .07, .006), mat); body.position.y = -hy;
    const print = new THREE.Mesh(new THREE.ShapeGeometry(withHole(ticketShape(W, H), hy), 28), new THREE.MeshBasicMaterial({ map: fitTex(tex, W, H), toneMapped: false, side: THREE.DoubleSide }));
    print.position.set(0, -hy, .07 / 2 + .003);
    const g = new THREE.Group(); g.add(body, print);
    out.push({ href: 'tour-finder', name: 'Tour Finder', tags: ['Web app', 'Music industry', 'Solo build', 'July 2026'], role: 'Solo designer + developer', meta: 'Solo · July 2026', line: 'Surfaces artists showing real signs of touring soon, for independent tour managers.',
      len: 0.55, rest: 4, z: 0.1, g: finish(g, body, hy), media: [['scan', 'tour-finder/cover/scan.mp4'], ['home', 'tour-finder/demo/home.mp4', 'tour-finder/demo/home.jpg'], ['score', 'tour-finder/demo/score.mp4', 'tour-finder/demo/score.jpg'], ['new tour', 'tour-finder/demo/new-tour.mp4', 'tour-finder/demo/new-tour.jpg']] }); }

  // VOQA — a little gilt museum frame, the museum on the canvas, a plaque underneath
  { const W = .96, H = 1.16, B = .1, hy = H / 2 - .05, g = new THREE.Group();
    const gold = new THREE.MeshPhysicalMaterial({ color: 0xd9b25c, metalness: 1, roughness: .32, clearcoat: .2 });
    const outer = roundedRect(W, H, .03); const inner = new THREE.Path(); const iw = W - 2 * B, ih = H - 2 * B;
    inner.moveTo(-iw / 2, -ih / 2); inner.lineTo(iw / 2, -ih / 2); inner.lineTo(iw / 2, ih / 2); inner.lineTo(-iw / 2, ih / 2); inner.closePath(); outer.holes.push(inner);
    withHole(outer, hy);
    // ornament pressed into the face: beads along the border
    const bump = canvasTex(W * P, H * P, (c, w, h) => {
      c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8c8c8';
      const b = B * P, step = 26; for (let x = step; x < w; x += step) { [b / 2, h - b / 2].forEach((y) => { c.beginPath(); c.arc(x, y, 7, 0, 6.3); c.fill(); }); }
      for (let y = step; y < h; y += step) { [b / 2, w - b / 2].forEach((x) => { c.beginPath(); c.arc(x, y, 7, 0, 6.3); c.fill(); }); }
      c.strokeStyle = '#a0a0a0'; c.lineWidth = 6; c.strokeRect(b * .22, b * .22, w - b * .44, h - b * .44);
    });
    const faceMat = gold.clone(); faceMat.bumpMap = fitTex(bump, W, H); faceMat.bumpScale = .02;
    const frame = new THREE.Mesh(bodyGeo(outer, .1, .02, 3), [faceMat, gold]); frame.position.y = -hy; g.add(frame);
    const lip = new THREE.Mesh(bodyGeo((() => { const s = roundedRect(iw + .05, ih + .05, .01); const p = new THREE.Path(); p.moveTo(-iw / 2 + .02, -ih / 2 + .02); p.lineTo(iw / 2 - .02, -ih / 2 + .02); p.lineTo(iw / 2 - .02, ih / 2 - .02); p.lineTo(-iw / 2 + .02, ih / 2 - .02); p.closePath(); s.holes.push(p); return s; })(), .05, .01, 2), gold);
    lip.position.set(0, -hy, .02); g.add(lip);
    const canvasT = canvasTex(iw * P, ih * P, (c, w, h) => { c.drawImage(voqaPoster, 745, 150, 430, 560, 0, 0, w, h); });
    const painting = new THREE.Mesh(new THREE.PlaneGeometry(iw, ih), new THREE.MeshPhysicalMaterial({ map: canvasT, roughness: .7 })); painting.position.set(0, -hy, -.03); g.add(painting);
    const plaque = textPlane(.36, .1, (c, w, h) => { c.fillStyle = '#e9c76e'; rr(c, 0, 0, w, h, 6); c.fill(); c.fillStyle = '#4a3a12'; c.font = '700 30px Manrope'; c.textAlign = 'center'; c.fillText('VOQA · 2025', w / 2, h * .68); });
    plaque.position.set(0, -hy - H / 2 - .07, .02); g.add(plaque);
    const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(.38, .12, .03), gold); plaqueBack.position.set(0, -hy - H / 2 - .07, 0); g.add(plaqueBack);
    // the frame has a hole in it, so clicks on the painting need their own invisible target
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(W, H + .16, .12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
    hitBox.position.set(0, -hy - .06, 0); g.add(hitBox);
    out.push({ href: 'voqa', name: 'VOQA', tags: ['Mobile app', 'Museums', 'UX research', 'Fall 2025'], role: 'UX/UI design, UX research', meta: 'Team · Fall 2025', line: 'Helps people find museum exhibits near them, and museums reach the people who would come.',
      len: 1.2, rest: 36, z: 0.05, g: finish(g, hitBox, hy), bg: 'linear-gradient(135deg, #a9dd6f 0%, #5fb85b 50%, #cfe38a 100%)', media: [['home', 'voqa/demo/home.mp4'], ['scan', 'voqa/demo/scan.mp4'], ['search', 'voqa/demo/search.mp4'], ['community', 'voqa/demo/community.mp4']],
        extras: { l: ['voqa/x-post.webp', 'voqa/x-search.webp'], r: ['voqa/x-museums.webp', 'voqa/x-profile.webp'] } }); }

  // iterait — a cursor: white body, black arrow raised on top, drilled near the tip
  { const k = 1.15, g = new THREE.Group(), hx = .14 * k, hy = -.3 * k;
    const white = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .25, clearcoat: 1, clearcoatRoughness: .06 });
    // the arrow carries the iterait ombre, stretched over its own bounds (extrude UVs are shape coords)
    const ombre = canvasTex(512, 512, (c, w, h) => { c.filter = 'saturate(1.35)'; cover(c, itOmbre, 0, 0, w, h); c.filter = 'none'; });
    const innerS0 = insetCursor(k, .76), bb = new THREE.Box2(); innerS0.getPoints(24).forEach((p) => bb.expandByPoint(p));
    ombre.repeat.set(1 / (bb.max.x - bb.min.x), 1 / (bb.max.y - bb.min.y)); ombre.offset.set(-bb.min.x / (bb.max.x - bb.min.x), -bb.min.y / (bb.max.y - bb.min.y)); ombre.wrapS = ombre.wrapT = THREE.ClampToEdgeWrapping;
    const black = new THREE.MeshPhysicalMaterial({ map: ombre, emissiveMap: ombre, emissive: 0xffffff, emissiveIntensity: .35, roughness: .45, clearcoat: .5, clearcoatRoughness: .12 });
    const blackSide = new THREE.MeshPhysicalMaterial({ color: 0x14b8d4, roughness: .3, clearcoat: 1, clearcoatRoughness: .06 });
    const outerS = cursorShape(k); hole(outerS, hx, hy, HOLE_R);
    const innerS = insetCursor(k, .76); hole(innerS, hx, hy, HOLE_R);
    const body = new THREE.Mesh(bodyGeo(outerS, .12, .012, 3), white); body.position.set(-hx, -hy, 0); g.add(body);
    const top = new THREE.Mesh(bodyGeo(innerS, .12, .01, 3), [black, blackSide]); top.position.set(-hx, -hy, .018); g.add(top);
    // tiny "v3" sticker on the back
    const tag = textPlane(.22, .1, (c, w, h) => { c.fillStyle = '#fff'; rr(c, 0, 0, w, h, 10); c.fill(); c.fillStyle = '#111'; c.font = '500 30px "JetBrains Mono"'; c.textAlign = 'center'; c.fillText('v3', w / 2, h * .7); });
    tag.position.set(.18 * k - hx, -.95 * k - hy, -.075); tag.rotation.y = Math.PI; g.add(tag);
    const cy = -(-.62 * k - hy);
    g.userData.glow = { arrow: black, v: 0 };
    out.push({ href: 'iterait', name: 'iterait', tags: ['Desktop web', 'Design tools', '24h hackathon', 'April 2026'], role: 'UX/UI, brand, design system', meta: 'Team · April 2026', award: 'SJ Hacks winner', line: 'Track, compare and reuse the design versions you make with AI tools.',
      len: 0.85, rest: 50, z: -0.3, g: finish(g, body, cy), media: [['cover', 'iterait/iterait cover video.mp4'], ['home', 'iterait/demo/home.mp4', 'iterait/demo/home.jpg'], ['versions', 'iterait/demo/versions.mp4', 'iterait/demo/versions.jpg'], ['compare', 'iterait/demo/compare.mp4', 'iterait/demo/compare.jpg'], ['library', 'iterait/demo/library.mp4', 'iterait/demo/library.jpg']] }); }

  // ---------- mockups for projects without case studies yet (no clips, no page) ----------
  const ghostHit = (w, h, d, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })); m.position.y = y; return m; };

  // hem — the red plastic stool: thick seat, four splayed corner legs, a deep band under the seat and a low rail,
  // so each side reads as a window over an open arch. The chain threads the real hole in the seat.
  { const g = new THREE.Group(), body = new THREE.Group(); body.rotation.x = .34; body.scale.setScalar(.74); g.add(body); // tipped toward you so the seat reads; charm-sized
    const red = new THREE.MeshPhysicalMaterial({ color: 0xe8513f, roughness: .42, clearcoat: .55, clearcoatRoughness: .28, sheen: .2, sheenColor: new THREE.Color(0xffb3a6) });
    const W = .86, ST = .1, H = .74, L = .13, sp = .1, a = W / 2 - L / 2 - .025, y0 = -ST - .02;
    const seatS = roundedRect(W, W, .1); hole(seatS, 0, 0, HOLE_R * 1.25);
    const seat = new THREE.Mesh(bodyGeo(seatS, ST - .04, .02, 3), red); seat.rotation.x = -Math.PI / 2; seat.position.y = -ST / 2; body.add(seat);
    const legGeo = new RoundedBoxGeometry(L, H, L, 3, .03);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz]) => { const piv = new THREE.Group(); piv.position.set(sx * a, y0 + .02, sz * a); piv.rotation.set(-sz * sp, 0, sx * sp);
      const leg = new THREE.Mesh(legGeo, red); leg.position.y = -H / 2; piv.add(leg); body.add(piv); });
    // per side: the band under the seat and the low rail, both following the splay
    const off = (d) => a + d * Math.tan(sp);
    for (let k = 0; k < 4; k++) { const side = new THREE.Group(); side.rotation.y = k * Math.PI / 2; body.add(side);
      const band = new THREE.Mesh(new RoundedBoxGeometry(2 * off(.09), .15, .06, 2, .02), red); band.position.set(0, y0 - .06, off(.09) + .02); band.rotation.x = -sp; side.add(band);
      const dr = H * .6, rail = new THREE.Mesh(new RoundedBoxGeometry(2 * off(dr), .075, .055, 2, .02), red); rail.position.set(0, y0 - dr, off(dr) + .02); rail.rotation.x = -sp; side.add(rail); }
    const k = .74, hit = ghostHit((W + .1) * k, (H + .2) * k, (W + .1) * k, -(H + .14) * k / 2); g.add(hit);
    out.push({ href: null, name: 'hem', tags: ['iOS app', 'Mental health', 'MDes thesis'], role: 'MDes thesis, SJSU', meta: 'In progress', soon: true,
      line: 'An anonymous space for Vietnamese American young adults to check in, reflect, and find the words for what they feel, with a daily prompt, small games, and readings on mental health in Vietnamese.',
      links: [['Try the prototype ↗', 'https://hem-app.netlify.app']], bg: 'linear-gradient(180deg, #cfe3fb 0%, #eef5fd 100%)',
      len: 2.1, rest: 19, z: 0.35, g: finish(g, hit, (H + .14) * k / 2), media: [['feed', 'hem/clip-feed.mp4', 'hem/clip-feed.jpg'], ['play', 'hem/clip-play.mp4', 'hem/clip-play.jpg'], ['library', 'hem/clip-library.mp4', 'hem/clip-library.jpg']],
      extras: { l: ['hem/x-prompt.webp', 'hem/x-post.webp'], r: ['hem/x-books.webp', 'hem/x-games.webp', 'hem/x-journal.webp'] } }); }

  // freeweek — the pixel smiley from the app icon, built in glass blocks
  { const g = new THREE.Group(), cell = .074, rows = ['...aaaaa...', '..abbbbba..', '.abbbbbbba.', 'abbabbbabba', 'abbabbbabba', 'abbbbbbbbba', 'ababbbbbaba', 'abbaaaaabba', '.abbbbbbba.', '..abbbbba..', '...aaaaa...'];
    const top = -.07, box = new THREE.BoxGeometry(cell * .985, cell * .985, .11);
    const blue = new THREE.MeshPhysicalMaterial({ color: 0x3b4eff, emissive: 0x2233dd, emissiveIntensity: .35, roughness: .12, clearcoat: 1, transmission: .35, thickness: .11 });
    const frost = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .3, transmission: .82, thickness: .4, ior: 1.45, attenuationColor: new THREE.Color(0xf6c6ff), attenuationDistance: .6, clearcoat: 1, clearcoatRoughness: .1 });
    const cells = { a: [], b: [] };
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (cells[ch]) cells[ch].push([(i - 5) * cell, top - (j + .5) * cell]); }));
    Object.entries(cells).forEach(([k, list]) => { const m = new THREE.InstancedMesh(box, k === 'a' ? blue : frost, list.length), M = new THREE.Matrix4();
      list.forEach(([x, y], i) => m.setMatrixAt(i, M.makeTranslation(x, y, 0))); m.instanceMatrix.needsUpdate = true; g.add(m); });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.05, .011, 10, 32), new THREE.MeshPhysicalMaterial({ color: 0xd9d9d9, metalness: 1, roughness: .22 })); ring.position.y = -.035; g.add(ring);
    const hit = ghostHit(11 * cell, 11 * cell + .07, .12, top - 11 * cell / 2 + .035); g.add(hit);
    out.push({ href: null, name: 'freeweek', tags: ['iOS app', 'Social planning', 'SwiftUI'], role: 'iOS app, design + build', meta: 'In progress', soon: true,
      line: 'Takes a group chat from "we should" to "it\'s on". Suggest a plan, see who\'s in, and it locks in once enough friends join.',
      bg: 'linear-gradient(160deg, #6f7dff 0%, #c7a4ff 55%, #ffd0e6 100%)',
      len: 0.6, rest: 54, z: 0.3, g: finish(g, hit, -(top - 11 * cell / 2)), media: [['plans', 'freeweek/plans.mp4', 'freeweek/plans.jpg'], ['new plan', 'freeweek/new-plan.mp4', 'freeweek/new-plan.jpg'], ['onboarding', 'freeweek/onboarding.mp4', 'freeweek/onboarding.jpg']],
      extras: { l: ['freeweek/x-card.webp', 'freeweek/x-chats.webp'], r: ['freeweek/x-invite.webp', 'freeweek/x-picnic.webp', ['freeweek/x-icon.png', 'freeweek/pickleball.svg', 'freeweek/matcha.svg']] } }); }

  // trellis — its app icon as a tile: glossy black, the lattice raised in white enamel, the leaf in green
  { const g = new THREE.Group(), W = .74, s = W / 64, hy = W / 2 - .085, D = .09;
    const black = new THREE.MeshPhysicalMaterial({ color: 0x111111, roughness: .2, clearcoat: 1, clearcoatRoughness: .06 });
    const body = new THREE.Mesh(bodyGeo(withHole(roundedRect(W, W, W * 17.33 / 64), hy), D, .02, 3), black); body.position.y = -hy; g.add(body);
    const at = (x, y, z) => new THREE.Vector3((x - 32) * s, -(y - 32) * s - hy, z), front = D / 2 + .02;
    // the lattice: every segment of the icon's path, as a short white tube
    const enamel = new THREE.MeshPhysicalMaterial({ color: 0xf7f7f5, roughness: .3, clearcoat: .8 });
    const d = 'M23.04 23.04L14.1867 31.8933L23.04 40.7467M23.04 23.04L31.8933 14.1867L40.7467 23.04M23.04 23.04L14.1867 14.1867M23.04 23.04L31.8933 31.8933M14.1867 49.6L23.04 40.7467M23.04 40.7467L31.8933 31.8933M23.04 40.7467L31.8933 49.6L40.7467 40.7467M31.8933 31.8933L40.7467 23.04M31.8933 31.8933L40.7467 40.7467M40.7467 23.04L49.6 14.1867M40.7467 23.04L49.6 31.8933L40.7467 40.7467M40.7467 40.7467L49.6 49.6';
    d.split('M').filter(Boolean).forEach((run) => { const pts = run.split('L').map((p) => p.trim().split(/\s+/).map(Number));
      for (let i = 1; i < pts.length; i++) { const a = at(...pts[i - 1], front), b = at(...pts[i], front), len = a.distanceTo(b);
        const tube = new THREE.Mesh(new THREE.CapsuleGeometry(1.44 * s, len, 4, 10), enamel); tube.position.copy(a).add(b).multiplyScalar(.5);
        tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(tube); } });
    // the leaf, raised, with its vein
    const leafPath = new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path d="M41.3333 22.6667C41.3333 15.3333 47.2 9.46667 54.5333 9.46667C54.5333 16.8 48.6667 22.6667 41.3333 22.6667Z"/></svg>');
    const leafGeo = new THREE.ExtrudeGeometry(SVGLoader.createShapes(leafPath.paths[0]), { depth: 1.5, bevelEnabled: true, bevelThickness: 1.2, bevelSize: .6, bevelSegments: 4, curveSegments: 24 });
    leafGeo.applyMatrix4(new THREE.Matrix4().makeScale(s, -s, -s).premultiply(new THREE.Matrix4().makeTranslation(-32 * s, 32 * s - hy, front + .045)));
    const leaf = new THREE.Mesh(leafGeo, new THREE.MeshPhysicalMaterial({ color: 0x6fcf63, roughness: .35, clearcoat: .7, sheen: .3, sheenColor: new THREE.Color(0xd9ffb0) })); g.add(leaf);
    const va = at(42.8, 21.2, front + .05), vb = at(51.6, 12.4, front + .05), vein = new THREE.Mesh(new THREE.CapsuleGeometry(.66 * s, va.distanceTo(vb), 3, 8), new THREE.MeshPhysicalMaterial({ color: 0x1f7a42, roughness: .5 }));
    vein.position.copy(va).add(vb).multiplyScalar(.5); vein.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); g.add(vein);
    out.push({ href: null, name: 'trellis', tags: ['Web app', 'Education', 'AI agent'], role: 'Web app with an AI agent', meta: 'In progress', award: 'Fig Makeathon finalist', soon: true,
      line: 'Keeps community college students on track to transfer. Its agent, Sprout, reads their records, watches the plan, and steps in when something goes wrong, like a full class. The student makes every decision.',
      links: [['Try it live ↗', 'https://trellisapp.vercel.app/'], ['Deck ↗', 'https://www.figma.com/deck/tQnihHKepPII3PZmYmyXP6']],
      len: 2.25, rest: -9, z: 0.62, g: finish(g, body, hy), media: [['home', 'trellis/home.mp4', 'trellis/home.jpg'], ['career plan', 'trellis/career.mp4', 'trellis/career.jpg'], ['ask Sprout', 'trellis/chat.mp4', 'trellis/chat.jpg'], ['degree', 'trellis/degree.mp4', 'trellis/degree.jpg'], ['agent activity', 'trellis/activity.mp4', 'trellis/activity.jpg']] }); }

  // DewPath — the dew-drop mark in the app's green ombre, glossy: the face cut right through, hung by its sprout
  { const g = new THREE.Group(), data = new SVGLoader().parse(dewSvg), s = .0135, HX = 49.5, HY = 3; // svg units; the ring sits just above the sprout
    const toWorld = new THREE.Matrix4().makeScale(s, -s, -s).premultiply(new THREE.Matrix4().makeTranslation(-HX * s, HY * s, 0));
    const geo = new THREE.ExtrudeGeometry(data.paths.flatMap((p) => SVGLoader.createShapes(p)), { depth: 9, bevelEnabled: true, bevelThickness: 4, bevelSize: 1.4, bevelSegments: 5, curveSegments: 24 });
    geo.translate(0, 0, -4.5); geo.applyMatrix4(toWorld);
    // the app's ombre (sun, leaf, grass, deep grass), lightest at the sprout. Cap UVs are the svg's own coords, so the
    // gradient is stretched over the mark's bounds; canvas top = the bottom of the drop
    const ombre = canvasTex(64, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h);
      [[0, '#3f7a48'], [.28, '#62a752'], [.58, '#9ccd5c'], [.82, '#d2dc6a'], [1, '#f3e690']].forEach(([o, col]) => gr.addColorStop(o, col)); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    ombre.repeat.set(1 / 66, 1 / 92); ombre.offset.set(-17 / 66, -2 / 92);
    // chrome: metal tinted by the ombre, with a thin-film rainbow sliding over it as it turns
    const face = new THREE.MeshPhysicalMaterial({ map: ombre, emissiveMap: ombre, emissive: 0xffffff, emissiveIntensity: .28, metalness: .6, roughness: .16, clearcoat: 1, clearcoatRoughness: .03, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [250, 800], envMapIntensity: 2.4 });
    const edge = new THREE.MeshPhysicalMaterial({ color: 0xc8e68a, metalness: .9, roughness: .08, clearcoat: 1, clearcoatRoughness: .04, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [220, 700], envMapIntensity: 1.6 });
    const body = new THREE.Mesh(geo, [face, edge]); g.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.055, .012, 10, 32), new THREE.MeshPhysicalMaterial({ color: 0xd9d9d9, metalness: 1, roughness: .22 })); g.add(ring);
    out.push({ href: null, name: 'DewPath', tags: ['iOS app', 'Careers', 'Home-screen widget', 'Solo build'], role: 'iOS app, design + build', meta: 'Newest · in progress', soon: true,
      line: 'A job hunt companion. New roles arrive as soon as they post, picked from your resume and experience, for you to swipe through. It also finds people to reach out to, sets practice tasks and mock interviews, and tracks your progress toward the career you want.',
      len: 0.5, rest: -60, z: 0.3, g: finish(g, body, (60 - HY) * s), bg: 'linear-gradient(135deg, #d9f0c8 0%, #8fcf8a 50%, #e6f4d6 100%)',
      media: [['today', 'dewpath/clip-today.mp4', 'dewpath/clip-today.jpg'], ['swipe', 'dewpath/clip-swipe.mp4', 'dewpath/clip-swipe.jpg'], ['practice', 'dewpath/clip-practice.mp4', 'dewpath/clip-practice.jpg']],
      extras: { l: ['dewpath/x-path.webp', 'dewpath/x-rings.webp'], r: ['dewpath/x-discover.webp', 'dewpath/x-plan.webp'] } }); }

  // Glyphsong — a little black record: glossy grooves, its glyph icon as the label, hung through a hole at the rim
  { const R = .64, hy = R - .1, W = 2 * R, pw = W * P;
    const gsIcon = await loadImg(CS + 'glyphsong/icon.svg').catch(() => null);
    const tex = canvasTex(pw, pw, (c, w) => {
      const m = w / 2; c.fillStyle = '#0b0b0a'; c.fillRect(0, 0, w, w);
      // grooves: fine rings with a soft sheen band, so it reads as vinyl under the light
      for (let r = w * .25; r < w * .49; r += 3) { c.strokeStyle = `rgba(239,233,220,${.035 + .03 * Math.sin(r * .09)})`; c.lineWidth = 1; c.beginPath(); c.arc(m, m, r, 0, 6.3); c.stroke(); }
      // label: the app icon, cropped round, with a cream rim
      const lr = w * .24; c.save(); c.beginPath(); c.arc(m, m, lr, 0, 6.3); c.clip();
      c.fillStyle = '#0b0b0a'; c.fillRect(m - lr, m - lr, 2 * lr, 2 * lr); if (gsIcon) c.drawImage(gsIcon, m - lr * 1.08, m - lr * 1.08, lr * 2.16, lr * 2.16); c.restore();
      c.strokeStyle = '#efe9dc'; c.lineWidth = 4; c.beginPath(); c.arc(m, m, lr, 0, 6.3); c.stroke();
      c.fillStyle = '#efe9dc'; c.beginPath(); c.arc(m, m, 7, 0, 6.3); c.fill();
      holeRing(c, w, w, (R - hy) * P);
    });
    const bump = canvasTex(pw, pw, (c, w) => { const m = w / 2; c.fillStyle = '#808080'; c.fillRect(0, 0, w, w); c.lineWidth = 1.5;
      for (let r = w * .25; r < w * .49; r += 3) { c.strokeStyle = r % 6 < 3 ? '#909090' : '#707070'; c.beginPath(); c.arc(m, m, r, 0, 6.3); c.stroke(); } });
    // the glyphs glow a little, like the site
    const face = new THREE.MeshPhysicalMaterial({ map: fitTex(tex, W, W), emissiveMap: fitTex(tex.clone(), W, W), emissive: 0xffffff, emissiveIntensity: .45, bumpMap: fitTex(bump, W, W), bumpScale: .004, roughness: .22, clearcoat: 1, clearcoatRoughness: .05 });
    const side = new THREE.MeshPhysicalMaterial({ color: 0x111110, roughness: .3, clearcoat: 1 });
    const body = new THREE.Mesh(bodyGeo(withHole(circleShape(R), hy), .03, .008), [face, side]); body.position.y = -hy;
    const g = new THREE.Group(); g.add(body);
    out.push({ href: null, name: 'glyphsong', tags: ['Web app', 'Music visualizer', 'Solo build'], role: 'Solo designer + developer', meta: 'Solo · side project',
      line: 'Drop in a song and it draws itself as a glowing figure made of text characters, moving with the music. Pick a style (glow, outline, halftone, stipple, dot-to-dot) and follow the synced lyrics.',
      links: [['Try it live ↗', 'https://glyphsong.vercel.app']], bg: '#0b0b0a',
      len: 1.0, rest: 62, z: 0.1, g: finish(g, body, hy), media: [['drop a song', 'glyphsong/clip-bloom.mp4', 'glyphsong/clip-bloom.jpg'], ['styles', 'glyphsong/clip-styles.mp4', 'glyphsong/clip-styles.jpg']] }); }

  out.sort((a, b) => a.rest - b.rest);
  return out;
}

// ---------- pen line: one even stroke, slow wobble, round tips (her icon style, drawn for the test) ----------
const PX = 520; // canvas px per world unit
function densify(pts, step, closed) {
  const out = [], n = pts.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / step));
    for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function wobble(pts, amp, seed, closed) {
  const out = [], n = pts.length; let t = 0;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], r = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    if (i) t += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    let dx = q[0] - r[0], dy = q[1] - r[1]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    const o = amp * (Math.sin(t / 74 + seed) * .6 + Math.sin(t / 29 + seed * 1.7) * .4);
    out.push([p[0] - dy * o, p[1] + dx * o]);
  }
  return out;
}
function pen(c, pts, lw, seed, closed, col = '#1a1a1a') {
  const w = wobble(densify(pts, 5, closed), lw * .32, seed, closed);
  c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col;
  c.beginPath(); w.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (closed) c.closePath(); c.stroke();
}
function roundRectPts(x, y, w, h, r) {
  const pts = [], per = 18, cs = [[x + w - r, y + r, -Math.PI / 2, 0], [x + w - r, y + h - r, 0, Math.PI / 2], [x + r, y + h - r, Math.PI / 2, Math.PI], [x + r, y + r, Math.PI, 1.5 * Math.PI]];
  cs.forEach(([cx, cy, a0, a1]) => { for (let i = 0; i <= per; i++) { const a = a0 + (a1 - a0) * i / per; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } });
  return pts;
}
function ellipsePts(cx, cy, rx, ry) { const p = []; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
function inkPlane(tex, w, h) {
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .5, toneMapped: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => { sh.uniforms.inkInv = INK_INV;
    sh.fragmentShader = 'uniform float inkInv;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, 1.0 - gl_FragColor.rgb, inkInv);'); };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.castShadow = true; return m;
}
// the carabiner: outer and inner outline, a gate bar on the right, a hinge pin
const CHAIN_DX = 0.05; // spacing of the chain tops along the carabiner's bottom curve
function carabinerInk(n) {
  const W = 1.0, H = 1.55, lw = .046 * PX;
  const tex = canvasTex(W * PX, H * PX, (c, w, h) => {
    // the body is filled with the page colour so the chains don't show through it
    const fillPen = (pts, seed) => { const q = wobble(densify(pts, 5, true), lw * .32, seed, true); c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
    c.fillStyle = '#f2f2f0'; fillPen(roundRectPts(60, 40, 400, 726, 185), 1);
    c.globalCompositeOperation = 'destination-out'; fillPen(roundRectPts(132, 112, 256, 582, 122), 2); c.globalCompositeOperation = 'source-over';
    pen(c, roundRectPts(60, 40, 400, 726, 185), lw, 1, true);
    pen(c, roundRectPts(132, 112, 256, 582, 122), lw, 2, true);
    pen(c, [[444, 262], [449, 548]], lw * .85, 3, false);
    pen(c, [[418, 262], [470, 258]], lw * .7, 4, false);
    // each chain's top link loops over the bar, so the charms read as hanging from it
    for (let i = 0; i < n; i++) {
      const dx = (i - (n - 1) / 2) * CHAIN_DX * PX, y = 576 + Math.sqrt(Math.max(0, 153 * 153 - dx * dx));
      const tilt = Math.atan2(dx, y - 576), pts = ellipsePts(0, 0, 15, 44).map(([x, yy]) => [260 + dx + x * Math.cos(tilt) + yy * Math.sin(tilt), y - x * Math.sin(tilt) + yy * Math.cos(tilt) + 14]);
      pen(c, pts, lw * .8, 20 + i, true);
    }
  });
  const m = inkPlane(tex, W, H);
  m.userData.innerBottom = 694 / PX; // from the top of the plane to the inner bottom edge
  return m;
}
// a short chain of links per charm, the same pen weight as the carabiner; links alternate face-on / edge-on
function chain(len) {
  const W = .3, lw = .04 * PX, pitch = .2, ry = .115, top = .06;
  const n = Math.max(2, Math.round((len - top) / pitch)), H = top + n * pitch + .02;
  const tex = canvasTex(W * PX, H * PX, (c, w, h) => {
    for (let i = n - 1; i >= 0; i--) {
      const cy = (top + ry + i * pitch) * PX, rx = (i % 2 ? .085 : .034) * PX;
      // a page-colour halo under the ink cuts a small gap where a link crosses the one behind it; the middle stays open
      const seed = 30 + i + Math.round(len * 50), ring = ellipsePts(w / 2, cy, rx, ry * PX);
      pen(c, ring, lw * 2.3, seed, true, '#f2f2f0');
      pen(c, ring, lw, seed, true);
    }
  });
  const g = new THREE.Group(), m = inkPlane(tex, W, H); m.position.y = -H / 2 - .05; m.position.z = -.02; g.add(m);
  return g;
}
// the jump ring through the charm's hole
function ringInk() {
  const S = .24, lw = .02 * PX;
  const tex = canvasTex(S * PX, S * PX, (c, w, h) => pen(c, ellipsePts(w / 2, h / 2, .072 * PX, .088 * PX), lw, 20, true));
  const m = inkPlane(tex, S, S); m.position.z = .03; return m;
}
// ---------- assemble ----------
const items = [];
let carab = null;
// the archive floats its charms in a loose row instead of hanging them
const floatX = (w) => (w < 700 ? 1.2 : 2.0), FLOAT_Y = 1.1, floatS = (w) => (w < 700 ? .85 : 1.45); // phones: smaller, all four in one row

async function init() {
  const charms = await buildCharms();
  const mine = charms.filter((it) => FLOAT === ARCHIVE.includes(it.name));
  if (!FLOAT) {
    // the carabiner, drawn: its inner bottom edge sits a touch above the pivot so the chains hang from the bar
    carab = carabinerInk(mine.length);
    carab.position.set(0, PIVOT.y - .02 + carab.userData.innerBottom - 1.55 / 2, .7);
    carab.rotation.z = .04;
    scene.add(carab);
  }
  mine.forEach((it, i) => {
    it.h = new THREE.Box3().setFromObject(it.g).getSize(new THREE.Vector3()).y;
    it.cy = it.g.userData.cy; // the charm's centre, relative to its hole
    { const sz = new THREE.Box3().setFromObject(it.g).getSize(new THREE.Vector3());
      it.rad = Math.max(sz.x, sz.y) * .42; }
    const sw = new THREE.Group();
    if (FLOAT) {
      // no chain: the charm's centre sits on the swing point, and it drifts there
      it.len = it.cy; it.z = 0; sw.position.set((i - (mine.length - 1) / 2) * floatX(root.clientWidth), FLOAT_Y, 0); sw.scale.setScalar(floatS(root.clientWidth));
      Object.assign(it, { baseY: FLOAT_Y, phase: i * 2.1, hv: 0 });
    } else {
      sw.position.set((i - (mine.length - 1) / 2) * CHAIN_DX, PIVOT.y, it.z);
      it.chain = chain(it.len); sw.add(it.chain);
      it.chain.children.forEach((l) => { l.userData.item = it; });
    }
    it.g.position.y = -it.len; sw.add(it.g);
    it.g.userData.hit.userData.item = it;
    scene.add(sw);
    Object.assign(it, { sw, r0: (it.rest || 0) * HANG * Math.PI / 180, th: 0, w: 0, off: 0, tw: 0, twv: 0, f: 0, arm: it.len + Math.abs(it.cy || 0) });
    it.th = FLOAT ? 0 : it.r0 + (calm ? 0 : (i % 2 ? .1 : -.08)); it.g.rotation.y = YAW;
  });
  items.push(...mine);
  resize(); wake();
  root.classList.add('is-ready');
}

// ---------- physics ----------
const K = 14, D = 3.0, MAX = 0.7, GRAV = 20;
let running = false, last = 0, hot = null, hotMiss = 0, drag = null, lastP = null, held = null;
const openBtn = root.querySelector('.open3d');
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), tmp = new THREE.Vector3();

function worldAt(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, tmp);
}
function hitItem(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(items.map((it) => it.g.userData.hit), false);
  if (hot && hits.some((h) => h.object.userData.item === hot)) return hot; // overlapping charms: keep the one already lit
  return hits.length ? hits[0].object.userData.item : null;
}
function hitAny(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const objs = []; items.forEach((it) => { objs.push(it.g.userData.hit); if (it.chain) it.chain.children.forEach((l) => objs.push(l)); });
  const hits = ray.intersectObjects(objs, false);
  return hits.length ? hits[0].object.userData.item : null;
}

function frame(t) {
  const dt = Math.min(.033, (t - last) / 1000 || .016); last = t;
  let moving = false;
  // real forces, not set angles: each charm is a weight on a stiff rod under gravity. The hovered charm swells a soft
  // bubble that shoves its neighbours aside; charms that bump each other pass the shove along. Where gravity and the
  // push balance is where they settle, so the motion comes from the hovered charm outward and swings like a keychain.
  if (!FLOAT) {
    const SUB = 3, h = dt / SUB;
    for (let n = 0; n < SUB; n++) {
      items.forEach((it) => { const L = it.arm; it.px = it.sw.position.x + L * Math.sin(it.th); it.py = PIVOT.y - L * Math.cos(it.th); it.f = 0; });
      for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
        const A = items[a], B = items[b], src = A === hot ? A : B === hot ? B : null;
        const reach = src ? A.rad + B.rad + .62 : A.rad + B.rad + .06;
        let dx = B.px - A.px, dy = B.py - A.py; const d = Math.hypot(dx, dy) || 1e-4;
        if (d >= reach || (!hot)) continue;
        const F = (src ? 140 : 80) * (reach - d); dx /= d; dy /= d;
        // torque on each rod from the push at its weight (unit mass at the rod's end)
        const tq = (it, fx, fy) => { if (it === hot || it === (drag && drag.it)) return; const L = it.arm;
          it.f += (L * Math.sin(it.th) * fy + L * Math.cos(it.th) * fx) / (L * L); };
        tq(A, -dx * F, -dy * F); tq(B, dx * F, dy * F);
      }
      items.forEach((it) => {
        if (it === (drag && drag.it)) return;
        const a = -(GRAV / it.arm) * Math.sin(it.th - it.r0) + it.f - (hot ? 6.5 : D) * it.w;
        it.w += a * h; it.th += it.w * h;
        if (Math.abs(it.th - it.r0) > 1.55) { it.th = it.r0 + Math.sign(it.th - it.r0) * 1.55; it.w = 0; }
      });
    }
  }
  items.forEach((it) => {
    if (!FLOAT) {
    // twist about the chain, driven by the swing
    it.twv += (-9 * it.tw - 2.2 * it.twv + it.w * 1.3) * dt; it.tw += it.twv * dt;
    if (Math.abs(it.th - it.r0) > .0006 || Math.abs(it.w) > .0006 || Math.abs(it.twv) > .001) moving = true;
    it.sw.rotation.z = it.th;
    }
    if (held === it) {
      const k = 1 - Math.exp(-7 * dt), sc = holdScale(it), tp = holdPos(); tp.y -= it.cy * sc;
      const tq = HOLD_Q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(t * .0011) * .28, Math.sin(t * .0007) * .03)));
      it.g.position.lerp(tp, k); it.g.quaternion.slerp(tq, k); it.g.scale.lerp(new THREE.Vector3(sc, sc, sc), k); moving = true;
    } else if (it.flying) {
      const k = 1 - Math.exp(-9 * dt), tp = new THREE.Vector3(0, -it.len, 0), tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, YAW, 0));
      it.g.position.lerp(tp, k); it.g.quaternion.slerp(tq, k); it.g.scale.lerp(new THREE.Vector3(1, 1, 1), k); moving = true;
      if (it.g.position.distanceTo(tp) < .002 && it.g.quaternion.angleTo(tq) < .01) { it.flying = false; it.g.position.copy(tp); it.g.quaternion.copy(tq); it.g.scale.set(1, 1, 1); }
    } else {
      if (FLOAT) {
        // drifting: a slow bob and turn, each on its own phase; hover lifts it a little and brings it forward
        const f = calm ? 0 : 1; it.hv += ((hot === it ? 1 : 0) - it.hv) * Math.min(1, 8 * dt);
        it.sw.position.y = it.baseY + f * Math.sin(t * .0011 + it.phase) * .07 + it.hv * .08;
        it.sw.position.z = it.hv * .6;
        it.g.rotation.y = YAW + f * Math.sin(t * .0006 + it.phase) * .28;
        it.g.rotation.z = f * Math.sin(t * .0009 + it.phase * 1.7) * .05;
        if (onScreen && !calm) moving = true; else if (Math.abs(it.hv - (hot === it ? 1 : 0)) > .002) moving = true;
      } else {
        it.g.rotation.y = YAW + it.tw;
        // at rest a charm settles nearly upright under its ring; fanned out it rides the end of its straight chain like a rod
        it.g.rotation.z = -it.r0 * 0.8 - (it.th - it.r0) * 0.25 - it.w * 0.05;
        const fz = (hot === it) ? 0.55 : 0; it.sw.position.z += ((it.z + fz) - it.sw.position.z) * Math.min(1, 6 * dt);
      }
      const gl = it.g.userData.glow;
      if (gl) { const want = (hot === it && !held) ? 1 : 0; gl.v += (want - gl.v) * Math.min(1, 7 * dt);
        gl.arrow.emissiveIntensity = .35 + .55 * gl.v;
        if (want || gl.v > .003) moving = true; }
    }
      });
  if (carab) { const s = items.reduce((a, it) => a + it.w, 0) / items.length; carab.rotation.z += ((0.04 - s * 0.02) - carab.rotation.z) * Math.min(1, 4 * dt); }
  placePill();
  renderer.render(scene, camera);
  if (held) renderer2.render(scene2, camera);
  if (moving || drag || hot) requestAnimationFrame(frame); else { running = false; }
}
// the archive drifts all the time, but only while it's on screen
let onScreen = true;
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) wake(); }).observe(root);
// the site sets cursor: auto !important everywhere, so the charm's cursor goes on as !important too
const setCursor = (c) => c ? canvas.style.setProperty('cursor', c, 'important') : canvas.style.removeProperty('cursor');
function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
new MutationObserver(() => { applyTheme(); wake(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });


// ---------- pick up: the charm unclips, comes up to the camera and turns over; click again or scroll puts it back
const HOLD_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.04, -.42, .03)), HOLD_Z = 5.2;
const slot = info.querySelector('.i-charm'), win = root.querySelector('.win3d'), winTitle = win.querySelector('.w-title'), video = win.querySelector('video'), tabs = win.querySelector('.w-tabs');
// the charm hangs in the empty slot above the title: unproject the slot's centre to a fixed depth
function holdPos() {
  const r = slot.getBoundingClientRect(), c = canvas.getBoundingClientRect();
  const v = new THREE.Vector3(((r.left + r.width / 2 - c.left) / c.width) * 2 - 1, -((r.top + r.height / 2 - c.top) / c.height) * 2 + 1, .5).unproject(camera);
  const dir = v.sub(camera.position).normalize(), t = (HOLD_Z - camera.position.z) / dir.z;
  return camera.position.clone().add(dir.multiplyScalar(t));
}
// shrink so the charm fits the slot's height at that depth
function holdScale(it) {
  const r = slot.getBoundingClientRect(), c = canvas.getBoundingClientRect();
  const visible = 2 * (camera.position.z - HOLD_Z) * Math.tan(camera.fov * Math.PI / 360); // world units across the canvas height at HOLD_Z
  return (r.height / c.height) * visible * .92 / it.h;
}
let advT = 0, clipAt = 0;
video.addEventListener('ended', () => { if (held && held.media.length > 1) showClip(held, (clipAt + 1) % held.media.length); });
function showClip(it, i) {
  const [label, src, poster] = it.media[i], many = it.media.length > 1;
  clearTimeout(advT); clipAt = i;
  const isStill = /\.(webp|jpe?g|png)$/i.test(src);
  video.hidden = isStill; still.hidden = !isStill; video.loop = !many;
  if (isStill) { video.pause(); video.removeAttribute('src'); still.src = CS + src; if (many) advT = setTimeout(() => held === it && showClip(it, (i + 1) % it.media.length), 4000); return; }
  video.pause(); video.poster = poster ? CS + poster : ''; video.src = CS + src; video.load(); video.play().catch(() => {});
}
// the window takes the clip's own shape: wide clips fill the right-hand area, phone clips stand tall and narrow
const winBody = win.querySelector('.w-body'), still = win.querySelector('.w-still');
function fitWindow() {
  const useStill = !still.hidden, vw = useStill ? still.naturalWidth : video.videoWidth, vh = useStill ? still.naturalHeight : video.videoHeight;
  if (!vw || !held) return;
  const raw = vw / vh, phone = raw < 1, narrow = root.clientWidth < 700;
  const ar = 16 / 10; // every window the same shape; landscape clips fill it (object-fit: cover), phone clips sit in a frame
  root.classList.toggle('is-narrow', narrow); winBody.classList.toggle('is-phone', phone); winBody.style.setProperty('--bg', held.bg || '#e9eef3');
  // some clips were recorded with a sliver of desktop around the app: zoom the video inside the screen to crop it
  video.style.transform = held.crop && !useStill ? `scale(${held.crop})` : ''; video.style.transformOrigin = '50% 40%'; // clipped by .w-screen
  const area = narrow ? root.clientWidth - 32 : root.clientWidth * .54, maxBody = narrow ? 300 : root.clientHeight - 150;
  winBody.style.aspectRatio = `${ar}`;
  const w = Math.min(area, maxBody * ar);
  win.style.width = `${Math.round(w)}px`; win.style.right = 'auto';
  if (narrow) win.style.left = `${Math.round((root.clientWidth - w) / 2)}px`;
  // phones stack the window under the text panel, which changes height from project to project
  // phones: prev / next sit centred under the window; wider screens keep them under the text
  if (narrow) { if (iNav.parentNode !== root) root.appendChild(iNav); requestAnimationFrame(() => { iNav.style.top = `${Math.round(win.offsetTop + win.offsetHeight + 14)}px`; }); }
  else if (iNav.parentNode !== info) { info.appendChild(iNav); iNav.style.top = ''; }
  // (after the arrows have left the text panel, so its height is just the text)
  // phones: the window and arrows sit in the same place for every project, centred under the top bar with room
  // for the tallest text block above them; the text sits right on top of the window and grows upward
  info.style.marginTop = ''; info.style.top = '';
  if (narrow) {
    const RES = 196, r = root.getBoundingClientRect(), visTop = Math.max(r.top, 52) - r.top, visBot = innerHeight - r.top;
    const total = RES + 14 + win.offsetHeight + 14 + 40;
    let winTop = Math.round(visTop + Math.max(8, (visBot - visTop - total) / 2) + RES + 14);
    winTop = Math.max(winTop, Math.round(visTop + 8 + info.offsetHeight + 14)); // never tuck tall text under the bar
    win.style.top = `${winTop}px`; win.style.bottom = 'auto'; info.style.top = `${winTop - 14 - info.offsetHeight}px`;
  } else { win.style.top = ''; win.style.bottom = ''; }
}
video.addEventListener('loadedmetadata', fitWindow); still.addEventListener('load', fitWindow);
new ResizeObserver(fitWindow).observe(root);
function pick(it) {
  if (held) return;
  held = it; setHot(null);
  scene2.attach(it.g); it.flying = true;
  info.querySelector('h3').textContent = it.name; info.querySelector('.i-role').textContent = it.role; info.querySelector('.i-meta').textContent = it.meta; info.querySelector('.i-award').textContent = it.award || ''; info.querySelector('.i-award').hidden = !it.award; info.querySelector('.i-line').textContent = it.line;
  openBtn.href = it.href || ''; root.classList.add('is-held'); root.classList.toggle('no-clips', !it.media.length); root.classList.toggle('no-case', !it.href);
  const soon = info.querySelector('.i-soon'); soon.hidden = !it.soon; soon.textContent = 'case study coming soon';
  const links = info.querySelector('.i-links'); links.innerHTML = '';
  (it.links || []).forEach(([label, url]) => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = label; links.appendChild(a); });
  const stills = it.media.length && it.media.every(([, src]) => /\.(webp|jpe?g|png)$/i.test(src));
  winTitle.innerHTML = `${it.name} <em>· ${it.media.length} ${stills ? "screen" : "clip"}${it.media.length === 1 ? "" : "s"}</em>`;
  // the strip under the player holds info tags (platform, industry, when), not clip buttons: clips play on their own, one after another
  tabs.innerHTML = (it.tags || []).map((t) => `<span>${t}</span>`).join('');
  const ex = win.querySelector('.w-extras'); ex.innerHTML = '';
  let n = 0; const img = (src) => { const im = new Image(); im.src = CS + src; im.alt = ''; return im; };
  ['l', 'r'].forEach((side) => { const col = document.createElement('div'); col.className = 'w-col ' + side; ex.appendChild(col);
    ((it.extras || {})[side] || []).forEach((p) => { let el;
      if (Array.isArray(p)) { el = document.createElement('div'); el.className = 'w-stk'; p.forEach((src) => el.appendChild(img(src))); } else el = img(p);
      col.appendChild(el); setTimeout(() => el.classList.add('in'), 380 + n++ * 90); }); });
  if (it.media.length) showClip(it, 0); else { video.pause(); video.removeAttribute('src'); }
  iCount.textContent = `${items.indexOf(it) + 1} / ${items.length}`; iNav.hidden = items.length < 2;
  document.documentElement.classList.add('kc-picked');
  setCursor('zoom-out'); wake();
}
function drop() {
  if (!held) return;
  const it = held; held = null;
  it.sw.attach(it.g); it.flying = true; renderer2.clear();
  it.w += (Math.random() - .5) * .3; it.twv += .8;
  root.classList.remove('is-held'); setCursor(''); video.pause(); clearTimeout(advT); wake();
}
addEventListener('scroll', drop, { passive: true });
// a tap anywhere off the project puts the charm back. The canvas alone isn't enough: on phones the hidden name block sits over it,
// and the space under the window is outside it
document.addEventListener('pointerdown', (e) => { if (held && !e.target.closest('.info3d, .win3d, .i-nav')) drop(); });
// prev / next: step through the projects without putting the charm back first (buttons, and the arrow keys)
const iNav = document.createElement('div'); iNav.className = 'i-nav';
iNav.innerHTML = '<button type="button" class="i-prev" aria-label="Previous project"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg></button><span class="i-count" aria-live="polite"></span><button type="button" class="i-next" aria-label="Next project"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg></button>';
info.appendChild(iNav);
const iCount = iNav.querySelector('.i-count');
function step(d) {
  if (!held || items.length < 2) return;
  const old = held, next = items[(items.indexOf(old) + d + items.length) % items.length];
  // the old charm goes back on its chain while the next one comes up, with no flash of the empty keychain between
  held = null; old.sw.attach(old.g); old.flying = true; video.pause(); clearTimeout(advT);
  pick(next);
}
iNav.querySelector('.i-prev').addEventListener('click', () => step(-1));
iNav.querySelector('.i-next').addEventListener('click', () => step(1));
// swipe sideways on the open project (its window or text) for the next or previous one; the arrows stay for mouse and keyboard
{ let sx = null, sy = 0;
  const zone = (t) => held && t.closest && t.closest('.win3d, .info3d, .i-nav') && !t.closest('a, button');
  root.addEventListener('touchstart', (e) => { if (e.touches.length === 1 && zone(e.target)) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } else sx = null; }, { passive: true });
  root.addEventListener('touchend', (e) => { if (sx === null || !held) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1); }, { passive: true }); }
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') drop();
  else if (held && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
});
canvas.addEventListener('wheel', drop, { passive: true });

function setHot(it) {
  if (hot === it) return;
  hot = it;
  items.forEach((x) => x.g.userData.hit.material.emissive && x.g.userData.hit.material.emissive.setHex(0));
  if (it) { pill.innerHTML = it.award ? `${it.name} <em>· ${it.award}</em>` : it.name; pill.classList.add('on'); setCursor('pointer'); }
  else { pill.classList.remove('on'); setCursor(''); }
  wake();
}
function placePill() {
  if (!hot) return;
  const r = canvas.getBoundingClientRect();
  const p = hot.g.userData.hit.getWorldPosition(tmp.clone());
  // bottom of the charm, roughly
  const box = new THREE.Box3().setFromObject(hot.g.userData.hit);
  p.y = box.min.y; p.z = box.max.z;
  p.project(camera);
  pill.style.left = ((p.x + 1) / 2 * r.width) + 'px';
  pill.style.top = ((1 - p.y) / 2 * r.height + 14) + 'px';
}

// ---------- pointer ----------
// touch: no hover, so a finger running across the bunch brushes the charms it passes, like the cursor does;
// a tap that barely moves still picks a charm up
let touchTap = null;
canvas.addEventListener('pointermove', (e) => {
  const now = performance.now();
  if (touchTap) {
    if (Math.hypot(e.clientX - touchTap.x0, e.clientY - touchTap.y0) > 8) touchTap.moved = true;
    if (lastP && !calm) {
      const dtm = Math.max(8, now - lastP.t) / 1000, vx = (e.clientX - lastP.x) / dtm;
      const b = hitAny(e);
      if (b) { b.w += vx * .00022; b.w = Math.max(-.9, Math.min(.9, b.w)); wake(); }
    }
    lastP = { x: e.clientX, y: e.clientY, t: now };
    return;
  }
  if (e.pointerType === 'touch' && !drag) return;
  if (drag) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
    if (drag.moved) {
      const p = worldAt(e); if (!p) return;
      const it = drag.it; if (FLOAT) return; const rest = it.r0 + it.off;
      let th = Math.atan2(p.x - it.sw.position.x, Math.max(0.2, PIVOT.y - p.y));
      th = Math.max(rest - MAX, Math.min(rest + MAX, th));
      it.w = (th - drag.prev) / Math.max(.008, (now - drag.pt) / 1000) * .6; drag.prev = th; drag.pt = now; it.th = th;
    }
    return;
  }
  if (held) return;
  const under = hitItem(e);
  if (hot) {
    // sticky: another charm can only take over once the cursor has left this one for a moment
    if (under === hot) hotMiss = now; else if (now - hotMiss > (under ? 90 : 260)) setHot(under);
  } else if (under) { setHot(under); hotMiss = now; }
  // brushing past: a push from the cursor's speed, but never on the charm being read
  if (lastP && !calm && !hot) {
    const dtm = Math.max(8, now - lastP.t) / 1000, vx = (e.clientX - lastP.x) / dtm;
    const b = hitAny(e);
    if (b && b !== hot) { b.w += vx * .00016; b.w = Math.max(-.9, Math.min(.9, b.w)); wake(); }
  }
  lastP = { x: e.clientX, y: e.clientY, t: now };
});
canvas.addEventListener('pointerleave', () => { lastP = null; if (!drag && !held) setHot(null); });
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const it = hitItem(e);
  if (held) { if (it !== held || true) { drop(); } return; }
  if (e.pointerType === 'touch') { touchTap = { it, x0: e.clientX, y0: e.clientY, moved: false }; lastP = { x: e.clientX, y: e.clientY, t: performance.now() }; return; }
  if (!it) return;
  drag = { it, x0: e.clientX, y0: e.clientY, moved: false, prev: it.th, pt: performance.now() };
  canvas.setPointerCapture(e.pointerId); setCursor('grabbing'); wake();
});
function endDrag(e) {
  if (touchTap) { const t = touchTap; touchTap = null; lastP = null; if (e.type === 'pointerup' && !t.moved && t.it) pick(t.it); return; }
  if (!drag) return;
  const d = drag; drag = null; setCursor(hot ? 'pointer' : '');
  if (!d.moved && e.type === 'pointerup') pick(d.it);
  wake();
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ---------- size ----------
function resize() {
  const w = root.clientWidth, h = root.clientHeight;
  renderer.setSize(w, h, false); renderer2.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  // keep the bunch in frame on narrow screens
  camera.position.z = w < 640 ? 14 : w < 900 ? 12 : 10.5;
  // the archive row can be shorter than the lab's 520px: move in so the charms keep their size (never past the hold depth)
  if (FLOAT) camera.position.z = Math.max(HOLD_Z + 2, camera.position.z * h / 520);
  if (FLOAT) items.forEach((it, i) => { it.sw.position.x = (i - (items.length - 1) / 2) * floatX(w); if (it !== held) it.sw.scale.setScalar(floatS(w)); });
  wake();
}
new ResizeObserver(resize).observe(root);

init().catch((err) => { console.error(err); root.classList.add('is-failed'); });
