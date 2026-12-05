
"use client";

import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import type { Workflow } from "@/lib/validation/workflow";
import { ArrowUpRight, Clock3, Workflow as WorkflowIcon, ShieldCheck } from "lucide-react";
import "./dashboard.css";

const examples = [
  "Find today's undelivered orders and prepare a report",
  "Identify failed payments",
  "Generate this week's sales report",
];

const overviewItems = [
  { label: "Total workflows", value: "—", description: "No workflows created yet", icon: WorkflowIcon },
  { label: "Recent activity", value: "—", description: "Activity will appear here", icon: Clock3 },
  { label: "Completed workflows", value: "—", description: "No completed workflows yet", icon: ArrowUpRight },
];

export default function Home() {
  const [command, setCommand] = useState("");
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [error, setError] = useState("");
  const [results, setResults] = useState<
  { actionId: string; status: string; error?: string,result?: unknown }[]
>([]);
const [approvalId, setApprovalId] = useState<string | null>(null);
const [rejected, setRejected] = useState(false);
 const handleSubmit = async () => {
  try {
    const response = await fetch("/api/workflows/execute", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt: command }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? "Unable to execute workflow.");
    }

    setWorkflow(data.workflow);
    setResults(data.results ?? []);
    setApprovalId(data.approvalId ?? null);
    setRejected(false);
    setError("");
  } catch (error) {
    setWorkflow(null);
    setResults([]);
    setApprovalId(null);
     setRejected(false);
    setError(
      error instanceof Error
        ? error.message
        : "Unable to execute workflow.",
    );
  }
};
   
const handleApprove = async () => {
  if (!approvalId) return;

  try {
    const response = await fetch("/api/workflows/approve", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ approvalId }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? "Unable to approve workflow.");
    }

    setResults(data.results ?? []);
    setApprovalId(null);
    setError("");
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "Unable to approve workflow.",
    );
  }
}; 
const handleReject = async () => {
  if (!approvalId) return;

  try {
    const response = await fetch("/api/workflows/reject", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ approvalId }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? "Unable to reject workflow.");
    }

    setApprovalId(null);
    setRejected(true);
    setError("");
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "Unable to reject workflow.",
    );
  }
};
  const handleExampleClick = (example: string) => {
    setCommand(example);
    setWorkflow(null);
    setResults([]);
    setApprovalId(null);
    setRejected(false);
    setError("");
  };

  return (
    <div className="dashboard">
      <Sidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <p className="breadcrumb">Workspace / Overview</p>
          <button className="new-workflow-button" disabled>
            <span>+</span>
            New workflow
          </button>
        </header>

        <div className="dashboard-content">
          <section className="welcome-section">
            <h1>Good morning</h1>
            <p>Manage your business operations through natural language.</p>
          </section>

          <section className="command-section">
            <div className="command-heading">
              <WorkflowIcon size={19} />
              <h2>What would you like to accomplish?</h2>
            </div>

            <textarea
              className="command-input"
              value={command}
              onChange={(event) => {
                setCommand(event.target.value);
                setWorkflow(null);
                setResults([]);
                setApprovalId(null);
                 setRejected(false);
                setError("");
              }}
              placeholder="Describe a task in your own words..."
            />

            <div className="example-section">
              <p>Try an example</p>
              <div className="example-list">
                {examples.map((example) => (
                  <button
                    key={example}
                    className="example-button"
                    onClick={() => handleExampleClick(example)}
                    type="button"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="workflow-error" role="alert">{error}</p>}

            <div className="command-footer">
              <div className="review-note">
                <ShieldCheck size={15} />
                <span>Actions are reviewed before execution.</span>
              </div>

              <button
                className="generate-button"
                disabled={!command.trim()}
                onClick={handleSubmit}
              >
                Generate workflow
                <ArrowUpRight size={16} />
              </button>
            </div>
          </section>

          {workflow && (
            <section className="workflow-preview">
              <div className="workflow-preview-header">
                <div>
                  <p className="workflow-eyebrow">WORKFLOW PREVIEW</p>
                  <h2>{workflow.title}</h2>
                </div>
                <span className="workflow-status">{workflow.status}</span>
              </div>

              <p className="workflow-prompt">{workflow.originalPrompt}</p>

              <div className="workflow-actions">
                {workflow.actions.map((action, index) => (
                  <article className="workflow-action" key={action.id}>
                    <span className="action-number">{index + 1}</span>
                    <div className="action-details">
                      <h3>{action.description}</h3>
                      <p>{action.type.replaceAll("_", " ")}</p>
                    
                    <span className="action-state">
  {results.find((result) => result.actionId === action.id)?.status ??
    <span className="action-state">
  {results.find((result) => result.actionId === action.id)?.status ??
    action.requiresApproval ? "Requires approval" : action.status}
</span>}
</span>
{results.find((result) => result.actionId === action.id)?.result !==
  undefined && (
  <pre className="action-result">
    {JSON.stringify(
      results.find((result) => result.actionId === action.id)?.result,
      null,
      2,
    )}
  </pre>
)}
</div>
                  </article>
                ))}
              </div>
          {approvalId && (
  <div className="approval-actions">
    <button
      className="generate-button"
      type="button"
      onClick={handleApprove}
    >
      Approve workflow
    </button>

    <button
      className="generate-button"
      type="button"
      onClick={handleReject}
    >
      Reject workflow
    </button>
  </div>
)}

{rejected && (
  <p role="status">Workflow rejected. Pending changes were not applied.</p>
)}
              <p className="workflow-disclaimer">
                Read-only actions may run immediately. Changes to business data require approval.
              </p>
            </section>
          )}

          <section className="overview-section">
            <div className="section-heading">
              <h2>Workspace overview</h2>
              <span>Getting started</span>
            </div>

            <div className="overview-grid">
              {overviewItems.map((item) => {
                const Icon = item.icon;

                return (
                  <article className="overview-card" key={item.label}>
                    <div className="overview-card-heading">
                      <h3>{item.label}</h3>
                      <Icon size={19} />
                    </div>
                    <p className="overview-value">{item.value}</p>
                    <p className="overview-description">{item.description}</p>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
