/**
 * post-image.ts — 記事の画像を端末で縮める (post.md P-32)。長い辺 1600px・WebP・1 枚 1MB 前後まで質を下げる。動く GIF は 1 枚目だけ。
 * サーバーは縮め直さない (CPU 10ms) ので、ここで必ず 1,200,000 バイト (P-41) の内にして送る。WebP に書けないブラウザは JPEG
 */
const LONG = 1600;
const AIM = 1_000_000;
const MAX = 1_200_000;
export const IMAGE_TYPES = ["image/webp", "image/png", "image/jpeg", "image/gif"];

export type Shrunk = { blob: Blob; w: number; h: number };
export type ShrinkError = "type" | "read" | "big";

function toBlob(c: HTMLCanvasElement, type: string, q: number): Promise<Blob | null> {
  return new Promise((r) => c.toBlob(r, type, q));
}

/** 縮める。読めない・縮めても大きい時は訳 */
export async function shrinkImage(file: File): Promise<Shrunk | ShrinkError> {
  if (!IMAGE_TYPES.includes(file.type)) return "type";
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { return "read"; } // GIF は 1 枚目
  try {
    let scale = Math.min(1, LONG / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    for (let round = 0; round < 4; round++, scale *= 0.75) {
      const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
      c.width = w; c.height = h;
      const g = c.getContext("2d");
      if (!g) return "read";
      g.fillStyle = "#fff"; // 透明は白い紙面に合わせる (JPEG になった時に黒くしない)
      g.fillRect(0, 0, w, h);
      g.drawImage(bmp, 0, 0, w, h);
      for (const q of [0.85, 0.75, 0.65, 0.55, 0.45]) {
        let b = await toBlob(c, "image/webp", q);
        if (!b || b.type !== "image/webp") b = await toBlob(c, "image/jpeg", q);
        if (b && b.size <= AIM) return { blob: b, w, h };
        if (b && q === 0.45 && b.size <= MAX) return { blob: b, w, h };
      }
    }
    return "big";
  } finally { bmp.close(); }
}
