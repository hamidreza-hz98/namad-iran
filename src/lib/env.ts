import { z } from "zod";

const mongoUri = z
  .string()
  .refine(
    (value) => /^mongodb(?:\+srv)?:\/\/[^/\s?#]+(?:[/?#]|$)/.test(value),
    {
      message: "MONGODB_URI must use mongodb:// or mongodb+srv://",
    },
  );

/** Validate lazily: the static shell does not require a database. */
export function getDatabaseEnv(
  env: { MONGODB_URI?: string } = { MONGODB_URI: process.env.MONGODB_URI },
) {
  const parsed = mongoUri.safeParse(env.MONGODB_URI);
  if (!parsed.success)
    throw new Error("A valid MONGODB_URI is required for database features.");
  return { mongodbUri: parsed.data };
}
