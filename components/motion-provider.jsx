"use client";

import { useEffect } from "react";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";

export function MotionProvider({ children }) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReduced) {
      document.documentElement.classList.add("motion-ready");
    }
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onChange = (e) => {
      document.documentElement.classList.toggle("motion-ready", !e.matches);
    };
    mq?.addEventListener?.("change", onChange);
    return () => mq?.removeEventListener?.("change", onChange);
  }, []);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
