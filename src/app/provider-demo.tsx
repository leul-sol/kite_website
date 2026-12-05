"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n/I18nProvider";
import styles from "./provider-demo.module.css";

export function ProviderDemo() {
  const { t } = useT();
  const viewport = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<{ width: number; height: number; scale: number }>();

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const visibility = new IntersectionObserver(([entry]) => {
      element.setAttribute("data-in-view", String(entry.intersectionRatio >= 0.5));
    }, { threshold: 0.5 });
    const resize = new ResizeObserver(([entry]) => {
      const available = entry.contentRect.width;
      if (!available) return;
      const width = available < 540 ? 480 : 1440;
      setLayout({ width, height: width === 480 ? 660 : 900, scale: available / width });
    });
    visibility.observe(element);
    resize.observe(element);
    return () => {
      visibility.disconnect();
      resize.disconnect();
    };
  }, []);

  return (
    <section className={styles.demo} aria-label={t("landing.demo.title")}>
      <div className={styles.viewport} ref={viewport}>
        {layout && <iframe className={styles.frame} src="/provider-preview" title={t("landing.demo.title")} tabIndex={-1}
          style={{ width: layout.width, height: layout.height, transform: `scale(${layout.scale})` }} />}
      </div>
    </section>
  );
}
