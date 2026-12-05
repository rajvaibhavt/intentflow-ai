
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "./DashboardClient";

export const instant = false;

export type OverviewStats = {
  totalWorkflows: number;
  approvedWorkflows: number;
  recentActivity: string | null;
};

async function AuthenticatedDashboard() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const [
    totalResult,
    approvedResult,
    recentResult,
  ] = await Promise.all([
    supabase
      .from("workflow_approvals")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),

    supabase
      .from("workflow_approvals")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "approved"),

    supabase
      .from("workflow_approvals")
      .select("created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (totalResult.error || approvedResult.error || recentResult.error) {
    console.error("Dashboard statistics error:", {
      total: totalResult.error,
      approved: approvedResult.error,
      recent: recentResult.error,
    });
  }

  const overviewStats: OverviewStats = {
    totalWorkflows: totalResult.count ?? 0,
    approvedWorkflows: approvedResult.count ?? 0,
    recentActivity: recentResult.data?.created_at ?? null,
  };

  return <DashboardClient overviewStats={overviewStats} />;
}

export default function Home() {
  return (
    <Suspense fallback={<div>Loading workspace...</div>}>
      <AuthenticatedDashboard />
    </Suspense>
  );
}
