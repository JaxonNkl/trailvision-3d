import {localizationPlugin} from './tools/localize_source.mjs';
import {runtimeDataHeaders} from './tools/runtime_data_headers.mjs';
import { defineConfig } from "vite";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { sitePages } from "./site/render.mjs";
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
  define: { CESIUM_BASE_URL: JSON.stringify("/cesiumStatic") },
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
          dest: "cesiumStatic",
        },
        {
          src: "node_modules/cesium/Build/Cesium/ThirdParty",
          dest: "cesiumStatic",
        },
        {
          src: "node_modules/cesium/Build/Cesium/Assets",
          dest: "cesiumStatic",
        },
        {
          src: "node_modules/cesium/Build/Cesium/Widgets",
          dest: "cesiumStatic",
        },
      ],
    }),
  ],
});
