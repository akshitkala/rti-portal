import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface px-gutter-md py-gutter-xl font-body">
      <div className="max-w-md w-full bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-light-outline dark:border-dark-outline rounded-sm p-gutter-xl flex flex-col gap-gutter-md">
        <span className="font-mono text-label-sm text-electric-cobalt dark:text-dark-primary">
          404 · NOT FOUND
        </span>
        <h1 className="font-display text-display-md-mobile md:text-display-md">
          Page not found
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          The page or RTI record you requested could not be found.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[44px] px-gutter-lg py-gutter-sm bg-electric-cobalt text-on-electric-cobalt font-label text-label-lg rounded-sm self-start hover:opacity-90"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
