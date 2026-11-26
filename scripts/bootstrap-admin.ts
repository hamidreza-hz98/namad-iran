import mongoose from "mongoose";
import { bootstrapAdmin } from "../src/lib/auth/service";

try {
  if (!process.argv.includes("--apply"))
    throw new Error("Use --apply to create the initial administrator.");
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password)
    throw new Error(
      "Set ADMIN_USERNAME and ADMIN_PASSWORD in the process environment.",
    );
  const created = await bootstrapAdmin(username, password);
  console.log(
    created
      ? "Initial administrator created."
      : "An administrator already exists; no changes made.",
  );
} catch (error) {
  console.error(
    error instanceof Error &&
      [
        "Use --apply to create the initial administrator.",
        "Set ADMIN_USERNAME and ADMIN_PASSWORD in the process environment.",
        "Invalid administrator credentials.",
      ].includes(error.message)
      ? error.message
      : "Administrator bootstrap failed; check configuration and database access.",
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
