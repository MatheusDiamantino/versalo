import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Shop card: piece, colour and language ----------
const COPY = {
  en: { cta: 'Add to cart', hi: 'Hello', dress: ['Linen summer dress', 'Light, soft and easy to wash.'], shirt: ['Cotton T-shirt', 'A simple fit for every day.'], cap: ['Classic cap', 'Shade for sunny days.'] },
  es: { cta: 'Añadir al carrito', hi: 'Hola', dress: ['Vestido de verano de lino', 'Ligero, suave y fácil de lavar.'], shirt: ['Camiseta de algodón', 'Un corte sencillo para cada día.'], cap: ['Gorra clásica', 'Sombra para los días de sol.'] },
  de: { cta: 'In den Warenkorb', hi: 'Hallo', dress: ['Sommerkleid aus Leinen', 'Leicht, weich und pflegeleicht.'], shirt: ['Baumwoll-T-Shirt', 'Ein schlichter Schnitt für jeden Tag.'], cap: ['Klassische Kappe', 'Schatten für sonnige Tage.'] },
  fr: { cta: 'Ajouter au panier', hi: 'Bonjour', dress: ['Robe d’été en lin', 'Légère, douce et facile à laver.'], shirt: ['T-shirt en coton', 'Une coupe simple pour tous les jours.'], cap: ['Casquette classique', 'De l’ombre pour les jours de soleil.'] },
  pt: { cta: 'Adicionar ao carrinho', hi: 'Olá', dress: ['Vestido de verão de linho', 'Leve, macio e fácil de lavar.'], shirt: ['Camiseta de algodão', 'Um corte simples para todo dia.'], cap: ['Boné clássico', 'Sombra para dias de sol.'] },
  ja: { cta: 'カートに入れる', hi: 'こんにちは', dress: ['リネンのサマードレス', '軽くて柔らかく、洗濯も簡単。'], shirt: ['コットンTシャツ', '毎日着られるシンプルな形。'], cap: ['クラシックキャップ', '晴れた日の日よけに。'] },
  ar: { cta: 'أضف إلى السلة', hi: 'مرحبا', dress: ['فستان صيفي من الكتان', 'خفيف وناعم وسهل الغسل.'], shirt: ['تيشيرت قطني', 'قصة بسيطة لكل يوم.'], cap: ['قبعة كلاسيكية', 'ظل للأيام المشمسة.'] }
};
const pick = { lang: 'en', piece: 'dress', color: ['#6a55f2', '#cabfff'] };
const card = $('#p-copy');
const parts = [$('#p-name'), $('#p-text'), $('#p-cta')];
let shop = null;

const press = (all, on) => all.forEach(b => b.setAttribute('aria-pressed', String(b === on)));
function rewrite() {
  const write = () => {
    const c = COPY[pick.lang];
    card.lang = pick.lang;
    card.dir = pick.lang === 'ar' ? 'rtl' : 'ltr';
    [...c[pick.piece], c.cta].forEach((t, i) => { parts[i].textContent = t; });
    if (shop) shop.write(c.hi);
  };
  gsap.killTweensOf(parts);
  if (still) return write();
  gsap.timeline()
    .to(parts, { yPercent: -60, opacity: 0, duration: .18, stagger: .04, ease: 'power2.in' })
    .add(write)
    .fromTo(parts, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .4, stagger: .06, ease: 'power3.out' });
}
const langs = $$('[data-lang]'), pieces = $$('[data-piece]'), colors = $$('[data-color]');
langs.forEach(b => b.addEventListener('click', () => { pick.lang = b.dataset.lang; press(langs, b); rewrite(); }));
pieces.forEach(b => b.addEventListener('click', () => { pick.piece = b.dataset.piece; press(pieces, b); $('#model img').src = `img/${pick.piece}.webp`; if (shop) shop.show(pick.piece); rewrite(); }));
colors.forEach(b => b.addEventListener('click', () => { pick.color = b.dataset.color.split(' '); press(colors, b); if (shop) shop.color(...pick.color); }));

// ---------- Scroll motion ----------
if (!still) {
  gsap.from('.benefit', { y: 48, opacity: 0, duration: .7, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '.benefits', start: 'top 75%' } });
  gsap.fromTo('#product', { rotate: -3, y: 40 }, { rotate: 1, y: -10, ease: 'none', scrollTrigger: { trigger: '.demo', start: 'top bottom', end: 'center center', scrub: .6 } });
}

// ---------- 3D: loaded once, after the page is ready and when a scene is near the screen ----------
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
const canDo3D = location.search === '?3d' || hasGraphicsChip();
let loading = null;
const load3D = () => loading || (loading = new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = 'js/scene.js';
  s.onload = () => ok(window.VersaloScene);
  s.onerror = fail;
  document.head.append(s);
}));
const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
function whenNear(box, start) {
  if (!canDo3D) return;
  new IntersectionObserver((list, io) => {
    if (!list[0].isIntersecting) return;
    io.disconnect();
    idle(() => load3D().then(start).then(() => box.classList.add('on')).catch(() => {})); // without WebGL the picture stays
  }, { rootMargin: '200px' }).observe(box);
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
whenNear($('#globe'), m => pauseButton($('#pause'), m.hero($('#globe'), gsap, still)));
whenNear($('#model'), m => {
  shop = m.shop($('#model'), gsap, still);
  shop.color(...pick.color);
  shop.write(COPY[pick.lang].hi);
  shop.show(pick.piece);
  pauseButton($('#pause2'), shop);
  $('#colors').hidden = false;
});
