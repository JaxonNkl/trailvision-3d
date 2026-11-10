import {localizationPlugin} from './tools/localize_source.mjs';
import {runtimeDataHeaders} from './tools/runtime_data_headers.mjs';
import { defineConfig } from "vite";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { sitePages } from "./site/render.mjs";
import { readFileSync } from "node:fs";
// Cesium's workers and assets keep their names between releases, so they live under a
// folder named after the Cesium version and can be cached for a year (see public/_headers).
const CESIUM_VERSION=JSON.parse(readFileSync(new URL("./node_modules/cesium/package.json",import.meta.url),"utf8")).version;
const CESIUM_DIR=`cesium-${CESIUM_VERSION}`;
export default defineConfig({
  appType: "mpa",
  worker: {format: 'es'},
  build: {
    manifest: true,
    rollupOptions: {
      input: { main: "index.html", map: "mapa/index.html", modelPreview: "model-preview.html", swissPilot: "pilot-szwajcaria/index.html" },
      output: {
        // Keep pure shader strings and math/geometry separate from the engine.
        // Avoid splitting interdependent Scene/Renderer classes across chunks.
        manualChunks(id) {
          if (id.includes('vite/preload-helper') || id.includes('vite/modulepreload-polyfill')) return 'vite-runtime';
          if (!id.includes('/node_modules/')) return;
          if (id.includes('/qrcode-generator/')) return 'route-qr';
          if (id.includes('/@cesium/core/')) return 'cesium-core';
          if (id.includes('/@cesium/engine/Source/Shaders/')) return 'cesium-shaders';
          if (id.includes('/@cesium/engine/')) return 'cesium-engine';
          if (id.includes('/@cesium/widgets/')) return 'cesium-widgets';
          return 'vendor';
        },
      },
    },
  },
  define: { CESIUM_BASE_URL: JSON.stringify(`/${CESIUM_DIR}`) },
  plugins: [localizationPlugin(),runtimeDataHeaders(),
    {
      name: "public-atlas-pages",
      configureServer(server) {
        const pages = sitePages();
        server.middlewares.use((request, response, next) => {
          const url = "url" in request && typeof request.url === "string" ? request.url : "/";
          const path = new URL(url, "http://localhost").pathname;
          const html = pages.get(path);
          if (path === "/" || !html) return next();
          response.setHeader("Content-Type", "text/html; charset=utf-8");
          response.end(html);
        });
      },
    },
    viteStaticCopy({
      targets: [
        {
          src: "node_modules/cesium/Build/Cesium/Workers",
          dest: CESIUM_DIR,
        },
        {
          src: "node_modules/cesium/Build/Cesium/ThirdParty",
          dest: CESIUM_DIR,
        },
        {
          src: "node_modules/cesium/Build/Cesium/Assets",
          dest: CESIUM_DIR,
        },
        {
          src: "node_modules/cesium/Build/Cesium/Widgets",
          dest: CESIUM_DIR,
        },
      ],
    }),
  ],
});
