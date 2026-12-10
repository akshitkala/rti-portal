"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";

export function usePrefersReducedMotion() {
  const framerReduced = useReducedMotion();
  const [mediaReduced, setMediaReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setMediaReduced(mq.matches);
    const onChange = (e) => setMediaReduced(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  return Boolean(framerReduced || mediaReduced);
}

export function useInView({
  threshold = 0.12,
  rootMargin = "0px 0px -60px 0px",
  once = true,
} = {}) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (reduced) {
      setInView(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once, reduced]);

  return [ref, reduced ? true : inView];
}

export function Reveal({
  as: Component = "div",
  children,
  className = "",
  delay = 0,
  staggerIndex,
  threshold = 0.15,
  style,
  ...props
}) {
  const [ref, inView] = useInView({ threshold, once: true });
  const computedDelay =
    typeof staggerIndex === "number"
      ? staggerIndex * motionTokens.stagger.stepMs
      : delay;

  const mergedStyle = {
    ...(computedDelay ? { "--motion-delay": `${computedDelay}ms` } : {}),
    ...style,
  };

  return (
    <Component
      ref={ref}
      className={`motion-reveal ${inView ? "is-in-view" : ""} ${className}`.trim()}
      style={mergedStyle}
      {...props}
    >
      {children}
    </Component>
  );
}

export function RevealStagger({
  as: Component = "div",
  children,
  className = "",
  staggerMs = motionTokens.stagger.stepMs,
  delayMs = 0,
  threshold = 0.12,
  style,
  ...props
}) {
  const [ref, inView] = useInView({ threshold, once: true });
  const mergedStyle = {
    "--motion-stagger": `${staggerMs}ms`,
    ...(delayMs ? { "--motion-base-delay": `${delayMs}ms` } : {}),
    ...style,
  };

  return (
    <Component
      ref={ref}
      className={`motion-reveal-stagger ${inView ? "is-in-view" : ""} ${className}`.trim()}
      style={mergedStyle}
      {...props}
    >
      {children}
    </Component>
  );
}

export function AnimatedCounter({
  value,
  duration = motionTokens.durations.slowMs,
  prefix = "",
  suffix = "",
  className = "",
}) {
  const numericTarget = Number(value) || 0;
  const reduced = usePrefersReducedMotion();
  const [ref, inView] = useInView({ threshold: 0.15, once: true });
  const [display, setDisplay] = useState(numericTarget);
  const lastTargetRef = useRef(null);

  useEffect(() => {
    if (reduced) {
      setDisplay(numericTarget);
      lastTargetRef.current = numericTarget;
      return;
    }
    if (!inView) return;
    if (lastTargetRef.current === numericTarget) return;

    lastTargetRef.current = numericTarget;
    let rafId = 0;
    const start = performance.now();

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / Math.max(1, duration));
      // out-expo easing: 1 - 2^(-10 * t)
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplay(Math.round(numericTarget * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, numericTarget, duration, reduced]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`.trim()}>
      {prefix}
      {reduced ? numericTarget : display}
      {suffix}
    </span>
  );
}

export function ProgressBar({
  value = 0,
  max = 100,
  className = "",
  barClassName = "",
  ariaLabel,
  dataCaseProgress = false,
}) {
  const reduced = usePrefersReducedMotion();
  const [ref, inView] = useInView({ threshold: 0.15, once: true });
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));

  return (
    <div
      ref={ref}
      className={`overflow-hidden ${className}`.trim()}
      role={ariaLabel ? "progressbar" : undefined}
      aria-label={ariaLabel}
      aria-valuemin={ariaLabel ? 0 : undefined}
      aria-valuemax={ariaLabel ? max : undefined}
      aria-valuenow={ariaLabel ? value : undefined}
    >
      <div
        className={`motion-progress-bar h-full origin-left ${inView ? "is-in-view" : ""} ${barClassName}`.trim()}
        style={{
          "--motion-progress": ratio,
          transform: reduced || inView ? `scaleX(${ratio})` : "scaleX(0)",
        }}
        {...(dataCaseProgress ? { "data-case-progress": "" } : {})}
      />
    </div>
  );
}

export function ScrollProgress({ className = "" }) {
  const reduced = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (reduced || typeof window === "undefined") return;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      const next = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      setProgress(next);
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduced]);

  if (reduced) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-transparent ${className}`.trim()}
    >
      <div
        className="h-full origin-left bg-electric-cobalt dark:bg-dark-primary transition-transform duration-75 ease-out"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

export function BackToTop({ label = "Back to top" }) {
  const reduced = usePrefersReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onScroll = () => setVisible(window.scrollY > 420);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label={label}
      title={label}
      className={`motion-btn fixed bottom-5 right-5 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-light-outline dark:border-dark-outline bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface shadow-md transition-[opacity,transform] duration-base ease-out-expo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt ${
        visible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-3 pointer-events-none"
      }`}
    >
      <ArrowUp className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

export function PageTransition({ children, className = "" }) {
  const reduced = usePrefersReducedMotion();
  return (
    <m.div
      className={className}
      initial={reduced ? false : { opacity: 0.92, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : motionTokens.standard}
    >
      {children}
    </m.div>
  );
}

export function CopyButton({ value, label = "Copy", copiedLabel = "Copied", className = "" }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? copiedLabel : label}
      className={`motion-btn inline-flex items-center gap-1.5 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-2.5 py-1 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-electric-cobalt hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cobalt ${className}`.trim()}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-success motion-pop" aria-hidden="true" />
          <span>{copiedLabel}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </button>
  );
}
