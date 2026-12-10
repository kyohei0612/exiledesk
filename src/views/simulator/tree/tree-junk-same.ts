/**
 * tree-junk-same.ts — 「同じ外れは 1 回で」(S-190d、スイッチ junkSameHand。オーナー 11-15「ハズレMODのハズレの仕方の設定がだるい…多すぎてめんどい」→ 案 A)。
 * 同じ外れ = 同じ手 (sameHand) の結果の、同じ種類の箱 (外れ / 外れが消えた / 狙いが消えた / 打った後。プレ・サフィの側は見ない) で、まだ手・↩・完成 / 失敗の無い物。
 * 同じ中身の箱は手を置けば自動でつながる (S-50e) ので、ここが拾うのは中身が側などで少し違う箱 (例: 消去の後の「外れが消えた」プレ / サフィ)。
 * 兄弟枠 (11-16 の名前): 手の無い箱に初めて手を置いたその時に、今ある・まだ決めていない同じ外れの箱へ 1 回だけ同じ手 (と「失敗」の印) を入れる
 * (1 つの組み替えなので 1 つ戻すで丸ごと戻る。☑ は 11-15 にやめた)。つながりは残さない: 後で手を替える・消す・置き直すのはその箱だけ。
 * 手を消した箱 (sameOff) は兄弟枠に入れず、写す元にもしない
 */
import type { PatchData } from "../../../services/craft-stage/engine";
import { clearHand, sameHand, subtree, type Aim, type Hand, type HandKind, type TreeBox, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { handPickOf } from "../../../services/simulator/tree/tree-recipe-v1";
import { handBlockAt } from "../../../services/simulator/tree/tree-copy-block";
import { fitsAt } from "./tree-copy-fit";
import { craftStage } from "../../../state/craft-stage";
import { applyPick, holdLinks, kindOf, onlyOf } from "./tree-hand-plan";
import { autoDoneDue } from "./tree-hand-done";
import { effectOf } from "../../../services/simulator/tree/tree-hands";
import { lvPart } from "../../../services/simulator/tree/tree-whittle";
import { mateKeys, nextSig } from "../../../services/simulator/tree/tree-mates"; import { frameOfDoc } from "../../../services/simulator/tree/tree-frame"; import { mateNextSig } from "./tree-mate-next";
import { routeSet } from "../../../services/simulator/tree/tree-ideal-first";
import { flag } from "../../../web/release-flags";

/** 同じ外れに数える結果の種類 (当たり・完成への道・塞がった箱は入れない) */
const KINDS = new Set(["junk", "junkGone", "lost", "any"]);
/** フラクチャーで固定された箱 (フラクチャーの手の当たり = 「〜が固定された」)。兄弟枠に入れる (S-190d、11-16 オーナー「フラクチャー後の消去も兄弟判定になってない」→「おｋ」) */
const fracHit = (d: TreeDoc, id: string): boolean => { const b = d.boxes[id]; const h = b?.parent ? d.boxes[b.parent]?.hand : null; return !!b && b.out === "hit" && !!h && effectOf(h.currency) === "fracture"; };
/** 兄弟枠に入る・写す元になれる箱 = 手・↩・完成 / 失敗が無く、人が手を消した箱 (sameOff) でもない (11-16 オーナー「自動で置いたやつを編集したり消したりするときはその枠だけで良さそうやね」) */
const open = (d: TreeDoc, id: string): boolean => { const b = d.boxes[id]; return !!b && (KINDS.has(b.out) || fracHit(d, id) || b.out === "hit") && !b.hand && !b.back && !b.done && !b.sameOff && !lvFrame(b); };
/** 削減の手前の枠 (S-65c、鍵 l:) は兄弟枠に入れない = 写す先にも写す元にもしない (run E14、スイッチ whittleNoSame。11-18 オーナー「あと同じと高いは未設定でおｋよデフォ」) */
const lvFrame = (b: TreeBox): boolean => !!lvPart(b.junkKey);

/** id の箱と同じ外れの種類のほかの箱 (決めの有無は見ない、木の並びの順)。同じ手の親の同じ種類の結果。フラクチャーで固定された箱どうしは固定された狙いも同じ物だけ */
export function frameMates(d: TreeDoc, id: string): TreeBox[] {
  // 重ねる兄弟と同じ鍵 (tree-mates の mateKeys、段は問わない・当たりも入れる) で組む
  const data = craftStage.data.value, keys = data ? mateKeys(data, d) : null, k = keys?.get(id) ?? null; // 鍵は 1 回で全部 (箱ごとに作ると 1 手 8 秒)
  return k === null ? [] : Object.values(d.boxes).filter((o) => o.id !== id && keys!.get(o.id) === k);
}

/**
 * 替え直す兄弟 (S-190d ④。11-25 オーナー「途中で手を替えたら下の木・兄弟の写し・同じ枠の関係は全部リセット」→ 案の「おｋ」):
 * 元の箱 id で手を決め直す (☑ の付け直しも) 前に呼ぶ。兄弟枠で、替える前の元の箱と同じ手 (触媒の高貴の前の手・☑ の狙いまで) を持つ箱は、人が置いた物も含めて全部
 * (手を消した印・自動の消去・↩・完成 / 失敗は除く)。違う手を人が選んだ兄弟はそのまま。替え直すと兄弟の下の手も消える (数は redoGoneOf)
 */
export function redoMatesOf(d: TreeDoc, id: string): string[] {
  const b = d.boxes[id];
  // (11-25 オーナー「理想手で変えたら兄弟リセットはあたりまえよね」「理想手だけそのルールにしたら多分上手くいくはず」)
  // 理想手の道の箱で替えた時 = 手のある兄弟を全部 (個別に替えた兄弟も) 新しい手に置き直し、兄弟の木も消す。道の外の兄弟で替えた時 = その箱だけ (替え直す兄弟なし)
  // (run E9、スイッチ mateAsk、オーナー 12-08) 理想手の道の外の箱でも替え直す兄弟を出す (替えるかは画面の窓 tree-mate-ask で聞く)
  if (!b?.hand || b.sameOff || (!flag("mateAsk") && !routeSet(d)?.has(id))) return [];
  return frameMates(d, id).filter((o) => (!!o.hand || !!o.sameOff) && !o.autoAnnul && !o.back && !o.done).map((o) => o.id);
}
/** 替え直す兄弟の下で消える人の手の数 (兄弟の箱そのものは数えない。棚の「替えると下の n 箱が消える」の行・確かめの窓に足す) */
export function redoGoneOf(d: TreeDoc, id: string): { mates: number; hands: number } {
  const ids = redoMatesOf(d, id);
  const hands = new Set(ids.flatMap((m) => subtree(d, m).filter((x) => x !== m && !!d.boxes[x]?.hand && !d.boxes[x]?.autoAnnul)));
  return { mates: ids.length, hands: hands.size };
}
/** (S-190d) 手を替えた箱に時刻の印 (下に後からできた箱へ、替える前の兄弟枠の手を写さない)。呼ぶ側の edit の中で */
export const markRedo = (d: TreeDoc, ids: readonly string[], t: number): void => { for (const id of ids) { const b = d.boxes[id]; if (b) b.redoAt = t; } };
/** 箱の上の道 (自分も) で一番新しい手を替えた時刻 (無ければ 0) */
const redoAbove = (d: TreeDoc, id: string): number => { let t = 0; for (let b: TreeBox | undefined = d.boxes[id], n = 0; b && n < 400; b = b.parent ? d.boxes[b.parent] : undefined, n++) t = Math.max(t, b.redoAt ?? 0); return t; };

/** id の箱と同じ外れの、まだ決めていないほかの箱 (木の並びの順)。id が決め済み・外れでなければ空 */
export function sameJunkOf(d: TreeDoc, id: string): string[] {
  if (!open(d, id)) return [];
  return frameMates(d, id).filter((o) => open(d, o.id)).map((o) => o.id);
}

/** その箱でこの手を打てるか = 手の窓・棚の灰色・箱の印と同じ 1 本の判定 (tree-copy-block の handBlockAt。見本が作れない箱は写さない)。打てない手は写さない (S-190d ①・③) */
const playable = (data: PatchData, d: TreeDoc, id: string, h: Hand, pre: string | null): boolean => !handBlockAt(data, d, id, h, pre);

/** 写す手を比べる鍵 (手・触媒の高貴の前・☑ の狙い) */
const pickKey = (p: { hand: Hand; pre: string | null; aims: Aim[] }): string => `${p.pre ?? ""}|${p.aims.map((a) => `${a.modId}/${a.tier}`).sort().join(",")}`;

/**
 * 後からできた箱にも兄弟枠の手を写す (S-190d ③、スイッチ sameLater)。before = この組み替えの前にあった箱。
 * 新しくできた決めていない外れの箱ごとに、兄弟枠で手を持つ箱 (手を消した印・消去の続きの自動の手は見ない) の手が全部同じならその手を置く。
 * 写した手でまた新しくできた箱にも続けて写す。何か写したら true (呼ぶ側の edit の中で、整理の前に呼ぶ)
 */
export function fillLaterSame(data: PatchData, d: TreeDoc, before: ReadonlySet<string>): boolean {
  const tried = new Set<string>();
  let any = false;
  for (let round = 0; round < 50; round++) {
    let put = 0;
    for (const id of Object.keys(d.boxes)) {
      if (before.has(id) || tried.has(id) || !open(d, id)) continue;
      tried.add(id);
      // 上の道で手を替えた箱の下なら、替えた時より前に置かれた兄弟の手は写す元にしない (S-190d、11-25 オーナー「同じ枠の関係は全部リセット」)
      const r = redoAbove(d, id);
      const from = frameMates(d, id).filter((o) => o.hand && !o.sameOff && !o.autoAnnul && (!r || (o.touched ?? 0) >= r));
      const picks = from.map((o) => handPickOf(d, o)!);
      if (!picks.length) continue;
      const p = picks[0]!;
      if (picks.some((q) => !sameHand(q.hand, p.hand) || pickKey(q) !== pickKey(p))) continue; // 兄弟どうしで手が違う = 写さず空のまま
      if (autoDoneDue(data, d, id)) continue; // 人の完成がある木で完成形を満たす箱は自動の完成が先 (S-54 ③。写しは決めの無い箱にだけ、12-02 F10)
      if (!playable(data, d, id, p.hand, p.pre) || !fitsAt(data, d, from[0]!.id, id, p.hand, p.aims)) continue; // 設定が写す先で意味を持たない手も写さない
      if (nextOn()) { if (copyToMates(data, d, from[0]!.id, [id], p.hand, kindOf(p.hand), p.aims, p.pre, "later").length) put++; continue; }
      holdLinks(() => applyPick(d, id, p.hand, kindOf(p.hand), p.aims, p.pre, onlyOf(data, d, id, p.hand, p.pre, p.aims)));
      put++;
    }
    if (!put) break;
    any = true;
  }
  return any;
}

/**
 * (S-28h ④、スイッチ foldFracChaos、11-20 オーナー「1A」) 左の枠へ重ねて畳んだ兄弟の同じ場所の箱 (ids = foldMirrors) にも、替えた手を置く。
 * 手があっても置き替える。打てない・設定が意味を持たない箱へは写さない (その枠は流れが違うので重なりから出る)。呼ぶ側の edit の中で、元の箱 src に置いた後
 */
export function pickFoldMirrors(data: PatchData, d: TreeDoc, src: string, ids: readonly string[], h: Hand, kind: HandKind, aims: Aim[], pre: string | null): void {
  if (nextOn()) { copyToMates(data, d, src, ids, h, kind, aims, pre, "mirror"); return; }
  for (const id of ids) {
    if (!d.boxes[id] || d.boxes[id]!.done || !playable(data, d, id, h, pre) || !fitsAt(data, d, src, id, h, aims)) continue;
    // (view D11b、スイッチ mirrorSameKeep、要望 dd08c85d「10段目なぜか消える全部」) 同じ手 (sameHand) を持つ畳んだ兄弟は替えが無いので置き直さない。
    // 前は置き直して見えない兄弟の下の木 (手の窓の確かめの窓は今の箱の下しか数えない) が黙って消えた
    const cur = d.boxes[id]!.hand;
    if (cur && flag("mirrorSameKeep") && sameHand(cur, h)) continue;
    holdLinks(() => applyPick(d, id, h, kind, aims, pre, onlyOf(data, d, id, h, pre, aims)));
  }
}

/**
 * (S-190d) 理想手の道の箱で手を替えた時、兄弟 ids は前の手・下の木・印 (手を消した印も) を持たない新しい木として生まれ直し、新しい手を写す
 * (11-25 オーナー「理想手だけ変えると兄弟にも毎回新しいツリーとして生まれ変わるから写されるでいいかな」)。打てない・設定が意味を持たない兄弟は手の無い枠に戻す。呼ぶ側の edit の中で、src に置いた後
 */
export function rebornMates(data: PatchData, d: TreeDoc, src: string, ids: readonly string[], h: Hand, kind: HandKind, aims: Aim[], pre: string | null): void {
  if (nextOn()) { copyToMates(data, d, src, ids, h, kind, aims, pre, "reborn"); return; }
  for (const id of ids) {
    const b = d.boxes[id];
    if (!b || b.done) continue;
    clearHand(d, id); delete b.sameOff; delete b.touched; delete b.redoAt;
    if (!playable(data, d, id, h, pre) || !fitsAt(data, d, src, id, h, aims)) continue;
    holdLinks(() => applyPick(d, id, h, kind, aims, pre, onlyOf(data, d, id, h, pre, aims)));
  }
}

/** 決めた手を同じ外れのほかの箱にも置く (呼ぶ側の edit の中で、元の箱 src に置いた後)。間に自動でつながった箱・設定が意味を持たない箱 (fitsAt) は飛ばす */
export function pickSameJunk(data: PatchData, d: TreeDoc, src: string, ids: string[], h: Hand, kind: HandKind, aims: Aim[], pre: string | null): void {
  if (nextOn()) { copyToMates(data, d, src, ids, h, kind, aims, pre, "fresh"); return; }
  for (const id of ids) {
    if (!open(d, id) || !playable(data, d, id, h, pre) || !fitsAt(data, d, src, id, h, aims)) continue;
    holdLinks(() => applyPick(d, id, h, kind, aims, pre, onlyOf(data, d, id, h, pre, aims)));
  }
}
/** 決め直しの兄弟へ新しい手を置く (生まれ直し rebornMates) */
export const putRedo = (data: PatchData, d: TreeDoc, src: string, ids: readonly string[], h: Hand, kind: HandKind, aims: Aim[], pre: string | null): void =>
  rebornMates(data, d, src, ids, h, kind, aims, pre);

/** (run E6、スイッチ sibNext) 兄弟の決まりを「次の箱がそろうか」で見る (オーナー 12-08「兄弟設定の新ルール」) */
export const nextOn = (): boolean => flag("sibNext");
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
/** 手を置いた箱 (触媒の高貴の前のカタリスト pre があれば、その品質の手の結果の箱に本の手が付く = applyPick の at) */
const handAt = (d: TreeDoc, id: string, pre: string | null): string => (pre ? d.boxes[id]?.outs[0] ?? id : id);
/**
 * (run E6、スイッチ sibNext) 兄弟へ手を写す 1 本の口 (前の 4 つ = 初めて置いた E6・後からできた箱 E12・生まれ直し E9・畳んだ兄弟の同じ場所 view D11 は、みなここを呼ぶ)。
 * 兄弟ごとに木の写しの上で同じ手を裏で打ち、次の箱の札 (nextSig、物差し。割合は比べない) が元の箱 src とそろう時だけ本の木へ置いて「写しの手」の印 (copied) を付ける。
 * そろわない・打てない時: 写しの手 (copied) はその箱だけ戻して未設定にする (重ねは描く時に D9 の比べで出る)。人の手は戻さず残す (オーナー 12-08 決め 2・3)。
 * how: fresh / later = 手の無い箱へ、mirror = 畳んだ兄弟の同じ場所 (手があっても替える)、reborn = 理想手の道の決め直し (手のある兄弟を作り直す)。写した箱を返す
 */
export function copyToMates(data: PatchData, d: TreeDoc, src: string, ids: readonly string[], h: Hand, kind: HandKind, aims: Aim[], pre: string | null, how: "fresh" | "later" | "mirror" | "reborn"): string[] {
  // 見本は木の代表を頭で 1 回 (兄弟の箱の代表と元の箱の子)。兄弟ごとには子だけ作る (tree-mate-next、オーナー 12-08「また全写してる。5箱くらいやろ見るの」)
  const base = frameOfDoc(data, d).frames, want = nextSig(data, d, handAt(d, src, pre)), put: string[] = [];
  for (const id of ids) {
    const b = d.boxes[id];
    if (!b || b.done || id === src) continue;
    if ((how === "fresh" || how === "later") && !open(d, id)) continue;
    // (view D11b) 同じ手を持つ畳んだ兄弟は替えが無いので置き直さない
    if (how === "mirror" && b.hand && flag("mirrorSameKeep") && sameHand(b.hand, h)) continue;
    const fresh = (x: TreeDoc): void => { if (how === "reborn") { clearHand(x, id); const c = x.boxes[id]!; delete c.sameOff; delete c.touched; delete c.redoAt; } };
    let same = false;
    if (playable(data, d, id, h, pre) && fitsAt(data, d, src, id, h, aims)) {
      // 兄弟の代表が無い (作れない見本) 時だけ木を写して置いてみる
      const heavy = (): string => { const t = clone(d); fresh(t); holdLinks(() => applyPick(t, id, h, kind, aims, pre, onlyOf(data, t, id, h, pre, aims))); return nextSig(data, t, handAt(t, id, pre)); };
      const sig = mateNextSig(data, d, base, id, h, kind, aims, pre);
      same = (sig ?? heavy()) === want;
    }
    if (same) {
      fresh(d);
      holdLinks(() => applyPick(d, id, h, kind, aims, pre, onlyOf(data, d, id, h, pre, aims)));
      if (d.boxes[id]) d.boxes[id]!.copied = true;
      put.push(id);
    } else if (how === "reborn" && flag("mateAsk")) fresh(d); // (run E9、スイッチ mateAsk) 決め直しで「はい」の時は、そろわない兄弟も人の手ごと前の手と下の木を消して未設定に (古い狙いの箱を残さない、オーナー 12-08)
    else if (b.hand && b.copied) clearHand(d, id); // 写しの手だけ戻して未設定に (人の手は残す)
  }
  return put;
}
