"use client";

import { useEffect, useRef, type RefObject } from "react";
import Image from "next/image";
import styles from "./landing.module.css";

const cleanPhoto = "/kite-event-camera-plate.webp";
const source = { width: 1440, height: 960 };
const patch = { x: 159, y: 260, width: 385, height: 378 };

export function EventCamera({ progress, draw }: {
  progress: RefObject<number>;
  draw: RefObject<((value: number) => void) | null>;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const cleanPatch = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrapper = layer.current;
    const patchElement = cleanPatch.current;
    const surface = canvas.current;
    const photo = wrapper?.parentElement;
    const original = photo?.querySelector("img");
    if (!wrapper || !patchElement || !surface || !photo || !original) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let cancelled = false;
    let started = false;
    let nearStage = false;

    function load() {
      if (!nearStage || started || motion.matches) return;
      started = true;
      void enable().catch(() => { /* Keep the still life visible if the animation cannot load. */ });
    }

    const observer = new IntersectionObserver(([entry]) => {
      nearStage = entry.isIntersecting;
      load();
    }, { rootMargin: "160px" });
    observer.observe(wrapper);
    motion.addEventListener("change", load);

    async function enable() {
      const image = new window.Image();
      image.src = cleanPhoto;
      const [{ createCameraTurntable, cameraFrame }] = await Promise.all([
        import("./event-camera-scene"),
        image.decode(),
      ]);
      if (cancelled) return;
      const turntable = createCameraTurntable(surface!);
      if (!turntable) return;
      observer.disconnect();
      patchElement!.style.backgroundImage = `url("${cleanPhoto}")`;

      let lastProgress = -1;
      let sized = false;
      let lost = false;
      const render = (value: number) => {
        const visible = !motion.matches && !lost && sized && value > 0;
        wrapper!.toggleAttribute("data-live", visible);
        if (!visible) {
          return;
        }
        if (value !== lastProgress) {
          turntable.draw(value);
          lastProgress = value;
        }
      };

      const syncSize = () => {
        const width = photo!.clientWidth;
        const height = photo!.clientHeight;
        if (!width || !height) return;
        const scale = Math.max(width / source.width, height / source.height);
        const [positionX, positionY] = getComputedStyle(original!).objectPosition.split(" ");
        const left = (width - source.width * scale) * parseFloat(positionX) / 100;
        const top = (height - source.height * scale) * parseFloat(positionY) / 100;
        Object.assign(patchElement!.style, {
          left: `${left + patch.x * scale}px`,
          top: `${top + patch.y * scale}px`,
          width: `${patch.width * scale}px`,
          height: `${patch.height * scale}px`,
          backgroundSize: `${source.width * scale}px ${source.height * scale}px`,
          backgroundPosition: `${-patch.x * scale}px ${-patch.y * scale}px`,
        });
        surface!.style.setProperty("--matched-left", `${left + cameraFrame.x * scale}px`);
        surface!.style.setProperty("--matched-top", `${top + cameraFrame.y * scale}px`);
        surface!.style.setProperty("--matched-width", `${cameraFrame.width * scale}px`);
        const displayWidth = surface!.clientWidth;
        if (displayWidth !== renderedWidth) {
          renderedWidth = displayWidth;
          turntable.resize(displayWidth, displayWidth * cameraFrame.height / cameraFrame.width);
          lastProgress = -1;
        }
        sized = displayWidth > 0;
        render(progress.current);
      };
      let renderedWidth = 0;
      const onMotion = () => render(progress.current);
      const onLoss = (event: Event) => {
        event.preventDefault();
        lost = true;
        render(progress.current);
      };
      const onRestore = () => {
        lost = false;
        lastProgress = -1;
        syncSize();
      };
      const resize = new ResizeObserver(syncSize);
      resize.observe(photo!);
      resize.observe(surface!);
      motion.addEventListener("change", onMotion);
      surface!.addEventListener("webglcontextlost", onLoss);
      surface!.addEventListener("webglcontextrestored", onRestore);
      draw.current = render;
      syncSize();

      dispose = () => {
        draw.current = null;
        wrapper!.removeAttribute("data-live");
        resize.disconnect();
        motion.removeEventListener("change", onMotion);
        surface!.removeEventListener("webglcontextlost", onLoss);
        surface!.removeEventListener("webglcontextrestored", onRestore);
        turntable.dispose();
      };
    }

    return () => {
      cancelled = true;
      observer.disconnect();
      motion.removeEventListener("change", load);
      dispose?.();
    };
  }, [draw, progress]);

  return (
    <div ref={layer} className={styles.eventCamera}>
      <div className={styles.eventScenery}>
        <Image src="/kite-event-camera-poster.webp" alt="" fill preload sizes="100vw" />
        <div ref={cleanPatch} className={styles.eventCameraPatch} />
      </div>
      <div className={styles.eventCameraStill}>
        <Image src="/kite-event-camera-isolated.webp" alt="" fill sizes="(max-width: 780px) 90vw, 40vw" />
      </div>
      <canvas ref={canvas} className={styles.eventCameraCanvas} />
    </div>
  );
}
