
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/layout/Sidebar";
import "./workflows.css";
import "../dashboard.css";
export const instant = false;
type WorkflowRecord = {
  id: string;
  status: string;
  created_at: string;
  approved_at: string | null;
  workflow: {
    title?: string;
    originalPrompt?: string;
  } | null;
};


export default async function WorkflowsPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("workflow_approvals")
    .select("id, status, workflow, created_at, approved_at")
    .order("created_at", { ascending: false });

  const records = (data ?? []) as WorkflowRecord[];

  const pendingCount = records.filter(
    (record) => record.status === "pending"
  ).length;

  const approvedCount = records.filter(
    (record) => record.status === "approved"
  ).length;

  const rejectedCount = records.filter(
    (record) => record.status === "rejected"
  ).length;

  return (
    <div className="dashboard">
      <Sidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <p className="breadcrumb">Workspace / AI Workflows</p>
        </header>

        <div className="dashboard-content">
          <section className="workflows-heading">
            <div>
              <h1>AI Workflows</h1>
              <p>
                Monitor workflows and manage their approval status.
              </p>
            </div>
          </section>

          <section className="workflows-stats">
            <article className="workflows-stat-card">
              <span>Total workflows</span>
              <strong>{records.length}</strong>
            </article>

            <article className="workflows-stat-card">
              <span>Pending approval</span>
              <strong>{pendingCount}</strong>
            </article>

            <article className="workflows-stat-card">
              <span>Approved</span>
              <strong>{approvedCount}</strong>
            </article>

            <article className="workflows-stat-card">
              <span>Rejected</span>
              <strong>{rejectedCount}</strong>
            </article>
          </section>

          <section className="workflows-section">
            <div className="workflows-section-heading">
              <h2>Workflow overview</h2>
              <span>{records.length} records</span>
            </div>

            {error ? (
              <p className="workflows-empty">
                Unable to load workflows. Please try again.
              </p>
            ) : records.length === 0 ? (
              <div className="workflows-empty">
                <h3>No workflows found</h3>
                <p>
                  Workflows requiring approval will appear here when created.
                </p>
              </div>
            ) : (
              <div className="workflows-list">
                {records.map((record) => (
                  <article className="workflow-card" key={record.id}>
                    <div className="workflow-card-top">
                      <div className="workflow-card-info">
                        <h3>
                          {record.workflow?.title ??
                            "Business Operations Workflow"}
                        </h3>

                        <p>
                          {record.workflow?.originalPrompt ??
                            "No original prompt available."}
                        </p>
                      </div>

                      <span
                        className={`workflow-status workflow-status-${record.status}`}
                      >
                        {record.status}
                      </span>
                    </div>

                    <div className="workflow-card-footer">
                      <span>
                        Created:{" "}
                        {new Date(record.created_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                          timeZone: "Asia/Kolkata",
                        })}
                      </span>

                      {record.approved_at && (
                        <span>
                          Decision:{" "}
                          {new Date(record.approved_at).toLocaleString(
                            "en-IN",
                            {
                              dateStyle: "medium",
                              timeStyle: "short",
                              timeZone: "Asia/Kolkata",
                            }
                          )}
                        </span>
                      )}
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
