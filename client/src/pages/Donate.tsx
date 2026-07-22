import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, useUser, SignedOut, SignInButton } from "@clerk/clerk-react";
import { api, authedApi } from "../lib/api";
import { AiAnalysis } from "../lib/types";
import { useGeolocation } from "../lib/useGeolocation";

const categoryOptions = [
  "COOKED_FOOD",
  "RAW_INGREDIENTS",
  "BAKERY",
  "PACKAGED",
  "FRUITS_VEGETABLES",
  "DAIRY",
  "OTHER",
];
const priorityOptions = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export default function Donate() {
  const { getToken, isSignedIn } = useAuth();
  const { user } = useUser();
  const navigate = useNavigate();
  const { position } = useGeolocation();

  // AI analyzer state
  const [aiText, setAiText] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);
  const [aiError, setAiError] = useState("");

  // Form state
  const [foodName, setFoodName] = useState("");
  const [quantityLabel, setQuantityLabel] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("OTHER");
  const [priority, setPriority] = useState("MEDIUM");
  const [servings, setServings] = useState<number | "">("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [expiryTime, setExpiryTime] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Sync the signed-in user into our DB as a DONOR (idempotent upsert)
  useEffect(() => {
    if (!isSignedIn || !user) return;
    (async () => {
      const client = await authedApi(getToken);
      await client.post("/users/sync", {
        email: user.primaryEmailAddress?.emailAddress ?? "",
        name: user.fullName ?? user.username ?? "Donor",
        role: "DONOR",
      }).catch(() => {});
    })();
  }, [isSignedIn, user, getToken]);

  async function runAnalyzer() {
    if (!aiText.trim()) return;
    setAnalyzing(true);
    setAiError("");
    try {
      const res = await api.post("/ai/analyze", { description: aiText });
      const data: AiAnalysis = res.data;
      setAnalysis(data);
      setFoodName(data.foodName || foodName);
      setCategory(data.category);
      setPriority(data.priority);
      setServings(data.servings);
      setDescription(aiText);
      if (!quantityLabel) setQuantityLabel(`${data.servings} servings`);
    } catch (err) {
      setAiError("AI analysis failed — you can still fill the form manually.");
    } finally {
      setAnalyzing(false);
    }
  }

  function onImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setImage(file);
    setImagePreview(file ? URL.createObjectURL(file) : null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");

    if (!foodName || !quantityLabel || !pickupAddress || !expiryTime || !contactNumber) {
      setSubmitError("Please fill in all required fields.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("foodName", foodName);
      formData.append("description", description);
      formData.append("quantityLabel", quantityLabel);
      formData.append("category", category);
      formData.append("priority", priority);
      if (servings !== "") formData.append("servings", String(servings));
      formData.append("pickupAddress", pickupAddress);
      formData.append("lat", String(position.lat));
      formData.append("lng", String(position.lng));
      formData.append("expiryTime", new Date(expiryTime).toISOString());
      formData.append("contactNumber", contactNumber);
      if (image) formData.append("image", image);

      const client = await authedApi(getToken);
      const res = await client.post("/donations", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      navigate(`/donations/${res.data.id}`);
    } catch (err: any) {
      setSubmitError(err?.response?.data?.error ?? "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <h1 className="text-3xl font-bold">Donate surplus food</h1>
      <p className="mt-2 text-text-secondary">
        Fill in the details below. Use the AI analyzer to auto-fill category, servings, and
        urgency from a plain description.
      </p>

      <SignedOut>
        <div className="card mt-8 p-6 flex items-center justify-between">
          <p className="text-text-secondary">Sign in to post a donation.</p>
          <SignInButton mode="modal">
            <button className="btn-primary">Sign in</button>
          </SignInButton>
        </div>
      </SignedOut>

      {/* AI Food Analyzer */}
      <div className="card mt-8 p-6">
        <div className="flex items-center gap-2">
          <span className="text-xl">✨</span>
          <h2 className="font-semibold">AI Food Analyzer</h2>
        </div>
        <p className="mt-1 text-sm text-text-secondary">
          e.g. "50 Veg Meals left after an event" or "20 chicken biryanis from today's lunch."
        </p>
        <textarea
          className="input mt-3 min-h-[90px]"
          placeholder="Describe what you're donating..."
          value={aiText}
          onChange={(e) => setAiText(e.target.value)}
        />
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={runAnalyzer}
            disabled={analyzing || !aiText.trim()}
            className="btn-secondary text-sm py-2"
          >
            {analyzing ? "Analyzing…" : "Analyze with AI"}
          </button>
          {aiError && <span className="text-sm text-error">{aiError}</span>}
        </div>

        {analysis && (
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <span className="badge bg-primary/15 text-primary">🍽 {analysis.servings} servings</span>
            <span className="badge bg-accent/15 text-accent">{analysis.category.replace("_", " ")}</span>
            <span className="badge bg-secondary/15 text-secondary">Priority: {analysis.priority}</span>
            <span className="badge bg-white/5 text-text-secondary">
              Pickup within {analysis.pickupWithinHours}h
            </span>
          </div>
        )}
      </div>

      {/* Form */}
      <form onSubmit={onSubmit} className="card mt-6 p-6 flex flex-col gap-5">
        <div>
          <label className="label">Food name *</label>
          <input className="input" value={foodName} onChange={(e) => setFoodName(e.target.value)} required />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label">Quantity *</label>
            <input
              className="input"
              placeholder="e.g. 50 meals"
              value={quantityLabel}
              onChange={(e) => setQuantityLabel(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Estimated servings</label>
            <input
              type="number"
              min={1}
              className="input"
              value={servings}
              onChange={(e) => setServings(e.target.value ? Number(e.target.value) : "")}
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label">Category</label>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
              {priorityOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Additional description</label>
          <textarea
            className="input min-h-[80px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label className="label">Pickup location *</label>
          <input
            className="input"
            placeholder="Street address, landmark, or area"
            value={pickupAddress}
            onChange={(e) => setPickupAddress(e.target.value)}
            required
          />
          <p className="mt-1 text-xs text-text-secondary">
            We use your device location for map coordinates. You can refine the address text above.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label">Expiry / last pickup time *</label>
            <input
              type="datetime-local"
              className="input"
              value={expiryTime}
              onChange={(e) => setExpiryTime(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Contact number *</label>
            <input
              type="tel"
              className="input"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              required
            />
          </div>
        </div>

        <div>
          <label className="label">Upload image</label>
          <input type="file" accept="image/*" onChange={onImageChange} className="text-sm text-text-secondary" />
          {imagePreview && (
            <img src={imagePreview} alt="Preview" className="mt-3 h-40 w-full rounded-xl object-cover" />
          )}
        </div>

        {submitError && <p className="text-sm text-error">{submitError}</p>}

        <button type="submit" disabled={submitting || !isSignedIn} className="btn-primary self-start">
          {submitting ? "Posting…" : "Post Donation"}
        </button>
      </form>
    </div>
  );
}
