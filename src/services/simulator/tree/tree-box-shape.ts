/**
 * tree-box-shape.ts — 箱の形を 1 つに (10-28 オーナー OK の対策 1、スイッチ boxShape)。
 * 形 = 狙いの組 (held、道の当たりの札 = tree-shape の heldSets) + 体 (body: 外れの側・種類・数、✦ の側、レアリティ)。
 * 今の箱の判定 (tree-judge の judgeMemo) が使うのは bodyOf だけ。前の世代の形の鍵の判定 (tree-shape の linkSameShape・matchBox) と、それだけが使った
 * bodyFixed・backBody・heldOfKey は 11-07 に、猿の口だけが使った別の作りの形 (boxShape・sameShape と boxBody・bodyMemo・sameBody・bodyKinds・heldOn・heldMiss) は
 * 11-22 に消した (猿の口は画面の判定 judgeOf の contents・fitsBox だけを通す = R-30)
 */
import { aimHits, craftedKindOf, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { sampleOf } from "./tree-sample";
import { aimedMiss, isMissMod, type MissAims } from "./tree-miss";
import type { TreeDoc } from "./tree-model";
import { sureFracDoc } from "./tree-sure-frac";
import { modKindOf } from "./tree-mod-kind";

/**
 * アイテムの体の鍵 (狙いの組以外の形)。
 * 側ごとに完成の狙いに無い MOD を 普通.クラフト (エッセンス).冒涜の発現済み.未発現 で数え (✦ は数えない)、✦ は側ごとに 狙いの ✦ / 外れの ✦ の数 (どの MOD かは見ない。
 * 10-28 オーナー「プレ 3 MOD どれがフラクチャーでも同一と扱う、サフィも同様、ただしプレとサフィは明確に別」)、最後にレアリティ。
 * 例 `1.0.0.1|0.0.0.0|✦g1j0.g0j0|rare`。スイッチ boxShape が閉じている間は前の外れの鍵 (`n.c.x|n.c.x`、10-27 夕 goalShape)
 */
export function bodyOf(data: PatchData, d: TreeDoc, it: StageItem, aims?: MissAims): string {
  // aims = その箱 (その人) が ☑ で持っている狙い (と ☑ の置き石、hand F13) = 当たりに数える札。外れは外れの式 1 本 (tree-miss の isMissMod)。
  // 持っていない完成形の MOD は外れに数える (☑ の無い狙いは外れ、S-22・S-82。数えないと、カオスの外れの見本のうち完成形の MOD を引いた見本だけ体が変わり
  // mixed になって、同じ形の箱へつながらなかった、10-28 夜オーナー「一緒のMODがふくすうあるけど認識されない」)。渡さなければ完成形の狙い全部
  const all = aimedMiss(data, d), miss = aims ?? all;
  const side = (ms: readonly StageMod[]): string => {
    let n = 0, c = 0, x = 0, u = 0;
    for (const m of ms) { if (m.fractured || !isMissMod(m, miss, it)) continue; if (m.unrevealed) u++; else if (m.desecrated) x++; else if (m.crafted || craftedKindOf(data, m)) c++; else n++; }
    return `${n}.${c}.${x}.${u}`;
  };
  // ✦ は完成形の狙い全部で見る (☑ は見ない、前から)。
  // ✦ の印の無い木 (乱数のフラクチャー) は、狙いの ✦ を数でなく「どの狙いが固定されているか」(modId の組) で見る = 固定された MOD が違う人は同じ箱にまとめない
  // (S-11b、11-13 オーナー「イだろうねフラクチャー枠違うわけだし」。r/G9O1UdeA の b50 → b20)。
  // ✦ を置いた確定フラクチャーの木 (sureFracDoc) は数だけ = どの ✦ が固まっても同じ箱 (S-43a、オーナー 11-23「イ」= ブリーチリング 9 段目の 3 つ)
  const split = !sureFracDoc(d);
  const gIds = (f: readonly StageMod[]): string => [...new Set(f.flatMap((m) => all.targets.filter((t) => aimHits(m, t, all.opts)).map((t) => t.modId)))].sort().join("+");
  const fr = (ms: readonly StageMod[]): string => { const f = ms.filter((m) => m.fractured); const gf = f.filter((m) => !isMissMod(m, all, it)), g = gf.length; return `g${g && split ? `[${gIds(gf)}]` : g}j${f.length - g}`; };
  return `${side(it.prefixes)}|${side(it.suffixes)}|✦${fr(it.prefixes)}.${fr(it.suffixes)}|${it.rarity}`;
}
/** 中身の鍵の ✦ の「どの狙いが固定か」(g[modId+modId]、スイッチ fracSplit) を数に戻す = 固定された MOD の違いだけを見ない鍵 (S-11b の写し) */
export const fracCountKey = (k: string): string => k.replace(/g\[([^\]]*)\]/g, (_, s: string) => `g${s.split("+").length}`);
/** 箱 id で消えた名前の印の MOD が合金か (親の見本より合金の MOD が減り、エッセンスの MOD は減っていない。箱の題「合金の MOD が消えた」、S-65b2) */
export function goneAlloyAt(data: PatchData, d: TreeDoc, id: string): boolean {
  const p = d.boxes[id]?.parent;
  if (!p || !d.boxes[p]) return false;
  const count = (it: StageItem): { alloy: number; essence: number } => {
    const k = [...it.prefixes, ...it.suffixes].map((m) => craftedKindOf(data, m));
    return { alloy: k.filter((x) => x === "alloy").length, essence: k.filter((x) => x === "essence").length };
  };
  const a = count(sampleOf(data, d, p, 1).item), b = count(sampleOf(data, d, id, 1).item);
  return b.alloy < a.alloy && b.essence >= a.essence;
}
/**
 * (S-65b2・S-33n9、洗いの K9) 箱 id で消えたネームドが、エッセンス / 合金で付いた物でない (置き石・足した狙い・☑ して残した同じ系統など) 時の、その MOD (親の見本にあってこの箱の見本に無い物)。
 * 箱の題「<名前> が消えた」に使う。エッセンス / 合金の MOD も消えていれば [] (題は「エッセンスの MOD が消えた」/「合金の MOD が消えた」のまま)
 */
export function goneNamedPlainAt(data: PatchData, d: TreeDoc, id: string): StageMod[] {
  const p = d.boxes[id]?.parent;
  if (!p || !d.boxes[p]) return [];
  const before = sampleOf(data, d, p, 1).item, after = sampleOf(data, d, id, 1).item, has = new Set([...after.prefixes, ...after.suffixes].map((m) => m.modId));
  const gone = [...before.prefixes, ...before.suffixes].filter((m) => !m.fractured && !m.unrevealed && !has.has(m.modId));
  if (gone.some((m) => craftedKindOf(data, m))) return [];
  return gone.filter((m) => modKindOf(data, d, m, before, p).kind === "named");
}
