import { ErrorStateView } from "@/components/error-states";

export default function NotFound() {
  return (
    <ErrorStateView
      code="404"
      badge="Page not found"
      title="We could not find that page"
      description="The page or RTI record you requested could not be found. Return home, go back, or look up an application by reference number."
      homeHref="/"
      homeLabel="Go Home"
      showBack
      showTrackLink
    />
  );
}
