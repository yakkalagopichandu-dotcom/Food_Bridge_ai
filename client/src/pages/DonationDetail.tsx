import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth, SignedIn, SignedOut, SignInButton } from "@clerk/clerk-react";
import { api, authedApi } from "../lib/api";
import { Donation, MatchResult } from "../lib/types";

const statusSteps = ["AVAILABLE", "RESERVED", "PICKED_UP", "DELIVERED"];

export default function DonationDetail() {
  const { id } = useParams();
  const { getToken } = useAuth();
  const [donation, setDonation] = useState<Donation | null>(null);
  const [matches, setMatches] = useState<MatchResult | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState("");
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.get(`/donations/${id}`).then((r) => setDonation(r.data));
    api.get(`/ai/match/${id}`).then((r) => setMatches(r.data)).catch(() => {});
  }, [id]);

  async function handleClaim() {
    if (!id) return;
    setClaiming(true);
    setClaimError("");
    try {
      const client = await authedApi(getToken);
      await client.post("/claims", { donationId: id });
      setClaimed(true);
      const refreshed = await api.get(`/donations/${id}`);
      setDonation(refreshed.data);
    } catch (err: any) {
      setClaimError(err?.response?.data?.error ?? "Could not claim this donation.");
    } finally {
      setClaiming(false);
    }
  }

  if (!donation) {
    return <div className="mx-auto max-w-5xl px-6 py-20 text-text-secondary">Loading…</div>;
  }

  const stepIndex = statusSteps.indexOf(donation.status);

  return (
    <div className="mx-auto max-w-5xl px-6 py-14">
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="card overflow-hidden">
            {donation.imageUrl ? (
              <img src={donation.imageUrl} alt={donation.foodName} className="h-72 w-full object-cover" />
            ) : (
              <div className="flex h-72 items-center justify-center text-6xl">🍲</div>
            )}
          </div>

          {/* Status timeline */}
          {stepIndex >= 0 && (
            <div className="card mt-6 p-5">
              <h3 className="mb-4 text-sm font-semibold text-text-secondary">Donation status</h3>
              <div className="flex items-center justify-between">
                {statusSteps.map((s, i) => (
                  <div key={s} className="flex flex-1 flex-col items-center gap-2">
                    <div
                      className={`h-3 w-3 rounded-full ${
                        i <= stepIndex ? "bg-primary" : "bg-white/10"
                      }`}
                    />
                    <span className={`text-[11px] ${i <= stepIndex ? "text-primary" : "text-text-secondary"}`}>
                      {s.replace("_", " ")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <span className="badge bg-secondary/15 text-secondary">{donation.priority} priority</span>
          <h1 className="mt-3 text-3xl font-bold">{donation.foodName}</h1>
          <p className="mt-2 text-text-secondary">{donation.aiSummary || donation.description}</p>

          {donation.aiImpactNote && (
            <p className="mt-3 text-sm text-primary">✨ {donation.aiImpactNote}</p>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-text-secondary">Quantity</dt>
              <dd className="font-mono">{donation.quantityLabel}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">Category</dt>
              <dd>{donation.category.replace("_", " ")}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">Pickup location</dt>
              <dd>{donation.pickupAddress}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">Expires</dt>
              <dd>{new Date(donation.expiryTime).toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">Contact</dt>
              <dd className="font-mono">{donation.contactNumber}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">Donor</dt>
              <dd>{donation.donor?.organizationName || donation.donor?.name}</dd>
            </div>
          </dl>

          <div className="mt-8">
            <SignedIn>
              <button
                onClick={handleClaim}
                disabled={donation.status !== "AVAILABLE" || claiming || claimed}
                className="btn-primary"
              >
                {donation.status !== "AVAILABLE"
                  ? "Already claimed"
                  : claimed
                  ? "Claimed ✓"
                  : claiming
                  ? "Claiming…"
                  : "Claim Donation"}
              </button>
              {claimError && <p className="mt-2 text-sm text-error">{claimError}</p>}
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal">
                <button className="btn-primary">Sign in to claim</button>
              </SignInButton>
            </SignedOut>
          </div>
        </div>
      </div>

      {/* AI Smart Matching */}
      {matches && matches.matches.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-1 text-xl font-bold">✨ AI-suggested recipients</h2>
          <p className="mb-4 text-sm text-text-secondary">
            Ranked by distance, capacity fit, and donation urgency.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {matches.matches.map((m, i) => (
              <div key={m.ngoId} className="card p-5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{m.name}</span>
                  {i === 0 && <span className="badge bg-primary/15 text-primary">Best match</span>}
                </div>
                <div className="mt-3 flex items-center gap-4 text-sm text-text-secondary font-mono">
                  <span>📍 {m.distanceKm} km</span>
                  {m.capacity != null && <span>🏠 cap {m.capacity}</span>}
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                  <div className="h-full bg-primary" style={{ width: `${Math.min(100, m.score)}%` }} />
                </div>
                <span className="mt-1 block text-xs text-text-secondary">Match score {m.score}/100</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
