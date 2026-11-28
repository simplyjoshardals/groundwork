import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * The social image's constants. The image is drawn by Satori, which cannot
 * read CSS variables, so the colours and shadows are literals here: the
 * light-mode tokens of `app/globals.css`, copied.
 * `tests/unit/token-sync.test.ts` fails if they drift. Light mode only: a link
 * preview has no theme.
 */
export const OG_SIZE = { width: 1200, height: 630 } as const;

export const OG_COLORS = {
  bg: "#f5f1e8",
  surface: "#fcfaf4",
  sunken: "#ede8db",
  ink: "#1e1b16",
  muted: "#6b645a",
  line: "#e2dbcb",
  accent: "#1f5a4a",
  accentSoft: "#e3eee8",
  highlight: "rgba(243, 213, 104, 0.45)",
  shadowCard:
    "0 1px 2px rgba(30, 27, 22, 0.06), 0 4px 12px rgba(30, 27, 22, 0.05)",
  shadowPop:
    "0 2px 6px rgba(30, 27, 22, 0.08), 0 12px 28px rgba(30, 27, 22, 0.1)",
} as const;

export interface OgFont {
  name: string;
  data: Buffer;
  weight: 400 | 600;
  style: "normal";
}

/** Where the font files live, relative to the project root (the build's cwd). */
const FONT_DIR = path.join(process.cwd(), "lib", "brand", "fonts");

/**
 * The three families the site uses, as WOFF files bundled with the repo
 * (`lib/brand/fonts/`, SIL OFL). Satori reads TTF, OTF and WOFF but not WOFF2,
 * and `next/font` does not expose its files. They are read from disk (Node's
 * `fetch` cannot read a `file:` URL, so the `new URL(..., import.meta.url)`
 * pattern does not work in the Node runtime). A missing file throws, so the
 * build fails loudly instead of quietly drawing the image in a fallback font.
 */
export async function loadOgFonts(): Promise<OgFont[]> {
  const read = (file: string) => readFile(path.join(FONT_DIR, file));
  const [serif400, serif600, sans400, mono400] = await Promise.all([
    read("newsreader-latin-400-normal.woff"),
    read("newsreader-latin-600-normal.woff"),
    read("instrument-sans-latin-400-normal.woff"),
    read("geist-mono-latin-400-normal.woff"),
  ]);
  return [
    { name: "Newsreader", data: serif400, weight: 400, style: "normal" },
    { name: "Newsreader", data: serif600, weight: 600, style: "normal" },
    { name: "Instrument Sans", data: sans400, weight: 400, style: "normal" },
    { name: "Geist Mono", data: mono400, weight: 400, style: "normal" },
  ];
}
