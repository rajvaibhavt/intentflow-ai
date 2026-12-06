
import { NextResponse } from "next/server";
import { planWorkflow } from "@/features/execution/workflow-planner";
import { executeWorkflow } from "@/features/execution/workflow-executor";
import { createWorkflowHandlers } from "@/features/execution/workflow-handlers";
import { createSupabaseWorkflowDataSource } from "@/features/execution/supabase-workflow-data-source";
import { createClient } from "@/lib/supabase/server";

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

function toJsonValue(value: unknown): JsonValue {
  return JSON.parse(JSON.stringify(value)) as JsonValue;
}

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
    typeof body.prompt !== "string" ||
    !body.prompt.trim()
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

    // Save successfully generated reports.
    const generatedReports = results.filter((result) => {
      if (result.status !== "completed") return false;

      return workflow.actions.some(
        (action) =>
          action.id === result.actionId &&
          action.type === "generate_report",
      );
    });

    const savedReports: Array<{
      actionId: string;
      reportId: string;
    }> = [];

    const reportSaveErrors: Array<{
      actionId: string;
      error: string;
    }> = [];

    for (const result of generatedReports) {
      const action = workflow.actions.find(
        (item) =>
          item.id === result.actionId &&
          item.type === "generate_report",
      );

      if (!action || action.type !== "generate_report") continue;

      if (
        typeof result.result !== "object" ||
        result.result === null
      ) {
        reportSaveErrors.push({
          actionId: result.actionId,
          error: "Generated report data is invalid.",
        });
        continue;
      }

      const { data, error } = await supabase
        .from("generated_reports")
        .insert({
          user_id: user.id,
          title: action.parameters.title,
          report_type: action.parameters.reportType,
          start_date: action.parameters.startDate ?? null,
          end_date: action.parameters.endDate ?? null,
          report_data: toJsonValue(result.result),
        })
        .select("id")
        .single();

      if (error) {
        console.error("Report save failed:", error);

        reportSaveErrors.push({
          actionId: result.actionId,
          error: "Report was generated but could not be saved.",
        });

        continue;
      }

      savedReports.push({
        actionId: result.actionId,
        reportId: data.id,
      });
    }

    // Preserve the existing approval workflow.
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

    return NextResponse.json({
      workflow,
      results,
      approvalId,
      savedReports,
      reportSaveErrors,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Workflow execution failed.";

    return NextResponse.json(
      { error: message },
      { status: 400 },
    );
  }
}
