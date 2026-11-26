import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { getDatabaseEnv } from "@/lib/env";
import { formChoices } from "./inbound";
const choices = unstable_cache(
  async (scope: string) => {
    void scope;
    return formChoices();
  },
  ["inbound-choices-v1"],
  { tags: ["public-form-choices"], revalidate: 300 },
);
export function cachedFormChoices() {
  return choices(
    createHash("sha256").update(getDatabaseEnv().mongodbUri).digest("hex"),
  );
}
