import { Link } from "react-router-dom";
import { Donation } from "../lib/types";

const priorityStyles: Record<string, string> = {
  URGENT: "bg-error/15 text-error",
  HIGH: "bg-secondary/15 text-secondary",
  MEDIUM: "bg-accent/15 text-accent",
  LOW: "bg-primary/15 text-primary",
};

const categoryLabels: Record<string, string> = {
  COOKED_FOOD: "Cooked Food",
  RAW_INGREDIENTS: "Raw Ingredients",
  BAKERY: "Bakery",
  PACKAGED: "Packaged",
  FRUITS_VEGETABLES: "Fruits & Vegetables",
  DAIRY: "Dairy",
  OTHER: "Other",
};

function formatHoursLeft(hours?: number) {
  if (hours === undefined) return "—";
  if (hours <= 0) return "Expired";
  if (hours < 1) return `${Math.round(hours * 60)} min left`;
  return `${Math.round(hours)} hr left`;
}

export default function DonationCard({ donation }: { donation: Donation }) {
  return (
    <Link
      to={`/donations/${donation.id}`}
      className="card group flex flex-col overflow-hidden transition-transform duration-250 hover:-translate-y-1"
    >
      <div className="relative h-44 w-full overflow-hidden bg-background">
        {donation.imageUrl ? (
          <img
            src={donation.imageUrl}
            alt={donation.foodName}
            className="h-full w-full object-cover transition-transform duration-250 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-4xl">🍲</div>
        )}
        <span className={`badge absolute left-3 top-3 ${priorityStyles[donation.priority]}`}>
          {donation.priority}
        </span>
        <span className="badge absolute right-3 top-3 bg-background/80 text-text-primary">
          {formatHoursLeft(donation.hoursLeft)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight">{donation.foodName}</h3>
        </div>
        <p className="text-sm text-text-secondary line-clamp-2">
          {donation.aiSummary || donation.description || donation.quantityLabel}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary font-mono">
          <span>📦 {donation.quantityLabel}</span>
          {donation.distanceKm != null && <span>📍 {donation.distanceKm} km away</span>}
          <span>🏷 {categoryLabels[donation.category]}</span>
        </div>

        <p className="mt-1 truncate text-xs text-text-secondary">{donation.pickupAddress}</p>
      </div>
    </Link>
  );
}
