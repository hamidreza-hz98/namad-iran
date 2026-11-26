import { describe, expect, it } from "vitest";
import { getContrastRatio } from "@mui/material/styles";
import { compile, middleware, prefixer, serialize, stringify } from "stylis";
import rtlPlugin from "@mui/stylis-plugin-rtl";
import { theme, tokens } from "./theme";

describe("RTL design foundation", () => {
  it("mirrors directional Emotion CSS while keeping prefixing enabled", () => {
    const result = serialize(
      compile(".sample{margin-left:12px}"),
      middleware([prefixer, rtlPlugin, stringify]),
    );
    expect(result).toContain("margin-right:12px");
  });
  it("uses RTL and readable primary text and buttons", () => {
    expect(theme.direction).toBe("rtl");
    expect(
      getContrastRatio(tokens.colors.text, tokens.colors.canvas),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio(tokens.colors.muted, tokens.colors.surface),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      getContrastRatio("#18211d", tokens.colors.gold),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
