import {
  BufferAttribute, BufferGeometry, CylinderGeometry, DataTexture, DirectionalLight, DoubleSide,
  Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, PlaneGeometry,
  Quaternion, RepeatWrapping, Scene, SRGBColorSpace, Texture, Vector3, WebGLRenderer,
} from "three";
import { createTentPack } from "./tent-pack";

const SIDES = 72;
const RINGS = 20;
const FLOOR_Y = 0.04;
const halfWidth = 1.18;
const halfDepth = 0.98;
const domeHeight = 1.33;
const up = new Vector3(0, 1, 0);
const mix = (from: number, to: number, progress: number) => from + (to - from) * progress;

function phase(progress: number, from: number, to: number) {
  const fraction = Math.min(1, Math.max(0, (progress - from) / (to - from)));
  return fraction * fraction * (3 - 2 * fraction);
}

function foot(angle: number) {
  const x = Math.cos(angle);
  const z = Math.sin(angle);
  const extent = Math.max(Math.abs(x), Math.abs(z)) ** 0.76;
  return [halfWidth * x / extent, halfDepth * z / extent] as const;
}

function shellGeometry() {
  const positions = new Float32Array((RINGS + 1) * (SIDES + 1) * 3);
  const colors = new Float32Array(positions.length);
  const uv = new Float32Array((RINGS + 1) * (SIDES + 1) * 2);
  const indices: number[] = [];
  for (let ring = 0; ring <= RINGS; ring++) {
    for (let side = 0; side <= SIDES; side++) {
      const index = ring * (SIDES + 1) + side;
      uv.set([side / SIDES, ring / RINGS], index * 2);
    }
  }
  for (let ring = 0; ring < RINGS; ring++) {
    for (let side = 0; side < SIDES; side++) {
      const a = ring * (SIDES + 1) + side;
      const b = a + SIDES + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

/** Keep the hem at the ground as the crown rises and the cloth tension increases. */
function shapeShell(geometry: BufferGeometry, elevation: number, radius: number, lift: number, slack: number,
  doorWidth = 0, doorStart = 1) {
  const points = geometry.getAttribute("position");
  const colors = geometry.getAttribute("color");
  for (let ring = 0; ring <= RINGS; ring++) {
    const distance = ring / RINGS;
    const arc = distance * Math.PI / 2;
    const spread = Math.sin(arc);
    // Open the mesh at the door seam itself for a clean edge without missing triangles.
    const opening = distance > doorStart ? doorWidth * ((distance - doorStart) / (1 - doorStart)) ** 0.52 : 0;
    for (let side = 0; side <= SIDES; side++) {
      const angle = Math.PI / 2 + opening + side / SIDES * (2 * Math.PI - 2 * opening);
      const [footX, footZ] = foot(angle);
      const edge = Math.sin(distance * Math.PI);
      const pleats = Math.sin(angle * 8 + distance * 5) * Math.sin(distance * 13);
      const wrinkles = (Math.sin(angle * 16 + distance * 12) * slack * 0.052 + pleats * 0.027) * edge;
      const index = ring * (SIDES + 1) + side;
      points.setXYZ(
        index,
        footX * (spread + wrinkles) * radius,
        FLOOR_Y + lift + Math.cos(arc) * elevation + wrinkles,
        footZ * (spread + wrinkles) * radius,
      );
      const trim = distance > 0.94 || (opening > 0 && (side === 0 || side === SIDES));
      const shade = trim ? 0.54 : 0.94 + 0.045 * pleats - 0.12 * distance ** 3;
      colors.setXYZ(index, shade, shade, shade);
    }
  }
  points.needsUpdate = true;
  colors.needsUpdate = true;
  geometry.computeVertexNormals();
}

function clothGrain() {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let index = 0; index < size * size; index++) {
    const x = index % size, y = Math.floor(index / size);
    const value = 124 + (x % 2 === y % 2 ? 18 : -12) + ((x * 83 + y * 57 + x * y * 17) % 31);
    pixels.set([value, value, value, 255], index * 4);
  }
  const texture = new DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(18, 12);
  texture.needsUpdate = true;
  return texture;
}

export function createTentScene(canvas: HTMLCanvasElement, photo: HTMLImageElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  // A fixed drawing size avoids reallocating the render buffer during the hero zoom.
  renderer.setSize(1050, 700, false);
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new OrthographicCamera(-1.99, 1.99, 1.325, -1.325, 0.1, 40);
  camera.position.set(3.85, 2.55, 5.45);
  camera.lookAt(0, 0.68, 0);
  camera.updateMatrixWorld();
  scene.add(new HemisphereLight("#fff7e8", "#67705b", 2.25));
  const sun = new DirectionalLight("#fff4dc", 2.15);
  sun.position.set(-3, 7, 2);
  scene.add(sun);
  const bounce = new DirectionalLight("#d7e9ee", 0.6);
  bounce.position.set(5, 3, -4);
  scene.add(bounce);

  const tent = new Group();
  scene.add(tent);
  const pack = createTentPack();
  scene.add(pack.group);
  const floorGeometry = shellGeometry();
  const bodyGeometry = shellGeometry();
  const flyGeometry = shellGeometry();
  const grain = clothGrain();
  const fabricMaterial = (color: string) => new MeshStandardMaterial({
    color, roughness: 0.88, side: DoubleSide, vertexColors: true, bumpMap: grain, bumpScale: 0.025,
  });
  const floor = new Mesh(floorGeometry, fabricMaterial("#303c2b"));
  const body = new Mesh(bodyGeometry, fabricMaterial("#b69450"));
  const fly = new Mesh(flyGeometry, fabricMaterial("#58623c"));
  tent.add(floor, body, fly);
  for (const fabric of [floor, body, fly]) fabric.frustumCulled = false;

  // The finished rainfly takes its stitching, fabric and lighting from the tent photograph.
  // Deform the texture on a mesh as the fly lands, with its hem pinned in the final position.
  // Keep the texture dimensions independent of the responsive image's rendered size.
  const photoSurface = document.createElement("canvas");
  photoSurface.width = 1050;
  photoSurface.height = 700;
  const photoContext = photoSurface.getContext("2d");
  const photoTexture = new Texture(photoSurface);
  photoTexture.colorSpace = SRGBColorSpace;
  const flySkinGeometry = new PlaneGeometry(3.34, 2.23, 36, 24);
  const flySkinPoints = flySkinGeometry.getAttribute("position");
  const restSkin = flySkinPoints.clone();
  const flySkin = new Mesh(flySkinGeometry, new MeshBasicMaterial({
    map: photoTexture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  }));
  const flyCoverage = { value: 0 };
  flySkin.material.onBeforeCompile = shader => {
    shader.uniforms.flyCoverage = flyCoverage;
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `
      #include <common>
      uniform float flyCoverage;
    `).replace("#include <map_fragment>", `
      #include <map_fragment>
      float hem = mix(1.12, -0.12, flyCoverage);
      diffuseColor.a *= smoothstep(hem - 0.1, hem + 0.1, vMapUv.y);
    `);
  };
  flySkin.renderOrder = 2;
  flySkin.frustumCulled = false;
  flySkin.position.copy(camera.localToWorld(new Vector3(0, -0.09, -3)));
  flySkin.quaternion.copy(camera.quaternion);
  scene.add(flySkin);

  function fitFlySkin(progress: number) {
    const settling = 1 - progress;
    for (let index = 0; index < flySkinPoints.count; index++) {
      const x = restSkin.getX(index);
      const y = restSkin.getY(index);
      const fromHem = (y + 1.115) / 2.23;
      const ripple = Math.sin(x * 9 + fromHem * 7) * settling * fromHem;
      flySkinPoints.setXYZ(index, x * (1 - 0.03 * settling * fromHem) - 0.14 * settling,
        y + 0.17 * settling * fromHem + ripple * 0.033, ripple * 0.08);
    }
    flySkinPoints.needsUpdate = true;
  }

  const poleGeometry = new CylinderGeometry(0.012, 0.012, 1, 7);
  const poleMaterial = new MeshStandardMaterial({ color: "#363a37", metalness: 0.42, roughness: 0.42 });
  const segments = 28;
  const arches = [Math.PI / 4, 3 * Math.PI / 4].map(angle => ({
    angle, pieces: Array.from({ length: segments }, () => new Mesh(poleGeometry, poleMaterial)),
  }));
  arches.forEach(({ pieces }) => tent.add(...pieces));
  const start = new Vector3();
  const end = new Vector3();
  const axis = new Vector3();
  const rotation = new Quaternion();

  function polePoint(point: Vector3, angle: number, fraction: number, spread: number, rise: number) {
    const [x, z] = foot(angle);
    const along = Math.cos(fraction * Math.PI);
    point.set(x * along * spread, FLOOR_Y + 0.028 + Math.sin(fraction * Math.PI) * domeHeight * rise, z * along * spread);
  }

  let lastProgress = -1;
  let lastUnpack = -1;
  let lastSceneFade = -1;
  let photoReady = false;
  function draw(progress: number, unpack: number, sceneFade: number) {
    const loadPhoto = !photoReady && photoContext && photo.complete && photo.naturalWidth > 0;
    if (loadPhoto) {
      photoContext.drawImage(photo, 0, 0, photoSurface.width, photoSurface.height);
      photoTexture.needsUpdate = true;
      photoReady = true;
    }
    if (progress === lastProgress && unpack === lastUnpack && sceneFade === lastSceneFade && !loadPhoto) return;
    lastProgress = progress;
    lastUnpack = unpack;
    lastSceneFade = sceneFade;
    pack.draw(unpack, progress, sceneFade);
    const spread = mix(0.48, 1, phase(progress, 0, 0.25));
    const fabric = phase(progress, 0.37, 0.72);
    const cover = phase(progress, 0.69, 0.98);
    const flyPlaced = phase(progress, 0.66, 0.8);
    floor.visible = progress > 0;
    if (floor.visible) shapeShell(floorGeometry, 0.012 + 0.029 * (1 - spread), spread * 1.03, 0, (1 - spread) * 0.34);
    body.visible = fabric > 0.006;
    if (body.visible) shapeShell(bodyGeometry, fabric * domeHeight * 0.94, spread * 0.97, 0.018, (1 - fabric) * 0.32, 0.51, 0.37);
    shapeShell(flyGeometry, domeHeight * mix(0.18, 1.03, cover), mix(0.47, 1.055, cover),
      mix(1.37, 0.025, cover) + (1 - flyPlaced) * 0.23, 0.39 * (1 - cover) + 0.09, 0.67, 0.24);
    fly.visible = flyPlaced > 0;
    fly.position.x = -0.46 * (1 - cover);
    fly.rotation.z = -0.24 * (1 - cover);
    const photoCoverage = photoReady ? phase(progress, 0.78, 1) : 0;
    flySkin.visible = photoCoverage > 0;
    if (flySkin.visible) {
      fitFlySkin(photoCoverage);
      flyCoverage.value = photoCoverage;
    }
    // Keep the inner tent solid until the descending fly is close to the ground.
    const constructionOpacity = 1 - phase(photoCoverage, 0.68, 1);
    tent.visible = photoCoverage < 1;
    for (const part of [floor, body, fly]) {
      part.material.opacity = (part === fly ? flyPlaced : 1) * constructionOpacity;
      part.material.transparent = part.material.opacity < 1;
    }
    poleMaterial.opacity = constructionOpacity;
    poleMaterial.transparent = constructionOpacity < 1;
    arches.forEach(({ angle, pieces }, poleIndex) => {
      const laidOut = phase(progress, 0.105 + poleIndex * 0.04, 0.24 + poleIndex * 0.04);
      const rise = phase(progress, 0.17 + poleIndex * 0.11, 0.48 + poleIndex * 0.1) * (1 - 0.06 * cover);
      const span = spread * mix(0.24, 1, laidOut) * (1 - 0.025 * cover);
      polePoint(start, angle, 0, span, rise);
      pieces.forEach((piece, index) => {
        piece.visible = laidOut > 0;
        polePoint(end, angle, (index + 1) / segments, span, rise);
        axis.subVectors(end, start);
        piece.position.copy(start).addScaledVector(axis, 0.5);
        piece.scale.y = axis.length() + 0.003;
        piece.quaternion.copy(rotation.setFromUnitVectors(up, axis.normalize()));
        start.copy(end);
      });
    });
    renderer.render(scene, camera);
  }

  return {
    draw,
    dispose() {
      for (const fabric of [floor, body, fly]) {
        fabric.geometry.dispose();
        fabric.material.dispose();
      }
      poleGeometry.dispose();
      poleMaterial.dispose();
      grain.dispose();
      flySkinGeometry.dispose();
      flySkin.material.dispose();
      photoTexture.dispose();
      pack.dispose();
      renderer.dispose();
    },
  };
}
