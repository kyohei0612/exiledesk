/**
 * tree-box-table.ts — 箱の種類 × 見せ方の表 (段 3、12-03 夜。オーナー「機械的に管理しようルールを全て」・ブラック 262)。import の無いファイル (台本 scripts/sim-box-table.mjs が node で直に読み、紙 sim-rules-view.md の H 節を作る)。
 * 箱の種類を足すと、型が見せ方の全部の列 (題・付け足し・重なった時の名前・枠の色・外れの側か) と紙の行を書かせる。決まっていないマスは ask (スイッチ名つき)。
 * どの箱がどの種類かは tree-box-kind の boxKindOf (上から順に当てる、BOX_PICK_ORDER) の 1 か所。題は tree-names の headOf が種類で呼び分ける。
 * 行き先 (完成にできる・自動の ↩ の先) は段 4 (end・hand-table の表) で足す
 */

/** 箱の種類 (題の分かれ方ごと。辞書 sim-dict 1-1 + 神の目標・フラクチャー・カタリスト・打たない箱・帯の頭) */
export const BOX_KINDS = [
  "start", "hit", "anyOf", "halfHit", "hitBare", "divineHit", "divineMiss", "fracIfHit", "fracIfMiss", "fracHit", "fracMiss",
  "junk", "junkGone", "lost", "any", "catalystAny", "pass", "branch", "clash", "lowTier", "stop", "seen", "bandHead",
] as const;
export type BoxKind = (typeof BOX_KINDS)[number];
/** 結果の種類 (TreeBox["out"] と同じ。import しないので写し、tree-box-kind で型を合わせる) */
export const BOX_OUTS = ["start", "hit", "junk", "junkGone", "lost", "any", "pass", "branch", "blocked"] as const;
export type BoxOut = (typeof BOX_OUTS)[number];

/** 題の作り (tree-names の headOf の呼び分け) */
export type TitleWay =
  | "hitName" // 「<狙い>が付いた」(入れ替わり・削減の組・付き方を添える。片方だけ当たりは「外れ MOD が付いた (<狙い>も)」、フラクチャーは「〜がフラクチャーされた場合 / 〜が固定された」)
  | "divine" // 神の目標「目標以上 / 目標未満」
  | "fracIfMiss" // 「外れ MOD がフラクチャーされた場合」
  | "fracMiss" // 「外れ MOD が固定された」
  | "catalyst" // 「品質を上げた後」
  | "outName" // 結果の名前 (スタート・外れ・狙いが消えた…) に鍵の付け足し (尻尾)
  | "clash" // 「<エッセンス> が打てない (同じ系統の MOD が付いている)」/「後の <エッセンス> と同じ系統の MOD が付いた」
  | "lowTier" // 「<狙い> 低ティア MOD」
  | "stop" // 「打てず止まり」
  | "seen" // 「外れ (打たない)」
  | "bandHead"; // 「MOD レベルごとの設定」
/** 題の後ろの付け足しを受けるか: hit = 当たりの付け足し (入れ替わり・削減の組・付き方) / tail = 鍵の付け足し全部 (外れの側・消えた MOD・付き方・偶然の狙い・「いずれか」の本・順位・中身の数) / none = 付けない */
export type Tails = "hit" | "tail" | "none";
/** 同じ手の下で重なった・まとめた時の名前: outs = 結果の名前を「・」で並べる / aims = 付いた狙いを「・」(2 つとも)・「か」(どれか) で並べる / lowTierMates = 重なった低ティアの狙いを並べる / joined = 「当たり以外 n 通り」/ none = 重ならない */
export type Merged = "outs" | "aims" | "lowTierMates" | "joined" | "none";
export interface BoxLook {
  /** 結果の種類 ("*" = どれでも。打たない箱・帯の頭) */ out: BoxOut | "*";
  /** 題の作り */ title: TitleWay;
  /** 題の付け足し */ tails: Tails;
  /** 重なった時の名前 */ merged: Merged;
  /** 枠と題の札の色をほかの結果の種類の色にする (無ければ箱の結果の種類の色 OUT_RGB)。片方だけ当たりは題の種類 (打たない箱・帯の頭) より先に色だけ当てる (tree-box-kind の kindRgbOf) */ color?: BoxOut;
  /** 決まっていないマス (見本帳でオーナーと決める、スイッチ名) */ ask?: string;
}

// 狙いが消えた箱は予見の紫と分けて草色 GRASS (view C11)
const GOLD = "224,176,96", RED = "224,112,122", GRAY = "154,167,184", GRASS = "176,190,104", SAND = "200,184,150", TEAL = "120,200,190", BROWN = "196,140,90", SKY = "95,180,224", PURPLE = "190,160,255";
/** 結果の種類ごとの枠と題の札の色 (r,g,b。線の色と同じ系統: 進む = 金 / 外れ・消えた = 赤・草色・灰 / 始まり = 水色。tree-names の OUT_LOOK が読む) */
export const OUT_RGB: Record<BoxOut, string> = { start: SKY, hit: GOLD, junk: RED, junkGone: GRAY, lost: GRASS, any: SAND, pass: SAND, branch: TEAL, blocked: BROWN };
/** 結果の種類ごとに、行の札で外れの側として見るか (tree-row-tags の MISS_OUTS が読む) */
/** 色の名前 (紙に出す) */
export const OUT_COLOR_NAME: Record<BoxOut, string> = { start: "水色", hit: "金", junk: "赤", junkGone: "灰", lost: "草色", any: "砂色", pass: "砂色", branch: "青緑", blocked: "茶" };
export const OUT_MISS: Record<BoxOut, boolean> = { start: false, hit: false, junk: true, junkGone: true, lost: true, any: true, pass: false, branch: false, blocked: false };
/** 1 種類 = 1 行。列を書き忘れると型で落ちる */
export const BOX_LOOK: Record<BoxKind, BoxLook> = {
  start: { out: "start", title: "outName", tails: "tail", merged: "none" },
  hit: { out: "hit", title: "hitName", tails: "hit", merged: "aims" },
  anyOf: { out: "hit", title: "hitName", tails: "hit", merged: "aims" },
  halfHit: { out: "hit", title: "hitName", tails: "hit", merged: "aims", color: "junk" },
  hitBare: { out: "hit", title: "outName", tails: "tail", merged: "outs" },
  divineHit: { out: "hit", title: "divine", tails: "none", merged: "none" },
  divineMiss: { out: "junk", title: "divine", tails: "none", merged: "none" },
  fracIfHit: { out: "hit", title: "hitName", tails: "none", merged: "aims" },
  fracIfMiss: { out: "junk", title: "fracIfMiss", tails: "none", merged: "none" },
  fracHit: { out: "hit", title: "hitName", tails: "none", merged: "aims" },
  fracMiss: { out: "junk", title: "fracMiss", tails: "none", merged: "none" },
  junk: { out: "junk", title: "outName", tails: "tail", merged: "outs" },
  junkGone: { out: "junkGone", title: "outName", tails: "tail", merged: "outs" },
  lost: { out: "lost", title: "outName", tails: "tail", merged: "outs" },
  any: { out: "any", title: "outName", tails: "tail", merged: "outs" },
  catalystAny: { out: "any", title: "catalyst", tails: "none", merged: "none" },
  pass: { out: "pass", title: "outName", tails: "tail", merged: "outs" },
  branch: { out: "branch", title: "outName", tails: "tail", merged: "outs" },
  clash: { out: "blocked", title: "clash", tails: "none", merged: "none" },
  lowTier: { out: "blocked", title: "lowTier", tails: "none", merged: "lowTierMates" },
  stop: { out: "blocked", title: "stop", tails: "none", merged: "none" },
  seen: { out: "*", title: "seen", tails: "none", merged: "joined" },
  bandHead: { out: "*", title: "bandHead", tails: "none", merged: "none" },
};

/** 種類を上から順に当てる (tree-box-kind の boxKindOf の順。順も決まり) */
export const BOX_PICK_ORDER: ReadonlyArray<readonly [BoxKind | "…", string]> = [
  ["seen", "打たない箱 (TreeBox.seen)"],
  ["bandHead", "帯で見せる枠の頭 (帯が 2 つ以上)"],
  ["clash", "blocked + 鍵 ec:"],
  ["lowTier", "blocked + 鍵 lt:"],
  ["stop", "blocked (鍵無し)"],
  ["divineHit", "親の手が神の目標 + hit"],
  ["divineMiss", "親の手が神の目標 + junk"],
  ["hitBare", "hit + 狙いの無い (古い版の) 箱"],
  ["fracIfHit", "hit + 親の手が狙い無しのフラクチャー (free)"],
  ["fracHit", "hit + 親の手が乱数で選ぶ手 (pick random)・フラクチャー"],
  ["halfHit", "hit + 2 つ狙いの片方だけ当たり"],
  ["anyOf", "hit + 「どれか」(anyOf)"],
  ["hit", "hit"],
  ["fracIfMiss", "junk + 親の手が狙い無しのフラクチャー"],
  ["fracMiss", "junk + 親の手が乱数で選ぶ手・フラクチャー"],
  ["catalystAny", "any + 親の手がカタリスト + まとめていない"],
  ["…", "ほかは結果の種類のまま (start・junk・junkGone・lost・any・pass・branch)"],
];

/** 種類をまたいで上から塗る枠の色 (TreeBox の rgb の順: 失敗 > 完成 > 予見 > 種類の色) */
export const STATE_RGB = { fail: RED, done: "242,210,122", foresee: PURPLE } as const;

/** [日本語, 英語]。{名前} の所は使う所が埋める (fillWords) */
export type Words = readonly [string, string];
/**
 * 小札 (MOD の行に付く札) の字と色。where: tag = 行の札 (RowTag の text・tone)、after = 行の後ろの色付きの印 (RowTag の after、rgb)。
 * replace = 行の名前ごと置き換える・noTier = 左の札は側の字だけ (RowTag と同じ)。file = 使うファイル (紙に出す)
 */
export interface SmallTag { where: "tag" | "after"; text: Words; tone?: "bad" | "warn" | "good" | "info"; rgb?: string; title?: Words; replace?: true; noTier?: true; file: string; src: string }
const WHITTLE = "tree-whittle-marks", WAY = "tree-way-mods", GOAL = "use-goal-shown";
export const SMALL_TAGS = {
  // 削減の手前の枠の比べる相手の行: 次の削減での行き先 (スイッチ whittleGone、box G16)。無ければ「比べる相手」
  whittleGoneHi: { where: "tag", text: ["消える", "Removed"], tone: "bad", title: ["外れの MOD レベルの方が高いので、次の削減でこの MOD が消える", "The miss has a higher mod level, so whittling removes this mod"], file: WHITTLE, src: "box G16" },
  whittleGoneEq: { where: "tag", text: ["半々で消える", "50% removed"], tone: "warn", title: ["外れと MOD レベルが同じなので、次の削減でこの MOD か外れが半々で消える", "Same mod level as the miss: whittling removes this mod or the miss, half and half"], file: WHITTLE, src: "box G16" },
  whittleGoneShare: { where: "tag", text: ["1/{n} で消える", "1/{n} removed"], tone: "warn", title: ["MOD レベルが一番低い {n} つ (外れを含む) のうちどれか 1 つが、次の削減で消える", "One of the {n} lowest-level mods (the miss included) is removed by the next whittling"], file: WHITTLE, src: "box G16b" },
  whittleGoneLo: { where: "tag", text: ["残る", "Stays"], tone: "info", title: ["外れの MOD レベルの方が低いので、次の削減では外れが消えてこの MOD は残る", "The miss has a lower mod level, so whittling removes the miss and this mod stays"], file: WHITTLE, src: "box G16" },
  whittleCompared: { where: "tag", text: ["比べる相手", "Compared"], tone: "info", title: ["外れ以外で MOD レベルが一番低い MOD (削減で次に消える物)。外れ MOD の ▼ ＝ ▲ はこれと比べた", "The lowest-level mod other than the miss (the next to go with whittling). The miss's ▼ = ▲ compares with this"], file: WHITTLE, src: "S-65c ⑧" },
  whittleMiss: { where: "tag", text: ["外れ MOD", "Miss mod"], tone: "bad", replace: true, noTier: true, file: WHITTLE, src: "S-65c ⑧" },
  // 外れの行の後ろの組の印 (低い = 緑・同じ = 金黄・高い = 紅。箱の下の帯も同じ色。元の番号は src の列)
  whittleLvLo: { where: "after", text: ["▼ MOD レベルが低い", "▼ lower mod level"], rgb: "122,196,132", title: ["外れの MOD レベルが比べる相手より低い = 次の削減で外れが消える", "The miss mod level is lower than the compared mod: whittling removes the miss"], file: WHITTLE, src: "S-65c ⑧" },
  whittleLvEq: { where: "after", text: ["＝ 同じ MOD レベル", "= same mod level"], rgb: "226,190,96", title: ["外れの MOD レベルが比べる相手と同じ = 次の削減は外れか比べる相手が半々で消える", "Same mod level as the compared mod: whittling removes either, half and half"], file: WHITTLE, src: "S-65c ⑧" },
  whittleLvHi: { where: "after", text: ["▲ 残す MOD より高い MOD レベル", "▲ higher mod level"], rgb: "214,72,110", title: ["外れの MOD レベルが比べる相手より高い = 次の削減で比べる相手 (残したい MOD) が消える", "The miss mod level is higher: whittling removes the compared mod (a mod to keep)"], file: WHITTLE, src: "S-65c ⑧" },
  whittleSplit: { where: "after", text: ["MOD レベルごとの枝へ", "Split by mod level"], rgb: "214,190,140", title: ["この外れの MOD レベルは人ごとに違うので、下の帯 (低い・同じ・高い) ごとの枝へ分かれる", "This miss's mod level differs per run, so it splits into the bands below (lower / same / higher)"], file: WHITTLE, src: "S-65c ⑫" },
  // 道の MOD の束 (完成形のカード)
  wayDesecrated: { where: "tag", text: ["どれか 1 つ", "Any 1"], tone: "info", title: ["冒涜の MOD はアイテムに 1 つまで。束のどれか 1 つが付く (ツリーの骨の手はベースに付く MOD 全部から選べる)", "Only 1 desecrated mod per item. One of the group is added (Bones in the tree can pick from every mod the base can have)"], file: WAY, src: "S-10b" },
  wayBundle: { where: "tag", text: ["どれか {lim} つ残る", "Any {lim} stay"], tone: "info", title: ["エッセンス・合金の MOD は同時に {lim} つまで。束のどれかが残り、ほかは途中で付けて消える (ツリーはゲームどおり)", "Up to {lim} Essence / Alloy mod(s) at once. One of the group stays, the others are added and removed on the way (the tree follows the game)"], file: WAY, src: "S-10b" },
  // 打てない枝の箱の同じ系統の行 (スイッチ simLeftSmall、box B17。オーナー 12-02 夜「同一ファミリーMODって名前に」= 段は人ごとに違うので名前ごと替えて段を出さない。数えは変えない)
  clashFamily: { where: "tag", text: ["同一ファミリー MOD", "Same-family mod"], tone: "warn", replace: true, noTier: true, title: ["{pre}{ess} と同じ系統の MOD (この MOD があると {ess} が打てない。付いた段は人ごとに違う): {mod}", "A mod of the same group as {preEn}{ess} ({ess} can't be used while it's on; the tier differs per run): {mod}"], file: "tree-row-tags", src: "box B17" },
  // 完成形の札
  goalFlux: { where: "tag", text: ["フラックス ← {was}", "Flux ← {was}"], tone: "info", title: ["完成形はフラックスで変えた形 (狙いは変える前の {was})", "The final item after the Flux (the target is {was} before it)"], file: GOAL, src: "S-10h" },
  goalEle1: { where: "tag", text: ["{name}", "{name}"], tone: "info", replace: true, title: ["火・冷気・雷耐性のどれか 1 つがティア以上で当たり", "Any one of fire / cold / lightning at this tier or better"], file: GOAL, src: "S-10h ③" },
  goalEleN: { where: "tag", text: ["{name}", "{name}"], tone: "info", replace: true, title: ["火・冷気・雷耐性のうち違う元素 {n} つがティア以上で当たり", "{n} different elements among fire / cold / lightning at this tier or better"], file: GOAL, src: "S-10h ③" },
} as const satisfies Record<string, SmallTag>;
/** 字の {名前} を埋める */
export const fillWords = (w: Words, p: Readonly<Record<string, string | number>> = {}): [string, string] => [w[0], w[1]].map((s) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m))) as [string, string];export type SmallTagKey = keyof typeof SMALL_TAGS;

/** 紙の行 (sim-rules-view.md の H 節)。covers = この行が言う種類 (全部の種類をどれかの行が言う、台本が見る) */
export interface BoxNote { id: string; covers: readonly BoxKind[]; how: string; src: string }
export const BOX_NOTES: readonly BoxNote[] = [
  { id: "H1", covers: ["hit", "anyOf"], how: "金。題は「<狙い>が付いた」(どれかは「か」・2 つとも付いたは「・」で並べる)。入れ替わり・削減の組・付き方を ( ) で添える", src: "S-22・S-60e2" }, // view H1
  { id: "H2", covers: ["halfHit"], how: "外れの赤。題は「外れ MOD が付いた (<狙い>も)」。中の扱いは当たりのまま", src: "S-22d2" }, // view H2
  { id: "H3", covers: ["divineHit", "divineMiss"], how: "神の目標。題は「目標以上」(金) /「目標未満」(赤)", src: "S-202" }, // view H3
  { id: "H4", covers: ["fracIfHit", "fracIfMiss", "fracHit", "fracMiss"], how: "フラクチャー。「〜がフラクチャーされた場合」(✦ の印の無い木の選べる固定) /「〜が固定された」(乱数・確定)。色は当たり 金・外れ 赤。外れの 2 つは外れの箱を作らない決め (hand-table SG-01) の前に保存した木だけ。付け足しは付けない", src: "S-41・S-42・S-160" }, // view H4
  { id: "H5", covers: ["junk", "junkGone", "lost", "any", "pass", "branch", "start", "hitBare"], how: "結果の名前 (スタート 水色・狙いの無い古い当たり 金・外れ 赤・外れが消えた 灰・狙いが消えた 草色・打った後 / 品質を上げた後 砂色・分かれ目の先 青緑) に鍵の付け足し (増えた側・消えた MOD・付き方・偶然の狙い・「いずれか」の本・削減の順位と組・中身の数)。まとめた箱は結果の名前を「・」で並べる", src: "S-41・S-65b・S-21" }, // view H5
  { id: "H6", covers: ["catalystAny"], how: "狙い無しのカタリストの手の下の打った後は「品質を上げた後」(砂色。まとめた箱は除く)", src: "S-31b" }, // view H6
  { id: "H7", covers: ["clash", "lowTier", "stop"], how: "茶。打てない枝「<エッセンス> が打てない…」(スイッチ simLeftSmall の下は「エッセンスと同一ファミリーがついた」、合金は「合金と…」。表示だけ) / 低ティアの枝「<狙い> 低ティア MOD」(重なった時は狙いを全部並べる) / 鍵の無い古い箱は「打てず止まり」", src: "S-33e2・S-33g" }, // view H7
  { id: "H8", covers: ["seen", "bandHead"], how: "打たない箱は「外れ (打たない)」(まとめた数は「当たり以外 n 通り」)。削減の帯の枠の頭は「MOD レベルごとの設定」", src: "S-39・S-65c" }, // view H8
];

/* ---- 段 4: 箱の行き先 (紙 end F 節) と手ごとの結果の箱 (紙 hand-table C 節)。紙の節は台本 sim-box-table.mjs が作る ---- */

/** 結果の種類ごとの行き先の決まり。done = 種類だけで完成のボタンを出す (末端なら見本を見ない) / backFrom = 結果の箱ができた時に自動の ↩ を付けてよい / backTo = 手の無い (未設定の) 箱のまま自動の ↩ の戻り先になれる */
export interface OutEnd { done: boolean; backFrom: boolean; backTo: boolean }
export const OUT_END: Record<BoxOut, OutEnd> = {
  start: { done: false, backFrom: false, backTo: false },
  hit: { done: true, backFrom: true, backTo: true },
  junk: { done: false, backFrom: true, backTo: true },
  junkGone: { done: false, backFrom: true, backTo: true },
  lost: { done: false, backFrom: true, backTo: true },
  any: { done: true, backFrom: true, backTo: true },
  pass: { done: false, backFrom: true, backTo: false },
  branch: { done: true, backFrom: false, backTo: false },
  blocked: { done: false, backFrom: true, backTo: true },
};
export const OUT_END_COLS = ["done", "backFrom", "backTo"] as const;
/** 紙の行 (sim-rules-end.md の F 節)。covers = この行が言う列 (全部の列をどれかの行が言う、台本が見る) */
export interface EndNote { id: string; covers: ReadonlyArray<(typeof OUT_END_COLS)[number]>; how: string; src: string }
export const END_NOTES: readonly EndNote[] = [
  { id: "F1", covers: ["done"], how: "末端の当たり・打った後・分かれ目の先は種類だけで完成のボタンを出す。ほかの種類は見本が完成形を満たす時だけ (end B1・B2、tree-done-rule の DONE_OUTS)", src: "S-54" }, // end F1
  { id: "F2", covers: ["backFrom"], how: "結果の箱ができた時の自動の ↩ は、スタートと分かれ目の先には付けない。打てない枝・低ティアの枝 (箱の種類 clash・lowTier) も種類によらず付けない (tree-judge-link の linkByContent)", src: "S-50・S-33e2" }, // end F2
  { id: "F3", covers: ["backTo"], how: "手の無い箱を戻り先にする時 (同じ中身の幹)、スタート・品質を上げた後・分かれ目の先は戻り先にしない (tree-judge-link の openTrunk・shallowOpenOf)", src: "S-51d・S-50h" }, // end F3
];

/** 手の種類 (tree-model の HandKind と同じ。import しないので写し、tree-model で型を合わせる) */
export const HAND_KINDS = ["add", "remove", "swap", "spam", "free", "quality", "essence", "fracture"] as const;
export type HandKindT = (typeof HAND_KINDS)[number];
/** 手の種類ごとに必ず作る結果の箱 (起こりうる結果の一覧が取れない時の既定、tree-model の setHand)。一覧が取れる時はその箱だけ (tree-outcome の possibleOutsOf) */
export const HAND_OUTS: Record<HandKindT, ReadonlyArray<Exclude<BoxOut, "start">>> = {
  add: ["hit", "junk"],
  // フラクチャー: 狙いが ✦ になった (当たり、札 = その狙い) だけ。外れの箱は作らず費用 (3 回分) で数える (オーナー 12-03 決 hand-table SG-01)
  fracture: ["hit"],
  remove: ["junkGone", "lost"],
  swap: ["hit", "lost", "junk"],
  // 繰り返し (カオススパム): 当たるまで打つので、結果は当たりだけ
  spam: ["hit"],
  // 狙い無し: 当たり / 外れに分けず、打ったら必ず次の箱へ
  free: ["any"],
  // 品質だけ上げる (カタリストを最大まで): 結果の箱は無く、通り抜けの 1 つ
  quality: ["pass"],
  // エッセンス (10-22 オーナー「エッセンスの道」): 付く MOD は必ず付く。分けるのは何が消えたか = 付いた / 狙いが消えた
  essence: ["hit", "lost"],
};
/** 手の種類の名前 (紙に出す) */
export const HAND_KIND_LABEL: Record<HandKindT, string> = { add: "付ける手 (変成・増強・王者・錬金・高貴・骨)", remove: "消す手 (消去)", swap: "入れ替える手 (カオス)", spam: "当たるまで", free: "狙い無し", quality: "品質だけ (カタリスト)", essence: "エッセンス・合金", fracture: "フラクチャー" };
/** 紙の行 (sim-rules-hand-table.md の C 節)。covers = この行が言う手の種類 */
export interface HandNote { id: string; covers: readonly HandKindT[]; how: string; src: string }
export const HAND_NOTES: readonly HandNote[] = [
  { id: "C1", covers: ["add", "swap", "remove", "essence"], how: "起こりうる結果の一覧が取れない時 (見本の前) の既定の箱。消せる狙いを持って着く人がいない手は「狙いが消えた」を作らない (印 noLost)", src: "S-160" }, // hand-table C1
  { id: "C2", covers: ["fracture", "spam"], how: "当たりの箱だけ。フラクチャーの外れは費用で数え、当たるまでは上限まで当たらない人を止まりにする (A8・A25・A26)", src: "S-160・S-41" }, // hand-table C2
  { id: "C3", covers: ["free", "quality"], how: "1 通りの手: 狙い無しは打った後 1 つ、カタリストは品質を上げた後 1 つ (A16・A19)", src: "S-160・S-31b" }, // hand-table C3
];
