import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCreateClient,
  mockPlanWorkflow,
  mockExecuteWorkflow,
  mockCreateHandlers,
  mockCreateDataSource,
} = vi.hoisted(() => ({
  mockCreateClient: vi.fn(),
  mockPlanWorkflow: vi.fn(),
  mockExecuteWorkflow: vi.fn(),
  mockCreateHandlers: vi.fn(),
  mockCreateDataSource: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mockCreateClient,
}));

vi.mock("@/features/execution/workflow-planner", () => ({
  planWorkflow: mockPlanWorkflow,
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
  originalPrompt: "Find orders",
  status: "approved",
  actions: [],
  createdAt: "2026-12-02T10:00:00.000Z",
  updatedAt: "2026-12-02T10:00:00.000Z",
};

function createRequest(body: string) {
  return new Request("http://localhost/api/workflows/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

function mockSupabase({
  user = { id: "user-1" },
  authError = null,
  approvalData = { id: "approval-1" },
  insertError = null,
}: {
  user?: { id: string } | null;
  authError?: unknown;
  approvalData?: { id: string } | null;
  insertError?: unknown;
} = {}) {
  const single = vi.fn().mockResolvedValue({
    data: approvalData,
    error: insertError,
  });

  const select = vi.fn().mockReturnValue({ single });

  const insert = vi.fn().mockReturnValue({ select });

  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user },
        error: authError,
      }),
    },
    from: vi.fn().mockReturnValue({ insert }),
  });

  return { insert };
}

describe("POST /api/workflows/execute", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockPlanWorkflow.mockReturnValue(workflow);
    mockCreateDataSource.mockReturnValue({});
    mockCreateHandlers.mockReturnValue({});
    mockExecuteWorkflow.mockResolvedValue([]);
  });

  it("returns 400 for invalid JSON", async () => {
    const response = await POST(createRequest("{"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Request body must be valid JSON.",
    });
  });

  it("returns 400 when prompt is missing", async () => {
    const response = await POST(createRequest("{}"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Please provide a workflow prompt.",
    });
  });

  it("returns 401 when the user is not signed in", async () => {
    mockSupabase({ user: null });

    const response = await POST(
      createRequest('{"prompt":"Find orders"}'),
    );

    expect(response.status).toBe(401);
    expect(mockPlanWorkflow).not.toHaveBeenCalled();
  });

  it("plans and executes a workflow for an authenticated user", async () => {
    mockSupabase();

    const response = await POST(
      createRequest('{"prompt":"Find orders"}'),
    );

    expect(response.status).toBe(200);
    expect(mockPlanWorkflow).toHaveBeenCalledWith("Find orders");
    expect(mockExecuteWorkflow).toHaveBeenCalledWith(workflow, {
      handlers: {},
    });

    expect(await response.json()).toEqual({
      workflow,
      results: [],
      approvalId: null,
    });
  });

  it("saves a pending approval when an action requires approval", async () => {
    mockSupabase();

    mockExecuteWorkflow.mockResolvedValue([
      { actionId: "update-1", status: "requires_approval" },
    ]);

    const response = await POST(
      createRequest('{"prompt":"Update order"}'),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      workflow,
      results: [
        { actionId: "update-1", status: "requires_approval" },
      ],
      approvalId: "approval-1",
    });
  });

  it("returns an error when saving pending approval fails", async () => {
    mockSupabase({
      insertError: { message: "Database error" },
    });

    mockExecuteWorkflow.mockResolvedValue([
      { actionId: "update-1", status: "requires_approval" },
    ]);

    const response = await POST(
      createRequest('{"prompt":"Update order"}'),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Could not save the pending approval.",
    });
  });
});