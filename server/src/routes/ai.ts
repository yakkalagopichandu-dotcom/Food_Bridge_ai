import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { analyzeDonationText, estimateExpiryHours, scoreMatch } from "../lib/gemini";
import { distanceKm } from "../lib/geo";
import { asyncHandler } from "../middleware/errorHandler";

const router = Router();

/**
 * POST /api/ai/analyze
 * Body: { description: string }
 * AI Categorization + AI Summary + AI Impact Estimation in one call.
 * e.g. "50 Veg Meals left after an event." ->
 *      { category, servings, priority, pickupWithinHours, summary, impactNote }
 */
router.post(
  "/analyze",
  asyncHandler(async (req, res) => {
    const { description } = z.object({ description: z.string().min(3).max(500) }).parse(req.body);
    const analysis = await analyzeDonationText(description);
    res.json(analysis);
  })
);

/**
 * POST /api/ai/estimate-expiry
 * Body: { foodName, category, preparedAt?, ambientNote? }
 * Returns the number of hours from now the food should remain safe to pick up.
 */
router.post(
  "/estimate-expiry",
  asyncHandler(async (req, res) => {
    const schema = z.object({
      foodName: z.string(),
      category: z.string(),
      preparedAt: z.string().optional(),
      ambientNote: z.string().optional(),
    });
    const body = schema.parse(req.body);
    const hours = await estimateExpiryHours(body);
    res.json({ hours });
  })
);

/**
 * GET /api/ai/match/:donationId
 * AI Smart Matching — ranks NGOs by distance, capacity fit, and urgency
 * for a specific donation. Returns the top candidates with a match score (0-100).
 */
router.get(
  "/match/:donationId",
  asyncHandler(async (req, res) => {
    const donation = await prisma.donation.findUnique({ where: { id: req.params.donationId } });
    if (!donation) return res.status(404).json({ error: "Donation not found" });

    const ngos = await prisma.user.findMany({ where: { role: "NGO", lat: { not: null }, lng: { not: null } } });

    const ranked = ngos
      .map((ngo: (typeof ngos)[number]) => {
        const distance = distanceKm(donation.lat, donation.lng, ngo.lat!, ngo.lng!);
        const score = scoreMatch({
          distanceKm: distance,
          ngoCapacity: ngo.capacity,
          donationServings: donation.servings ?? 10,
          priority: donation.priority,
        });
        return {
          ngoId: ngo.id,
          name: ngo.organizationName ?? ngo.name,
          distanceKm: Math.round(distance * 10) / 10,
          capacity: ngo.capacity,
          score,
        };
      })
      .sort((a: { score: number }, b: { score: number }) => b.score - a.score)
      .slice(0, 5);

    res.json({ donationId: donation.id, matches: ranked });
  })
);

export default router;
