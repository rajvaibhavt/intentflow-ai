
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
      if (action.type !== "filter_orders") {
        throw new Error("Invalid action type.");
      }

      return dataSource.filterOrders(
        action.parameters.startDate,
        action.parameters.endDate,
        action.parameters.statuses,
      );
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

      const { orders, failedPayments } =
        await dataSource.getReportData(
          action.parameters.reportType,
          action.parameters.startDate,
          action.parameters.endDate,
        );

      const ordersByStatus = orders.reduce<Record<string, number>>(
        (counts, order) => {
          counts[order.status] = (counts[order.status] ?? 0) + 1;
          return counts;
        },
        {},
      );

      const failuresByReason = failedPayments.reduce<
        Record<string, number>
      >((counts, payment) => {
        const reason = payment.failureReason || "Unknown";
        counts[reason] = (counts[reason] ?? 0) + 1;
        return counts;
      }, {});

      return {
        title: action.parameters.title,
        format: action.parameters.format,
        reportType: action.parameters.reportType,
        dateRange: {
          startDate: action.parameters.startDate ?? null,
          endDate: action.parameters.endDate ?? null,
        },
        summary: {
          totalOrders: orders.length,
          ordersByStatus,
          totalFailedPayments: failedPayments.length,
          failuresByReason,
        },
        generatedAt: new Date().toISOString(),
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
