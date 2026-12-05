
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/layout/Sidebar";
import "./reports.css";
import "../dashboard.css";

export const instant = false;

type ReportPageProps = {
  searchParams: Promise<{
    startDate?: string;
    endDate?: string;
  }>;
};

function getToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

export default async function ReportsPage({
  searchParams,
}: ReportPageProps) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const params = await searchParams;
  const today = getToday();

  const startDate = params.startDate ?? today;
  const endDate = params.endDate ?? today;

  const validDate = /^\d{4}-\d{2}-\d{2}$/;

  if (
    !validDate.test(startDate) ||
    !validDate.test(endDate) ||
    startDate > endDate
  ) {
    redirect("/reports");
  }

  const nextDate = new Date(`${endDate}T00:00:00Z`);
  nextDate.setUTCDate(nextDate.getUTCDate() + 1);

  const nextDay = nextDate.toISOString().slice(0, 10);

  const [ordersResult, paymentsResult] = await Promise.all([
    supabase
      .from("orders")
      .select("id, status, created_at")
      .gte("created_at", `${startDate}T00:00:00+05:30`)
      .lt("created_at", `${nextDay}T00:00:00+05:30`),

    supabase
      .from("failed_payments")
      .select("id")
      .gte("created_at", `${startDate}T00:00:00+05:30`)
      .lt("created_at", `${nextDay}T00:00:00+05:30`),
  ]);

  const hasError = ordersResult.error || paymentsResult.error;

  const orders = ordersResult.data ?? [];
  const failedPayments = paymentsResult.data ?? [];

  const countStatus = (status: string) =>
    orders.filter((order) => order.status === status).length;

  const statusGroups = [
    { label: "Pending", value: countStatus("pending") },
    { label: "Confirmed", value: countStatus("confirmed") },
    { label: "Packed", value: countStatus("packed") },
    { label: "Out for delivery", value: countStatus("out_for_delivery") },
    { label: "Delivered", value: countStatus("delivered") },
    { label: "Cancelled", value: countStatus("cancelled") },
  ];

  const summary = [
    { label: "Total orders", value: orders.length },
    { label: "Delivered orders", value: countStatus("delivered") },
    { label: "Pending orders", value: countStatus("pending") },
    { label: "Failed payments", value: failedPayments.length },
  ];

  return (
    <div className="dashboard">
      <Sidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <p className="breadcrumb">Workspace / Reports</p>
        </header>

        <div className="dashboard-content">
          <section className="reports-heading">
            <h1>Business Reports</h1>
            <p>Monitor orders and payment activity.</p>
          </section>

          <form className="reports-filter" method="GET">
            <label>
              Start date
              <input
                type="date"
                name="startDate"
                defaultValue={startDate}
                required
              />
            </label>

            <label>
              End date
              <input
                type="date"
                name="endDate"
                defaultValue={endDate}
                min={startDate}
                required
              />
            </label>

            <button type="submit">Generate report</button>
          </form>

          {hasError ? (
            <p className="reports-error">
              Unable to load report data. Please try again.
            </p>
          ) : (
            <>
              <section className="reports-summary">
                {summary.map((item) => (
                  <article className="report-card" key={item.label}>
                    <p>{item.label}</p>
                    <h2>{item.value}</h2>
                  </article>
                ))}
              </section>

              <section className="reports-status-section">
                <h2>Order status breakdown</h2>

                <div className="reports-status-list">
                  {statusGroups.map((item) => (
                    <div className="reports-status-row" key={item.label}>
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                  ))}
                </div>
              </section>

              <p className="reports-period">
                Report period: {startDate} to {endDate}
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
