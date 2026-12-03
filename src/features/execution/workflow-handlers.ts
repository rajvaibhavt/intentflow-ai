import type {
  WorkflowActionType,
} from "@/lib/validation/workflow";
import type { ActionHandler } from "./workflow-executor";
import type { WorkflowDataSource } from "./workflow-data-source";

export function createWorkflowHandlers(
  dataSource: WorkflowDataSource,
): Partial<Record<WorkflowActionType, ActionHandler>> {
  return {
    find_orders: async (action) => {
      if (action.type !== "find_orders") {
        throw new Error("Invalid action type.");
      }

      return dataSource.findOrders(
        action.parameters.startDate,
        action.parameters.endDate,
      );
    },

    filter_orders: async (action) => {
  if (action.type !== "filter_orders") throw new Error("Invalid action type.");
  return dataSource.filterOrders(action.parameters.startDate,action.parameters.endDate,action.parameters.statuses);
},

    find_failed_payments: async (action) => {
      if (action.type !== "find_failed_payments") {
        throw new Error("Invalid action type.");
      }

      return dataSource.findFailedPayments(action.parameters.date);
    },

    generate_report: async (action) => {
      if (action.type !== "generate_report") {
        throw new Error("Invalid action type.");
      }

      return {
        title: action.parameters.title,
        format: action.parameters.format,
        status: "report generation not implemented",
      };
    },

    update_order_status: async (action) => {
      if (action.type !== "update_order_status") {
        throw new Error("Invalid action type.");
      }

      return dataSource.updateOrderStatus(
        action.parameters.orderId,
        action.parameters.status,
      );
    },
  };
}