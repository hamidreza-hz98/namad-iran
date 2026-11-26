import mongoose from "mongoose";
import { connectDatabase } from "../src/lib/db/connect";
import { Category, Product, Project, Service } from "../src/lib/db/models";
import { searchTokens } from "../src/lib/content/search-normalize";
if (!process.argv.includes("--apply")) {
  console.error(
    "Search reindex requires --apply and an explicitly verified MONGODB_URI.",
  );
  process.exitCode = 1;
} else {
  try {
    await connectDatabase();
    let updated = 0,
      conflicts = 0;
    for (const model of [Category, Product, Project, Service]) {
      const cursor = model
        .find({})
        .select("title shortDescription description updatedAt")
        .lean()
        .cursor();
      for await (const item of cursor) {
        const result = await model.updateOne(
          { _id: item._id, updatedAt: item.updatedAt },
          {
            $set: {
              searchTokens: searchTokens(
                item.title || "",
                item.shortDescription || "",
                item.description || "",
              ),
            },
          },
          { timestamps: false },
        );
        if (result.matchedCount) updated++;
        else conflicts++;
      }
    }
    console.log(
      `Search index updated: ${updated}; concurrently changed: ${conflicts}.`,
    );
    if (conflicts) process.exitCode = 1;
  } catch {
    console.error("Search reindex failed; verify the database and retry.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
