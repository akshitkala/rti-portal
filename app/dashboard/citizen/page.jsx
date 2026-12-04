import { redirect } from "next/navigation";
import { sessionUser } from "@/lib/auth";
import Portal from "@/components/portal";

export default async function CitizenDashboard(){
  const user=await sessionUser();
  if(!user)redirect("/login");
  if(user.role!=="citizen")redirect(user.role==="officer"?"/dashboard/officer":user.role==="faa"?"/dashboard/faa":"/dashboard/admin");
  return <Portal user={user}/>;
}
