# Versalo landing page

One-page site for a fictional product, made for a work sample: https://matheusdiamantino.github.io/versalo/

- `index.html`: page, styles, SEO tags and the signup form
- `src/main.js`: sample store in seven languages and scroll motion (GSAP)
- `src/scene.js`: the scroll film and the product viewer (three.js), loaded after the page is ready
- `src/props.js`: models, fabric, studio light and printed text
- `models/`: compressed 3D files
- `js/`: built files

Build: `npm install`, then `npm run build`. To see the 3D on your computer, serve the folder, for example with `npx serve`.

Devices without a graphics chip see pictures instead of live 3D, so the page stays fast there. Add `?3d` to the address to force the 3D version.

## Credits

- Trainer: [Materials Variants Shoe](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe), (c) 2021 Shopify, CC BY 4.0. Textures resized and compressed.
- T-shirt and dress: made for this page with a cloth simulation.
