import { NextResponse } from "next/server";
import { planWorkflow } from "@/features/execution/workflow-planner";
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
    !("prompt" in body) ||
    typeof body.prompt !== "string"
  ) {
    return NextResponse.json(
      { error: "Please provide a workflow prompt." },
      { status: 400 },
    );
  }

  try {
    const workflow = planWorkflow(body.prompt);
    const dataSource = createSupabaseWorkflowDataSource();
    const handlers = createWorkflowHandlers(dataSource);
    const results = await executeWorkflow(workflow, { handlers });
        console.log("Workflow results:", JSON.stringify(results, null, 2));
    return NextResponse.json({ workflow, results });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Workflow execution failed.";

    return NextResponse.json({ error: message }, { status: 400 });
  }
}