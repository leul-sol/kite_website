"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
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

export function LandingStage({ images }: { images: readonly string[] }) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const showcase = stage?.parentElement;
    const canvas = showcase?.closest<HTMLElement>(`.${styles.canvas}`);
    if (!stage || !showcase || !canvas) return;

    const removeWheelStop = keepWheelScrollAtSectionStops(canvas);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const chapters = Array.from(showcase.querySelectorAll("[data-chapter]"));
    const backdrops = Array.from(stage.querySelectorAll("[data-chapter-backdrop]"));
    let activeChapter = 0;
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = showcase.getBoundingClientRect().top;
      const distance = Math.max(1, top + window.scrollY);
      const progress = scrollProgress(1 - top / distance);
      const expansion = motion.matches ? Number(progress === 1) : easeProgress(progress);
      showcase.style.setProperty("--expansion", String(expansion));

      // Switch as the next chapter's copy enters the viewport, in either scroll direction.
      const revealLine = window.innerHeight * 0.55;
      const nextChapter = Math.max(0, chapters.findLastIndex((chapter) => chapter.getBoundingClientRect().top <= revealLine));
      if (nextChapter !== activeChapter) {
        // Keep lower layers opaque so transitions only blend the neighboring photos.
        backdrops.forEach((backdrop, index) => backdrop.toggleAttribute("data-reached", index < nextChapter));
        activeChapter = nextChapter;
      }
    };

    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    const resize = new ResizeObserver(scheduleUpdate);
    resize.observe(document.body);
    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    motion.addEventListener("change", scheduleUpdate);

    return () => {
      removeWheelStop();
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      motion.removeEventListener("change", scheduleUpdate);
    };
  }, []);

  return (
    <div ref={stageRef} className={styles.stage} aria-hidden="true">
      <div className={styles.artworkFrame}>
        <div className={styles.photo}>
          <Image src={images[0]} alt="" fill preload sizes="100vw" />
          {images.slice(1).map((image) => (
            <Image
              key={image}
              src={image}
              alt=""
              fill
              sizes="(max-width: 680px) 150vh, 100vw"
              className={styles.chapterBackdrop}
              data-chapter-backdrop
            />
          ))}
        </div>
      </div>
    </div>
  );
}
