import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { deleteEnquiry, getAllEnquiries, updateEnquiryStatus } from "@/lib/cms";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as { id?: number; status?: string };
  const id = Number(body.id);
  const status = body.status;
  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    (status !== "new" && status !== "contacted" && status !== "archived")
  ) {
    return NextResponse.json({ error: "Invalid enquiry id or status" }, { status: 400 });
  }

  await updateEnquiryStatus(id, status);
  const enquiries = await getAllEnquiries();
  return NextResponse.json({ ok: true, enquiries });
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Valid enquiry id is required" }, { status: 400 });
  }
  await deleteEnquiry(id);
  const enquiries = await getAllEnquiries();
  return NextResponse.json({ ok: true, enquiries });
}
