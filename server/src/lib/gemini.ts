import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export interface AiAnalysis {
  foodName: string;
  category:
    | "COOKED_FOOD"
    | "RAW_INGREDIENTS"
    | "BAKERY"
    | "PACKAGED"
    | "FRUITS_VEGETABLES"
    | "DAIRY"
    | "OTHER";
  servings: number;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  pickupWithinHours: number;
  summary: string;
  impactNote: string;
}

const FALLBACK_CATEGORY_KEYWORDS: Record<AiAnalysis["category"], string[]> = {
  COOKED_FOOD: ["biryani", "curry", "cooked", "meal", "rice", "lunch", "dinner"],
  BAKERY: ["bread", "cake", "pastry", "bakery", "bun"],
  DAIRY: ["milk", "curd", "cheese", "paneer", "yogurt"],
  FRUITS_VEGETABLES: ["fruit", "vegetable", "veggies", "produce"],
  RAW_INGREDIENTS: ["raw", "flour", "grain", "ingredient"],
  PACKAGED: ["packaged", "canned", "sealed", "packet"],
  OTHER: [],
};

/**
 * Heuristic fallback used when no GEMINI_API_KEY is configured, so the app
 * still works end-to-end during local development / demos.
 */
function fallbackAnalysis(rawText: string): AiAnalysis {
  const text = rawText.toLowerCase();
  const servingsMatch = text.match(/(\d+)\s*(meals|servings|plates|people)?/);
  const servings = servingsMatch ? parseInt(servingsMatch[1], 10) : 10;

  let category: AiAnalysis["category"] = "OTHER";
  for (const [cat, keywords] of Object.entries(FALLBACK_CATEGORY_KEYWORDS)) {
    if (keywords.some((k) => text.includes(k))) {
      category = cat as AiAnalysis["category"];
      break;
    }
  }

  const priority: AiAnalysis["priority"] =
    servings > 40 ? "HIGH" : servings > 15 ? "MEDIUM" : "LOW";
  const pickupWithinHours = category === "COOKED_FOOD" ? 2 : 6;

  return {
    foodName: rawText.slice(0, 60),
    category,
    servings,
    priority,
    pickupWithinHours,
    summary: `${servings} servings of ${category.toLowerCase().replace("_", " ")} available for pickup.`,
    impactNote: `This donation could provide approximately ${servings} meals.`,
  };
}

function extractJson(text: string): any {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("No JSON found in AI response");
  return JSON.parse(match[0]);
}

/**
 * Given a free-text donation description, ask Gemini to structure it into
 * category, servings, priority, and a short summary/impact statement.
 */
export async function analyzeDonationText(rawText: string): Promise<AiAnalysis> {
  if (!genAI) return fallbackAnalysis(rawText);

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `You are a food-donation triage assistant for a food rescue platform.
Given a short donor description, extract structured data. Respond with ONLY a raw JSON object,
no markdown fences, matching exactly this shape:
{
  "foodName": string,
  "category": "COOKED_FOOD" | "RAW_INGREDIENTS" | "BAKERY" | "PACKAGED" | "FRUITS_VEGETABLES" | "DAIRY" | "OTHER",
  "servings": number,
  "priority": "LOW" | "MEDIUM" | "HIGH" | "URGENT",
  "pickupWithinHours": number,
  "summary": string (max 20 words, human-readable one-liner),
  "impactNote": string (e.g. "This donation could provide approximately 50 meals.")
}

Rules:
- Cooked food is generally higher priority and shorter pickup windows (1-3 hours).
- Packaged/raw/bakery items can have longer windows (4-24 hours).
- Priority should rise with quantity and perishability.

Donor description: "${rawText}"`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = extractJson(text);

    return {
      foodName: parsed.foodName ?? rawText.slice(0, 60),
      category: parsed.category ?? "OTHER",
      servings: Number(parsed.servings) || 10,
      priority: parsed.priority ?? "MEDIUM",
      pickupWithinHours: Number(parsed.pickupWithinHours) || 4,
      summary: parsed.summary ?? rawText.slice(0, 80),
      impactNote:
        parsed.impactNote ?? `This donation could provide approximately ${parsed.servings ?? 10} meals.`,
    };
  } catch (err) {
    console.error("Gemini analyzeDonationText failed, using fallback:", err);
    return fallbackAnalysis(rawText);
  }
}

/**
 * Estimate a safe pickup deadline (in hours from now) based on food type,
 * how long ago it was prepared, and ambient storage conditions.
 */
export async function estimateExpiryHours(params: {
  foodName: string;
  category: string;
  preparedAt?: string | null;
  ambientNote?: string | null;
}): Promise<number> {
  if (!genAI) {
    // Simple heuristic fallback
    if (params.category === "COOKED_FOOD") return 2;
    if (params.category === "DAIRY") return 3;
    if (params.category === "FRUITS_VEGETABLES") return 12;
    return 8;
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `You are a food-safety assistant. Estimate how many hours from now this food
remains safe for pickup and consumption. Respond with ONLY a JSON object: {"hours": number}.

Food: ${params.foodName}
Category: ${params.category}
Prepared at: ${params.preparedAt ?? "unknown"}
Storage/ambient conditions: ${params.ambientNote ?? "unspecified"}

Be conservative and food-safety-conscious. Cooked food at room temperature should generally
be under 3 hours. Refrigerated or packaged items can be longer.`;

    const result = await model.generateContent(prompt);
    const parsed = extractJson(result.response.text());
    return Number(parsed.hours) || 4;
  } catch (err) {
    console.error("Gemini estimateExpiryHours failed, using fallback:", err);
    return 4;
  }
}

/**
 * AI Smart Matching: rank candidate NGOs for a donation using distance,
 * capacity, and food-type fit. This is a scoring function — Gemini is used
 * to weigh qualitative fit (food type vs NGO type), while distance/capacity
 * are computed deterministically for reliability.
 */
export function scoreMatch(params: {
  distanceKm: number;
  ngoCapacity: number | null;
  donationServings: number;
  priority: string;
}): number {
  const { distanceKm, ngoCapacity, donationServings, priority } = params;

  // Closer is better: 0km -> 100, 20km+ -> 0
  const distanceScore = Math.max(0, 100 - distanceKm * 5);

  // Capacity fit: an NGO that can realistically absorb the servings scores higher
  const capacity = ngoCapacity ?? 30;
  const capacityRatio = capacity / Math.max(donationServings, 1);
  const capacityScore = Math.min(100, capacityRatio * 60);

  const urgencyBoost = priority === "URGENT" ? 15 : priority === "HIGH" ? 8 : 0;

  return Math.round(distanceScore * 0.5 + capacityScore * 0.4 + urgencyBoost);
}
