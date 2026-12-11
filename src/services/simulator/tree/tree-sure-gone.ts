/**
 * tree-sure-gone.ts — 消える MOD が打つ前に 1 つに決まる手 (削減・抹消・消去と左右のお告げ) で、確定で消える餌 (sim-rules-hand C2、スイッチ sureGone)。
 * オーナー 12-06 (r/d-e9e07f0b55)「単純に狙いMODを削減で今回確定なんだから狙いMODがその手の札で付いた箱用意して理想手全部完成後にハズレMDOだせば済む話じゃないの」:
 * 完成の MOD に無い MOD (前のエッセンスの品質など) が必ず消える手は、その消えを狙いが消えたにしない (☑ の狙いが付いた人は当たり、ほかは外れ)。
 * 前は餌が前の手の ☑ のまま狙いに数えられ、子が全部「狙いが消えた」になって外れまで理想手の道に入り、手の札は「狙い無し」と出た。
 * 消える候補はエンジンの previewUse (打つ処理と同じ planSpec・removalOf。お告げの側・削減・光のお告げもエンジンが決める。箱のカード view C1 と同じ口) を読むだけ
 */
import { previewUse, sameAimTarget, type PatchData, type StageItem } from "../../craft-stage/engine";
import { flag } from "../../../web/release-flags";
import { effectOf, engineOmens } from "./tree-hands";
import type { Aim, Hand, TreeDoc } from "./tree-model";

const NONE: ReadonlySet<string> = new Set();
export const sureGoneOn = (): boolean => flag("sureGone");
/** 打つ前の品ごとの答え (同じ品に同じ手を何度も数える = 回す・洗い出し) */
const memo = new WeakMap<StageItem, Map<string, ReadonlySet<string>>>();

/**
 * 手 h を品 before に打つと必ず消える MOD のうち、完成の MOD (doc.memoAims) に無い物の modId。
 * 消す手 (消去) と消して付ける手 (カオス) で、エンジンの見積もり (previewUse の change) の候補が 1 つだけの時だけ確定。お告げを掛けていない手はエンジンが見積もらないので数えない
 */
export function sureGoneBait(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, before: StageItem): ReadonlySet<string> {
  if (!h || !sureGoneOn()) return NONE;
  const e = effectOf(h.currency);
  if (e !== "swap" && e !== "remove") return NONE;
  const om = engineOmens(h), k = `${h.currency}|${om.join("+")}`;
  let m = memo.get(before);
  if (!m) memo.set(before, (m = new Map()));
  let gone = m.get(k);
  if (!gone) {
    let ids: readonly string[] = [];
    try { ids = previewUse(data, before, h.currency, om)?.change ?? []; } catch { ids = []; }
    gone = ids.length === 1 ? new Set(ids) : NONE;
    m.set(k, gone);
  }
  if (!gone.size) return NONE;
  const goal = new Set((doc.memoAims ?? []).map((a) => a.modId));
  const bait = [...gone].filter((id) => !goal.has(id));
  return bait.length ? new Set(bait) : NONE;
}

/**
 * 組み直しの保存の札の読み替え (recipe の古い札): sureGone の前に保存した木では、餌を消す手の子が「狙いが消えた」(d: 消えた餌、g: 付いた狙い) の札で保存されている。
 * 今の当たりの箱 `/hit:<名前>#<段>` には同じ親の「狙いが消えた」で g: にその名前のある札を、今の外れの箱 `/junk[…]` には g: の無い「狙いが消えた」が 1 つだけの時その札を読む
 * (読まないと、前に置いた手・完成が外れ、オーナーの木 7723c80d の完成 12 人が 0 になった)。兄弟が今の札で取っている札 (exact) は取らない
 */
export function baitSavedKey(at: string, tail: string, onPath: ReadonlySet<string>, exact: ReadonlySet<string>): string | undefined {
  if (!sureGoneOn()) return undefined;
  // 札の MOD 名は「Amulets/…」の / を含むので、子の札は「/lost[…]」の 1 つで終わる物 (鍵の中に ] は無い)
  const lost = [...onPath].filter((k) => k.startsWith(at) && /^\/lost\[[^\]]*;?d:[^\]]*\]$/.test(k.slice(at.length)) && !exact.has(k));
  const hit = /^\/hit:([^#[\]]+)#\d+$/.exec(tail);
  if (hit) return lost.find((k) => k.slice(at.length).replace(/^\/lost\[|\]$/g, "").split(";").some((p) => p.startsWith("g:") && p.slice(2).split(",").includes(hit[1]!)));
  if (!/^\/junk\[/.test(tail)) return undefined;
  const bare = lost.filter((k) => !/[[;]g:/.test(k));
  return bare.length === 1 ? bare[0] : undefined;
}

/** 数える札から確定で消える餌を外す (餌が無ければ同じ物)。札が餌と同じ MOD かはエンジンの sameAimTarget (段は見ない) が決める */
export const withoutBait = <T extends Pick<Aim, "modId">>(data: PatchData, aims: readonly T[], bait: ReadonlySet<string>): readonly T[] =>
  bait.size ? aims.filter((a) => ![...bait].some((id) => sameAimTarget(data, { modId: a.modId, minTierIndex: 0 }, { modId: id, minTierIndex: 0 }))) : aims;
/** ☑ の印の組から餌を外す (印は modId か「いずれか」の札。餌が無ければ同じ物) */
export const markedWithoutBait = <T extends ReadonlySet<string> | null | undefined>(am: T, bait: ReadonlySet<string>): T | Set<string> => (am && bait.size ? new Set([...am].filter((id) => !bait.has(id))) : am);
