/**
 * use-goal-shown.ts — 完成形のカードに出すアイテム (TreeGoalPage・TreeGoalCard・スマホの PhoneOverview で共通)。
 * 「品質も狙う」☑ がオンの時は品質の値・種類をカードに乗せる。品質を上げるブリーチのエッセンスの行は足さない (S-31、11-07 オーナー「結局完成形って見本だから途中の道でソケットやら勝手につけるでしょ」。
 * 品質が欲しい人は自分で木にブリーチを打つ。前は上限を 11% 以上超える時に「途中で消える」の行を自動で足していた)
 */
import { computed } from "vue";
import { aimHits, limitOf, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import { craftStage as s } from "../../../state/craft-stage";
import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import { useTree } from "./use-tree";
import { modText, tr } from "../../../i18n/lang";
import { fluxedGoal, fluxMarked, goalFluxOf } from "../../../services/simulator/tree/tree-goal-flux";
import { eleShown } from "../../../services/simulator/tree/tree-ele-any";
import { aimRows, bundleTag, craftBundle, desecratedBundle, desecratedTag, isCraftAim, isDesecratedAim } from "./tree-way-mods";
import { flag, type Flag } from "../../../web/release-flags";

export function useGoalShown() {
  const t = useTree();
  // 「途中で消える」の行は無い: 完成形に入れたクラフト MOD は全部狙い (S-30 撤回 11-07)。木の手で打つエッセンスの MOD (S-30d 撤回)・品質のブリーチ (S-31 撤回) も出さない
  /** 上限を溢れたクラフト MOD の束 (S-30b)。カードに乗らなかった束の MOD は行を足して全部カードに出す */
  const bundle = computed(() => (s.data.value ? craftBundle(s.data.value, t.doc.value, t.goalItem.value?.item ?? null) : null));
  /** 冒涜の束 (2 つ目から、どれか 1 つ) */
  const desecrated = computed(() => (s.data.value ? desecratedBundle(s.data.value, t.doc.value) : null));
  /** 束に入っている狙いの MOD (カードに全部出し、枠の外の一覧からは除く) */
  const bundled = computed(() => new Set([...(bundle.value?.aims ?? []), ...(desecrated.value ?? [])].map((a) => a.modId)));
  const bundleRows = computed((): StageMod[] => {
    const d = s.data.value, g = t.goalItem.value?.item;
    if (!d || !g || !bundled.value.size) return [];
    const on = new Set([...g.prefixes, ...g.suffixes].map((m) => m.modId));
    // 冒涜専用 MOD の行はエミュと同じ冒涜の枠で出す (S-82 と同じ見た目)
    return aimRows(d, t.doc.value, (t.doc.value.memoAims ?? []).filter((a) => bundled.value.has(a.modId) && !on.has(a.modId))).map((m) => (d.mods.get(m.modId)?.source === "desecrated" ? { ...m, desecrated: true } : m));
  });
  /** 枠に乗らない狙いもカードの中に、ほかと同じふつうの行で (S-04c。カードの行 = ツリーで選べる狙い)。束の物は bundleRows で出すので除く。木の判定は替えない */
  const overRows = computed((): StageMod[] => {
    const d = s.data.value, l = t.goalItem.value?.left ?? [];
    if (!d || !l.length) return [];
    const over = l.filter((a) => !bundled.value.has(a.modId)), frac = new Set(over.filter((a) => a.fractured).map((a) => a.modId));
    return aimRows(d, t.doc.value, over).map((m) => (frac.has(m.modId) ? { ...m, fractured: true } : m));
  });
  /** 「いずれかの元素耐性」の置いた本 (並びの順。カードには本の数だけ行を出し、行ごとに札) */
  const eleAll = computed(() => (t.doc.value.memoAims ?? []).filter((a) => a.anyEle));
  const item = computed((): StageItem | null => fluxView.value?.item ?? plainItem.value);
  /** 完成形に置いた耐性フラックス (S-31k 案 A、スイッチ goalFlux): カードは狙いの耐性をエンジンで変えた形。MOD 一覧・手の窓の狙いは変える前のまま */
  /**
   * (スイッチ fluxBtn) 完成形にフラックスを置いた時の「いずれか」の本の借りた modId。どのフラックスでも結果はその元素 (虚無は混沌) なので、
   * カードは「いずれか」の札でなく変えた後の耐性 + 札「フラックス ← いずれかの元素耐性」
   */
  const anyFlux = computed((): Set<string> => (flag("fluxBtn") && goalFluxOf(t.doc.value) ? new Set((fluxMarked(t.doc.value) ? eleAll.value.filter((a) => a.flux) : eleAll.value).map((a) => a.modId)) : new Set())); // (S-31k ⑥) 印のある本だけ
  const fluxView = computed(() => { const d = s.data.value, k = goalFluxOf(t.doc.value), it = plainItem.value; return d && k && it ? fluxedGoal(d, t.doc.value, it, k) : null; });
  const plainItem = computed((): StageItem | null => {
    const g = t.goalItem.value?.item, doc = t.doc.value;
    if (!g) return null;
    const q = doc.goalQualityOn && doc.goalQuality ? { ...g, quality: doc.goalQuality, ...(doc.goalQualityTag ? { qualityTag: doc.goalQualityTag } : {}) } : g;
    // ノーマルに MOD は付かないのでカードは常に空 (前は束の行だけ出て見え方が割れた、S-10c)
    if (t.goalRarity.value === "normal") return q;
    const ws = [...overRows.value, ...bundleRows.value];
    const it = ws.length ? { ...q, prefixes: [...q.prefixes, ...ws.filter((m) => m.side === "prefix")], suffixes: [...q.suffixes, ...ws.filter((m) => m.side === "suffix")] } : q;
    // 付け方が冒涜の狙いは 1 つ目から冒涜の行 = エミュと同じ枠・一番下 (S-10b。見せるだけで木の判定は替えない)
    const d = s.data.value;
    if (!d) return it;
    const ids = new Set((doc.memoAims ?? []).filter((a) => !a.fractured && isDesecratedAim(d, a)).map((a) => a.modId));
    const mark = (ms: readonly StageMod[]): StageMod[] => ms.map((m) => (ids.has(m.modId) ? { ...m, desecrated: true } : m));
    // 「いずれかの元素耐性」は本の数だけ行を出す (「× n」の 1 行では 1 つで完成と読めるため、11-20 オーナー。E-112・S-10h ①。見せるだけで木の判定は替えない)
    const it2 = ids.size ? { ...it, prefixes: mark(it.prefixes), suffixes: mark(it.suffixes) } : it;
    // 「いずれか」の見本の数 (S-10h ⑪): ふつうで 1 本だけ置いた時、カードに同じ行を足す (サフィの空きがある時だけ)。見せるだけ
    const one = eleAll.value.length === 1 ? eleAll.value[0]! : null;
    const twin = flag("eleSample" as Flag) && one?.show && !one.fractured && !one.via ? it2.suffixes.find((m) => m.modId === one.modId) : undefined;
    const more = twin ? Math.min(one!.show! - 1, limitOf(it2, "suffix") - it2.suffixes.length) : 0; // 見本の数 − 1 行を足す (サフィの空きまで)
    return twin && more > 0 ? { ...it2, suffixes: [...it2.suffixes, ...Array.from({ length: more }, () => ({ ...twin }))] } : it2;
  });
  /** フラックスで変えた行の札「フラックス ← 火耐性」(行ごと = modId|変える前の文、StageItemCard の tagOf。名前は変える前の MOD の文から数値を除いた物) */
  const fluxTags = computed((): Array<readonly [string, RowTag]> => {
    const fv = fluxView.value, any = anyFlux.value;
    const tagOf = (was: string): RowTag => ({ text: tr(`フラックス ← ${was}`, `Flux ← ${was}`), tone: "info", title: tr(`完成形はフラックスで変えた形 (狙いは変える前の ${was})`, `The final item after the Flux (the target is ${was} before it)`) });
    const anyWas = tr("いずれかの元素耐性", "any Elemental Resistance");
    const out: Array<readonly [string, RowTag]> = (fv?.pairs ?? []).map(({ from, to }) => {
      // 「いずれか」の本は借りた元素の名前でなく「いずれかの元素耐性」(仮の火を出さない、11-26 オーナー)
      const was = [...any].some((id) => aimHits(from, { modId: id, minTierIndex: 0 })) ? anyWas : modText(from).replace(/[+-]?\d+(\.\d+)?%?/g, "").replace(/^\s*to\s+/i, "").replace(/\s+/g, " ").trim();
      return [`${to.modId}|${to.convertedFrom ?? ""}`, tagOf(was)] as const;
    });
    // 借りた元素がフラックスの元素と同じ「いずれか」の本 (火炎 + 借りた火) は変わらないが、完成形はその元素の耐性 = 名前のまま札だけ
    const changed = new Set((fv?.pairs ?? []).map((p) => p.from.modId));
    for (const id of any) if (!changed.has(id)) out.push([id, tagOf(anyWas)] as const);
    return out;
  });
  /** 束の札 (クラフト MOD「どれか n つ残る」・冒涜「どれか 1 つ」) */
  const tags = computed((): Map<string, RowTag> | null => {
    // いずれかの元素耐性の札 (S-10h ③)。カードは本ごとの行に「いずれかの元素耐性 (幅)%」(2 本以上は頭に ①②、スイッチ eleNoMark の外は番号なし。E-112・S-10h ①・S-10h2 ⑥)
    const b = bundle.value, ds = desecrated.value, ea = eleAll.value, n = ea.length, fx = fluxTags.value;
    return b || ds || ea.length || fx.length ? new Map([...fx, ...(b?.aims ?? []).map((a) => [a.modId, bundleTag(b!.lim)] as const), ...(ds ?? []).map((a) => [a.modId, desecratedTag()] as const), ...(anyFlux.value.size ? [] : ea).map((a) => [a.modId, { text: t.aimShort(eleShown(a)), replace: true, tone: "info", title: n > 1 ? tr(`火・冷気・雷耐性のうち違う元素 ${n} つが段以上で当たり`, `${n} different elements among fire / cold / lightning at this tier or better`) : tr("火・冷気・雷耐性のどれか 1 つが段以上で当たり", "Any one of fire / cold / lightning at this tier or better") } as RowTag] as const)]) : null;
  });
  /**
   * カードの並びの束 (StageItemCard の rowGroup): エッセンス・合金の MOD (束でなくても全部) = 1 で、ふつうの MOD の下・冒涜の上に
   * (10-31 オーナー「エッセンスは下にした方が見た目いいね、冒涜はプレサフィ関係なく一番↓につくけど、その上にエッセンス」)。冒涜の束 = 2 (冒涜は元から一番下)
   */
  const groups = computed((): Map<string, number> | null => {
    const d = s.data.value, it = item.value;
    if (!d || !it) return null;
    const m = new Map<string, number>();
    for (const x of [...it.prefixes, ...it.suffixes]) if (isCraftAim(d, x)) m.set(x.modId, 1);
    for (const a of desecrated.value ?? []) m.set(a.modId, 2);
    return m.size ? m : null;
  });
  return { item, tags, bundled, groups, flux: fluxView };
}
