#!/usr/bin/env node
/**
 * build-client-100-art.mjs — クライアント 1.0.0.1 で増えた・替わったベースと、1.0 で増えたカレンシーの絵 (スイッチ client100)
 *
 * オーナー 12-11「追加されてるベースのアイコンやカレンシーのアイコン…すべて同じにして」(ブラック 269 経由)。
 * 出どころと置き場は今の絵と同じ (build-base-art-from-client.mjs = 手元のクライアントの DDS → public/base-art/<鍵>.webp)。
 * 画質はオーナー 12-11「クライアントから取れる画像はもちろんとっておｋ高画質・高解像度処理して」: DDS の一番大きい mip (mip 0) を縮めも引き伸ばしもせず、
 * 無劣化 (lossless) の webp にする (元が 108〜212px なので、画面の 2 倍の大きさを満たす)。今の作り (高さ 128px に揃える) の絵は触らない。
 * 作り直すのは git に入っていない鍵 (この台本が足した物) だけ。git に入っている絵は消さない・上書きしない。
 *   in : src/services/htc/client-100-bases.json の art (ベース)、src/i18n/currency-hover-100-en.json で今の辞書 currency-hover-en.json に無い品 (カレンシー)、
 *        <DM>/art100/tables (1.0 の BaseItemTypes → ItemVisualIdentity の DDS)
 *   out: public/base-art/<鍵>.webp (無い物だけ)、src/services/htc/client-100-art.json (カレンシーの英語名 → 鍵。ベースの鍵は client-100-bases.json の art)
 *   DM=C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11 node scripts/build-client-100-art.mjs
 */
import * as loaders from "../node_modules/pathofexile-dat/dist/cli/bundle-loaders.js";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const DM = process.env.DM ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11";
const STEAM = "C:/Program Files (x86)/Steam/steamapps/common/Path of Exile 2";
const OUT = resolve(ROOT, "public/base-art");
const LOG = resolve(ROOT, "progress/jin-client-100-art-run.log");
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
const log = (s) => { appendFileSync(LOG, `${new Date().toISOString().slice(11, 19)} ${s}\n`); console.log(s); };

const B = J(`${DM}/art100/tables/English/BaseItemTypes.json`), V = J(`${DM}/art100/tables/English/ItemVisualIdentity.json`);
const keyOf = (file) => file.replace(/^Art\/2DItems\//, "").replace(/\.dds$/, "").replace(/[^A-Za-z0-9]+/g, "_");
const fileOfKey = new Map();
const ddsByName = new Map();
for (const b of B) {
  const f = V[b.ItemVisualIdentity]?.DDSFile;
  if (!f) continue;
  fileOfKey.set(keyOf(f), f);
  if (b.Name && !ddsByName.has(b.Name)) ddsByName.set(b.Name, f);
}
// ベース: client-100-bases.json の art の鍵
const bases = J(resolve(ROOT, "src/services/htc/client-100-bases.json")).bases;
const want = new Map(); // 鍵 → DDS
for (const e of Object.values(bases)) if (e.art && fileOfKey.has(e.art)) want.set(e.art, fileOfKey.get(e.art));
// カレンシー: 1.0 で増えた品 (今の英語の辞書に無い名前)
const h100 = J(resolve(ROOT, "src/i18n/currency-hover-100-en.json")), h = J(resolve(ROOT, "src/i18n/currency-hover-en.json"));
const known = new Set(Object.values(h).map((v) => v.n).filter(Boolean));
const art = J(resolve(ROOT, "src/components/art/base-art.json"));
const cur = {}, noArt = [];
// 英語の見せる名前だけ替えた品 (クライアント 12-18、build-marks-db-100.mjs の EN_SHOWN) は前の名前 = 鍵で絵を引く
const EN_KEY = { "Sanguar Resin": "Crimson Copper", "Sanguar Thread": "Crimson Leather", "Sanguar Oil": "Crimson Silver" };
for (const v of Object.values(h100)) {
  const n = EN_KEY[v.n] ?? v.n;
  if (!n || known.has(n)) continue;
  const f = ddsByName.get(n);
  if (!f) { noArt.push(n); continue; }
  // 前から絵のある品 (base-art.json に鍵がある = 1.0 の素材 6 品の Currency_Forge_* など) は今の絵のまま (表に入れない = 無い鍵を指さない)
  if (art[n]) continue;
  cur[n] = keyOf(f);
  want.set(keyOf(f), f);
}
writeFileSync(LOG, "");
const tracked = new Set(execFileSync("git", ["ls-files", "public/base-art"], { cwd: ROOT, windowsHide: true }).toString().split("\n").filter(Boolean).map((f) => f.replace(/^public\/base-art\//, "")));
log(`絵の鍵 ${want.size} (ベース ${Object.values(bases).filter((e) => e.art).length} 件・カレンシー ${Object.keys(cur).length} 品、絵の無い品 ${noArt.length})`);
const loader = await loaders.FileLoader.create(new loaders.CachingBundleLoader(new loaders.SteamBundleLoader(STEAM)));
const tmp = join(tmpdir(), "exiledesk-client-100-art");
mkdirSync(tmp, { recursive: true });
let made = 0, had = 0, fail = 0, i = 0;
for (const [key, file] of want) {
  i++;
  const out = join(OUT, `${key}.webp`);
  if (existsSync(out) && tracked.has(`${key}.webp`)) { had++; continue; }
  try {
    const src = join(tmp, "in.dds");
    const buf = Buffer.from(await loader.getFileContents(file));
    writeFileSync(src, buf);
    const dx10 = buf.toString("latin1", 84, 88) === "DX10";
    const dxgi = dx10 ? buf.readUInt32LE(128) : 0;
    const swap = dxgi >= 27 && dxgi <= 29 ? "colorchannelmixer=rr=0:rb=1:bb=0:br=1," : "";
    const vf = swap ? ["-vf", swap.replace(/,$/, "")] : [];
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", src, ...vf, "-c:v", "libwebp", "-lossless", "1", "-compression_level", "6", out], { windowsHide: true });
    made++;
  } catch (e) {
    fail++;
    log(`取れない: ${key} (${file}) ${String(e.message).split("\n")[0]}`);
  }
  if (i % 20 === 0) log(`${i} / ${want.size} 作った ${made}・前からある ${had}・失敗 ${fail}`);
}
rmSync(tmp, { recursive: true, force: true });
writeFileSync(resolve(ROOT, "src/services/htc/client-100-art.json"), JSON.stringify({ source: "クライアント 1.0.0.1 の ItemVisualIdentity (scripts/build-client-100-art.mjs)。1.0 で増えたカレンシーの英語名 → public/base-art の鍵", currency: cur, noArt }, null, 1) + "\n");
log(`作った ${made}・前からある ${had}・失敗 ${fail}・絵の無い品 ${noArt.length}${noArt.length ? ": " + noArt.join(", ") : ""} 済み`);
