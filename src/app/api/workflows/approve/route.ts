import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { WorkflowSchema } from "@/lib/validation/workflow";
import { getActionDefinition } from "@/features/execution/action-registry";
import { executeWorkflow } from "@/features/execution/workflow-executor";
import { createWorkflowHandlers } from "@/features/execution/workflow-handlers";
import { createSupabaseWorkflowDataSource } from "@/features/execution/supabase-workflow-data-source";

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
        { error: "Please sign in to approve workflows." },
        { status: 401 },
      );
    }

    const { data, error } = await supabase.rpc(
      "approve_workflow_approval",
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

    const workflow = WorkflowSchema.parse(approval.workflow);

    const approvedActions = workflow.actions.filter(
      (action) => getActionDefinition(action.type).requiresApproval,
    );

    if (approvedActions.length === 0) {
      return NextResponse.json(
        { error: "This workflow has no action requiring approval." },
        { status: 400 },
      );
    }

    const approvedWorkflow = {
      ...workflow,
      actions: approvedActions,
    };

    const dataSource = createSupabaseWorkflowDataSource();
    const handlers = createWorkflowHandlers(dataSource);

    const results = await executeWorkflow(approvedWorkflow, {
      handlers,
      approvedActionIds: approvedActions.map((action) => action.id),
    });

    return NextResponse.json({ workflow: approvedWorkflow, results });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Approval failed.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}