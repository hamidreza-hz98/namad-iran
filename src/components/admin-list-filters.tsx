"use client";
import { useState } from "react";
import { Button, MenuItem, Stack, TextField } from "@mui/material";
import type { AdminListFilters } from "@/lib/content/admin-list-filter";

export const emptyAdminFilters: AdminListFilters = { title: "", status: "" };
export function AdminListFiltersForm({
  onApply,
}: {
  onApply: (filters: AdminListFilters) => void;
}) {
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<AdminListFilters["status"]>("");
  return (
    <Stack
      component="form"
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      onSubmit={(event) => {
        event.preventDefault();
        onApply({ title: title.trim(), status });
      }}
    >
      <TextField
        label="جست‌وجوی عنوان"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        slotProps={{ htmlInput: { maxLength: 120 } }}
      />
      <TextField
        select
        label="وضعیت"
        value={status}
        onChange={(event) =>
          setStatus(event.target.value as AdminListFilters["status"])
        }
        sx={{ minWidth: 160 }}
      >
        <MenuItem value="">همه وضعیت‌ها</MenuItem>
        <MenuItem value="draft">پیش‌نویس</MenuItem>
        <MenuItem value="published">منتشرشده</MenuItem>
        <MenuItem value="inactive">غیرفعال</MenuItem>
      </TextField>
      <Button type="submit" variant="outlined">
        اعمال فیلتر
      </Button>
      <Button
        type="button"
        onClick={() => {
          setTitle("");
          setStatus("");
          onApply(emptyAdminFilters);
        }}
      >
        پاک کردن فیلتر
      </Button>
    </Stack>
  );
}
