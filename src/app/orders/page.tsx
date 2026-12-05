
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OrdersClient from "./OrdersClient";

export const instant = false;

export default async function OrdersPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return <OrdersClient />;
}
