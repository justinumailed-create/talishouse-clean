import sharp from "sharp";
import { SHARE_OG_HEIGHT, SHARE_OG_WIDTH } from "@/lib/share/og-card";

const FALLBACK_BG = { r: 16, g: 28, b: 48 };

async function sampleCoverBackground(
  cover: Buffer,
): Promise<{ r: number; g: number; b: number }> {
  try {
    const { data, info } = await sharp(cover)
      .rotate()
      .resize(48, 48, { fit: "fill" })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const channels = info.channels;
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (let y = 0; y < info.height; y += 1) {
      for (let x = 0; x < info.width; x += 1) {
        const edge =
          x < 3 || y < 3 || x >= info.width - 3 || y >= info.height - 3;
        if (!edge) continue;
        const i = (y * info.width + x) * channels;
        r += data[i] ?? 0;
        g += data[i + 1] ?? 0;
        b += data[i + 2] ?? 0;
        count += 1;
      }
    }
    if (!count) return FALLBACK_BG;
    return {
      r: Math.round(r / count),
      g: Math.round(g / count),
      b: Math.round(b / count),
    };
  } catch {
    return FALLBACK_BG;
  }
}

/**
 * 1200x630 share card: the whole front cover, uncropped, centred on a
 * background sampled from the cover edges.
 */
export async function renderCoverOgCard(cover: Buffer): Promise<Buffer> {
  const background = await sampleCoverBackground(cover);
  const fitted = await sharp(cover)
    .rotate()
    .resize(SHARE_OG_WIDTH, SHARE_OG_HEIGHT, {
      fit: "inside",
      withoutEnlargement: false,
    })
    .png()
    .toBuffer();
  return sharp({
    create: {
      width: SHARE_OG_WIDTH,
      height: SHARE_OG_HEIGHT,
      channels: 3,
      background,
    },
  })
    .composite([{ input: fitted, gravity: "centre" }])
    .jpeg({ quality: 86 })
    .toBuffer();
}
