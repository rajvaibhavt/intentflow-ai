import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("approvalId" in body) ||
    typeof body.approvalId !== "string" ||
    !body.approvalId.trim()
  ) {
    return NextResponse.json(
      { error: "Please provide an approval ID." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to reject workflows." },
        { status: 401 },
      );
    }

    const { data, error } = await supabase.rpc(
      "reject_workflow_approval",
      { p_approval_id: body.approvalId },
    );

    if (error || !data) {
      return NextResponse.json(
        { error: "Pending approval not found." },
        { status: 404 },
      );
    }

    const approval =
      typeof data === "string" ? JSON.parse(data) : data;

    return NextResponse.json({ approval });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Rejection failed.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}