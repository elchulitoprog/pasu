# Pasu

Billetera digital minimalista para guardar membresías y mostrar códigos de barras escaneables en caja.

**Demo en vivo:** [elchulitoprog.github.io/pasu](https://elchulitoprog.github.io/pasu/)

![Pantalla principal de Pasu](./public/screenshot-home.png)

## Características

- Tarjetas digitales con apodo, comercio, categoría y color
- Escaneo de código de barras desde cámara o imagen (ZXing)
- Render de CODE128 y otros formatos con JsBarcode
- Filtros por categoría (membresía, recompensas, transporte, etc.)
- Almacenamiento local en el navegador (`localStorage`) — funciona sin conexión
- Tarjeta de ejemplo **Monedero Naranja** para probar al instante

## Desarrollo

```bash
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto `http://localhost:5173`).

## Producción

```bash
npm run build
npm run preview
```

Para GitHub Pages el build usa base `/pasu/` (ver `.github/workflows/deploy-pages.yml`). URL pública: [https://elchulitoprog.github.io/pasu/](https://elchulitoprog.github.io/pasu/). Tras `vite build`, el script `copy-spa-404.mjs` copia `index.html` a `404.html` para que rutas profundas del SPA (p. ej. `/pasu/agregar`) no devuelvan 404 en GitHub Pages.

## Stack

React 19, Vite, TypeScript, React Router, Framer Motion, @fontsource/dm-sans, ZXing, JsBarcode.
