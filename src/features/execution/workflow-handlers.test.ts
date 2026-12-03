import { describe, expect, it, vi } from "vitest";
import type { WorkflowDataSource } from "./workflow-data-source";
import { createWorkflowHandlers } from "./workflow-handlers";

const dataSource: WorkflowDataSource = {
  findOrders: vi.fn(async () => []),
  filterOrders: vi.fn(async () => []),
  findFailedPayments: vi.fn(async () => []),
  updateOrderStatus: vi.fn(async (orderId, status) => ({
    orderId,
    status,
  })),
};

describe("createWorkflowHandlers", () => {
  it("passes the date range to findOrders", async () => {
    const handlers = createWorkflowHandlers(dataSource);

    await handlers.find_orders?.({
      id: "find-1",
      type: "find_orders",
      description: "Find orders",
      status: "pending",
      requiresApproval: false,
      parameters: {
        startDate: "2026-12-02",
        endDate: "2026-12-03",
      },
    });

    expect(dataSource.findOrders).toHaveBeenCalledWith(
      "2026-12-02",
      "2026-12-03",
    );
  });

    it("passes the date range and statuses to filterOrders", async () => {
    const handlers = createWorkflowHandlers(dataSource);

    await handlers.filter_orders?.({
      id: "filter-1",
      type: "filter_orders",
      description: "Filter packed orders",
      status: "pending",
      requiresApproval: false,
      parameters: {
        startDate: "2026-12-02",
        endDate: "2026-12-03",
        statuses: ["packed"],
      },
    });

    expect(dataSource.filterOrders).toHaveBeenCalledWith(
      "2026-12-02",
      "2026-12-03",
      ["packed"],
    );
  });

  it("passes the date to findFailedPayments", async () => {
    const handlers = createWorkflowHandlers(dataSource);

    await handlers.find_failed_payments?.({
      id: "payments-1",
      type: "find_failed_payments",
      description: "Find failed payments",
      status: "pending",
      requiresApproval: false,
      parameters: {
        date: "2026-12-02",
      },
    });

    expect(dataSource.findFailedPayments).toHaveBeenCalledWith("2026-12-02");
  });

  it("passes the order ID and new status to updateOrderStatus", async () => {
    const handlers = createWorkflowHandlers(dataSource);

    await handlers.update_order_status?.({
      id: "update-1",
      type: "update_order_status",
      description: "Mark order as packed",
      status: "pending",
      requiresApproval: true,
      parameters: {
        orderId: "order-123",
        status: "packed",
      },
    });

    expect(dataSource.updateOrderStatus).toHaveBeenCalledWith(
      "order-123",
      "packed",
    );
  });
});