/**
 * tree-goal-flux.ts — 完成形に耐性フラックスの適用を置く (S-31k 案 A、スイッチ goalFlux、要望 r/Arxl3TMg)。
 * オーナー 11-26「ルーンのとこに耐性フラックス置いてつけた瞬間変換してあげるか」「A」「そこはおｋ　あとはフラックスを付けて完成させる旨をＭＯＤ決めるところで実装出来たら終わり」。
 * 完成形の札は狙いの耐性をそのフラックスで変えた形 (変え方はエンジンの applyCurrency = E-73・E-73a、段は表どおり)。MOD 一覧・手の窓の狙いは変える前のまま (memoAims は替えない)。
 * 完成の判定はフラックスを打った後: 箱の品に、狙いの MOD でまだそのフラックスで変わる物があれば完成にしない (打てるかの見方は S-31h の fluxBlock と同じ = 狙いの MOD だけの品にエンジンで打てるか)
 */
import { aimHits, anyEleIds, applyCurrency, mulberry32, tierIndexOf, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { tierRankOf } from "../../craft-stage/tier-rank";
import { placeMods } from "../sim-engine";
import { flag, type Flag } from "../../../web/release-flags";
import type { Aim, TreeDoc } from "./tree-model";
import { fluxBlock } from "./tree-flux";
import { isMissMod, missAims } from "./tree-miss";

/** 選べる耐性のフラックス (棚の「フラックス」の節と同じ 4 つ。変え方はエンジン) */
export const GOAL_FLUX_KEYS = ["flux_fire", "flux_cold", "flux_lightning", "flux_chaos"] as const;

/** 完成形に置いた耐性フラックス (スイッチ goalFlux が閉じている間・置いていない木は null) */
export const goalFluxOf = (doc: TreeDoc): string | null => (flag("goalFlux") && doc.goalFlux && (GOAL_FLUX_KEYS as readonly string[]).includes(doc.goalFlux) ? doc.goalFlux : null);

/** 品にフラックスを打った形 (エンジンの applyCurrency)。打てなければ null。pairs = 変わった MOD の前と後 */
export function fluxed(data: PatchData, item: StageItem, key: string): { item: StageItem; pairs: Array<{ from: StageMod; to: StageMod }> } | null {
  const r = applyCurrency(data, item, key, mulberry32(1));
  return r.applied && r.converted?.mods.length ? { item: r.item, pairs: r.converted.mods } : null;
}

const keysMemo = new Map<string, string[]>();
/**
 * その MOD (その段) を変える耐性フラックス (S-31k ①、スイッチ fluxBtn = MOD を決めるページの行の「フラックス」)。
 * その MOD だけの品をベースに付けてエンジンで打った形から (変わる物が無いフラックスは入れない。耐性でない MOD は空)
 */
export function fluxKeysOf(data: PatchData, base: string, itemLevel: number, modId: string, tier: number): string[] {
  const memo = `${base}|${itemLevel}|${modId}|${tier}`;
  const hit = keysMemo.get(memo);
  if (hit) return hit;
  let out: string[] = [];
  try {
    const one = placeMods(data, base, itemLevel, [{ modId, tier }], mulberry32(1));
    if (!one.left.length) out = GOAL_FLUX_KEYS.filter((k) => !!fluxed(data, one.item, k));
  } catch { /* 付けられない MOD は変える物も無い */ }
  if (keysMemo.size > 2000) keysMemo.clear();
  keysMemo.set(memo, out);
  return out;
}

/**
 * 「いずれかの元素耐性」の段を変える耐性フラックス (火・冷気・雷のどれで付いても、そのどれかを変える物 = 火炎・冷却・雷撃・虚無の 4 つ)。
 * 先頭の元素 (仮の火) だけで引くと火炎が出なかった (11-26 オーナー「仮で置く処理やめて？いずれか耐性で処理してくれ」)
 */
export function fluxKeysOfAny(data: PatchData, base: string, itemLevel: number, modId: string, tier: number): string[] {
  const got = new Set(anyEleIds(data, modId).flatMap((id) => fluxKeysOf(data, base, itemLevel, id, tier)));
  return GOAL_FLUX_KEYS.filter((k) => got.has(k));
}

const aimMemo = new Map<string, Aim[]>();
/**
 * フラックスで変えた完成形の狙い (変わらない狙いは入れない)。1 つずつ狙いだけの品に付けてエンジンで打った形から (段は表どおり)。
 * フラックスで変わった MOD が完成形の段に届くかを見るのに使う (S-31h ⑤ の「低ティア」にしない)
 */
export function goalFluxAims(data: PatchData, doc: TreeDoc): Aim[] {
  const key = goalFluxOf(doc);
  if (!key) return [];
  const aims = doc.memoAims ?? [];
  const memo = `${doc.base}|${doc.itemLevel}|${key}|${aims.map((a) => `${a.modId}#${a.tier}`).join(",")}`;
  const hit = aimMemo.get(memo);
  if (hit) return hit;
  const out: Aim[] = [];
  for (const a of aims) {
    if (a.fractured) continue; // フラクチャーした MOD は変わらない (E-22a)
    // 「いずれか」は火・冷気・雷のどれでも (スイッチ fluxBtn): 借りた元素 (仮の火) がフラックスの元素と同じ時 (火炎) も、変わる元素で変えた形を狙いに
    const ids = a.anyEle && flag("fluxBtn" as Flag) ? anyEleIds(data, a.modId) : [a.modId];
    for (const id of ids) {
      try {
        const one = placeMods(data, doc.base, doc.itemLevel, [{ modId: id, tier: a.tier }], mulberry32(1));
        const c = one.left.length ? null : fluxed(data, one.item, key)?.pairs[0]; // 狙い 1 つだけの品なので変わるのはその狙いの MOD
        if (c) { out.push({ modId: c.to.modId, tier: tierRankOf(data, c.to.modId, c.to.tierIndex) }); break; }
      } catch { /* 付けられない狙いは変えた形も無い */ }
    }
  }
  if (aimMemo.size > 200) aimMemo.clear();
  aimMemo.set(memo, out);
  return out;
}

/** フラックスで変わった MOD が完成形のフラックスで変えた狙いに段以上で当たるか (= 狙いどおりに変わった、カードは名前のまま) */
export function goalFluxed(data: PatchData, doc: TreeDoc, m: StageMod, item: StageItem): boolean {
  const ok = goalFluxAims(data, doc);
  return ok.length > 0 && !isMissMod(m, missAims(data, ok), item);
}

/**
 * 完成の判定の前: 品が完成形 (フラックスで変えた形) にまだ合っていないか (完成にしない、S-31k ③)。
 * スイッチ fluxBtn: フラックスで変えた狙いが全部、品の別々の MOD に段以上で付いていれば合っている = いつでも完成 (フラックスを最後に打つ形に縛らない。
 * 道の中で打った後に付いた耐性は変えなくてよい。11-26 オーナー「シミュはどんな手でも完成できるでしょいつでも」)。
 * スイッチの外は前の形 = 品にまだそのフラックスで変わる狙いの MOD があれば打つ前
 */
export function fluxPending(data: PatchData, doc: TreeDoc, item: StageItem | null | undefined): boolean {
  const key = goalFluxOf(doc);
  if (!key || !item) return false;
  if (!flag("fluxBtn" as Flag)) return fluxBlock(data, doc, item, key) == null;
  const mods = [...item.prefixes, ...item.suffixes], used = new Set<StageMod>();
  return !goalFluxAims(data, doc).every((a) => {
    const t = { modId: a.modId, minTierIndex: tierIndexOf(data, a.modId, a.tier) };
    const m = mods.find((x) => !used.has(x) && aimHits(x, t));
    if (m) used.add(m);
    return !!m;
  });
}
