import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export function WorkspaceSkeleton({ children }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading workspace"
      className="min-h-screen flex flex-col md:flex-row bg-light-surface dark:bg-dark-surface"
    >
      <span className="sr-only">Loading workspace...</span>
      {/* Desktop sidebar skeleton matching WorkspaceShell (w-64) */}
      <aside className="hidden md:flex md:w-64 shrink-0 border-r border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex-col justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-sm">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-6 w-28" />
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
        <div className="flex flex-col gap-gutter-sm">
          <Skeleton className="h-14 w-full" />
          <div className="grid grid-cols-2 gap-gutter-xs">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
          <Skeleton className="h-11 w-full" />
        </div>
      </aside>

      {/* Mobile top bar skeleton */}
      <div className="md:hidden flex items-center justify-between px-gutter-md py-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-11 w-11" />
      </div>

      <main className="flex-1 min-w-0 px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl max-w-6xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}

export function CitizenDashboardSkeleton() {
  return (
    <WorkspaceSkeleton>
      <div className="flex flex-col gap-section">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-11 w-40" />
        </div>
        <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-md">
            <div className="flex-1 flex flex-col gap-gutter-sm">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-9 w-3/4" />
            </div>
            <Skeleton className="h-14 w-20 shrink-0" />
          </div>
          <Skeleton className="h-16 w-full" />
          <SkeletonText lines={2} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </WorkspaceSkeleton>
  );
}

export function OfficerDashboardSkeleton() {
  return (
    <WorkspaceSkeleton>
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-md">
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <div className="lg:col-span-5 flex flex-col gap-gutter-sm">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="p-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex flex-col gap-2"
              >
                <div className="flex justify-between">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-5 w-16" />
                </div>
                <Skeleton className="h-5 w-4/5" />
              </div>
            ))}
          </div>
          <div className="lg:col-span-7 p-gutter-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex flex-col gap-gutter-md">
            <Skeleton className="h-7 w-48" />
            <SkeletonText lines={3} />
            <Skeleton className="h-32 w-full" />
            <div className="flex gap-gutter-sm">
              <Skeleton className="h-11 w-40" />
              <Skeleton className="h-11 w-40" />
            </div>
          </div>
        </div>
      </div>
    </WorkspaceSkeleton>
  );
}

export function FaaDashboardSkeleton() {
  return <OfficerDashboardSkeleton />;
}

export function AdminDashboardSkeleton({ embedded = false } = {}) {
  const content = (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading administration workspace"
      className="flex flex-col gap-section"
    >
      <span className="sr-only">Loading administration workspace...</span>
      <div className="flex flex-wrap items-end justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-10 w-64" />
        </div>
        <div className="flex gap-gutter-sm">
          <Skeleton className="h-11 w-36" />
          <Skeleton className="h-11 w-36" />
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="p-gutter-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex flex-col gap-2"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-16" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  );

  if (embedded) return content;

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl max-w-7xl mx-auto w-full">
      {content}
    </div>
  );
}

export function AuthoritiesSkeleton({ embedded = false } = {}) {
  const content = (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading authorities and departments"
      className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start"
    >
      <span className="sr-only">Loading authorities and departments...</span>
      <div className="lg:col-span-5 flex flex-col gap-gutter-sm">
        <Skeleton className="h-11 w-full" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
      <div className="lg:col-span-7 p-gutter-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm flex flex-col gap-gutter-md">
        <Skeleton className="h-8 w-56" />
        <SkeletonText lines={3} />
        <Skeleton className="h-44 w-full" />
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl max-w-7xl mx-auto w-full">
      {content}
    </div>
  );
}

export function TrackResultSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Looking up RTI status"
      className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start"
    >
      <span className="sr-only">Looking up RTI status...</span>
      <div className="lg:col-span-8 bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex-1 flex flex-col gap-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-8 w-3/4" />
          </div>
          <Skeleton className="h-12 w-16 shrink-0" />
        </div>
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <div className="lg:col-span-4 bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-sm p-gutter-lg flex flex-col gap-gutter-md">
        <Skeleton className="h-6 w-36" />
        <SkeletonText lines={4} />
      </div>
    </div>
  );
}
