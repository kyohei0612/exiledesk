/**
 * admin/fingerprint.mjs — 管理画面のサーバーの台本の指紋 (system.md Y-110)。
 *   scripts/admin/*.mjs の中身から作る。立った時の指紋と今のファイルの指紋が違えば、そのサーバーは古い (台本が変わった後も立ち続けている)。
 *   アイコンの立ち上げ (launch.mjs) は古いサーバーを止めて立て直し、画面は上の帯で知らせる (ブラック 12-06: 古い server.mjs --idle が新しい画面の道を知らず「その道は無い」)。
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

export function codeSig() {
  const h = createHash("sha1");
  for (const n of readdirSync(HERE).filter((f) => f.endsWith(".mjs")).sort()) {
    h.update(n).update("\0");
    try { h.update(readFileSync(join(HERE, n))); } catch { /* 消えた物は名前だけ */ }
  }
  return h.digest("hex").slice(0, 12);
}

let cached = { at: 0, sig: "" };
/** 何度も呼ばれる所 (上の帯の読み) 用。5 秒は前の値 */
export function codeSigCached() {
  if (Date.now() - cached.at > 5000) cached = { at: Date.now(), sig: codeSig() };
  return cached.sig;
}
