// UX の 3 案の共通の部品。?s=empty = ジェム未選びの最初の画面。計算・設定・収支の中身は今のまま (p-parts の物を使う)
const EMPTY = new URLSearchParams(location.search).get("s") === "empty";
const POPULAR = ["アイスショット", "ファイヤーボール", "ライトニングアロー", "スパーク", "ボーンケージ", "ガスアロー", "コメット", "アーク"];
const ctlInline = () => `<span class="k">表示</span><span class="sel">${D.unit} ▾</span><span class="k">道</span><span class="sel">最も得に合わせる ▾</span>
  <span class="seg"><span class="on">回数で比べる</span><span>予算で比べる</span></span><span class="sel">${D.n} 回 ▾</span>`;
const pickBig = (title) => `<div class="pick-big"><h2>${title}</h2><p>レベル 21 · 品質 23% にする 5 つの道を、今の相場で比べます</p>
  <input class="in" placeholder="ジェムを探す (日本語 / 英語)"><div class="chips">${POPULAR.map((g) => `<span>${g}</span>`).join("")}</div>
  <p class="u">次に ① ジェムの値段 3 つを入れると、道の比べと収支が出ます (素材の単価は相場で入っています)</p></div>`;
/** ジェムの値段 3 つ (横並び)。need = 空で要る欄を赤で光らせる (「不足: …」の文の代わり) */
const saleRow = (need) => `<div class="row3">${D.states.map((s) => `<div class="sale ${need ? "need" : ""}"><div class="r1"><div class="nm">${s.label}${need ? '<span class="needtag">要る</span>' : ""}<small>${s.cond}</small></div>
  <input value="${need ? "" : s.price}" placeholder="—"><span class="u">${D.unit}</span></div><div class="tiny" style="margin-top:4px">${trade}</div></div>`).join("")}</div>`;
const matGrid = () => `<div class="mat2">${D.mats.map((m) => `<div class="mat">${m.label}<span>${inp(m.price, m.id === "cry")}</span></div>`).join("")}</div>
  <div class="tiny">相場 (${D.league}) · 単価は ${D.at} 時点で固定 · <button class="lnk">今の相場に更新</button> · <button class="lnk">単価を相場に戻す</button> · 低レベルのジェム本体は <button class="lnk">現物を買う に切替</button></div>`;
const heroCard = () => { const k = BEST.run; return `<div class="card hero"><div><div class="kick">選んだ道 · 今の相場で最も得</div><div class="rn">${BEST.label}</div>
  <div class="big">${f.money(BEST.per100, true)}<small>/ 100 ${D.unit}</small></div>
  <div class="kv"><div><small>1 回の費用</small><b>${f.money(BEST.cost)}</b></div><div><small>完成の率</small><b>${f.pct(BEST.pFin)}</b></div><div><small>${D.n} 回の総費用</small><b>${f.money(k.cost)}</b></div>
  <div><small>期待損益</small><b class="up">${f.money(k.profit, true)}</b></div><div><small>赤字の率</small><b>${f.pct(k.pLoss)}</b></div><div><small>完成品 1 個以上</small><b>${f.pct(k.pAny)}</b></div></div></div>
  <table>${D.bestOut.map((o) => `<tr><td>${o.label}</td><td><span class="pbar"><i class="${o.k}" style="width:${Math.max(o.p * 100, 3)}%"></i></span></td><td>${f.pct(o.p)}</td><td class="${o.net >= 0 ? "up" : "down"}">${f.money(o.net, true)}</td></tr>`).join("")}</table></div>`; };
const smallCards = (cls2 = "four") => `<div class="${cls2}">${D.routes.filter((r) => !r.best).map((r) => { const k = r.run; return `<div class="card"><div class="rn">${r.label}</div>
  <div class="p ${cls(r)}">${r.base ? "0 基準" : f.money(r.per100, true)}<span class="u"> / 100</span></div>
  <dl><dt>1 回の費用</dt><dd>${f.money(r.cost)}</dd><dt>${D.n} 回の期待損益</dt><dd class="${k.profit > 0 ? "up" : k.profit < 0 ? "down" : ""}">${r.base ? "0 基準" : f.money(k.profit, true)}</dd><dt>赤字の率</dt><dd>${f.pct(k.pLoss)}</dd></dl>
  ${strip(r.out, 999).replace("width:999px;margin:0 0 0 auto", "")}<div class="tiny"><button class="lnk">内訳 ▾</button><button class="lnk">この道にする</button></div></div>`; }).join("")}</div>`;
const FOUR_CSS = `<style>.four{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.four .rn,.quad .rn{font-size:13px}.four .p,.quad .p{font:700 20px var(--mincho);font-variant-numeric:tabular-nums}
.four dl,.quad dl{display:grid;grid-template-columns:1fr auto;gap:1px 8px;margin:6px 0 0;font-size:11px;color:var(--t3)}.four dd,.quad dd{margin:0;color:var(--t2);text-align:right}</style>`;
