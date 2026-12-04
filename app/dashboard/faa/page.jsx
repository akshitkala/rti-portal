import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { sessionUser } from "@/lib/auth";
import { connectDb } from "@/lib/db";
import { Authority } from "@/lib/models";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
    <main className="mx-auto max-w-4xl px-5 py-12">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
                <ShieldCheck size={22} />
              </span>
              <div>
                <p className="text-xs font-bold tracking-widest text-primary">FIRST APPELLATE AUTHORITY</p>
                <CardTitle className="mt-1 text-2xl">Hello, {user.name}</CardTitle>
              </div>
            </div>
            <Badge variant="navy">FAA (Read-only)</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border border-border bg-muted p-5 text-sm text-navy">
            <p className="font-semibold">Assigned Authority: {authority?.name || "Not assigned"}</p>
            {authority?.address && <p className="mt-1 text-muted-foreground">{authority.address}</p>}
            <p className="mt-4 leading-6 text-slate-700">
              This is the placeholder FAA workspace. First appeal review and adjudication workflows are pending in a future phase; PIO case editing is disabled for FAA accounts.
            </p>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
