export function safeExternalUrl(value: string): string {
  if (!value || value.length > 2048 || /[\s\\\u0000-\u001f\u007f]/u.test(value))
    return "";
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !url.hostname ||
      url.username ||
      url.password
    )
      return "";
    return url.href;
  } catch {
    return "";
  }
}
export function safeEmail(value: string): string {
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value) &&
    value.length <= 254
    ? value
    : "";
}
export function safePhone(value: string): string {
  const digits = value.replace(/[۰-۹٠-٩]/g, (digit) =>
    String(
      "۰۱۲۳۴۵۶۷۸۹".includes(digit)
        ? "۰۱۲۳۴۵۶۷۸۹".indexOf(digit)
        : "٠١٢٣٤٥٦٧٨٩".indexOf(digit),
    ),
  );
  if (!/^[+\d\s()\-]{5,30}$/.test(digits)) return "";
  const normalized = digits.replace(/[\s()\-]/g, "");
  return /^\+?\d{5,20}$/.test(normalized) ? normalized : "";
}
