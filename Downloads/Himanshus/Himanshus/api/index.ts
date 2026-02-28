import express, { Request, Response } from "express";
import { initDB } from "../src/db";
import { identify } from "../src/identify";

const app = express();

app.use(express.json());

let dbReady = false;

async function ensureDB() {
  if (!dbReady) {
    await initDB();
    dbReady = true;
  }
}

app.get("/", (_req: Request, res: Response) => {
  res.json({ status: "Bitespeed Identity Service is running" });
});

app.post("/identify", async (req: Request, res: Response) => {
  try {
    await ensureDB();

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

export default app;
