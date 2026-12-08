import { redirect } from "next/navigation";
import { sessionUser } from "@/lib/auth";
import { WorkspaceShell } from "@/components/workspace-shell";

export default async function AdminLayout({ children }) {
  const user = await sessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") {
    redirect(
      user.role === "officer"
        ? "/dashboard/officer"
        : user.role === "faa"
        ? "/dashboard/faa"
        : "/dashboard/citizen"
    );
  }
  return <WorkspaceShell user={user}>{children}</WorkspaceShell>;
}
