import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const cameraFrame = { x: 100, y: 235, width: 515, height: 355, pivotX: 360, pivotY: 541 };

export function createCameraTurntable(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!context) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const studio = new RoomEnvironment();
  const maps = new THREE.PMREMGenerator(renderer);
  const environment = maps.fromScene(studio, 0.07, 0.1, 100);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.29;
  studio.dispose();
  maps.dispose();
  const { x, y, width, height, pivotX, pivotY } = cameraFrame;
  const camera = new THREE.OrthographicCamera(x - pivotX, x + width - pivotX, pivotY - y, pivotY - y - height, 1, 1600);
  camera.position.set(0, 197, 900);
  camera.lookAt(0, 0, 0);

  const body = new THREE.Group();
  scene.add(body, new THREE.HemisphereLight(0xe0ead9, 0x293321, 1.35));
  const key = new THREE.DirectionalLight(0xfff7e7, 3.2);
  key.position.set(-270, 410, 235);
  const rim = new THREE.DirectionalLight(0xc9dfbc, 1.35);
  rim.position.set(220, 155, -275);
  scene.add(key, rim);

  const material = (color: number, roughness: number, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const shell = material(0x111415, 0.51, 0.13);
  const rubber = material(0x101111, 0.94);
  const trim = material(0x303330, 0.41, 0.46);
  const graphite = material(0x202221, 0.59, 0.18);
  const fabric = material(0x171817, 0.98);
  const screen = material(0x283532, 0.26, 0.44);
  const red = material(0x713021, 0.62);
  const lettering = material(0x858679, 0.75);
  const materials: THREE.Material[] = [shell, rubber, trim, graphite, fabric, screen, red, lettering];
  const grainPixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const grain = 110 + ((i * 47 + (i % 61) * (i % 73) * 17) % 88);
    grainPixels.set([grain, grain, grain, 255], i * 4);
  }
  const grain = new THREE.DataTexture(grainPixels, 64, 64);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.magFilter = THREE.LinearFilter;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.repeat.set(3, 3);
  grain.needsUpdate = true;
  for (const surface of [shell, graphite, rubber, fabric]) {
    surface.bumpMap = grain;
    surface.bumpScale = surface === fabric ? 1.1 : 0.29;
  }
  const geometries = new Set<THREE.BufferGeometry>();
  const detailTextures: THREE.Texture[] = [];

  function mesh(geometry: THREE.BufferGeometry, surface: THREE.Material, x: number, y: number, z: number) {
    geometries.add(geometry);
    const result = new THREE.Mesh(geometry, surface);
    result.position.set(x, y, z);
    body.add(result);
    return result;
  }

  function box(w: number, h: number, d: number, radius: number, surface: THREE.Material, x: number, y: number, z: number) {
    return mesh(new RoundedBoxGeometry(w, h, d, 2, radius), surface, x, y, z);
  }

  function ring(radius: number, length: number, surface: THREE.Material, x: number, y: number, z: number) {
    const result = mesh(new THREE.CylinderGeometry(radius, radius, length, 48), surface, x, y, z);
    result.rotation.x = Math.PI / 2;
    return result;
  }

  function artwork(width: number, height: number, paint: (context: CanvasRenderingContext2D) => void) {
    const image = document.createElement("canvas");
    image.width = width;
    image.height = height;
    paint(image.getContext("2d")!);
    const texture = new THREE.CanvasTexture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    detailTextures.push(texture);
    return texture;
  }

  const screwHead = new THREE.CylinderGeometry(2.1, 2.1, 0.9, 16);
  const screwSlot = new THREE.BoxGeometry(0.4, 0.55, 2.8);
  function sideScrew(x: number, y: number, z: number) {
    mesh(screwHead, trim, x, y, z).rotation.z = Math.PI / 2;
    mesh(screwSlot, rubber, x + 0.55, y, z).rotation.x = 0.4 + z / 10;
  }

  box(112, 116, 145, 6, shell, 0, 62, -30);
  box(109, 12, 149, 4, rubber, 0, 6, -28);
  box(102, 12, 133, 3, graphite, 0, 117, -29);
  box(105, 4, 140, 1.5, trim, 0, 12, -26);
  box(4, 92, 116, 2.2, rubber, 56, 64, -27);
  box(3, 88, 112, 2, shell, 58, 64, -27);
  box(12, 69, 23, 4, rubber, -58, 54, -56);
  box(80, 79, 18, 4, graphite, 0, 69, -106);
  box(69, 67, 29, 4, shell, 4, 69, -124);
  box(57, 50, 1.8, 2, rubber, 4, 65, -139);
  box(21, 3, 2, 0.5, trim, 13, 91, -140);
  for (let i = 0; i < 4; i++) {
    box(2, 4, 0.8, 0.3, i === 0 ? red : lettering, -17 + i * 5, 47, -140);
  }
  box(23, 58, 109, 9, rubber, -52, 67, -26).rotation.z = 0.095;
  for (let i = 0; i < 8; i++) {
    box(1.8, 18, 2.2, 0.6, graphite, -65, 76, 10 - i * 9).rotation.x = 0.22;
  }
  box(17, 26, 31, 3, graphite, -6, 135, -57);
  box(18, 27, 20, 3, shell, -6, 136, 27);
  box(27, 13, 124, 5, rubber, -6, 151, -17);
  box(24, 3, 107, 1.2, graphite, -6, 159, -17);
  box(34, 7, 33, 2, trim, -6, 165, 29);
  for (const x of [-19, 7]) {
    box(3, 2, 26, 0.6, graphite, x, 169, 29);
  }
  box(12, 24, 15, 3, graphite, -13, 180, 23);
  ring(16, 10, rubber, -13, 193, 27);
  ring(12, 81, trim, -13, 193, 54);
  mesh(new THREE.CapsuleGeometry(17, 79, 12, 32), fabric, -13, 193, 100).rotation.x = Math.PI / 2;
  ring(11, 8, shell, -13, 193, 13);
  const microphoneCable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-13, 193, 4), new THREE.Vector3(-17, 191, -7),
    new THREE.Vector3(-25, 177, -26), new THREE.Vector3(-35, 158, -43),
    new THREE.Vector3(-44, 143, -41),
  ]);
  mesh(new THREE.TubeGeometry(microphoneCable, 18, 1.5, 8, false), rubber, 0, 0, 0);

  const screenPanel = artwork(256, 160, paint => {
    const gradient = paint.createLinearGradient(0, 0, 228, 150);
    gradient.addColorStop(0, "#1f2c2d");
    gradient.addColorStop(0.6, "#10191a");
    gradient.addColorStop(1, "#172423");
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, 256, 160);
    paint.strokeStyle = "#9fb3aa65";
    paint.strokeRect(12, 11, 232, 138);
    paint.strokeRect(88, 55, 80, 50);
    paint.fillStyle = "#dc5d4e";
    paint.beginPath();
    paint.arc(26, 24, 3, 0, Math.PI * 2);
    paint.fill();
    paint.fillStyle = "#cad7cc";
    paint.font = "11px monospace";
    paint.fillText("REC", 35, 28);
    paint.fillText("00:00:00", 177, 28);
    paint.fillText("4K   25p", 23, 138);
    paint.fillText("1/50", 195, 138);
  });
  const monitorSurface = new THREE.MeshBasicMaterial({ map: screenPanel });
  materials.push(monitorSurface);
  box(54, 44, 9, 2.8, graphite, 27, 159, -55);
  box(87, 55, 8, 4, shell, 40, 167, -62);
  box(81, 49, 2, 2, screen, 40, 167, -67);
  mesh(new THREE.PlaneGeometry(75, 45), monitorSurface, 40, 167, -68.2).rotation.y = Math.PI;
  box(23, 18, 55, 4, shell, -5, 144, -67);
  ring(14, 9, graphite, -6, 145, -98);
  ring(19, 10, rubber, -6, 145, -105);

  const buttonGeometry = new THREE.CylinderGeometry(2.9, 2.9, 2.8, 12);
  for (const [row, columns] of [[0, 4], [1, 4], [2, 3], [3, 3]]) {
    for (let column = 0; column < columns; column++) {
      const z = 10 - column * 16;
      const y = 86 - row * 15;
      mesh(buttonGeometry, column === 0 && row === 3 ? red : trim, 61, y, z).rotation.z = Math.PI / 2;
    }
  }
  for (const y of [24, 106]) {
    for (const z of [-79, 26]) sideScrew(59.8, y, z);
  }
  for (let i = 0; i < 7; i++) {
    box(1.2, 22, 1.7, 0.55, graphite, 60.4, 86, -47 - i * 4);
  }
  for (const y of [36, 56]) {
    box(2.4, 15, 23, 2, graphite, 60.2, y, -62);
    box(0.7, 9, 15, 1.6, rubber, 61.7, y, -62);
  }
  const controlMarkings = artwork(512, 384, paint => {
    const captions = [["GAIN", "ND", "WB", "MENU"], ["ISO", "SHUTTER", "IRIS", "FOCUS"], ["CH 1", "CH 2", "AUTO"], ["REC", "AUDIO", "MEDIA"]];
    paint.fillStyle = "#b5b7af";
    paint.font = "15px monospace";
    captions.forEach((row, index) => row.forEach((caption, column) => {
      paint.textAlign = "center";
      paint.fillText(caption, 114 + column * 73, 68 + index * 68);
    }));
    paint.textAlign = "left";
    paint.font = "bold 18px sans-serif";
    paint.fillText("CINEMA", 72, 336);
    paint.font = "13px monospace";
    paint.fillText("SDI   HDMI", 390, 336);
  });
  const decal = new THREE.MeshBasicMaterial({ map: controlMarkings, transparent: true, depthWrite: false });
  materials.push(decal);
  mesh(new THREE.PlaneGeometry(112, 88), decal, 59.65, 64, -27).rotation.y = Math.PI / 2;

  ring(44, 27, graphite, 0, 65, 52);
  ring(43, 39, rubber, 0, 65, 79);
  ring(44, 26, graphite, 0, 65, 109);
  ring(47, 5, trim, 0, 65, 123);
  ring(46, 2.1, shell, 0, 65, 127);
  const lensScale = artwork(1024, 64, paint => {
    paint.fillStyle = "#202323";
    paint.fillRect(0, 0, 1024, 64);
    paint.fillStyle = "#cbc6b0";
    paint.textAlign = "center";
    paint.font = "20px monospace";
    const values = ["24", "28", "35", "50", "70", "85", "105"];
    for (let i = 0; i < values.length; i++) {
      const x = 40 + i * 95;
      paint.fillText(values[i], x, 44);
      paint.fillRect(x, 4, 2, 14);
      paint.fillRect(x + 31, 4, 1, 7);
    }
  });
  const scaleBand = new THREE.MeshStandardMaterial({ map: lensScale, roughness: 0.58, metalness: 0.17 });
  materials.push(scaleBand);
  ring(44.8, 7, scaleBand, 0, 65, 75);
  const zoomGrip = new THREE.BoxGeometry(1.8, 1.75, 9);
  const grip = new THREE.BoxGeometry(2, 2.2, 21);
  for (let i = 0; i < 72; i++) {
    const angle = i / 72 * Math.PI * 2;
    mesh(grip, rubber, Math.cos(angle) * 44, 65 + Math.sin(angle) * 44, 96).rotation.z = angle;
    mesh(zoomGrip, rubber, Math.cos(angle) * 43, 65 + Math.sin(angle) * 43, 62).rotation.z = angle;
  }
  ring(45.5, 1, red, 0, 65, 128.5);

  // Open petal hood with a visible inner wall as the lens turns across the viewer.
  const lip: number[] = [];
  const indices: number[] = [];
  const edges = 80;
  for (let i = 0; i <= edges; i++) {
    const angle = i / edges * Math.PI * 2;
    const u = Math.cos(angle);
    const v = Math.sin(angle);
    const square = 1 / Math.pow(Math.abs(u) ** 5 + Math.abs(v) ** 5, 0.2);
    const nose = 153 + 9 * Math.cos(angle * 4);
    lip.push(46 * u, 65 + 46 * v, 127);
    lip.push(61 * u * square, 65 + 55 * v * square, nose);
    lip.push(58 * u * square, 65 + 52 * v * square, nose - 1);
    lip.push(42 * u, 65 + 42 * v, 129);
    if (i > 0) {
      for (let j = 0; j < 3; j++) {
        const a = (i - 1) * 4 + j;
        const b = i * 4 + j;
        indices.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
  }
  const hood = new THREE.BufferGeometry();
  hood.setAttribute("position", new THREE.Float32BufferAttribute(lip, 3));
  hood.setIndex(indices);
  hood.computeVertexNormals();
  const hoodMaterial = new THREE.MeshStandardMaterial({ color: 0x161715, roughness: 0.67, side: THREE.DoubleSide });
  materials.push(hoodMaterial);
  mesh(hood, hoodMaterial, 0, 0, 0);

  const reflection = document.createElement("canvas");
  reflection.width = reflection.height = 128;
  const paint = reflection.getContext("2d")!;
  const glassShade = paint.createRadialGradient(74, 51, 1, 64, 64, 67);
  glassShade.addColorStop(0, "#182b23");
  glassShade.addColorStop(0.48, "#0e1513");
  glassShade.addColorStop(0.77, "#26342a");
  glassShade.addColorStop(1, "#080c0b");
  paint.fillStyle = glassShade;
  paint.fillRect(0, 0, 128, 128);
  const flare = paint.createRadialGradient(88, 88, 0, 88, 88, 24);
  flare.addColorStop(0, "#e7bc776c");
  flare.addColorStop(1, "#966b2900");
  paint.fillStyle = flare;
  paint.fillRect(0, 0, 128, 128);
  const lensTexture = new THREE.CanvasTexture(reflection);
  lensTexture.colorSpace = THREE.SRGBColorSpace;
  const lens = new THREE.MeshPhysicalMaterial({
    map: lensTexture, roughness: 0.12, metalness: 0.25, clearcoat: 1,
    clearcoatRoughness: 0.08, specularIntensity: 0.84, envMapIntensity: 0.34,
  });
  const glass = new THREE.SphereGeometry(70, 48, 16, 0, Math.PI * 2, 0, 0.55);
  glass.rotateX(Math.PI / 2);
  const positions = glass.getAttribute("position");
  const coordinates = glass.getAttribute("uv");
  for (let i = 0; i < coordinates.count; i++) {
    coordinates.setXY(i, 0.5 + positions.getX(i) / 74, 0.5 + positions.getY(i) / 74);
  }
  mesh(glass, lens, 0, 65, 73);
  for (const [radius, z] of [[40, 135], [41.5, 137.5], [42.8, 140]]) {
    mesh(new THREE.TorusGeometry(radius, 0.85, 10, 56), graphite, 0, 65, z);
  }

  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = shadowCanvas.height = 64;
  const shadowPaint = shadowCanvas.getContext("2d")!;
  const shadowGradient = shadowPaint.createRadialGradient(32, 32, 4, 32, 32, 32);
  shadowGradient.addColorStop(0, "#000d");
  shadowGradient.addColorStop(0.55, "#0007");
  shadowGradient.addColorStop(1, "#0000");
  shadowPaint.fillStyle = shadowGradient;
  shadowPaint.fillRect(0, 0, 64, 64);
  const shadowMap = new THREE.CanvasTexture(shadowCanvas);
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(225, 141), shadowMaterial);
  shadow.position.set(0, -0.5, 4);
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  return {
    resize(width: number, height: number) {
      renderer.setSize(width, height, false);
    },
    draw(progress: number) {
      body.rotation.y = -1.02 + progress * 2 * Math.PI;
      shadow.rotation.z = body.rotation.y;
      renderer.render(scene, camera);
    },
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(surface => surface.dispose());
      grain.dispose();
      detailTextures.forEach(texture => texture.dispose());
      environment.dispose();
      lens.dispose();
      lensTexture.dispose();
      shadow.geometry.dispose();
      shadowMaterial.dispose();
      shadowMap.dispose();
      renderer.dispose();
    },
  };
}
