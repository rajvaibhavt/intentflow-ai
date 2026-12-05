
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "./DashboardClient";

export const instant = false;

async function AuthenticatedDashboard() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return <DashboardClient />;
}

export default function Home() {
  return (
    <Suspense fallback={<div>Loading workspace...</div>}>
      <AuthenticatedDashboard />
    </Suspense>
  );
}
