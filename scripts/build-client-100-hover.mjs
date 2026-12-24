/**
 * build-client-100-hover.mjs — カレンシーの説明文 (currency-hover-ja/en.json) のクライアント 1.0 の差を重ね表にする (スイッチ client100、E-10 の 1.0 の行)
 *
 * build-currency-hover-ja.mjs を 1.0 の書き出し (引数のフォルダーの tables) で回し、今の辞書と比べて
 *   - 前からある品: 説明 (e)・スタック (s) が違う物だけ、その 2 つを 1.0 の物にする (名前 n は替えない = キポラトル / クイポラトルはオーナーが決める。
 *     エッセンス・合金の付く MOD の一覧 g も 1.0 の物に (12-11 に poe2db が 1.0 になったので待ちを解いた。poe2db との照らしは check-currency-db-100.mjs))
 *   - 1.0 で増えた品 ([DNT] を除く): 全部 (名前・説明・一覧)
 *   - 1.0 で消えた品: 辞書から消さない (前の品・保存した手順の名前に使う)。数だけ出す
 * 出力: src/i18n/currency-hover-100-ja.json・-en.json (currency-hover.ts がスイッチの間だけ重ねる)。消えた品と数は標準出力
 *
 *   node scripts/build-client-100-hover.mjs [1.0 の書き出しのフォルダー]
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DM = (process.argv[2] ?? "C:/Users/kyohei/ExileDesk-outside-keep/datamine-2026-12-11").replace(/\\/g, "/").replace(/\/$/, "");
const tmp = mkdtempSync(join(tmpdir(), "exiledesk-hover100-"));
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
const out = {};
// クライアントにあっても poe2db から消えた品は重ねに入れない (E-43。セヴィラの血石 = 12-24 オーナー「外してdbと同じにして」、poe2db の一覧と品の頁から消えた)
const NOT_IN_GAME = new Set(["bloodstoneofsevira"]);
for (const lang of ["ja", "en"]) {
  const file = join(tmp, `${lang}.json`);
  const r = spawnSync(process.execPath, ["scripts/build-currency-hover-ja.mjs", ...(lang === "en" ? ["--en"] : [])], { env: { ...process.env, HOVER_DIR: `${DM}/tables`, HOVER_OUT: file }, encoding: "utf8", windowsHide: true });
  if (r.status !== 0) throw new Error(`build-currency-hover-ja.mjs (${lang}) が止まった: ${r.stderr}`);
  const now = J(`src/i18n/currency-hover-${lang}.json`), v100 = J(file);
  const over = {};
  const n = { changed: 0, added: 0, gone: 0 };
  for (const [k, e] of Object.entries(v100)) {
    const cur = now[k];
    if (NOT_IN_GAME.has(k)) continue;
    if (!cur) {
      if (/\[DNT/.test(e.n ?? "")) continue;
      over[k] = e;
      n.added++;
      continue;
    }
    const d = {};
    if (JSON.stringify(e.e) !== JSON.stringify(cur.e)) d.e = e.e;
    if (JSON.stringify(e.s) !== JSON.stringify(cur.s)) d.s = e.s;
    // 付く MOD の一覧 (g) も 1.0 の物に (12-11 に poe2db が 1.0 になり、エッセンス・合金の MOD の作り替えが db-100.json に入ったので待ちを解く。
    // 違いは check-currency-db-100.mjs で poe2db と照らす)
    if (e.g && JSON.stringify(e.g) !== JSON.stringify(cur.g)) d.g = e.g;
    if (Object.keys(d).length) { over[k] = { ...cur, ...d }; n.changed++; }
  }
  const gone = Object.keys(now).filter((k) => !v100[k] && !/\[DNT/.test(now[k].n ?? ""));
  n.gone = gone.length;
  writeFileSync(`src/i18n/currency-hover-100-${lang}.json`, JSON.stringify(over) + "\n");
  out[lang] = { ...n, goneKeys: gone };
}
rmSync(tmp, { recursive: true, force: true });
console.log(JSON.stringify(out));
