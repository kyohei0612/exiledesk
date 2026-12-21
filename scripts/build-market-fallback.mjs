// 相場の控え (2026-10-10 オーナー「一番ダメなのはサーバーにアクセスできなくなる事」)。
// Web 版を出すたびに今の相場を dist-web/ に置く。画面と同じ静的なファイルの置き場 (数えられない・上限なし) なので、
// サーバー (exiledesk-live) が無料枠を使い切ったり落ちたりしても、値段だけはこれで出せる (出した時点の値段、Y-41・Y-103)。失敗してもビルドは止めない
// 12-21 (engine.md E-07): 外 (poe2scout) へは行かず、サーバーが 1 時間おきに poe.ninja から作った表を写す (取るのはサーバーだけ)。
//   ranking-fallback.json = /ranking.json (相場の読み先はこの表 1 つ。読む側は src/services/market/ranking.ts)
//   market-fallback.json  = /boot.json の相場 (移りの間だけ、古い JS の src/web/boot.ts が読む。次の出しで止める = notes/2026-12-21-market-handover.md の 8)
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = process.env.WEB_OUT || "dist-web";
const LIVE = (process.env.VITE_WEB_API || "https://exiledesk-live.exiledesk.workers.dev").replace(/\/$/, "");
const get = async (path) => {
  const r = await fetch(`${LIVE}${path}`, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return r.json();
};
try {
  const t = await get("/ranking.json");
  if (!t?.rows?.length) throw new Error("ランキングの表の品目が 0 件");
  writeFileSync(join(OUT, "ranking-fallback.json"), JSON.stringify(t));
  console.log(`相場の控え (ランキング): ${t.league} 品目 ${t.rows.length} (${new Date(t.at).toISOString()})`);
} catch (e) {
  // public/ から写った開発用の控え (scripts/dev-ranking-fallback.mjs、手元で作った古い値) は本番へ出さない
  // 出しの 1 回だけ KEEP_DEV_FALLBACK=1 で、本番の /ranking.json がまだ 404 でも今の値段の控えを残せる (12-21 オーナー「今の値段 1 回だけ反映」、ブラック 272。既定は今のまま消す)
  if (process.env.KEEP_DEV_FALLBACK === "1") console.warn("相場の控え (ランキング) は作れなかった。KEEP_DEV_FALLBACK=1 なので public/ から写った開発用の控えを残す:", String(e));
  else {
    rmSync(join(OUT, "ranking-fallback.json"), { force: true });
    console.warn("相場の控え (ランキング) は作れなかった (前の版の物は無くなる):", String(e));
  }
}
try {
  const m = (await get("/boot.json"))?.market;
  if (!m?.items?.length) throw new Error("相場の品目が 0 件");
  writeFileSync(join(OUT, "market-fallback.json"), JSON.stringify(m));
  console.log(`相場の控え (移りの間の古い形): ${m.league} 品目 ${m.items.length} (${m.at})`);
} catch (e) {
  console.warn("相場の控え (古い形) は作れなかった:", String(e));
}
