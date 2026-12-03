import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockCreateClient } = vi.hoisted(() => ({
  mockCreateClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mockCreateClient,
}));

import { POST } from "./route";

function createRequest(body: string) {
  return new Request("http://localhost/api/workflows/reject", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

function mockSupabase({
  user = { id: "user-1" },
  authError = null,
  data = null,
  rpcError = null,
}: {
  user?: { id: string } | null;
  authError?: unknown;
  data?: unknown;
  rpcError?: unknown;
} = {}) {
  mockCreateClient.mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user },
        error: authError,
      }),
    },
    rpc: vi.fn().mockResolvedValue({
      data,
      error: rpcError,
    }),
  });
}

describe("POST /api/workflows/reject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 for invalid JSON", async () => {
    const response = await POST(createRequest("{"));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Request body must be valid JSON.",
    });
  });

  it("returns 400 when approvalId is missing", async () => {
    const response = await POST(createRequest("{}"));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Please provide an approval ID.",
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
  });

  it("returns the rejected approval when the RPC succeeds", async () => {
    const approval = { id: "approval-1", status: "rejected" };
    mockSupabase({ data: approval });

    const response = await POST(createRequest('{"approvalId":"approval-1"}'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ approval });
  });
});