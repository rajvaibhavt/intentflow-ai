
import type { WorkflowAction } from "@/lib/validation/workflow";

export type OrderStatus = Extract<
  WorkflowAction,
  { type: "update_order_status" }
>["parameters"]["status"];

export type OrderRecord = {
  id: string;
  status: OrderStatus;
  createdAt: string;
};

export type FailedPaymentRecord = {
  id: string;
  orderId: string;
  createdAt: string;
  failureReason: string;
};

export type ReportType = "orders" | "payments" | "operations";

export type ReportData = {
  orders: OrderRecord[];
  failedPayments: FailedPaymentRecord[];
};

export interface WorkflowDataSource {
  findOrders(
    startDate: string,
    endDate: string,
  ): Promise<OrderRecord[]>;

  filterOrders(
    startDate: string,
    endDate: string,
    statuses: OrderStatus[],
  ): Promise<OrderRecord[]>;

  findFailedPayments(
    date?: string,
  ): Promise<FailedPaymentRecord[]>;

  getReportData(
    reportType: ReportType,
    startDate?: string,
    endDate?: string,
  ): Promise<ReportData>;

  updateOrderStatus(
    orderId: string,
    status: OrderStatus,
  ): Promise<{
    orderId: string;
    status: OrderStatus;
  }>;
}
