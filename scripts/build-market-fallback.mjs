// 相場の控え (2026-10-10 オーナー「一番ダメなのはサーバーにアクセスできなくなる事」)。
// Web 版を出すたびに今の相場を dist-web/market-fallback.json に置く。画面と同じ静的なファイルの置き場 (数えられない・上限なし) なので、
// サーバー (exiledesk-live) が無料枠を使い切ったり落ちたりしても、値段だけはこれで出せる (出した時点の値段、Y-41・Y-103。読む側は src/web/boot.ts)。失敗してもビルドは止めない
// 12-21 (engine.md E-07): 外 (poe2scout) へは行かず、サーバーが 1 時間おきに poe.ninja から作った /boot.json の相場をそのまま写す (取るのはサーバーだけ)
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.WEB_OUT || "dist-web";
const LIVE = (process.env.VITE_WEB_API || "https://exiledesk-live.exiledesk.workers.dev").replace(/\/$/, "");
try {
  const r = await fetch(`${LIVE}/boot.json`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`/boot.json ${r.status}`);
  const m = (await r.json())?.market;
  if (!m?.items?.length) throw new Error("相場の品目が 0 件");
  writeFileSync(join(OUT, "market-fallback.json"), JSON.stringify(m));
  console.log(`相場の控え: ${m.league} 品目 ${m.items.length} (${m.at})`);
} catch (e) {
  console.warn("相場の控えは作れなかった (前の版の物は無くなる):", String(e));
}
