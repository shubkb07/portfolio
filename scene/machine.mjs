import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  AmbientLight,
  DirectionalLight,
  CanvasTexture,
  MeshBasicMaterial,
  Mesh,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
export async function loadMachine(canvas) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  let model;
  try {
    model = (await new GLTFLoader().loadAsync("/workstation/terminal.glb"))
      .scene;
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
  const scene = new Scene(),
    camera = new OrthographicCamera(-3, 3, 2.5, -2.5, 0.1, 50);
  scene.add(model, new AmbientLight(0xfff9e9, 1.7));
  for (const [pos, power, color] of [
    [[-4, 7, 6], 3, 0xffe1b9],
    [[4, 5, -3], 3, 0xffa276],
    [[1, 2, 5], 0.7, 0xc2deff],
  ]) {
    const lamp = new DirectionalLight(color, power);
    lamp.position.set(...pos);
    scene.add(lamp);
  }
  const img = document.createElement("canvas");
  img.width = 640;
  img.height = 420;
  const ctx = img.getContext("2d"),
    texture = new CanvasTexture(img);
  texture.colorSpace = SRGBColorSpace;
  const screen = new Mesh(
    new PlaneGeometry(2.39, 1.58),
    new MeshBasicMaterial({ map: texture }),
  );
  screen.position.set(-0.12, 2.23, 1.063);
  scene.add(screen);
  const center = new Vector3(-0.16, 1.57, 0.45);
  let previous = "",
    w = 0,
    h = 0;
  return (width, height, yaw, pitch, time, title, company) => {
    if (w !== width || h !== height) {
      w = width;
      h = height;
      const aspect = w / h;
      camera.left = -2.925;
      camera.right = 2.925;
      camera.top = 2.925 / aspect;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    if (previous !== title + "|" + company) {
      previous = title + "|" + company;
      ctx.fillStyle = "#101f18";
      ctx.fillRect(0, 0, 640, 420);
      ctx.fillStyle = "#82e9a0";
      ctx.font = "bold 26px monospace";
      ctx.fillText("> PROJECT LOADED", 30, 70);
      ctx.font = "bold 59px monospace";
      ctx.fillText(title, 30, 200, 570);
      ctx.font = "25px monospace";
      ctx.fillText(company, 32, 255, 560);
      ctx.fillRect(32, 320, 19, 5);
      ctx.fillStyle = "rgba(10,26,17,.17)";
      for (let i = 0; i < 420; i += 4) ctx.fillRect(0, i, 640, 1);
      texture.needsUpdate = true;
    }
    const angle = 0.53 + yaw * 0.33 + Math.sin(time * 0.22) * 0.045;
    camera.position.set(
      center.x + Math.sin(angle) * 10,
      5.45 + pitch * 0.8,
      center.z + Math.cos(angle) * 10,
    );
    camera.lookAt(center);
    renderer.render(scene, camera);
  };
}
