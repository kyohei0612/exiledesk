/**
 * tree-gone-named.ts — 残したい MOD を選ぶ手 (消去・カオスなど) で ☑ を外した名前の MOD を、その手の次の箱で「<MOD 名> + 消えてもいい」で出す
 * (S-33e3 の続き 仮、スイッチ goneNamed。オーナー 12-02)。中身の数え (箱の鍵) は外れのまま、ここは行の札だけ。
 * ☑ を外した MOD は外れに数えるので、乱数の外れが残った人と同じ箱にまとまり、見本がその人だと「外れ MOD」だけが出て ☑ を外した MOD の行がどこにも無かった。
 * - 見本に ☑ を外した MOD が残っていれば、その行を名前 + 「消えてもいい」(前は名前のまま外れの色だけ = namedMissTag)
 * - 見本で消えていれば、同じ側の「外れ MOD」の行 1 つを ☑ を外した MOD の名前 + 「消えてもいい」で出す (箱の中では外れ 1 つ = どちらが残っても同じ箱)
 * - (決め D1、スイッチは同じ goneNamed) ↩・まとめで来る人と親の箱に持ち込まれた人の印なしのネームドも同じ形で (carriedOf)
 * 呼ぶのは箱のカードの組み立て 1 か所 (box-card の cardFor)。
 */
import { lowTierHeldAim } from "../../../services/simulator/tree/tree-low-tier";
import type { PatchData, StageItem, StageMod } from "../../../services/craft-stage/engine";
import { cardTierName } from "../../../services/craft-stage/tier-rank";
import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { shapeSampleWithNote } from "../../../services/simulator/tree/tree-sample-shape";
import { sameAimMod } from "../../../services/simulator/tree/tree-hand-core";
import { flag } from "../../../web/release-flags";
import { tr } from "../../../i18n/lang";
import { classed, classOfTag, keepablesOf, keepCandsAt, missTag, namedText, tagOfCell } from "./tree-row-tags"; // 札は表 1 枚 (S-33n9) の列「☑ を外した手の次の箱」「まとめ / ↩ 先とその下」
import { aimedOfCard } from "../../../services/simulator/tree/tree-judge";
import { eleClaimedOf } from "../../../services/simulator/tree/tree-keep";
import { rowVerdictOf, type Scene } from "../../../services/simulator/tree/tree-row-verdict";

/** スイッチ goneNamed (読むのはここ 1 か所)。ネームドの例外「☑ を外した」の札 (S-33n・S-33e3 ⑨) */
export const goneNamedOn = (): boolean => flag("goneNamed");

/** 乱数の外れの行の札 (missTag の最後の形 = 「外れ MOD」の名前、段は出さない) */
const plainMiss = (t: RowTag | undefined): boolean => classOfTag(t) === "nameless";

/** 箱 boxId の親の手が残したい MOD を選ぶ手なら、その手で ☑ を外した名前の MOD (親の見本の MOD) と親の見本 px */
function droppedOf(d: PatchData, doc: TreeDoc, boxId: string): { px: StageItem | null; mods: StageMod[] } {
  const b = doc.boxes[boxId], p = b?.parent ? doc.boxes[b.parent] : undefined, keep = p?.hand?.keep;
  if (!p || !keep) return { px: null, mods: [] };
  const px = shapeSampleWithNote(d, doc, p.id).item, ids = keepablesOf(d, doc, p.id, px);
  // ☑ を外せたのは窓の候補 (その手で消えうる MOD) だけ。窓の出ない手 (候補 1 つ・光のお告げなど) は keep が空でも全部 ☑ と同じ (S-27i。
  // オーナー 12-02「この光お告げで消したときになんで全部消えてもいい表記になるのか」: 消えない名前の 4 行まで「消えてもいい」になった)
  const cands = keepCandsAt(d, doc, p.id, px);
  if (cands.length <= 1) return { px, mods: [] };
  // 「いずれか」の ☑ (keep の札は番号つき) はその本が取った元素耐性を残した = 外していない (S-10h2 ①、tree-keep の eleClaimedOf と同じ結び)。
  // 前は札の番号と品の MOD の番号が合わず、☑ した「いずれか」まで次の箱で「消えてもいい」と出た (段 4 の洗い)
  const claimed = eleClaimedOf(d, doc, px), keptEle = new Set(keep.flatMap((a) => (a.anyEle && claimed.get(a.anyEle) ? [claimed.get(a.anyEle)!] : [])));
  // (S-33g ⑨、スイッチ lowTierNet) 低ティア MOD は「消えてもいい」の行で運ばない (消えた人は「低ティア MOD が消えた」の箱 lk:0 に分かれる = それだけの処理)
  return { px, mods: [...px.prefixes, ...px.suffixes].filter((m) => !m.fractured && !m.unrevealed && cands.includes(m) && !keptEle.has(m) && !lowTierHeldAim(d, doc, m, px, p.id) && [...ids].some((id) => sameAimMod(d, { modId: id, tier: 99 }, { modId: m.modId, tier: 99 })) && !keep.some((a) => sameAimMod(d, a, { modId: m.modId, tier: 99 }))) };
}

/** 箱に持ち込まれた印なしのネームド 1 つ (x = 元の品 px の MOD、scene = 表の列: ☑ を外した手の次の箱 / まとめ・↩ 先とその下) */
type Carry = { x: StageMod; px: StageItem; scene: Scene };
/** 1 回の描きの中の覚え (木を変えたら次の描きで作り直す = 描きの後に捨てる) */
let pass: { doc: TreeDoc; back: Map<string, string[]>; memo: Map<string, Carry[]> } | null = null;
function passOf(doc: TreeDoc): NonNullable<typeof pass> {
  if (pass?.doc === doc) return pass;
  const back = new Map<string, string[]>();
  for (const b of Object.values(doc.boxes)) if (b.back && doc.boxes[b.back]) back.set(b.back, [...(back.get(b.back) ?? []), b.id]);
  pass = { doc, back, memo: new Map() };
  setTimeout(() => { pass = null; }, 0);
  return pass;
}
const sideCount = (it: StageItem, side: StageMod["side"]): number => [...it.prefixes, ...it.suffixes].filter((m) => m.side === side && !m.fractured && !m.unrevealed).length;
/**
 * (S-33n9 の列「まとめ / ↩ 先とその下」、オーナー 12-02 の決め D1「UIいままでハズレMODってやって変えてたところをネームドにして消えていいとかにしたら何の処理もかわらんくね」)
 * 箱 boxId に来る人が持ちうる印なしのネームドのうち、箱の見本に無い物: ① 親の手で ☑ を外した物 (droppedOf) ② この箱へ ↩・まとめで来る箱の見本の印なしのネームド
 * (とその箱に持ち込まれた物) ③ 親の箱に持ち込まれた物 (親 → この箱で同じ側の MOD が減っていない間)。数え・箱の鍵は変えない (見せ方だけ)
 */
function carriedOf(d: PatchData, doc: TreeDoc, boxId: string, seen: Set<string> = new Set()): Carry[] {
  const p = passOf(doc), had = p.memo.get(boxId);
  if (had) return had;
  if (seen.has(boxId)) return [];
  seen.add(boxId);
  const it = shapeSampleWithNote(d, doc, boxId).item, mods = [...it.prefixes, ...it.suffixes];
  const same = (a: StageMod, b: StageMod): boolean => sameAimMod(d, { modId: a.modId, tier: 99 }, { modId: b.modId, tier: 99 }), here = (x: StageMod): boolean => mods.some((m) => same(x, m));
  const out: Carry[] = [], add = (c: Carry): void => { if (!out.some((o) => same(o.x, c.x))) out.push(c); };
  const dr = droppedOf(d, doc, boxId);
  for (const x of dr.mods) add({ x, px: dr.px!, scene: "afterUncheck" });
  for (const sid of p.back.get(boxId) ?? []) {
    const si = shapeSampleWithNote(d, doc, sid).item, marks = aimedOfCard(d, doc, sid, si);
    for (const m of [...si.prefixes, ...si.suffixes]) {
      if (m.fractured || m.unrevealed || here(m)) continue;
      const v = rowVerdictOf({ data: d, doc, it: si, at: sid, marks, scene: "box" }, m);
      if (v.cls === "unmarked" || v.cls === "family") add({ x: m, px: si, scene: "merged" });
    }
    for (const c of carriedOf(d, doc, sid, seen)) if (!here(c.x)) add({ ...c, scene: "merged" });
  }
  const par = doc.boxes[boxId]?.parent;
  if (par && doc.boxes[par]) {
    const pi = shapeSampleWithNote(d, doc, par).item;
    for (const c of carriedOf(d, doc, par, seen)) if (!here(c.x) && sideCount(it, c.x.side) >= sideCount(pi, c.x.side) && !dr.mods.some((x) => same(x, c.x))) add({ ...c, scene: "merged" });
  }
  p.memo.set(boxId, out);
  return out;
}

/** 札 tags に ☑ を外した名前の MOD の「消えてもいい」を足した物 (スイッチの外・当てはまらない箱はそのまま) */
export function goneNamedTags(d: PatchData, doc: TreeDoc, boxId: string, it: StageItem, tags: Map<string, RowTag>): Map<string, RowTag> {
  if (!goneNamedOn()) return tags;
  const carried = carriedOf(d, doc, boxId);
  if (!carried.length) return tags;
  const out = new Map(tags), mods = [...it.prefixes, ...it.suffixes].filter((m) => !m.fractured && !m.unrevealed), used = new Set<StageMod>();
  for (const { x, px, scene } of carried) {
    const here = scene === "afterUncheck" ? mods.find((m) => sameAimMod(d, { modId: x.modId, tier: 99 }, { modId: m.modId, tier: 99 })) : undefined;
    // 札は表 (S-33n9) の列「☑ を外した手の次の箱」(印なしのネームド = 名前 + 「消えてもいい」)。☑ を外した MOD は候補 = ネームドなので名前で出る
    if (here) { used.add(here); const ht = missTag(d, doc, here, "", { it, at: boxId, scene: "afterUncheck", nameTitle: tr(`残したい MOD の ☑ を外した MOD (消えてもいい。数えは外れ MOD): ${namedText(d, doc, here, it)}`, `Unchecked in the keep list (may go; counts as a miss): ${namedText(d, doc, here, it)}`) }); if (ht) out.set(here.modId, ht); continue; }
    // 見本では消えている: 同じ側の乱数の外れの行 1 つを ☑ を外した MOD の名前で (段もその MOD の段)
    const r = mods.find((m) => m.side === x.side && !used.has(m) && plainMiss(out.get(m.modId)));
    // 名前は親の見本で引く (「いずれか」の元素耐性は「いずれかの元素耐性 (幅)」、元素と値を出さない = namedText)
    const mt = namedText(d, doc, x, px), g = tagOfCell(d, doc, x, "unmarked", scene, "", { it: px, nameTitle: scene === "afterUncheck" ? tr(`残したい MOD の ☑ を外した MOD (消えてもいい。数えは外れ MOD): ${mt}`, `Unchecked in the keep list (may go; counts as a miss): ${mt}`)
      : tr(`↩・まとめで来た人が持つ ☑ の無いネームド (消えてもいい。数えは外れ MOD): ${mt}`, `Unchecked named mod carried in by a return / merge (may go; counts as a miss): ${mt}`) });
    if (!r || !g?.replace) continue;
    used.add(r);
    out.set(r.modId, classed({ ...g, tierNo: cardTierName(d, x).replace(/^T/, "") }, "unmarked"));
  }
  return out;
}
