
import { describe, expect, it, vi } from "vitest";
import type { WorkflowDataSource } from "./workflow-data-source";
import { createWorkflowHandlers } from "./workflow-handlers";

const dataSource: WorkflowDataSource = {
  findOrders: vi.fn(async () => []),
  filterOrders: vi.fn(async () => []),
  findFailedPayments: vi.fn(async () => []),

  getReportData: vi.fn(async () => ({
    orders: [],
    failedPayments: [],
  })),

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


  it("generates an order and failed payment summary", async () => {
    vi.mocked(dataSource.getReportData).mockResolvedValueOnce({
      orders: [
        {
          id: "order-1",
          status: "packed",
          createdAt: "2026-12-02T10:00:00Z",
        },
        {
          id: "order-2",
          status: "packed",
          createdAt: "2026-12-02T11:00:00Z",
        },
        {
          id: "order-3",
          status: "delivered",
          createdAt: "2026-12-03T10:00:00Z",
        },
      ],
      failedPayments: [
        {
          id: "payment-1",
          orderId: "order-1",
          createdAt: "2026-12-02T10:00:00Z",
          failureReason: "Insufficient funds",
        },
        {
          id: "payment-2",
          orderId: "order-2",
          createdAt: "2026-12-02T11:00:00Z",
          failureReason: "Insufficient funds",
        },
      ],
    });

    const handlers = createWorkflowHandlers(dataSource);

    const result = await handlers.generate_report?.({
      id: "report-1",
      type: "generate_report",
      description: "Generate an order report",
      status: "pending",
      requiresApproval: false,
      parameters: {
        title: "Orders Report",
        format: "summary",
        reportType: "orders",
        startDate: "2026-12-02",
        endDate: "2026-12-03",
      },
    });

    expect(dataSource.getReportData).toHaveBeenCalledWith(
      "orders",
      "2026-12-02",
      "2026-12-03",
    );

    expect(result).toMatchObject({
      title: "Orders Report",
      reportType: "orders",
      summary: {
        totalOrders: 3,
        ordersByStatus: {
          packed: 2,
          delivered: 1,
        },
        totalFailedPayments: 2,
        failuresByReason: {
          "Insufficient funds": 2,
        },
      },
    });
  });

});
