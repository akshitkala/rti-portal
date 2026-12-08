import { redirect } from "next/navigation";
import { sessionUser } from "@/lib/auth";
import { getPortalInitialData } from "@/lib/portal-data";
import Portal from "@/components/portal";

export default async function OfficerDashboard() {
  const user = await sessionUser();
  if (!user) redirect("/login");
  if (user.role !== "officer") {
    redirect(
      user.role === "admin"
        ? "/dashboard/admin"
        : user.role === "faa"
        ? "/dashboard/faa"
        : "/dashboard/citizen"
    );
  }
  const initialData = await getPortalInitialData(user);
  return <Portal user={user} initialData={initialData} />;
}
