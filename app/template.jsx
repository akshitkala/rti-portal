"use client";

import { PageTransition } from "@/components/motion/primitives";

export default function Template({ children }) {
  return <PageTransition>{children}</PageTransition>;
}
