import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { uploadImageBuffer } from "../lib/cloudinary";
import { analyzeDonationText } from "../lib/gemini";
import { distanceKm } from "../lib/geo";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

const createDonationSchema = z.object({
  foodName: z.string().min(2),
  description: z.string().optional(),
  quantityLabel: z.string().min(1),
  pickupAddress: z.string().min(3),
  lat: z.coerce.number(),
  lng: z.coerce.number(),
  expiryTime: z.string(), // ISO date string
  contactNumber: z.string().min(6),
  preparedAt: z.string().optional(),
  ambientNote: z.string().optional(),
  // Optional: pre-computed AI fields from the "AI Food Analyzer" step on the form
  category: z.string().optional(),
  servings: z.coerce.number().optional(),
  priority: z.string().optional(),
});

/**
 * POST /api/donations
 * Multipart form: fields above + optional "image" file.
 * If category/servings/priority weren't supplied (i.e. donor skipped the AI
 * analyzer step), we run Gemini analysis server-side as a fallback.
 */
router.post(
  "/",
  requireAuth,
  requireRole("DONOR", "ADMIN"),
  upload.single("image"),
  asyncHandler(async (req: AuthedRequest, res) => {
    const body = createDonationSchema.parse(req.body);

    let imageUrl: string | undefined;
    if (req.file) {
      imageUrl = await uploadImageBuffer(req.file.buffer);
    }

    let { category, servings, priority } = body;
    let aiSummary: string | undefined;
    let aiImpactNote: string | undefined;

    if (!category || !servings || !priority) {
      const analysis = await analyzeDonationText(
        body.description || `${body.quantityLabel} of ${body.foodName}`
      );
      category = category ?? analysis.category;
      servings = servings ?? analysis.servings;
      priority = priority ?? analysis.priority;
      aiSummary = analysis.summary;
      aiImpactNote = analysis.impactNote;
    }

    const donation = await prisma.donation.create({
      data: {
        donorId: req.dbUser!.id,
        foodName: body.foodName,
        description: body.description,
        quantityLabel: body.quantityLabel,
        servings,
        category: category as any,
        priority: priority as any,
        imageUrl,
        pickupAddress: body.pickupAddress,
        lat: body.lat,
        lng: body.lng,
        expiryTime: new Date(body.expiryTime),
        preparedAt: body.preparedAt ? new Date(body.preparedAt) : undefined,
        ambientNote: body.ambientNote,
        contactNumber: body.contactNumber,
        aiSummary,
        aiImpactNote,
      },
    });

    res.status(201).json(donation);
  })
);

/**
 * GET /api/donations
 * Query params: status, category, lat, lng (to compute + sort by distance)
 */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { status, category, lat, lng } = req.query as Record<string, string | undefined>;

    const donations = await prisma.donation.findMany({
      where: {
        ...(status === "ALL" ? {} : { status: (status as any) ?? "AVAILABLE" }),
        ...(category ? { category: category as any } : {}),
      },
      include: { donor: { select: { name: true, organizationName: true, phone: true } } },
      orderBy: { createdAt: "desc" },
    });

    const userLat = lat ? parseFloat(lat) : undefined;
    const userLng = lng ? parseFloat(lng) : undefined;

    const withDistance = donations.map((d: (typeof donations)[number]) => ({
      ...d,
      distanceKm:
        userLat !== undefined && userLng !== undefined
          ? Math.round(distanceKm(userLat, userLng, d.lat, d.lng) * 10) / 10
          : null,
      hoursLeft: Math.max(0, (d.expiryTime.getTime() - Date.now()) / 3_600_000),
    }));

    if (userLat !== undefined) {
      withDistance.sort(
        (a: { distanceKm: number | null }, b: { distanceKm: number | null }) =>
          (a.distanceKm ?? 0) - (b.distanceKm ?? 0)
      );
    }

    res.json(withDistance);
  })
);

/** GET /api/donations/:id */
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const donation = await prisma.donation.findUnique({
      where: { id: req.params.id },
      include: {
        donor: { select: { name: true, organizationName: true, phone: true } },
        claims: { include: { ngo: { select: { name: true, organizationName: true } } } },
      },
    });
    if (!donation) return res.status(404).json({ error: "Donation not found" });
    res.json(donation);
  })
);

/** PATCH /api/donations/:id/status — donor or admin updates status directly (e.g. cancel) */
router.patch(
  "/:id/status",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const { status } = z
      .object({ status: z.enum(["AVAILABLE", "RESERVED", "PICKED_UP", "DELIVERED", "EXPIRED", "CANCELLED"]) })
      .parse(req.body);

    const donation = await prisma.donation.findUnique({ where: { id: req.params.id } });
    if (!donation) return res.status(404).json({ error: "Donation not found" });
    if (donation.donorId !== req.dbUser?.id && req.dbUser?.role !== "ADMIN") {
      return res.status(403).json({ error: "Only the donor can update this donation." });
    }

    const updated = await prisma.donation.update({ where: { id: req.params.id }, data: { status } });
    res.json(updated);
  })
);

export default router;
