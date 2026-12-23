import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, SRGBColorSpace, Vector3
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const FONT = '"Schibsted Grotesk", system-ui, sans-serif';

// Both files are read once and shared by the film and the store
let files = null;
export function load() {
  if (files) return files;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  files = Promise.all([loader.loadAsync('models/shoe.glb'), loader.loadAsync('models/clothes.glb')]);
  return files;
}

// Studio light: soft boxes around the product, turned into reflections
export function studio(renderer, night) {
  const room = new Scene();
  room.background = new Color(night ? '#07041a' : '#aeb4d8');
  const box = (color, power, w, h, x, y, z) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  if (night) {
    box('#ffffff', 9, 5, 2.4, -2, 6, 3);
    box('#6f8dff', 14, 1.2, 6, 6, 1.5, -3);
    box('#b06bff', 13, 1.2, 6, -6.5, 1.5, -2.5);
    box('#e8e4ff', 3, 3, 3, 3, 2, 7);
  } else {
    box('#ffffff', 5, 6, 4, -2, 6, 4);
    box('#ffffff', 4, 2, 6, 6, 1, 1);
    box('#8f7dff', 3, 2, 6, -6, 1, -3);
  }
  const pm = new PMREMGenerator(renderer);
  const texture = pm.fromScene(room, .02).texture;
  pm.dispose();
  return texture;
}

let weaveTexture = null;
function weave() {
  if (weaveTexture) return weaveTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) {
    const over = ((i >> 2) + (j >> 2)) % 2;
    const l = 110 + 70 * (over ? Math.sin((i % 4 + .5) / 4 * Math.PI) : Math.sin((j % 4 + .5) / 4 * Math.PI)) + Math.random() * 30;
    x.fillStyle = `rgb(${l},${l},${l})`;
    x.fillRect(i, j, 1, 1);
  }
  weaveTexture = new CanvasTexture(c);
  weaveTexture.wrapS = weaveTexture.wrapT = RepeatWrapping;
  weaveTexture.repeat.set(70, 40);
  weaveTexture.anisotropy = 4;
  return weaveTexture;
}

const fabric = color => new MeshPhysicalMaterial({
  color, roughness: .82, bumpMap: weave(), bumpScale: 1.4, side: DoubleSide, vertexColors: true,
  envMapIntensity: .7, sheen: .3, sheenRoughness: .45, sheenColor: new Color(color).lerp(new Color('#ffffff'), .45)
});

// A thin copy of the front of the shirt, where the word is printed
function printArea(mesh, material) {
  mesh.updateMatrixWorld(true);
  const { position, normal, uv } = mesh.geometry.attributes, index = mesh.geometry.index;
  const pos = [], nor = [], tex = [], p = new Vector3(), n = new Vector3();
  const spot = i => [uv.getX(i) * 2 - .5, -uv.getY(i) * 1.12];
  for (let t = 0; t < index.count; t += 3) {
    const ids = [0, 1, 2].map(k => index.getX(t + k)), s = ids.map(spot);
    if (!s.every(([x, y]) => Math.abs(x) < .17 && y < -.12 && y > -.29)) continue;
    ids.forEach((i, k) => {
      p.fromBufferAttribute(position, i);
      n.fromBufferAttribute(normal, i).normalize();
      p.addScaledVector(n, .0022 / mesh.scale.x);
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      tex.push((s[k][0] + .155) / .31, (s[k][1] + .262) / .116);
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(tex, 2));
  return new Mesh(g, material);
}

export function textTexture(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return {
    map,
    write(text, { color = '#ffffff', size = .72, weight = 800, glow = 0 } = {}) {
      const x = canvas.getContext('2d');
      x.clearRect(0, 0, w, h);
      x.font = `${weight} ${h * size}px ${FONT}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = color;
      if (glow) { x.shadowColor = '#7a5cff'; x.shadowBlur = glow; x.fillText(text, w / 2, h * .53, w * .9); }
      x.shadowBlur = glow / 4;
      x.fillText(text, w / 2, h * .53, w * .9);
      map.needsUpdate = true;
    }
  };
}

// The shading saved in the file is too dark inside tight folds
function soften(g) {
  if (g.userData.soft) return;
  g.userData.soft = true;
  const c = g.attributes.color;
  for (let i = 0; i < c.count; i++) { const v = .4 + .6 * c.getX(i); c.setXYZ(i, v, v, v); }
}

function garment(scene, name, color, height) {
  const cloth = fabric(color), g = new Group();
  const body = scene.getObjectByName(name).clone(), trim = scene.getObjectByName(name + '_trim').clone();
  soften(body.geometry);
  body.material = trim.material = cloth;
  const inner = new Group();
  inner.add(body, trim);
  const print = name === 'shirt' ? textTexture(1024, 384) : null;
  if (print) {
    const mark = printArea(body, new MeshStandardMaterial({ map: print.map, transparent: true, roughness: .75 }));
    body.add(mark);
    mark.position.set(0, 0, 0);
  }
  const tall = name === 'shirt' ? .73 : 1.1;
  inner.scale.setScalar(height / tall);
  inner.position.y = height;
  g.add(inner);
  return {
    group: g,
    color(c) { cloth.color.set(c); cloth.sheenColor.set(c).lerp(new Color('#ffffff'), .45); },
    write(t, o) { if (print) print.write(t, { size: .62, ...o }); }
  };
}

export async function props({ shoe, shirt, dress } = {}) {
  const [a, b] = await load();
  const out = {};
  if (shoe) {
    const g = new Group(), body = a.scene.clone();
    let mesh;
    body.traverse(o => { if (o.isMesh) mesh = o; });
    const s = shoe.length / .3;
    body.scale.multiplyScalar(s);
    g.add(body);
    const variants = mesh.userData.gltfExtensions?.KHR_materials_variants?.mappings || [];
    out.shoe = {
      group: g,
      async color(i) {
        const v = variants.find(m => m.variants.includes(i));
        if (v) { const m = await a.parser.getDependency('material', v.material); mesh.material = m; g.userData.twin?.traverse(o => { if (o.isMesh) o.material = m; }); }
      }
    };
  }
  if (shirt) out.shirt = garment(b.scene, 'shirt', shirt.color, shirt.height);
  if (dress) out.dress = garment(b.scene, 'dress', dress.color, dress.height);
  return out;
}
