import { redirect } from "next/navigation";
import { sessionUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { Authority } from "@/lib/models";
import FaaPortal from "@/components/faa-portal";

export default async function FaaDashboard() {
  const user = await sessionUser();
  if (!user) redirect("/login");
  if (user.role !== "faa") {
    redirect(user.role === "admin" ? "/dashboard/admin" : user.role === "officer" ? "/dashboard/officer" : "/dashboard/citizen");
  }

  await connectDb();
  const authority = user.authority
    ? await Authority.findById(user.authority).select("name address").lean()
    : null;

  return (
    <FaaPortal
      user={user}
      authorityName={authority?.name || null}
      authorityAddress={authority?.address || null}
    />
  );
}
