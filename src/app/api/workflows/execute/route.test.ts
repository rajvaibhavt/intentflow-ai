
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
  reportData = { id: "report-1" },
  approvalInsertError = null,
  reportInsertError = null,
}: {
  user?: { id: string } | null;
  authError?: unknown;
  approvalData?: { id: string } | null;
  reportData?: { id: string } | null;
  approvalInsertError?: unknown;
  reportInsertError?: unknown;
} = {}) {
  const approvalSingle = vi.fn().mockResolvedValue({
    data: approvalData,
    error: approvalInsertError,
  });

  const reportSingle = vi.fn().mockResolvedValue({
    data: reportData,
    error: reportInsertError,
  });

  const approvalSelect = vi.fn().mockReturnValue({
    single: approvalSingle,
  });

  const reportSelect = vi.fn().mockReturnValue({
    single: reportSingle,
  });

  const approvalInsert = vi.fn().mockReturnValue({
    select: approvalSelect,
  });

  const reportInsert = vi.fn().mockReturnValue({
    select: reportSelect,
  });

  const from = vi.fn((table: string) => {
    if (table === "generated_reports") {
      return { insert: reportInsert };
    }

    return { insert: approvalInsert };
  });

  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user },
        error: authError,
      }),
    },
    from,
  });

  return {
    from,
    approvalInsert,
    reportInsert,
  };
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
      savedReports: [],
      reportSaveErrors: [],
    });
  });

  it("saves a generated report to Supabase", async () => {
    const { from, reportInsert } = mockSupabase();

    const reportWorkflow = {
      ...workflow,
      actions: [
        {
          id: "report-action-1",
          type: "generate_report",
          parameters: {
            title: "Weekly Orders Report",
            format: "summary",
            reportType: "orders",
            startDate: "2026-11-30",
            endDate: "2026-12-06",
          },
        },
      ],
    };

    const reportResult = {
      title: "Weekly Orders Report",
      format: "summary",
      reportType: "orders",
      summary: {
        totalOrders: 7,
        totalFailedPayments: 2,
      },
    };

    mockPlanWorkflow.mockReturnValue(reportWorkflow);

    mockExecuteWorkflow.mockResolvedValue([
      {
        actionId: "report-action-1",
        status: "completed",
        result: reportResult,
      },
    ]);

    const response = await POST(
      createRequest('{"prompt":"Generate an orders report"}'),
    );

    expect(response.status).toBe(200);
    expect(from).toHaveBeenCalledWith("generated_reports");

    expect(reportInsert).toHaveBeenCalledWith({
      user_id: "user-1",
      title: "Weekly Orders Report",
      report_type: "orders",
      start_date: "2026-11-30",
      end_date: "2026-12-06",
      report_data: reportResult,
    });

    expect(await response.json()).toMatchObject({
      savedReports: [
        {
          actionId: "report-action-1",
          reportId: "report-1",
        },
      ],
      reportSaveErrors: [],
    });
  });

  it("returns a report save error when Supabase insert fails", async () => {
    mockSupabase({
      reportInsertError: { message: "Database error" },
    });

    const reportWorkflow = {
      ...workflow,
      actions: [
        {
          id: "report-action-1",
          type: "generate_report",
          parameters: {
            title: "Weekly Orders Report",
            format: "summary",
            reportType: "orders",
            startDate: "2026-11-30",
            endDate: "2026-12-06",
          },
        },
      ],
    };

    mockPlanWorkflow.mockReturnValue(reportWorkflow);

    mockExecuteWorkflow.mockResolvedValue([
      {
        actionId: "report-action-1",
        status: "completed",
        result: { totalOrders: 7 },
      },
    ]);

    const response = await POST(
      createRequest('{"prompt":"Generate an orders report"}'),
    );

    expect(response.status).toBe(200);

    expect(await response.json()).toMatchObject({
      savedReports: [],
      reportSaveErrors: [
        {
          actionId: "report-action-1",
          error: "Report was generated but could not be saved.",
        },
      ],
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
      savedReports: [],
      reportSaveErrors: [],
    });
  });

  it("returns an error when saving pending approval fails", async () => {
    mockSupabase({
      approvalInsertError: { message: "Database error" },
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
