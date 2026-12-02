
"use client";

import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import { planWorkflow } from "@/features/execution/workflow-planner";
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

  const handleSubmit = () => {
    try {
      const plannedWorkflow = planWorkflow(command);
      setWorkflow(plannedWorkflow);
      setError("");
    } catch (error) {
      setWorkflow(null);
      setError(error instanceof Error ? error.message : "Unable to generate workflow.");
    }
  };

  const handleExampleClick = (example: string) => {
    setCommand(example);
    setWorkflow(null);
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
                    </div>
                    <span className="action-state">{action.status}</span>
                  </article>
                ))}
              </div>

              <p className="workflow-disclaimer">
                This is a proposed plan. No business operations have been executed.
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
