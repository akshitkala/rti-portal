import { TrackResultSkeleton } from "@/components/loading-states";
import { Skeleton } from "@/components/ui/skeleton";

export default function TrackLoading() {
  return (
    <main className="min-h-screen bg-light-surface dark:bg-dark-surface px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl max-w-6xl mx-auto w-full flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm pb-gutter-lg border-b border-light-outline-variant dark:border-dark-outline-variant">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-12 w-full max-w-2xl" />
      </div>
      <TrackResultSkeleton />
    </main>
  );
}
