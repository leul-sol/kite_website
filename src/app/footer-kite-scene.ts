import * as THREE from "three";

const top = new THREE.Vector2(0, 0.56);
const left = new THREE.Vector2(-0.49, 0.13);
const right = new THREE.Vector2(0.49, 0.13);
const base = new THREE.Vector2(0, -0.74);
const hub = new THREE.Vector2(0, 0.13);

function sailDepth(x: number, y: number, pressure: number, time: number) {
  const taper = y > hub.y ? (top.y - y) / (top.y - hub.y) : (y - base.y) / (hub.y - base.y);
  const across = x / Math.max(0.001, right.x * taper);
  const billow = taper * (1 - Math.min(1, across * across));
  const ripple = Math.sin(x * 13 + y * 9 - time * 4.5) * Math.sin(y * 11 + time * 1.6);
  return 0.085 * taper + billow * (pressure + 0.018 * ripple);
}

function line(samples: number, color: THREE.ColorRepresentation, opacity: number, vertexColors = false) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(samples * 3), 3).setUsage(THREE.DynamicDrawUsage));
  if (vertexColors) geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(samples * 3), 3));
  const stroke = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, opacity, transparent: opacity < 1, vertexColors }));
  stroke.frustumCulled = false;
  return stroke;
}

function windAt(time: number) {
  return Math.sin(time * 1.11) * 0.63 + Math.sin(time * 2.25 + 0.7) * 0.24 + Math.sin(time * 0.39) * 0.13;
}

export function flyKite(frame: HTMLDivElement, canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!context) return;
  const theme = getComputedStyle(frame);
  const primary = new THREE.Color(theme.getPropertyValue("--brand-teal").trim());
  const deepTeal = new THREE.Color(theme.getPropertyValue("--brand-teal-dark").trim());
  const paleTeal = new THREE.Color(theme.getPropertyValue("--brand-teal-light").trim());
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, 0.1, 3000);
  camera.position.z = 1400;
  const kite = new THREE.Group();
  const seams = [[top, left], [left, base], [base, right], [right, top], [top, base], [left, right]].map(([a, b], index) => ({
    a, b, stroke: line(28, index < 4 ? primary : deepTeal, 0.85),
  }));
  const tail = line(63, primary, 0.75);
  const tether = line(84, 0xffffff, 0.63, true);
  const bridle = line(3, deepTeal, 0.84);
  const anchor = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.4, 24), new THREE.MeshBasicMaterial({ color: paleTeal }));
  scene.add(kite, tether, anchor);
  kite.add(...seams.map(({ stroke }) => stroke), bridle, tail);

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const basePoint = new THREE.Vector3();
  const join = new THREE.Vector3();
  const cordColor = new THREE.Color();
  let width = 0;
  let height = 0;
  let clearance = 0;
  let rise = 0;
  let size = 0;
  let time = 0.8;
  let lastFrame = 0;
  let animation = 0;
  let inView = false;
  let contextLost = false;
  let drift = 0;
  let lift = 0;
  let roll = -0.29;
  let pressure = 0.13;

  function draw() {
    if (!width || !height || contextLost) return;
    const gust = windAt(time);
    const origin = width - Math.max(20, width * 0.058, size * 0.69);
    const flightTop = Math.max(16, clearance - rise - size * 0.32);
    kite.scale.setScalar(size);
    kite.position.set(origin + drift * size, height - flightTop - (0.79 - lift) * size, 0);
    kite.rotation.set(-0.18 + gust * 0.13, -0.31 + Math.sin(time * 1.4) * 0.23, roll);

    for (const { a, b, stroke } of seams) {
      const position = stroke.geometry.getAttribute("position");
      for (let i = 0; i < position.count; i++) {
        const s = i / (position.count - 1);
        const x = THREE.MathUtils.lerp(a.x, b.x, s);
        const y = THREE.MathUtils.lerp(a.y, b.y, s);
        position.setXYZ(i, x, y, sailDepth(x, y, pressure, time) + 0.004);
      }
      position.needsUpdate = true;
    }

    // The gust travels down the ribbon, with more freedom toward the trailing tip.
    const ribbon = tail.geometry.getAttribute("position");
    for (let i = 0; i < ribbon.count; i++) {
      const s = i / (ribbon.count - 1);
      const wave = 15 * s - time * 4.1;
      const flutter = Math.sin(wave + Math.sin(s * 8 - time * 1.3));
      const x = -0.78 * s - 0.18 * s * s + flutter * s * 0.17;
      const y = base.y - s * (0.88 + gust * 0.08) + Math.sin(wave) * s * 0.045;
      const z = Math.cos(wave) * s * 0.12;
      ribbon.setXYZ(i, x, y, z);
    }
    ribbon.needsUpdate = true;

    const bridlePoints = bridle.geometry.getAttribute("position");
    bridlePoints.setXYZ(0, 0, 0.31, sailDepth(0, 0.31, pressure, time));
    bridlePoints.setXYZ(1, -0.12, 0.016, 0.34);
    bridlePoints.setXYZ(2, 0, -0.39, sailDepth(0, -0.39, pressure, time));
    bridlePoints.needsUpdate = true;
    kite.localToWorld(join.set(-0.12, 0.016, 0.34));

    const cord = tether.geometry.getAttribute("position");
    const tint = tether.geometry.getAttribute("color");
    const sag = Math.min(112, width * 0.10) * (0.85 - gust * 0.25);
    for (let i = 0; i < cord.count; i++) {
      const s = i / (cord.count - 1);
      const slack = 4 * s * (1 - s);
      const x = THREE.MathUtils.lerp(basePoint.x, join.x, s) - slack * sag * 0.54;
      const y = THREE.MathUtils.lerp(basePoint.y, join.y, s) - slack * sag;
      const flutter = Math.sin(s * 9 - time * 2) * slack;
      cord.setXYZ(i, x + flutter * 1.6, y + flutter * 2.2, THREE.MathUtils.lerp(basePoint.z, join.z, s));
      cordColor.copy(paleTeal).lerp(primary, THREE.MathUtils.smoothstep(y, height - clearance - 6, height - clearance + 6));
      tint.setXYZ(i, cordColor.r, cordColor.g, cordColor.b);
    }
    cord.needsUpdate = tint.needsUpdate = true;
    renderer.render(scene, camera);
    if (!frame.hasAttribute("data-rendered")) frame.dataset.rendered = "true";
  }

  function resize() {
    width = frame.clientWidth;
    height = frame.clientHeight;
    clearance = height - (frame.parentElement?.clientHeight ?? height);
    rise = parseFloat(getComputedStyle(frame).paddingBlockStart);
    size = THREE.MathUtils.clamp(Math.min(width * 0.17, (height - rise) * 0.48), 58, 148);
    basePoint.set(Math.max(18, width * 0.029), 20, 0);
    anchor.position.copy(basePoint);
    renderer.setSize(width, height, false);
    camera.right = width;
    camera.top = height;
    camera.updateProjectionMatrix();
    if (inView) draw();
  }

  function tick(now: number) {
    const delta = lastFrame ? Math.min((now - lastFrame) / 1000, 0.04) : 0;
    lastFrame = now;
    time += delta;
    const gust = windAt(time);
    drift = THREE.MathUtils.damp(drift, gust * 0.11 + Math.sin(time * 0.62) * 0.03, 2.1, delta);
    lift = THREE.MathUtils.damp(lift, gust * 0.105 + Math.sin(time * 1.23 + 1.15) * 0.03, 2.3, delta);
    roll = THREE.MathUtils.damp(roll, -0.29 + Math.sin(time * 1.35) * 0.14 + Math.sin(time * 2.17) * 0.06, 3.5, delta);
    pressure = THREE.MathUtils.damp(pressure, 0.105 + gust * 0.065, 4.2, delta);
    draw();
    animation = requestAnimationFrame(tick);
  }

  function updatePlayback() {
    cancelAnimationFrame(animation);
    lastFrame = 0;
    if (!inView || contextLost || document.hidden) return;
    if (motion.matches) draw();
    else animation = requestAnimationFrame(tick);
  }

  function loseContext(event: Event) {
    event.preventDefault();
    contextLost = true;
    delete frame.dataset.rendered;
    updatePlayback();
  }

  function restoreContext() {
    contextLost = false;
    updatePlayback();
  }

  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePlayback();
  });
  const sizeObserver = new ResizeObserver(resize);
  resize();
  sizeObserver.observe(frame);
  visibility.observe(frame);
  motion.addEventListener("change", updatePlayback);
  document.addEventListener("visibilitychange", updatePlayback);
  canvas.addEventListener("webglcontextlost", loseContext);
  canvas.addEventListener("webglcontextrestored", restoreContext);

  return () => {
    cancelAnimationFrame(animation);
    visibility.disconnect();
    sizeObserver.disconnect();
    motion.removeEventListener("change", updatePlayback);
    document.removeEventListener("visibilitychange", updatePlayback);
    canvas.removeEventListener("webglcontextlost", loseContext);
    canvas.removeEventListener("webglcontextrestored", restoreContext);
    delete frame.dataset.rendered;
    for (const object of [...seams.map(({ stroke }) => stroke), tail, bridle, tether, anchor]) {
      object.geometry.dispose();
      object.material.dispose();
    }
    renderer.dispose();
  };
}
