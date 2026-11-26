"use client";
import { RichContent } from "./rich-content";
import { siteText } from "@/lib/content/site-copy";
import { usePublicCopy } from "@/components/public-copy-provider";
import { useState, useSyncExternalStore } from "react";
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
const subscribeReady = () => () => {};
const clientReady = () => true;
const serverNotReady = () => false;
type Choice = { id: string; title: string; slug: string };
type Choices = { products: Choice[]; services: Choice[]; industries: Choice[] };
type Preset = {
  type: "product" | "service";
  id: string;
  title: string;
  slug: string;
};
export function InboundForm({
  type,
  choices,
  preset,
}: {
  type: "contact" | "consultation" | "inquiry";
  choices?: Choices;
  preset?: Preset;
}) {
  const editableCopy = usePublicCopy();
  const [selection, setSelection] = useState(
    preset ? `${preset.type}:${preset.id}` : "",
  );
  const [sourcePath, setSourcePath] = useState(
    preset
      ? `/${preset.type === "product" ? "products" : "services"}/${preset.slug}`
      : "",
  );
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState("");
  const ready = useSyncExternalStore(
    subscribeReady,
    clientReady,
    serverNotReady,
  );
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const options = [
    ...(choices?.products || []).map((item) => ({
      ...item,
      type: "product" as const,
    })),
    ...(choices?.services || []).map((item) => ({
      ...item,
      type: "service" as const,
    })),
  ];
  if (
    preset &&
    !options.some(
      (option) => option.id === preset.id && option.type === preset.type,
    )
  )
    options.unshift(preset);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || busy) return;
    // Read the live DOM values, including text entered before hydration or by autofill.
    const values = new FormData(event.currentTarget);
    const text = (key: string) => String(values.get(key) || "");
    setBusy(true);
    setError("");
    setFields({});
    const [kind, id] = selection.split(":");
    try {
      const payload = {
        type,
        name: text("name"),
        contact: text("contact"),
        body: text("body"),
        productType: type === "consultation" ? text("productType") : "",
        industryName: type === "consultation" ? text("industryName") : "",
        product: kind === "product" ? id : "",
        service: kind === "service" ? id : "",
        sourcePath,
        website: text("website"),
      };
      let requestBody: BodyInit;
      let headers: HeadersInit | undefined;
      if (files.length) {
        const data = new FormData();
        data.set("payload", JSON.stringify(payload));
        files.forEach((file) => data.append("files", file));
        requestBody = data;
      } else {
        requestBody = JSON.stringify(payload);
        headers = { "content-type": "application/json" };
      }
      const response = await fetch("/api/forms", {
        method: "POST",
        headers,
        body: requestBody,
      });
      const data = await response.json();
      if (!response.ok) {
        setFields(data.fields || {});
        throw new Error(
          data.error ||
            siteText(editableCopy, "4b0aff9a05e7e8eb", "ارسال انجام نشد."),
        );
      }
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : siteText(
              editableCopy,
              "0c71b779d33e889e",
              "ارسال انجام نشد؛ دوباره تلاش کنید.",
            ),
      );
    } finally {
      setBusy(false);
    }
  }
  if (success)
    return (
      <Alert severity="success" role="status">
        {siteText(
          editableCopy,
          "48d608a0842fb3b4",
          "درخواست شما ثبت شد. از همراهی شما سپاسگزاریم.",
        )}{" "}
      </Alert>
    );
  const field = (key: string) => ({
    error: !!fields[key],
    helperText: fields[key],
  });
  return (
    <Box component="form" onSubmit={submit} className="inbound-form" noValidate>
      <Stack spacing={2.5}>
        {error && (
          <Alert severity="error" role="alert">
            {error}
          </Alert>
        )}
        <TextField
          required
          label={siteText(
            editableCopy,
            "61878a795ae9c754",
            "نام و نام خانوادگی",
          )}
          name="name"
          {...field("name")}
          autoComplete="name"
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />
        <TextField
          required
          label={siteText(
            editableCopy,
            "3aa02c33f460a17b",
            "شماره تلفن یا ایمیل",
          )}
          name="contact"
          {...field("contact")}
          slotProps={{ htmlInput: { maxLength: 254, dir: "auto" } }}
        />
        {type !== "contact" && (
          <TextField
            select
            label={siteText(
              editableCopy,
              "eb0445bd178d30fc",
              "محصول یا خدمت مرتبط (اختیاری)",
            )}
            value={selection}
            onChange={(e) => {
              setSelection(e.target.value);
              setSourcePath("");
            }}
            helperText={siteText(
              editableCopy,
              "aa8a7946ccc01def",
              "اگر موضوع مشخص است، آن را انتخاب کنید.",
            )}
          >
            <MenuItem value="">
              {siteText(editableCopy, "ad26a7dfd676af91", "بدون انتخاب")}
            </MenuItem>
            {options.map((item) => (
              <MenuItem
                key={`${item.type}:${item.id}`}
                value={`${item.type}:${item.id}`}
              >
                {item.type === "product"
                  ? siteText(editableCopy, "d75931d64bc79885", "محصول")
                  : siteText(editableCopy, "4329425b316e2538", "خدمت")}{" "}
                · {item.title}
              </MenuItem>
            ))}
          </TextField>
        )}
        {type === "consultation" && (
          <>
            <TextField
              required
              label={siteText(
                editableCopy,
                "7772cfdcec37d3ac",
                "نوع محصول یا بسته‌بندی",
              )}
              name="productType"
              {...field("productType")}
              slotProps={{ htmlInput: { maxLength: 200 } }}
            />
            <TextField
              required
              label={siteText(editableCopy, "e627877f55eaad14", "صنعت")}
              name="industryName"
              {...field("industryName")}
              slotProps={{
                htmlInput: { maxLength: 200, list: "industry-options" },
              }}
            />
            <datalist id="industry-options">
              {choices?.industries.map((item) => (
                <option key={item.id} value={item.title} />
              ))}
            </datalist>
          </>
        )}
        <TextField
          required
          label={
            type === "contact"
              ? siteText(editableCopy, "d1ce470733246114", "پیام شما")
              : siteText(editableCopy, "889ecde9ca06a725", "شرح نیاز یا پروژه")
          }
          multiline
          minRows={5}
          name="body"
          {...field("body")}
          slotProps={{ htmlInput: { maxLength: 10000 } }}
        />
        {type !== "contact" && (
          <Box>
            <Typography
              component="label"
              htmlFor={`attachments-${type}`}
              sx={{ display: "block", mb: 1 }}
            >
              {siteText(
                editableCopy,
                "77c736dd50259689",
                "پیوست فایل (اختیاری)",
              )}{" "}
            </Typography>
            <input
              id={`attachments-${type}`}
              type="file"
              disabled={!ready || busy}
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              multiple
              onChange={(event) => {
                const selected = Array.from(event.currentTarget.files || []);
                if (
                  selected.length > 3 ||
                  selected.some(
                    (file) => !file.size || file.size > 4 * 1024 * 1024,
                  ) ||
                  selected.reduce((total, file) => total + file.size, 0) >
                    8 * 1024 * 1024
                ) {
                  setFiles([]);
                  setFileError(
                    siteText(
                      editableCopy,
                      "5942f9b66bec009e",
                      "حداکثر ۳ فایل، هر فایل ۴ مگابایت و مجموعاً ۸ مگابایت مجاز است.",
                    ),
                  );
                  event.currentTarget.value = "";
                } else {
                  setFiles(selected);
                  setFileError("");
                }
              }}
              aria-describedby={`attachment-hint-${type}`}
            />
            <Typography
              id={`attachment-hint-${type}`}
              variant="body2"
              color="text.secondary"
              sx={{ mt: 1 }}
            >
              {siteText(
                editableCopy,
                "1abea76d1f385916",
                "JPEG، PNG، WebP یا PDF؛ حداکثر ۳ فایل، هر فایل ۴ و در مجموع ۸ مگابایت.",
              )}{" "}
            </Typography>
            {fileError && (
              <Alert severity="error" role="alert">
                {fileError}
              </Alert>
            )}
            {files.length > 0 && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                {files.map((file) => file.name).join("، ")}
              </Typography>
            )}
          </Box>
        )}
        <div className="form-honeypot" aria-hidden="true">
          <label htmlFor={`website-${type}`}>
            {siteText(editableCopy, "f01001167df48cea", "وب‌سایت")}
          </label>
          <input
            id={`website-${type}`}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
        <Typography component="div" variant="body2" color="text.secondary">
          <RichContent
            value={siteText(
              editableCopy,
              "6c53dd0564ebc164",
              "اطلاعات این فرم برای بررسی و پیگیری درخواست شما در اختیار نماد ایران قرار می‌گیرد.",
            )}
          />
        </Typography>
        {!ready && (
          <Typography role="status" variant="body2">
            در حال آماده‌سازی فرم…
          </Typography>
        )}
        <Button type="submit" variant="contained" disabled={!ready || busy}>
          {busy
            ? siteText(editableCopy, "8c09e1cae44570f5", "در حال ارسال…")
            : type === "contact"
              ? siteText(editableCopy, "872b4476f146689c", "ارسال پیام")
              : type === "consultation"
                ? siteText(
                    editableCopy,
                    "e8284fbb2e4b177c",
                    "ثبت درخواست مشاوره",
                  )
                : siteText(
                    editableCopy,
                    "874ea5a9edb302d4",
                    "ثبت درخواست استعلام",
                  )}
        </Button>
      </Stack>
    </Box>
  );
}
