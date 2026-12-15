"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { EventCamera } from "./event-camera";
import { drawTentPitch } from "./tent-pitch";
import type { createTentScene } from "./tent-scene";
import styles from "./landing.module.css";

function scrollProgress(value: number) {
  return Math.min(1, Math.max(0, value));
}

function easeProgress(progress: number) {
  return progress * progress * (3 - 2 * progress);
}

function keepWheelScrollAtSectionStops(canvas: HTMLElement) {
  const stops = Array.from(canvas.querySelectorAll<HTMLElement>("[data-scroll-stop]"));
  const wheelIdleMs = 220;
  let holdUntil = 0;

  function handleWheel(event: WheelEvent) {
    const { deltaMode, deltaX, deltaY } = event;
    if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.shiftKey || Math.abs(deltaX) >= Math.abs(deltaY)) return;
    if (deltaY < 0) {
      holdUntil = 0;
      return;
    }

    // Group input by when the browser received it, even if rendering delays the handler.
    const now = event.timeStamp;
    if (now < holdUntil) {
      event.preventDefault();
      holdUntil = now + wheelIdleMs;
      return;
    }

    const unit = deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight
      : deltaMode === WheelEvent.DOM_DELTA_LINE ? 40 : 1;
    const nextStop = stops.find((stop) => {
      const top = stop.getBoundingClientRect().top;
      return top > 2 && top <= deltaY * unit;
    });
    if (!nextStop) return;

    event.preventDefault();
    holdUntil = now + wheelIdleMs;
    window.scrollBy({ top: nextStop.getBoundingClientRect().top, behavior: "instant" });
  }

  canvas.addEventListener("wheel", handleWheel, { passive: false });
  return () => canvas.removeEventListener("wheel", handleWheel);
}

const showcaseItems = [
  { key: "camera", hero: "/kite-event-camera-poster.webp" },
  { key: "camping", hero: "/kite-rental-camping-plate.webp" },
  { key: "tools", hero: "/kite-rental-workshop.webp" },
] as const;

type ShowcaseItem = (typeof showcaseItems)[number]["key"];

export function LandingStage({ label, itemLabels, previousLabel, nextLabel }: {
  label: string;
  itemLabels: Record<ShowcaseItem, string>;
  previousLabel: string;
  nextLabel: string;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const tentImage = useRef<HTMLImageElement>(null);
  const tentCanvas = useRef<HTMLCanvasElement>(null);
  const tentSceneCanvas = useRef<HTMLCanvasElement>(null);
  const tentScene = useRef<ReturnType<typeof createTentScene>>(null);
  const tentProgress = useRef({ pitch: 0, unpack: 0, sceneFade: 0 });
  const cameraProgress = useRef(0);
  const drawCamera = useRef<((progress: number) => void) | null>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<ShowcaseItem>("camera");
  const selectedIndex = showcaseItems.findIndex(({ key }) => key === selected);

  function step(direction: -1 | 1) {
    const next = (selectedIndex + direction + showcaseItems.length) % showcaseItems.length;
    setSelected(showcaseItems[next].key);
    return next;
  }

  function handleDotArrow(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = step(event.key === "ArrowLeft" ? -1 : 1);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus({ preventScroll: true });
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    swipeStart.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || !swipeStart.current) return;
    const { x, y } = swipeStart.current;
    swipeStart.current = null;
    const distance = event.clientX - x;
    if (Math.abs(distance) >= 38 && Math.abs(distance) > Math.abs(event.clientY - y) * 1.4) {
      step(distance < 0 ? 1 : -1);
    }
  }

  useEffect(() => {
    const canvas = tentSceneCanvas.current;
    if (selected !== "camping" || !canvas) return;
    let active = true;
    let scene: ReturnType<typeof createTentScene> | undefined;
    import("./tent-scene").then(({ createTentScene }) => {
      if (!active || !tentImage.current) return;
      scene = createTentScene(canvas, tentImage.current);
      scene.draw(tentProgress.current.pitch, tentProgress.current.unpack, tentProgress.current.sceneFade);
      tentScene.current = scene;
      canvas.dataset.tentReady = "";
    }).catch(() => { /* The campsite keeps its 2D setup when WebGL is unavailable. */ });

    function recoverFallback(event: Event) {
      event.preventDefault();
      tentScene.current = null;
      delete canvas!.dataset.tentReady;
      if (tentCanvas.current && tentImage.current) drawTentPitch(tentCanvas.current, tentImage.current, tentProgress.current.pitch);
    }
    canvas.addEventListener("webglcontextlost", recoverFallback);
    return () => {
      active = false;
      tentScene.current = null;
      delete canvas.dataset.tentReady;
      canvas.removeEventListener("webglcontextlost", recoverFallback);
      scene?.dispose();
    };
  }, [selected]);

  useEffect(() => {
    const stage = stageRef.current;
    const showcase = stage?.parentElement;
    const sequence = showcase?.parentElement;
    const canvas = showcase?.closest<HTMLElement>(`.${styles.canvas}`);
    if (!stage || !showcase || !sequence || !canvas) return;

    const removeWheelStop = keepWheelScrollAtSectionStops(canvas);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let showcasePageTop = 0;
    const update = () => {
      frame = 0;
      if (window.scrollY > 0 && !canvas.hasAttribute("data-hero-scrolled")) {
        canvas.dataset.heroScrolled = "";
      }
      const { top } = sequence.getBoundingClientRect();
      const showcaseHeight = showcase.offsetHeight;
      const stageHeight = stage.clientHeight;
      const bottom = top + showcaseHeight;
      showcase.style.setProperty("--showcase-height", `${showcaseHeight}px`);
      const distance = Math.max(1, top + window.scrollY);
      const pageTop = Math.round(distance);
      if (pageTop !== showcasePageTop) {
        showcasePageTop = pageTop;
        stage.style.setProperty("--showcase-page-top", `${pageTop}px`);
      }
      const progress = scrollProgress(1 - top / distance);
      const waveTravel = Math.min(Math.max(0, window.scrollY), distance + Math.max(0, showcaseHeight - stageHeight));
      sequence.style.setProperty("--wave-spread", String(Math.sin(progress * Math.PI / 2)));
      sequence.style.setProperty("--wave-follow", `${waveTravel * 0.7}px`);
      const expansion = motion.matches ? Number(progress === 1) : easeProgress(progress);
      const cameraOnly = motion.matches ? expansion : easeProgress(scrollProgress((progress - 0.72) / 0.28));
      showcase.style.setProperty("--expansion", String(expansion));
      sequence.style.setProperty("--camera-only", String(cameraOnly));
      const whiteScene = cameraOnly === 1;
      stage.toggleAttribute("data-hero-stack", progress < 0.48);
      stage.toggleAttribute("data-white-scene", whiteScene);
      stage.toggleAttribute("data-controls-visible", top < stageHeight && bottom >= stageHeight);
      const itemsInView = whiteScene && top <= -Math.min(24, stageHeight * 0.04) && bottom >= stageHeight;
      stage.toggleAttribute("data-items-visible", itemsInView);

      const turnEnd = bottom + window.scrollY - window.innerHeight;
      cameraProgress.current = scrollProgress(window.scrollY / Math.max(1, turnEnd));
      drawCamera.current?.(cameraProgress.current);

      // Keep one tent attached to the photo, then move and pitch it on the same scroll timeline.
      const pitchStart = distance * 0.8;
      const pitchEnd = Math.max(distance, turnEnd - stageHeight * 0.08);
      const pitch = motion.matches ? expansion : scrollProgress((window.scrollY - pitchStart) / Math.max(1, pitchEnd - pitchStart));
      const unpack = motion.matches ? expansion : scrollProgress(window.scrollY / Math.max(1, pitchStart));
      if (stage.dataset.selectedItem === "tools") {
        const opening = easeProgress(scrollProgress((unpack - 0.15) / 0.55));
        const lifting = easeProgress(scrollProgress((unpack - 0.63) / 0.37));
        const inserting = easeProgress(scrollProgress((pitch - 0.12) / 0.68));
        stage.style.setProperty("--case-open", String(opening));
        stage.style.setProperty("--battery-lift", String(lifting));
        stage.style.setProperty("--battery-insert", String(inserting));
      }
      tentProgress.current = stage.dataset.selectedItem === "camping" ? { pitch, unpack, sceneFade: cameraOnly } : { pitch: 0, unpack: 0, sceneFade: 0 };
      if (tentScene.current) tentScene.current.draw(tentProgress.current.pitch, tentProgress.current.unpack, tentProgress.current.sceneFade);
      else if (tentCanvas.current && tentImage.current) drawTentPitch(tentCanvas.current, tentImage.current, tentProgress.current.pitch);
    };

    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    const resize = new ResizeObserver(scheduleUpdate);
    resize.observe(document.body);
    resize.observe(showcase);
    stage.dataset.sceneReady = "";
    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    motion.addEventListener("change", scheduleUpdate);

    return () => {
      removeWheelStop();
      cancelAnimationFrame(frame);
      resize.disconnect();
      delete stage.dataset.sceneReady;
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      motion.removeEventListener("change", scheduleUpdate);
    };
  }, [selected]);

  return (
    <div ref={stageRef} className={styles.stage} data-selected-item={selected} data-hero-stack="">
      <div className={styles.artworkFrame} aria-hidden="true">
        <div className={styles.photo}>
          <EventCamera progress={cameraProgress} draw={drawCamera} />
        </div>
      </div>
      <div className={styles.heroDeck} aria-hidden="true">
        {showcaseItems.map((item, index) => (
          <div className={styles.heroCard} key={item.key} data-item={item.key}
            data-depth={(index - selectedIndex + showcaseItems.length) % showcaseItems.length}>
            <Image src={item.hero} alt="" fill sizes="(max-width: 680px) 94vw, (max-width: 1200px) 85vw, 1024px" />
            {item.key === "tools" && <div className={styles.workshopScene}>
              <div className={styles.workshopPlate} />
              <div className={styles.workshopTools}>
                <div className={styles.workshopCaseLid} />
                <div className={styles.workshopCaseBase} />
                <div className={styles.workshopBattery} />
                <div className={styles.workshopDrill} />
              </div>
            </div>}
            {item.key === "camping" && <div className={styles.campingTent}>
              <Image ref={tentImage} src="/kite-rental-tent-isolated.webp" alt="" fill sizes="(max-width: 780px) 94vw, 40vw"
                onLoad={event => {
                  const { pitch, unpack, sceneFade } = tentProgress.current;
                  if (tentScene.current) tentScene.current.draw(pitch, unpack, sceneFade);
                  else if (tentCanvas.current) drawTentPitch(tentCanvas.current, event.currentTarget, pitch);
                }} />
              <canvas ref={tentCanvas} width={1050} height={700} />
              <canvas ref={tentSceneCanvas} />
            </div>}
          </div>
        ))}
      </div>
      <div
        className={styles.eventShowcaseSwipe}
        aria-hidden="true"
        onPointerDown={startSwipe}
        onPointerUp={finishSwipe}
        onPointerCancel={() => { swipeStart.current = null; }}
      />
      <div className={styles.eventShowcaseControls}>
        <button type="button" aria-label={previousLabel} onClick={() => step(-1)}>
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
        <RadioGroup.Root
          className={styles.eventShowcaseDots}
          aria-label={label}
          orientation="horizontal"
          value={selected}
          onKeyDownCapture={handleDotArrow}
          onValueChange={value => {
            const item = showcaseItems.find(({ key }) => key === value);
            if (item) setSelected(item.key);
          }}
        >
          {showcaseItems.map(({ key }) => (
            <RadioGroup.Item key={key} value={key} aria-label={itemLabels[key]}>
              <span aria-hidden="true" />
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        <button type="button" aria-label={nextLabel} onClick={() => step(1)}>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
