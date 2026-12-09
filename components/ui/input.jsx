"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { motionTokens } from "@/lib/motion-tokens";

const Input = React.forwardRef(({ className, type = "text", ...props }, ref) => {
  const reduced = useReducedMotion();
  return <m.input
    ref={ref}
    type={type}
    className={cn(
      "flex h-12 w-full rounded-xl border border-input bg-card px-4 py-2 text-base text-card-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    whileFocus={reduced ? undefined : { scale: 1.005 }}
    transition={motionTokens.quick}
    {...props}
  />
});
Input.displayName = "Input";

export { Input };
