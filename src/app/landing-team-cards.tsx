"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./landing-team.module.css";

export function LandingTeamCards({ children }: { children: ReactNode }) {
  const cards = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cards.current || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-team-reveal", "visible");
        observer.unobserve(target);
      }
    }, { threshold: 0.12 });

    for (const card of Array.from(cards.current.children)) {
      if (card.getBoundingClientRect().top >= window.innerHeight) {
        card.setAttribute("data-team-reveal", "waiting");
      }
      observer.observe(card);
    }
    return () => observer.disconnect();
  }, []);

  return <div className={styles.cards} ref={cards}>{children}</div>;
}
