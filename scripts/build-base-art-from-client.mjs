#!/usr/bin/env node
/**
 * build-base-art-from-client.mjs — ベースの絵 (ゲーム内と同じ画像) をクライアントから取り出す (2026-09-29)
 *
 * オーナー「優しさでゲーム内と同じ画像使ってやりたいね。文字の横とかクラフトステージ上とか」。
 * 通信無しで出せる (POE2Tube の撮影でも確実) ように、アプリに同梱する。
 *   1. data-cache/client-export-art/tables (npx pathofexile-dat、config.json は BaseItemTypes と ItemVisualIdentity) で
 *      ベース名 → DDSFile を引く
 *   2. pathofexile-dat の読み込み部分でクライアントから DDS を取り出す (付属の書き出しは ImageMagick が要るので使わない)
 *   3. ffmpeg で高さ 128px の webp にする。**RGBA 並びの DDS (DXGI 27〜29) は ffmpeg が BGRA として読むので赤と青を入れ替える**
 *      (2026-09-29 オーナー「色が全体的に淡い」: 金の指輪が青く出ていた) → public/base-art/<ファイル名>.webp と src/components/art/base-art.json (英語名 → ファイル名)
 * フラスコの DDS は 3 枚横並び (枠 / 暗いガラス / 液体)。ゲームの見た目は「液体の上に枠を重ねる」(枠のガラスの所は透けている) なので、そう合成して 1 枚にする
 * (2026-09-29 オーナー「フラスコとか画像ちょっとおかしい奴」: 3 つ並んで出ていた)。
 * 対象は計算機のベース (ルーンフォージ等・[DNT] を除く) とフラスコ、ジュエル (2026-10-04)。
 *   (cd data-cache/client-export-art && npx pathofexile-dat) && node scripts/build-base-art-from-client.mjs
 */
import * as loaders from "../node_modules/pathofexile-dat/dist/cli/bundle-loaders.js";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const T = (n) => JSON.parse(readFileSync(resolve(ROOT, `data-cache/client-export-art/tables/English/${n}.json`), "utf8"));
const B = T("BaseItemTypes");
const V = T("ItemVisualIdentity");
const STEAM = "C:/Program Files (x86)/Steam/steamapps/common/Path of Exile 2";
const OUT = resolve(ROOT, "public/base-art");
const HEIGHT = 128;

const extra = JSON.parse(readFileSync(resolve(ROOT, "src/services/htc/extra-bases.json"), "utf8"));
const stage = JSON.parse(readFileSync(resolve(ROOT, "src/services/craft-stage/stage-bases.json"), "utf8")).bases;
const priceKeys = JSON.parse(readFileSync(resolve(ROOT, "src/services/htc/price-keys.json"), "utf8"));
const essenceKeys = JSON.parse(readFileSync(resolve(ROOT, "src/services/htc/essence-keys.json"), "utf8"));
const want = new Set([
  ...Object.keys(extra.baseInfo).filter((n) => !/^(Runeforged|Runemastered|Runefather's) /.test(n) && !n.startsWith("[DNT]")),
  ...Object.entries(stage).filter(([, v]) => v.cls === "LifeFlask" || v.cls === "ManaFlask").map(([n]) => n),
  // ジュエル (2026-10-04 オーナー「ジュエル系のアイコンもほしいね」: 火力チェックの試算・装備の欄で絵が無かった)
  ...B.filter((b) => /^Metadata\/Items\/Jewels\//.test(b.Id ?? "")).map((b) => b.Name),
  // ジュエルのクラフトで使うカレンシー (2026-10-11 オーナー「アイコンも取りに行って」): 相場のアイコンは 64px しか無いので、液化した感情と頭蓋骨は 128px をここから
  ...B.filter((b) => /^Metadata\/Items\/Currency\/(DistilledEmotion|EndgameDistilledEmotion|AbyssalBenchTicketJewel$)/.test(b.Id ?? "")).map((b) => b.Name),
  // 石板 8 種 (2026-12-25 ジン、E-18e。エミュのベース選びとカード、エミュ部長の頼み)
  ...B.filter((b) => /^Metadata\/Items\/TowerAugment\//.test(b.Id ?? "")).map((b) => b.Name),
  // ウェイストーン 16 ティア (2026-12-26 オーナー「ウェイストーン画像なくない？」、M-16d。絵は Art/2DItems/Maps/EndgameMaps/EndgameMap<ティア>.dds)
  ...B.filter((b) => /^Metadata\/Items\/Maps\/MapKeyTier\d+$/.test(b.Id ?? "")).map((b) => b.Name),
  // 棚のカレンシー・骨・お告げ・エッセンス・カタリスト (2026-12-30 オーナー「シンプルに画像がはてなマーク」: スマホで assets.poe.ninja が届かず棚の絵が全部「?」。
  // 自分のサイトから出す、U-13)。上級・完全は同じ絵 (印は棚の部品が重ねる)
  ...["currency", "bones", "omens"].flatMap((g) => Object.values(priceKeys[g]).map((x) => x.en)),
  ...Object.values(essenceKeys.keys).map((x) => x.en),
  // 相場の表の品 (原石・系譜のサポートジェム・フラグメント・謎の鍵など。2027-01-01 オーナーのスマホで相場の絵が全部「?」か空の枠 = poe.ninja が届かない。
  // 名前は手元の控え public/ranking-fallback.json、ブラック 274 の頼み)。クライアントに無い物 (Sanguar の 3 品) は外の絵のまま
  ...JSON.parse(readFileSync(resolve(ROOT, "public/ranking-fallback.json"), "utf8")).rows.map((x) => x.name),
]);
// 同じ名前の行が複数ある (旧版・イベント品) ので、先に見つけた絵のある行を使う
const dds = new Map();
for (const b of B) {
  if (!want.has(b.Name) || dds.has(b.Name)) continue;
  const f = V[b.ItemVisualIdentity]?.DDSFile;
  if (f) dds.set(b.Name, f);
}
const loader = await loaders.FileLoader.create(new loaders.CachingBundleLoader(new loaders.SteamBundleLoader(STEAM)));
// フォルダは消さずに上書き (手で置いた絵 = 下の Currency_Forge_* を作り直しで消さない、2026-12-30)
mkdirSync(OUT, { recursive: true });
const tmp = join(tmpdir(), "exiledesk-base-art");
mkdirSync(tmp, { recursive: true });
const map = {};
const done = new Map();
/** DDS の形式 (DXGI) ごとの枚数 (確認用) */
const formats = new Map();
let fail = 0;
/** フラスコ: 3 枚 (枠 / 暗いガラス / 液体) のうち、液体の上に枠を重ねて 1 枚にする (枠のガラスの所は透けている) */
function flask(src, vf, out) {
  const [w] = execFileSync("ffprobe", ["-loglevel", "error", "-show_entries", "stream=width", "-of", "csv=p=0", src], { windowsHide: true }).toString().trim().split(",").map(Number);
  const cw = Math.floor(w / 3);
  const pre = vf ? `${vf},` : "";
  const graph = `[0]${pre}split=2[x][z];[z]crop=${cw}:ih:${2 * cw}:0[liq];[x]crop=${cw}:ih:0:0[frame];[liq][frame]overlay=0:0,scale=-1:${HEIGHT}`;
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", src, "-filter_complex", graph, "-c:v", "libwebp", "-quality", "85", out], { windowsHide: true });
}
for (const [name, file] of [...dds.entries()].sort()) {
  const id = file.replace(/^Art\/2DItems\//, "").replace(/\.dds$/, "").replace(/[^A-Za-z0-9]+/g, "_");
  if (!done.has(file)) {
    try {
      const src = join(tmp, "in.dds");
      const buf = Buffer.from(await loader.getFileContents(file));
      writeFileSync(src, buf);
      const dx10 = buf.toString("latin1", 84, 88) === "DX10";
      const dxgi = dx10 ? buf.readUInt32LE(128) : 0;
      formats.set(dxgi, (formats.get(dxgi) ?? 0) + 1);
      const swap = dxgi >= 27 && dxgi <= 29 ? "colorchannelmixer=rr=0:rb=1:bb=0:br=1," : "";
      if (/^Art\/2DItems\/Flasks\//.test(file)) {
        flask(src, swap.replace(/,$/, ""), join(OUT, `${id}.webp`));
        done.set(file, id);
        map[name] = id;
        continue;
      }
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", src, "-vf", `${swap}scale=-1:${HEIGHT}`, "-c:v", "libwebp", "-quality", "85", join(OUT, `${id}.webp`)], { windowsHide: true });
      done.set(file, id);
    } catch (e) {
      fail++;
      console.log(`取れない: ${name} (${file}) ${e.message.split("\n")[0]}`);
      continue;
    }
  }
  map[name] = done.get(file);
}
rmSync(tmp, { recursive: true, force: true });
// 手で足した絵 (クライアントに無い・別の出どころの物)。public/base-art/ に置いた webp を作り直しで消さないよう、ここで表に戻す
// フォージマーク・ブラッドヴァイアル 6 品 (E-43、docs/org/research/notes/forge-icons/ の 47x47)
Object.assign(map, {
  "Crimson Iron": "Currency_Forge_CrimsonIron", "Scarlet Hide": "Currency_Forge_ScarletHide", "Vermilion Gold": "Currency_Forge_VermilionGold",
  "Bloodvial of Komaki": "Currency_Forge_BloodvialKomaki", "Bloodvial of Eldra": "Currency_Forge_BloodvialEldra", "Bloodvial of Rithva": "Currency_Forge_BloodvialRithva",
});
// 今の表にあってクライアントの表に名前が無い物 (1.0 で名前が替わった・消えた旧版のベース = Armoured Vest・Sword Spear ほか 15、
// 2027-01-01 ジン) は、絵のファイルが残っていれば今の行を残す (作り直しで今ある絵を表から消さない)
const ART = resolve(ROOT, "src/components/art/base-art.json");
const before = existsSync(ART) ? JSON.parse(readFileSync(ART, "utf8")) : {};
const kept = Object.entries(before).filter(([n, id]) => !map[n] && existsSync(join(OUT, `${id}.webp`)));
for (const [n, id] of kept) map[n] = id;
if (kept.length) console.log(`クライアントに無いので今の行を残した: ${kept.length} (${kept.slice(0, 8).map(([n]) => n).join(", ")})`);
writeFileSync(ART, JSON.stringify(map, null, 1) + "\n");
const missing = [...want].filter((n) => !map[n]);
console.log(`DDS の形式: ${[...formats].map(([k, v]) => `${k || "旧形式"}=${v}`).join(" ")}`);
console.log(`ベース ${Object.keys(map).length} / ${want.size} 件、絵 ${done.size} 枚 (失敗 ${fail}、絵の無いベース ${missing.length}${missing.length ? ": " + missing.slice(0, 8).join(", ") : ""})`);
