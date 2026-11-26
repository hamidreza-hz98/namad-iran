import mongoose from "mongoose";
import { ensureIndexes } from "../src/lib/db/indexes";

if (!process.argv.includes("--apply")) {
  console.error(
    "Index creation requires --apply and MONGODB_URI in the environment.",
  );
  process.exitCode = 1;
} else {
  try {
    await ensureIndexes();
    console.log("Declared indexes created or already present.");
  } catch {
    console.error(
      "Index creation failed. Check database access, duplicate data and index definitions.",
    );
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
