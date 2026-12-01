import { getAllEnquiries } from "@/lib/cms";
import { EnquiriesManager } from "@/components/admin/EnquiriesManager";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const enquiries = await getAllEnquiries();
  return <EnquiriesManager initialEnquiries={enquiries} />;
}
