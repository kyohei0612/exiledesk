/**
 * tree-low-tier.ts — 狙いが低いティアで付いた人 (S-33g、スイッチ lowTierBox)。11-16 オーナー「低ティアの枠はどうすっかね。もう排除するか…全部予期せぬMODに入れちゃっておk。
 * その回どうせ回しなおすんでしょ？」(ブラック 122 経由) = 木に「<狙い> 低ティア MOD」の箱は作らない。回した時に ☑ した手の後の品が狙い A の系統を段の足りない形で
 * 持つ人 (同じ系統は 1 つなので以後 A は付かない) は、そこで「予期せぬ狙い MOD」の止まり (S-33g ②) になり、やり直し (goalRetry) に入る。
 * 判定は外れの式 (tree-miss の isMissMod = エンジンの aimHits、段の番号) と系統 (E-11a) だけ。前に作った低ティアの箱 (鍵 lt:<modId>) の名前・見分けは残す (前の木を開いた時)
 */
import { familiesOf, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { tr } from "../../../i18n/lang";
import { boxAims, sameHand, type Aim, type OutKind, type TreeBox, type TreeDoc } from "./tree-model";
import { isMissMod, missAims } from "./tree-miss";
import { aimFams } from "./tree-junk-frame";
import { effectOf } from "./tree-hands";
import { eleCopyOf } from "./tree-ele-mark";
import { flag, type Flag } from "../../../web/release-flags";

/** 低ティアの箱の鍵の頭 (後ろは狙いの modId。前に作った箱だけ) */
export const LOW_TIER = "lt:";
export const lowTierKey = (a: Pick<Aim, "modId">): string => `${LOW_TIER}${a.modId}`;
/** 鍵が低ティアの箱なら狙いの modId */
export const lowTierModOf = (k: string | undefined): string | null => (k?.startsWith(LOW_TIER) ? k.slice(LOW_TIER.length) : null);
/** 低ティアの箱か (「打てない」の枝 S-33e2 と同じ種類 blocked で、鍵だけ違う。前に作った箱) */
export const isLowTierBox = (b: Pick<TreeBox, "out" | "junkKey"> | undefined): boolean => b?.out === "blocked" && !!lowTierModOf(b.junkKey);

/** 品 item が狙い a の系統を段の足りない形で持つか (a に当たる MOD は持たない)。未発現は見ない */
export function holdsLowTier(data: PatchData, item: StageItem, a: Aim): boolean {
  const fams = new Set(aimFams(data, a));
  if (!fams.size) return false;
  const x = missAims(data, [a]), mods = [...item.prefixes, ...item.suffixes].filter((m) => !m.unrevealed);
  if (mods.some((m) => !isMissMod(m, x, item))) return false;
  return mods.some((m) => { const md = data.mods.get(m.modId); return !!md && familiesOf(md).some((f) => fams.has(f)); });
}

/**
 * (S-33g ⑤、スイッチ lowTierNet、12-03 オーナー「…ハズレMODの状態で狙いMODを決めると低ティアが出現します。本来その場合の箱も出現するべき」要望 8ae7e05d)
 * 前の手で低い段で付いた狙いを持ったまま、その狙いを ☑ した付け足す手に着いて止まる人 (lowTierStopOf) の行き先に、その手の下の「<狙い> 低ティア MOD」の未設定の箱 (鍵 lt:<modId>)。
 * 箱を出す決めは tree-low-tier-net、そろえるのは views の tree-low-tier-sync。表 release-flags-list.ts はデザイン部の持ち場なので名前だけ渡す
 */
export const lowTierNetOn = (): boolean => flag("lowTierNet" as Flag);
/** 人が手を置く低ティアの箱 (スイッチ lowTierNet の下。自動の ↩ を付けない・中身の比べで外れの箱へ移さない = 「打てない」の箱 S-33e2 と同じ扱い) */
export const isLowTierNet = (b: Pick<TreeBox, "out" | "junkKey"> | undefined): boolean => lowTierNetOn() && isLowTierBox(b);
/** 箱 b の手の下の、狙い mod の低ティアの箱 (無ければ undefined) */
export const lowTierNetOf = (doc: TreeDoc, b: TreeBox, mod: string): string | undefined => b.outs.find((o) => isLowTierBox(doc.boxes[o]) && doc.boxes[o]!.junkKey === lowTierKey({ modId: mod }));

/**
 * (スイッチ lowTierNet、S-33g G12b) 同じ手の下で 1 枚に重なる低ティアの箱 (自分を含む、親の結果の並び順)。手の無い物どうし・同じ手の物どうし。
 * 表の 1 枚の名前に着きうる狙いを全部並べる (12-03 オーナー「まぁ確かに1枠でよさそうだもんなその予測不可の処理」、案 A)。スイッチを切った時は自分だけ
 */
export function lowTierMates(doc: TreeDoc, b: TreeBox): TreeBox[] {
  const p = b.parent ? doc.boxes[b.parent] : undefined;
  if (!lowTierNetOn() || !p || !isLowTierBox(b)) return [b];
  const same = (c: TreeBox): boolean => (!c.hand && !b.hand) || (!!c.hand && !!b.hand && sameHand(c.hand, b.hand));
  return p.outs.map((o) => doc.boxes[o]).filter((c): c is TreeBox => !!c && isLowTierBox(c) && same(c));
}

/** 低ティアの箱 lt に重なる狙いのうち、品 item の MOD m が同じ MOD の段の足りない形で当たる物 (段を問わない札 99 には当たり、狙いの段には当たらない。未発現は見ない) */
function lowTierAimFor(data: PatchData, doc: TreeDoc, lt: TreeBox, m: StageMod, item: StageItem | null | undefined): Aim | undefined {
  if (m.unrevealed) return undefined;
  return lowTierMates(doc, lt).map((x) => lowTierAimOf(doc, x, true)).find((x): x is Aim => !!x && !isMissMod(m, missAims(data, [{ ...x, tier: 99 }]), item) && isMissMod(m, missAims(data, [x]), item));
}
/** 箱 id から上へ辿って最初の低ティアの箱 (自分を含む。スイッチ lowTierNet の下だけ) */
function lowTierNetAbove(doc: TreeDoc, id: string | undefined): TreeBox | undefined {
  if (!id || !lowTierNetOn()) return undefined;
  for (let b = doc.boxes[id], n = 0; b && n < 200; b = doc.boxes[b.parent ?? ""], n++) if (isLowTierBox(b)) return b;
  return undefined;
}
/**
 * (スイッチ lowTierNet、S-33g ⑨、12-03 オーナー「ネームドにしないと同じ枠にいっちゃうよね？そいつだけの処理で決めてあげた方が良さそうだね最後まで」)
 * 箱 at (低ティアの箱かその下) の品 item の MOD m が低ティアの MOD (重なる狙いの系統を段の足りない形で持つ) ならその狙い = ネームド (tree-mod-kind の why "lowTier")
 */
export const lowTierHeldAim = (data: PatchData, doc: TreeDoc, m: StageMod, item: StageItem | null | undefined, at: string | undefined): Aim | undefined => {
  const lt = lowTierNetAbove(doc, at);
  return lt ? lowTierAimFor(data, doc, lt, m, item) : undefined;
};
const LK = (p: string): boolean => p === "lk:0" || p === "lk:1";
/**
 * (S-33g ⑨) 低ティアの道の箱 b の手の結果の鍵 `lk:1` (低ティアの MOD が残る) / `lk:0` (消えた = 「低ティア MOD が消えた」の箱)。外れの箱へまとめない。
 * 打つ前に持たない人・道の外は undefined。「打てない」の道の ek: (tree-ess-clash の clashStayKey) と同じ使い方 (両方並ぶ時だけ残す)
 */
export function lowTierStayKey(data: PatchData, doc: TreeDoc, b: TreeBox, before: StageItem, after: StageItem): string | undefined {
  const lt = lowTierNetAbove(doc, b.id);
  if (!lt) return undefined;
  const has = (it: StageItem): boolean => [...it.prefixes, ...it.suffixes].some((m) => !!lowTierAimFor(data, doc, lt, m, it));
  return has(before) ? (has(after) ? "lk:1" : "lk:0") : undefined;
}
/** 鍵に lowTierStayKey の部品があるか */
export const lowTierStayOf = (k: string | undefined): boolean => !!k && k.split(";").some(LK);
/** 鍵が「低ティア MOD が消えた」(lk:0) か (箱の題) */
export const lowTierGoneOf = (k: string | undefined): boolean => !!k && k.split(";").includes("lk:0");
/** 鍵から lowTierStayKey の部品を外す (無くなれば undefined) */
export const withoutLowTierStay = (k: string | undefined): string | undefined => (k ? k.split(";").filter((p) => !LK(p)).join(";") || undefined : undefined);

/** 「いずれかの元素耐性」(S-10h) の狙い、またはデイリーの写しの札 (S-10h2 ⑧、見分けは外れの式 tree-miss と同じ eleCopyOf) か = 低い段を見ない */
const anyEleAim = (doc: TreeDoc, x: Aim): boolean => !!x.anyEle || !!eleCopyOf(doc.memoAims ?? [], x);

/** 箱 b の手で ☑ した狙いのうち低い段を見る物 (「いずれか」・写しの札を除く。止まりの lowTierStopOf と同じ) */
export const lowTierPicked = (doc: TreeDoc, b: TreeBox): Aim[] => pickedOf(doc, b).filter((x) => !anyEleAim(doc, x));

/** 箱 b の手の当たりの箱の狙い (☑) */
const pickedOf = (doc: TreeDoc, b: TreeBox): Aim[] => b.outs.flatMap((id) => { const c = doc.boxes[id]; return c?.out === "hit" ? boxAims(c) : []; });

/** 前に作った低ティアの箱 b の狙い (鍵 lt:<modId> と同じ modId の完成形の狙い。withParent の時は親の手の当たりの箱の狙いを先に見る = 箱の名前) */
export function lowTierAimOf(doc: TreeDoc, b: (Pick<TreeBox, "out" | "junkKey"> & { parent?: string | null }) | undefined, withParent = false): Aim | undefined {
  if (!b || !isLowTierBox(b)) return undefined;
  const p = withParent && b.parent ? doc.boxes[b.parent] : undefined;
  return [...(p ? pickedOf(doc, p) : []), ...(doc.memoAims ?? [])].find((x) => lowTierKey(x) === b.junkKey);
}

/**
 * 箱 b の手 (結果 oc、手の後の品 after) で ☑ した狙いが低いティアで付いた人の止まり (スイッチ lowTierBox。無ければ null)。
 * 当たり・狙いが消えた・塞がったの人はそのまま。エッセンス / 合金の手は S-33e2 の「打てない」の枝 (無い時は S-33e ⑧) が受け、「いずれかの元素耐性」(S-10h、デイリーの写しの札 S-10h2 ⑧ も) は 1 元素の低い段で
 * ほかの元素が塞がらないので見ない
 */
export function lowTierStopOf(data: PatchData, doc: TreeDoc, b: TreeBox, oc: { out: OutKind }, after: StageItem, before?: StageItem, okLow?: ReadonlySet<string>): { why: string; /** 低いティアで付いた狙いの MOD (止まりの窓、スイッチ stopWin) */ mod: string } | null {
  // 消して付け直す手 (カオスなど、effect swap) は低い段の A を消して ☑ の段で付け直せるので止めず、エンジンの 1 手の結果どおり流す (S-33g ①、11-30 オーナー「カオスオーブの仕組み上ハズレティアをリロールできる」)
  if (!b.hand || effectOf(b.hand.currency) === "essence" || effectOf(b.hand.currency) === "swap" || oc.out === "hit" || oc.out === "lost" || oc.out === "blocked") return null;
  // (スイッチ lowTierJunk) この手で低い段が付いた人 (打つ前は持っていない) は止めず外れ MOD と同じ扱い = 結果の箱へ。止めるのは前の手で付いていた人だけ (11-16 オーナー「低ティアの扱いってそもそも1つ前に出た時云々じゃないの？」)
  // A を ☑ した手で付いた低い段 (okLow、lowTierOk) は前から持っていても止めない (外れの箱が ↩ で同じカオスへ戻った人、S-33g ①)
  const junkNow = !!before;
  const a = pickedOf(doc, b).find((x) => !anyEleAim(doc, x) && holdsLowTier(data, after, x) && !(junkNow && (!holdsLowTier(data, before!, x) || !!okLow?.has(lowTierKey(x)))));
  if (!a) return null;
  return { mod: a.modId, why: junkNow
    ? tr("前の手 (この狙いを ☑ していない手) で狙いの MOD が低いティアで付いていた (以後この狙いは付かない。予期せぬ狙い MOD)", "The target mod was already added at a low tier by an earlier craft that didn't check it (it can no longer be added; unexpected target mod)")
    : tr("☑ した狙いの MOD が低いティアで付いた (以後この狙いは付かない。予期せぬ狙い MOD)", "The checked target mod was added at a low tier (it can no longer be added; unexpected target mod)") };
}
/**
 * (スイッチ lowTierJunk、S-33g ①) 人ごとの「A を ☑ した手で付いた低い段の狙い」(鍵 lowTierKey) を、手の後の品で更新する。
 * その手が ☑ した狙いで、打つ前は持たず後で低い段を持つ物を足し、低い段を持たなくなった物は外す
 */
export function lowTierOk(data: PatchData, doc: TreeDoc, b: TreeBox, before: StageItem, after: StageItem, ok: ReadonlySet<string>): ReadonlySet<string> {
  const goal = new Map((doc.memoAims ?? []).map((g) => [lowTierKey(g), g] as const));
  const next = new Set([...ok].filter((m) => { const g = goal.get(m); return !!g && holdsLowTier(data, after, g); }));
  for (const x of pickedOf(doc, b)) if (!anyEleAim(doc, x) && holdsLowTier(data, after, x) && !holdsLowTier(data, before, x)) next.add(lowTierKey(x));
  return next.size || ok.size ? next : ok;
}
