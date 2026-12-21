/**
 * use-tree-search.ts — ツリーの始まりの欄の「ベースの値段」を取引所で探す (開くだけ。値段は手で入れる、メモ sim-no-trade-fetch)。
 * 検索の組み立ては ③ と同じ (use-sim-search.ts の searchWhite / searchFour / searchBought): 白 = ノーマル、4 MOD = ✦ の MOD が付いた 4 MOD 以下のレア、
 * フラクチャー済み = ✦ の MOD がフラクチャー。アイテムレベルの下限は tree-search-ilvl (run D18。白・＋ は狙いの一番高い段、✦ は ✦ の段。木の Lv まで)
 * ✦ が 2 つ以上 (11-10 直し、前は 1 つ目だけ): Lv の下限は ✦ 全部を付けられる Lv、4 MOD は ✦ の MOD を全部持つ物 (start-cost の 4 MOD 買いと同じ)、
 * フラクチャー済みは ✦ が全部固定された物 (start F4、オーナー 12-18「どれかじゃなくて」。前は hand H6 の「どれか 1 つ」)
 */
import { computed, ref } from "vue";
import { craftStage as s } from "../../../state/craft-stage";
import { tierIndexOf } from "../../../services/craft-stage/engine";
import { noWhiteBase } from "./tree-names";
import { tradeFiltersFor } from "../../../services/htc/buy-or-craft";
import { buildSpecQuery } from "../../../services/trade2/query/spec";
import { openTradeQuery } from "../../../services/pob-check/trade-links";
import { fractureMarks, startOf, startRarity } from "../../../services/simulator/tree/tree-model";
import { useTree } from "./use-tree";
import { searchIlvlMin } from "./tree-search-ilvl";

/** 取引所の「MOD の数」の疑似 stat (4 以下 = 空きのあるレア、③ と同じ) */
const AFFIX_COUNT = "pseudo.pseudo_number_of_affix_mods";
/** plus = ✦ の無い始め方で ＋MOD・外れ MOD を付けたスタートの品 (マジック / レア、run D16) */
export type TreeSearchKind = "white" | "four" | "fractured" | "plus";
type Filter = { id: string; min?: number };

/** 取引所の検索の付与スキル (英語の名前、U-12f・スイッチ tradeSkill。null = どれでも)。選びは「0 完成形の設定」の上 (TreeGoalCard)、効くのは結果の窓の「取引所で探す」 */
const grantedSkill = ref<string | null>(null);

export function useTreeSearch() {
  const t = useTree();
  /** ✦ の MOD 全部 (段の下限つき) */
  const frac = computed(() => {
    const d = s.data.value;
    const marks = d ? fractureMarks(t.doc.value).filter((m) => d.mods.get(m.modId)) : [];
    return d && marks.length ? { d, mods: marks.map((m) => ({ modId: m.modId, minTierIndex: tierIndexOf(d, m.modId, m.tier) })) } : null;
  });
  /** (run D18) アイテムレベルの下限: 白・＋ は木で狙う MOD の一番高い段、✦ の始め方は ✦ の段を付けられる Lv (tree-search-ilvl)。狙いが無ければ下限なし */
  const ilvlOf = (k: TreeSearchKind): number => (s.data.value ? searchIlvlMin(s.data.value, t.doc.value, k) : 1);
  /** ✦ の MOD ごとの条件 (kind: 普通 explicit / 固定済み fractured)。条件にできない ✦ が 1 つでもあれば null (抜けた検索を開かない) */
  function fracStats(kind: "explicit" | "fractured"): Filter[][] | null {
    const f = frac.value;
    if (!f) return null;
    const per = f.mods.map((m) => tradeFiltersFor(f.d, [m]).filters.map((x): Filter => ({ id: x.id.replace(/^explicit\./, `${kind}.`), ...(x.min != null ? { min: x.min } : {}) })));
    return per.every((fs) => fs.length) ? per : null;
  }
  /** 探せるか (4 MOD・フラクチャー済みは ✦ が要る)。白の無いベース (E-18c) は取引所に「白」が無いので白の札を出さない (判定は始め方の窓と 1 か所 = tree-names の noWhiteBase) */
  const can = (k: TreeSearchKind): boolean => (k === "plus" ? true : k === "white" ? !noWhiteBase.value : !!fracStats(k === "four" ? "explicit" : "fractured"));
  /** skill = 付与スキル (英語の名前、U-12f・スイッチ tradeSkill。null = どれでも) */
  async function search(k: TreeSearchKind, skill: string | null = grantedSkill.value): Promise<void> {
    const base = t.doc.value.base;
    const gs = skill ? { grantedSkill: skill } : {};
    // (run D16) スタートの品のレアリティ (マジック / レア) と ＋ の狙いの MOD (段の下限つき)。外れ MOD は何でもよいので入れない
    if (k === "plus") {
      const d = s.data.value, r = startRarity(t.doc.value, d);
      const stats = d ? startOf(t.doc.value).mods.filter((m) => d.mods.get(m.modId)).flatMap((m) => tradeFiltersFor(d, [{ modId: m.modId, minTierIndex: tierIndexOf(d, m.modId, m.tier) }]).filters.map((x): Filter => ({ id: x.id, ...(x.min != null ? { min: x.min } : {}) }))) : [];
      return openTradeQuery(buildSpecQuery({ ...gs, baseType: base, rarity: r === "normal" ? "normal" : r, ilvlMin: ilvlOf("plus"), stats, noSanctified: true }));
    }
    if (k === "white") return openTradeQuery(buildSpecQuery({ ...gs, baseType: base, rarity: "normal", ilvlMin: ilvlOf("white"), stats: [], noSanctified: true }));
    const per = fracStats(k === "four" ? "explicit" : "fractured");
    if (!per) return;
    // 4 MOD: ✦ の MOD を全部持つ (どれかを固定する)
    if (k === "four") return openTradeQuery(buildSpecQuery({ ...gs, baseType: base, rarity: "nonunique", ilvlMin: ilvlOf("four"), stats: [...per.flat(), { id: AFFIX_COUNT, max: 4 }], anyOf: [], fracturedItem: false, noSanctified: true }));
    // フラクチャー済み: ✦ の MOD が全部固定 (値が 2 つの MOD は両方。start F4、オーナー 12-18「どれかじゃなくて」。前は 2 つ以上ならどれか 1 つ)
    return openTradeQuery(buildSpecQuery({ ...gs, baseType: base, rarity: "nonunique", ilvlMin: ilvlOf("fractured"), stats: per.flat(), anyOf: [], fracturedItem: true, noSanctified: true }));
  }
  return { can, search, skill: grantedSkill };
}
