import { describe, expect, it } from "vitest";
import { loadOgFonts } from "@/lib/brand/og";

describe("loadOgFonts", () => {
  it("reads the four bundled font files, so a missing one fails here and not in the build", async () => {
    const fonts = await loadOgFonts();
    expect(fonts.map((font) => `${font.name} ${font.weight}`)).toEqual([
      "Newsreader 400",
      "Newsreader 600",
      "Instrument Sans 400",
      "Geist Mono 400",
    ]);
    for (const font of fonts) {
      expect(font.data.byteLength).toBeGreaterThan(5_000);
    }
  });
});
