// モックの見本の数 (計算はしていない。並びと見た目を見るための仮の数)。名前はジンのデータ currency-hover-ja.json と model-routes.ts の文で照らした
window.MOCK = {
  gem: { ja: "アーク", en: "Arc", art: "../../../../../public/skill-art/SkillGemArc_gem.webp", kind: "スキルジェム", req: 0 },
  vaalArt: "../../../../../public/ui-art/nav-vaal-on.webp",
  unit: "高貴",
  league: "Fate of the Vaal",
  // 売値 3 つ (A-34 の条件。Web はログインが無いので手で打つ + トレードへ)
  sales: [
    { id: "lv21", label: "レベル 21", cond: "5 ソケット以上 · 即時購入", price: 38, hint: "記録の最安 36〜41", tag: "Lv21" },
    { id: "q23", label: "品質 23%", cond: "5 ソケット以上 · 即時購入", price: 22, hint: "記録の最安 20〜25", tag: "Q23" },
    { id: "fin", label: "完成品", cond: "レベル 21 · 品質 23% · 二重コラプト", price: 160, hint: "記録の最安 150〜175", tag: "完成" },
  ],
  // 素材 (poe2scout の相場)
  mats: [
    { label: "低レベルジェム", price: 1.2 },
    { label: "宝石細工師のプリズム", price: 0.9 },
    { label: "ヴァールオーブ", price: 1.6 },
    { label: "コラプトの結晶", price: 4.8 },
    { label: "原石 (レベル 20)", price: 3.5 },
  ],
  // 経路 (A-31 の 5 つ)。outcomes の k = hit (完成) / mid (売れる外れ) / miss (外れ) / lost (破壊)
  routes: [
    { id: "craft", label: "自作 (ヴァール → 結晶)", cost: 9.4, per100: 31.2, pFin: 0.041, best: true,
      note: "レベル +1 のあと: 結晶で品質を賭ける / 品質 23% のあと: 結晶でレベルを賭ける",
      outcomes: [
        { k: "hit", label: "レベル +1 → 結晶で品質 23% 当たり (完成品)", p: 0.021, net: 150.6 },
        { k: "hit", label: "品質 23% → 結晶でレベル +1 当たり (完成品)", p: 0.020, net: 150.6 },
        { k: "mid", label: "レベル +1 → 結晶で外れ (レベル 21 のまま、品質は崩れる)", p: 0.063, net: 28.6 },
        { k: "mid", label: "品質 23% → 結晶で外れ (レベル −1)", p: 0.061, net: 4.2 },
        { k: "lost", label: "結晶で破壊", p: 0.085, net: -9.4 },
        { k: "miss", label: "外れ (変化なし / レベル −1 / 品質 22% 以下 / ソケット増減)", p: 0.75, net: -6.1 },
      ] },
    { id: "buy23", label: "品質 23% を買って結晶", cost: 27.5, per100: 12.8, pFin: 0.125,
      outcomes: [
        { k: "hit", label: "レベル +1 当たり (完成品)", p: 0.125, net: 132.5 },
        { k: "mid", label: "外れ (レベル −1)", p: 0.375, net: -12.0 },
        { k: "lost", label: "破壊", p: 0.25, net: -27.5 },
        { k: "miss", label: "変化なし", p: 0.25, net: -5.5 },
      ] },
    { id: "buy21", label: "レベル 21 を買って結晶", cost: 44.0, per100: -6.3, pFin: 0.125,
      outcomes: [
        { k: "hit", label: "品質 23% 当たり (完成品)", p: 0.125, net: 116.0 },
        { k: "mid", label: "外れ (レベル 21 のまま、品質は崩れる)", p: 0.375, net: -6.0 },
        { k: "lost", label: "破壊", p: 0.25, net: -44.0 },
        { k: "miss", label: "変化なし", p: 0.25, net: -6.0 },
      ] },
    { id: "plain", label: "自作 (賭けずにそのまま売る)", cost: 6.1, per100: -18.0, pFin: 0,
      outcomes: [{ k: "miss", label: "レベル 20 · 品質 20% で売る", p: 1, net: -1.1 }] },
    { id: "buyFinished", label: "完成品を買う (基準)", cost: 160, per100: 0, pFin: 1, base: true,
      outcomes: [{ k: "hit", label: "そのまま手に入る", p: 1, net: 0 }] },
  ],
  attempts: 20,
  risk: { craft: { cost: 188, profit: 58.7, pLoss: 0.31, pAny: 0.57, exp: 0.82 },
          buy23: { cost: 550, profit: 70.4, pLoss: 0.27, pAny: 0.93, exp: 2.5 },
          buy21: { cost: 880, profit: -55.4, pLoss: 0.58, pAny: 0.93, exp: 2.5 } },
};
// 表示の小さな手伝い
window.fmt = {
  money: (v, sign) => (v == null ? "—" : (sign && v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString("ja-JP", { maximumFractionDigits: 1 })),
  pct: (p) => (p * 100 >= 10 || p === 0 ? (p * 100).toFixed(0) : (p * 100).toFixed(1)) + "%",
};
