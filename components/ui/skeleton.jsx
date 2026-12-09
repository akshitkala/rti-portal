export function Skeleton({ className = "", ...props }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-light-surface-container dark:bg-dark-surface-container rounded-sm animate-pulse motion-reduce:animate-none ${className}`}
      {...props}
    />
  );
}

export function SkeletonText({ lines = 3, className = "" }) {
  const widths = ["w-full", "w-11/12", "w-4/5", "w-3/4"];
  return (
    <div aria-hidden="true" className={`flex flex-col gap-2 ${className}`}>
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton key={idx} className={`h-4 ${widths[idx % widths.length]}`} />
      ))}
    </div>
  );
}
