import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { DashboardStats } from "../lib/types";
import StatCard from "../components/StatCard";

const steps = [
  {
    n: "01",
    title: "Post surplus food",
    body: "Restaurants, hotels, and event organizers list what's left — quantity, pickup point, and expiry.",
    icon: "📝",
  },
  {
    n: "02",
    title: "AI sorts it instantly",
    body: "Gemini reads the description and categorizes, estimates servings, and flags urgency automatically.",
    icon: "✨",
  },
  {
    n: "03",
    title: "NGOs get matched",
    body: "Nearby NGOs and shelters see ranked matches by distance, capacity, and food type — and claim in one tap.",
    icon: "🤝",
  },
  {
    n: "04",
    title: "Food reaches people",
    body: "A volunteer or NGO picks up, delivers, and the donation is marked complete — before it expires.",
    icon: "🚚",
  },
];

export default function Landing() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    api.get("/dashboard/stats").then((r) => setStats(r.data)).catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 [background:radial-gradient(circle_at_20%_-10%,rgba(34,197,94,0.16),transparent_45%),radial-gradient(circle_at_85%_10%,rgba(59,130,246,0.14),transparent_40%)]" />
        <div className="mx-auto max-w-7xl px-6 pt-16 pb-20 md:pt-24 md:pb-28 relative">
          <span className="badge bg-primary/10 text-primary mb-6">
            🌍 Every meal rescued is a meal that reaches someone
          </span>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Surplus food finds a home <span className="text-primary">before it expires.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-text-secondary">
            FoodBridge AI connects restaurants, hotels, and event organizers with NGOs and
            volunteers in real time — using AI to categorize, prioritize, and match every
            donation with the right recipient.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/donate" className="btn-primary">
              Donate Food →
            </Link>
            <Link to="/browse" className="btn-secondary">
              Find Donations
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard label="Donations today" value={stats?.donationsToday ?? "—"} icon="📦" />
          <StatCard label="Meals rescued" value={stats?.mealsRescued ?? "—"} icon="🍽" />
          <StatCard label="Active NGOs" value={stats?.activeNgos ?? "—"} icon="🏠" />
          <StatCard label="Food saved" value={stats?.foodSavedKg ?? "—"} suffix="kg" icon="♻️" />
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <h2 className="text-2xl font-bold md:text-3xl">How FoodBridge AI works</h2>
        <p className="mt-2 max-w-xl text-text-secondary">
          Four steps from surplus to someone's plate — AI does the sorting so donors and NGOs
          don't have to.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="card p-6">
              <div className="flex items-center justify-between">
                <span className="text-2xl">{s.icon}</span>
                <span className="font-mono text-xs text-text-secondary">{s.n}</span>
              </div>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-text-secondary">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA banner */}
      <section className="mx-auto max-w-7xl px-6 pb-24">
        <div className="card flex flex-col items-start gap-6 p-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-xl font-bold">Have surplus food right now?</h3>
            <p className="mt-1 text-text-secondary">
              Post it in under a minute — AI fills in the rest.
            </p>
          </div>
          <Link to="/donate" className="btn-primary shrink-0">
            Donate Food →
          </Link>
        </div>
      </section>
    </div>
  );
}
