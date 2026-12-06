
import { WorkflowSchema, type Workflow } from "@/lib/validation/workflow";

const createId = () => crypto.randomUUID();
const BUSINESS_TIMEZONE = "Asia/Kolkata";

type FilterOrderAction = Extract<
  Workflow["actions"][number],
  { type: "filter_orders" }
>;

type OrderStatus = FilterOrderAction["parameters"]["statuses"][number];

const orderStatusKeywords = [
  { keywords: ["pending"], status: "pending" },
  { keywords: ["confirmed"], status: "confirmed" },
  { keywords: ["packed"], status: "packed" },
  { keywords: ["out for delivery", "in transit"], status: "out_for_delivery" },
  { keywords: ["delivered"], status: "delivered" },
  { keywords: ["cancelled", "canceled"], status: "cancelled" },
] as const;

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
  const result = new Date(Date.UTC(year, month - 1, day + days));

  return result.toISOString().slice(0, 10);
}

function getDateRange(prompt: string): {
  startDate: string;
  endDate: string;
} {
  const today = getBusinessDate(new Date());

  if (prompt.includes("yesterday")) {
    const yesterday = addDays(today, -1);
    return { startDate: yesterday, endDate: yesterday };
  }

  if (prompt.includes("last 7 days") || prompt.includes("past 7 days")) {
    return { startDate: addDays(today, -6), endDate: today };
  }

  if (prompt.includes("this week")) {
    const [year, month, day] = today.split("-").map(Number);
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    const daysSinceMonday = (weekday + 6) % 7;

    return {
      startDate: addDays(today, -daysSinceMonday),
      endDate: today,
    };
  }

  const explicitRange = prompt.match(
    /(?:from\s+)?(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})\s+(?:to|through|until)\s+(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})/i
  );

  const months: Record<string, string> = {
    january: "01",
    february: "02",
    march: "03",
    april: "04",
    may: "05",
    june: "06",
    july: "07",
    august: "08",
    september: "09",
    october: "10",
    november: "11",
    december: "12",
  };

const monthFirstRange = prompt.match(
  /(?:between\s+)?(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2}),?\s+(\d{4})\s+(?:and|to|through|until)\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2}),?\s+(\d{4})/i
);

if (monthFirstRange) {
  const [, startMonth, startDay, startYear, endMonth, endDay, endYear] =
    monthFirstRange;

  const startDate = `${startYear}-${months[startMonth.toLowerCase()]}-${startDay.padStart(2, "0")}`;
  const endDate = `${endYear}-${months[endMonth.toLowerCase()]}-${endDay.padStart(2, "0")}`;

  return { startDate, endDate };
}

  if (explicitRange) {
    const [, startDay, startMonth, startYear, endDay, endMonth, endYear] =
      explicitRange;

    const startDate = `${startYear}-${months[startMonth.toLowerCase()]}-${startDay.padStart(2, "0")}`;
    const endDate = `${endYear}-${months[endMonth.toLowerCase()]}-${endDay.padStart(2, "0")}`;

    const isValidDate = (value: string) => {
      const [year, month, day] = value.split("-").map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));

      return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
      );
    };

    if (
      !isValidDate(startDate) ||
      !isValidDate(endDate) ||
      startDate > endDate
    ) {
      throw new Error("Please provide a valid date range.");
    }

    return { startDate, endDate };
  }

  const explicitDate = prompt.match(
    /(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})/i
  );

  if (explicitDate) {
    const [, day, month, year] = explicitDate;
    const date = `${year}-${months[month.toLowerCase()]}-${day.padStart(2, "0")}`;

    const [dateYear, dateMonth, dateDay] = date.split("-").map(Number);
    const parsedDate = new Date(
      Date.UTC(dateYear, dateMonth - 1, dateDay)
    );

    if (
      parsedDate.getUTCFullYear() !== dateYear ||
      parsedDate.getUTCMonth() !== dateMonth - 1 ||
      parsedDate.getUTCDate() !== dateDay
    ) {
      throw new Error("Please provide a valid date.");
    }

    return { startDate: date, endDate: date };
  }

  return { startDate: today, endDate: today };
}

export function planWorkflow(prompt: string): Workflow {
  const normalizedPrompt = prompt.trim().toLowerCase();

  if (!normalizedPrompt) {
    throw new Error("Please enter a workflow request.");
  }

  const actions: Workflow["actions"] = [];
 const updateMatch = normalizedPrompt.match(
  /update order ([0-9a-f-]+) to ([a-z ]+)/i,
);

if (updateMatch) {
  const orderId = updateMatch[1];
  const requestedStatus = orderStatusKeywords.find(({ keywords }) =>
    keywords.some((keyword) => updateMatch[2].includes(keyword)),
  );

  if (requestedStatus) {
    actions.push({
      id: createId(),
      type: "update_order_status",
      description: `Update order status to ${requestedStatus.status}.`,
      status: "pending",
      requiresApproval: true,
      parameters: {
        orderId,
        status: requestedStatus.status,
      },
    });
  }
}
  const requestsOrders =
    normalizedPrompt.includes("order") ||
    normalizedPrompt.includes("undelivered") ||
    normalizedPrompt.includes("not delivered");

  if ( requestsOrders && !updateMatch ) {
    const dateRange = getDateRange(normalizedPrompt);

    actions.push({
      id: createId(),
      type: "find_orders",
      description: "Find orders within the requested date range.",
      status: "pending",
      requiresApproval: false,
      parameters: dateRange,
    });

    let statuses: OrderStatus[] = [];

    if (
      normalizedPrompt.includes("undelivered") ||
      normalizedPrompt.includes("not delivered")
    ) {
      statuses = ["pending", "confirmed", "packed", "out_for_delivery"];
    } else {
      statuses = orderStatusKeywords
        .filter(({ keywords }) =>
          keywords.some((keyword) => normalizedPrompt.includes(keyword))
        )
        .map(({ status }) => status);
    }

    if (statuses.length > 0) {
      actions.push({
        id: createId(),
        type: "filter_orders",
        description: "Filter orders by the requested status.",
        status: "pending",
        requiresApproval: false,
        parameters: {
           startDate: dateRange.startDate,
  endDate: dateRange.endDate,
          statuses: [...new Set(statuses)],
        },
      });
    }
  }

  if (
    normalizedPrompt.includes("failed payment") ||
    normalizedPrompt.includes("payment failure") ||
    normalizedPrompt.includes("payment failures")
  ) {
    actions.push({
      id: createId(),
      type: "find_failed_payments",
      description: "Find failed payment transactions.",
      status: "pending",
      requiresApproval: false,
      parameters: {},
    });
  }

 
if (normalizedPrompt.includes("report")) {
  const reportType = normalizedPrompt.includes("payment")
    ? "payments"
    : normalizedPrompt.includes("order")
      ? "orders"
      : "operations";

  const dateRange = getDateRange(normalizedPrompt);

  actions.push({
    id: createId(),
    type: "generate_report",
    description: `Generate a ${reportType} report.`,
    status: "pending",
    requiresApproval: false,
    parameters: {
      title: `${reportType.charAt(0).toUpperCase()}${reportType.slice(1)} Report`,
      format: "summary",
      reportType,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
    },
  });
}


  if (actions.length === 0) {
    throw new Error(
      "I couldn't identify a supported workflow. Try one of the example requests."
    );
  }

  const now = new Date().toISOString();

  return WorkflowSchema.parse({
    id: createId(),
    title: "Business Operations Workflow",
    originalPrompt: prompt.trim(),
    status: "draft",
    actions,
    createdAt: now,
    updatedAt: now,
  });
}
