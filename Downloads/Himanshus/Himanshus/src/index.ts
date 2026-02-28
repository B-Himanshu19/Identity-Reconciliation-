import dotenv from "dotenv";
dotenv.config();

import express, { Request, Response } from "express";
import { initDB } from "./db";
import { identify } from "./identify";

const app = express();

app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.json({ status: "Bitespeed Identity Service is running" });
});

app.post("/identify", async (req: Request, res: Response) => {
  try {
    const { email, phoneNumber } = req.body;

    const hasEmail = typeof email === "string" && email.trim() !== "";
    const hasPhone =
      phoneNumber !== null &&
      phoneNumber !== undefined &&
      String(phoneNumber).trim() !== "";

    if (!hasEmail && !hasPhone) {
      res.status(400).json({ error: "Provide at least one of email or phoneNumber." });
      return;
    }

    const cleanEmail: string | null = hasEmail ? String(email).trim() : null;
    const cleanPhone: string | null = hasPhone ? String(phoneNumber).trim() : null;

    const result = await identify(cleanEmail, cleanPhone);
    res.status(200).json(result);
  } catch (err) {
    console.error("Error in /identify:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Initialize DB table then start server (for local dev / non-Vercel)
const PORT = process.env.PORT || 3000;

initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Bitespeed Identity Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to initialize database:", err);
    process.exit(1);
  });

export default app;
