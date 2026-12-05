
"use client";

import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import type { Workflow } from "@/lib/validation/workflow";
import {
  ArrowUpRight,
  Clock3,
  Workflow as WorkflowIcon,
  ShieldCheck,
} from "lucide-react";
import "./dashboard.css";

const examples = [
  "Find today's undelivered orders and prepare a report",
  "Identify failed payments",
  "Generate this week's sales report",
];

type OverviewStats = {
  totalWorkflows: number;
  approvedWorkflows: number;
  recentActivity: string | null;
};

type DashboardClientProps = {
  overviewStats: OverviewStats;
};

type ActionResult = {
  actionId: string;
  status: string;
  error?: string;
  result?: unknown;
};

type ActionResultViewProps = {
  result: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function formatLabel(value: string): string {
  return value
    .replace(/([A-Z])/g, " $1")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  return JSON.stringify(value);
}

function ActionResultView({ result }: ActionResultViewProps) {
  if (Array.isArray(result)) {
    if (result.length === 0) {
      return (
        <div className="action-result-empty">
          No matching records found.
        </div>
      );
    }

    return (
      <div className="action-result-list">
        <div className="action-result-summary">
          {result.length} {result.length === 1 ? "record" : "records"} found
        </div>

        {result.map((item, index) => (
          <article className="action-result-card" key={index}>
            {isRecord(item) ? (
              Object.entries(item).map(([key, value]) => (
                <div className="action-result-field" key={key}>
                  <span>{formatLabel(key)}</span>
                  <strong>{formatValue(value)}</strong>
                </div>
              ))
            ) : (
              <strong>{formatValue(item)}</strong>
            )}
          </article>
        ))}
      </div>
    );
  }

  if (isRecord(result)) {
    return (
      <div className="action-result-card action-result-object">
        {Object.entries(result).map(([key, value]) => (
          <div className="action-result-field" key={key}>
            <span>{formatLabel(key)}</span>
            <strong>{formatValue(value)}</strong>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="action-result-card">
      {formatValue(result)}
    </div>
  );
}

export default function Home({
  overviewStats,
}: DashboardClientProps) {
  const [command, setCommand] = useState("");
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [error, setError] = useState("");
  const [results, setResults] = useState<ActionResult[]>([]);
  const [approvalId, setApprovalId] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);

  const recentActivityLabel = overviewStats.recentActivity
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(overviewStats.recentActivity))
    : "—";

  const overviewItems = [
    {
      label: "Total workflows",
      value: String(overviewStats.totalWorkflows),
      description: "Approval-tracked workflows",
      icon: WorkflowIcon,
    },
    {
      label: "Recent activity",
      value: recentActivityLabel,
      description: overviewStats.recentActivity
        ? "Latest workflow created"
        : "No activity yet",
      icon: Clock3,
    },
    {
      label: "Completed workflows",
      value: String(overviewStats.approvedWorkflows),
      description: "Approved workflows",
      icon: ArrowUpRight,
    },
  ];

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
            <p>
              Manage your business operations through natural language.
            </p>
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

            {error && (
              <p className="workflow-error" role="alert">
                {error}
              </p>
            )}

            <div className="command-footer">
              <div className="review-note">
                <ShieldCheck size={15} />
                <span>Actions are reviewed before execution.</span>
              </div>

              <button
                className="generate-button"
                disabled={!command.trim()}
                onClick={handleSubmit}
                type="button"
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

                <span className="workflow-status">
                  {workflow.status}
                </span>
              </div>

              <p className="workflow-prompt">
                {workflow.originalPrompt}
              </p>

              <div className="workflow-actions">
                {workflow.actions.map((action, index) => {
                  const actionResult = results.find(
                    (result) => result.actionId === action.id,
                  );

                  return (
                    <article
                      className="workflow-action"
                      key={action.id}
                    >
                      <span className="action-number">
                        {index + 1}
                      </span>

                      <div className="action-details">
                        <h3>{action.description}</h3>

                        <p>{formatLabel(action.type)}</p>

                        <span
                          className={`action-state ${
                            actionResult?.status === "failed"
                              ? "action-state-failed"
                              : actionResult?.status === "completed"
                                ? "action-state-completed"
                                : ""
                          }`}
                        >
                          {actionResult?.status ??
                            (action.requiresApproval
                              ? "Requires approval"
                              : action.status)}
                        </span>

                        {actionResult?.error && (
                          <div className="action-result-error">
                            {actionResult.error}
                          </div>
                        )}

                        {actionResult?.result !== undefined && (
                          <ActionResultView
                            result={actionResult.result}
                          />
                        )}
                      </div>
                    </article>
                  );
                })}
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
                    className="generate-button reject-workflow-button"
                    type="button"
                    onClick={handleReject}
                  >
                    Reject workflow
                  </button>
                </div>
              )}

              {rejected && (
                <p className="workflow-rejected" role="status">
                  Workflow rejected. Pending changes were not applied.
                </p>
              )}

              <p className="workflow-disclaimer">
                Read-only actions may run immediately. Changes to
                business data require approval.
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
                  <article
                    className="overview-card"
                    key={item.label}
                  >
                    <div className="overview-card-heading">
                      <h3>{item.label}</h3>
                      <Icon size={19} />
                    </div>

                    <p className="overview-value">
                      {item.value}
                    </p>

                    <p className="overview-description">
                      {item.description}
                    </p>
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
