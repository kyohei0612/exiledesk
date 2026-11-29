/**
 * vite-tree-reload.mjs — 開発版だけ: 木の置き場を持つ部品が差し替えの的になったら、その場で差し替えずにページごと読み直す (S-114b)。
 * その場の差し替え (HMR) で use-tree などが読み直されると、1 ページに木の置き場が 2 つできる (古い方 = 遊んでいる木、新しい方 = 白紙の金の指輪)。
 * 11-29 オーナーのデイリーで「枝が消えた」「拡大の窓が金の指輪・MOD なし」に見えた元。読み直してもデイリーは端末の控えから続きを開く (D-32)。
 * 変わったファイルか、それを読む部品をたどった先に、状態を持つ .ts (木・シミュの状態・デイリー) があれば読み直す。本番の作り (build) には入らない。
 */
const STATE = /\/src\/(views\/simulator\/tree|state\/simulator|views\/daily)\/[^?]*\.ts(\?|$)/;

/** mods から読む側へたどって、状態を持つ部品に当たるか */
function reachesState(mods) {
  const seen = new Set(), todo = [...mods];
  while (todo.length) {
    const m = todo.pop();
    if (!m || seen.has(m)) continue;
    seen.add(m);
    if (STATE.test((m.id ?? m.url ?? "").replace(/\\/g, "/"))) return true;
    if (m.isSelfAccepting) continue; // 自分で差し替えを受ける部品 (.vue など) で差し替えは止まる = その先は読み直されない
    for (const i of m.importers ?? []) todo.push(i);
  }
  return false;
}

/** @returns {import("vite").Plugin} */
export function treeReload() {
  return {
    name: "exiledesk-tree-reload",
    apply: "serve",
    handleHotUpdate(ctx) {
      if (!reachesState(ctx.modules)) return;
      ctx.server.ws.send({ type: "full-reload" });
      return [];
    },
  };
}
