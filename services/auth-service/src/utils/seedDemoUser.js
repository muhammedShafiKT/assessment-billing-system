import bcrypt from "bcryptjs";
import User from "../models/auth.model.js";

/**
 * Ensure a documented demo account exists on startup for testing and evaluation.
 */
export async function seedDemoUser() {
  const name = (process.env.SEED_USER_NAME || "Demo User").trim();
  const email = (process.env.SEED_USER_EMAIL || "demo@kabanitech.com").trim().toLowerCase();
  const password = process.env.SEED_USER_PASSWORD || "Password123!";

  const existing = await User.findOne({ email });
  if (existing) {
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await User.create({
    name,
    email,
    password: hashedPassword,
    role: "user",
  });

  console.log(`Seeded demo account: ${email}`);
}
