import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { DashboardStats, Donation } from "../lib/types";
import StatCard from "../components/StatCard";

const statusColors: Record<string, string> = {
  AVAILABLE: "bg-primary/15 text-primary",
  RESERVED: "bg-accent/15 text-accent",
  PICKED_UP: "bg-secondary/15 text-secondary",
  DELIVERED: "bg-white/10 text-text-secondary",
  EXPIRED: "bg-error/15 text-error",
  CANCELLED: "bg-error/15 text-error",
};

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<Donation[]>([]);

  useEffect(() => {
    api.get("/dashboard/stats").then((r) => setStats(r.data));
    api.get("/donations", { params: { status: "ALL" } }).then((r) => setRecent(r.data.slice(0, 8)));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-6 py-14">
      <h1 className="text-3xl font-bold">Impact dashboard</h1>
      <p className="mt-2 text-text-secondary">A live snapshot of what FoodBridge AI has rescued.</p>

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Donations today" value={stats?.donationsToday ?? "—"} icon="📦" />
        <StatCard label="Meals rescued" value={stats?.mealsRescued ?? "—"} icon="🍽" />
        <StatCard label="Active NGOs" value={stats?.activeNgos ?? "—"} icon="🏠" />
        <StatCard label="Food saved" value={stats?.foodSavedKg ?? "—"} suffix="kg" icon="♻️" />
      </div>

      <div className="mt-10">
        <h2 className="mb-4 text-xl font-bold">Recent donations</h2>
        <div className="card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-text-secondary">
              <tr>
                <th className="px-5 py-3 font-medium">Food</th>
                <th className="px-5 py-3 font-medium">Quantity</th>
                <th className="px-5 py-3 font-medium">Priority</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((d) => (
                <tr key={d.id} className="border-t border-white/5 hover:bg-white/5">
                  <td className="px-5 py-3">
                    <Link to={`/donations/${d.id}`} className="hover:text-primary">
                      {d.foodName}
                    </Link>
                  </td>
                  <td className="px-5 py-3 font-mono">{d.quantityLabel}</td>
                  <td className="px-5 py-3">{d.priority}</td>
                  <td className="px-5 py-3">
                    <span className={`badge ${statusColors[d.status]}`}>{d.status.replace("_", " ")}</span>
                  </td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-6 text-center text-text-secondary">
                    No donations yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
