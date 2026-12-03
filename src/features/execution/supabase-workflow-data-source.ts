import { createClient } from "@/lib/supabase/server";
import type { WorkflowDataSource, OrderStatus } from "./workflow-data-source";

function getNextDate(date: string): string {
  const nextDate = new Date(`${date}T00:00:00Z`);
  nextDate.setUTCDate(nextDate.getUTCDate() + 1);
  return nextDate.toISOString().slice(0, 10);
}

export function createSupabaseWorkflowDataSource(): WorkflowDataSource {
  return {
    async findOrders(startDate, endDate) {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("orders")
        .select("id, status, created_at")
        .gte("created_at", `${startDate}T00:00:00Z`)
        .lt("created_at", `${getNextDate(endDate)}T00:00:00Z`);

      if (error) {
  console.error("Supabase findOrders failed:", error.code, error.message);
  throw new Error("Could not fetch orders.");
}

      return data.map((order) => ({
        id: order.id,
        status: order.status as OrderStatus,
        createdAt: order.created_at,
      }));
    },

    async filterOrders(startDate, endDate, statuses) {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("orders")
        .select("id, status, created_at")
             .gte("created_at", `${startDate}T00:00:00+05:30`)
        .lt("created_at", `${getNextDate(endDate)}T00:00:00+05:30`)
        .in("status", statuses);

      if (error) {
  console.error("Supabase filterOrders failed:", error.code, error.message);
  throw new Error("Could not filter orders.");
}

      return data.map((order) => ({
        id: order.id,
        status: order.status as OrderStatus,
        createdAt: order.created_at,
      }));
    },

    async findFailedPayments(date) {
      const supabase = await createClient();
      let query = supabase
        .from("failed_payments")
        .select("id, order_id, created_at, failure_reason");

      if (date) {
        query = query
          .gte("created_at", `${date}T00:00:00Z`)
          .lt("created_at", `${getNextDate(date)}T00:00:00Z`);
      }

      const { data, error } = await query;

      if (error) throw new Error("Could not fetch failed payments.");

      return data.map((payment) => ({
        id: payment.id,
        orderId: payment.order_id,
        createdAt: payment.created_at,
        failureReason: payment.failure_reason,
      }));
    },

    async updateOrderStatus(orderId, status) {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", orderId)
        .select("id, status")
        .single();

      if (error) throw new Error("Could not update order status.");

      return {
        orderId: data.id,
        status: data.status as OrderStatus,
      };
    },
  };
}