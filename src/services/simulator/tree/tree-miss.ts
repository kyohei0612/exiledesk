/**
 * tree-miss.ts — 外れの式 1 本 (G-1 の S-2、11-07)。外れ = 当たりに数える札 (呼ぶ側が渡す: ☑ の完成形の狙い・☑ の置き石・その箱の当たりの札) の
 * どれにも当たらない MOD。当たりはエンジンの aimHits の sameText (段は札の段以上・同じ系統で文も同じ別の modId も当たり・エッセンスの MOD は別物、未発現は当たらない)。
 * modId の一致では見ない (前は箱の体・止まりの文・手の窓の札などが modId だけで見て、同じ文の別 modId を狙いと外れの両方に数えた)。
 * 外れは枠として 1 種類 (11-07 深夜オーナー「ハズレMODは全部ハズレMODだよ。枠として」): 何の MOD でも・どこから付いても同じ。完成形に無いエッセンスの MOD も
 * 付いた時から外れ (札だけは MOD の文のまま = tree-row-tags の missTag)。✦ (フラクチャー) を外れの数に入れるかは呼ぶ側 (体では ✦ は別の欄)
 */
import { toRaw } from "vue";
import { type AimHitOpts, type AimTarget, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import type { Aim, TreeDoc } from "./tree-model";
import { midAims, placedAims, singleEleAims } from "./tree-veil";
import { looseTierOf } from "./tree-frac-dual";
import { aimTargetOf, type EleTarget } from "./tree-ele-any";
import { eleCopyOf, eleMark, isEleMark, markOf } from "./tree-ele-mark";
import { modHits } from "./tree-hit";
import { eleNoIn, setEleNoIn } from "./tree-ele-no";

/** 外れの式の相手 = 当たりに数える札を段の番号にした物 (1 回作って MOD ごとに使う) */
export interface MissAims { readonly targets: readonly AimTarget[]; readonly opts: AimHitOpts }
/** 当たりに数える札 (段の名前の T) から。✦ の印の狙いの 2 つ持ちは 2 つのうち下の段 (start E14、looseTierOf) */
export const missAims = (data: PatchData, aims: readonly Aim[]): MissAims => {
  // 「いずれか」の写しの札 (デイリーのお題の木の中の、借りた元素の modId のままの札) はその「いずれか」の札で当てる (写しの決めは tree-ele-mark の eleCopyOf 1 か所、S-10h2 ⑧)。
  // 別の札にすると、その元素を「いずれか」が取らずほかの元素耐性を取って外れが 1 つ減り、結果の箱と合わずに止まった (11-22 デイリー部、くつのお題 92% → 11%)。並び (targets と aims の番号) は変えない
  const any = aims.filter((a) => a.anyEle && !a.fractured);
  // ✦ の「いずれか」の札には印 fracEle (eleClaimOf が ✦ の元素耐性を先に取る、S-10h2 ①)
  return { targets: aims.map((a) => { const g = eleCopyOf(any, a), t = g ? aimTargetOf(data, g, looseTierOf(g)) : aimTargetOf(data, a, looseTierOf(a)); return a.anyEle && a.fractured ? { ...t, fracEle: true } : t; }), opts: { data, sameText: true } };
};
/**
 * ☑ (aimed、完成形の狙いと置き石の modId) で当たりに数える札。aimed が無い時は完成形の狙い全部 (置き石は入れない)。
 * stones = false で ☑ の置き石も入れない (前の世代の形の鍵の体。置き石を数えていなかった)
 */
export function aimedMiss(data: PatchData, doc: TreeDoc, aimed?: ReadonlySet<string> | null, o: { stones?: boolean } = {}): MissAims {
  return missAims(data, aimedList(data, doc, aimed, o));
}
/** aimedMiss の札の並び (削減の手前の枠 S-65c の比べの相手 = 残したい MOD も同じ札で見る)。単体で選んだ火・冷気・雷の札もほかの MOD と同じく印で引く (印ごとに 1 つ) */
export function aimedList(data: PatchData, doc: TreeDoc, aimed?: ReadonlySet<string> | null, o: { stones?: boolean } = {}): Aim[] {
  const goals = doc.memoAims ?? [];
  if (!aimed) return [...goals];
  const seen = new Set<string>();
  // ☑ した木の手のエッセンス / 合金の MOD (完成形に無い物) も札 = 削減の比べる相手・消えうる MOD の数えに入る (hand G2「☑ したエッセンスは完成形に狙いを 1 つ足したのと同じ」・S-65c ④)。
  // 前は ☑ していても札に無く、削減の枠が割れなかった (11-26 オーナー、ブリーチのエッセンス + 外れの指輪)
  const mid = midAims(data, doc);
  return [...goals, ...(o.stones === false ? [] : placedAims(data, doc)), ...singleEleAims(doc), ...mid].filter((a) => { const k = markOf(doc, a); if (!aimed.has(k) || seen.has(k)) return false; seen.add(k); return true; });
}
/** MOD が札 t に当たるか (当たりの判定の置き場 tree-hit の modHits。エッセンスの火・冷気・雷耐性は値で一般の段に読み替えても見る = S-10h ⑨) */
const hitsOne = (m: StageMod, t: AimTarget, x: MissAims): boolean => modHits(m, t, x.opts);
/**
 * 「いずれか」の結び (S-10h2 ①、スイッチ eleBind): 品 item の中で「いずれか」の札は 1 本ずつ、品に先に付いた元素耐性 (並びの前の方) から当たりを取る
 * (段の厳しい本から順に、まだ取られていない一番前の当たる MOD)。取られなかった元素耐性は「いずれか」の当たりにならない = ほかの札に当たらなければ外れ。
 * エンジンの当たり (aimHits) は MOD 1 つずつで火・冷気・雷のどれにも何本でも当たるので、どの MOD を当たりにするかだけを木の側で決める
 */
/**
 * 「いずれか」の番号の印 (S-10h2 ⑥、決め 4 = ア): 手を打つ前の品で結んだ MOD に付け (stampEleNos)、手を打った後の品の同じ MOD へ写す (carryEleNos)。
 * 木の側だけの印で、エンジンの当たり (aimHits) は見ない。印は品ごとの置き場 (tree-ele-no) に持つ = MOD の物を分け合う別の品へ漏らさない (要望 c1fcd7c5)。
 * 前の作りで MOD の物に書いた印 (保存の例のアイテムに残る treeEleNo) は読まない (分け合いで漏れた印が残っている)
 */
const ELE_NO = "treeEleNo";
const bindMemo = new WeakMap<StageItem, WeakMap<MissAims, ReadonlyMap<StageMod, AimTarget>>>();
/** 品 item の中で「いずれか」の札が取った MOD → 取った札 (S-10h2 ①)。カードの札 (tree-row-tags) が行の名前に使う */
export function eleClaimOf(item: StageItem, x: MissAims): ReadonlyMap<StageMod, AimTarget> {
  let byX = bindMemo.get(item);
  const hit = byX?.get(x);
  if (hit) return hit;
  const any = x.targets.filter((t) => t.anyEle).sort((a, b) => a.anyEle! - b.anyEle!), all = [...item.prefixes, ...item.suffixes], out = new Map<StageMod, AimTarget>();
  // 発現した冒涜の MOD は隠れた枠の場所に入る (並びの位置が付いた順にならない) ので、取る順の後ろに回す (レビュワー 2 の R2-a: 骨 → 高貴で火を狙う → 発現で冷気、の冷気が先に取っていた)
  const mods = [...all.filter((m) => !m.desecrated), ...all.filter((m) => m.desecrated)];
  // 同じ番号の札が 2 つ並んでも (完成形と置き石の重なりなど) 取るのは 1 本
  const uniq = any.filter((t, i) => any.findIndex((u) => u.anyEle === t.anyEle) === i), nos = new Set(uniq.map((t) => t.anyEle!));
  // 手の窓で単体で選んだ火・冷気・雷 (eleOne) の札が当たる MOD は取らない (その札の当たり。S-10h2 ①・根 3: 前は単体の雷の後に
  // 「いずれか」で冷気が付くと、1 番が雷を取って冷気が外れになった)。単体でない元素を決めた札 (デイリーの木の中の札など) では止めない (S-10h2 ⑧、11-22:
  // 「いずれか」でない札全部で止めると、残したい雷の札の雷を「いずれか」が取らず、外れが 1 つ減って結果の箱と合わなかった)
  const plainHit = (y: StageMod): boolean => x.targets.some((t) => !t.anyEle && (t as EleTarget).eleOne && hitsOne(y, t, x));
  const can = (y: StageMod, t: AimTarget): boolean => !out.has(y) && !y.unrevealed && !plainHit(y) && hitsOne(y, t, x);
  // 前の品で取った番号の印 (eleNoIn) のある MOD はその番号の本が先に取る = ① が消えても残った本は ② のまま (S-10h2 ⑥、決め 4)。
  // 印の番号の本がこの札の並びに無い・その本に当たらない MOD は印の無い MOD と同じに扱う
  // 完成形で ✦ の「いずれか」の本 (札の fracEle) は、品に ✦ の元素耐性があればそれを先に取る (要望 c2f5c5fd: 後から付いた方の元素耐性を ✦ にした人)。取った本の番号の印は見ない
  for (const t of uniq) { if (!(t as { fracEle?: boolean }).fracEle) continue; const m = mods.find((y) => y.fractured && can(y, t)); if (m) out.set(m, t); }
  const fracBound = new Set([...out.values()].map((t) => t.anyEle!));
  const own = (y: StageMod): number | undefined => { const n = eleNoIn(item, y), t = n === undefined || !nos.has(n) || fracBound.has(n) ? undefined : uniq.find((u) => u.anyEle === n); return t && hitsOne(y, t, x) ? n : undefined; };
  for (const t of uniq) { if (fracBound.has(t.anyEle!)) continue; const m = mods.find((y) => own(y) === t.anyEle && can(y, t)); if (m) out.set(m, t); }
  const bound = new Set([...out.values()].map((t) => t.anyEle!));
  for (const t of uniq) { if (bound.has(t.anyEle!)) continue; const m = mods.find((y) => own(y) === undefined && can(y, t)); if (m) out.set(m, t); }
  if (!byX) { byX = new WeakMap(); bindMemo.set(item, byX); }
  byX.set(x, out);
  return out;
}
/**
 * 品 item の MOD m の ☑ の印 (aimed にある物。無ければ undefined): 本物の MOD の印 (modId) か、「いずれか」がその MOD を取っていればその本の印 (ele:<番号>)。
 * 取り方は完成形の「いずれか」全部と ☑ の単体の元素の札での結び (eleClaimOf、箱の中身の比べと同じ)。品の MOD の modId だけで引くと「いずれか」の取った元素耐性が印に当たらない
 */
export function modMarkOf(data: PatchData, doc: TreeDoc, item: StageItem, m: StageMod, aimed: ReadonlySet<string>): string | undefined {
  const own = markOf(null, { modId: m.modId }); // 品の MOD そのものの印 (本物の MOD の印)
  if (aimed.has(own)) return own;
  const any = (doc.memoAims ?? []).filter((a) => a.anyEle);
  if (!any.length || ![...aimed].some(isEleMark)) return undefined;
  const t = eleClaimOf(item, missAims(data, [...any, ...singleEleAims(doc).filter((a) => aimed.has(markOf(doc, a)))])).get(m), k = t ? eleMark(t.anyEle!) : undefined;
  return k && aimed.has(k) ? k : undefined;
}
/**
 * 手を打つ前の品 before の「いずれか」の番号の印を、完成形の「いずれか」全部の結びで付ける (S-10h2 ⑥、決め 4、スイッチ eleNoKeep)。
 * 打つ前に付けるので、打った後の品 (消去で ① が消えた品など) で残った MOD は前の番号のまま。打った後の品だけで結ぶと残りの 1 本が ① を取る
 */
export function stampEleNos(data: PatchData, doc: TreeDoc, before: StageItem): void {
  const goals = (doc.memoAims ?? []).filter((a) => a.anyEle);
  if (!goals.length) return;
  let moved = false;
  for (const [m, t] of eleClaimOf(before, missAims(data, goals))) moved = setEleNoIn(before, m, t.anyEle!) || moved;
  if (moved) forget(before);
}
/** 印が変わった品の結びの覚えを捨てる (覚えた後に印を付けた品で、前の印のままの結びを返さない) */
const forget = (item: StageItem): void => { bindMemo.delete(item); bindMemo.delete(toRaw(item)); };
/**
 * 同じ MOD の写しか (番号の印のほかは中身が全部同じ)。打った後の品の MOD は写しや覚えた結果の物なので、物の同じではなく中身で見る。
 * 当たりの比べ (aimHits) ではなく、手の前と後で同じ物を探すだけ
 */
const copySig = (m: StageMod): string => JSON.stringify(toRaw(m), (k, v: unknown) => (k === ELE_NO ? undefined : v));
const sameModAs = (a: StageMod, b: StageMod): boolean => copySig(a) === copySig(b);
/**
 * 打つ前の品 before に付けた番号の印を、打った後の品 after の同じ MOD へ写す (配置の枝は覚えた結果を別の品と分け合うので、印は物ではなく中身で持ち回る)。
 * before に無い MOD (この手で付いた MOD) の印は消す (前に別の品で付いた印を引きずらない)
 */
export function carryEleNos(data: PatchData, doc: TreeDoc, before: StageItem, after: StageItem): void {
  if (!(doc.memoAims ?? []).some((a) => a.anyEle)) return;
  stampEleNos(data, doc, before);
  if (toRaw(after) === toRaw(before)) return;
  const was = [...before.prefixes, ...before.suffixes].filter((m) => eleNoIn(before, m) !== undefined), used = new Set<StageMod>();
  let moved = false;
  for (const m of [...after.prefixes, ...after.suffixes]) {
    const src = was.find((y) => !used.has(y) && sameModAs(y, m));
    if (src) used.add(src);
    moved = setEleNoIn(after, m, src ? eleNoIn(before, src) : undefined) || moved;
  }
  if (moved) forget(after);
}
/**
 * 外れ = 当たりに数える札のどれにも当たらない MOD。item (m の付いている品) を渡すと「いずれか」の札は結び (eleClaimOf) で見る (スイッチ eleBind)。
 * 渡さなければ前のまま (「いずれか」は段に届く元素耐性なら何本でも当たり)
 */
export const isMissMod = (m: StageMod, x: MissAims, item?: StageItem | null): boolean => {
  if (item && x.targets.some((t) => t.anyEle)) {
    if (x.targets.some((t) => !t.anyEle && hitsOne(m, t, x))) return false;
    return !eleClaimOf(item, x).has(m);
  }
  return !x.targets.some((t) => hitsOne(m, t, x));
};
