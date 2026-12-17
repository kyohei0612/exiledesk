// ゲームのキーワードの説明 (下線の所にカーソルを乗せると出る説明) をクライアント原本から作る (2026-09-26)
//
// オーナー:「ゲーム内みたいな感じで、詳細にさらに下線の所の詳細みれるじゃん？ あんな感じで詳細の詳細みれるようにして。
//   どうせクライアントに原文全てあるでしょ。ユニークも一緒で、神聖とかそういう細かい所ゲーム内と一緒にしてほしい」。
// 元: <書き出しの所>/client-export-keywords/tables/{English,Japanese}/KeywordPopups.json (npx pathofexile-dat、config.json 参照)。
//   書き出しの所の既定は 12-18 に 1.0 のクライアントから取り直した C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-18 (監査 pre100 #5)。
//   9 月の書き出し (data-cache) で作る時は CE_ROOT=data-cache
// 出力: src/i18n/keywords-ja.json  { Id: { t: 見出し (日本語), d: 説明 (日本語、[Tag|表示] の印は残す = さらに奥へ辿れる) } }
// MOD 文の [Tag|表示] の Tag が Id。画面側は使う時に読み込む。
// --en で英語版 (src/i18n/keywords-en.json、2026-10-10 Web の英語版)。同じ形で English の表のまま
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const CE = resolve(root, process.env.CE_ROOT ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-18");
const T = (lang) => JSON.parse(readFileSync(join(CE, "client-export-keywords/tables", lang, "KeywordPopups.json"), "utf8"));
const EN = process.argv.includes("--en");
const E = T("English"), Jp = T(EN ? "English" : "Japanese");
const out = {};
E.forEach((e, i) => {
  const j = Jp[i];
  if (!e.Id || !j?.Definition) return;
  out[e.Id] = { t: j.Term || e.Term || e.Id, d: j.Definition.replace(/\r/g, "") };
});
// 1.0 の表に無い Id (AncestralBoostSpell・SurpassChance ほか 7 件、12-18) は前の表の説明を残す: 0.4 の MOD・ユニーク・カレンシーの説明文がまだ [Tag|表示] で引く
const OUT = join(root, EN ? "src/i18n/keywords-en.json" : "src/i18n/keywords-ja.json");
const prev = (() => { try { return JSON.parse(readFileSync(OUT, "utf8")); } catch { return {}; } })();
const kept = Object.keys(prev).filter((k) => !out[k]);
for (const k of kept) out[k] = prev[k];
writeFileSync(OUT, JSON.stringify(out) + String.fromCharCode(10));
console.log(`キーワード ${Object.keys(out).length} 件 (うち書き出しに無く前の表から残した ${kept.length}${kept.length ? `: ${kept.join(", ")}` : ""})`);
