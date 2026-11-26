import { PDFDocument, PDFArray, PDFDict, PDFName, PDFStream } from "pdf-lib";
import { ContentError } from "@/lib/content/taxonomy";
import { processImage, MediaInputError } from "@/lib/media/service";
export const MAX_ATTACHMENTS = 3;
export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 8 * 1024 * 1024;
export const MAX_MULTIPART_BYTES = MAX_TOTAL_BYTES + 128 * 1024;
const mimeByExtension: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};
const blockedPdfNames = new Set([
  "JavaScript",
  "JS",
  "Launch",
  "EmbeddedFile",
  "EmbeddedFiles",
  "Filespec",
  "OpenAction",
  "AA",
  "AcroForm",
  "RichMedia",
  "SubmitForm",
  "ImportData",
  "GoToR",
  "GoToE",
  "URI",
  "XFA",
  "Collection",
]);
function safeBase(filename: string) {
  const base = filename
    .split(/[\\/]/)
    .pop()
    ?.normalize("NFKC")
    .replace(/[^\p{L}\p{N} ._-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .slice(0, 150);
  return base || "attachment";
}
async function checkPdf(bytes: Buffer) {
  if (
    !bytes.subarray(0, 8).toString("ascii").startsWith("%PDF-1.") &&
    !bytes.subarray(0, 8).toString("ascii").startsWith("%PDF-2.")
  )
    throw new ContentError(400, "ساختار فایل PDF معتبر نیست.");
  if (!/%%EOF\s*$/.test(bytes.subarray(-1024).toString("latin1")))
    throw new ContentError(400, "فایل PDF ناقص است.");
  try {
    const pdf = await PDFDocument.load(bytes, {
      throwOnInvalidObject: true,
      updateMetadata: false,
    });
    const pageCount = pdf.getPageCount();
    if (pdf.isEncrypted || pageCount < 1 || pageCount > 100)
      throw new Error("invalid pages");
    const seen = new Set<object>();
    let visited = 0;
    const inspect = (item: unknown, depth: number): void => {
      if (++visited > 100000 || depth > 100) throw new Error("complex PDF");
      if (!item || typeof item !== "object" || seen.has(item)) return;
      seen.add(item);
      if (item instanceof PDFName && blockedPdfNames.has(item.decodeText()))
        throw new Error("active PDF");
      if (item instanceof PDFStream) inspect(item.dict, depth + 1);
      else if (item instanceof PDFDict)
        for (const [key, value] of item.entries()) {
          inspect(key, depth + 1);
          inspect(value, depth + 1);
        }
      else if (item instanceof PDFArray)
        for (const value of item.asArray()) inspect(value, depth + 1);
    };
    for (const [, object] of pdf.context.enumerateIndirectObjects())
      inspect(object, 0);
  } catch {
    throw new ContentError(
      400,
      "فایل PDF خراب، رمزگذاری‌شده یا دارای محتوای فعال و پشتیبانی‌نشده است.",
    );
  }
}
export async function prepareAttachments(files: File[]) {
  if (
    files.length > MAX_ATTACHMENTS ||
    files.some((file) => !file.size || file.size > MAX_ATTACHMENT_BYTES) ||
    files.reduce((sum, file) => sum + file.size, 0) > MAX_TOTAL_BYTES
  )
    throw new ContentError(
      400,
      "حداکثر ۳ فایل، هر فایل ۴ مگابایت و مجموعاً ۸ مگابایت مجاز است.",
    );
  const prepared: {
    name: string;
    contentType: "image/webp" | "application/pdf";
    size: number;
    data: Buffer;
  }[] = [];
  for (const file of files) {
    const name = safeBase(file.name);
    const extension = name.split(".").pop()?.toLowerCase() || "";
    const expected = mimeByExtension[extension];
    if (!expected || file.type.toLowerCase() !== expected)
      throw new ContentError(
        400,
        "فقط تصاویر JPEG، PNG، WebP و فایل PDF معتبر مجاز هستند.",
      );
    const bytes = Buffer.from(await file.arrayBuffer());
    if (expected === "application/pdf") {
      await checkPdf(bytes);
      prepared.push({
        name,
        contentType: "application/pdf",
        size: bytes.length,
        data: bytes,
      });
    } else {
      try {
        const processed = await processImage(bytes);
        if (processed.originalType !== expected)
          throw new ContentError(400, "نوع فایل با محتوای آن مطابقت ندارد.");
        const data = processed.variants.large.data;
        prepared.push({
          name: `${name.replace(/\.[^.]+$/, "") || "image"}.webp`,
          contentType: "image/webp",
          size: data.length,
          data,
        });
      } catch (error) {
        if (error instanceof MediaInputError)
          throw new ContentError(400, "تصویر خراب یا پشتیبانی‌نشده است.");
        throw error;
      }
    }
  }
  return prepared;
}
