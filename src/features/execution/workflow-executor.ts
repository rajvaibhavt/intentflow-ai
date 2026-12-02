import {
  WorkflowSchema,
  type WorkflowAction,
  type WorkflowActionType,
} from "@/lib/validation/workflow";
import { getActionDefinition } from "./action-registry";

export type ActionHandler = (
  action: WorkflowAction,
) => Promise<unknown>;

export type WorkflowExecutorOptions = {
  handlers: Partial<Record<WorkflowActionType, ActionHandler>>;
  approvedActionIds?: string[];
};

export type ActionExecutionResult = {
  actionId: string;
  status: "completed" | "requires_approval" | "failed";
  result?: unknown;
  error?: string;
};

export async function executeWorkflow(
  input: unknown,
  options: WorkflowExecutorOptions,
): Promise<ActionExecutionResult[]> {
  const workflow = WorkflowSchema.parse(input);
  const approvedActionIds = new Set(options.approvedActionIds ?? []);
  const results: ActionExecutionResult[] = [];

  for (const action of workflow.actions) {
    const policy = getActionDefinition(action.type);

    if (policy.requiresApproval && !approvedActionIds.has(action.id)) {
      results.push({
        actionId: action.id,
        status: "requires_approval",
      });
      continue;
    }

    const handler = options.handlers[action.type];

    if (!handler) {
      results.push({
        actionId: action.id,
        status: "failed",
        error: `No handler registered for action: ${action.type}`,
      });
      continue;
    }

    try {
      const result = await handler(action);

      results.push({
        actionId: action.id,
        status: "completed",
        result,
      });
    } catch {
      results.push({
        actionId: action.id,
        status: "failed",
        error: "Action execution failed.",
      });
    }
  }

  return results;
}