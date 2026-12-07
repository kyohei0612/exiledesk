/**
 * tree-rebuild.ts — 保存の形 v1 (打ち方だけ) から木を組み直す (S-105〜S-107)。
 * スタートから上の段の順 (同じ段は結果の順) に、決めのある箱で保存した手を打ち直す = 画面で手を決めた時と同じ applyPick (結果の箱は今の決まり、自動の ↩ も付け直す)。
 * 人の手のある箱は人の手が先 (自動の ↩ で上書きしない)、完成 / 失敗だけの箱は付いた自動の ↩ を外して印を付ける。
 * 札の無くなった決めは要確認 (orphans、⑦20)。前の形の木から開いた時だけ、前に無かった札の箱に「組み直しで増えた」(fresh、⑦19、保存しない)
 */
import { treeOrder } from "../../../services/simulator/tree/tree-order";
import type { PatchData } from "../../../services/craft-stage/engine";
import { clearHand, migrateStart, setBack, subtree, TREE_SCHEMA_N, type Aim, type Hand, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { readEleAny } from "../../../services/simulator/tree/tree-ele-any";
import { aimsOf } from "../../../services/simulator/tree/tree-sample";
import { sameAimMod } from "../../../services/simulator/tree/tree-hand-core";
import { autoTarget, foldToTrunks, graftDecided, holdLift, liftToShallow, offByParent, sameHandByContent } from "../../../services/simulator/tree/tree-judge-link";
import { fromEleSlots } from "../../../services/simulator/tree/tree-ele-slot";
import { childKeysOf, gotAimsOf, isRecipeV1, pathKeysOf, premiseOf, toRecipeV1, type RecipeOrphan } from "../../../services/simulator/tree/tree-recipe-v1";
import { alignEssenceAims, applyPick, arrivedSteps, kindOf, onlyOf } from "./tree-hand-plan";
import { dropLowTierBoxes } from "./tree-low-tier-sync"; import { syncEssClash } from "./tree-ess-clash-sync";
import { extendAnnul, holdAnnul, trimAnnul } from "./tree-annul-chain";
import { junkPath } from "../../../services/simulator/tree/tree-junk-tidy";
import { judgeMemo } from "../../../services/simulator/tree/tree-judge"; import { autoDone, clearAutoDone } from "./tree-hand-done";
import { oldVeil, veilKeep } from "../../../services/simulator/tree/tree-veil";
import { effectOf, isFixedHand } from "../../../services/simulator/tree/tree-hands";
import { foldMisses } from "../../../services/simulator/tree/tree-foresee";
import { restoreWhittlePre } from "./tree-whittle-pre";
import { dropAnyFlux } from "../../../services/simulator/tree/tree-goal-flux";
import { refillWhittleOuts } from "./tree-whittle-refill";
import { fillHeldHi } from "./tree-held-use";
import { lvPart } from "../../../services/simulator/tree/tree-whittle"; import { baitSavedKey } from "../../../services/simulator/tree/tree-sure-gone";
import { hitJoinOn, joinHitsByOrder } from "../../../services/simulator/tree/tree-hit-join"; import { swapSideBare } from "../../../services/simulator/tree/tree-swap-side"; import { clashHitBare, clashHitOn } from "../../../services/simulator/tree/tree-ess-clash";
import { flag, type Flag } from "../../../web/release-flags"; // foldLate の FLAGS の行はデザインの持ち場なので足すまで as Flag

/** 要確認の決めが完成 / 失敗の印だけ (手・↩ なし) で、札の箱にもう同じ印が付いている (前の版の分け方の余りが重なった物、recipe E13) */
function sameMarkLeft(d: TreeDoc, keyOf: ReadonlyMap<string, string>, o: RecipeOrphan): boolean {
  const p = o.raw as { hand?: unknown; back?: unknown; done?: unknown } | null;
  if (!p || typeof p !== "object" || p.hand || p.back || !p.done) return false;
  const b = d.boxes[keyOf.get(o.at) ?? ""];
  return !!b && !b.hand && b.done === p.done;
}
/** 要確認の印が付く箱 (札の残っている一番近い上の箱、use-tree-check の orphanBoxOf と同じ) が手を持つ = 木の途中の余った印 (recipe E13) */
function midLeft(d: TreeDoc, keyOf: ReadonlyMap<string, string>, o: RecipeOrphan): boolean {
  let k = o.at;
  while (k.includes("/") && !keyOf.has(k)) k = k.slice(0, k.lastIndexOf("/"));
  return !!d.boxes[keyOf.get(k) ?? ""]?.hand;
}
/** 当たりの箱を作らない手 (狙い無し・ルーン・骨を未発現のまま、S-23・S-31e・S-32)。乱数のフラクチャーの狙い無しは固定されうる狙いごとの箱 (S-41) なので除く */
const noHitHand = (h: Hand): boolean => ((!!h.free && effectOf(h.currency) !== "fracture") || isFixedHand(h.currency) || veilKeep(h));
/** 前の保存の印 block (エッセンスの「ブロックに使う」☑、S-33b 撤回) を外し、当たりの札は木の狙いの物だけにする (完成形に無いエッセンスの MOD は外れ = hand G2) */
function dropBlock(data: PatchData, d: TreeDoc, h: Hand, aims: readonly Aim[]): { hand: Hand; aims: Aim[] } {
  if (!("block" in h)) return { hand: h, aims: [...aims] };
  const { block: _old, ...rest } = h as Hand & { block?: unknown };
  const goals = [...(d.memoAims ?? []), ...aimsOf(data, d)];
  return { hand: rest, aims: aims.filter((a) => goals.some((g) => sameAimMod(data, g, a))) };
}
/** 保存の手と ☑ を今の決まりで読む (組み直しと出しの見張り R-06c の「手を置いた直後の木」で同じ読み。前の版の骨は oldVeil、当たりを作らない手は ☑ を渡さない) */
export function savedPickOf(data: PatchData, d: TreeDoc, hand: Hand, aims0: readonly Aim[]): { hand: Hand; aims: Aim[] } {
  const { hand: h0, aims: a0 } = dropBlock(data, d, hand, aims0), h = oldVeil(h0, a0);
  return { hand: h, aims: noHitHand(h) ? [] : alignEssenceAims(data, d, a0) };
}

export function rebuildTree(data: PatchData, src: TreeDoc): TreeDoc {
  clearAutoDone(src); const g = rebuildSteps(data, src); // 自動の完成は組み直しの終わりに決め直す (S-54 ③)
  for (;;) { const r = g.next(); if (r.done) { autoDone(data, r.value); return r.value; } } // 人の完成の後は完成形を満たす箱を自動で完成に (S-54 ③)
}
/**
 * 開く時に組み直す (S-196)。組む順と中身は rebuildTree と同じ (12-05 オーナー「ウで」= 前の「完成の道を先に打つ・↩ で着く箱探しを省く」段の道はやめた、run F1・E3)。
 * budget ms ごとに画面を返す (覆いと輪を回すため)。live が偽になったら捨てて null
 */
export async function rebuildInSteps(data: PatchData, src: TreeDoc, paint: (d: TreeDoc) => void, live: () => boolean, budget = 150): Promise<TreeDoc | null> {
  clearAutoDone(src); const g = rebuildSteps(data, src);
  for (let last = performance.now(); ;) {
    const r = g.next();
    if (r.done) { if (r.value) autoDone(data, r.value); return r.value; }
    if (performance.now() - last < budget) continue;
    if (r.value) paint(r.value);
    await new Promise((ok) => { const t = setTimeout(ok, 100); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); ok(0); }, 0)); }); // 隠れたタブでも止まらない
    if (!live()) return null;
    last = performance.now();
  }
}
/** 組み直しの本体 (一気に組む rebuildTree と開く時の rebuildInSteps の両方)。途中で返す木は決めの打ち終わった所まで */
function* rebuildSteps(data: PatchData, src0: TreeDoc): Generator<TreeDoc | void, TreeDoc> {
  const src = readEleAny(data, fromEleSlots(src0)); // 前の木の火・冷気・雷の狙いは「いずれかの元素耐性」に読み替えて組む (S-10h ④、スイッチ eleAny)
  const rec = toRecipeV1(src), d = premiseOf(rec, `exiledesk-tree/${TREE_SCHEMA_N}`);
  // 保存の例のアイテム (v2、S-200 ⑦) は開いた木に持たせ、配置の代表に使う (tree-frame)。打ち方の比べ (toRecipeV1) には入れない
  if (src.examples) d.examples = JSON.parse(JSON.stringify(src.examples)) as NonNullable<TreeDoc["examples"]>;
  migrateStart(d);
  dropAnyFlux(data, d); // (S-31k ⑦、スイッチ eleNoFlux) 「いずれか」の本に付いたフラックスは開く時に外す
  holdAnnul(d, true); holdLift(d, true); // 保存の手を置き直す間は、手を置くたびの消去の続きを止める (終わりの見直しで 1 段ずつ足す、end D12 ⑤ オ)
  const picks = new Map((rec.picks ?? []).map((p) => [p.at, p]));
  // スイッチ treeBothNoCopy (recipe E6): 保存に「2 つとも付いた」の札 (鍵 a:、hand C8) が 1 つでもあれば、決めの無いその箱に隣の「1 つだけ付いた」箱の決めを写さない
  const noBoth = [...picks.keys()].some((k) => BOTH_KEY.test(k));
  // 保存の札とその上の札の全部 (子の札を探す時に、決めのある道か見る)
  const onPath = new Set([...picks.keys()].flatMap((k) => k.split("/").map((_, i, a) => a.slice(0, i + 1).join("/"))));
  /** (recipe D2b) ☑ を当たりの箱からしか拾わなかった前の保存: 当たりの箱を作らない手の ☑ を、保存の子の札「狙いが消えた」の付いた狙いの鍵 g: から読み戻す */
  const gotPicked = (data: PatchData, x: TreeDoc, h: Hand, at: string): Aim[] => gotAimsOf(h, [...picks.keys()].flatMap((k) => (k.startsWith(`${at}/lost[`) ? [k.slice(at.length + 6, k.indexOf("]", at.length + 6))] : [])), [...(x.memoAims ?? []), ...aimsOf(data, x)]);
  const used = new Set<string>(), decided: string[] = [], idOf = new Map<string, string>(), backs: Array<[string, string, string]> = [];
  // [箱, 今の札, 保存の札]。側の鍵の無い保存の札 (S-65 より前の木) は、側に分かれた箱の全部に同じ決めを付ける (S-106・S-65「両方の側を受ける」)
  const q: Array<[string, string, string]> = [["start", "s", "s"]];
  /** 箱 → [今の札, 保存の札] (足した箱の札を親から作る、S-21) */
  const placed = new Map<string, [string, string]>();
  function* drain(): Generator<TreeDoc> { while (q.length) {
    yield d;
    const [id, key, at] = q.shift()!; // 上の段から、同じ段は結果の順 (recipe E1。☑ を持つ幹が同じ手の戻りより先に打たれる = E2)
    if (!d.boxes[id]) continue;
    placed.set(id, [key, at]);
    const p = picks.get(at);
    if (!idOf.has(at)) idOf.set(at, id);
    if (p) {
      used.add(at);
      // 消去の続きで自動の手が先に付いた箱 (end D12) は、人の決めを置く前に外す (外さないと完成 / 失敗・↩ が置けなかった)
      if (d.boxes[id]?.autoAnnul && (p.hand || p.done || p.back || p.noAutoBack)) clearHand(d, id);
      if (p.back) backs.push([id, p.back, at]);
      // エッセンスの MOD の ☑ は木の狙いの段にそろえる (保存した ☑ が一般の段だと当たりの箱が落ちた、alignEssenceAims)
      // 前の版の骨の手 (veil 無し) は ☑ があれば発現させる・無ければ未発現のまま (box H7、tree-veil の oldVeil)
      // 狙い無し・ルーン・未発現のままの手は保存の当たりの札を渡さない (当たりの箱を出さない、S-23・S-31e)
      // 前の保存のエッセンスの「ブロックに使う」☑ (S-33b、11-07 撤回) は読んで捨てる: 付いた MOD は外れ = 完成形に無い MOD の当たりの箱は作らない (打った後の箱)
      if (p.ownBack && d.boxes[id]) d.boxes[id]!.ownBack = true; // (S-28n ④) 印は手を置く前に (置いた中の S-51d のまとめが見る)
      if (p.hand) { const { hand: h, aims: a0 } = savedPickOf(data, d, p.hand, p.aims ?? []), pre = p.pre ?? null, aims = a0.length ? a0 : gotPicked(data, d, h, at); applyPick(d, id, h, kindOf(h), aims, pre, onlyOf(data, d, id, h, pre, aims)); }
      const b = d.boxes[id];
      if (b) {
        // 手を置いた時刻は保存の時刻へ戻す (組み直しで打ち直した今の時刻にしない = 開いただけでは「最後に置いた手」が変わらない)
        if (p.touched) b.touched = p.touched; else delete b.touched;
        if (p.redoAt) b.redoAt = p.redoAt; // (S-190d、スイッチ sibOne) 手を替えた時刻の印も保存から戻す (開き直しても替える前の兄弟の手を写さない)
        if ((p.done || p.noAutoBack) && b.autoBack) { b.back = null; delete b.autoBack; delete b.merged; delete b.handBack; }
        if (p.done && !b.hand && !b.back) { b.done = p.done; decided.push(id); }
        if (p.note) b.note = p.note;
        if (p.unwanted) b.unwanted = [...p.unwanted];
        if (p.noAutoBack) b.noAutoBack = true;
      }
    }
    restoreWhittlePre(d, id, at, onPath); // 削減の手前の枠 (S-65c) の決めの札を読めるように、枠を先に作る
    const kids = childKeysOf(d, id, key), exact = new Set(kids.map(([, ck]) => at + ck.slice(key.length)));
    for (const [cid, ck] of kids) q.push([cid, ck, savedKeyOf(at, ck.slice(key.length), onPath, exact, noBoth)]);
  } }
  yield* drain();
  // 前の版で人が選んだ ↩ は付け直す (S-52b の「読めてそのまま回る」)。行き先の札が今の木に無ければ要確認
  const lostBacks: RecipeOrphan[] = [];
  const flushBacks = (): void => { for (const [id, back, at] of backs.splice(0)) {
    const b = d.boxes[id], to = back === "match" || back === "restart" ? back : idOf.get(back);
    if (!b || b.hand || !to || to === id) { lostBacks.push({ at, why: "back", raw: { back } }); continue; }
    b.back = to; b.done = null; delete b.autoBack; delete b.merged;
  } };
  flushBacks();
  /** 足した箱に保存の決めがあれば打ち直す。足した箱の親が札を持たない時は exact を使わない */
  function* replay(added: readonly string[]): Generator<TreeDoc> {
    for (const id of added) {
      const par = d.boxes[id]!.parent!, [key, at] = placed.get(par) ?? ["", ""], kids = childKeysOf(d, par, key), ck = kids.find(([c]) => c === id)?.[1];
      if (ck && placed.has(par)) q.push([id, ck, savedKeyOf(at, ck.slice(key.length), onPath, new Set(kids.map(([, k]) => at + k.slice(key.length))), noBoth)]);
    }
    if (added.length) { yield* drain(); flushBacks(); }
  }
  // 打ち直しの間に足した塞がりの箱 (「打てない」の枝 S-33e2 など、親の手を置いた後に足す) に保存の決めがあれば打ち直す
  yield* replay(Object.keys(d.boxes).filter((id) => d.boxes[id]!.out === "blocked" && !placed.has(id)));
  // 打ち直した削減の手で割れた枠 (S-65c、親の結果に後から足した兄弟の枠) にも保存の決めを写す (前は決めの無い空の箱のままだった。下の段でまた割れるので 4 回まで)
  for (let n = 0; n < 4; n++) { const lv = Object.keys(d.boxes).filter((id) => !!lvPart(d.boxes[id]!.junkKey) && !placed.has(id)); if (!lv.length) break; yield* replay(lv); }
  // ヒネコラのハズレのまとめは保存しないので付け直す (保存の noAutoBack で打ち直しの途中に外れる、S-39)
  for (const id of Object.keys(d.boxes)) foldMisses(d, id);
  /**
   * 同じ手で戻り先へつないだ箱 (handBack、end D3) の下の保存の決めは、戻り先の下の同じ道で決めの無い箱の決めとして読む (end D1、11-10)。
   * 中身が同じなので下の結果の箱も同じ。前は読まれずに捨てられ、手袋 r1 を保存して開き直すと削減の枠「高い」の下の消去の先の決めが消え 86 人が止まった
   */
  function* carryPicks(): Generator<TreeDoc> {
    for (let n = 0; n < 8; n++) {
      let moved = false;
      for (const b of Object.values(d.boxes)) {
        if (!b.handBack || !b.autoBack || !b.back || b.hand) continue;
        const from = placed.get(b.id)?.[1], to = placed.get(b.back)?.[1];
        if (!from || !to) continue;
        for (const x of subtree(d, b.back)) {
          const xb = d.boxes[x], px = placed.get(x);
          if (x === b.back || !xb || !px || picks.has(px[1]) || xb.hand || xb.done || (xb.back && !xb.autoBack) || !px[1].startsWith(`${to}/`)) continue;
          const alt = from + px[1].slice(to.length);
          if (!picks.has(alt) || used.has(alt)) continue;
          q.push([x, px[0], alt]);
          moved = true;
        }
      }
      if (!moved) return;
      yield* drain();
    }
  }
  yield* carryPicks();
  /**
   * スイッチ fracSplit (S-11b): ✦ で固定された狙いの MOD だけが違うので合流しなくなった決めの無い箱に、合流先 (手のある箱・完成 / 失敗の箱) の保存の決めを下ごと写す
   * (11-13 オーナー案 A「分かれた箱には合流先の下の手をそのまま写して自動で組む」、ブラック 97 経由。r/G9O1UdeA の b50 → b20)。写した後は普通の箱
   */
  function* carryFrac(): Generator<TreeDoc> {
    for (let n = 0; n < 8; n++) {
      const j = judgeMemo(data, d), saved = (id: string): string | null => { const at = placed.get(id)?.[1]; return at && picks.has(at) ? at : null; };
      let moved = false;
      for (const b of Object.values(d.boxes)) {
        if (b.out === "start" || b.hand || b.back || b.done || b.split || !placed.has(b.id) || saved(b.id)) continue;
        const t = Object.values(d.boxes).filter((x) => (!!x.hand || !!x.done) && !!saved(x.id) && j.fracOnly(b.id, x.id)).map((x) => x.id).sort(treeOrder(d))[0];
        if (!t) continue;
        q.push([b.id, placed.get(b.id)![0], saved(t)!]);
        moved = true;
      }
      if (!moved) return;
      yield* drain();
    }
  }
  yield* carryFrac();
  mergeIntoDecided(data, d, decided); relinkSameHand(data, d); foldToTrunks(d, () => judgeMemo(data, d)); yield* carryPicks(); linkLeftovers(data, d); mergeIntoBacked(data, d); // 同じ中身は木に 1 箱 (S-51d)
  // ↩ で着く人の結果の箱を足す (S-21)。足した箱に保存の決めがあれば打ち直す
  const added = yield* arrivedSteps(data, d);
  yield* replay(added);
  if (added.length) { relinkSameHand(data, d); foldToTrunks(d, () => judgeMemo(data, d)); linkLeftovers(data, d); mergeIntoBacked(data, d); }
  if (added.length) for (const id of Object.keys(d.boxes)) foldMisses(d, id); // ↩ で着く人の結果の箱もハズレへ (S-39)
  // 人の決めの無い低ティアの箱 (11-28 の自動の箱「<狙い> が低い段で付いた」を含む) は開いた時に消す (S-33g ①)
  dropLowTierBoxes(d);
  // 消去の続き (end D12): つなぎのそろった木で、同じ枠ができた自動の消去を畳み、空いた消去の結果を続ける (手を決める時と同じ)
  // 続けた消去で足した箱に保存の決めがあれば打ち直し、打ち直した人の手と同じ枠になった自動の消去はまた畳む (end D12 ②「保存の決めがある箱は自動の手を外してから置く」・
  // 「後から木に同じ枠の手のある箱ができたら…畳む」)。前は打ち直しの途中は ↩ で止まっていた箱が終わりの見直しで ↩ が外れて消去が続き、足した箱の保存の決めを読まず、
  // その決めと同じ枠の別の枝の自動の消去も畳まずに止まった (11-11 デイリーの提出の木、100 人中 44 人。組んだ画面では人が手を置くたびに整理で畳む)
  // (スイッチ treeNoAnnulAuto、end D12 ⑤) 消去の続きは 1 回に 1 段ずつ、そのたびに保存の決めを置く。☑ のある消去は前に保存した決めが下にある箱だけ続ける (toward)。
  // 足した箱の札は replay で付く。保存の消去の下の続きが道の先で何度も出るので回数は多めに (変わらなくなれば抜ける)
  const toward = (id: string): boolean => { const at = placed.get(id)?.[1]; return !!at && [...picks.keys()].some((k) => k.startsWith(`${at}/`)); };
  for (let n = 0; n < 48; n++) {
    const trimmed = trimAnnul(data, d), before = new Set(Object.keys(d.boxes));
    if (!extendAnnul(data, d, undefined, toward) && !trimmed) break;
    yield* replay(Object.keys(d.boxes).filter((id) => !before.has(id)));
    linkLeftovers(data, d); mergeIntoBacked(data, d);
  }
  // 保存の決めを置き終えたら、☑ の無い消去 (全部消えてよい) の残りの枝を止まる所まで続ける (スイッチ treeNoAnnulAuto。閉じている時は上でもう続いている)
  holdAnnul(d, false);
  if (extendAnnul(data, d)) { linkLeftovers(data, d); mergeIntoBacked(data, d); }
  // (S-51d の見る時、スイッチ foldLate) 消去の続きで足した箱の同じ中身・同じ手の組も幹へまとめる (前は消去の続きの前にだけ見て、ツリー② の 8 段目の品質のエッセンス b42・b43 が 2 箱で残った)。
  // 浅い段への移しは下の liftToShallow の見直しで (holdLift の間は foldToTrunks の中で移さない)
  if (flag("foldLate" as Flag) && foldToTrunks(d, () => judgeMemo(data, d))) { linkLeftovers(data, d); mergeIntoBacked(data, d); }
  // 幹はいつも浅い段 (end D4、スイッチ trunkShallow): 保存の手を全部置き直した後に 1 回 (途中で移すと下の保存の手が行き先を失う)
  // (スイッチ liftReplay、end D4 ⑥) 浅い段へ移した手の下の箱は札が変わる (移し先の道の札)。その札に保存の決めがあれば置き直す。保存した時は幹が浅い段にあったのに、
  // 組み直しの途中は自動の ↩ で深い兄弟に手が付き、浅い箱の下の決めの置き場が無かった (11-21 オーナー r2・r3: 2 回目の消去の後のカオス・完全な高貴が「前の版の決め」で外れた)
  for (let n = 0; n < 4; n++) {
    const keys0 = pathKeysOf(d);
    holdLift(d, false);
    if (!liftToShallow(d, () => judgeMemo(data, d))) break;
    linkLeftovers(data, d); mergeIntoBacked(data, d);
    if (!keys0) break;
    const now = pathKeysOf(d), moved = new Set([...now].filter(([id, k]) => keys0.get(id) !== k).map(([id]) => id));
    const roots = [...moved].filter((id) => !moved.has(d.boxes[id]?.parent ?? "") && placed.has(d.boxes[id]?.parent ?? ""));
    const want = roots.flatMap((id): Array<[string, string, string]> => {
      const par = d.boxes[id]!.parent!, [pk, pat] = placed.get(par)!, ck = childKeysOf(d, par, pk).find(([c]) => c === id)?.[1];
      const sk = ck ? pat + ck.slice(pk.length) : null;
      return sk && [...picks.keys()].some((p) => !used.has(p) && (p === sk || p.startsWith(`${sk}/`))) ? [[id, ck!, sk]] : [];
    });
    if (!want.length) break;
    holdLift(d, true);
    q.push(...want);
    yield* drain(); flushBacks(); linkLeftovers(data, d); mergeIntoBacked(data, d);
  }
  holdLift(d, false);
  // (box G19、スイッチ whittleRefill) 下に置き場の無い保存の決めが残る削減の箱は、手を置く時と同じ数えで欠けた結果の箱を足して置き直す (置いた時の木に戻すだけ)
  for (let n = 0; n < 4; n++) {
    const left = (id: string): boolean => { const at = placed.get(id)?.[1]; return !!at && [...picks.keys()].some((k) => !used.has(k) && k.startsWith(`${at}/`)); };
    const before = new Set(Object.keys(d.boxes)), add = refillWhittleOuts(data, d, left);
    if (!add.length) break;
    // 足した箱も保存の札の組 (低い・同じ…) の枠に割ってから置き直す (親を打ち直した時の restoreWhittlePre と同じ)
    for (const par of new Set(add.map((id) => d.boxes[id]!.parent!))) restoreWhittlePre(d, par, placed.get(par)![1], onPath);
    yield* replay(Object.keys(d.boxes).filter((id) => !before.has(id)));
    for (let m = 0; m < 4; m++) { const lv = Object.keys(d.boxes).filter((id) => !!lvPart(d.boxes[id]!.junkKey) && !placed.has(id)); if (!lv.length) break; yield* replay(lv); }
    linkLeftovers(data, d); mergeIntoBacked(data, d);
  }
  // エッセンス / 合金の箱の下の「打てない」の枝 (S-33e2。決めを打ち直し終えた木で)。足した箱に保存の決めがあれば置き直す
  // (S-33e2 ⑤、11-30 要望 da8a8e92: 前は置き直しの後に足すだけで、開き直すとこの箱に置いた手と下が消えて未設定になった)。置き直した手の下にまた出る時のため 4 回まで
  for (let n = 0; n < 4; n++) {
    const before = new Set(Object.keys(d.boxes));
    const ec = syncEssClash(data, d), lt = dropLowTierBoxes(d, data); // 「<狙い> 低ティア MOD」の箱も同じ (S-33g ⑤、スイッチ lowTierNet)
    if (!ec && !lt) break;
    const add = Object.keys(d.boxes).filter((id) => !before.has(id) && !placed.has(id));
    if (!add.length) break;
    yield* replay(add);
    linkLeftovers(data, d); mergeIntoBacked(data, d);
  }
  fillHeldHi(d); // ヒネコラで持つ削減の「高い」の枠は既定で打たない (S-39 ②b、11-11)
  // (end C5、スイッチ hitJoin) 全部そろった木で、別の道の同じ中身の当たりの箱 (完成の箱も) を木の並びで前へまとめ、空いた ↩ の候補を付け直す (手を決めた時と同じ)
  if (hitJoinOn() && joinHitsByOrder(d, judgeMemo(data, d))) { linkLeftovers(data, d); mergeIntoBacked(data, d); }
  // 決めを打ち直した箱が後の見直しで消えた (同じ手なら戻るで下を畳んだ) 札も要確認
  // 順位の鍵の札は 1 つの箱へまとまったので、使わなかった札は要確認に出さない (S-65b)
  // 決めの無い枠の印 (open) は札の箱が今の木に無くても知らせない (データで付きえなくなった組の枠、S-65c ⑪)
  const gone = [...picks.values()].filter((p) => (!used.has(p.at) || !d.boxes[idOf.get(p.at) ?? ""]) && !p.at.includes(";w:") && !p.open).map((p): RecipeOrphan => ({ at: p.at, why: "gone", raw: p }));
  // 前の一覧の「gone」で札の箱が今の木にある物は持ち越さない (S-107)
  const now = new Set(pathKeysOf(d).values()), carried = (rec.orphans ?? []).filter((o) => o.why !== "gone" || !now.has(o.at));
  const orphans = [...carried, ...lostBacks, ...gone].filter((o) => o.why !== "gone" || !underAutoBack(d, o.at));
  // 札の箱の無い前の版の決め (gone) は木に入れずに外し、数だけ帯に出す。次の保存にも持ち越さない (recipe E10。前は要確認に残し、置き場の無い物がスタートの「!」になった)
  const notGone = orphans.filter((o) => o.why !== "gone"), dropped = orphans.length - notGone.length;
  // 前の版で分かれていた箱がまとまって同じ完成 / 失敗の印が重なった余りは要確認に残さない (数えない・帯にも出さない、recipe E13 スイッチ actLog)
  const keyOf = new Map([...pathKeysOf(d)].map(([id, k]) => [k, id]));
  const unSame = keyOf ? notGone.filter((o) => !sameMarkLeft(d, keyOf, o)) : notGone;
  // 木の途中 (印の箱が手を持つ) の余った印も画面に出さず外し、数だけ控える (要望に添える。11-14 オーナー「未設定と出さないでいいんやない　真のエラーは止まるだし」)
  const kept = keyOf ? unSame.filter((o) => !midLeft(d, keyOf, o)) : unSame;
  if (unSame.length > kept.length) d.midDropped = unSame.length - kept.length;
  if (kept.length) d.orphans = kept;
  if (dropped) d.droppedOld = dropped;
  // 前の形の木 (箱を全部持っている) から開いた時だけ、前に無かった札の箱が分かる
  if (!isRecipeV1(src)) {
    const before = new Set(pathKeysOf(src).values());
    for (const [id, k] of pathKeysOf(d)) if (!before.has(k)) d.boxes[id]!.fresh = true;
  }
  return d;
}

/**
 * 札の無くなった決めの、札の残る一番近い上の箱 (要確認の印を付ける箱、use-tree-check の orphanIssues と同じ辿り) が自動の ↩ を持つか (S-107 ③)。
 * その箱の人は中身の同じ ↩ 先へ行くので下の決めは使われない。前は ↩ 再度挑戦の箱 (2 本目の木の b29) に要確認の赤い「!」が出た (10-29 深夜オーナー「あとここ再挑戦でもどるくせにない判定かも？」)
 */
function underAutoBack(d: TreeDoc, at: string): boolean {
  const idOf = new Map([...pathKeysOf(d)].map(([id, k]) => [k, id]));
  let k = at;
  while (k.includes("/") && !idOf.has(k)) k = k.slice(0, k.lastIndexOf("/"));
  const b = d.boxes[idOf.get(k) ?? ""];
  return k !== at && !!b && !b.hand && !!b.back && !!b.autoBack;
}
/**
 * 同じ手なら戻る (end D3) を、組み直しの終わりに全部そろった木で見直す (end D3)。組み直しの途中は木が半分で見本が違い、✦ だけ残った箱が
 * 同じ手 (左の高貴) のスタートへ戻らず、スタートの下と同じ箱が並んだ (木 oWkFcwYX の b8 → b12・b13)。戻した箱の下の決めは要確認へ (S-107)
 */
function relinkSameHand(data: PatchData, d: TreeDoc): void {
  for (let n = 0; n < 16; n++) {
    const j = judgeMemo(data, d);
    // 見る順は木の並びの後ろから (end D1、11-10 オーナー「ツリーでの枠内では変数はなくていいよな」): 同じ中身・同じ手の 2 箱は後ろの方を畳み、前の方が残る。
    // 前は箱を作った順で先に見た方を畳むので、どちらが残るかが開き方で変わりえた
    const order = treeOrder(d);
    const hit = Object.values(d.boxes).sort((x, y) => order(y.id, x.id)).map((b) => (b.hand && b.out !== "start" && !b.split ? ([b.id, sameHandByContent(d, b.id, b.hand, j)] as const) : null)).find((x) => !!x?.[1]);
    if (!hit) return;
    const [id, to] = hit, b = d.boxes[id]!, h = b.hand!, auto = !!b.autoAnnul;
    // 下の人の決めは戻り先の同じ道へ移す (end D1、前は消えて手袋 r1 を保存して開き直すと 86 人が止まった)
    if (to) graftDecided(d, id, to);
    clearHand(d, id);
    // 全部消えてよい消去の結果の箱も中身ごとに分かれているので、ほかの箱と同じくその箱へ (hand D16。前は「形の合う箱へ」= 一人ずつ止まる所へ)
    setBack(d, id, to);
    b.autoBack = true;
    if (!auto) b.handBack = { ...h }; // 自動の消去は控えにしない (tree-judge-link の foldInto と同じ)
  }
}

/**
 * 子の箱の保存の札 (S-106 の古いレシピの読み方): ぴったり合う札 → 削減の順位の鍵の無い札 (S-65b より前) → 側の鍵の無い札 (S-65 より前、側に分かれた箱の全部へ) →
 * 結果の種類が「打った後」と「外れ」で替わった札 (今の決まりで同じ結果の種類が替わった箱、当たりの MOD と側は同じ。兄弟がぴったり合う札は取らない)。
 * 無ければぴったりの札 (決めの無い新しい箱)
 */
/** 「2 つとも付いた」の当たりの箱の鍵 (a:、hand C8) が札にある */
const BOTH_KEY = /\[(?:[^\]]*;)?a:/;
/** 札の末尾の鍵の名前 (`;u:`・`;w:` などの 1 字) で、from にあって to に無い物 */
const tagsOf = (t: string): Set<string> => new Set([...t.matchAll(/[;[]([a-z]):/g)].map((m) => m[1]!));
const strippedTags = (from: string, to: string): string[] => { const t = tagsOf(to); return [...tagsOf(from)].filter((x) => !t.has(x)); };
/** 保存の札のどこかにその鍵があるか (保存が今の形でその鍵を書いている。保存ごとに 1 回数える) */
const tagMemo = new WeakMap<ReadonlySet<string>, Set<string>>();
function knownTag(onPath: ReadonlySet<string>, x: string): boolean {
  let s = tagMemo.get(onPath);
  if (!s) { s = new Set([...onPath].flatMap((k) => [...tagsOf(k)])); tagMemo.set(onPath, s); }
  return s.has(x);
}
function savedKeyOf(at: string, tail: string, onPath: ReadonlySet<string>, exact: ReadonlySet<string>, noBoth = false): string {
  const bare = (t: string): string => t.replace(/\[[^\]]*\](~\d+)?$/, "");
  const swap = (t: string): string | null => (/^\/junk/.test(t) ? t.replace(/^\/junk/, "/any") : /^\/any/.test(t) ? t.replace(/^\/any/, "/junk") : null);
  // 狙いの札の無い当たり (打てない見本で 1 通りと読めなかったエッセンス) の決めも、今の「打った後」の箱の決めとして読む 
  const swapHit = (t: string): string | null => (t === "/any" ? "/hit" : null);
  // 削減の順位の鍵 (`;w:`、S-65b より前の保存には無い) を外した札 = 順位で分かれた箱の全部へ (側の鍵の無い札と同じ読み方)
  // 狙いが付いた の鍵 (`;g:`、S-27d より前の保存には無い) も外して同じ読み方 (付いた / 付かないで分かれた狙いが消えたの箱の全部へ)
  // 消えた残したい MOD の鍵 (`;d:`、11-11 より前の保存には無い) も外して同じ読み方 (消えた MOD で分かれた狙いが消えたの箱の全部へ)
  const unrank = (t: string): string => t.replace(/;w:[^\]]*\]/, "]").replace(/;[gxufd]:[^\];]*/g, "");
  // 乱数のフラクチャーの外れの枝の種類 (`|crafted`、S-41 で側だけにした前の保存) = 同じ側の箱 (`|normal`) の決めとして読む (スイッチ fracSide)
  const recraft = (t: string): string => t.replace(/\|normal\]/, "|crafted]");
  // 配置で組むと、道で当てた狙いが消えた形は「狙いが消えた」(前の打ち直しの見本では「外れ」の札で保存された物がある。鍵の中身 = 消えた MOD が同じ)。S-200
  const lostJunk = (t: string): string | null => (/^\/lost\[/.test(t) ? t.replace(/^\/lost/, "/junk") : /^\/junk\[/.test(t) ? t.replace(/^\/junk/, "/lost") : null);
  const sw = swap(tail), lj = lostJunk(tail);
  // 削減の手前の枠 (S-65c) の鍵 `l:` は開く時に今のデータで作り直す (11-10 オーナー「たとえ古いレシピ途中で保存してる奴でも聞くようにしてよ」→ 表の ②「3つともおｋ」):
  // 枠の鍵の無い前の保存の札は割れた枠の全部へ、保存に無い組の枠は保存のある兄弟の枠 (低い → 同じ → 高い の順の最初) の決めを写す
  const unlv = (t: string): string => t.replace(/;l:(lo|eq|hi)\]/, "]").replace(/\[l:(lo|eq|hi)\]/, "");
  const lvSibs = /l:(lo|eq|hi)\]/.test(tail) ? (["lo", "eq", "hi"] as const).map((c) => at + tail.replace(/l:(lo|eq|hi)\]/, `l:${c}]`)) : [];
  // 未発現が入れ替わって消えた当たり (鍵 e:u、11-11 から分けた形 S-27d (ア)) は前の保存に無い形なので、鍵の無い札 (見本 = 外れが消えた形の決め) を写さない
  const newVeil = /[[;]e:[^\];]*\bu\b/.test(tail);
  const tries = [at + tail, at + recraft(tail), at + unrank(tail), at + unlv(tail), at + unlv(unrank(tail)), newVeil || (noBoth && BOTH_KEY.test(tail)) ? "\0" : at + bare(tail), ...(sw ? [at + sw, at + unrank(sw), at + bare(sw)] : []), ...(swapHit(bare(tail)) ? [at + swapHit(bare(tail))!] : []), ...(lj ? [at + lj] : []), ...lvSibs, ...(/;g:/.test(tail) ? [at + tail.replace(/;g:[^\];]*/g, "")] : [])]; // g: だけ外した札 (essenceGot より前の保存の、当たりの箱の無いエッセンス / 合金の「狙いが消えた」の下の決め)
  // (recipe E6) 鍵を外した札 (unrank) が今の兄弟の札 (exact) と同じで、外した鍵を保存がもう知っている (保存のどこかの札にその鍵がある = 今の形の保存) なら取らない。
  // 取ると、決めの無い箱 (手を消した・控えを捨てた) が兄弟の決めを拾い、開き直すと前の道が戻った (オーナー 11-23 r/5g98EcH4 の b34 を替えた後、側の鍵 u: を外して兄弟のカオス)
  const sibOfNew = (k: string): boolean => exact.has(k) && k !== at + tail && strippedTags(tail, k.slice(at.length)).every((x) => knownTag(onPath, x));
  const hit = tries.find((k, i) => onPath.has(k) && (i < 6 || !exact.has(k) || lvSibs.includes(k)) && !((i === 2 || i === 4) && sibOfNew(k)));
  if (hit) return hit;
  // (スイッチ swapSide、box E7) 入れ替える手の当たりの側の鍵 (`[e:j;s:0|0]`) の無い前の保存の札 `[e:j]` は、側で分かれた箱の全部へ (側の鍵の無い前の札と同じ読み方)
  const ssb = swapSideBare(tail);
  if (ssb && onPath.has(at + ssb) && !exact.has(at + ssb)) return at + ssb;
  // (スイッチ clashHit、hand G8) 打てない道の当たり・打った後の ek: (残る / 消えた) の無い前の保存の札は、分かれた箱の両方へ (側の鍵・付き方の鍵の読み方も同じ順で)
  const chb = clashHitOn() ? clashHitBare(tail) : null;
  if (chb) { const t = [chb, unrank(chb), unlv(chb), bare(chb)].map((x) => at + x).find((k) => onPath.has(k) && !exact.has(k)); if (t) return t; }
  // (スイッチ sureGone、hand C2) 餌を消す手の前の「狙いが消えた」の札は、今の当たり (付いた狙い g:) / 外れの箱の決めとして読む
  const bait = baitSavedKey(at, tail, onPath, exact);
  if (bait) return bait;
  // (スイッチ oddCarry) 偶然付いた狙いの鍵 (`o:`、hand C6) は組み直しで付く段がずれる (消去の続きの 1 段目 / 2 段目)。道の全部の段から o: を外して同じ札の決めとして読む
  // (11-18 オーナー eEn6Yd8f「直してからだすで」: 版が変わって組み直すと、2 段目の o: の箱の下に置いた偉大な高貴・骨・フラクチャー・消去が付かずに消えた)
  {
    const unodd = (k: string): string => k.replace(/;o:[^\];]*/g, "").replace(/\[o:[^\];]*;?/g, "[").replace(/\[\]/g, "");
    // o: の無い兄弟と同じ札になってもよい (中身は兄弟と同じ形 + 付いた狙い。兄弟の下に決めが無ければ o: の箱の決めとして読むだけ)
    const want = unodd(at + tail), odd = [...onPath].find((k) => k !== at + tail && unodd(k) === want);
    if (odd) return odd;  }
  // 消去の結果の中身の鍵 (`c:<プレ>|<サフィ>~<中身の印>`) は、枠の比べが変わると印だけ変わる (11-04 に品質を枠へ入れた、S-60b)。側の数の同じ札の決めとして読む
  const gone = /^(.*\[c:[^~\]]*)~[0-9a-z]+(\](?:~\d+)?)$/.exec(tail);
  const loose = gone ? [...onPath].find((k) => k.startsWith(at + gone[1] + "~") && k.endsWith(gone[2]!) && !exact.has(k)) : undefined;
  if (loose) return loose;
  // 消去の結果の札は 11-04 からほかの手と同じ側の増減の鍵 (`s:<プレ>|<サフィ>`、hand D16 の中身の鍵は撤回)。前の保存の `c:` (消した後の数) は、
  // 兄弟の組で親の数をそろえて読む (親の数 = c − 増減が一番多く合う物)
  const side = /^\/(junkGone|lost)\[s:(-?\d+)\|(-?\d+)/.exec(tail);
  if (side) {
    const nums = (k: string): [number, number] | null => { const m = /\[c:(\d+)\.[^|]*\|(\d+)\./.exec(k); return m ? [Number(m[1]), Number(m[2])] : null; };
    const olds = [...onPath].filter((k) => k.startsWith(`${at}/${side[1]}[c:`) && !k.slice(at.length + 1).includes("/"));
    const deltas = [...exact].flatMap((k) => { const m = new RegExp(`^${at.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}/${side[1]}\\[s:(-?\\d+)\\|(-?\\d+)`).exec(k); return m ? [[Number(m[1]), Number(m[2])] as const] : []; });
    const votes = new Map<string, number>();
    for (const o of olds) { const c = nums(o); if (c) for (const [dp, ds] of deltas) { const k = `${c[0] - dp}|${c[1] - ds}`; votes.set(k, (votes.get(k) ?? 0) + 1); } }
    const parent = [...votes].sort((x, y) => y[1] - x[1])[0]?.[0].split("|").map(Number);
    const want = parent ? `${parent[0]! + Number(side[2])}|${parent[1]! + Number(side[3])}` : null;
    const old = want ? olds.find((o) => { const c = nums(o); return !!c && `${c[0]}|${c[1]}` === want; }) : undefined;
    if (old) return old;
  }
  // 順位で分けていた前の保存 (`;w:` 付きの札) は、まとまった箱の決めとして読む。一番浅い順位の札を使う (S-65b)
  const heads = [at + tail.replace(/\](~\d+)?$/, ";w:"), `${at + bare(tail)}[w:`]; // 側の鍵の無い前の保存 (`[w:1]`) は側で分かれた箱の全部へ
  return [...onPath].filter((k) => heads.some((h) => k.startsWith(h))).sort()[0] ?? at + tail;
}

/**
 * 完成 / 失敗を付けた箱へ、同じ段・同じ中身で決めの無い箱をまとめ直す (S-66 のまとめ先は作った順より人の決めが先、S-105)。
 * 組み直しは上の段から作るので、前の木で人が決めた箱より先に同じ中身の箱ができ、そちらがまとめ先になって決めの無い箱に人が流れた
 * (10-29 共有の木 GFFzxueM: 前は 3 箱が「失敗」の箱にまとまっていたのに、組み直すと決めの無い箱へまとまって止まり 0 → 32)。そこを指していた ↩ も付け替える
 */
function mergeIntoDecided(data: PatchData, d: TreeDoc, decided: readonly string[]): void {
  const j = judgeMemo(data, d), depth = (id: string): number => { let n = 0; for (let b = d.boxes[id]; b?.parent; b = d.boxes[b.parent]) n++; return n; };
  for (const x of decided) {
    for (const l of Object.values(d.boxes)) {
      if (l.id === x || l.hand || l.done || l.split || l.noAutoBack || offByParent(d, l.id, j) || (l.back && !l.autoBack) || !OPEN.has(l.out) || depth(l.id) !== depth(x) || !j.fitsBox(l.id, x) || !j.playsAt(l.id, x)) continue; // 打てるかは手の窓と同じ 1 本 (S-60f、11-17)
      for (const o of Object.values(d.boxes)) if (o.autoBack && o.back === l.id) o.back = x;
      l.back = x; l.autoBack = true; l.merged = true;
    }
  }
}
const OPEN: ReadonlySet<string> = new Set(["junk", "any", "junkGone", "lost"]);
/**
 * 組み直しの最後に、決めも ↩ も無い外れの道の箱を、同じ段・同じ中身で人の ↩ を持つ箱へまとめる (S-105、その箱の ↩ の先へ行く)。
 * 組んだ時はハズレ整理で先にまとめてから人が ↩ を付けるが、まとめは保存しない (S-104)。組み直しは手を打つたびに同じ枠探しで ↩ が先に付き、
 * まとめ先 (↩ の無い箱だけ、tree-merge-open) が無くなって「未設定」が残った (11-05 8 MOD ワンドの共有 URL、b31)
 */
function mergeIntoBacked(data: PatchData, d: TreeDoc): void {
  const j = judgeMemo(data, d), depth = (id: string): number => { let n = 0; for (let b = d.boxes[id]; b?.parent; b = d.boxes[b.parent]) n++; return n; };
  const rank = (k: string | undefined): string => k?.split(";").filter((s) => s.startsWith("w:") || s.startsWith("l:")).join(";") ?? "";
  for (const l of Object.values(d.boxes)) {
    if (!junkPath(l) || l.hand || l.back || l.done || l.split || l.noAutoBack || offByParent(d, l.id, j)) continue; // × を継いだ箱はつながない (sim-rules-end D9)
    // まとめ先は木の並びで前の箱 (打ち直しの順で番号が振り直されても、削減の枠の並びが変わっても同じ、end D1 の treeOrder)
    const to = Object.values(d.boxes)
      .filter((x) => x.id !== l.id && OPEN.has(x.out) && !x.hand && !x.done && !x.split && !!x.back && !x.autoBack && depth(x.id) === depth(l.id) && rank(x.junkKey) === rank(l.junkKey) && j.fitsBox(l.id, x.id))
      .sort((x, y) => treeOrder(d)(x.id, y.id))[0];
    if (to) { l.back = to.id; l.autoBack = true; l.merged = true; }
  }
}
/**
 * 組み直した後も決めも ↩ も無い箱は、自動の ↩ (S-50e の箱どうし、autoTarget) の候補がある時だけそこへ自動の ↩ (S-107 ②)。
 * 候補が無い箱は未設定のまま (11-17、run E4: 開く時の別の基準 = 中身の鍵が入る手の箱を探してつなぐ後ろの道はやめた。
 * そこはカタリストを挟んだ上の箱 (S-51d)・完成への道の上の段 (S-50g)・打てるか (S-60f) を見ず、打ち直しの輪を作った、係 g の #2・#3)
 */
function linkLeftovers(data: PatchData, d: TreeDoc): void {
  const j = judgeMemo(data, d);
  for (const b of Object.values(d.boxes)) {
    if (b.out === "start" || b.hand || b.back || b.done || b.split || b.noAutoBack || offByParent(d, b.id, j)) continue; // 外れの道も (11-06、tree-judge-link の linkByContent と同じ)
    const same = autoTarget(d, b.id, j);
    if (same) { b.back = same; b.autoBack = true; }
  }
}
