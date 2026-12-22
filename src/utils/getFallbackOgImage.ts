import sharp from "sharp";

// Keep the PNG endpoints available when the font provider is offline.
export async function getFallbackOgImage() {
  const png = await sharp("public/default-og.jpg").png().toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
