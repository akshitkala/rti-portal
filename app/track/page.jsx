import { redirect } from "next/navigation";

// Keep old bookmarks and external links useful while tracking lives in the citizen dashboard.
export default function TrackRedirect() {
  redirect("/dashboard#track-request");
}
