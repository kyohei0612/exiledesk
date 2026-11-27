/**
 * use-flux-pick.ts — 「付ける ⌄」の小窓のフラックスの選択肢 (S-31k ①、スイッチ fluxBtn)。
 * オーナー 11-26「ちゃう付ける押した時の選択肢にフラックスを追加」。耐性フラックスで変わる MOD の段だけ、付け方の下にその MOD を変えるフラックスを並べる
 * (変わるかはエンジンで打った形 = tree-goal-flux の fluxKeysOf)。選ぶとその段を狙いに付けて (付いていれば付け方はそのまま) 完成形のフラックス (TreeDoc.goalFlux、1 つだけ) にする。
 * 使うのは段の行の TreeAttachPick と「いずれかの元素耐性」の行の TreeEleAnyPick
 */
import { computed, type ComputedRef } from "vue";
import { tr } from "../../../i18n/lang";
import { aimKey, type Aim } from "../../../services/simulator/tree/tree-model";
import { craftStage as s } from "../../../state/craft-stage";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { flag } from "../../../web/release-flags";
import { eleNoFluxOn, fluxKeysOf, fluxKeysOfAny, fluxOnlyOn, goalFluxOf, markFlux } from "../../../services/simulator/tree/tree-goal-flux";
import { attachIn, wayOfAim } from "./tree-attach";
import { useTree } from "./use-tree";
import type { useEleFold } from "./use-ele-fold";
import { simOp } from "../../../web/track";

export interface FluxPickSrc {
  modId: () => string | undefined;
  tier: () => number;
  /** この MOD の今の狙い (段は別でもよい) */
  aim: () => Aim | undefined;
  /** 狙いに足せない訳 (tree-goal-cap) */
  block: () => string | null;
  /** 「いずれかの元素耐性」の行の時: 付けるのは ef.setWay (modId は先頭の元素 = 完成形に置く MOD) */
  ef?: ReturnType<typeof useEleFold>;
}

export function useFluxPick(src: FluxPickSrc): {
  keys: ComputedRef<string[]>; chosen: ComputedRef<string | null>; here: ComputedRef<string | null>; blockNow: ComputedRef<string | null>;
  nameOf: (k: string) => string; choose: (k: string) => string | null; off: () => void;
} {
  const t = useTree();
  /** この段を変えるフラックス (スイッチ goalFlux・fluxBtn、完成形がレアの時だけ) */
  const keys = computed((): string[] => {
    const d = s.data.value, doc = t.doc.value, id = src.modId();
    if (!flag("goalFlux") || !flag("fluxBtn") || !d || !id || t.goalRarity.value !== "rare") return [];
    if (src.ef && eleNoFluxOn()) return []; // (S-31k ⑦、スイッチ eleNoFlux) 「いずれかの元素耐性」の行にはフラックスを出さない (いずれか + フラックスの木の道はまだ作っていない)
    return (src.ef ? fluxKeysOfAny : fluxKeysOf)(d, doc.base, doc.itemLevel, id, src.tier()); // 「いずれか」は火・冷気・雷のどれでも (仮の火で引かない)
  });
  const chosen = computed(() => goalFluxOf(t.doc.value));
  const aimed = computed(() => src.aim()?.tier === src.tier());
  /** この段が狙いで、完成形のフラックスがこの MOD を変える時のそのフラックス (ボタンの字に足す) */
  // (S-31k ⑥、スイッチ fluxOnly) フラックスを選んだ狙い (印 flux) だけ。印の無い前の木は今までどおり
  const here = computed(() => (aimed.value && chosen.value && keys.value.includes(chosen.value) && (!fluxOnlyOn() || !(t.doc.value.memoAims ?? []).some((a) => a.flux) || !!src.aim()?.flux) ? chosen.value : null));
  /** 選べない訳: フラクチャーした MOD は変わらない (E-22a)・狙いに足せない */
  const blockNow = computed((): string | null => {
    if (aimed.value && src.aim()?.fractured) return tr("フラクチャーした MOD はフラックスで変わらない", "Fractured mods aren't changed by a Flux");
    return aimed.value ? null : src.block();
  });
  /** 選ぶ。選べなければ訳を返す */
  function choose(k: string): string | null {
    const b = blockNow.value;
    if (b) { simOp("goal-blocked", b); return b; }
    simOp("pick-goal-flux", k);
    const way = wayOfAim(src.aim()) ?? "normal", id = src.modId()!, tier = src.tier();
    if (src.ef) {
      if (!aimed.value) src.ef.setWay(way, tier); // 「いずれか」は 1 本に置き直す (付け方を選ぶのと同じ)
      t.edit((d) => { markFlux(d, k, (a) => !!a.anyEle && a.tier === tier); d.goalFlux = k; });
    } else {
      t.edit((d) => { if (!aimed.value) attachIn(d, id, tier, way); markFlux(d, k, (a) => !a.anyEle && aimKey(a) === aimKey({ modId: id, tier })); d.goalFlux = k; });
    }
    return null;
  }
  /** 外す: (スイッチ fluxOnly) この狙いの印だけ外し、印が無くなればフラックスも外す。スイッチの外は完成形のフラックスを外す */
  function off(): void {
    simOp("remove-goal-flux");
    t.edit((d) => {
      if (!fluxOnlyOn()) { delete d.goalFlux; return; }
      const mine = src.aim(), list = d.memoAims ?? [];
      for (const a of list) if (a.flux && (src.ef ? a.anyEle : !!mine && !a.anyEle && aimKey(a) === aimKey(mine))) delete a.flux;
      if (!list.some((a) => a.flux)) delete d.goalFlux;
    });
  }
  return { keys, chosen, here, blockNow, nameOf: (k) => nameOfKey(k, null), choose, off };
}

/** ボタンの字に足す短い名前 (「◇ 虚無」。行の名前を詰めないよう「フラックス」は落とす) */
export const fluxShort = (name: string): string => `◇ ${name.replace(/\s*(フラックス|Flux)$/i, "")}`;
