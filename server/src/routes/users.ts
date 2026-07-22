import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthedRequest, requireAuth } from "../middleware/auth";

const router = Router();

const syncSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  role: z.enum(["DONOR", "NGO", "VOLUNTEER", "ADMIN"]).optional(),
  phone: z.string().optional(),
  organizationName: z.string().optional(),
  address: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  capacity: z.number().int().optional(),
});

/**
 * POST /api/users/sync
 * Called from the client right after Clerk sign-in/sign-up to create or
 * update the corresponding row in our own database (upsert by clerkId).
 */
router.post(
  "/sync",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const data = syncSchema.parse(req.body);
    const updateData: Parameters<typeof prisma.user.update>[0]["data"] = {
      email: data.email,
      name: data.name,
      phone: data.phone,
      organizationName: data.organizationName,
      address: data.address,
      lat: data.lat,
      lng: data.lng,
      capacity: data.capacity,
    };

    if (data.role) {
      updateData.role = data.role;
    }

    const user = await prisma.user.upsert({
      where: { clerkId: req.clerkUserId! },
      update: updateData,
      create: {
        clerkId: req.clerkUserId!,
        role: data.role ?? "DONOR",
        email: data.email,
        name: data.name,
        phone: data.phone,
        organizationName: data.organizationName,
        address: data.address,
        lat: data.lat,
        lng: data.lng,
        capacity: data.capacity,
      },
    });
    res.json(user);
  })
);

/** GET /api/users/me */
router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    if (!req.dbUser) return res.status(404).json({ error: "User not found. Call /sync first." });
    res.json(req.dbUser);
  })
);

/** GET /api/users/ngos — list NGOs (used for AI smart matching + admin views) */
router.get(
  "/ngos",
  asyncHandler(async (_req, res) => {
    const ngos = await prisma.user.findMany({ where: { role: "NGO" } });
    res.json(ngos);
  })
);

// Temporary debug route for development: returns the attached Clerk ID and DB user
router.get(
  "/debug",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    res.json({ clerkUserId: req.clerkUserId ?? null, dbUser: req.dbUser ?? null });
  })
);

// Public debug route: returns request headers so we can see whether the
// Authorization header or cookies are being sent by the browser/client.
router.get(
  "/debug-public",
  asyncHandler(async (req, res) => {
    res.json({ authorization: req.headers.authorization ?? null, headers: req.headers });
  })
);

// Development helper: set the signed-in user's role to NGO (for testing only)
router.post(
  "/force-set-ngo",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    if (!req.clerkUserId) return res.status(401).json({ error: "Authentication required." });
    const user = await prisma.user.upsert({
      where: { clerkId: req.clerkUserId },
      update: { role: "NGO", lat: 37.77, lng: -122.42, capacity: 50 },
      create: {
        clerkId: req.clerkUserId,
        email: "",
        name: "",
        role: "NGO",
        lat: 37.77,
        lng: -122.42,
        capacity: 50,
      },
    });
    res.json({ ok: true, user });
  })
);

// Very temporary: public endpoint to set a given Clerk ID to NGO (dev only)
router.get(
  "/force-set-ngo-public",
  asyncHandler(async (req, res) => {
    const clerkId = String(req.query.clerkId || "");
    if (!clerkId) return res.status(400).json({ error: "clerkId required" });
    const user = await prisma.user.upsert({
      where: { clerkId },
      update: { role: "NGO", lat: 37.77, lng: -122.42, capacity: 50 },
      create: { clerkId, email: "", name: "", role: "NGO", lat: 37.77, lng: -122.42, capacity: 50 },
    });
    res.json({ ok: true, user });
  })
);

export default router;
