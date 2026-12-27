/**
 * check-gem-math-reset.mjs — check-gem-math.mjs の続き (500 行の決まり G-26d で分けた。単独では回さず、check-gem-math から run を呼ぶ)
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// A-35 上 (値段・予算・回数・道・前提) が変わったら、収支の使った数・売れた数の手入力は全部消えて既定に戻る (12-23 オーナー
// 「予算とか変わったら色々数字もデフォで入る入力とかも一緒にしないと1回設定したら全部手入力しないといけないよね」→ 案 A)。
// 単価・売値の手入力は残る・同じジェムを開き直しても消えない・アプリの帳簿 (同じ ledger.ts) も同じ
// ---------------------------------------------------------------------------
export async function run({ bundle, check, dir }) {
  try {
    const mem = new Map();
    globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
    const src = (f) => JSON.stringify(join(process.cwd(), "src", f).replace(/\\/g, "/"));
    const entry = join(dir, "reset.ts");
    writeFileSync(entry, [
      `export { marketStore } from ${src("state/market-store.ts")};`,
      `export { useVaalWeb } from ${src("web/vaal/use-vaal-web.ts")};`,
      `export { useGemCorrupt } from ${src("views/gem-corrupt/useGemCorrupt.ts")};`,
      `export { useGemLedger } from ${src("views/gem-corrupt/ledger.ts")};`,
      `export { useGemSaleManual } from ${src("views/gem-corrupt/use-gem-sale-manual.ts")};`,
      `export { GEMS } from ${src("views/gem-corrupt/gem-list.ts")};`,
      `export { materialTotalText } from ${src("views/gem-corrupt/material-use.ts")};`,
      `export { history } from ${src("views/gem-corrupt/vaal-memory.ts")};`,
    ].join("\n"));
    const w = await bundle(entry, "reset.mjs");
    const D = 300, C = D / 55;
    w.marketStore.league.value = { Value: "Check35r", DivinePrice: D, ChaosDivinePrice: 55 };
    const it = (ApiId, CurrentPrice) => ({ ApiId, Text: ApiId, CurrentPrice, ItemId: 1 });
    w.marketStore.items.value = [it("uncut-skill-gem-16", 2.5), it("uncut-skill-gem-20", 3.33 * D), it("gcp", 1.2), it("perfect-jewellers-orb", 40), it("vaal", 2), it("crystallised-corruption", 13.9 * C)];
    const gem = w.GEMS.find((x) => !x.spirit && !x.buyOnly && x.kind === "skill");
    const tick = () => new Promise((r) => setTimeout(r, 0));

    // ---- Web ----
    const v = w.useVaalWeb();
    v.openGem(gem);
    v.g.typedSale.value = { level21: { v: 5, c: "divine" }, quality23: { v: 2, c: "divine" }, finished: { v: 17, c: "divine" } };
    await tick();
    v.compareMode.value = "budget";
    v.budgetTyped.value = { v: 100, c: "divine" };
    v.budgetTouched.value = true;
    v.chooseRoute("buy23");
    await tick();
    const L = () => v.ledger.ledger.value;
    const ans = () => v.chosen.value.run.profit;
    const typeAll = async () => {
      v.ledger.setQtyValue("buyQuality23", 7);
      v.ledger.setQtyValue("crystal", 3);
      v.ledger.setSoldValue("soldFinished", 9);
      await tick();
    };
    v.setSale("eachOther", 0.5 * D);
    v.setMaterial("buyQuality23", 2.5 * D, { v: 2.5, c: "divine" });
    await tick();
    await typeAll();
    check("A-35 Web 予算 100 神で打った数が入っている", L().qty.buyQuality23 === 7 && L().sold.soldFinished === 9, `n=${v.ledgerAttempts.value} qty=${JSON.stringify(L().qty)} sold=${JSON.stringify(L().sold)}`);
    const n100 = v.ledgerAttempts.value;
    v.budgetTyped.value = { v: 50, c: "divine" };
    await tick();
    check("A-35 Web 予算 100 → 50 神: 使った数・売れた数の手入力が消える", Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `n ${n100} → ${v.ledgerAttempts.value} qty=${JSON.stringify(L().qty)} sold=${JSON.stringify(L().sold)}`);
    check("A-35 Web 予算 100 → 50 神: 単価・売値の手入力は残る", L().eachOther === 0.5 * D && Math.abs(v.g.calcSale.value.quality23 - 2.5 * D) < 1e-9, `eachOther=${L().eachOther} q23=${v.g.calcSale.value.quality23}`);
    const fin = v.exact.sales.value.find((s) => s.slot === "finished");
    check("A-35 Web 予算 100 → 50 神: 売れた数 = 期待値 (切り捨て)・収支 = 答え", fin && fin.override == null && fin.qty === fin.auto && Math.abs(v.exact.totals.value.profit - ans()) < 1e-6, `完成品 ${fin?.qty} (期待 ${fin?.auto}) 収支 ${(v.exact.totals.value.profit / D).toFixed(4)} / 答え ${(ans() / D).toFixed(4)} 神`);
    // 回数が同じでも予算を替えたら消す
    await typeAll();
    const nBefore = v.ledgerAttempts.value;
    v.budgetTyped.value = { v: 50, c: "divine" }; // 同じ値を入れ直しても deep watch は動かない → 少しだけ替える
    v.budgetTyped.value = { v: 50.01, c: "divine" };
    await tick();
    check("A-35 Web 予算を少し替えて回数が同じでも消える", Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `n ${nBefore} → ${v.ledgerAttempts.value}`);
    // 「全部 0 に」の後の入れる印
    v.exact.zeroCounts();
    await tick();
    const pend0 = v.exact.pending.value.size;
    v.budgetTyped.value = { v: 60, c: "divine" };
    await tick();
    check("A-35 Web 「全部 0 に」の後に予算を替えると入れる印も消える", pend0 > 0 && v.exact.pending.value.size === 0 && Object.keys(L().qty).length === 0, `印 ${pend0} → ${v.exact.pending.value.size}`);
    // 回数で比べる: 回数・道
    v.compareMode.value = "attempts";
    v.attempts.value = 15;
    await tick();
    await typeAll();
    v.attempts.value = 20;
    await tick();
    check("A-35 Web 回数 15 → 20: 消える", Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `qty=${JSON.stringify(L().qty)} sold=${JSON.stringify(L().sold)}`);
    await typeAll();
    v.chooseRoute("craftMix");
    await tick();
    check("A-35 Web 道を替える: 消える", v.ledger.ledgerRouteId.value === "craftMix" && Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `route=${v.ledger.ledgerRouteId.value}`);
    await typeAll();
    v.g.params.value = { ...v.g.params.value, crystalDestroy: 0.4 };
    await tick();
    check("A-35 Web 前提を替える: 消える", Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `qty=${JSON.stringify(L().qty)} sold=${JSON.stringify(L().sold)}`);
    await typeAll();
    v.setMaterial("gcp", 1.5);
    await tick();
    check("A-35 Web 回数で比べる時に素材の単価を直す: 消える", Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `qty=${JSON.stringify(L().qty)}`);
    await typeAll();
    v.g.typedSale.value = { ...v.g.typedSale.value, finished: { v: 18, c: "divine" } };
    await tick();
    check("A-35 Web 回数で比べる時にジェムの値段を直す: 消える", Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `qty=${JSON.stringify(L().qty)}`);
    await typeAll();
    await new Promise((r) => setTimeout(r, 500)); // 道・回数の覚え (400 ms の間) を待つ
    v.openGem(gem);
    await tick();
    check("A-35 Web 同じジェムを開き直しても打った数は残る", L().qty.buyQuality23 === 7 && L().sold.soldFinished === 9, `qty=${JSON.stringify(L().qty)} sold=${JSON.stringify(L().sold)}`);

    // ---- 売るソケット 5 / 2 (A-31s) も上 ----
    const q2 = (a, b, c) => ({ level21: { v: a, c: "divine" }, quality23: { v: b, c: "divine" }, finished: { v: c, c: "divine" } });
    const jew = () => w.materialTotalText(v.exact.rows.value, "perfectJeweller", v.ledgerAttempts.value, v.g.sockets.value);
    const minSock = () => decodeURIComponent(v.g.tradeUrl("finished") ?? "").match(/"gem_sockets":\{"min":(\d)/)?.[1];
    const finNow = () => v.g.sale.value.finished;
    const sock = async (n) => { v.g.setSocketPlan(n); await tick(); await tick(); };
    v.g.typedSale.value = q2(5, 2, 17);
    v.chooseRoute("craftMix");
    await tick();
    await typeAll();
    const s5 = { typed: Object.keys(L().qty).length, jew: jew(), min: minSock(), up: v.chosen.value.r.upfront };
    await sock(2);
    check("A-31s 5 → 2 ソケット: 使った数・売れた数の手入力が消える", s5.typed > 0 && Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `前 ${s5.typed} 個 → qty=${JSON.stringify(L().qty)} sold=${JSON.stringify(L().sold)}`);
    check("A-31s 2 の売値は別の行 (まだ無い = 空)", finNow() == null, `完成品 ${finNow()}`);
    v.g.typedSale.value = q2(4, 1.5, 12);
    await tick();
    v.chooseRoute("craftMix");
    await tick();
    check("A-31s 2 は宝飾職人を使わない (数の字・確定費用)", !s5.jew.includes("使わない") && jew().includes("使わない") && Math.abs(s5.up - v.chosen.value.r.upfront - 40) < 1e-6, `5 = ${s5.jew} / 2 = ${jew()}、費用の差 ${s5.up - v.chosen.value.r.upfront}`);
    check("A-31s トレードの条件: 5 は 5 以上、2 は 2 以上", s5.min === "5" && minSock() === "2", `5: ${s5.min} / 2: ${minSock()}`);
    v.keepRecord();
    await tick();
    check("A-31s 2 で残した収支は履歴に 2 の印", w.history.value[0]?.sockets === 2, JSON.stringify(w.history.value[0] ?? null));
    await sock(5);
    const b5 = finNow();
    await sock(2);
    const b2 = finNow();
    await sock(5); // 後のアプリの部は 5 で見る (覚えはモジュールの中にも残る)
    check("A-31s 5 と 2 を行き来しても売値は両方残る", Math.abs(b5 - 17 * D) < 1e-6 && Math.abs(b2 - 12 * D) < 1e-6, `5 = ${b5 / D} 神 / 2 = ${b2 / D} 神`);

    // 売値が同じでも消える (売値の替わりで消えたのと分ける)
    await sock(2);
    v.g.typedSale.value = q2(5, 2, 17);
    await tick();
    await typeAll();
    const same = Object.keys(L().qty).length;
    await sock(5);
    check("A-31s 5 と 2 の売値が同じでも、替えると手入力が消える", same > 0 && finNow() === 17 * D && Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `前 ${same} 個 → qty=${JSON.stringify(L().qty)}`);

    // ---- アプリ (同じ ledger.ts) ----
    await new Promise((r) => setTimeout(r, 1000)); // 上の操作で立った覚えの時計 (画面 400 ms → 置き場 400 ms の 2 段) を、アプリの部の前に走らせ切る (混んだ時に途中で走って帳簿に書き、揺れた。12-23 出し 1.0.42)
    mem.clear();
    const g = w.useGemCorrupt({ sale: w.useGemSaleManual }); // 帳簿は同じ ledger.ts (売値の入口だけ Web の物)
    const A = w.useGemLedger(g, g.attempts);
    g.select(gem);
    g.attempts.value = 10;
    await tick();
    A.setQtyValue("baseGem", 4);
    A.setSoldValue("soldFinished", 2);
    await tick();
    A.clearCounts();
    await tick();
    check("A-35 アプリ 「数を期待値に戻す」は売れた数を消さない", Object.keys(A.ledger.value.qty).length === 0 && A.ledger.value.sold.soldFinished === 2, `sold=${JSON.stringify(A.ledger.value.sold)}`);
    A.setQtyValue("baseGem", 4);
    await tick();
    g.attempts.value = 20;
    await tick();
    check("A-35 アプリ 回数 10 → 20: 使った数・売れた数が消える", Object.keys(A.ledger.value.qty).length === 0 && Object.keys(A.ledger.value.sold).length === 0, `qty=${JSON.stringify(A.ledger.value.qty)} sold=${JSON.stringify(A.ledger.value.sold)}`);
    A.setQtyValue("baseGem", 4);
    A.setSoldValue("soldFinished", 2);
    A.setEach("eachOther", 100);
    await tick();
    const other = g.routes.value.find((r) => r.id !== A.ledgerRouteId.value)?.id;
    A.setRoute({ target: { value: other } });
    await tick();
    check("A-35 アプリ 道を替える: 消える・売値の手入力は残る", Object.keys(A.ledger.value.qty).length === 0 && Object.keys(A.ledger.value.sold).length === 0 && A.ledger.value.eachOther === 100, `route=${A.ledgerRouteId.value} eachOther=${A.ledger.value.eachOther}`);
  } catch (e) {
    check("A-35 上が変わったら収支の数を既定へ (読み込み)", false, String(e).slice(0, 300));
  }
}
