import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";

export default async function HomePage() {
  const session = await getSession();
  if (session?.type === "staff") redirect("/staff/scan");
  if (session?.type === "admin") redirect("/admin/dashboard");
  redirect("/staff/login");
}
