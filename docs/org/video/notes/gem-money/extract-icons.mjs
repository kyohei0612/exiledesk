#!/usr/bin/env node
/**
 * extract-icons.mjs — 動画のアイコンを手元の Steam の PoE2 から取り出す (12-27、ブラック 274 の頼み・オーナー「絶対あるよデータの中に」)
 *
 * 取り出し方は scripts/build-ui-art-from-client.mjs と同じ (ゲームのファイルを読むだけ、外からは取らない)。
 * 置き場 (Art/2DItems/...) は data-cache/poe2db-currency-2026-12-11/us の写しで調べた物。
 * .dds を書き出して、Pillow (icons-to-png.py) で PNG に直し、隣の jeweller_greater.png と同じ大きさで video/assets/icons/ へ。
 *   node docs/org/video/notes/gem-money/extract-icons.mjs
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
const tmp = join(tmpdir(), "exiledesk-gem-money-icons");
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const loader = await loaders.FileLoader.create(new loaders.CachingBundleLoader(new loaders.SteamBundleLoader(STEAM)));
for (const [name, path] of Object.entries(ICONS)) {
  writeFileSync(join(tmp, `${name}.dds`), Buffer.from(await loader.getFileContents(`${path}.dds`.toLowerCase())));
}
const py = resolve(ROOT, "video/.venv/Scripts/python.exe");
execFileSync(py, ["-I", resolve(HERE, "icons-to-png.py"), tmp, resolve(ROOT, "video/assets/icons"), resolve(ROOT, "video/assets/icons/jeweller_greater.png")], { windowsHide: true, stdio: "inherit" });
rmSync(tmp, { recursive: true, force: true });
