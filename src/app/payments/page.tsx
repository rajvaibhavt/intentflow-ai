
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/layout/Sidebar";
import "./payments.css";
import "../dashboard.css";

type FailedPayment = {
  id: string;
  order_id: string;
  created_at: string;
  failure_reason: string;
};

export const instant = false;

export default async function PaymentsPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("failed_payments")
    .select("id, order_id, created_at, failure_reason")
    .order("created_at", { ascending: false });

  const payments = (data ?? []) as FailedPayment[];

  return (
    <div className="dashboard">
      <Sidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <p className="breadcrumb">Workspace / Payments</p>
        </header>

        <div className="dashboard-content">
          <section className="payments-heading">
            <h1>Payments</h1>
            <p>Monitor failed payment transactions.</p>
          </section>

          <section className="payments-summary">
            <div className="payments-summary-card">
              <span>Total failed payments</span>
              <h2>{payments.length}</h2>
            </div>
          </section>

          <section className="payments-list-section">
            <div className="payments-list-heading">
              <h2>Failed transactions</h2>
              <span>{payments.length} records</span>
            </div>

            {error ? (
              <p className="payments-empty">
                Unable to load payment records.
              </p>
            ) : payments.length === 0 ? (
              <p className="payments-empty">
                No failed payments found.
              </p>
            ) : (
              <div className="payments-list">
                {payments.map((payment) => (
                  <article className="payment-card" key={payment.id}>
                    <div className="payment-card-top">
                      <div>
                        <h3>Order #{payment.order_id.slice(0, 8)}</h3>
                        <p>{payment.failure_reason}</p>
                      </div>

                      <span className="payment-status">
                        Failed
                      </span>
                    </div>

                    <div className="payment-meta">
                      <span>
                        Transaction ID: {payment.id}
                      </span>

                      <span>
                        {new Date(payment.created_at).toLocaleString(
                          "en-IN",
                          {
                            dateStyle: "medium",
                            timeStyle: "short",
                            timeZone: "Asia/Kolkata",
                          }
                        )}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
