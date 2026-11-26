"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  Stack,
  SvgIcon,
  TextField,
  Typography,
} from "@mui/material";
import { GlassCard } from "./ui";
export function AdminLogin() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: data.get("username"),
          password: data.get("password"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "ورود ممکن نشد.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <Box className="auth-wrap">
        <Link href="/" className="brand auth-brand">
          <span className="brand-mark" aria-hidden="true">
            ن
          </span>
          <span>
            نماد ایران<small>چاپ و بسته‌بندی</small>
          </span>
        </Link>
        <GlassCard>
          <Typography className="eyebrow">فضای اختصاصی مدیریت</Typography>
          <Typography
            component="h1"
            variant="h4"
            sx={{ fontWeight: 700, mt: 1, mb: 1 }}
          >
            خوش آمدید
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            برای مدیریت محتوای سایت وارد حساب خود شوید.
          </Typography>
          <Box component="form" onSubmit={submit}>
            <Stack spacing={2.5}>
              <TextField
                name="username"
                label="نام کاربری"
                autoComplete="username"
                required
                slotProps={{ htmlInput: { dir: "ltr", maxLength: 128 } }}
              />
              <TextField
                name="password"
                label="رمز عبور"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                slotProps={{
                  htmlInput: { dir: "ltr", maxLength: 128 },
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={
                            showPassword
                              ? "پنهان کردن رمز عبور"
                              : "نمایش رمز عبور"
                          }
                          aria-pressed={showPassword}
                          onClick={() => setShowPassword((visible) => !visible)}
                          onMouseDown={(event) => event.preventDefault()}
                          edge="end"
                        >
                          <SvgIcon aria-hidden="true">
                            <path d="M12 4.5c-5 0-9.27 3.11-11 7.5 1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5Zm0 12.5a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
                            {showPassword && (
                              <path d="M3.27 2 2 3.27l18.73 18.73L22 20.73z" />
                            )}
                          </SvgIcon>
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
              {error && (
                <Typography role="alert" color="error.light">
                  {error}
                </Typography>
              )}
              <Button type="submit" variant="contained" disabled={busy}>
                {busy ? "در حال ورود…" : "ورود به پنل"}
              </Button>
            </Stack>
          </Box>
        </GlassCard>
        <Typography color="text.secondary" sx={{ textAlign: "center", mt: 3 }}>
          دسترسی به این بخش ویژه مدیر سایت است.
        </Typography>
      </Box>
    </main>
  );
}
