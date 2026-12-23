# Versalo landing page

One-page site for a fictional product, made for a work sample.

- `index.html`: page, styles, SEO tags and the signup form
- `src/main.js`: product demo and scroll motion (GSAP)
- `src/scene.js` and `src/clothes.js`: 3D dress, T-shirt and cap, built in code with three.js and loaded after the page is ready
- `js/`: built files

Build: `npm install`, then `npm run build`.

Devices without a graphics chip see pictures instead of live 3D, so the page stays fast there. Add `?3d` to the address to force the 3D version.
