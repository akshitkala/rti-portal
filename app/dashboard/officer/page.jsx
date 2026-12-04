import { redirect } from "next/navigation";
import { sessionUser } from "@/lib/auth";
import OfficerWorkspace from "@/components/officer-workspace";

export default async function OfficerDashboard(){
  const user=await sessionUser();
  if(!user)redirect("/login");
  if(user.role!=="officer")redirect(user.role==="admin"?"/dashboard/admin":user.role==="faa"?"/dashboard/faa":"/dashboard/citizen");
  return <OfficerWorkspace user={user}/>;
}
