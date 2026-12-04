import { redirect } from "next/navigation";
import { sessionUser } from "@/lib/auth";

export default async function AdminLayout({children}){
  const user=await sessionUser();
  if(!user)redirect("/login");
  if(user.role!=="admin")redirect(user.role==="officer"?"/dashboard/officer":user.role==="faa"?"/dashboard/faa":"/dashboard/citizen");
  return children;
}
