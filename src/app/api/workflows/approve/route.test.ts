import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCreateClient,
  mockExecuteWorkflow,
  mockCreateDataSource,
  mockCreateHandlers,
} = vi.hoisted(() => ({
  mockCreateClient: vi.fn(),
  mockExecuteWorkflow: vi.fn(),
  mockCreateDataSource: vi.fn(),
  mockCreateHandlers: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mockCreateClient,
}));

vi.mock("@/lib/validation/workflow", () => ({
  WorkflowSchema: { parse: (value: unknown) => value },
}));

vi.mock("@/features/execution/action-registry", () => ({
  getActionDefinition: (type: string) => ({
    requiresApproval: type === "update_order_status",
  }),
}));

vi.mock("@/features/execution/workflow-executor", () => ({
  executeWorkflow: mockExecuteWorkflow,
}));

vi.mock("@/features/execution/workflow-handlers", () => ({
  createWorkflowHandlers: mockCreateHandlers,
}));

vi.mock("@/features/execution/supabase-workflow-data-source", () => ({
  createSupabaseWorkflowDataSource: mockCreateDataSource,
}));

import { POST } from "./route";

const workflow = {
  id: "workflow-1",
  title: "Test workflow",
  originalPrompt: "Update an order",
  status: "approved",
  actions: [
    {
      id: "update-1",
      type: "update_order_status",
      description: "Mark order as packed",
      status: "pending",
      requiresApproval: true,
      parameters: { orderId: "order-123", status: "packed" },
    },
    {
      id: "find-1",
      type: "find_orders",
      description: "Find orders",
      status: "pending",
      requiresApproval: false,
      parameters: { startDate: "2026-12-02", endDate: "2026-12-02" },
    },
  ],
  createdAt: "2026-12-02T10:00:00.000Z",
  updatedAt: "2026-12-02T10:00:00.000Z",
};

function createRequest(body: string) {
  return new Request("http://localhost/api/workflows/approve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

function mockSupabase({
  user = { id: "user-1" },
  data = null,
  rpcError = null,
}: {
  user?: { id: string } | null;
  data?: unknown;
  rpcError?: unknown;
} = {}) {
  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user },
        error: null,
      }),
    },
    rpc: vi.fn().mockResolvedValue({ data, error: rpcError }),
  });
}

describe("POST /api/workflows/approve", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateDataSource.mockReturnValue({});
    mockCreateHandlers.mockReturnValue({});
    mockExecuteWorkflow.mockResolvedValue([{ actionId: "update-1", status: "completed" }]);
  });

  it("returns 400 for invalid JSON", async () => {
    const response = await POST(createRequest("{"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Request body must be valid JSON.",
    });
  });

  it("returns 401 when the user is not signed in", async () => {
    mockSupabase({ user: null });

    const response = await POST(createRequest('{"approvalId":"approval-1"}'));

    expect(response.status).toBe(401);
  });

  it("returns 404 when no pending approval is found", async () => {
    mockSupabase({ rpcError: { message: "Pending approval not found." } });

    const response = await POST(createRequest('{"approvalId":"approval-1"}'));

    expect(response.status).toBe(404);
    expect(mockExecuteWorkflow).not.toHaveBeenCalled();
  });

  it("returns 400 when the workflow has no action requiring approval", async () => {
    mockSupabase({
      data: { workflow: { ...workflow, actions: [workflow.actions[1]] } },
    });

    const response = await POST(createRequest('{"approvalId":"approval-1"}'));

    expect(response.status).toBe(400);
    expect(mockExecuteWorkflow).not.toHaveBeenCalled();
  });

  it("executes only actions requiring approval after approval succeeds", async () => {
    mockSupabase({ data: { workflow } });

    const response = await POST(createRequest('{"approvalId":"approval-1"}'));

    expect(response.status).toBe(200);
    expect(mockExecuteWorkflow).toHaveBeenCalledWith(
      { ...workflow, actions: [workflow.actions[0]] },
      {
        handlers: {},
        approvedActionIds: ["update-1"],
      },
    );
    expect(await response.json()).toEqual({
      workflow: { ...workflow, actions: [workflow.actions[0]] },
      results: [{ actionId: "update-1", status: "completed" }],
    });
  });
});