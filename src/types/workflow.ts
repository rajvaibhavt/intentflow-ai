
export type WorkflowStatus = "draft" | "pending_approval" | "approved" | "running" | "completed" | "failed" | "cancelled";

export type ActionStatus = "pending" | "running" | "completed" | "failed" | "skipped";

export type WorkflowActionType = "find_orders" | "filter_orders" | "find_failed_payments" | "generate_report" | "update_order_status";

export interface WorkflowAction {
  id: string;
  type: WorkflowActionType;
  description: string;
  status: ActionStatus;
  requiresApproval: boolean;
  parameters: Record<string, unknown>;
}

export interface Workflow {
  id: string;
  title: string;
  originalPrompt: string;
  status: WorkflowStatus;
  actions: WorkflowAction[];
  createdAt: string;
  updatedAt: string;
}
