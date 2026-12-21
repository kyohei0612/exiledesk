// ページ全体の整理 (p1 / p2) の共通の部品。設定・機能はアプリの物を全部残し、1 つの物は 1 か所にだけ置く
//   ジェム・表示通貨・経路・回数 / 予算 = 1 か所 / ジェムの値段 (売値 = 買う道の買値) = 1 か所 / 素材の単価 = 1 か所 (② と ④ の素材の表を 1 本に)
//   経路の比べとやった場合 = 1 本の表 / 収支の数は最初から期待値 (手で直した欄だけ琥珀の枠と ×)
const D = P, f = fmt, BEST = D.routes.find((r) => r.best);
const priceOf = (id) => [...D.states, ...D.mats].find((x) => x.id === id)?.price;
const cls = (r) => (r.base ? "dim" : r.per100 > 0 ? "up" : "down");
const strip = (out, w = 90) => `<div class="strip" style="width:${w}px;margin:0 0 0 auto">${out.map(([k, p]) => `<i class="${k}" style="width:${p * 100}%"></i>`).join("")}</div>`;

function settings(vertical) {
  const gem = `<div class="gem" style="margin-top:${vertical ? 12 : 0}px"><img src="${D.gem.art}" alt=""><div><div class="gn">${D.gem.ja}</div><div class="gs">${D.gem.en} · ${D.gem.kind} · 必要レベル ${D.gem.req}</div></div></div>`;
  const ctl = `<span class="k">表示</span><span class="sel">${D.unit} ▾</span><span class="k">道</span><span class="sel">最も得に合わせる (${BEST.label}) ▾</span>
    <span class="seg"><span class="on">回数で比べる</span><span>予算で比べる</span></span><span class="sel">${D.n} 回 ▾</span>`;
  return vertical
    ? `<input class="in" value="${D.gem.ja}">${gem}<div class="ctl">${ctl}</div>`
    : `<div class="bar"><input class="in" style="width:220px" value="${D.gem.ja}">${gem}<span style="flex:1"></span>${ctl}</div>`;
}

function hero() {
  const k = BEST.run;
  return `<div class="card hero"><div><div class="kick">今の相場で最も得な道</div><div class="rn">${BEST.label}</div>
  <div class="big">${f.money(BEST.per100, true)}<small>/ 100 ${D.unit}</small></div>
  <div class="kv"><div><small>1 回の費用</small><b>${f.money(BEST.cost)}</b></div><div><small>完成の率</small><b>${f.pct(BEST.pFin)}</b></div>
  <div><small>${D.n} 回の期待損益</small><b class="up">${f.money(k.profit, true)}</b></div><div><small>${D.n} 回で赤字の率</small><b>${f.pct(k.pLoss)}</b></div></div></div>
  <table>${D.bestOut.map((o) => `<tr><td>${o.label}</td><td><span class="pbar"><i class="${o.k}" style="width:${Math.max(o.p * 100, 3)}%"></i></span></td><td>${f.pct(o.p)}</td><td class="${o.net >= 0 ? "up" : "down"}">${f.money(o.net, true)}</td></tr>`).join("")}</table></div>`;
}

function routes() {
  const rows = D.routes.map((r) => `<tr class="${r.best ? "best" : ""}"><td><span class="pick ${r.best ? "on" : ""}"></span>${r.label}${r.best ? '<span class="tag">最も得</span>' : ""}${r.note ? `<div class="u" style="margin-left:18px">${r.note}</div>` : ""}</td>
    <td>${f.money(r.cost)}</td><td class="${cls(r)}" style="font-size:14px">${r.base ? "0 (基準)" : f.money(r.per100, true)}</td><td>${f.pct(r.pFin)}</td>
    <td class="sep">${f.money(r.run.cost)}</td><td class="${r.run.profit > 0 ? "up" : r.run.profit < 0 ? "down" : "dim"}">${r.base ? "0 (基準)" : f.money(r.run.profit, true)}</td><td>${f.pct(r.run.pLoss)}</td><td>${f.pct(r.run.pAny)} <span class="u">(${r.run.exp} 個)</span></td>
    <td>${strip(r.out)}</td><td><button class="lnk">内訳 ▾</button></td></tr>`).join("");
  return `<div class="card"><div class="head" style="margin-bottom:6px"><b class="ttl">道を比べる</b><span>● = 収支に使う道 (押して替える。既定は最も得)</span></div>
  <table><thead><tr><th></th><th colspan="3" class="grp">1 回</th><th colspan="4" class="grp sep">${D.n} 回やると</th><th></th><th></th></tr>
  <tr><th>道</th><th>費用</th><th>100 ${D.unit}あたり</th><th>完成の率</th><th class="sep">総費用</th><th>期待損益</th><th>赤字の率</th><th>完成品 1 個以上</th><th>結果の分かれ</th><th></th></tr></thead><tbody>${rows}</tbody></table>
  <div class="tiny">▸ 比べ方と「100 ${D.unit}あたりの損益」の意味</div></div>`;
}

const inp = (v, hand) => `<input class="num ${hand ? "hand" : ""}" value="${f.money(v)}"><span class="x ${hand ? "" : "off"}">×</span>`;
const trade = `<a class="trade" href="#">トレードへ ↗</a>`;

/** ジェムの値段と素材の単価 (p1 は左の列に、p2 は帳簿の中に) */
function prices() {
  return `<div class="lab"><span class="n">1</span>ジェムの値段<i>手で入れる · 売値と、買う道の買値に使う</i></div>
  ${D.states.map((s) => `<div class="sale"><div class="r1"><div class="nm">${s.label}<small>${s.cond}</small></div><input value="${s.price}"><span class="u">${D.unit}</span></div><div class="tiny" style="margin-top:4px">${trade}</div></div>`).join("")}
  <div class="lab"><span class="n">2</span>素材の単価<i>相場 (${D.league})</i></div>
  ${D.mats.map((m) => `<div class="mat">${m.label}<span>${inp(m.price, m.id === "cry")}</span>${m.sub ? `<small>${m.sub} · <button class="lnk">現物を買う に切替</button>${trade}</small>` : ""}</div>`).join("")}
  <div class="tiny">単価は ${D.at} 時点で固定 · <button class="lnk">今の相場に更新</button> · <button class="lnk">単価を相場に戻す</button></div>`;
}

/** 帳簿。withPrices = 単価・売値の欄をここに置く (p2)。無ければ単価は字で出すだけ (p1) */
function ledger(withPrices) {
  const each = (ref, price) => price ?? priceOf(ref);
  const pcell = (ref, price, isSale) => (withPrices ? `<td>${inp(each(ref, price), false)}${isSale && ref ? trade : ""}</td>` : `<td class="dim">${f.money(each(ref, price))}</td>`);
  const use = D.ledgerUse.map((r) => `<tr><td>${r.label}${r.sub ? `<div class="u">${r.sub}</div>` : ""}</td>${pcell(r.ref)}<td>${r.per}</td><td>${inp(r.qty, r.hand)}${r.hand ? `<div class="u">期待値 ${r.exp}</div>` : ""}</td><td>${f.money(each(r.ref) * r.qty)}</td></tr>`).join("");
  // 売れた数は最初は空 (0)。売れた分を自分で打つ (オーナー 12-21「ここ入力クリアで」)。「数を期待値に戻す」では消さず、「全部 0 に」だけが消す (A-35、30c99a11e)
  const sold = D.ledgerSold.map((r) => `<tr><td>${r.label}</td>${pcell(r.ref, r.price, true)}<td></td><td><input class="num" value="${r.qty ?? ""}" placeholder="0"><span class="x off">×</span></td><td>${r.qty ? f.money(each(r.ref, r.price) * r.qty) : "0"}</td></tr>`).join("");
  const cost = D.ledgerUse.reduce((a, r) => a + each(r.ref) * r.qty, 0), sales = D.ledgerSold.reduce((a, r) => a + each(r.ref, r.price) * (r.qty ?? 0), 0), fin = D.ledgerSold[2].qty || 1;
  return `<div class="card"><div class="head" style="margin-bottom:6px"><b class="ttl">収支</b><span>${D.gem.ja} · ${BEST.label} · ${D.n} 回 (左の選びのまま)。使った数は期待値で入っている (違う欄だけ直す)。売れた数は売れた分を打つ</span></div>
  <div class="tiny" style="margin:0 0 8px"><button class="lnk">数を期待値に戻す</button><button class="lnk">売値を相場に戻す</button><button class="lnk">全部 0 に</button>${withPrices ? `<span style="margin-left:auto">単価は ${D.at} 時点で固定 <button class="lnk">今の相場に更新</button></span>` : ""}</div>
  <table><thead><tr><th>使った物</th><th>${withPrices ? "単価" : "単価 (左の値)"}</th><th>1 回の数</th><th>${D.n} 回の数</th><th>費用</th></tr></thead><tbody>${use}<tr class="tot"><td>費用合計</td><td></td><td></td><td></td><td>${f.money(cost)}</td></tr></tbody>
  <thead><tr><th style="padding-top:14px">売れた物</th><th>${withPrices ? "売値" : "売値 (左の値)"}</th><th></th><th>売れた数</th><th>売上</th></tr></thead><tbody>${sold}<tr class="tot"><td>売上合計</td><td></td><td></td><td></td><td>${f.money(sales)}</td></tr></tbody></table>
  <div class="sum"><div><small>収支</small><b class="${sales - cost >= 0 ? "up" : "down"}">${f.money(sales - cost, true)}</b></div><div><small>完成品 1 個あたり</small><b>${f.money(cost / fin)}</b></div><div><small>1 回あたり</small><b class="${sales - cost >= 0 ? "up" : "down"}">${f.money((sales - cost) / D.n, true)}</b></div>
  <div class="u" style="align-self:end">琥珀の枠 = 使った数を手で直した欄 (× で期待値に戻る) · 「数を期待値に戻す」は使った数だけ、売れた数を消すのは「全部 0 に」だけ</div></div></div>`;
}

function premise() {
  return `<div class="fold">▾ 前提 (確率は公開されていないので推定。ここで変えられる、保存しない)<div class="prem">
  <span>変化なし</span><input value="25"><span>レベル ±1 (半々)</span><input value="25"><span>品質 −3〜+3 (均等)</span><input value="25"><span>ソケット ±1</span><input value="25">
  <span>品質の刻みの数</span><input value="7"><span>破壊される確率</span><input value="25%"><span>外れた生存品の価値</span><input value="18%"></div><div class="tiny"><button class="lnk">既定に戻す</button></div></div>`;
}

const SRC = `<div class="foot">ジェム一覧と素材の説明: ゲームクライアント · 素材の値段: 相場 (${D.league}) · ジェムの値段: 手入力 (トレードの検索は公式サイトで開く)</div>`;
const TOP = `<div class="top"><span class="brand">EXILEDESK</span><nav class="nav"><a>クラフト</a><a>シミュレーター</a><a>デイリー</a><a>カレンシー</a><a class="on">ヴァールの天秤</a></nav></div>`;
