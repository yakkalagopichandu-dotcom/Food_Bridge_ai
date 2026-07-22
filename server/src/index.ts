import "dotenv/config";
import express from "express";
import cors from "cors";
import { attachUser } from "./middleware/auth";
import { errorHandler } from "./middleware/errorHandler";

import usersRouter from "./routes/users";
import donationsRouter from "./routes/donations";
import claimsRouter from "./routes/claims";
import aiRouter from "./routes/ai";
import dashboardRouter from "./routes/dashboard";

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 4000;

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());
app.use(attachUser);

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "foodbridge-server" }));

app.use("/api/users", usersRouter);
app.use("/api/donations", donationsRouter);
app.use("/api/claims", claimsRouter);
app.use("/api/ai", aiRouter);
app.use("/api/dashboard", dashboardRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🥗 FoodBridge AI server running at http://localhost:${PORT}`);
});
