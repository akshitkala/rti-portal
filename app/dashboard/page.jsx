import { redirect } from "next/navigation"; import { sessionUser } from "@/lib/auth";
export default async function Dashboard(){const user=await sessionUser();if(!user)redirect("/login");redirect(user.role==="admin"?"/dashboard/admin":user.role==="officer"?"/dashboard/officer":user.role==="faa"?"/dashboard/faa":"/dashboard/citizen")}
