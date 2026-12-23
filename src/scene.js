import { CanvasTexture, DirectionalLight, Group, HemisphereLight, PerspectiveCamera, Scene, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { wardrobe } from './clothes.js';

// "Buy now" in the 30 languages
const WORDS = ['Buy now', 'Comprar ahora', 'Comprar agora', 'Acheter', 'Jetzt kaufen', 'Acquista ora', 'Nu kopen', 'Köp nu', 'Køb nu', 'Kjøp nå', 'Osta nyt', 'Kup teraz', 'Koupit', 'Kúpiť', 'Vásárlás', 'Cumpără acum', 'Купи сега', 'Αγορά τώρα', 'Hemen al', 'Купити зараз', 'Kupi odmah', 'اشترِ الآن', 'קנו עכשיו', 'अभी खरीदें', 'ซื้อเลย', 'Mua ngay', 'Beli sekarang', '今すぐ購入', '지금 구매', '立即购买'];

// Shared set-up: size, lights, drag to turn, and drawing only while on screen
function stage(box, gsap, still, distance) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: devicePixelRatio < 2, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  box.append(renderer.domElement);
  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, .1, 30);
  scene.add(new HemisphereLight('#ffffff', '#5a46b8', 1.9));
  const key = new DirectionalLight('#ffffff', 2.6);
  key.position.set(2.5, 3, 4);
  const rim = new DirectionalLight('#8fb6ff', 2);
  rim.position.set(-3, 1.5, -3);
  scene.add(key, rim);
  const turn = new Group();
  scene.add(turn);

  const s = { scene, turn, camera, paused: still, visible: true, drag: null, speed: .35, each: null };
  s.draw = () => { if (s.each) s.each(); renderer.render(scene, camera); };
  const resize = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.position.z = distance(w / h);
    camera.updateProjectionMatrix();
    s.draw();
  };
  new ResizeObserver(resize).observe(box);
  new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; }).observe(box);
  resize();

  let wait = 0;
  gsap.ticker.add((t, delta) => {
    wait += Math.min(delta, 50);
    if (wait < 30) return; // about 30 frames a second is enough here
    const step = wait / 1000;
    wait = 0;
    if (!s.visible || s.paused || s.drag !== null) return;
    turn.rotation.y += s.speed * step;
    s.draw();
  });

  // Vertical swipes still scroll the page
  box.addEventListener('pointerdown', e => { s.drag = e.clientX; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => {
    if (s.drag === null) return;
    turn.rotation.y += (e.clientX - s.drag) * .009;
    s.drag = e.clientX;
    s.draw();
  });
  const stop = () => { s.drag = null; };
  box.addEventListener('pointerup', stop);
  box.addEventListener('pointercancel', stop);
  return s;
}

function wordSprite(text, color) {
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  const font = '600 44px "Schibsted Grotesk", system-ui, sans-serif';
  x.font = font;
  c.width = Math.ceil(x.measureText(text).width) + 16;
  c.height = 72;
  x.font = font;
  x.fillStyle = color;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, 38);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set((c.width / 72) * .34, .34, 1);
  return s;
}

// Hero: a dress with the 30 languages moving around it
function hero(box, gsap, still) {
  const s = stage(box, gsap, still, a => (a < 1.05 ? 9.4 : 8.6));
  const w = wardrobe();
  const dress = w.make.dress();
  dress.scale.setScalar(1.12);
  s.turn.add(dress);
  const words = [], open = { v: still ? 1 : .5 }, p = new Vector3();
  s.each = () => {
    s.turn.updateMatrixWorld();
    for (const o of words) {
      o.position.set(o.home.x * open.v, o.home.y, o.home.z * open.v);
      p.copy(o.position).applyMatrix4(s.turn.matrixWorld);
      o.material.opacity = .06 + .94 * Math.min(1, Math.max(0, (p.z + .9) / 2.2));
    }
  };
  // Two words per frame, so building the textures never blocks the page
  (function add() {
    for (let n = 0; n < 2 && words.length < WORDS.length; n++) {
      const i = words.length, o = wordSprite(WORDS[i], ['#ffffff', '#b9a8ff', '#7fb4ff'][i % 3]);
      const a = i * Math.PI * (3 - Math.sqrt(5)), y = 2 - (4 * (i + .5)) / WORDS.length;
      const r = 1.35 + .55 * Math.sqrt(1 - (y / 2.05) ** 2);
      o.home = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      s.turn.add(o);
      words.push(o);
    }
    if (words.length < WORDS.length) requestAnimationFrame(add); else if (still) s.draw();
  })();
  if (!still) gsap.to(open, { v: 1, duration: 1.6, ease: 'power3.out' });
  return { pause(v) { s.paused = v; } };
}

// Shop card: three pieces, their colours and the word printed on the shirt
function shop(box, gsap, still) {
  const s = stage(box, gsap, still, () => 5.7);
  const w = wardrobe();
  const made = {};
  let now = null;
  s.speed = .5;
  return {
    show(name) {
      const next = made[name] || (made[name] = w.make[name]());
      if (next === now) return;
      if (now) s.turn.remove(now);
      now = next;
      s.turn.add(now);
      s.turn.rotation.y = name === 'cap' ? .7 : -.35;
      if (!still) gsap.fromTo(s.turn.scale, { x: .7, y: .7, z: .7 }, { x: 1, y: 1, z: 1, duration: .6, ease: 'back.out(1.6)' });
      s.draw();
    },
    color(a, b) { w.color(a, b); s.draw(); },
    write(t) { w.write(t); s.draw(); },
    pause(v) { s.paused = v; }
  };
}

window.VersaloScene = { hero, shop };
