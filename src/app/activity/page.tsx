
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/layout/Sidebar";
import "./activity.css";
import "../dashboard.css";

type WorkflowRecord = {
  id: string;
  status: string;
  created_at: string;
  approved_at: string | null;
  workflow: {
    title?: string;
    originalPrompt?: string;
  };
};

export const instant = false;

export default async function ActivityPage() {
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

  return (
    <div className="dashboard">
      <Sidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <p className="breadcrumb">Workspace / Activity History</p>
        </header>

        <div className="dashboard-content">
          <section className="activity-heading">
            <h1>Activity History</h1>
            <p>Track workflow approvals and decisions.</p>
          </section>

          {error ? (
            <p className="activity-empty">
              Unable to load activity history.
            </p>
          ) : records.length === 0 ? (
            <p className="activity-empty">
              No workflow activity found yet.
            </p>
          ) : (
            <section className="activity-list">
              {records.map((record) => (
                <article className="activity-card" key={record.id}>
                  <div className="activity-card-top">
                    <div>
                      <h2>
                        {record.workflow?.title ??
                          "Business Operations Workflow"}
                      </h2>
                      <p>
                        {record.workflow?.originalPrompt ??
                          "Workflow request"}
                      </p>
                    </div>

                    <span
                      className={`activity-status activity-status-${record.status}`}
                    >
                      {record.status}
                    </span>
                  </div>

                  <div className="activity-meta">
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
                        Approved:{" "}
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
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
