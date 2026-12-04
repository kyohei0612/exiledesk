/**
 * tree-whittle-marks.ts — 削減の手前の枠 (S-65c ⑧、11-10 オーナーの選び「案4」) の箱のカードの印:
 * 比べる相手 (外れ以外で一番 MOD レベルの低い消せる MOD) の行に「比べる相手」、外れ MOD (外れのうち一番低い物) の行の後ろに ▼ MOD レベルが低い / ＝ 同じ / ▲ 高い。
 * どの行かは表示する品の MOD レベル (エンジンの whittleLevel) と外れの式 (aimedMiss) で、組の字は箱の鍵 (l:) から
 */
import { whittleLevel, type PatchData, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import { frameOfDoc } from "../../../services/simulator/tree/tree-frame";
import { sampleAimed } from "../../../services/simulator/tree/tree-judge";
import { isMissMod } from "../../../services/simulator/tree/tree-miss";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { lvPart, type LvClass } from "../../../services/simulator/tree/tree-whittle";
import { headBands } from "../../../services/simulator/tree/tree-band";
import { frameHandOf, whittleCompare } from "../../../services/simulator/tree/tree-whittle-scene";
import { tr } from "../../../i18n/lang";
import { flag } from "../../../web/release-flags";
import { sampleOf } from "../../../services/simulator/tree/tree-sample";
import { classed, missTag, smallAfter, smallTag } from "./tree-row-tags"; import { SMALL_TAGS } from "../../../services/simulator/tree/tree-box-table"; // 行の札は表 1 枚 (S-33n9)

/** (box G16、スイッチ whittleGone) 比べる相手の行の札 = 次の削減でその MOD がどうなるか (枠の組ごと。字は小札の表 tree-box-table の SMALL_TAGS) */
const goneOf = (c: LvClass): RowTag => smallTag(({ hi: "whittleGoneHi", eq: "whittleGoneEq", lo: "whittleGoneLo" } as const)[c]);

/** 組の色 (r,g,b): 低い = 緑・同じ = 金黄・高い = 紅 (今の外れの赤橙と分ける、見比べ 11-10) と字。字は「MOD レベルが」を付ける (11-10 オーナー「中の高い低いはMODレベル高いとか低いって出してあげたいね」)。表 SMALL_TAGS の whittleLv* */
const LV_KEY = { lo: "whittleLvLo", eq: "whittleLvEq", hi: "whittleLvHi" } as const;
const LOOK = (c: LvClass): { rgb: string; ja: string; en: string; tja: string; ten: string } => { const t = SMALL_TAGS[LV_KEY[c]]; return { rgb: t.rgb, ja: t.text[0], en: t.text[1], tja: t.title[0], ten: t.title[1] }; };

/** 組の色と字 (箱の下の帯も同じ色、S-65c ⑫) */
export const lvLook = (c: LvClass): ReturnType<typeof LOOK> => LOOK(c);

/** 箱 id のカードの札 tags に、削減の手前の枠の印を足した物 (枠の箱でなければ tags のまま) */
export function lvRowTags(data: PatchData, doc: TreeDoc, id: string, item: StageItem | null, tags: Map<string, RowTag>, viaSeen = false): Map<string, RowTag> {
  const c = lvPart(doc.boxes[id]?.junkKey);
  // 打たない枠のハズレ (S-39 ②b): 品は枠の箱のまま (手を使わない) なので、枠の箱の札をそのまま出す (帯の頭の「枝へ」ではなく組の札)
  const up = doc.boxes[id]?.parent;
  if (!c && doc.boxes[id]?.seen && up && lvPart(doc.boxes[up]?.junkKey)) return lvRowTags(data, doc, up, item, tags, true);
  if (!c || !item) return tags;
  // 削減の手は枠の組の手 (手の無い兄弟の枠も)、比べるのはその手で消える側だけ = 枠を作る・回す時と同じ (tree-whittle-scene)
  const f = frameOfDoc(data, doc).frames.get(id), aimed = f && !f.note ? f.aimed : sampleAimed(data, doc, id, 1), { miss, side } = whittleCompare(data, doc, frameHandOf(doc, id), aimed, item);
  const loose = [...item.prefixes, ...item.suffixes].filter((m) => !m.fractured && (!side || m.side === side));
  const low = (l: StageMod[]): StageMod | undefined => l.reduce<StageMod | undefined>((a, m) => (!a || whittleLevel(m) < whittleLevel(a) ? m : a), undefined);
  const junk = low(loose.filter((m) => isMissMod(m, miss, item))), want = low(loose.filter((m) => !isMissMod(m, miss, item)));
  if (!junk || !want) return tags;
  const out = new Map(tags);
  // 外れに数えた行に札が無い時 (印ありで名前のふつうの表示の行) も表 (S-33n9) の「ふつうの箱」の印なしで出す = ネームドは名前 + 外れの色、ネームレスは「外れ MOD」(段 4 の洗い: 前はネームドも「外れ MOD」と出た)
  const jt = out.get(junk.modId) ?? missTag(data, doc, junk, tr("削減の比べで外れに数える MOD", "Counted as a miss for whittling"), { it: item, at: id }) ?? smallTag("whittleMiss");
  // 帯で見せる「MOD レベルごとの設定」の箱 (S-65c ⑫) は、外れの MOD レベルが帯ごとに分かれるので組の字でなく「MOD レベルごとの枝へ」
  // (11-11 オーナー「今カオス削減打つ枠に低いレベルってなってるけどここはMODLv事の枝へって表記でおｋ」。結果の箱・打たない枠のハズレの札はそのまま)
  const head = !viaSeen && headBands(doc, id).length > 1;
  out.set(junk.modId, { ...jt, after: head
    ? smallAfter("whittleSplit")
    : smallAfter(LV_KEY[c]) });
  // 比べる相手は名前の行のまま、後ろに小さな札 (今の札があればそれを残す)
  const wantKey = want.modId;
  // (box G16、スイッチ whittleGone) 札は枠ごとの行き先: 高い = 消える・同じ = 半々で消える・低い = 残る (11-28 深夜オーナー「比べる相手が消えるにしようか下の表示」)
  if (!flag("whittleTieAll")) {
    if (out.get(wantKey) === undefined) out.set(wantKey, c === "lo" ? classed(goneOf(c), "whittleStay") : goneOf(c)); // 「残る」は表の種類 whittleStay (手の窓で ☑ した間は小札のまま、box B23)
    return out;
  }
  // (box G16b、スイッチ whittleTieAll、オーナー 12-04「比べるが1つしかないからややこしい…比べるを2こ出す案がいい」) 比べる相手は 1 つに絞らず、
  // 一番低い MOD レベルの残したい MOD 全部 (プレ・サフィを問わず) に札。削減は同じレベルの中から 1 つを消す (E-33) ので、外れも同じレベルなら数に入れ、3 つ以上は「1/n で消える」
  const { ties, n } = tiesOf(loose, want, (m) => isMissMod(m, miss, item));
  const tagOf = (): RowTag => (c === "lo" ? classed(goneOf(c), "whittleStay") : n > (c === "eq" ? 2 : 1) ? smallTag("whittleGoneShare", { n }) : goneOf(c));
  for (const m of ties) if (out.get(m.modId) === undefined) out.set(m.modId, tagOf()); // 札は行ごとに別の物 (classed の印を行ごとに持つ)
  return out;
}
/** 一番低い MOD レベル (want の) の残したい MOD 全部と、外れを含めた同じレベルの数 n (box G16b) */
function tiesOf(loose: readonly StageMod[], want: StageMod, isMiss: (m: StageMod) => boolean): { ties: StageMod[]; n: number } {
  const lv = whittleLevel(want), same = loose.filter((m) => whittleLevel(m) === lv);
  return { ties: same.filter((m) => !isMiss(m)), n: same.length };
}
/**
 * (box G16b、スイッチ whittleTieAll、オーナー 12-04「アで」) 帯の「＝ 同じ」の下の字の数: 枠の箱 id の見本で、一番低い MOD レベルの物 (外れを含む) の数。
 * 3 つ以上なら帯は「1/n で消える」、それ以外 (2 つ・数えられない・スイッチ OFF) は 0 = 今の「半々で消える」
 */
export function whittleTieN(data: PatchData, doc: TreeDoc, id: string): number {
  if (!flag("whittleTieAll") || lvPart(doc.boxes[id]?.junkKey) !== "eq") return 0;
  const item = sampleOf(data, doc, id, 1).item;
  const f = frameOfDoc(data, doc).frames.get(id), aimed = f && !f.note ? f.aimed : sampleAimed(data, doc, id, 1), { miss, side } = whittleCompare(data, doc, frameHandOf(doc, id), aimed, item);
  const loose = [...item.prefixes, ...item.suffixes].filter((m) => !m.fractured && (!side || m.side === side));
  const isMiss = (m: StageMod): boolean => isMissMod(m, miss, item);
  const want = loose.filter((m) => !isMiss(m)).reduce<StageMod | undefined>((a, m) => (!a || whittleLevel(m) < whittleLevel(a) ? m : a), undefined);
  if (!want || !loose.some(isMiss)) return 0;
  const { n } = tiesOf(loose, want, isMiss);
  return n > 2 ? n : 0;
}
