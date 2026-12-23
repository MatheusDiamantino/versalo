import { BufferGeometry, CanvasTexture, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, SphereGeometry, TubeGeometry, Vector3 } from 'three';

const V = (x, y, z) => new Vector3(x, y, z);

// Surface from a function: u goes down the cloth, v goes around it
function surface(fn, rows, cols, closed = true) {
  const pos = [], uv = [], index = [];
  const n = closed ? cols : cols + 1;
  for (let r = 0; r <= rows; r++) for (let c = 0; c < n; c++) {
    const p = fn(r / rows, c / cols);
    pos.push(p.x, p.y, p.z);
    uv.push(c / cols, 1 - r / rows);
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * n + c, b = r * n + ((c + 1) % n), d = a + n, e = b + n;
    index.push(a, d, b, b, d, e);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const tube = (points, r, closed = false) => new TubeGeometry(new CatmullRomCurve3(points, closed), closed ? 48 : 20, r, 8, closed);
const ring = (rx, y, rz, r) => tube(Array.from({ length: 16 }, (_, i) => V(rx * Math.sin(i * Math.PI / 8), y, rz * Math.cos(i * Math.PI / 8))), r, true);

function dress(cloth, trim) {
  const g = new Group();
  const cut = new CatmullRomCurve3([V(.47, 1.02, .28), V(.52, .8, .34), V(.39, .3, .26), V(.5, -.08, .38), V(.78, -.75, .64), V(1.02, -1.4, .88)]);
  g.add(new Mesh(surface((u, v) => {
    const p = cut.getPoint(u), a = v * Math.PI * 2;
    const flare = Math.max(0, (u - .42) / .58);
    const k = 1 + .085 * flare * Math.cos(a * 11 + Math.sin(a * 2) * .8);
    const dip = u < .15 ? (1 - u / .15) * .16 * Math.pow(Math.abs(Math.cos(a)), 3) : 0;
    return V(p.x * k * Math.sin(a), p.y - dip, p.z * k * Math.cos(a));
  }, 44, 132), cloth));
  for (const s of [-1, 1]) g.add(new Mesh(tube([V(.27 * s, .95, .25), V(.3 * s, 1.16, .16), V(.31 * s, 1.24, 0), V(.29 * s, 1.16, -.16), V(.26 * s, .95, -.25)], .032), cloth));
  g.add(new Mesh(ring(.405, .29, .275, .035), trim));
  g.position.y = .06;
  return g;
}

function shirt(cloth, trim, print) {
  const g = new Group();
  const cut = new CatmullRomCurve3([V(.29, 1.06, .2), V(.52, .96, .27), V(.72, .74, .33), V(.7, .35, .36), V(.68, -.3, .35), V(.72, -1, .37)]);
  const body = (u, a, out = 0) => {
    const p = cut.getPoint(u);
    const k = 1 + .03 * u * u * Math.cos(a * 7 + 1);
    const flat = q => Math.sign(q) * Math.pow(Math.abs(q), .8); // a shirt is flatter than a cylinder
    const dip = u < .12 ? (1 - u / .12) * .1 * Math.max(0, Math.cos(a)) : 0;
    return V((p.x * k + out) * flat(Math.sin(a)), p.y - dip, (p.z * k + out) * flat(Math.cos(a)));
  };
  g.add(new Mesh(surface((u, v) => body(u, v * Math.PI * 2), 36, 80), cloth));
  for (const s of [-1, 1]) g.add(new Mesh(surface((u, v) => {
    const a = v * Math.PI * 2, r = .25 + .03 * u + .008 * Math.cos(a * 5) * u;
    // Sleeve axis goes out and down from the shoulder
    return V(s * (.5 + .62 * u + r * .62 * Math.cos(a)), .7 - .42 * u + r * .8 * Math.cos(a), r * 1.02 * Math.sin(a));
  }, 14, 36), cloth));
  g.add(new Mesh(tube(Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8; return body(0, a, .012); }), .042, true), trim));
  if (print) g.add(new Mesh(surface((u, v) => body(.42 + u * .22, (v - .5) * 1.7, .014), 10, 24, false), print));
  return g;
}

function cap(cloth, trim) {
  const g = new Group();
  const dome = (u, a) => { const t = u * Math.PI / 2; return V(.78 * Math.sin(t) * Math.sin(a), .82 * Math.pow(Math.cos(t), .85), .9 * Math.sin(t) * Math.cos(a)); };
  g.add(new Mesh(surface((u, v) => dome(u, v * Math.PI * 2), 24, 64), cloth));
  g.add(new Mesh(surface((u, v) => {
    const a = (v - .5) * 2.3, out = u * .78 * Math.pow(Math.cos(a / 2.3 * Math.PI), .55);
    const p = dome(1, a);
    return V(p.x * (1 + out * .12), .01 - out * (.1 + .5 * Math.pow(Math.abs(p.x), 2.2)), p.z + out);
  }, 14, 40, false), cloth));
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; g.add(new Mesh(tube(Array.from({ length: 9 }, (_, k) => dome(.03 + k * .12, a).multiplyScalar(1.004)), .009), trim)); }
  const button = new Mesh(new SphereGeometry(.07, 16, 10), trim);
  button.position.y = .82;
  g.add(button);
  g.add(new Mesh(ring(.785, .01, .905, .018), trim));
  g.scale.setScalar(1);
  g.position.y = -.25;
  g.rotation.x = .12;
  return g;
}

// A small woven pattern, so the cloth does not look like plastic
function weave() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) {
    const l = 150 + (((i >> 1) + (j >> 1)) % 2 ? 60 : 0) + Math.random() * 40;
    x.fillStyle = `rgb(${l},${l},${l})`;
    x.fillRect(i, j, 1, 1);
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = 1000; // RepeatWrapping
  t.repeat.set(26, 18);
  return t;
}

export function wardrobe() {
  const bumpMap = weave();
  const cloth = new MeshStandardMaterial({ color: '#6a55f2', roughness: .85, bumpMap, bumpScale: .6, side: DoubleSide });
  const trim = new MeshStandardMaterial({ color: '#cabfff', roughness: .8, side: DoubleSide });
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 160;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const print = new MeshStandardMaterial({ map, transparent: true, roughness: .9 });
  return {
    make: { dress: () => dress(cloth, trim), shirt: () => shirt(cloth, trim, print), cap: () => cap(cloth, trim) },
    color(main, second) { cloth.color.set(main); trim.color.set(second); },
    cloth, trim,
    write(text) {
      const x = canvas.getContext('2d');
      x.clearRect(0, 0, 512, 160);
      x.font = '800 120px "Schibsted Grotesk", system-ui, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
      x.fillText(text, 256, 86, 490);
      map.needsUpdate = true;
    }
  };
}
