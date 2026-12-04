// 受け口の表 — web の Worker (段 3、12-04 決まりの機械管理。オーナー 12-03「機械的に管理しようルールを全て」)。
// 短い URL の口の数の決まり (Y-32 Y-35 Y-35b Y-94) はこの 1 か所が正。live の Worker の表は server/live/src/gates.ts。
// 紙 docs/spec/system.md の「受け口の表」の節は server/live/scripts/gates-table.mjs が作る (--check で紙とのずれを止める)。
// 数を変える = 決まりを変える。先にオーナーと揉んでから (G-20)。
// 1 行 = { v: 値, unit: 紙に出す単位, rule: 紙の行, what: 紙に出す言葉 }

export const WEB_LIMITS = {
  recipeCodeMax: { v: 200000, unit: "字", rule: "Y-35b", what: "/r/new: code" },
  recipeBodyExtra: { v: 4000, unit: "字", rule: "Y-35b", what: "/r/new: 本文の上限 = code の上限 + これ (カード絵の値と JSON の枠)" },
  recipeFullMax: { v: 16000, unit: "字", rule: "Y-35b", what: "/r/<id>: これより長い code は丸ごと展開せず頭だけ読む" },
  recipeHeadMax: { v: 4000, unit: "字", rule: "Y-35b", what: "/r/<id>: 頭だけ読む時に展開する長さ" },
  recipeCardMax: { v: 3000, unit: "字", rule: "Y-35", what: "/r/new: カード絵の値 card の JSON (超えたら card を捨てる)" },
  recipeCardMods: { v: 8, unit: "行", rule: "Y-35", what: "カード絵の値: MOD の行" },
  recipePerIp: { v: 20, unit: "本", rule: "Y-32", what: "/r/new: 同じ IP から (下の間に)" },
  recipePerIpMs: { v: 10 * 60 * 1000, unit: "ms", rule: "Y-32", what: "/r/new: 同じ IP の数を数える間" },
  recipePerDay: { v: 2000, unit: "本", rule: "Y-32", what: "/r/new: 全体で (下の間に)" },
  recipePerDayMs: { v: 24 * 60 * 60 * 1000, unit: "ms", rule: "Y-32", what: "/r/new: 全体の数を数える間" },
  spamCodeMax: { v: 8000, unit: "字", rule: "Y-32", what: "/s/new: 運試しの code" },
  spamPerIp: { v: 20, unit: "本", rule: "Y-32", what: "/s/new: 同じ IP から (下の間に。もうある中身は数えない)" },
  spamPerIpMs: { v: 10 * 60 * 1000, unit: "ms", rule: "Y-32", what: "/s/new: 同じ IP の数を数える間" },
};
