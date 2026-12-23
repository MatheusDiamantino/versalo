import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0); // on a slow device the intro still ends on time

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- The store that changes language ----------
const COPY = {
  en: { nav: ['New in', 'Clothing', 'Shoes', 'Bag'], cta: 'Add to bag', size: 'Size', hi: 'Hello', shoe: ['Everyday trainer', 'Light mesh and a soft sole, made for long walks.'], shirt: ['Heavy cotton T-shirt', 'Thick cotton with a loose, straight fit.'], dress: ['Summer jersey dress', 'Fitted at the waist, free in the skirt.'] },
  es: { nav: ['Novedades', 'Ropa', 'Zapatos', 'Bolsa'], cta: 'Añadir a la bolsa', size: 'Talla', hi: 'Hola', shoe: ['Zapatilla de diario', 'Malla ligera y suela suave, para caminar mucho.'], shirt: ['Camiseta de algodón grueso', 'Algodón grueso con corte recto y suelto.'], dress: ['Vestido de punto de verano', 'Ajustado en la cintura, suelto en la falda.'] },
  de: { nav: ['Neu', 'Kleidung', 'Schuhe', 'Tasche'], cta: 'In die Tasche', size: 'Größe', hi: 'Hallo', shoe: ['Sneaker für jeden Tag', 'Leichtes Mesh und weiche Sohle für lange Wege.'], shirt: ['T-Shirt aus fester Baumwolle', 'Feste Baumwolle, lockerer und gerader Schnitt.'], dress: ['Sommerkleid aus Jersey', 'Schmal an der Taille, weit im Rock.'] },
  fr: { nav: ['Nouveautés', 'Vêtements', 'Chaussures', 'Panier'], cta: 'Ajouter au panier', size: 'Taille', hi: 'Bonjour', shoe: ['Basket de tous les jours', 'Maille légère et semelle souple, pour marcher longtemps.'], shirt: ['T-shirt en coton épais', 'Coton épais, coupe droite et ample.'], dress: ['Robe d’été en jersey', 'Ajustée à la taille, ample en bas.'] },
  pt: { nav: ['Novidades', 'Roupas', 'Calçados', 'Sacola'], cta: 'Adicionar à sacola', size: 'Tamanho', hi: 'Olá', shoe: ['Tênis para o dia a dia', 'Malha leve e sola macia, para caminhar bastante.'], shirt: ['Camiseta de algodão encorpado', 'Algodão grosso, com corte reto e solto.'], dress: ['Vestido de malha de verão', 'Justo na cintura, solto na saia.'] },
  ja: { nav: ['新着', 'ウェア', 'シューズ', 'バッグ'], cta: 'バッグに入れる', size: 'サイズ', hi: 'こんにちは', shoe: ['毎日のスニーカー', '軽いメッシュと柔らかいソール。長い散歩に。'], shirt: ['厚手コットンTシャツ', '厚手のコットン。ゆったりしたまっすぐな形。'], dress: ['夏のジャージードレス', '腰はすっきり、スカートはふんわり。'] },
  ar: { nav: ['جديدنا', 'ملابس', 'أحذية', 'الحقيبة'], cta: 'أضف إلى الحقيبة', size: 'المقاس', hi: 'مرحبا', shoe: ['حذاء لكل يوم', 'قماش شبكي خفيف ونعل ناعم للمشي الطويل.'], shirt: ['تيشيرت قطن سميك', 'قطن سميك بقصة مستقيمة وواسعة.'], dress: ['فستان صيفي من الجيرسيه', 'ضيق عند الخصر وواسع في التنورة.'] }
};
const pick = { lang: 'en', piece: 'shoe', shoe: '0', cloth: '#5b45ea' };
const store = $('#store');
const texts = $$('#store [data-t]');
let shop = null;

const press = (all, on) => all.forEach(b => b.setAttribute('aria-pressed', String(b === on)));
function fill() {
  const c = COPY[pick.lang], [name, text] = c[pick.piece];
  const v = { n0: c.nav[0], n1: c.nav[1], n2: c.nav[2], n3: c.nav[3], name, text, size: c.size, cta: c.cta };
  store.lang = pick.lang;
  store.dir = pick.lang === 'ar' ? 'rtl' : 'ltr';
  texts.forEach(e => { e.textContent = v[e.dataset.t]; });
  if (shop) shop.write(c.hi);
}
function rewrite() {
  gsap.killTweensOf(texts);
  if (still) return fill();
  gsap.timeline()
    .to(texts, { yPercent: -70, opacity: 0, duration: .2, stagger: .025, ease: 'power2.in' })
    .add(fill)
    .fromTo(texts, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, stagger: .035, ease: 'power3.out' });
}
const langs = $$('[data-lang]'), pieces = $$('[data-piece]'), swatches = $$('[data-color]');
function showSwatches() {
  const shoe = pick.piece === 'shoe';
  swatches.forEach(b => {
    b.hidden = (b.dataset.for === 'shoe') !== shoe;
    b.setAttribute('aria-pressed', String(b.dataset.color === (shoe ? pick.shoe : pick.cloth)));
  });
}
langs.forEach(b => b.addEventListener('click', () => { pick.lang = b.dataset.lang; press(langs, b); rewrite(); }));
pieces.forEach(b => b.addEventListener('click', () => {
  pick.piece = b.dataset.piece;
  press(pieces, b);
  $('#model img').src = `img/${pick.piece}.webp`;
  showSwatches();
  if (shop) shop.show(pick.piece);
  rewrite();
}));
swatches.forEach(b => b.addEventListener('click', () => {
  const c = b.dataset.color;
  if (b.dataset.for === 'shoe') { pick.shoe = c; shop?.color('shoe', +c); } else { pick.cloth = c; shop?.color('shirt', c); shop?.color('dress', c); }
  showSwatches();
}));
showSwatches();

// ---------- Scroll motion ----------
const shots = $$('.shot');
const watch = new IntersectionObserver(list => list.forEach(e => {
  if (e.isIntersecting) change(shots.indexOf(e.target));
}), { rootMargin: '-50% 0px -50% 0px' });
function change(i) {
  $$('.still').forEach((s, n) => {
    if (n <= i + 1) s.querySelectorAll('[data-src]').forEach(q => { q[q.tagName === 'IMG' ? 'src' : 'srcset'] = q.dataset.src; q.removeAttribute('data-src'); });
    s.classList.toggle('now', n === i);
  });
}
shots.forEach(s => watch.observe(s));
if (!still) {
  shots.slice(1).forEach(s => gsap.from(s.querySelectorAll('h2, p'), { y: 60, opacity: 0, stagger: .1, ease: 'none', scrollTrigger: { trigger: s, start: 'top 42%', end: 'top 6%', scrub: .4 } }));
  gsap.from('#store', { y: 120, rotateX: 14, scale: .94, transformOrigin: '50% 0', ease: 'none', scrollTrigger: { trigger: '#store', start: 'top bottom', end: 'top 35%', scrub: .6 } });
  $$('.row').forEach((r, i) => gsap.fromTo(r, { xPercent: i % 2 ? -30 : 0 }, { xPercent: i % 2 ? 0 : -30, ease: 'none', scrollTrigger: { trigger: '.words', start: 'top bottom', end: 'bottom top', scrub: .6 } }));
  gsap.fromTo('.tag', { rotate: -9 }, { rotate: 3, ease: 'none', scrollTrigger: { trigger: '.buy', start: 'top bottom', end: 'center center', scrub: 1.4 } });
}

// ---------- 3D: loaded after the page is ready ----------
// Without a graphics chip 3D would freeze the page, so those devices keep the pictures. ?3d forces it.
function hasGraphicsChip() {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const lose = gl.getExtension('WEBGL_lose_context');
  if (lose) lose.loseContext();
  return !/swiftshader|llvmpipe|softpipe|basic render/i.test(name);
}
// A file opened from the disk cannot read the models, so it also keeps the pictures
const canDo3D = location.protocol !== 'file:' && (location.search === '?3d' || hasGraphicsChip());
let loading = null;
const load3D = () => loading || (loading = new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = 'js/scene.js?3';
  s.onload = () => ok(window.VersaloScene);
  s.onerror = fail;
  document.head.append(s);
}));
const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
function whenNear(box, margin, start) {
  if (!canDo3D) return;
  new IntersectionObserver((list, io) => {
    if (!list[0].isIntersecting) return;
    io.disconnect();
    idle(() => load3D().then(start).then(() => box.classList.add('on')).catch(() => {})); // on failure the pictures stay
  }, { rootMargin: margin }).observe(box);
}
function pauseButton(button, view) {
  if (still) return;
  button.hidden = false;
  button.addEventListener('click', () => {
    const off = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(off));
    button.textContent = off ? 'Play motion' : 'Pause motion';
    view.pause(off);
  });
}
whenNear($('#stage'), '0px', async m => {
  const view = await m.film($('#stage'), gsap, still);
  view.follow(ScrollTrigger, $('#shots'));
  view.intro();
  pauseButton($('#pause'), view);
});
whenNear($('#model'), '600px', async m => {
  const view = await m.shop($('#model'), gsap, still);
  view.color('shoe', +pick.shoe);
  view.color('shirt', pick.cloth);
  view.color('dress', pick.cloth);
  view.write(COPY[pick.lang].hi);
  view.show(pick.piece);
  shop = view;
  pauseButton($('#pause2'), view);
  $('#colors').hidden = $('#print').hidden = false;
});
