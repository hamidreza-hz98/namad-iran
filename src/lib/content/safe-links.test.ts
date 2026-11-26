import { describe, expect, it } from "vitest";
import { safeEmail, safeExternalUrl, safePhone } from "./safe-links";
describe("safe links", () => {
  it("accepts HTTPS links without credentials and rejects unsafe schemes, controls and backslashes", () => {
    expect(safeExternalUrl("https://example.com/path?q=ok")).toBe(
      "https://example.com/path?q=ok",
    );
    for (const link of [
      "javascript:alert(1)",
      "data:text/html,1",
      "http://example.com",
      "//example.com",
      "https://user:pass@example.com",
      "https://example.com\\@evil.test",
      "https://example.com/\nfoo",
    ])
      expect(safeExternalUrl(link)).toBe("");
  });
  it("validates email and normalizes Persian and Arabic digits in phone links", () => {
    expect(safeEmail("info@example.com")).toBe("info@example.com");
    expect(safeEmail("x@example.com?subject=bad")).toBe("");
    expect(safePhone("+۹۸ (۲۱) ۱۲۳۴۵۶۷۸")).toBe("+982112345678");
    expect(safePhone("٠٢١-١٢٣٤٥٦٧٨")).toBe("02112345678");
    for (const number of ["12;123456", "123+456", "123", "++123456"])
      expect(safePhone(number)).toBe("");
  });
});
