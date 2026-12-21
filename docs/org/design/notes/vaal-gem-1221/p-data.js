// ページ全体の整理 (p1 / p2) の見本の数。オーナーが 12-21 に貼ったアプリの画面 (アイスショット・神) に寄せた仮の数 (計算していない)
window.P = {
  gem: { ja: "アイスショット", en: "Ice Shot", art: "../../../../../public/skill-art/SkillGemIceShot_gem.webp", kind: "スキルジェム", req: 15 },
  unit: "神", league: "Conquerors of Wraeclast", at: "12/21 09:41", n: 20,
  // ジェムの 3 つの状態 = 売値であり、買う道の買値でもある (手で入れる)
  states: [
    { id: "lv21", label: "レベル 21", cond: "品質 20%・コラプト済・2 重コラプトなし", price: 8.63 },
    { id: "q23", label: "品質 23%", cond: "コラプト済・2 重コラプトなし・レベル不問", price: 0.811 },
    { id: "fin", label: "完成品", cond: "21・23%・2 重コラプト済", price: 13.9 },
  ],
  // 素材 (相場。手で上書きでき、単価は時刻で固定)
  mats: [
    { id: "base", label: "低レベルのジェム本体", sub: "スキルジェムの原石 レベル 18 (レベル 15〜20 で一番安い物)", price: 0.35, src: true },
    { id: "prism", label: "宝石細工師のプリズム", price: 0.02 },
    { id: "jew", label: "宝飾職人のオーブ (完全)", price: 0.15 },
    { id: "vaal", label: "ヴァールオーブ", price: 0.03 },
    { id: "cry", label: "コラプトの結晶", price: 0.4 },
    { id: "u20", label: "原石 (レベル 20)", price: 0.6 },
  ],
  routes: [
    { id: "buy23", label: "品質 23% を買って結晶", best: true, cost: 1.45, per100: 64.6, pFin: 0.125, run: { cost: 29.0, profit: 18.7, pLoss: 0.091, pAny: 0.93, exp: 2.5 },
      out: [["hit", 0.125], ["mid", 0.375], ["lost", 0.25], ["miss", 0.25]] },
    { id: "craft", label: "自作 (ヴァール → 結晶)", note: "レベル +1 のあと: そのまま売る / 品質 23% のあと: 結晶でレベルを賭ける", cost: 1.11, per100: 22.0, pFin: 0.009, run: { cost: 22.2, profit: 4.9, pLoss: 0.41, pAny: 0.16, exp: 0.18 },
      out: [["hit", 0.009], ["mid", 0.24], ["lost", 0.05], ["miss", 0.70]] },
    { id: "plain", label: "自作 (賭けずにそのまま売る)", cost: 0.95, per100: -12.0, pFin: 0, run: { cost: 19.0, profit: -2.3, pLoss: 1, pAny: 0, exp: 0 }, out: [["miss", 1]] },
    { id: "buyFinished", label: "完成品を買う (基準)", base: true, cost: 13.9, per100: 0, pFin: 1, run: { cost: 278, profit: 0, pLoss: null, pAny: 1, exp: 20 }, out: [["hit", 1]] },
    { id: "buy21", label: "レベル 21 を買って結晶", cost: 9.1, per100: -18.5, pFin: 0.125, run: { cost: 182, profit: -33.7, pLoss: 0.6, pAny: 0.93, exp: 2.5 },
      out: [["hit", 0.125], ["mid", 0.375], ["lost", 0.25], ["miss", 0.25]] },
  ],
  // 一番得の道の結果の内訳
  bestOut: [
    { k: "hit", label: "レベル +1 当たり (完成品)", p: 0.125, net: 12.45 },
    { k: "mid", label: "外れ (レベル −1)", p: 0.375, net: -0.64 },
    { k: "lost", label: "破壊", p: 0.25, net: -1.45 },
    { k: "miss", label: "変化なし", p: 0.25, net: -0.64 },
  ],
  // 帳簿 (選んだ道 = 品質 23% を買って結晶、20 回)。qty は期待値で入っている。hand = 手で直した欄
  ledgerUse: [
    { ref: "q23", label: "品質 23% のジェム (買った物)", per: 1, qty: 20 },
    { ref: "cry", label: "コラプトの結晶", per: 1, qty: 22, hand: true, exp: 20 },
    { ref: "u20", label: "原石 (レベル 20)", sub: "結晶の後に残った物にだけ", per: 0.25, qty: 5 },
  ],
  ledgerSold: [
    { ref: "lv21", label: "レベル 21 (品質 20%)", qty: null },
    { ref: "q23", label: "品質 23%", qty: 6 },
    { ref: "fin", label: "完成品", qty: 3 },
    { ref: null, label: "その他 (外れの生存品など)", price: 0.2, qty: null },
  ],
};
window.fmt = {
  money: (v, sign) => (v == null ? "—" : (sign && v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toLocaleString("ja-JP", { maximumFractionDigits: Math.abs(v) < 1 ? 3 : 2 })),
  pct: (p) => (p == null ? "—" : (p * 100 >= 10 || p === 0 ? (p * 100).toFixed(0) : (p * 100).toFixed(1)) + "%"),
};
