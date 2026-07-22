import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Donation } from "../lib/types";
import { useGeolocation } from "../lib/useGeolocation";
import DonationCard from "../components/DonationCard";
import MapView from "../components/MapView";

const categories = [
  { value: "", label: "All categories" },
  { value: "COOKED_FOOD", label: "Cooked Food" },
  { value: "BAKERY", label: "Bakery" },
  { value: "DAIRY", label: "Dairy" },
  { value: "FRUITS_VEGETABLES", label: "Fruits & Vegetables" },
  { value: "RAW_INGREDIENTS", label: "Raw Ingredients" },
  { value: "PACKAGED", label: "Packaged" },
  { value: "OTHER", label: "Other" },
];

export default function Browse() {
  const { position } = useGeolocation();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"grid" | "map">("grid");

  useEffect(() => {
    setLoading(true);
    api
      .get("/donations", {
        params: { lat: position.lat, lng: position.lng, ...(category ? { category } : {}) },
      })
      .then((r) => setDonations(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [position, category]);

  return (
    <div className="mx-auto max-w-7xl px-6 py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Nearby donations</h1>
          <p className="mt-2 text-text-secondary">
            {loading ? "Loading…" : `${donations.length} donation${donations.length === 1 ? "" : "s"} available near you`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select className="input w-auto" value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <div className="flex rounded-full border border-white/10 p-1">
            <button
              onClick={() => setView("grid")}
              className={`rounded-full px-3 py-1.5 text-sm transition-colors duration-150 ${
                view === "grid" ? "bg-primary text-background" : "text-text-secondary"
              }`}
            >
              Grid
            </button>
            <button
              onClick={() => setView("map")}
              className={`rounded-full px-3 py-1.5 text-sm transition-colors duration-150 ${
                view === "map" ? "bg-primary text-background" : "text-text-secondary"
              }`}
            >
              Map
            </button>
          </div>
        </div>
      </div>

      {view === "map" ? (
        <div className="card mt-8 overflow-hidden p-2">
          <MapView donations={donations} center={position} />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {!loading && donations.length === 0 && (
            <p className="col-span-full text-text-secondary">
              No donations available right now — check back soon, or be the first to donate.
            </p>
          )}
          {donations.map((d) => (
            <DonationCard key={d.id} donation={d} />
          ))}
        </div>
      )}
    </div>
  );
}
