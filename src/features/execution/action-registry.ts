import type { WorkflowActionType } from "@/lib/validation/workflow";

type ActionDefinition = {
  requiresApproval: boolean;
  mutatesData: boolean;
};

export const ACTION_REGISTRY = {
  find_orders: {
    requiresApproval: false,
    mutatesData: false,
  },
  filter_orders: {
    requiresApproval: false,
    mutatesData: false,
  },
  find_failed_payments: {
    requiresApproval: false,
    mutatesData: false,
  },
  generate_report: {
    requiresApproval: false,
    mutatesData: false,
  },
  update_order_status: {
    requiresApproval: true,
    mutatesData: true,
  },
} as const satisfies Record<WorkflowActionType, ActionDefinition>;

export function getActionDefinition(type: WorkflowActionType) {
  return ACTION_REGISTRY[type];
}