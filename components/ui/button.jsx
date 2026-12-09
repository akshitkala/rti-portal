"use client";

import * as React from "react";
import { m, useReducedMotion } from "motion/react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { motionTokens } from "@/lib/motion-tokens";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-sm px-5 py-2 text-sm font-semibold transition-[color,background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:brightness-95",
        secondary: "border border-border bg-card text-card-foreground hover:bg-secondary",
        outline: "border border-input bg-background text-foreground hover:bg-muted",
        ghost: "text-foreground hover:bg-muted",
        destructive: "bg-destructive text-destructive-foreground hover:brightness-95",
      },
      size: {
        default: "h-11 px-5 py-2",
        sm: "min-h-11 px-3 text-sm",
        lg: "min-h-12 px-7 text-base",
        icon: "h-11 w-11 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const reduced = useReducedMotion();
  const classes = cn(buttonVariants({ variant, size, className }));
  if (asChild) {
    const child = React.Children.only(props.children);
    return React.cloneElement(child, { ...props, ref, className: cn(classes, child.props.className) });
  }
  return <m.button ref={ref} className={classes} whileTap={reduced || props.disabled ? undefined : { scale: 0.97 }} transition={motionTokens.quick} {...props} />;
});
Button.displayName = "Button";

export { Button, buttonVariants };
