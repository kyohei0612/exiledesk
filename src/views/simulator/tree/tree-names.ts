/**
 * tree-names.ts — ツリーの打つ手の名前 (2026-10-23 オーナー「表示は全部エンジンを軸にして参照させて」)。
 * 名前はクラフト台の棚と同じ nameOfKey (state/emulator/craft-stage-shelf.ts。骨の名前は部位で変わるので、ツリーのベースのアイテムを渡す)。
 * 前は price-keys.json を自前で引いていた (tree-hands.ts の nameOfKey、消した)
 */
import { computed } from "vue";
import { iconOfKey, nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { marketStore } from "../../../state/market-store";
import { craftStage as s } from "../../../state/craft-stage";
import { freshItem, type PatchData, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import { startRarityOf } from "../../../services/craft-stage/spec/judge"; import { isAlloyKey } from "../../../services/craft-stage/spec/essence-specs"; import { flag } from "../../../web/release-flags";
import { goneAlloyAt, goneNamedPlainAt } from "../../../services/simulator/tree/tree-box-shape";
import { sameAimMod } from "../../../services/simulator/tree/tree-hand-core";
import { CATALYSING, effectOf, isCatalyst } from "../../../services/simulator/tree/tree-hands";
import { bothOf, boxAims, fractureMarks, startRarity, startsFractured, type Hand, type SplitWhen, type StartFrom, type TreeBox, type TreeDoc, type TreeRarity } from "../../../services/simulator/tree/tree-model";
import { useTree } from "./use-tree";
import { bothPartOf } from "../../../services/simulator/tree/tree-ideal-first";
import { isRevealHand, veilKeep, veilPick } from "../../../services/simulator/tree/tree-veil";
import { isStripKey, namedGoneOf, stripKeyLabel } from "../../../services/simulator/tree/tree-junk-side";
import { lvLabel, lvPart, rankLabel } from "../../../services/simulator/tree/tree-whittle";
import { swapGoneOf } from "../../../services/simulator/tree/tree-keep"; import { oddOf } from "../../../services/simulator/tree/tree-odd"; import { lowTierAimOf, lowTierMates, lowTierModOf, lowTierGoneOf } from "../../../services/simulator/tree/tree-low-tier";
import { wayLabelOf } from "../../../services/simulator/tree/tree-way-key";
import { essenceModsOf, infiniteModsOf } from "../../../services/simulator/tree/tree-veil";
import { fracturePoolOf, fracturePoolText } from "../../../services/simulator/sim-odds"; import { patch100On } from "../../../services/craft-stage/patch100";
import { clashEssOf } from "../../../services/simulator/tree/tree-ess-clash";
import { boxKindOf, titleKindOf } from "../../../services/simulator/tree/tree-box-kind";
import { BOX_LOOK, OUT_RGB, type BoxKind } from "../../../services/simulator/tree/tree-box-table";
import { modText, tr } from "../../../i18n/lang"; import { blockedWords, OUT_WORDS } from "../../../services/simulator/tree/tree-out-words";  import { isDivineAim } from "../../../services/simulator/tree/tree-divine";


/** 名前を引く時のアイテム (ツリーのベース。骨・エッセンスの名前が部位で変わる) */
const t = useTree();
const baseItem = computed(() => (s.data.value ? freshItem(s.data.value, t.doc.value.base, t.doc.value.itemLevel, "rare") : null));

/**
 * 結果ごとの名前・色・印 (10-22 見た目の作り直し、research/notes/2026-10-22-tree-ui-references.md の 2: ネオンの縁 + 印 + 題 + 副題)。
 * 色は線の色 (SimTreePage の LINE) と同じ系統: 進む = 金 / 外れ・消えた = 赤・草色・灰 / 始まり = 水色。箱 (TreeBox) とまとめた札 (TreeMergeLayer) で同じ
 */
export const OUT_LOOK: Record<TreeBox["out"], { ja: string; en: string; c: string; icon: string }> = {
  start: { ja: OUT_WORDS.start[0], en: OUT_WORDS.start[1], c: OUT_RGB.start, icon: "sparkles" },
  hit: { ja: OUT_WORDS.hit[0], en: OUT_WORDS.hit[1], c: OUT_RGB.hit, icon: "target" },
  junk: { ja: OUT_WORDS.junk[0], en: OUT_WORDS.junk[1], c: OUT_RGB.junk, icon: "x" },
  junkGone: { ja: OUT_WORDS.junkGone[0], en: OUT_WORDS.junkGone[1], c: OUT_RGB.junkGone, icon: "check" },
  lost: { ja: OUT_WORDS.lost[0], en: OUT_WORDS.lost[1], c: OUT_RGB.lost, icon: "rotate" }, // 草色 (11-09、前の薄紫はヒネコラの予見の紫 S-39 ⑤ と見分けにくい)
  any: { ja: OUT_WORDS.any[0], en: OUT_WORDS.any[1], c: OUT_RGB.any, icon: "plus" },
  pass: { ja: OUT_WORDS.pass[0], en: OUT_WORDS.pass[1], c: OUT_RGB.pass, icon: "plus" },
  // 分かれ目の行の箱 (打たずに分けた先。副題は行の条件、splitWhenText)
  branch: { ja: OUT_WORDS.branch[0], en: OUT_WORDS.branch[1], c: OUT_RGB.branch, icon: "arrow-right" },
  // 次のエッセンス / 合金が打てない (S-33e2)。鍵を見ない所の名前は打てない枝、題は headOf が鍵で 3 つに分ける (G-08。前は「エッセンスと同じ MOD」1 つ)
  blocked: { ja: OUT_WORDS.blocked[0], en: OUT_WORDS.blocked[1], c: OUT_RGB.blocked, icon: "x" },
};

/** 分かれ目の 1 行の条件の文 (画面で選べる 4 つ + 組み合わせ。空 = それ以外) */
export function splitWhenText(w: SplitWhen): string {
  const parts: string[] = [];
  const h = w.heldCount;
  if (h) parts.push(h[0] === 0 && h[1] === 0 ? tr("狙いが 1 つも無い", "No targets yet") : tr(`狙いが ${h[0]} つ以上`, `${h[0]}+ targets`));
  const SIDE = { prefix: ["プレ", "prefix"], suffix: ["サフィ", "suffix"], any: ["どちらか", "any side"] } as const;
  for (const sd of ["prefix", "suffix", "any"] as const) { const j = w.junk?.[sd]; if (j) parts.push(tr(`外れ (${SIDE[sd][0]}) が ${j[0]} つ以上`, `${j[0]}+ misses (${SIDE[sd][1]})`)); }
  return parts.length ? parts.join(tr(" かつ ", " and ")) : tr("それ以外", "Otherwise");
}

/** 箱の種類の名前 (始まり・当たり・外れ…。一覧・戻り先の札・まとめた札で同じ) */
/** 箱の数の英語 (1 box / 2 boxes、word = "hit " などの前置き) */
export const boxesEn = (n: number, word = ""): string => `${n} ${word}box${n === 1 ? "" : "es"}`;
export const outName = (out: TreeBox["out"]): string => tr(OUT_LOOK[out].ja, OUT_LOOK[out].en);
/** 手の窓の「結果の箱」の名前 (骨を未発現のまま次へは「未発現の冒涜が付いた」) */
export function outNameOf(h: Hand | null | undefined, out: TreeBox["out"], aim?: TreeBox["aim"], _boxId?: string): string {
  if (out === "any" && veilKeep(h)) return tr("未発現の冒涜が付いた", "Unrevealed desecrated mod added");
  // 神の目標 (S-202): 目標に届いた / 届かなかった
  if (isDivineAim(h) && (out === "hit" || out === "junk")) return out === "hit" ? tr("目標以上", "Target met") : tr("目標未満", "Below target"); // 以上は当たりの箱 1 つ (狙いごとに分けない、A27)
  // 印の無い木の狙い無しのフラクチャー (スイッチ fracPick)
  if (h?.free && effectOf(h.currency) === "fracture") {
    if (out === "hit" && aim) { const n = modShort(useTree().aimShort(aim)); return tr(`${n}がフラクチャーされた場合`, `If ${n} is fractured`); }
    if (out === "junk") return tr("外れ MOD がフラクチャーされた場合", "If a miss mod is fractured");
  }
  return outName(out);
}
/** 箱の結果の名前 (同じ形でまとめた箱は「外れ・狙いが消えた」) */
export const outsName = (b: { out: TreeBox["out"]; mergedOuts?: Array<TreeBox["out"]> }): string => [b.out, ...(b.mergedOuts ?? [])].map(outName).join(tr("・", " / "));

/** (view C3) MOD の文から数字・括弧・「が増加する」を除いた短い名前 (箱の札で「キャストスピードが(25-28)%増加するが付いた」と長くなった。全文は乗せた時の文で) */
// 「(12-19)から(22-32)の物理ダメージを…」の「から…の」は数ごと落とす (前は「からの物理ダメージを…が付いた」と残った、11-05 動画の木)。英語の「Adds (a) to (b) X」も同じ
/** 数 1 つ (幅「(9-15)」か数) */
const VAL = String.raw`(?:\([^)]*\)|[+-]?\d+(?:\.\d+)?)`;
/** 数の後ろに付く数え方 (この数は MOD の決まった数なので残す。「過去15秒以内」「倒した敵1体ごとに」「2個のエンチャント」「4分の1」) */
const COUNTER = "秒|体|個|回|つ|ごと|メートル|分の";
export const modShort = (text: string): string => text
  .replace(new RegExp(`${VAL}から${VAL}の`, "g"), "").replace(new RegExp(`^Adds ${VAL} to ${VAL} `), "Adds ")
  // 「受けたダメージの(22-24)%をライフとして」「アーマーの(44-50)%が」は「の 数%」ごと落とす (前は「のを」「のが」とつながった、11-07 ブラック 54)
  .replace(new RegExp(`の${VAL}%(?=[をがとにで])`, "g"), "")
  // 「ダメージは(9-15)%の元素耐性」「(20-30)%の確率で」「(32-45)のルーンワード」は「数%の」ごと落とす (前は「ダメージはの元素耐性」と崩れた)
  .replace(new RegExp(`${VAL}%?の`, "g"), "")
  .replace(/[+-]?\([^)]*\)/g, "").replace(new RegExp(String.raw`(?<![\d.]|分の)[+-]?\d+(?:\.\d+)?%?(?![\d.]|${COUNTER})`, "g"), "").replace(/%/g, "").replace(/が(増加|減少)する$/, "").replace(/\s+/g, " ").trim() || text;
/**
 * 外れの箱の題を付いた側で (スイッチ junkSideTitle、11-16 オーナー「Ｐ・ＳにハズレＭＯＤがついたにしようか全体としてハズレＭＯＤの表現は」「外れMODか漢字で」
 * 「お告げにならって左側にとか右側にとかでもいいかもな」、ブラック 114 経由): 側の鍵 s:<プレの増減>|<サフィの増減> (tree-junk-side) で増えた側。
 * 増えていない (入れ替え・消える手) 外れ・まとめた箱は今の「外れ」のまま
 */
function junkSideHead(b: { out: TreeBox["out"]; mergedOuts?: Array<TreeBox["out"]> }, k: string | undefined): string | null {
  if (b.out !== "junk" || b.mergedOuts?.length) return null;
  const m = /(?:^|;)s:(-?\d+)\|(-?\d+)/.exec(k ?? ""), p = m ? Number(m[1]) > 0 : false, sf = m ? Number(m[2]) > 0 : false;
  if (p && sf) return tr("両側 (P・S) に外れ MOD が付いた", "Miss mod added on both sides (prefix & suffix)");
  if (p) return tr("左側 (P) に外れ MOD が付いた", "Miss mod added on the left (prefix)");
  if (sf) return tr("右側 (S) に外れ MOD が付いた", "Miss mod added on the right (suffix)");
  return null;
}
/**
 * 箱の題 (箱の上の線に乗る札、スマホの行の題)。当たりは「スピリットが付いた」(どれかの箱は「スピリットかライフが付いた」)、ほかは結果の名前 (外れ・狙いが消えた・打った後…)。
 * 「当たり」とは書かない (狙い無しの手の下でも付いた MOD が分かるように、狙いのある手も同じ言い方に揃えた。10-26 オーナー「枠の上のところに●がついた みたいな形でよくある枠の形にしたら枠中ごちゃんなくていいよな」)
 */
/** 箱 b で消えた名前の印の MOD が全部合金か (tree-box-shape の goneAlloyAt) */
const goneAlloy = (b: object): boolean => { const data = s.data.value, id = (b as { id?: string }).id; return !!data && !!id && goneAlloyAt(data, useTree().doc.value, id); };
/** 箱 b で消えたエッセンス / 合金でないネームド (tree-box-shape の goneNamedPlainAt) */
const goneNamedPlain = (b: object): StageMod[] => { const data = s.data.value, id = (b as { id?: string }).id; return data && id ? goneNamedPlainAt(data, useTree().doc.value, id) : []; };
/**
 * (S-33n9 決め 2、オーナー 12-02 = ネームドは「外れ MOD」と書かない) 無限のエッセンスで ☑ の無い能力値が付いた外れの箱の題: 付きうる能力値のうち当たりの箱の無い物の名前で
 * 「<名前>か<名前>が付いた」(能力値は ☑ の有無に関わらずネームド、S-33n ①。どの人もこのどれかが付いた人なので見本の乱数に依らない)。当てはまらなければ null
 */
function essJunkHead(b: { out: TreeBox["out"]; parent?: string | null; mergedOuts?: Array<TreeBox["out"]> }, ph: Hand | null | undefined, aimShort: (a: NonNullable<TreeBox["aim"]>) => string): string | null {
  if (b.out !== "junk" || b.mergedOuts?.length || !ph) return null;
  const ids = infiniteModsOf(ph.currency), d = s.data.value, doc = useTree().doc.value;
  if (!ids.length || !d) return null;
  const hits = Object.values(doc.boxes).filter((x) => x.parent === b.parent && x.out === "hit").flatMap((x) => boxAims(x));
  const rest = ids.filter((id) => !hits.some((a) => sameAimMod(d, a, { modId: id, tier: 99 })));
  const names = rest.map((id) => modShort(aimShort({ modId: id, tier: 1 })));
  return names.length ? tr(`${names.join("か")}が付いた`, `${names.join(" or ")} added`) : null;
}
/**
 * (S-22d2 ②、スイッチ bothPartHide) 2 つ狙いの片方だけ当たり = もう 1 つは外れ MOD が付いた箱。札は外れの赤と「外れ MOD が付いた (<狙い>も)」
 * (11-21 オーナー「狙い通りにいかなかったんだからさ、ハズレ枠はすべて赤じゃね？ハズレMODがついた扱いにしないと一応狙い通りではないんだから」)。中の扱い (out = hit・回し方) は変えない
 */
/** 狙いが消えた箱の鍵 `d:` の「いずれか」の消えた本の番号 (ele1 → [1]、ele12 → [1, 2]、取り直しの印 R の後ろは数えない。tree-keep の eleLostKey) */
const eleGoneNos = (k: string | undefined): number[] => {
  const t = (/(?:^|;)d:([^;]*)/.exec(k ?? "")?.[1] ?? "").split(",").find((x) => /^ele\d+(R\d*)?$/.test(x));
  return t ? [...t.slice(3).split("R")[0]!].map(Number) : [];
};
/** doc = 描いている木 (描き面の木 = tree-surface の useSurfaceDoc、sim-rules-view C19)。渡さなければ今のタブの木 */
export const halfHitBox = (b: object, doc: TreeDoc = useTree().doc.value): boolean => bothPartOf(doc, b as TreeBox);
/**
 * エッセンス / 合金の箱の下の「打てない」の枝 (S-33e2) の題。外れ MOD が付く手の箱の下 (own = false、S-33e2 ⑦) は「同じ系統の MOD が付いた」。
 * % は出さない (オーナー 11-30「％はださんでいいわな」、S-200 ⑥)。予測不可でなく未設定の箱 (オーナー 12-01「未設定だね設定してもらお」)
 */
function clashHead(ess: string, own: boolean): string {
  // (hand G5・G7、スイッチ simLeftSmall) 手の上でも下でも「エッセンスと同一ファミリーがついた」(合金は「合金と…」)。オーナー 12-02 夜「上の枠の名前にエッセンスと同一ファミリーがついた　にしよう」、表示だけ
  if (flag("simLeftSmall")) return isAlloyKey(ess) ? tr("合金と同一ファミリーがついた", "A mod of the same family as the Alloy was added") : tr("エッセンスと同一ファミリーがついた", "A mod of the same family as the Essence was added");
  const n = nameOfKey(ess, baseItem.value);
  return own ? tr(`${n} が打てない (同じ系統の MOD が付いている)`, `${n} can't be used (a mod of the same group is on)`)
    : tr(`後の ${n} と同じ系統の MOD が付いた`, `A mod of the same group as the later ${n} was added`);
}
/**
 * 低ティアの箱の題。1 つだけは「<狙い> 低ティア MOD」。スイッチ lowTierNet の下で同じ手の下に 1 枚に重なる低ティアの箱 (lowTierMates) が 2 つ以上なら、
 * 狙いを全部並べ札に収まるよう終わりの MOD を外す (「混沌・火・冷気・雷耐性 低ティア」、S-33g hand G12c。12-03 オーナー「まぁ確かに1枠でよさそうだもんなその予測不可の処理」)
 */
function lowTierHead(b: Pick<TreeBox, "out" | "junkKey"> & { parent?: string | null; id?: string }, aimShort: (a: NonNullable<TreeBox["aim"]>) => string): string {
  const d = useTree().doc.value, full = b.id ? d.boxes[b.id] : undefined;
  const ns = (full ? lowTierMates(d, full) : [b]).map((x) => { const a = lowTierAimOf(d, x, true); return a ? modShort(aimShort(a)) : lowTierModOf(x.junkKey) ?? ""; });
  if (ns.length < 2) return tr(`${ns[0]} 低ティア MOD`, `${ns[0]} low-tier mod`);
  const RES = "耐性";
  const n = ns.every((x) => x.endsWith(RES) && x.length > RES.length) ? `${ns.map((x) => x.slice(0, -RES.length)).join("・")}${RES}` : ns.join(tr("・", " / "));
  return tr(`${n} 低ティア`, `${n} low-tier`);
}
/**
 * 箱の題。種類 (tree-box-kind の titleKindOf、表 tree-box-table の BOX_PICK_ORDER の順) を選び、表の題の作り (BOX_LOOK の title) で呼び分ける。
 * 親の手は今のタブの木から、片方だけ当たりは描いている木 drawn で見る (前と同じ)
 */
export function headOf(b: Pick<TreeBox, "out" | "aim" | "anyOf" | "mergedOuts"> & { parent?: string | null; junkKey?: string }, aimShort: (a: NonNullable<TreeBox["aim"]>) => string, drawn?: TreeDoc): string {
  const ph = b.parent ? useTree().doc.value.boxes[b.parent]?.hand : null;
  return headByKind(titleKindOf(b, ph, () => halfHitBox(b, drawn)), b, ph, aimShort);
}
type HeadBox = Parameters<typeof headOf>[0];
/** 木の箱の枠の題 (TreeBox): 打たない箱・帯で見せる枠の頭 (bands) も表の種類 (tree-box-kind の boxKindOf) で */
export function boxHeadOf(b: TreeBox, bands: boolean, aimShort: (a: NonNullable<TreeBox["aim"]>) => string, drawn?: TreeDoc): string {
  const doc = useTree().doc.value;
  return headByKind(boxKindOf(doc, b, bands, drawn ?? doc), b, b.parent ? doc.boxes[b.parent]?.hand : null, aimShort);
}
/** 種類ごとの題 (表の title の列。足した題の作りを書き忘れると型で落ちる) */
export function headByKind(kind: BoxKind, b: HeadBox, ph: Hand | null | undefined, aimShort: (a: NonNullable<TreeBox["aim"]>) => string): string {
  const title = BOX_LOOK[kind].title;
  switch (title) {
    // 打てない枝 (鍵 ec:、view H7): 外れ MOD が付く手の箱の下 (own = false) は「同じ系統の MOD が付いた」
    case "clash": { const ess = clashEssOf(b.junkKey) ?? ""; return clashHead(ess, ph?.currency === ess); }
    // 低ティアの箱 (鍵 lt:、S-33g) は「<狙い> 低ティア MOD」。狙いの名前は親の手の当たりの箱・完成形の狙いから
    case "lowTier": return lowTierHead(b, aimShort);
    case "stop": { const w = blockedWords(b.junkKey); return tr(w[0], w[1]); } // 鍵無し = 打てず止まり (前の版の箱、G-08)
    case "divine": return outNameOf(ph, b.out); // 神の目標 (S-202)
    case "hitName": return hitHead(kind, b, aimShort);
    // 側 (「(プレフィックス)」など) は付けない (S-41、11-11 オーナー「おけ」。S-65 の題と同じ)
    case "fracIfMiss": return tr("外れ MOD がフラクチャーされた場合", "If a miss mod is fractured");
    // ✦ の印の無い木の乱数のフラクチャーの結果は「〜が固定された」「外れ MOD が固定された」(付いたのではない。10-27 夜、要望 8a159e29、スイッチ fracRandom)
    case "fracMiss": return tr("外れ MOD が固定された", "A miss mod fractured");
    // (S-31b。スイッチ catLabel は本番に入れた後、名前を消した = G-56 ②) カタリストの手の結果の箱は用語の表どおり「品質を上げた後」(前は狙い無しの手と同じ「打った後」)
    case "catalyst": return tr(OUT_WORDS.pass[0], OUT_WORDS.pass[1]);
    case "outName": return tailHead(b, ph, aimShort);
    // ヒネコラのハズレ (当たり以外をまとめた箱、view H8) は「外れ (打たない)」
    case "seen": return tr("外れ (打たない)", "Miss (not used)");
    // 帯で見せる枠の頭 (view H8、11-10 オーナー「上のその枠にはMODレベル事設定みたいな名前で」)
    case "bandHead": return tr("MOD レベルごとの設定", "Settings per mod level");
    default: { const none: never = title; return none; }
  }
}
/** ☑ の無いパーフェクトエッセンスの枝 (S-29): どの MOD がエッセンスに入れ替わったか (当たりの題・尻尾の両方が添える) */
function swapLabel(b: HeadBox, aimShort: (a: NonNullable<TreeBox["aim"]>) => string): [string, string] | null {
  const sw = swapGoneOf(b.junkKey), doc0 = useTree().doc.value;
  const swName = (id: string): string => { if (id === "j") return tr("外れ MOD", "a miss mod"); if (id === "u") return tr("未発現の MOD", "an unrevealed mod"); const a = (doc0.memoAims ?? []).find((g) => g.modId === id); return a ? modShort(aimShort(a)) : id; };
  return sw.length ? [`${sw.map(swName).join("・")} と入れ替わり`, `replaced ${sw.map(swName).join(", ")}`] : null;
}
/** 当たりの題 (表の hitName: hit・anyOf・halfHit・fracIfHit・fracHit)。添える順は入れ替わり > 削減の組 > 片方だけ当たり > 付き方 */
function hitHead(kind: BoxKind, b: HeadBox, aimShort: (a: NonNullable<TreeBox["aim"]>) => string): string {
  // ✦ の木のフラクチャー (どの ✦ が固定されても当たり) も「〜が固定された」(hand H6)
  const free = kind === "fracIfHit", fixed = free || kind === "fracHit", doc0 = useTree().doc.value, swl = swapLabel(b, aimShort);
  if (swl && !fixed) { const n = boxAims(b).map((a) => modShort(aimShort(a))).join(tr("か", " or ")); return tr(`${n}が付いた (${swl[0]})`, `${n} added (${swl[1]})`); }
  // 「2 つとも付いた」の当たりの箱 (鍵 a:、hand C8): 付いた狙いを全部「・」で並べる (11-10 オーナー「偉大って２こつくから」)
  // 名前は完成形の狙い・この箱の狙いから引き、無ければ鍵の modId のまま (同じ文の別の modId で付いた狙い)
  const named = new Map([...boxAims(b), ...(doc0.memoAims ?? [])].map((a) => [a.modId, a] as const));
  const both = bothOf(b.junkKey).map((id) => named.get(id) ?? { modId: id, tier: b.aim?.tier ?? 1 });
  const n = both.length > 1 ? both.map((a) => modShort(aimShort(a))).join("・") : boxAims(b).map((a) => modShort(aimShort(a))).join(tr("か", " or "));
  // 当たりの箱の削減の手前の箱 (S-65c ①、11-10): 題に外れの MOD レベルの組を付ける
  const hl = !fixed ? lvPart(b.junkKey) : null;
  if (hl) { const [ja, en] = lvLabel(hl); return tr(`${n}が付いた (${ja})`, `${n} added (${en})`); }
  if (kind === "halfHit") return tr(`外れ MOD が付いた (${n}も)`, `Miss mod added (with ${n})`);
  const hw = !fixed ? wayLabelOf(b.junkKey) : null; // 付き方で分けた当たり (S-60e2 ②) は付き方を添える
  return free ? tr(`${n}がフラクチャーされた場合`, `If ${n} is fractured`) : fixed ? tr(`${n}が固定された`, `${n} fractured`) : hw ? tr(`${n}が付いた (${hw[0]})`, `${n} added (${hw[1]})`) : tr(`${n}が付いた`, `${n} added`);
}
/** 結果の名前に鍵の付け足し (表の outName: 外れ・外れが消えた・狙いが消えた・打った後・分かれ目の先・スタート・狙いの無い古い当たり) */
function tailHead(b: HeadBox, ph: Hand | null | undefined, aimShort: (a: NonNullable<TreeBox["aim"]>) => string): string {
  const k = b.junkKey, doc0 = useTree().doc.value;
  // 狙いが消えた人に付ける狙いが付いた箱 (S-27d、鍵 g:) も題は「狙いが消えた」だけ (付けた瞬間の事なので。10-31 オーナー「狙いが消えただけでいいんじゃない？日本語的に」)。付いた狙いはカードの狙いの行で分かる
  // 完成形に無いエッセンスの MOD は外れなので、消えても MOD 名の題は作らない (hand G2、11-07。前の「<MOD> が消えた」は撤回)
  // (S-33g ⑨、スイッチ lowTierNet) 低ティアの道で低ティア MOD が消えた箱 (鍵 lk:0) は「低ティア MOD が消えた」(外れの箱へまとめない)
  const base0 = b.out === "any" && b.parent && veilKeep(doc0.boxes[b.parent]?.hand) ? tr("未発現の冒涜が付いた", "Unrevealed desecrated mod added") : lowTierGoneOf(k) && b.out !== "lost" ? tr("低ティア MOD が消えた", "Low-tier mod removed") : essJunkHead(b, ph, aimShort) ?? junkSideHead(b, k) ?? outsName(b);
  // 木の手で付けたエッセンス / 合金の MOD が消えた枝 (鍵 n:、S-65b): MOD の名前は出さず「エッセンスの MOD が消えた」とだけ付ける (hand G2 の MOD 名の題は作らないまま)
  // 合金で付けた MOD なら「合金の MOD が消えた」(11-11 オーナー「おけ」)。種類は親の見本にあってこの箱の見本に無いクラフト MOD をエンジンの craftedKindOf で
  // (S-33n9、洗いの K9) エッセンス / 合金でないネームド (置き石・足した狙いなど) が消えた枝は、その MOD の名前で「(<名前>が消えた)」(ネームドは「外れ」と書かない = 決め 2)
  const plainGone = namedGoneOf(k) && !goneAlloy(b) ? goneNamedPlain(b) : [];
  const base1 = !namedGoneOf(k) ? base0 : goneAlloy(b) ? tr(`${base0} (合金の MOD が消えた)`, `${base0} (alloy mod removed)`) : plainGone.length ? tr(`${base0} (${plainGone.map((m) => modShort(modText(m))).join("・")}が消えた)`, `${base0} (${plainGone.map((m) => modShort(modText(m))).join(", ")} removed)`) : tr(`${base0} (エッセンスの MOD が消えた)`, `${base0} (essence mod removed)`);
  // 偶然付いた狙いの箱 (hand C6、鍵 o:): 「<種類> · 狙いが付いた」(狙いの名前は長く題の札で切れたので出さない。どの狙いかはカードの狙いの行で分かる)
  // 外れの付き方で分けた枝 (鍵 w:、S-60e2): 題が「外れが消えた」なら付き方の形「外れ (エッセンス・合金) が消えた」に置き換え、ほかは付き方を添える (言葉を重ねない)
  // 木の手のエッセンス / 合金で付いた MOD は名前の印 (hand G2) なので「外れ (エッセンス・合金) が付いた」に数えない (鍵 w: は打つ前の印で数えるので、付けた 1 つを言葉から引く)
  const crafted = !!ph && !!s.data.value && essenceModsOf(s.data.value, ph.currency).length > 0;
  const wl = wayLabelOf(k, crafted ? 1 : 0), gone = tr("外れが消えた", "Miss removed"), base1w = !wl ? base1 : base1.startsWith(gone) ? tr(wl[0], wl[1]) + base1.slice(gone.length) : tr(`${base1} (${wl[0]})`, `${base1} (${wl[1]})`);
  const base2 = oddOf(k).length ? tr(`${base1w} · 狙いが付いた`, `${base1w} · target added`) : base1w;
  // 「いずれか」2 本以上 ☑ の消去で消えた本で分けた箱 (鍵 d: の ele1・ele2・ele12、S-10h2 ⑦) は、消えた本を完成形と同じ名前「① いずれかの元素耐性」で添える
  // (2 つの「狙いが消えた」が並んで見分けられなかった。11-23 オーナー「ア　ツリー上での表示もこの狙いＭＯＤの名前に合わせて実装して」、S-10h2 ⑥)
  const eg = b.out === "lost" ? eleGoneNos(k) : [], ga = eg.flatMap((n) => (doc0.memoAims ?? []).filter((a) => a.anyEle === n));
  const base = ga.length ? tr(`${base2} (${ga.map((a) => modShort(aimShort(a))).join("・")})`, `${base2} (${ga.map((a) => modShort(aimShort(a))).join(", ")})`) : base2;
  // 削減の手で外れの順位で分けた箱 (S-65b): 順位の鍵があればいつも付ける
  // 削減の手前の箱 (S-65c): 外れの MOD レベルの組はいつも付ける
  const lk = lvPart(k), rk = k && b.parent ? (lk ? lvLabel(lk) : null) ?? rankLabel(k) ?? swapLabel(b, aimShort) : null;
  // 全部消えてよい消去の結果は中身ごとの箱 (hand D16): 2 つ以上並ぶ時だけ残った外れの数を付ける。鍵 c: は今は作らない (11-04 から s:) が、組み直さずに開く古い保存の写し (recipe C3) には残るので消さない
  // 残したい MOD の消去の「狙いが消えた」(hand D16) も同じ鍵: 同じ種類の箱が 2 つ以上並ぶ時だけ
  if (isStripKey(k) && b.parent && (doc0.boxes[b.parent]?.outs ?? []).filter((o) => doc0.boxes[o]?.out === b.out).length > 1) { const [ja, en] = stripKeyLabel(k); return tr(`${base} (${ja})`, `${base} (${en})`); }
  // 側 (S-65 の「プレフィックス → サフィックス」など、S-21 の形の付け足し) は題に付けない (11-11 オーナー「プレフィックスサフィックとかの頭はいらんな」)。側はカードの外れの行で分かる
  return rk ? tr(`${base} (${rk[0]})`, `${base} (${rk[1]})`) : base;
}
/**
 * 確定フラクチャーの素材の倍と当たり (S-43a・E-104): ✦ の数によらず固定されうる MOD の数 (費用と同じ fracturePool) で ×3 = 33%、1.0 (スイッチ patch100a) は打つ品のフラクチャーできる MOD の数 n で ×n (始め方の窓では品が無いので「×n、4 つなら ×4 = 25%」、hand H10a。オーナー 11-23「フラクチャーを通ったらその3倍にしたら？そもそものルール。グローバルにききそう」)。
 * 文は「×3 = 33%」の形 (日本語・英語で同じ)。前の ✦ の数 k で ×(p ÷ k) にする式 (S-43 の撤回の残り) は消した
 */
export const sureFracText = (): string => { const n = fracturePoolText(); return n == null ? tr(`×n (n = フラクチャーできる MOD の数、4 つなら ×4 = 25%)`, `×n (n = Fracturable mods; 4 → ×4 = 25%)`) : `×${n} = ${Math.round(100 / n)}%`; };
/** 確定フラクチャーの「何回に 1 回成功」の言い方 [日本語, 英語] (デイリーの始め方 DailyFracPick・D-03f と同じ数、hand H10a) */
export const sureFracOdds = (): [string, string] => patch100On()
  ? ["フラクチャーを打つ品のフラクチャーできる MOD の数 n 回に 1 回成功 (4 つなら 25%、冒涜・未発現は数えない)", "1 success in n tries, n = Fracturable mods on the item (25% with 4; Desecrated and Unrevealed don't count)"]
  : ["3 回に 1 回成功 (33%)", "1 success in 3 tries (33%)"];
/** 確定フラクチャーの手の窓の一言 (TreeHandShelf、hand H7・H10a)。倍と回数は打つ品の fracturePoolOf (1.0 はフラクチャーできる MOD の数、閉じている間は 3) */
export const sureFracNote = (data: PatchData | null, item: StageItem | null): string => { const n = data && item ? fracturePoolOf(data, item) : (fracturePoolText() ?? "n"); return patch100On()
  ? tr(`選んだ MOD が必ず固定される。この品のフラクチャーできる MOD は ${n} つ (冒涜・未発現は数えない) なので、費用はここまでに使った物全部の ${n} 倍 (${n} 回に 1 回成功)`, `The chosen mod is always fractured. This item has ${n} Fracturable mods (Desecrated and Unrevealed don't count), so it costs ${n}× everything used on this item so far (1 success in ${n})`)
  : tr(`選んだ MOD が必ず固定される。費用はここまでに使った物全部の ${n} 倍 (${n} 回に 1 回成功)`, `The chosen mod is always fractured. Costs ${n}× everything used on this item so far (1 success in ${n})`); };
/**
 * フラクチャーの始め方 (a) / (b) の見出しと説明 (シミュの始め方の窓 TreeStartAsk、S-13)。文を持つのはここ 1 か所
 * (デイリーの始め方 DailyFracPick も同じ物を使う、D-37j)。白の無いベース (E-18c) は白と言わず「MOD なしのレア」(start F7)
 */
export const startFromWords = (): Array<{ k: StartFrom; title: [string, string]; sub: [string, string] }> => { const x = sureFracText(), b = startBaseWords(); return [
  { k: "fractured", title: ["(a) フラクチャー済みから", "(a) From fractured"], sub: ["選んだ MOD が ✦ で付いたレアから始める (フラクチャーの費用は無し)", "Start from a rare with the chosen mod fractured (no fracture cost)"] },
  { k: "four", title: noWhiteBase.value ? ["(b) MOD なしのレアから確定フラクチャー", "(b) From a blank rare, sure fracture"] : ["(b) 白から確定フラクチャー", "(b) From white, sure fracture"], sub: [`${b[0]}から始め、選んだ MOD をツリーの中でフラクチャー (必ず成功、素材 ${x} の費用込み)`, `Start from ${b[1]} and fracture the chosen mod in the tree (sure success, materials ${x} cost included)`] },
]; };
/**
 * 木のベースが白・マジックの無いベースか (E-18c の 21 個、`startRarityOf` が rare。新品は MOD なしのレアから)。
 * 始め方の窓 (start F7)・デイリーの始め方・取引所の白の札 (use-tree-search) が聞く 1 か所
 */
export const noWhiteBase = computed(() => !!baseItem.value && startRarityOf(baseItem.value.base, baseItem.value.cls.category) === "rare");
/** 始まりの品の言い方 (白ベース / 白の無いベースは MOD なしのレア、start F7) */
export const startBaseWords = (): [string, string] => (noWhiteBase.value ? ["MOD なしのレア", "a rare with no mods"] : ["白 (ノーマル) のベース", "a white (normal) base"]);
/** 値段のキー (カレンシー・お告げ・骨・エッセンス・カタリスト) → 画面の言語の名前 (クラフト台の棚と同じ) */
export const handName = (key: string): string => nameOfKey(key, baseItem.value);
/** 値段のキー → 絵 (骨の絵も部位で変わるので木のベースで引く。前はクラフト台のアイテムで引いていた、10-28) */
export const handIcon = (key: string): string => {
  // 木のベースと相場の表が同じ間は鍵ごとに 1 回だけ引く (相場の行を毎回探すと、縮めるたびに札を描き直す大きな木で重い、run F11 ㉓)。
  // 2 つを読むのは描き直しの見張りを前と同じに残すため
  const it = baseItem.value, rows = marketStore.items.value;
  if (iconMemo.item !== it || iconMemo.rows !== rows) { iconMemo.item = it; iconMemo.rows = rows; iconMemo.map.clear(); }
  let v = iconMemo.map.get(key);
  if (v === undefined) { v = iconOfKey(key, it); iconMemo.map.set(key, v); }
  return v;
};
const iconMemo: { item: unknown; rows: unknown; map: Map<string, string> } = { item: null, rows: null, map: new Map() };

/**
 * 手の中身を 1 つずつ (先に打つカタリスト・カレンシー (残す MOD・狙い無し・発現などの付け足し込み)・お告げ…)。
 * 2 つ以上ある時は「+」でつながず 1 つずつ行に分け頭に「・」を付ける (S-142m、11-16 オーナー「・で区切って3行にしてくれ分かりづらいし太くなってもいい」)。
 * 行に分けて描くのは木の線の上の手の札・箱の下の手の行 (handLines)、文の中は handLabel (「・」でつなぐ 1 行)
 */
export function handLines(h: Hand): string[] {
  if (h.noUse) return [handLabel(h)];
  const cat = h.catalyst && h.omens.includes(CATALYSING)
    ? (h.catalystCount ? tr(`${handName(h.catalyst)} ${h.quality}% (${h.catalystCount} 個)`, `${handName(h.catalyst)} ${h.quality}% (×${h.catalystCount})`) : `${handName(h.catalyst)} ${tr("最大まで", "to max")}`)
    : null;
  return [...(cat ? [cat] : []), handName(h.currency) + handTail(h), ...h.omens.map(handName)];
}
/** 矢印に出す 1 行 (触媒の時は先にカタリスト → カレンシー・お告げ、繰り返しは「当たるまで」。10-22 オーナー「カタリストを打つルートが無い」で先に出す)。つなぎは「・」(S-142m) */
export function handLabel(h: Hand): string {
  if (h.noUse) return tr(`打たない (${handLabel({ ...h, noUse: undefined })})`, `Skip (${handLabel({ ...h, noUse: undefined })})`); // ヒネコラで持つ削減を打たない箱 (S-39 ②b)
  const ls = handLines(h), cat = h.catalyst && h.omens.includes(CATALYSING) ? ls.shift() : null;
  // 「スパム」の呼び名は出さない = 設定したカレンシーの名前のまま (10-27 昼オーナー「普通に設定したどおり出せばおｋ」。中は今まで通り当たるまで)
  return (cat ? `${cat} → ` : "") + ls.join(tr("・", " + "));
}
/** カレンシーの行の付け足し (残す MOD・狙い無し・骨の発現・品質を最大まで) */
function handTail(h: Hand): string {
  // 消去の残したい MOD (10-27 オーナー): 全部消えてよい = 1 回ずつ箱を並べる、☑ があれば残す数
  const keep = h.keep ? (h.keep.length ? tr(` (${h.keep.length} MOD 残す)`, ` (keep ${h.keep.length})`) : tr(" (どれが消えてもよい)", " (any mod may go)")) : "";
  // 骨は 2 択の名前だけ (S-37、12-02): (発現) / (未発現のまま)。狙い無し (free) の骨は未発現で読む (tree-veil の veilOf) ので「発現・狙い無し」は無い
  const boneVeil = veilKeep(h) ? "keep" : veilPick(h) && !isRevealHand(h.currency) ? "reveal" : null;
  const veilTag = boneVeil === "keep" ? tr(" (未発現のまま)", " (left unrevealed)") : boneVeil === "reveal" ? tr(" (発現)", " (reveal)") : "";
  return keep + (h.free && !boneVeil ? tr(" (狙い無し)", " (no target)") : "") + veilTag + (isCatalyst(h.currency) ? tr(" (品質を最大まで)", " (to max quality)") : "");
}
/** レアリティの名前 (0 の箱・スタートの箱・レアリティの札) */
export const rarityName = (r: TreeRarity): string => (r === "normal" ? tr("ノーマル", "Normal") : r === "magic" ? tr("マジック", "Magic") : tr("レア", "Rare"));
/** 木のタブ・結果のまとめの始め方の名前: 印が 1 つなら「✦ <MOD> スタート」、2 つ以上なら「✦ 候補 n スタート」、無ければ「<レアリティ> スタート」(10-22 オーナー、印は 10-23) */
export function startName(d: TreeDoc): string {
  const t = useTree(), fs = startsFractured(d) ? fractureMarks(d) : [], f = fs[0];
  if (fs.length > 1) return tr(`✦ 候補 ${fs.length} スタート`, `✦ ${fs.length} candidates start`);
  return f ? tr(`✦ ${t.startModLabel(f, true)} スタート`, `✦ ${t.startModLabel(f, true)} start`) : tr(`${rarityName(startRarity(d, s.data.value))} スタート`, `${rarityName(startRarity(d, s.data.value))} start`);
}
/** 画面の字「同じ箱」(辞書 sim-dict の「同じ箱」、スイッチ sameBoxWord。オーナー 12-04「枠を箱にするか辞書ごと」)。切った時は前の字「同じ枠」 */
export const sameBoxJa = (): string => (flag("sameBoxWord") ? "同じ箱" : "同じ枠");
