"use client";
import { usePublicCopy } from "./public-copy-provider";
import { siteText } from "@/lib/content/site-copy";
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";
export function GlassCard({ children }: { children: React.ReactNode }) {
  return (
    <Card className="glass-card" elevation={0}>
      <CardContent
        sx={{ p: { xs: 3, md: 4 }, "&:last-child": { pb: { xs: 3, md: 4 } } }}
      >
        {children}
      </CardContent>
    </Card>
  );
}
export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Box className="state-box">
      <span className="state-symbol" aria-hidden="true">
        ◇
      </span>
      <Typography component="h3" variant="h6">
        {title}
      </Typography>
      <Typography color="text.secondary">{description}</Typography>
    </Box>
  );
}
export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <Box className="state-box" role="alert">
      <Typography component="h3" variant="h6">
        نمایش اطلاعات ممکن نشد
      </Typography>
      <Typography color="text.secondary">لطفاً دوباره تلاش کنید.</Typography>
      <Button variant="outlined" onClick={onRetry}>
        تلاش دوباره
      </Button>
    </Box>
  );
}
export function LoadingState() {
  const editableCopy = usePublicCopy();
  return (
    <Box
      className="state-box"
      role="status"
      aria-label={siteText(editableCopy, "487e217e3d724269", "در حال بارگذاری")}
    >
      <Skeleton variant="rounded" width="100%" height={26} />
      <Skeleton variant="text" width="80%" />
      <Skeleton variant="text" width="55%" />
    </Box>
  );
}
export function ExampleDialog() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>
        باز کردن پنجره نمونه
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="example-dialog-title"
        aria-describedby="example-dialog-description"
      >
        <DialogTitle id="example-dialog-title">پنجره نمونه</DialogTitle>
        <DialogContent>
          <DialogContentText id="example-dialog-description">
            این پنجره برای بررسی راست‌چین بودن، دسترسی با صفحه‌کلید و نمایش
            شیشه‌ای طراحی شده است.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)} autoFocus>
            بستن
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <Stack spacing={1} sx={{ mb: 4 }}>
      <Typography className="eyebrow">{eyebrow}</Typography>
      <Typography component="h2" variant="h4" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
      {description && (
        <Typography color="text.secondary">{description}</Typography>
      )}
    </Stack>
  );
}
