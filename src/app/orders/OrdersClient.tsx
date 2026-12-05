
"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import { createClient } from "@/lib/supabase/client";
import { ShoppingBag } from "lucide-react";
import "./orders.css";
import "../dashboard.css";
type Order = {
  id: string;
  status: string;
  created_at: string;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOrders() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("orders")
        .select("id, status, created_at")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to fetch orders:", error);
        setError("Unable to load orders. Please try again.");
      } else {
        setOrders(data ?? []);
      }

      setLoading(false);
    }

    fetchOrders();
  }, []);

  return (
    <div className="dashboard">
      <Sidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <p className="breadcrumb">Workspace / Orders</p>
        </header>

        <div className="dashboard-content">
          <section className="welcome-section">
            <h1>Orders</h1>
            <p>View and manage your business orders.</p>
          </section>

          <section className="orders-section">
            {loading ? (
              <p className="orders-message">Loading orders...</p>
            ) : error ? (
              <p className="orders-error">{error}</p>
            ) : orders.length === 0 ? (
              <div className="orders-empty-state">
                <ShoppingBag size={32} />
                <h2>No orders available</h2>
                <p>Orders associated with your account will appear here.</p>
              </div>
            ) : (
              <div className="orders-list">
                {orders.map((order) => (
                  <article className="order-card" key={order.id}>
                    <div>
                      <h2>Order #{order.id.slice(0, 8)}</h2>
                      <p>
                        Created:{" "}
                        {new Date(order.created_at).toLocaleString()}
                      </p>
                    </div>

                    <span className="order-status">{order.status}</span>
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
