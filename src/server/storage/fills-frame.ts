const SIDE = 64;
/** The ring of pixels along the edge that is looked at. */
const RING = 2;
/** From here on a pixel counts as the white of a studio picture. */
const WHITE = 236;

/**
 * Whether a picture is a scene that runs to its edges (a desk, a close-up). A studio picture has a white or see-through edge
 * nearly all the way round; a product that touches one side does not make it a scene.
 */
export async function fillsFrame(bytes: Uint8Array): Promise<boolean> {
  const { default: sharp } = await import("sharp");
  const pixels = await sharp(bytes)
    .flatten({ background: "#fff" })
    .toColourspace("srgb")
    .resize(SIDE, SIDE, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer();
  let edge = 0;
  let white = 0;
  for (let y = 0; y < SIDE; y += 1)
    for (let x = 0; x < SIDE; x += 1) {
      if (x >= RING && x < SIDE - RING && y >= RING && y < SIDE - RING) continue;
      const at = (y * SIDE + x) * 3;
      edge += 1;
      if (Math.min(pixels[at]!, pixels[at + 1]!, pixels[at + 2]!) >= WHITE) white += 1;
    }
  return white / edge < 0.5;
}
