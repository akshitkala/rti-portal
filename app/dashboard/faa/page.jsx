import { redirect } from "next/navigation";
import { sessionUser } from "@/lib/auth";
import { getFaaInitialData } from "@/lib/portal-data";
import FaaPortal from "@/components/faa-portal";

export default async function FaaDashboard() {
  const user = await sessionUser();
  if (!user) redirect("/login");
  if (user.role !== "faa") {
    redirect(
      user.role === "admin"
        ? "/dashboard/admin"
        : user.role === "officer"
        ? "/dashboard/officer"
        : "/dashboard/citizen"
    );
  }

  const { appeals, authority } = await getFaaInitialData(user);

  return (
    <FaaPortal
      user={user}
      authorityName={authority?.name || null}
      authorityAddress={authority?.address || null}
      initialAppeals={appeals}
    />
  );
}
