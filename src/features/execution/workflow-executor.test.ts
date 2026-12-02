import { describe, expect, it, vi } from "vitest";
import type { Workflow, WorkflowAction } from "@/lib/validation/workflow";
import { executeWorkflow } from "./workflow-executor";

function createWorkflow(actions: WorkflowAction[]): Workflow {
  return {
    id: "workflow-1",
    title: "Test workflow",
    originalPrompt: "Run a test workflow",
    status: "approved",
    actions,
    createdAt: "2026-12-02T10:00:00.000Z",
    updatedAt: "2026-12-02T10:00:00.000Z",
  };
}

const updateOrderAction: WorkflowAction = {
  id: "update-1",
  type: "update_order_status",
  description: "Mark order as packed",
  status: "pending",
  requiresApproval: false,
  parameters: {
    orderId: "order-123",
    status: "packed",
  },
};

const findOrdersAction: WorkflowAction = {
  id: "find-1",
  type: "find_orders",
  description: "Find orders",
  status: "pending",
  requiresApproval: false,
  parameters: {
    startDate: "2026-12-02",
    endDate: "2026-12-02",
  },
};

describe("executeWorkflow", () => {
  it("does not run a data-changing action without approval", async () => {
    const handler = vi.fn(async () => ({ updated: true }));

    const results = await executeWorkflow(
      createWorkflow([updateOrderAction]),
      { handlers: { update_order_status: handler } },
    );

    expect(handler).not.toHaveBeenCalled();
    expect(results).toEqual([
      { actionId: "update-1", status: "requires_approval" },
    ]);
  });

  it("runs a data-changing action when its ID is approved", async () => {
    const handler = vi.fn(async () => ({ updated: true }));

    const results = await executeWorkflow(
      createWorkflow([updateOrderAction]),
      {
        handlers: { update_order_status: handler },
        approvedActionIds: ["update-1"],
      },
    );

    expect(handler).toHaveBeenCalledWith(updateOrderAction);
    expect(results).toEqual([
      {
        actionId: "update-1",
        status: "completed",
        result: { updated: true },
      },
    ]);
  });

  it("runs a read-only action without approval", async () => {
    const handler = vi.fn(async () => [{ id: "order-123" }]);

    const results = await executeWorkflow(
      createWorkflow([findOrdersAction]),
      { handlers: { find_orders: handler } },
    );

    expect(handler).toHaveBeenCalledWith(findOrdersAction);
    expect(results[0].status).toBe("completed");
  });

  it("returns a failed result when no handler is registered", async () => {
    const results = await executeWorkflow(createWorkflow([findOrdersAction]), {
      handlers: {},
    });

    expect(results).toEqual([
      {
        actionId: "find-1",
        status: "failed",
        error: "No handler registered for action: find_orders",
      },
    ]);
  });

  it("rejects an invalid workflow", async () => {
    await expect(
      executeWorkflow({ id: "invalid" }, { handlers: {} }),
    ).rejects.toThrow();
  });

  it("returns a failed result when a handler throws", async () => {
  const handler = vi.fn(async () => {
    throw new Error("Database error");
  });

  const results = await executeWorkflow(
    createWorkflow([findOrdersAction]),
    { handlers: { find_orders: handler } },
  );

  expect(results).toEqual([
    {
      actionId: "find-1",
      status: "failed",
      error: "Action execution failed.",
    },
  ]);
});

it("does not require approval for a read-only action even if the workflow requests it", async () => {
  const action: WorkflowAction = {
    ...findOrdersAction,
    requiresApproval: true,
  };
  const handler = vi.fn(async () => []);

  const results = await executeWorkflow(createWorkflow([action]), {
    handlers: { find_orders: handler },
  });

  expect(handler).toHaveBeenCalledWith(action);
  expect(results[0].status).toBe("completed");
});
});