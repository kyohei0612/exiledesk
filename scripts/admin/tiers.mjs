/**
 * admin/tiers.mjs — 次のお題の狙いごとに、その品・アイテムレベルで選べる段 (D-59 の --tune の細かい設定、Y-113 ⑥)
 *   台本 _daily-tune.mjs と同じ aimTextsOf で引けた段だけを返す (完全エッセンスのように段が 1 つの MOD は [1] = 動かせない)。
 *   「いずれかの元素耐性」(anyEle) は台本が段を替えないので今の段だけ。引けない時は undefined (画面は 1〜15 の前の形)。
 *   束ねた TS は読み込みで location・history を読む画面の部品を含むので (daily-roll.mjs と同じ)、管理画面のサーバーを汚さないよう
 *   子の node で引き (この file を直に回す)、品・アイテムレベル・MOD ごとに控える。
 */
import { execFile } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const memo = new Map();

/** aims → 各狙いの選べる段の並び (小さい = 強い順) */
export async function aimTiers(base, ilvl, aims) {
  const ask = aims.filter((a) => !a.anyEle).map((a) => a.modId);
  const key = JSON.stringify([base, ilvl ?? 82, ask]);
  if (!memo.has(key)) {
    memo.set(key, new Promise((ok) => {
      execFile(process.execPath, [fileURLToPath(import.meta.url), base, String(ilvl ?? 82), ...ask], { cwd: ROOT, windowsHide: true, timeout: 90_000, maxBuffer: 1 << 20 }, (e, out) => {
        if (e) { memo.delete(key); return ok({}); } // 次の読みでまた試す
        try { ok(JSON.parse(String(out).trim().split("\n").at(-1))); } catch { memo.delete(key); ok({}); }
      });
    }));
  }
  const got = await memo.get(key);
  return aims.map((a) => (a.anyEle ? (a.tier ? [a.tier] : undefined) : got[a.modId]?.length ? got[a.modId] : undefined));
}

// 子: node scripts/admin/tiers.mjs <base> <ilvl> <modId>… → 最後の行に { modId: [段…] }
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [base, ilvl, ...ids] = process.argv.slice(2);
  globalThis.location ??= { hostname: "", href: "", search: "", hash: "", pathname: "/" };
  globalThis.history ??= { state: null, replaceState() {}, pushState() {}, back() {} };
  const { bundleEntry } = await import("../_bundle-ts.mjs");
  const M = await bundleEntry(join(ROOT, "scripts", "_daily-roll-entry.ts"));
  const tx = M.aimTextsOf(M.loadPatchSync(), base, Number(ilvl) || 82);
  const out = {};
  for (const id of ids) { const ok = []; for (let t = 1; t <= 15; t++) if (tx(id, t)) ok.push(t); out[id] = ok; }
  console.log(JSON.stringify(out));
}
