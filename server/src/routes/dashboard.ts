import { Router } from "express";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";

const router = Router();

/**
 * GET /api/dashboard/stats
 * Powers the landing-page statistics section and the dashboard page:
 * donations today, total meals rescued, active NGOs, food saved (kg estimate).
 */
router.get(
  "/stats",
  asyncHandler(async (_req, res) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [donationsToday, deliveredDonations, activeNgos, totalDonations] = await Promise.all([
      prisma.donation.count({ where: { createdAt: { gte: startOfToday } } }),
      prisma.donation.findMany({
        where: { status: "DELIVERED" },
        select: { servings: true },
      }),
      prisma.user.count({ where: { role: "NGO" } }),
      prisma.donation.count(),
    ]);

    const mealsRescued = deliveredDonations.reduce(
      (sum: number, d: { servings: number | null }) => sum + (d.servings ?? 0),
      0
    );
    // Rough estimate: ~0.4kg of food per meal/serving
    const foodSavedKg = Math.round(mealsRescued * 0.4);

    res.json({
      donationsToday,
      mealsRescued,
      activeNgos,
      foodSavedKg,
      totalDonations,
    });
  })
);

export default router;
