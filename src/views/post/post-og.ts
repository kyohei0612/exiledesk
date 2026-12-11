/**
 * post-og.ts — 人の記事の OGP の絵 (post.md P-98)。X・Discord は SVG を読まないので、P-27 の自動のサムネ (thumbSvg、一覧の札と同じ絵) を
 * 端末で 1200×630 の PNG にして、投稿が通った (公開した) 後に live の /post/og へ送る。読むページ (web の Worker) の og:image はその PNG。
 * 送れなくても投稿は済んでいる (絵は今の形 = 最初の画像かサイトの既定の絵のまま)。偽の口 (POST_FAKE) の時は送らない。
 * SVG を <img> で読むので字はその端末の字 (Web の字は使えない。日本語は Yu Gothic・Hiragino など、thumbSvg の font-family の後ろの方)。
 * 前からある記事の分は scripts/post-og-fill.mjs が同じ絵を Chrome で作って置く
 */
import { thumbSvg, type ThumbInput } from "./post-thumb";
import { putOg, POST_FAKE } from "./post-api";

export const OG_W = 1200;
export const OG_H = 630;

/** サムネの SVG → 1200×630 の PNG。描けない時は null */
export async function ogPng(p: ThumbInput): Promise<Blob | null> {
  const url = URL.createObjectURL(new Blob([thumbSvg({ ...p, small: false })], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    await new Promise<void>((ok, ng) => { img.onload = () => ok(); img.onerror = () => ng(new Error("svg")); img.src = url; });
    const c = document.createElement("canvas");
    c.width = OG_W; c.height = OG_H;
    const g = c.getContext("2d");
    if (!g) return null;
    g.drawImage(img, 0, 0, OG_W, OG_H);
    return await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}

/** 公開した記事の OGP の絵を作って送る (投稿の窓が公開の後に呼ぶ、待たなくてよい)。送れたら true */
export async function sendOg(p: ThumbInput): Promise<boolean> {
  if (POST_FAKE) return false;
  const png = await ogPng(p);
  if (!png) return false;
  const r = await putOg(p.id, png);
  return !("error" in r);
}
