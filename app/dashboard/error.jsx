"use client";

import { useEffect } from "react";
import { ErrorStateView } from "@/components/error-states";

export default function DashboardError({ error, reset }) {
  useEffect(() => {
    if (error && process.env.NODE_ENV !== "production") {
      console.error("Dashboard error boundary:", error);
    }
  }, [error]);

  return (
    <ErrorStateView
      code="500"
      badge="Workspace notice"
      title="Could not load your workspace"
      description="A temporary issue interrupted loading this dashboard view. Please retry or return to your dashboard home."
      onRetry={() => reset?.()}
      homeHref="/dashboard"
      homeLabel="Dashboard Home"
      showBack
    />
  );
}
