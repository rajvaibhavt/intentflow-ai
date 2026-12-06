
import { z } from "zod";

const OrderStatusSchema = z.enum([
  "pending",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
]);

const ActionStatusSchema = z.enum([
  "pending",
  "running",
  "completed",
  "failed",
  "skipped",
]);

const ReportTypeSchema = z.enum([
  "orders",
  "payments",
  "operations",
]);

const WorkflowActionSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().min(1),
    type: z.literal("find_orders"),
    description: z.string().min(1),
    status: ActionStatusSchema,
    requiresApproval: z.boolean(),
    parameters: z.object({
      startDate: z.string().date(),
      endDate: z.string().date(),
    }).strict(),
  }).strict(),

  z.object({
    id: z.string().min(1),
    type: z.literal("filter_orders"),
    description: z.string().min(1),
    status: ActionStatusSchema,
    requiresApproval: z.boolean(),
    parameters: z.object({
      startDate: z.string().date(),
      endDate: z.string().date(),
      statuses: z.array(OrderStatusSchema).min(1),
    }).strict(),
  }).strict(),

  z.object({
    id: z.string().min(1),
    type: z.literal("find_failed_payments"),
    description: z.string().min(1),
    status: ActionStatusSchema,
    requiresApproval: z.boolean(),
    parameters: z.object({
      date: z.string().date().optional(),
    }).strict(),
  }).strict(),

  z.object({
    id: z.string().min(1),
    type: z.literal("generate_report"),
    description: z.string().min(1),
    status: ActionStatusSchema,
    requiresApproval: z.boolean(),
    parameters: z.object({
      title: z.string().min(1),
      format: z.literal("summary"),
      reportType: ReportTypeSchema,
      startDate: z.string().date().optional(),
      endDate: z.string().date().optional(),
    }).strict().refine(
      (parameters) =>
        !parameters.startDate ||
        !parameters.endDate ||
        parameters.startDate <= parameters.endDate,
      {
        message: "Report start date must not be after its end date.",
        path: ["endDate"],
      },
    ),
  }).strict(),

  z.object({
    id: z.string().min(1),
    type: z.literal("update_order_status"),
    description: z.string().min(1),
    status: ActionStatusSchema,
    requiresApproval: z.boolean(),
    parameters: z.object({
      orderId: z.string().min(1),
      status: OrderStatusSchema,
    }).strict(),
  }).strict(),
]);

export const WorkflowSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  originalPrompt: z.string().min(1),
  status: z.enum([
    "draft",
    "pending_approval",
    "approved",
    "running",
    "completed",
    "failed",
    "cancelled",
  ]),
  actions: z.array(WorkflowActionSchema).min(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
}).strict();

export type Workflow = z.infer<typeof WorkflowSchema>;
export type WorkflowAction = z.infer<typeof WorkflowActionSchema>;
export type WorkflowActionType = WorkflowAction["type"];
export type WorkflowStatus = Workflow["status"];
export type ActionStatus = WorkflowAction["status"];
export type ReportType = z.infer<typeof ReportTypeSchema>;
