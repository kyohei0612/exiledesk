// 開発用の相場の控え (12-21、デザイン部長の注: 手元の dev:web で相場が空になる)。
// 本番のサーバーに /ranking.json がまだ無い (404) 間や、落ちている時でも、手元の画面に値段が出るように、
// サーバーの cron と同じ作り (server/live/src/market/ninja.ts の fetchNinjaEconomy) で poe.ninja から表を作り、
// public/ranking-fallback.json に置く (vite が /ranking-fallback.json として配る。git には入れない = .gitignore)。
// 外へ行くのは index-state 1 本と種類 15 本 (Y-52)。1 日 1 回程度、値段が空の時に手で回す:
//   node scripts/dev-ranking-fallback.mjs
// 本番の作り (build:web) では build-market-fallback.mjs が /ranking.json の写しで上書きする。取れない時はこの開発用の物を消す (Y-41)。
import { writeFileSync } from "node:fs";
import { fetchNinjaEconomy } from "../server/live/src/market/ninja.ts";

const OUT = new URL("../public/ranking-fallback.json", import.meta.url);
const t = await fetchNinjaEconomy(fetch, null, new Date());
writeFileSync(OUT, JSON.stringify(t));
console.log(`開発用の相場の控え: ${t.league} 品目 ${t.rows.length}${t.failed.length ? ` (取れなかった種類: ${t.failed.join("、")})` : ""}`);
