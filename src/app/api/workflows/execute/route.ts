import { NextResponse } from "next/server";
import { planWorkflow } from "@/features/execution/workflow-planner";
import { executeWorkflow } from "@/features/execution/workflow-executor";
import { createWorkflowHandlers } from "@/features/execution/workflow-handlers";
import { createSupabaseWorkflowDataSource } from "@/features/execution/supabase-workflow-data-source";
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
    !("prompt" in body) ||
    typeof body.prompt !== "string"
  ) {
    return NextResponse.json(
      { error: "Please provide a workflow prompt." },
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
    { error: "Please sign in to run workflows." },
    { status: 401 },
  );
}
    const workflow = planWorkflow(body.prompt);
    const dataSource = createSupabaseWorkflowDataSource();
    const handlers = createWorkflowHandlers(dataSource);
   const results = await executeWorkflow(workflow, { handlers });

const needsApproval = results.some(
  (result) => result.status === "requires_approval",
);

let approvalId: string | null = null;

if (needsApproval) {
  const { data, error } = await supabase
    .from("workflow_approvals")
    .insert({
      user_id: user.id,
      workflow,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
  console.error("Approval insert failed:", error);
  throw new Error("Could not save the pending approval.");
}

  approvalId = data.id;
}

return NextResponse.json({ workflow, results, approvalId });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Workflow execution failed.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}