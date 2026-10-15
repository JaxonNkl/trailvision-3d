import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
export default defineConfig({
  define: { CESIUM_BASE_URL: JSON.stringify('/cesiumStatic') },
  plugins: [viteStaticCopy({targets: [
    {src:'node_modules/cesium/Build/Cesium/Workers',dest:'cesiumStatic'},
    {src:'node_modules/cesium/Build/Cesium/ThirdParty',dest:'cesiumStatic'},
    {src:'node_modules/cesium/Build/Cesium/Assets',dest:'cesiumStatic'},
    {src:'node_modules/cesium/Build/Cesium/Widgets',dest:'cesiumStatic'},
  ]})]
});
