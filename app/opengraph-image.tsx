import { ImageResponse } from "next/og";
import { OG_SIZE, loadOgFonts } from "@/lib/brand/og";
import { OgCard } from "@/lib/brand/og-card";

export const alt = "Groundwork: ask your documents, see the source";
export const size = OG_SIZE;
export const contentType = "image/png";

/**
 * The social image (DESIGN §2). Static: generated once at build time. The
 * drawing is `lib/brand/og-card.tsx`; the fonts are bundled files, so the
 * image never depends on the network.
 */
export default async function OpengraphImage() {
  return new ImageResponse(<OgCard />, { ...size, fonts: await loadOgFonts() });
}
