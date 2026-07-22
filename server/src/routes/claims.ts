import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { asyncHandler } from "../middleware/errorHandler";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();

/**
 * POST /api/claims
 * Body: { donationId }
 * NGO claims a donation: creates a Claim row and flips the donation to RESERVED.
 * Runs in a transaction so two NGOs can't both claim the same donation.
 */
router.post(
  "/",
  requireAuth,
  requireRole("NGO", "ADMIN"),
  asyncHandler(async (req: AuthedRequest, res) => {
    console.debug('[claims] POST / - clerkUserId=', req.clerkUserId, 'dbUserRole=', req.dbUser?.role);
    const { donationId } = z.object({ donationId: z.string() }).parse(req.body);

    const claim = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const donation = await tx.donation.findUnique({ where: { id: donationId } });
      if (!donation) throw Object.assign(new Error("Donation not found"), { status: 404 });
      if (donation.status !== "AVAILABLE") {
        throw Object.assign(new Error("Donation is no longer available"), { status: 409 });
      }

      await tx.donation.update({ where: { id: donationId }, data: { status: "RESERVED" } });

      return tx.claim.create({
        data: { donationId, ngoId: req.dbUser!.id, status: "CLAIMED" },
      });
    });

    res.status(201).json(claim);
  })
);

/** PATCH /api/claims/:id/status — advance a claim through PICKED_UP / DELIVERED / CANCELLED */
router.patch(
  "/:id/status",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const { status } = z
      .object({ status: z.enum(["CLAIMED", "PICKED_UP", "DELIVERED", "CANCELLED"]) })
      .parse(req.body);

    const claim = await prisma.claim.findUnique({ where: { id: req.params.id } });
    if (!claim) return res.status(404).json({ error: "Claim not found" });
    if (claim.ngoId !== req.dbUser?.id && req.dbUser?.role !== "ADMIN") {
      return res.status(403).json({ error: "Only the claiming NGO can update this." });
    }

    const donationStatusMap: Record<string, "RESERVED" | "PICKED_UP" | "DELIVERED" | "AVAILABLE"> = {
      CLAIMED: "RESERVED",
      PICKED_UP: "PICKED_UP",
      DELIVERED: "DELIVERED",
      CANCELLED: "AVAILABLE", // release the donation back to the pool
    };

    const [updatedClaim] = await prisma.$transaction([
      prisma.claim.update({ where: { id: req.params.id }, data: { status } }),
      prisma.donation.update({
        where: { id: claim.donationId },
        data: { status: donationStatusMap[status] },
      }),
    ]);

    res.json(updatedClaim);
  })
);

/** GET /api/claims/mine — claims made by the logged-in NGO */
router.get(
  "/mine",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const claims = await prisma.claim.findMany({
      where: { ngoId: req.dbUser!.id },
      include: { donation: true },
      orderBy: { claimedAt: "desc" },
    });
    res.json(claims);
  })
);

export default router;
