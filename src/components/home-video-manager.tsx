"use client";
import { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import { GlassCard } from "./ui";
type Video = { filename: string; size: number; published: boolean };
export function HomeVideoManager() {
  const [video, setVideo] = useState<Video | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const refresh = useCallback(async () => {
    const res = await fetch("/api/admin/home-video", { cache: "no-store" });
    if (!res.ok) throw new Error("دریافت وضعیت ویدئو ممکن نشد.");
    setVideo((await res.json()).video);
  }, []);
  useEffect(() => {
    void Promise.resolve()
      .then(refresh)
      .catch(() => setMessage("دریافت وضعیت ویدئو ممکن نشد."));
  }, [refresh]);
  async function action(method: "POST" | "PATCH" | "DELETE") {
    if (method === "POST" && !file) return;
    setBusy(true);
    setMessage("");
    try {
      const options: RequestInit =
        method === "POST" && file
          ? { method, headers: { "content-type": file.type }, body: file }
          : method === "PATCH"
            ? {
                method,
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ published: !video?.published }),
              }
            : { method };
      const res = await fetch("/api/admin/home-video", options);
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setFile(null);
      await refresh();
      setMessage(
        method === "POST"
          ? "ویدئو پردازش و به صورت خصوصی ذخیره شد."
          : method === "DELETE"
            ? "ویدئو حذف شد."
            : "وضعیت ویدئو تغییر کرد.",
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "عملیات ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <GlassCard>
      <Stack spacing={2}>
        <Typography component="h2" variant="h5">
          ویدئوی صفحه اصلی
        </Typography>
        <Typography color="text.secondary">
          MP4 یا WebM تا ۲۴ مگابایت؛ حداکثر ۳۰ ثانیه نخست به MP4 بهینه تبدیل
          می‌شود. ویدئوی جدید ابتدا خصوصی است و جایگزین ویدئوی قبلی می‌شود.
        </Typography>
        <Box>
          <Button variant="outlined" component="label">
            انتخاب ویدئو
            <input
              type="file"
              className="visually-hidden-file"
              accept="video/mp4,video/webm"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </Button>
        </Box>
        <Typography>{file?.name || "ویدئویی انتخاب نشده است."}</Typography>
        <Box>
          <Button
            type="button"
            disabled={!file || busy}
            variant="contained"
            onClick={() => void action("POST")}
          >
            {busy ? "در حال پردازش…" : "بارگذاری و پردازش"}
          </Button>
        </Box>
        {video && (
          <>
            <Typography>
              ویدئوی ذخیره‌شده · {(video.size / 1048576).toFixed(1)} MB ·{" "}
              {video.published ? "منتشرشده" : "خصوصی"}
            </Typography>
            <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
              <Button
                type="button"
                disabled={busy}
                onClick={() => void action("PATCH")}
              >
                {video.published ? "عدم نمایش" : "انتشار در صفحه اصلی"}
              </Button>
              <Button
                type="button"
                color="error"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("ویدئوی ذخیره‌شده حذف شود؟"))
                    void action("DELETE");
                }}
              >
                حذف ویدئو
              </Button>
            </Stack>
          </>
        )}
        {message && (
          <Alert severity="info" role="status">
            {message}
          </Alert>
        )}
      </Stack>
    </GlassCard>
  );
}
