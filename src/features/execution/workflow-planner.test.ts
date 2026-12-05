
import { describe, expect, it } from "vitest";
import { planWorkflow } from "./workflow-planner";

const BUSINESS_TIMEZONE = "Asia/Kolkata";

function getBusinessDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);

  return new Date(
    Date.UTC(year, month - 1, day + days)
  ).toISOString().slice(0, 10);
}

describe("planWorkflow", () => {
  it("creates order search, filter, and report actions", () => {
    const workflow = planWorkflow(
      "Find today's undelivered orders and prepare a report"
    );

    expect(workflow.actions.map((action) => action.type)).toEqual([
      "find_orders",
      "filter_orders",
      "generate_report",
    ]);
  });

  it.each([
    ["pending", "pending"],
    ["confirmed", "confirmed"],
    ["packed", "packed"],
    ["out for delivery", "out_for_delivery"],
    ["delivered", "delivered"],
    ["cancelled", "cancelled"],
  ])("filters orders with status %s", (keyword, expectedStatus) => {
    const workflow = planWorkflow(`Find ${keyword} orders`);

    const filterAction = workflow.actions.find(
      (action) => action.type === "filter_orders"
    );

    expect(filterAction?.parameters.statuses).toContain(expectedStatus);
  });

  it("creates a failed payment action", () => {
    const workflow = planWorkflow("Identify failed payments");

    expect(workflow.actions.map((action) => action.type)).toEqual([
      "find_failed_payments",
    ]);
  });

  it("creates a report action", () => {
    const workflow = planWorkflow("Generate this week's sales report");

    expect(workflow.actions.map((action) => action.type)).toEqual([
      "generate_report",
    ]);
  });

  it("combines failed payment and report actions", () => {
    const workflow = planWorkflow(
      "Find failed payments and generate a report"
    );

    expect(workflow.actions.map((action) => action.type)).toEqual([
      "find_failed_payments",
      "generate_report",
    ]);
  });

  it("uses today's date for today's orders", () => {
    const workflow = planWorkflow("Find today's orders");
    const action = workflow.actions.find(
      (item) => item.type === "find_orders"
    );

    const today = getBusinessDate(new Date());

    expect(action?.parameters).toEqual({
      startDate: today,
      endDate: today,
    });
  });

  it("uses yesterday's date for yesterday's orders", () => {
    const workflow = planWorkflow("Find yesterday's orders");
    const action = workflow.actions.find(
      (item) => item.type === "find_orders"
    );

    const yesterday = addDays(getBusinessDate(new Date()), -1);

    expect(action?.parameters).toEqual({
      startDate: yesterday,
      endDate: yesterday,
    });
  });

  it("creates a seven-day date range", () => {
    const workflow = planWorkflow("Find orders from the last 7 days");
    const action = workflow.actions.find(
      (item) => item.type === "find_orders"
    );

    const today = getBusinessDate(new Date());

    expect(action?.parameters).toEqual({
      startDate: addDays(today, -6),
      endDate: today,
    });
  });

  it("starts this week's range on Monday", () => {
    const workflow = planWorkflow("Find orders from this week");
    const action = workflow.actions.find(
      (item) => item.type === "find_orders"
    );

    const today = getBusinessDate(new Date());
    const [year, month, day] = today.split("-").map(Number);
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    const daysSinceMonday = (weekday + 6) % 7;

    expect(action?.parameters).toEqual({
      startDate: addDays(today, -daysSinceMonday),
      endDate: today,
    });
  });

  it("supports a specific calendar date", () => {
    const workflow = planWorkflow("Find orders on 1 December 2026");
    const action = workflow.actions.find(
      (item) => item.type === "find_orders"
    );

    expect(action?.parameters).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-01",
    });
  });

  it("supports an explicit date range", () => {
    const workflow = planWorkflow(
      "Find orders from 1 December 2026 to 5 December 2026"
    );

    const action = workflow.actions.find(
      (item) => item.type === "find_orders"
    );

    expect(action?.parameters).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-05",
    });
  });

  it("rejects an invalid calendar date", () => {
    expect(() =>
      planWorkflow("Find orders on 32 December 2026")
    ).toThrow("Please provide a valid date.");
  });

  it("rejects a date range with an end date before the start date", () => {
    expect(() =>
      planWorkflow(
        "Find orders from 5 December 2026 to 1 December 2026"
      )
    ).toThrow("Please provide a valid date range.");
  });

  it("rejects an empty request", () => {
    expect(() => planWorkflow("  ")).toThrow(
      "Please enter a workflow request."
    );
  });

  it("rejects an unsupported request", () => {
    expect(() => planWorkflow("Send an email to the customer")).toThrow(
      "I couldn't identify a supported workflow."
    );
  });
  it("creates an order update action requiring approval", () => {
  const orderId = "f39e93f9-07c9-4cc5-b5c7-a1518cf6dbe5";

  const workflow = planWorkflow(`Update order ${orderId} to delivered`);

  expect(workflow.actions).toHaveLength(1);
  expect(workflow.actions[0]).toMatchObject({
    type: "update_order_status",
    requiresApproval: true,
    parameters: {
      orderId,
      status: "delivered",
    },
  });
});

it("supports the American spelling canceled", () => {
  const workflow = planWorkflow("Find canceled orders");

  const action = workflow.actions.find(
    (item) => item.type === "filter_orders",
  );

  expect(action?.parameters.statuses).toContain("cancelled");
});

it("detects multiple requested order statuses", () => {
  const workflow = planWorkflow("Find pending and confirmed orders");

  const action = workflow.actions.find(
    (item) => item.type === "filter_orders",
  );

  expect(action?.parameters.statuses).toEqual([
    "pending",
    "confirmed",
  ]);
});

it("does not include delivered orders in undelivered results", () => {
  const workflow = planWorkflow("Find undelivered orders");

  const action = workflow.actions.find(
    (item) => item.type === "filter_orders",
  );

  expect(action?.parameters.statuses).not.toContain("delivered");
  expect(action?.parameters.statuses).not.toContain("cancelled");
});

it("rejects an impossible date range", () => {
  expect(() =>
    planWorkflow(
      "Find orders from 30 February 2026 to 5 March 2026",
    ),
  ).toThrow("Please provide a valid date range.");
});

it("trims whitespace from the original prompt", () => {
  const workflow = planWorkflow("  Find failed payments  ");

  expect(workflow.originalPrompt).toBe("Find failed payments");
});

it("generates valid workflow metadata", () => {
  const workflow = planWorkflow("Find failed payments");

  expect(workflow.id).toBeTruthy();
  expect(workflow.title).toBe("Business Operations Workflow");
  expect(workflow.status).toBe("draft");
  expect(Number.isNaN(Date.parse(workflow.createdAt))).toBe(false);
  expect(workflow.updatedAt).toBe(workflow.createdAt);
});
});
