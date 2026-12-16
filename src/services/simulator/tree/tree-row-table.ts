/**
 * tree-row-table.ts — 行の札の表 1 枚 (box B の正、12-03 段 1。オーナー 12-03 夜「機械的に管理しようルールを全て」)。
 * import を持たない (台本 scripts/sim-row-table.mjs が node で直に読み、紙 sim-rules-box.md の B 節を作る。見本帳 TreeRowBook も読む)。
 * 引くのは tree-row-verdict の cellOf 1 か所、札の形に直すのは tree-row-tags の cellTag 1 か所。
 * 新しい種類・場面を足す時: ROW_CLASSES / SCENES に足すと、型が全部のマスを書かせる (足りないと vue-tsc が落ちる)。決まっていないマスは ask (スイッチの名前つき) で置き、
 * 見本帳でオーナーと決める。ask が残ったスイッチは出せない (check-release-tidy)。紙の行 ROW_NOTES の covers が全部のマスを覆わないと台本が止める。
 */

/** 場面 (表の列。紙と見本帳はこの順)。route = スマホの道の画面 (box B22。箱の札の後に掛ける) */
export const SCENES = ["box", "held", "lone", "light", "chain", "afterUncheck", "merged", "fixed", "route"] as const;
export type Scene = (typeof SCENES)[number];
/**
 * 表の行 (種類)。上 6 つは MOD の種類 × 印 (tree-row-verdict の rowVerdictOf が見分ける)、下 6 つは箱のカードの見分け (tree-row-tags の pick が上から順に当てる)
 */
export const ROW_CLASSES = ["marked", "unmarked", "family", "lowTier", "nameless", "veiled", "clash", "anyEle", "anyOf", "unwanted", "fluxed", "hit", "whittleStay"] as const;
export type RowClass = (typeof ROW_CLASSES)[number];
export type RowLook = "plain" | "name" | "miss" | "low" | "asIs" | "clash" | "anyEle" | "anyOf" | "unwanted" | "base" | "keep" | "craftName" | "whittle" | "ask";
/** ます。after = 名前の後ろの小札。flag = ask の時のスイッチの名前 (そのスイッチは ask が残る間は出せない) */
export interface RowCell { readonly look: RowLook; readonly after?: "mayGo" | "sameGroup"; readonly flag?: string }

const PLAIN: RowCell = { look: "plain" }, NAME: RowCell = { look: "name" }, MAY_GO: RowCell = { look: "name", after: "mayGo" }, SAME: RowCell = { look: "name", after: "sameGroup" };
const MISS: RowCell = { look: "miss" }, LOW: RowCell = { look: "low" }, AS_IS: RowCell = { look: "asIs" }, CLASH: RowCell = { look: "clash" };
const ANY_ELE: RowCell = { look: "anyEle" }, ANY_OF: RowCell = { look: "anyOf" }, UNWANTED: RowCell = { look: "unwanted" }, BASE: RowCell = { look: "base" }, KEEP: RowCell = { look: "keep" }, CRAFT: RowCell = { look: "craftName" }, WHITTLE: RowCell = { look: "whittle" };
type Row = readonly [RowCell, RowCell, RowCell, RowCell, RowCell, RowCell, RowCell, RowCell, RowCell];
/** 1 行 = 場面 9 つ (SCENES の順)。足りないと型で落ちる */
const row = (r: Row): Record<Scene, RowCell> => Object.fromEntries(SCENES.map((s, i) => [s, r[i]!])) as Record<Scene, RowCell>;

/**
 * (S-33n9・box B) 札の表。merged (まとめ・↩ 先とその下) = ↩・まとめで来た人が持つ印なしのネームドで、箱の見本に無い物を同じ側の「外れ MOD」の行 1 つに
 * 名前 +「消えてもいい」で出す (オーナー 12-02 の決め D1。箱は分けない。組み立ては tree-gone-named の carriedOf)
 */
export const ROW_RULES: Readonly<Record<RowClass, Readonly<Record<Scene, RowCell>>>> = {
  //               box       held    lone   light  chain   afterUncheck merged fixed  route
  marked: row([PLAIN, PLAIN, PLAIN, NAME, MAY_GO, PLAIN, PLAIN, PLAIN, CRAFT]),
  unmarked: row([NAME, MAY_GO, PLAIN, NAME, MAY_GO, MAY_GO, MAY_GO, NAME, CRAFT]),
  family: row([SAME, MAY_GO, PLAIN, NAME, MAY_GO, MAY_GO, MAY_GO, NAME, CRAFT]),
  lowTier: row([LOW, LOW, LOW, LOW, LOW, LOW, LOW, LOW, CRAFT]),
  nameless: row([MISS, MISS, MISS, MISS, MISS, MISS, MISS, MISS, CRAFT]),
  veiled: row([AS_IS, AS_IS, AS_IS, AS_IS, AS_IS, AS_IS, AS_IS, AS_IS, BASE]),
  clash: row([CLASH, BASE, BASE, BASE, BASE, BASE, BASE, CLASH, BASE]),
  anyEle: row([ANY_ELE, KEEP, KEEP, BASE, BASE, BASE, BASE, ANY_ELE, BASE]),
  anyOf: row([ANY_OF, KEEP, KEEP, BASE, BASE, BASE, BASE, BASE, BASE]),
  unwanted: row([UNWANTED, BASE, BASE, BASE, BASE, BASE, BASE, BASE, BASE]),
  fluxed: row([PLAIN, BASE, BASE, BASE, BASE, BASE, BASE, BASE, BASE]),
  hit: row([PLAIN, BASE, BASE, BASE, BASE, BASE, BASE, PLAIN, BASE]),
  whittleStay: row([WHITTLE, KEEP, KEEP, BASE, BASE, BASE, BASE, BASE, BASE]),
};

/** 箱のカードの見分けの順 (tree-row-tags の pick の 1〜10)。miss = 外れの式に当たった行 (上 6 つの種類を rowVerdictOf が見分ける) */
export const ROW_PICK_ORDER: readonly { readonly cls: RowClass | "miss"; readonly when: string }[] = [
  { cls: "clash", when: "「打てない」の枝の箱で、後のエッセンス / 合金と同じ系統" },
  { cls: "miss", when: "✦ で、完成の狙い全部の外れの式に当たる" },
  { cls: "veiled", when: "未発現" },
  { cls: "anyEle", when: "✦ で、完成形の「いずれか」が取った元素耐性・デイリーの「いずれか」の木の元素耐性" },
  { cls: "hit", when: "✦ でほか" },
  { cls: "anyEle", when: "「いずれか」が取った元素耐性" },
  { cls: "anyOf", when: "「どれか」の当たりの箱の一覧に当たる" },
  { cls: "unwanted", when: "× の印の MOD" },
  { cls: "fluxed", when: "フラックスで変えたエッセンスの MOD (スイッチ essChaosHit)" },
  { cls: "miss", when: "その箱の外れの式に当たる" },
  { cls: "hit", when: "ほか (その箱の当たりに数える)" },
];

/** 紙と見本帳の言葉 */
export const SCENE_LABEL: Readonly<Record<Scene, string>> = {
  box: "ふつうの箱", held: "窓ありの消える手を持った時", lone: "窓の出ない消える手", light: "光のお告げの消去を持った時", chain: "全部消えてよい消去の箱",
  afterUncheck: "☑ を外した手の次の 1 箱", merged: "↩・まとめ先とその下", fixed: "✦ で固定", route: "スマホの道の画面",
};
export const CLASS_LABEL: Readonly<Record<RowClass, string>> = {
  marked: "ネームド・印あり", unmarked: "ネームド・印なし", family: "エッセンスの同系統", lowTier: "低ティアの道の低ティア MOD", nameless: "外れ MOD", veiled: "未発現",
  clash: "打てない枝の同じ系統", anyEle: "「いずれか」が取った元素耐性", anyOf: "「どれか」の当たり", unwanted: "× 要らない", fluxed: "フラックスで変えたエッセンス", hit: "その箱の当たり", whittleStay: "削減の比べで残る側の小札",
};
export const LOOK_LABEL: Readonly<Record<RowLook, string>> = {
  plain: "ふつう", name: "名前 + 外れの色", miss: "「外れ MOD」", low: "紫「低ティア MOD」", asIs: "替えない", clash: "+ 黄「同じ系統」", anyEle: "「いずれかの元素耐性 (幅)」",
  anyOf: "「A か B」", unwanted: "「× 要らない」", base: "(見分けない)", keep: "☑ の間は箱の札", craftName: "クラフト MOD は文 + 段", whittle: "削減の小札 (消える・半々で消える・1/n で消える・残る)", ask: "決めて",
};
export const AFTER_LABEL: Readonly<Record<NonNullable<RowCell["after"]>, string>> = { mayGo: " +「消えてもいい」", sameGroup: " +「同じ系統」" };
export const cellLabel = (c: RowCell): string => `${LOOK_LABEL[c.look]}${c.after ? AFTER_LABEL[c.after] : ""}${c.flag ? ` (${c.flag})` : ""}`;

/**
 * 紙 box B の行 (なぜ・元)。covers = この行が説明するマス (種類 × 場面)。全部のマスがどれかの行に入らないと台本が止める。
 * covers が無い行は札の表の外 (箱の題・持った時の候補。段 3 で見せ方の表へ)
 */
export interface RowNote { readonly id: string; readonly scene: string; readonly box: string; readonly how: string; readonly src: string; readonly code: string; readonly covers?: readonly (readonly [readonly RowClass[], readonly Scene[]])[] }
const ALL8: readonly Scene[] = ["box", "held", "lone", "light", "chain", "afterUncheck", "merged", "fixed"];
const NAMED: readonly RowClass[] = ["marked", "unmarked", "family"];
export const ROW_NOTES: readonly RowNote[] = [
  { id: "B1", scene: "ふつうの箱・✦・☑ を外した次・まとめ先", box: "ネームド・印あり", how: "名前 + ティア (ふつうの色)", src: "S-33n2・S-33n9", code: "○", covers: [[["marked"], ["box", "fixed", "afterUncheck", "merged"]]] },
  { id: "B2", scene: "ふつうの箱・✦", box: "ネームド・印なし", how: "名前 + ティア + 外れの色 (「外れ MOD」と書かない)。✦ ではエッセンスの同系統も小札なしでこの形", src: "S-33n2・S-33n9", code: "○", covers: [[["unmarked"], ["box", "fixed"]], [["family"], ["fixed"]]] },
  { id: "B3", scene: "ふつうの箱", box: "エッセンスの同系統", how: "名前 + 外れの色 + 小札「同じ系統」(打てない枝の箱では黄 = B17)", src: "S-33n2・S-33n9", code: "○", covers: [[["family"], ["box"]]] },
  { id: "B4", scene: "どこでも", box: "外れ MOD", how: "「外れ MOD」だけ (名前・値・ティアを出さず、左は側の字 P・S)。冒涜で付いた物は冒涜の枠の中で同じ字。✦ も同じ。例外は低ティアの道の低ティア MOD = A2 (紫の「低ティア MOD」だけ、ネームド)", src: "S-33n7・S-33n9・S-33g", code: "○", covers: [[["nameless", "lowTier"], ALL8]] },
  { id: "B5", scene: "どこでも", box: "未発現", how: "未発現の印だけ (行は替えない)。残したい MOD に出さない", src: "S-33n7・S-33n9", code: "○", covers: [[["veiled"], ALL8]] },
  { id: "B6", scene: "窓ありの消える手を持った時", box: "ネームド", how: "☑: ふつう / ☑ なし: 名前 + 外れの色 +「消えてもいい」", src: "S-33n2・S-33n9", code: "○", covers: [[NAMED, ["held"]]] },
  { id: "B7", scene: "窓の出ない消える手 (候補 1 つ・確定の削減)", box: "ネームド", how: "札を付けない (窓で全部 ☑ と同じ)", src: "S-33n2・S-33n9", code: "○", covers: [[NAMED, ["lone"]]] },
  { id: "B8", scene: "光のお告げの消去を持った時", box: "冒涜 MOD", how: "冒涜 MOD だけ外れの色で終わり。ほかの MOD は「ふつうの箱」のまま (残したい MOD の決まりを当てない)", src: "S-33n2・S-33n9", code: "○", covers: [[NAMED, ["light"]]] },
  { id: "B9", scene: "全部消えてよい消去の箱", box: "ネームド", how: "箱の ☑ が引けない時 (配置の無い箱) だけ名前 + 外れの色 +「消えてもいい」。☑ が引ける箱は「ふつうの箱」と同じ (印あり = ふつう、印なし = 名前 + 外れの色、「消えてもいい」なし)。上の表のこの列は ☑ が引けない時のマス (オーナー 12-10 D の答え (おすすめ))", src: "S-33n2・S-33n9", code: "○", covers: [[NAMED, ["chain"]]] },
  { id: "B10", scene: "☑ を外した手の次の 1 箱", box: "ネームド (印あり・印なしとも)", how: "名前 + 外れの色 +「消えてもいい」(印ありにも付ける。札だけで、数えは印ありのまま = C1。B1 の「☑ を外した次」はスイッチの閉じている本番の形)。見本で消えていれば同じ側の「外れ MOD」の行 1 つをその名前で (オーナー 12-10 D の答え (おすすめ))", src: "S-33n2・S-33n9", code: "○ (スイッチ goneNamed の間)", covers: [[["unmarked", "family"], ["afterUncheck"]]] },
  { id: "B11", scene: "↩・まとめで来た人が持つ印なしのネームド", box: "見本に在る行 / 無い行", how: "在る行は名前 + 外れの色 (札なし)。無い行は同じ側の「外れ MOD」の行 1 つを名前 +「消えてもいい」。箱は分けない (決め D1)", src: "S-33n2・S-33n4・S-33n9", code: "○ (スイッチ goneNamed の間)", covers: [[["unmarked", "family"], ["merged"]]] },
  { id: "B12", scene: "「いずれか」", box: "「いずれかの元素耐性 (幅)」", how: "元素と値を出さない。消える手では +「消えてもいい」(☑ を外した本だけ = B6。☑ した間は札のまま)。ほかの場面は見分けず B6〜B11 の答え", src: "S-33n6・S-33n9", code: "○", covers: [[["anyEle"], ALL8]] },
  { id: "B13", scene: "外れの箱の題", box: "—", how: "増えた側で「左側 (P) / 右側 (S) / 両側 (P・S) に外れ MOD が付いた」。増えた側の無い外れ・まとめた箱は「外れ」", src: "S-65d", code: "○" },
  { id: "B14", scene: "外れの箱の題", box: "無限のエッセンスで ☑ の無い能力値が付いた", how: "「<能力値>か<能力値>が付いた」(ネームドなので外れと書かない)", src: "S-65d・S-33n9", code: "○" },
  { id: "B15", scene: "当たりの箱の題", box: "—", how: "側を付けない (形はカードの行で分かる)", src: "S-65・S-65e", code: "○" },
  { id: "B16", scene: "持った時・打つ前の箱のカード", box: "消える・入れ替わる候補", how: "赤、付く空きは緑の枠 (エンジンの previewUse)。「外れ MOD」の字はオレンジで赤と分ける。エッセンスはお告げが無くても出す", src: "S-57b", code: "○" },
  { id: "B17", scene: "「打てない」の枝の箱 (鍵 ec:)", box: "後のエッセンス / 合金と同じ系統", how: "行の名前ごと黄の「同一ファミリー MOD」・段なし (小札 clashFamily、この MOD があると打てない。見本の段は人ごとに違う、表示だけ)。✦ の行も同じ。ほかの場面は見分けない", src: "S-33e2", code: "○", covers: [[["clash"], ALL8]] },
  { id: "B18", scene: "「どれか」の当たりの箱", box: "一覧に当たる行", how: "「A か B」(どれか 1 つが付けば当たり)。消える手で ☑ した間は札のまま。ほかの場面は見分けない", src: "S-52b", code: "○", covers: [[["anyOf"], ALL8]] },
  { id: "B19", scene: "ふつうの箱", box: "× の印の MOD (前の試し打ちで要らないとした物)", how: "「× 要らない」(名前は替えない)。ほかの場面は見分けない", src: "—", code: "○", covers: [[["unwanted"], ALL8]] },
  { id: "B20", scene: "ふつうの箱", box: "フラックスで変えたエッセンスの MOD", how: "札なし (元のエッセンスの MOD と同じ色)。ほかの場面は見分けない", src: "S-31h", code: "○ (スイッチ essChaosHit)", covers: [[["fluxed"], ALL8]] },
  { id: "B21", scene: "ふつうの箱・✦", box: "その箱の当たりに数える行", how: "札なし (名前とティアのふつうの表示)。ほかの場面は見分けない", src: "S-22・S-60", code: "○", covers: [[["hit"], ALL8]] },
  { id: "B22", scene: "スマホの道の画面", box: "エッセンス・合金で付いた行 (✦ の外)", how: "外れの色の札の種類 (印あり・印なし・同系統・低ティア・外れ MOD) は、完成形の狙いなら札なし・ほかは MOD の文とティア (外れの色)。ほかの種類は箱の札のまま", src: "S-94h", code: "○", covers: [[[...ROW_CLASSES], ["route"]]] },
  { id: "B23", scene: "削減の手前の枠の箱", box: "比べる相手の行に次の削減での行き先の小札「残る」/「消える」/「半々で消える」/「1/n で消える」", how: "小札は tree-whittle-marks が付ける (S-65c ⑧・box G16、見せ方の表は段 3)。消える手で ☑ した間は小札のまま。ほかの場面は見分けない", src: "S-65c", code: "○", covers: [[["whittleStay"], ALL8]] },
];
