
import Link from "next/link";
import {
  Activity,
  BarChart3,
  CreditCard,
  LayoutDashboard,
  Settings,
  ShoppingBag,
  Workflow,
} from "lucide-react";
import "./Sidebar.css";

const navigation = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Orders", href: "/orders", icon: ShoppingBag },
  { label: "Payments", href: "/payments", icon: CreditCard },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "AI Workflows", href: "/workflows", icon: Workflow },
  { label: "Activity History", href: "/activity", icon: Activity },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <Link href="/" className="sidebar-brand">
        <span className="brand-mark">I</span>
        <span>IntentFlow <strong>AI</strong></span>
      </Link>

      <nav className="sidebar-navigation">
        <p className="sidebar-label">WORKSPACE</p>

        {navigation.map(({ label, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`sidebar-link ${href === "/" ? "active" : ""}`}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <Link href="/settings" className="sidebar-link">
          <Settings size={18} strokeWidth={1.8} />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}
