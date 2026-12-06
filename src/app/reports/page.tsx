
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/layout/Sidebar";
import "./reports.css";
import "../dashboard.css";
import ReportDeleteButton from "./ReportDeleteButton";
export const instant = false;

type ReportPageProps = {
  searchParams: Promise<{
    startDate?: string;
    endDate?: string;
    reportId?: string;
  }>;
};

type SavedReport = {
  id: string;
  title: string;
  report_type: string;
  start_date: string | null;
  end_date: string | null;
  report_data: unknown;
  created_at: string;
};

function getToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

function getNextDate(date: string) {
  const nextDate = new Date(`${date}T00:00:00Z`);
  nextDate.setUTCDate(nextDate.getUTCDate() + 1);
  return nextDate.toISOString().slice(0, 10);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(`${date}T00:00:00+05:30`));
}

function formatGeneratedAt() {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

function formatReportType(type: string) {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

function formatCreatedAt(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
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
  const selectedReportId = params.reportId;

  const validDate = /^\d{4}-\d{2}-\d{2}$/;

  if (
    !validDate.test(startDate) ||
    !validDate.test(endDate) ||
    startDate > endDate
  ) {
    redirect("/reports");
  }

  const nextDay = getNextDate(endDate);

  const [ordersResult, paymentsResult, savedReportsResult] =
    await Promise.all([
      supabase
        .from("orders")
        .select("id, status, created_at")
        .gte("created_at", `${startDate}T00:00:00+05:30`)
        .lt("created_at", `${nextDay}T00:00:00+05:30`),

      supabase
        .from("failed_payments")
        .select("id, failure_reason")
        .gte("created_at", `${startDate}T00:00:00+05:30`)
        .lt("created_at", `${nextDay}T00:00:00+05:30`),

      supabase
        .from("generated_reports")
        .select(
          "id, title, report_type, start_date, end_date, report_data, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const hasError = ordersResult.error || paymentsResult.error;

  const orders = ordersResult.data ?? [];
  const failedPayments = paymentsResult.data ?? [];
  const savedReports = (savedReportsResult.data ?? []) as SavedReport[];

  let selectedReport: SavedReport | null = null;

  if (selectedReportId) {
    const { data } = await supabase
      .from("generated_reports")
      .select(
        "id, title, report_type, start_date, end_date, report_data, created_at",
      )
      .eq("id", selectedReportId)
      .maybeSingle();

    if (data) {
      selectedReport = data as SavedReport;
    }
  }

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

  const failureGroups = Object.entries(
    failedPayments.reduce<Record<string, number>>((counts, payment) => {
      const reason = payment.failure_reason?.trim() || "Unknown reason";
      counts[reason] = (counts[reason] ?? 0) + 1;
      return counts;
    }, {}),
  ).map(([label, value]) => ({ label, value }));

  const summary = [
    {
      label: "Total orders",
      value: orders.length,
      description: "Orders in selected period",
      accent: "purple",
    },
    {
      label: "Delivered orders",
      value: countStatus("delivered"),
      description: "Successfully delivered",
      accent: "green",
    },
    {
      label: "Pending orders",
      value: countStatus("pending"),
      description: "Awaiting processing",
      accent: "orange",
    },
    {
      label: "Failed payments",
      value: failedPayments.length,
      description: "Payment failures recorded",
      accent: "red",
    },
  ];

  const generatedAt = formatGeneratedAt();

  return (
    <div className="dashboard">
      <Sidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <p className="breadcrumb">Workspace / Reports</p>
        </header>

        <div className="dashboard-content">
          <section className="reports-heading">
            <div>
              <span className="reports-eyebrow">BUSINESS ANALYTICS</span>
              <h1>Business Reports</h1>
              <p>
                Track order performance and payment activity across your
                business.
              </p>
            </div>
          </section>

          {/* Saved report history */}
          <section className="reports-status-section">
            <div className="reports-section-heading">
              <div>
                <h2>Report history</h2>
                <p>Access reports you have generated and saved previously.</p>
              </div>

              <span className="reports-total-badge">
                {savedReports.length} saved
              </span>
            </div>

            {savedReportsResult.error ? (
              <div className="reports-error" role="alert">
                <h3>Unable to load report history</h3>
                <p>Please refresh the page and try again.</p>
              </div>
            ) : savedReports.length === 0 ? (
              <div className="reports-empty">
                <h3>No saved reports yet</h3>
                <p>
                  Reports generated through your AI workflows will appear
                  here once they have been saved.
                </p>
              </div>
            ) : (
              <div className="reports-status-list">
                {savedReports.map((report) => (
                  <div className="reports-history-item" key={report.id}>
                    <div>
                      <strong>{report.title}</strong>
                      <p>
                        {formatReportType(report.report_type)}
                        {" · "}
                        {report.start_date && report.end_date
                          ? `${formatDate(report.start_date)} – ${formatDate(report.end_date)}`
                          : "Date range not specified"}
                      </p>
                      <span>{formatCreatedAt(report.created_at)}</span>
                    </div>
<div className="reports-history-actions">
  <Link
    href={`/reports?reportId=${encodeURIComponent(report.id)}`}
    className="reports-history-link"
  >
    View report
  </Link>

  <a
    href={`/api/reports/${report.id}/export`}
    className="reports-export-link"
  >
    Export CSV
  </a>

  <ReportDeleteButton reportId={report.id} />
</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Selected saved report */}
          {selectedReport && (
            <section className="reports-status-section">
              <div className="reports-section-heading">
                <div>
                  <h2>{selectedReport.title}</h2>
                  <p>
                    Saved {formatCreatedAt(selectedReport.created_at)}
                  </p>
                </div>

                <Link href="/reports" className="reports-history-link">
                  Close report
                </Link>
              </div>

              <div className="reports-saved-detail">
                <p>
                  <strong>Report type:</strong>{" "}
                  {formatReportType(selectedReport.report_type)}
                </p>

                <p>
                  <strong>Report period:</strong>{" "}
                  {selectedReport.start_date && selectedReport.end_date
                    ? `${formatDate(selectedReport.start_date)} – ${formatDate(selectedReport.end_date)}`
                    : "Not specified"}
                </p>

                <h3>Saved report data</h3>
                <pre>
                  {JSON.stringify(selectedReport.report_data, null, 2)}
                </pre>
              </div>
            </section>
          )}

          {selectedReportId && !selectedReport && (
            <div className="reports-error" role="alert">
              <h2>Report not found</h2>
              <p>
                This report may have been deleted or may not be accessible
                to your account.
              </p>
            </div>
          )}

          <form className="reports-filter" method="GET">
            <div className="reports-filter-heading">
              <div>
                <h2>Report period</h2>
                <p>Select a date range to generate your live report.</p>
              </div>
            </div>

            <div className="reports-filter-controls">
              <label>
                Start date
                <input
                  type="date"
                  name="startDate"
                  defaultValue={startDate}
                  max={endDate}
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
                  max={today}
                  required
                />
              </label>

              <button type="submit">Generate report</button>
            </div>
          </form>

          {hasError ? (
            <div className="reports-error" role="alert">
              <h2>Unable to generate report</h2>
              <p>
                We couldn't retrieve your report data. Please try again.
              </p>
            </div>
          ) : (
            <>
              <section className="reports-summary">
                {summary.map((item) => (
                  <article
                    className={`report-card report-card-${item.accent}`}
                    key={item.label}
                  >
                    <div className="report-card-top">
                      <p>{item.label}</p>
                      <span className="report-card-indicator" />
                    </div>

                    <h2>{item.value.toLocaleString("en-IN")}</h2>
                    <span className="report-card-description">
                      {item.description}
                    </span>
                  </article>
                ))}
              </section>

              <section className="reports-status-section">
                <div className="reports-section-heading">
                  <div>
                    <h2>Order status breakdown</h2>
                    <p>
                      Distribution of orders across their current statuses.
                    </p>
                  </div>

                  <span className="reports-total-badge">
                    {orders.length} orders
                  </span>
                </div>

                {orders.length === 0 ? (
                  <div className="reports-empty">
                    <h3>No orders found</h3>
                    <p>
                      There are no orders in the selected date range.
                      Try selecting another period.
                    </p>
                  </div>
                ) : (
                  <div className="reports-status-list">
                    {statusGroups.map((item) => {
                      const percentage = (item.value / orders.length) * 100;

                      return (
                        <div className="reports-status-item" key={item.label}>
                          <div className="reports-status-row">
                            <span>{item.label}</span>
                            <strong>
                              {item.value}
                              <span className="reports-status-percentage">
                                {percentage.toFixed(1)}%
                              </span>
                            </strong>
                          </div>

                          <div
                            className="reports-progress-track"
                            role="progressbar"
                            aria-label={`${item.label} orders`}
                            aria-valuenow={item.value}
                            aria-valuemin={0}
                            aria-valuemax={orders.length}
                          >
                            <div
                              className="reports-progress-fill"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="reports-status-section reports-payments-section">
                <div className="reports-section-heading">
                  <div>
                    <h2>Failed payment breakdown</h2>
                    <p>
                      Recorded payment failures grouped by their reported
                      reason.
                    </p>
                  </div>

                  <span className="reports-total-badge">
                    {failedPayments.length} failures
                  </span>
                </div>

                {failureGroups.length === 0 ? (
                  <div className="reports-empty reports-empty-success">
                    <h3>No failed payments</h3>
                    <p>
                      No failed payment records were found for this period.
                    </p>
                  </div>
                ) : (
                  <div className="reports-status-list">
                    {failureGroups.map((item) => (
                      <div className="reports-status-row" key={item.label}>
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <footer className="reports-footer">
                <div>
                  <span>REPORT PERIOD</span>
                  <strong>
                    {formatDate(startDate)} – {formatDate(endDate)}
                  </strong>
                </div>

                <div>
                  <span>GENERATED AT</span>
                  <strong>{generatedAt}</strong>
                </div>

                <span className="reports-live-label">
                  Live database report
                </span>
              </footer>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
