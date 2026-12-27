#!/usr/bin/env node
/**
 * extract-icons.mjs — 動画のアイコンを手元の Steam の PoE2 から取り出す (12-27、ブラック 274 の頼み・オーナー「絶対あるよデータの中に」)
 *
 * 取り出し方は scripts/build-ui-art-from-client.mjs と同じ (ゲームのファイルを読むだけ、外からは取らない)。
 * 置き場 (Art/2DItems/...) は data-cache/poe2db-currency-2026-12-11/us の写しで調べた物。
 * .dds を書き出して、Pillow (icons-to-png.py) で PNG に直し、隣の jeweller_greater.png と同じ大きさで video/assets/icons/ へ。
 *   node docs/org/video/notes/gem-money/extract-icons.mjs          → video/assets/icons/ (64px、ICONS の 2 枚)
 *   node docs/org/video/notes/gem-money/extract-icons.mjs --hd     → video/assets/icons_hd/ (元の大きさ、サムネ用に HD の 5 枚。ブラック 12-27「64px を引き伸ばさず元の 108px で」)
 */
import * as loaders from "../../../../../node_modules/pathofexile-dat/dist/cli/bundle-loaders.js";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../../../..");
const STEAM = "C:/Program Files (x86)/Steam/steamapps/common/Path of Exile 2";
// 出す名前 → ゲームの中の置き場
const ICONS = {
  jeweller_perfect: "Art/2DItems/Currency/CurrencyRerollSocketNumbers03", // 宝飾職人のオーブ (完全)
  crystallised_corruption: "Art/2DItems/Currency/IncursionCraftingOrbs/IncursionCrystallisedCorruption", // コラプトの結晶
};
// サムネ用 (元の大きさ)。名前はサムネの台本の列のキー (assets/icons_hd にあれば大きい方を使う形)
const HD = {
  ...ICONS,
  gem_uncut_skill: "Art/2DItems/Gems/UncutSkillGem", // スキルジェムの原石
  gemcutter: "Art/2DItems/Currency/CurrencyGemQuality", // 宝石細工師のプリズム
  vaal: "Art/2DItems/Currency/CurrencyVaal", // ヴァールオーブ
};
const hd = process.argv.includes("--hd");
const tmp = join(tmpdir(), "exiledesk-gem-money-icons");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const loader = await loaders.FileLoader.create(new loaders.CachingBundleLoader(new loaders.SteamBundleLoader(STEAM)));
for (const [name, path] of Object.entries(hd ? HD : ICONS)) {
  writeFileSync(join(tmp, `${name}.dds`), Buffer.from(await loader.getFileContents(`${path}.dds`.toLowerCase())));
}
const py = resolve(ROOT, "video/.venv/Scripts/python.exe");
execFileSync(py, ["-I", resolve(HERE, "icons-to-png.py"), tmp, resolve(ROOT, hd ? "video/assets/icons_hd" : "video/assets/icons"), hd ? "keep" : resolve(ROOT, "video/assets/icons/jeweller_greater.png")], { windowsHide: true, stdio: "inherit" });
rmSync(tmp, { recursive: true, force: true });
