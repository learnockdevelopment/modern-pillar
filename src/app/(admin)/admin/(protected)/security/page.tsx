import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { SecurityManager } from "@/components/admin/SecurityManager";

export const dynamic = "force-dynamic";

export default async function AdminSecurityPage() {
  const user = await getCurrentAdmin();
  if (!user) redirect("/admin/login");
  return <SecurityManager user={user} />;
}
