
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/layout/Sidebar";
import "./settings.css";
import "../dashboard.css";
export const instant = false;
export default async function SettingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    "IntentFlow User";

  const createdAt = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en-IN", {
        dateStyle: "long",
        timeZone: "Asia/Kolkata",
      })
    : "Not available";

  return (
    <div className="dashboard">
      <Sidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <p className="breadcrumb">Workspace / Settings</p>
        </header>

        <div className="dashboard-content">
          <section className="settings-heading">
            <h1>Settings</h1>
            <p>Manage your account and preferences.</p>
          </section>

          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>Account information</h2>
              <p>Your registered account details.</p>
            </div>

            <div className="settings-profile">
              <div className="settings-avatar">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <div>
                <h3>{displayName}</h3>
                <p>{user.email}</p>
              </div>
            </div>

            <div className="settings-details">
              <div className="settings-detail">
                <span>Full name</span>
                <strong>{displayName}</strong>
              </div>

              <div className="settings-detail">
                <span>Email address</span>
                <strong>{user.email ?? "Not available"}</strong>
              </div>

              <div className="settings-detail">
                <span>Account created</span>
                <strong>{createdAt}</strong>
              </div>

              <div className="settings-detail">
                <span>Authentication provider</span>
                <strong>
                  {user.app_metadata?.provider ?? "Email"}
                </strong>
              </div>
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-heading">
              <h2>Application</h2>
              <p>Information about your workspace.</p>
            </div>

            <div className="settings-detail">
              <span>Application name</span>
              <strong>IntentFlow AI</strong>
            </div>

            <div className="settings-detail">
              <span>Platform</span>
              <strong>AI-powered workflow automation</strong>
            </div>
          </section>

          <section className="settings-section settings-danger">
            <div className="settings-section-heading">
              <h2>Sign out</h2>
              <p>Sign out of your current IntentFlow AI account.</p>
            </div>

            <form action="/auth/signout" method="post">
              <button type="submit" className="settings-signout-button">
                Sign out
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
