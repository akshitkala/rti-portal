export const motionTokens = {
  durations: {
    fast: 0.15,
    base: 0.25,
    slow: 0.5,
    reveal: 0.7,
    fastMs: 150,
    baseMs: 250,
    slowMs: 500,
    revealMs: 700,
  },
  easings: {
    standard: [0.4, 0, 0.2, 1],
    outExpo: [0.16, 1, 0.3, 1],
    spring: [0.34, 1.56, 0.64, 1],
  },
  distances: {
    reveal: 24,
    lift: 3,
  },
  stagger: {
    step: 0.09,
    stepMs: 90,
  },
  viewport: {
    once: true,
    amount: 0.15,
  },
  // Named transition presets
  quick: { duration: 0.15, ease: [0.4, 0, 0.2, 1] },
  standard: { duration: 0.25, ease: [0.4, 0, 0.2, 1] },
  deliberate: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  reveal: { duration: 0.7, ease: [0.16, 1, 0.3, 1] },
  pop: { duration: 0.25, ease: [0.34, 1.56, 0.64, 1] },
};
