import {
  ACESFilmicToneMapping, AdditiveBlending, BufferGeometry, DirectionalLight, CanvasTexture, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, PerspectiveCamera,
  PlaneGeometry, Points, PointsMaterial, Scene, SpotLight, SRGBColorSpace, Vector3, WebGLRenderer
} from 'three';
import { props, studio, textTexture } from './props.js';

const NIGHT = '#0b0624';

// "Buy now" in the 30 languages
const WORDS = ['Buy now', 'Comprar ahora', 'Comprar agora', 'Acheter', 'Jetzt kaufen', '今すぐ購入', 'Acquista ora', 'Nu kopen', 'Köp nu', '지금 구매', 'Køb nu', 'Kjøp nå', 'Osta nyt', 'Kup teraz', 'اشترِ الآن', 'Koupit', 'Kúpiť', 'Vásárlás', 'Cumpără acum', '立即购买', 'Купи сега', 'Αγορά τώρα', 'Hemen al', 'Купити зараз', 'Kupi odmah', 'קנו עכשיו', 'अभी खरीदें', 'ซื้อเลย', 'Mua ngay', 'Beli sekarang'];

function makeRenderer(box, cap, alpha) {
  const renderer = new WebGLRenderer({ alpha, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.6 : cap));
  renderer.toneMapping = ACESFilmicToneMapping;
  box.append(renderer.domElement);
  return renderer;
}

// Draws only while the box is on screen
function loop(box, gsap, draw) {
  const s = { visible: true, paused: false };
  new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; }).observe(box);
  gsap.ticker.add((t, delta) => { if (s.visible && !document.hidden) draw(s.paused ? 0 : Math.min(delta, 50) / 1000); });
  return s;
}

// ---------- The film: one camera, four shots ----------
// eye and look are the camera; side moves the product away from the text (part of the screen width, then height on phones)
const SHOTS = [
  { eye: [.2, 1.05, 6.1], look: [0, .82, 0], side: .2, drop: .2, far: 2.05, fov: 32 },
  { eye: [1.55, 1.2, 2.55], look: [.28, .62, 0], side: -.2, drop: .18, far: 1.55, fov: 34 },
  { eye: [9.35, 1.75, 4.9], look: [9, 1.3, 0], side: .2, drop: .2, far: 1.45, fov: 32 },
  { eye: [17.5, 1.4, 6.9], look: [18, 1.1, 0], side: -.21, drop: .2, far: 1.8, fov: 32 }
];

export async function film(box, gsap, still) {
  const renderer = makeRenderer(box, 1.75, false);
  const scene = new Scene();
  renderer.setClearColor(NIGHT);
  scene.environment = studio(renderer, true);
  const camera = new PerspectiveCamera(32, 1, .1, 40);

  const key = new SpotLight('#ffffff', 60, 0, .6, .8);
    const rim = new DirectionalLight('#6f8dff', 2.2);
  rim.position.set(4, 2, -4);
  const edge = new DirectionalLight('#b06bff', 2);
  edge.position.set(-5, 1.5, -3);
  scene.add(key, key.target, rim, edge);

  const main = await props({ shoe: { length: 2.5 }, shirt: { color: '#5b45ea', height: 1.9 }, dress: { color: '#4d6bff', height: 2.3 } });
  const second = await props({ shoe: { length: 1.05 }, shirt: { color: '#ece9ff', height: 1.5 } });
  main.shoe.color(0);
  second.shoe.color(1);

  const place = (o, x, y, z, turn) => { o.position.set(x, y, z); o.rotation.y = turn; return o; };
  const shoe = place(main.shoe.group, 0, .02, 0, -.62);
  const shirt = place(main.shirt.group, 9, .32, 0, -.12);
  const dress = place(main.dress.group, 18.05, .12, -.5, -.25);
  const tee = place(second.shirt.group, 16.95, .75, -.1, .35);
  const trainer = place(second.shoe.group, 19.05, .02, .6, -.75);
  main.shirt.write('Bonjour');
  second.shirt.write('Hallo', { color: '#2b1fa8' });

  // Wet floor: the same objects upside down under a dark, see-through floor
  const real = [shoe, shirt, dress, tee, trainer];
  const below = real.map(o => { const t = o.clone(); t.scale.y *= -1; t.position.y *= -1; o.userData.twin = t; return t; });
  scene.add(...real, ...below);
  const floor = new Mesh(new PlaneGeometry(60, 30), new MeshBasicMaterial({ color: NIGHT, transparent: true, opacity: .87, toneMapped: false }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.x = 9;
  scene.add(floor);

  // A soft glow on the back wall of each set
  const glow = document.createElement('canvas');
  glow.width = glow.height = 256;
  const g2 = glow.getContext('2d'), shade = g2.createRadialGradient(128, 128, 0, 128, 128, 128);
  shade.addColorStop(0, '#4a2fc4ff');
  shade.addColorStop(.45, '#2c1a8a80');
  shade.addColorStop(1, '#0b062400');
  g2.fillStyle = shade;
  g2.fillRect(0, 0, 256, 256);
  const wall = new CanvasTexture(glow);
  wall.colorSpace = SRGBColorSpace;
  const wallMaterial = new MeshBasicMaterial({ map: wall, transparent: true, opacity: .8, depthWrite: false, toneMapped: false });
  for (const x of [0, 9, 18]) {
    const m = new Mesh(new PlaneGeometry(11, 7), wallMaterial);
    m.position.set(x, 1.5, -3.2);
    m.renderOrder = -1;
    scene.add(m);
  }

  // The sign behind the shoe
  const signs = [0, 1].map(() => {
    const t = textTexture(2048, 420);
    const m = new MeshBasicMaterial({ map: t.map, transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending });
    const mesh = new Mesh(new PlaneGeometry(5.8, 1.19), m);
    mesh.position.set(.1, 1.86, -1.5);
    const mirror = new Mesh(mesh.geometry, m);
    mirror.position.set(.1, -1.86, -1.5);
    mirror.scale.y = -1;
    m.side = 2;
    m.opacity = 0;
    scene.add(mesh, mirror);
    return { t, m, all: [mesh, mirror] };
  });
  let word = 0, front = 0;
  const write = s => s.t.write(WORDS[word], { color: '#e6deff', size: .56, glow: 60 });
  write(signs[0]);
  signs[0].m.opacity = 1;
  const nextWord = () => {
    word = (word + 1) % WORDS.length;
    const old = signs[front];
    front = 1 - front;
    write(signs[front]);
    gsap.to(old.m, { opacity: 0, duration: .35 });
    gsap.fromTo(signs[front].m, { opacity: 0 }, { keyframes: { opacity: [0, .8, .25, 1] }, duration: .5, delay: .2, ease: 'none' });
  };

  // Dust in the light
  const dust = new BufferGeometry(), spots = [];
  for (let i = 0; i < 420; i++) spots.push(-5 + Math.random() * 28, Math.random() * 3.6, -2.5 + Math.random() * 5);
  dust.setAttribute('position', new Float32BufferAttribute(spots, 3));
  const motes = new Points(dust, new PointsMaterial({ color: '#b9a8ff', size: .014, transparent: true, opacity: .55, depthWrite: false }));
  scene.add(motes);

  const cam = { ...flat(SHOTS[0]) };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let time = 0, since = 0, edited = false;
  const eye = new Vector3(), look = new Vector3();
  function frame() {
    const w = box.clientWidth, h = box.clientHeight, tall = innerWidth < 860 || w / h < .95;
    const far = tall ? Math.max(1.15, cam.far * Math.min(1, .5 / (w / h) + .2)) : Math.max(1, 1.45 / (w / h));
    look.set(cam.lx, cam.ly, cam.lz);
    eye.set(cam.ex + mouse.x * .35, Math.max(.18, cam.ey - mouse.y * .2), cam.ez).sub(look).multiplyScalar(far).add(look);
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.fov = cam.fov;
    camera.aspect = w / h;
    camera.setViewOffset(w, h, tall ? 0 : -cam.side * w, tall ? -cam.drop * h : 0, w, h);
    key.position.set(cam.lx - 3.4, 4.2, 3);
    key.target.position.set(cam.lx, .8, 0);
    const lit = 1 - Math.min(1, Math.max(0, (cam.ex - .3) / .8)); // the sign goes dark as the camera leaves
    signs.forEach(s => s.m.color.setScalar(lit));
    signs.forEach(s => s.all.forEach(o => { const k = tall ? .54 : 1; o.scale.set(k, Math.sign(o.scale.y) * k, 1); }));
    renderer.render(scene, camera);
  }
  const resize = () => { renderer.setSize(box.clientWidth, box.clientHeight); frame(); };

  const state = loop(box, gsap, step => {
    time += step;
    since += step;
    mouse.x += (mouse.tx - mouse.x) * .05;
    mouse.y += (mouse.ty - mouse.y) * .05;
    if (!still && step) {
      shoe.rotation.y = -.62 + Math.sin(time * .45) * .22;
      shoe.position.y = .02;
      shirt.rotation.y = -.12 + Math.sin(time * .5) * .16;
      dress.rotation.y = -.25 + Math.sin(time * .4) * .22;
      tee.rotation.y = .35 + Math.sin(time * .45 + 1) * .15;
      motes.position.y = Math.sin(time * .2) * .12;
      motes.position.x = Math.sin(time * .13) * .2;
      real.forEach((o, i) => { below[i].rotation.y = o.rotation.y; });
      if (since > 2.4 && cam.lx < 1) { since = 0; nextWord(); }
    }
    frame();
  });
  if (!still && matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; }, { passive: true });

  await renderer.compileAsync(scene, camera);
  new ResizeObserver(resize).observe(box);
  resize();

  return {
    // Every shot rests for a moment, then the camera travels to the next one
    follow(ScrollTrigger, track) {
      const tl = gsap.timeline({ scrollTrigger: { trigger: track, start: 'top top', end: 'bottom bottom', scrub: still ? true : .9 } });
      SHOTS.slice(1).forEach((s, i) => tl.to(cam, { ...flat(s), duration: .72, ease: 'power2.inOut' }, i + .14));
      tl.to({}, { duration: .14 }, 2.86);
      tl.eventCallback('onUpdate', () => {
        const now = tl.time() > 1.98;
        if (now !== edited) { edited = now; main.shirt.write(now ? 'Salut !' : 'Bonjour'); }
      });
    },
    intro() {
      if (still) return;
      const end = flat(SHOTS[0]);
      gsap.fromTo(scene, { environmentIntensity: 0 }, { environmentIntensity: 1, duration: 2.2, ease: 'power2.inOut' });
      gsap.fromTo(key, { intensity: 0 }, { intensity: 60, duration: 1.6, delay: .7, ease: 'power2.out' });
      gsap.fromTo(signs[0].m, { opacity: 0 }, { keyframes: { opacity: [0, .7, .1, .9, .3, 1] }, duration: .9, delay: .9, ease: 'none' });
      if (scrollY < 80) gsap.fromTo(mouse, { x: -2.4, y: 1.6 }, { x: 0, y: 0, duration: 2.4, ease: 'power3.out' });
      since = -1.5;
      return end;
    },
    pause(v) { state.paused = v; },
    shot(i) { Object.assign(cam, flat(SHOTS[i])); if (i === 2) main.shirt.write('Salut !'); frame(); }
  };
}
function flat(s) { return { ex: s.eye[0], ey: s.eye[1], ez: s.eye[2], lx: s.look[0], ly: s.look[1], lz: s.look[2], side: s.side, drop: s.drop, far: s.far, fov: s.fov }; }

// ---------- The store: one product at a time, drag to turn ----------
export async function shop(box, gsap, still) {
  const renderer = makeRenderer(box, 1.75, true);
  const scene = new Scene();
  scene.environment = studio(renderer, false);
  const camera = new PerspectiveCamera(28, 1, .1, 30);
  const light = new DirectionalLight('#ffffff', 1.5);
  light.position.set(-2, 4, 4);
  const turn = new Group();
  scene.add(light, turn);
  const items = await props({ shoe: { length: 2.35 }, shirt: { color: '#5b45ea', height: 2.1 }, dress: { color: '#5b45ea', height: 2.35 } });
  const middle = { shoe: .55, shirt: 1.05, dress: 1.175 };
  let now = null, drag = null, spin = 0;
  const frame = () => {
    const a = box.clientWidth / box.clientHeight;
    camera.aspect = a;
    camera.position.set(0, .25, a < 1 ? 5.9 / Math.max(a, .7) : 5.9);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const state = loop(box, gsap, step => {
    if (drag === null) { spin *= .94; turn.rotation.y += spin; if (!still) turn.rotation.y += step * .35; }
    frame();
  });
  new ResizeObserver(() => { renderer.setSize(box.clientWidth, box.clientHeight); frame(); }).observe(box);
  box.addEventListener('pointerdown', e => { drag = e.clientX; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => {
    if (drag === null) return;
    spin = (e.clientX - drag) * .008;
    turn.rotation.y += spin;
    drag = e.clientX;
  });
  const stop = () => { drag = null; };
  box.addEventListener('pointerup', stop);
  box.addEventListener('pointercancel', stop);
  return {
    show(name) {
      const next = items[name];
      if (next === now) return;
      if (now) turn.remove(now.group);
      now = next;
      now.group.position.y = -middle[name];
      turn.add(now.group);
      turn.rotation.y = name === 'shoe' ? -.7 : -.35;
      if (!still) gsap.fromTo(turn.rotation, { y: turn.rotation.y - 1.6 }, { y: turn.rotation.y, duration: .9, ease: 'power3.out' });
    },
    color(name, value) { items[name].color(value); },
    write(t) { items.shirt.write(t); },
    pause(v) { state.paused = v; },
    frame
  };
}

window.VersaloScene = { film, shop };
