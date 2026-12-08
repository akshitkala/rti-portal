import { redirect } from "next/navigation";
import { sessionUser } from "@/lib/auth";
import { getPortalInitialData } from "@/lib/portal-data";
import Portal from "@/components/portal";

export default async function CitizenDashboard() {
  const user = await sessionUser();
  if (!user) redirect("/login");
  if (user.role !== "citizen") {
    redirect(
      user.role === "officer"
        ? "/dashboard/officer"
        : user.role === "faa"
        ? "/dashboard/faa"
        : "/dashboard/admin"
    );
  }
  const initialData = await getPortalInitialData(user);
  return <Portal user={user} initialData={initialData} />;
}
