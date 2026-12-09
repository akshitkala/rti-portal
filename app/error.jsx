"use client";

import { useEffect } from "react";
import { ErrorStateView } from "@/components/error-states";

export default function RootError({ error, reset }) {
  useEffect(() => {
    if (error && process.env.NODE_ENV !== "production") {
      console.error("Route error boundary:", error);
    }
  }, [error]);

  return (
    <ErrorStateView
      code="500"
      badge="Unexpected error"
      title="Something went wrong"
      description="An unexpected problem occurred while loading this page. Your saved RTI records are safe—please try again or return to the home page."
      onRetry={() => reset?.()}
      homeHref="/"
      homeLabel="Go Home"
      showBack
    />
  );
}
