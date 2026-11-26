import { spawn } from "node:child_process";
import ffmpeg from "ffmpeg-static";
export const MAX_VIDEO_INPUT = 24 * 1024 * 1024;
export const MAX_VIDEO_OUTPUT = 8 * 1024 * 1024;
let active = false;
export class VideoInputError extends Error {}
export async function optimizeVideo(
  bytes: Buffer,
  type: string,
): Promise<Buffer> {
  const mp4 = bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp";
  const webm =
    bytes.length >= 4 &&
    bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  if (
    !bytes.length ||
    bytes.length > MAX_VIDEO_INPUT ||
    !((type === "video/mp4" && mp4) || (type === "video/webm" && webm))
  )
    throw new VideoInputError("نوع یا حجم ویدئو مجاز نیست.");
  if (!ffmpeg) throw new Error("Video encoder unavailable");
  const binary = ffmpeg;
  if (active)
    throw new VideoInputError(
      "پردازش ویدئوی دیگری در حال انجام است؛ دوباره تلاش کنید.",
    );
  active = true;
  try {
    return await new Promise<Buffer>((resolve, reject) => {
      const child = spawn(
        binary,
        [
          "-hide_banner",
          "-loglevel",
          "error",
          "-max_alloc",
          "268435456",
          "-protocol_whitelist",
          "pipe",
          "-i",
          "pipe:0",
          "-t",
          "30",
          "-map",
          "0:v:0",
          "-map",
          "0:a:0?",
          "-vf",
          "scale=w='min(1280,iw)':h='min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-threads",
          "1",
          "-crf",
          "28",
          "-maxrate",
          "900k",
          "-bufsize",
          "1800k",
          "-c:a",
          "aac",
          "-b:a",
          "64k",
          "-movflags",
          "frag_keyframe+empty_moov",
          "-f",
          "mp4",
          "pipe:1",
        ],
        { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] },
      );
      const parts: Buffer[] = [];
      let size = 0;
      let exceeded = false;
      const timer = setTimeout(() => {
        exceeded = true;
        child.kill();
      }, 45000);
      child.stdout.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_VIDEO_OUTPUT) {
          exceeded = true;
          child.kill();
        } else parts.push(chunk);
      });
      child.stdin.on("error", () => {});
      child.on("error", () => {
        clearTimeout(timer);
        reject(new Error("Video encoder unavailable"));
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (code !== 0 || exceeded || size === 0)
          reject(new VideoInputError("ویدئو خراب است یا پردازش آن ممکن نشد."));
        else resolve(Buffer.concat(parts, size));
      });
      child.stdin.end(bytes);
    });
  } finally {
    active = false;
  }
}
