// 案 C の作り直し (c1 / c2) で共通の部品: 左の列 (入れる物)・一番得の札・収支。見本の数 (計算していない)
// 操作はアプリ (GemCorrupt.vue と SalePanel・MaterialsPanel・AssumptionsPanel・LedgerPanel) の物を全部残す。違うのは売値が手入力なだけ
const M = MOCK, f = fmt, BEST = M.routes.find((r) => r.best);
const cls = (r) => (r.base ? "dim" : r.per100 > 0 ? "up" : "down");

// 収支 (帳簿) の見本: 経路 = 自作、回数 20。数は最初から期待値で入っている (オーナー 12-21)。hand = 手で直した欄
M.ledger = {
  mats: [
    { label: "低レベルジェム", each: 1.2, qty: 20 },
    { label: "宝石細工師のプリズム", each: 0.9, qty: 60, hint: "1 回 3 個" },
    { label: "ヴァールオーブ", each: 1.6, qty: 20 },
    { label: "コラプトの結晶", each: 4.8, qty: 3, hand: true, expQty: 2.48, hint: "レベル +1 / 品質 23% の後だけ" },
    { label: "原石 (レベル 20)", each: 3.5, qty: 20 },
  ],
  sold: [
    // 売れた数は最初は空 (0)。売れた分だけ自分で打つ (オーナー 12-21「ここ入力クリアで」)。見本は完成品 1 個だけ打った所
    { label: "レベル 21", each: 38, qty: null },
    { label: "品質 23%", each: 22, qty: null },
    { label: "完成品", each: 160, qty: 1, typed: true },
    { label: "その他 (外れの生存品)", each: 1.1, qty: null, hint: "元の値段 × 外れた生存品の価値" },
  ],
};

function leftColumn() {
  const sales = M.sales.map((s) => `<div class="sale"><div class="r1"><div class="nm">${s.label}<small>${s.cond}</small></div><input value="${s.price}"><span class="u">${M.unit}</span><a class="trade" href="#">トレードへ ↗</a></div></div>`).join("");
  const mats = M.mats.map((m, i) => `<div class="mat">${m.label}<b>${f.money(m.price)} <span class="u">${M.unit}</span></b>${i === 0 ? `<small>原石 (レベル 15〜20) の一番安い物 · <button class="lnk">現物を買う計算に切り替え</button><a class="trade" href="#">トレードへ ↗</a></small>` : ""}</div>`).join("");
  return `<input class="in" value="アーク">
  <div class="gem"><img src="${M.gem.art}" alt=""><div><div class="gn">${M.gem.ja}</div><div class="gs">${M.gem.en} · ${M.gem.kind}</div></div><span class="sel" style="margin-left:auto">表示 高貴 ▾</span></div>
  <div class="lab"><span class="n">1</span>売値<i>手で入れる · 収支の売値もこの値</i></div>${sales}
  <div class="lab"><span class="n">2</span>素材<i>相場 (${M.league})</i></div>${mats}
  <div class="tiny">単価は 12-21 18:40 の相場 <button class="lnk">今の相場に更新</button></div>
  <div class="fold">▾ 前提 (コラプトの結果の重み・破壊の率)<div class="prem">
    <span>変化なし</span><input value="25"><span>レベル ±1 (半々)</span><input value="25"><span>品質 −3〜+3 (均等)</span><input value="25"><span>ソケット ±1</span><input value="25">
    <span>品質の刻みの数</span><input value="7"><span>破壊される確率</span><input value="25%"><span>外れた生存品の価値</span><input value="18%"></div>
    <div class="tiny"><button class="lnk">既定に戻す</button> · 保存しない</div></div>`;
}

function heroInner(withRuns) {
  const k = M.risk.craft;
  return `<div><div class="kick">最も得な道</div><div class="rn">${BEST.label}<small>${BEST.note}</small></div>
  <div class="big">${f.money(BEST.per100, true)}<small>/ 100 高貴</small></div>
  <div class="kv"><div><small>1 回の費用</small><b>${f.money(BEST.cost)}</b></div><div><small>完成の率</small><b>${f.pct(BEST.pFin)}</b></div>
  ${withRuns ? `<div><small>${M.attempts} 回の総費用</small><b>${f.money(k.cost)}</b></div><div><small>${M.attempts} 回の期待損益</small><b class="up">${f.money(k.profit, true)}</b></div><div><small>赤字の率</small><b>${f.pct(k.pLoss)}</b></div><div><small>完成品 1 個以上</small><b>${f.pct(k.pAny)}</b></div>` : `<div><small>${M.attempts} 回で赤字の率</small><b>${f.pct(k.pLoss)}</b></div>`}</div></div>
  <table class="out">${BEST.outcomes.map((o) => `<tr><td>${o.label}</td><td><span class="pbar"><i class="${o.k}" style="width:${Math.max(o.p * 100, 3)}%"></i></span></td><td>${f.pct(o.p)}</td><td class="${o.net >= 0 ? "up" : "down"}">${f.money(o.net, true)}</td></tr>`).join("")}</table>`;
}

/** 収支。routeBar = 収支の中に経路と回数の選びを置くか (c2 は上の帯と同じ物を使うので置かない) */
function ledgerCard(routeBar) {
  const L = M.ledger, row = (r) => `<tr><td>${r.label}${r.hint ? `<div class="u">${r.hint}</div>` : ""}</td>
    <td><input class="num" value="${f.money(r.each)}"><span class="x off">×</span></td>
    <td><input class="num ${r.hand ? "hand" : ""}" value="${r.qty ?? ""}" placeholder="0"><span class="x ${r.hand ? "" : "off"}">×</span>${r.hand ? `<div class="u">期待値 ${r.expQty}</div>` : ""}</td>
    <td>${r.qty ? f.money(r.each * r.qty) : "0"}</td></tr>`;
  const cost = L.mats.reduce((a, r) => a + r.each * r.qty, 0), sales = L.sold.reduce((a, r) => a + r.each * (r.qty ?? 0), 0), fin = L.sold[2].qty;
  return `<div class="head" style="margin-bottom:8px"><b style="font:700 16px var(--mincho);letter-spacing:.06em">収支</b><span>${M.gem.ja} · 使った数は経路と回数から期待値で入る (違う欄だけ直す)。売れた数は売れた分を自分で打つ</span></div>
  ${routeBar ? `<div class="tiny" style="margin:0 0 8px"><span>経路</span><span class="sel">最も得に合わせる (${BEST.label}) ▾</span><span>回数</span><span class="sel">${M.attempts} 回 ▾</span><span class="sel">表示 高貴 ▾</span></div>` : ""}
  <div class="tiny" style="margin:0 0 8px"><button class="lnk">数を期待値に戻す</button><button class="lnk">売値を相場に戻す</button><button class="lnk">全部 0 に</button><span style="margin-left:auto">単価は 12-21 18:40 時点で固定 <button class="lnk">今の相場に更新</button></span></div>
  <table><thead><tr><th>素材</th><th>単価</th><th>使った数</th><th>費用</th></tr></thead><tbody>${L.mats.map((r) => row(r)).join("")}<tr class="tot"><td>費用合計</td><td></td><td></td><td>${f.money(cost)}</td></tr></tbody></table>
  <table style="margin-top:10px"><thead><tr><th>売れた物</th><th>1 個の売値 (① と同じ)</th><th>売れた数</th><th>売上</th></tr></thead><tbody>${L.sold.map((r) => row(r)).join("")}<tr class="tot"><td>売上合計</td><td></td><td></td><td>${f.money(sales)}</td></tr></tbody></table>
  <div class="sum"><div><small>収支</small><b class="${sales - cost >= 0 ? "up" : "down"}">${f.money(sales - cost, true)}</b></div><div><small>完成品 1 個あたりの費用</small><b>${f.money(cost / fin)}</b></div><div><small>1 回あたり</small><b class="${sales - cost >= 0 ? "up" : "down"}">${f.money((sales - cost) / M.attempts, true)}</b></div>
  <div class="u" style="align-self:end">琥珀の枠 = 使った数を手で直した欄 (× で期待値に戻る) · 「数を期待値に戻す」は使った数だけ、売れた数を消すのは「全部 0 に」だけ</div></div>`;
}

function shell(main) {
  document.body.innerHTML = `<div class="top"><span class="brand">EXILEDESK</span><nav class="nav"><a>クラフト</a><a>シミュレーター</a><a>デイリー</a><a>カレンシー</a><a class="on">ヴァールの天秤</a></nav></div>
  <div class="wrap"><aside class="col">${leftColumn()}</aside><main>${main}<div class="foot">ジェム一覧と素材の説明: ゲームクライアント · 素材の値段: 相場 · 売値: 手入力 (トレードの検索は公式サイトで開く)</div></main></div>`;
}
