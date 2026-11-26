import { execFileSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import ffmpeg from "ffmpeg-static";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import {
  GET as getAdmin,
  POST,
  PATCH,
  DELETE,
} from "@/app/api/admin/home-video/route";
import { GET as getVideo } from "@/app/api/home-video/route";
const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
let cookie = "";
function req(
  path: string,
  method = "GET",
  body?: BodyInit,
  type = "application/json",
  authorized = true,
  range = "",
) {
  return new NextRequest(origin + path, {
    method,
    headers: {
      origin,
      ...(authorized ? { cookie } : {}),
      ...(body ? { "content-type": type } : {}),
      ...(range ? { range } : {}),
    },
    body,
  });
}
describe.skipIf(!uri)("home video pipeline", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("video.admin", "testing-video-password");
    const res = await login(
      req(
        "/api/admin/login",
        "POST",
        JSON.stringify({
          username: "video.admin",
          password: "testing-video-password",
        }),
        "application/json",
        false,
      ),
    );
    cookie = `${sessionCookieName}=${res.cookies.get(sessionCookieName)?.value}`;
  });
  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("validates, converts, stores privately, publishes, serves ranges and deletes", async () => {
    expect(
      (
        await getAdmin(
          req(
            "/api/admin/home-video",
            "GET",
            undefined,
            "application/json",
            false,
          ),
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await POST(
          req(
            "/api/admin/home-video",
            "POST",
            new Uint8Array([1, 2, 3]),
            "video/mp4",
          ),
        )
      ).status,
    ).toBe(400);
    expect(ffmpeg).toBeTruthy();
    const source = execFileSync(ffmpeg!, [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "color=c=blue:s=320x240:d=1",
      "-c:v",
      "libx264",
      "-movflags",
      "frag_keyframe+empty_moov",
      "-f",
      "mp4",
      "pipe:1",
    ]);
    expect(
      (
        await POST(
          req(
            "/api/admin/home-video",
            "POST",
            new Uint8Array(source),
            "video/mp4",
          ),
        )
      ).status,
    ).toBe(201);
    const metadata = await (
      await getAdmin(req("/api/admin/home-video"))
    ).json();
    expect(metadata.video.published).toBe(false);
    expect(metadata.video.size).toBeGreaterThan(0);
    expect((await getVideo(req("/api/home-video"))).status).toBe(404);
    expect(
      (
        await PATCH(
          req(
            "/api/admin/home-video",
            "PATCH",
            JSON.stringify({ published: true }),
          ),
        )
      ).status,
    ).toBe(200);
    const partial = await getVideo(
      req(
        "/api/home-video",
        "GET",
        undefined,
        "application/json",
        false,
        "bytes=0-15",
      ),
    );
    expect(partial.status).toBe(206);
    expect(partial.headers.get("content-type")).toBe("video/mp4");
    expect((await partial.arrayBuffer()).byteLength).toBe(16);
    expect(
      (
        await getVideo(
          req(
            "/api/home-video",
            "GET",
            undefined,
            "application/json",
            false,
            "bytes=999999999-",
          ),
        )
      ).status,
    ).toBe(416);
    expect((await DELETE(req("/api/admin/home-video", "DELETE"))).status).toBe(
      200,
    );
    expect((await getVideo(req("/api/home-video"))).status).toBe(404);
  }, 60000);
});
