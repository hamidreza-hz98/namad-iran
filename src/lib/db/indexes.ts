import { connectDatabase } from "./connect";
import { models } from "./models";
import { authModels } from "@/lib/auth/models";
import { Media } from "@/lib/media/model";
import { MessageAttachment } from "@/lib/attachments/model";
import { HomeVideo } from "@/lib/video/model";

/** Explicitly create missing declared indexes; never drops existing indexes. */
export async function ensureIndexes() {
  await connectDatabase();
  for (const model of [
    ...models,
    ...authModels,
    Media,
    MessageAttachment,
    HomeVideo,
  ])
    await model.createIndexes();
}
