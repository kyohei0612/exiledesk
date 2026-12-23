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
    v.chooseRoute("craft");
    await tick();
    check("A-35 Web 道を替える: 消える", v.ledger.ledgerRouteId.value === "craft" && Object.keys(L().qty).length === 0 && Object.keys(L().sold).length === 0, `route=${v.ledger.ledgerRouteId.value}`);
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

    // ---- アプリ (同じ ledger.ts) ----
    await new Promise((r) => setTimeout(r, 500)); // 開き直しで立った覚えの 400 ms の時計を、アプリの部の前に走らせ切る (混んだ時に途中で走って帳簿に書き、揺れた。12-23 出し 1.0.42)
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
