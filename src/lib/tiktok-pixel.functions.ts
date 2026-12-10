import { createServerFn } from "@tanstack/react-start";

// Pixel IDs are public identifiers (they appear in every page's tag); only the ID is returned.
export const getTikTokPixelId = createServerFn({ method: "GET" }).handler(async () => {
  const id = process.env["TIKTOK_PIXEL_ID"]?.trim();
  return { id: id && /^[A-Z0-9]{10,40}$/i.test(id) ? id : null };
});
