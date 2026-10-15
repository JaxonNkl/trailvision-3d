import * as Cesium from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";
Cesium.Ion.defaultAccessToken = "";
const viewer = new Cesium.Viewer("preview", {
  baseLayer: false,
  terrainProvider: new Cesium.EllipsoidTerrainProvider(),
  baseLayerPicker: false,
  animation: false,
  timeline: false,
  geocoder: false,
  homeButton: false,
  sceneModePicker: false,
  navigationHelpButton: false,
  fullscreenButton: false,
  infoBox: false,
  selectionIndicator: false,
  skyBox: false,
  skyAtmosphere: false,
});
viewer.scene.globe.show = false;
viewer.scene.backgroundColor = Cesium.Color.fromCssColorString("#24343e");
if (viewer.scene.sun) viewer.scene.sun.show = false;
if (viewer.scene.moon) viewer.scene.moon.show = false;
viewer.scene.light = new Cesium.DirectionalLight({
  direction: new Cesium.Cartesian3(-0.5, 0.5, -1),
  intensity: 2.0,
});
const position = Cesium.Cartesian3.fromDegrees(15.739546, 50.735998, 0);
const center = Cesium.Cartesian3.fromDegrees(15.739546, 50.735998, 9);
const sphere = new Cesium.BoundingSphere(center, 31);
function camera(heading: number, pitch: number, range: number) {
  viewer.camera.flyToBoundingSphere(sphere, {
    duration: 0,
    offset: new Cesium.HeadingPitchRange(
      Cesium.Math.toRadians(heading),
      Cesium.Math.toRadians(pitch),
      range,
    ),
  });
}
(async () => {
  try {
    const model = await Cesium.Model.fromGltfAsync({
      url: "/models/sniezka-obserwatorium.glb",
      modelMatrix: Cesium.Transforms.eastNorthUpToFixedFrame(position),
      scale: 1,
      minimumPixelSize: 0,
    });
    // Public glTF is authored Y-up. Cesium applies its standard axis conversion.
    model.imageBasedLighting.imageBasedLightingFactor = new Cesium.Cartesian2(
      1,
      1,
    );
    viewer.scene.primitives.add(model);
    camera(220, -20, 75);
    document.querySelector("#status")!.textContent =
      "Model GLB wczytany · jednostki: metry";
  } catch (error) {
    document.querySelector("#status")!.textContent =
      "Błąd modelu: " + String(error);
  }
})();
document
  .querySelector("#front")!
  .addEventListener("click", () => camera(220, -20, 75));
document
  .querySelector("#back")!
  .addEventListener("click", () => camera(-25, -20, 86));
document
  .querySelector("#above")!
  .addEventListener("click", () => camera(145, -70, 90));
