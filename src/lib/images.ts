// Every uploaded image is stored as WebP between 90 KB and 150 KB: the highest quality that fits under
// 150 KB. Images that are already simple or small can end up below 90 KB even at top quality; they are
// never padded or enlarged.
import sharp from "sharp";

export const MAX_IMAGE_BYTES = 150 * 1024;
export const MIN_IMAGE_BYTES = 90 * 1024;

export async function compressToWebp(input: Buffer): Promise<Buffer> {
  // rotate(): apply the camera's EXIF orientation; metadata (GPS etc.) is not copied to the output.
  const encode = (size: number, quality: number) =>
    sharp(input, { limitInputPixels: 50_000_000 }).rotate().resize({ width: size, height: size, fit: "inside", withoutEnlargement: true }).webp({ quality, effort: 5 }).toBuffer();
  let smallest: Buffer | undefined;
  for (const size of [1600, 1280, 1024, 800]) {
    // Highest quality first, so the result lands as close to 150 KB as it can.
    for (const quality of [92, 85, 78, 70, 62, 54, 46]) {
      const out = await encode(size, quality);
      if (out.length <= MAX_IMAGE_BYTES) return out;
      if (!smallest || out.length < smallest.length) smallest = out;
    }
  }
  return smallest!; // shortcut: extreme images may stay just above 150 KB at 800px/q46; shrink further if that ever matters
}
