/**
 * use-hand-keep.ts — 手の窓の「残したい MOD」(TreeHandShelf.vue から分けた、2026-10-31)。消去 (S-27、10-27 オーナー) と では
 * 消去でない消える手 (カオス・パーフェクトエッセンス・満杯の側の骨、S-27d、10-31 朝オーナー決め 7)。
 * 消去の既定 = 外れ MOD 以外の候補を全部 ☑ (11-24)、消える手の既定 = 持っている狙い (☑ の印) 全部 = 今までの数え。候補が 1 つ以下なら聞かない (S-27b)
 */
import { computed, ref, watch, type Ref } from "vue";
import { craftStage as s } from "../../../state/craft-stage";
import type { PatchData, StageItem, StageMod } from "../../../services/craft-stage/engine";
import { effectOf } from "../../../services/simulator/tree/tree-hands";
import { aimedOfCard, outsideAimed, sampleAimed } from "../../../services/simulator/tree/tree-judge";
import { fractureMarks } from "../../../services/simulator/tree/tree-model";
import { stoneAims } from "../../../services/simulator/tree/tree-veil";
import { aimKey, type Aim, type Hand } from "../../../services/simulator/tree/tree-model";
import { isSwapEssenceKey } from "../../../services/simulator/tree/tree-keep";
import { keepAskOf, keepChoicesOf, keepDefaultOf } from "./tree-hand-plan";
import { aimOpts, targetsOf } from "../../../services/simulator/tree/tree-sample";
import { isAimMod } from "../../../services/simulator/tree/tree-aim";
import { useTree } from "./use-tree";
import { modText } from "../../../i18n/lang";
import { keepablesOf } from "./tree-row-tags";
import { aimedList, eleClaimOf, missAims } from "../../../services/simulator/tree/tree-miss";
 import { eleShown } from "../../../services/simulator/tree/tree-ele-any"; import { gradeKindOf } from "../../../services/simulator/tree/tree-grade-keep";

const aimOn = (d: PatchData, m: StageMod, g: Aim): boolean => isAimMod(m, targetsOf(d, [g]), aimOpts(d));
export function useHandKeep(o: { boxId: string; current: Hand | null; item: Ref<StageItem | null>; held: Ref<string | null>; omens: Ref<string[]>; cardOf: (it: StageItem) => StageItem }) {
  const t = useTree();
  /** 消去 (全部消えてよい = 消去の箱を並べる、全部は残せない) か */
  const isRemove = computed(() => !!o.held.value && effectOf(o.held.value) === "remove");
  /** パーフェクトエッセンス (付く MOD が決まった入れ替え): ☑ しなかった MOD も外れにせず、☑ が無ければ消えた MOD ごとに枝 (S-29 のエッセンスの枝、11-07) */
  const isSwap = computed(() => isSwapEssenceKey(o.held.value));
  /** 比べる相手 (削減の差し替えで見る欲しい MOD) = カードの見本の ☑ の印の札 (枠を作る所・猿の口 planPick と同じ) */
  const wanted = (d: PatchData, it: StageItem): ReturnType<typeof aimedList> => aimedList(d, t.doc.value, aimedNow(d, it));
  const choices = computed(() => { const d = s.data.value, it = o.item.value, h = o.held.value; return d && it && h ? eleChoices(d, it, keepChoicesOf(d, it, h, o.omens.value, wanted(d, it))) : []; });
  /**
   * 「いずれか」が取った元素耐性の候補は「いずれか」の狙いの札で持つ (S-10h2 ①・S-27b)。印 (☑) の札の名前はお題・完成形の元の元素で、品に付いた元素と違うことがあり、
   * 前は MOD の名前どうしで比べて候補から落ち、欄が出ないまま全部消えてよい =「外れが消えただけ」1 通りになった (11-21 オーナー「消去が対応してないいずれかの元素に」)
   */
  function eleChoices(d: PatchData, it: StageItem, cs: Array<{ aim: Aim; mod: StageMod }>): Array<{ aim: Aim; mod: StageMod }> {
    return cs.map((c) => { const a = eleAimOf(d, it, c.mod); return a ? { aim: a, mod: c.mod } : c; });
  }
  /** 品の MOD m を「いずれか」が取っていればその札 (名前は印の札の元素・番号つき)。取っていなければ null */
  function eleAimOf(d: PatchData, it: StageItem, m: StageMod): Aim | null {
    const list = wanted(d, it);
    if (!list.some((a) => a.anyEle)) return null;
    const miss = missAims(d, list), t = eleClaimOf(it, miss).get(m), g = t ? list[miss.targets.indexOf(t)] : undefined;
    // 段の並び・数えない系統も札ごと (兄弟枠の写しの比べ aimHeldOn がエンジンの割り当てで見る、S-10h ②)
    return g?.anyEle ? { modId: g.modId, tier: g.tier, anyEle: g.anyEle, ...(g.eleTiers?.length ? { eleTiers: g.eleTiers } : {}), ...(g.eleSkip?.length ? { eleSkip: g.eleSkip } : {}) } : null;
  }
  /**
   * 残したい MOD を聞くか = この品の乱数の外れを付きうる段に差し替えて当てた結果で、消えうる MOD が 2 つ以上 (S-27d の頭の 1 本、11-10 オーナー「3つともおｋ」)。
   * 1 つ以下は確定で消える = ☑ も 2 ページ目も出さず、結果は 1 箱 (光のお告げ + 冒涜 1 つなど、S-27b)。削減で枠が 2 つ以上に分かれる時もこの数えで聞く (前は別の数え whittleSplit)
   */
  const ask = computed(() => { const d = s.data.value, it = o.item.value, h = o.held.value; return !!d && !!it && !!h && keepAskOf(d, it, h, o.omens.value, wanted(d, it)); });
  /** カードの見本の ☑ の印 (箱のカードと同じ見本、S-82) */
  const aimedNow = (d: PatchData, it: StageItem | null): ReadonlySet<string> => (it && aimedOfCard(d, t.doc.value, o.boxId, it)) || sampleAimed(d, t.doc.value, o.boxId, 1);
  /**
   * ☑ で選べる候補 = 消えうる MOD のうち外れ MOD 以外 (☑ の印 + 付けた完成形に無いエッセンスでまだ外れでない物、keepablesOf)。外れ MOD は選べない
   * (S-27b、11-07 オーナー「残したいMODにハズレMODは選択できないようにさせてくれ意味わからんから」、11-08「ハズレMOD以外は…選択できるように」)。
   * 聞くか (ask)・全部は残せない (toggle) は外れも含めた choices で数える (削減の「標的 2 つ以上で聞く」も外れを数える)
   */
  const picks = computed(() => {
    const d = s.data.value, it = o.item.value;
    if (!d || !it) return [];
    const am = new Set([...aimedNow(d, it), ...keepablesOf(d, t.doc.value, o.boxId, it)]);
    return choices.value.filter((c) => !!c.aim.anyEle || am.has(c.mod.modId)); // 「いずれか」の候補は ☑ の印の札 (wanted) が取った物だけ (eleChoices)
  });
  /** 残したい MOD の欄を出すか = 聞く手で、選べる狙いが 1 つ以上 (0 なら欄を出さず全部消えてよい) */
  const show = computed(() => ask.value && picks.value.length > 0);
  /**
   * 消える手の既定 = 持っている狙い (カードの見本の ☑ の印。完成形に無いエッセンスの MOD は外れなので残す側に入れない = S-33c、11-07)。
   * 消去の既定 = 外れ MOD 以外の選べる候補を全部 ☑ (S-27、11-24 オーナー「残すMODデフォでは外れMOD以外のMODをチェック付けてほしい」)。
   * 消去は全部の候補を残せないので、候補に外れ MOD が無い (選べる候補 = 消えうる MOD 全部) 時は ☑ 無し
   */
  const defaults = (): string[] => {
    const d = s.data.value;
    if (!d) return [];
    if (isRemove.value) return picks.value.length < choices.value.length ? picks.value.map((c) => aimKey(c.aim)) : [];
    return keepDefaultOf(choices.value, aimedNow(d, o.item.value), stoneAims(d, t.doc.value)).map(aimKey);
  };
  /** 消去でない消える手で、候補が 1 つ (確定で消える = 聞かない) か (S-27f) */
  const lone = computed(() => !isRemove.value && !ask.value && choices.value.length === 1);
  /** この手で消えない狙いの MOD (☑ 固定の行、S-27e。✦ は出さない。候補を聞く時と、候補 1 つの消える手 = S-27f) */
  const fixed = computed((): StageMod[] => {
    const d = s.data.value, it = o.item.value, h = o.held.value;
    if (!d || !it || !h || !(ask.value || lone.value)) return [];
    const am = aimedNow(d, it), stay = new Set(outsideAimed(d, t.doc.value, { currency: h, omens: o.omens.value, catalyst: null, quality: 0 }, am, it));
    const goals = [...(t.doc.value.memoAims ?? [])].filter((g) => stay.has(g.modId) && !fractureMarks(t.doc.value).some((f) => f.modId === g.modId));
    return [...it.prefixes, ...it.suffixes].filter((m) => !m.fractured && !choices.value.some((c) => c.mod.modId === m.modId) && goals.some((g) => aimOn(d, m, g)));
  });
  const checked = ref<string[]>((o.current?.keep ?? []).map(aimKey));
  /** 自分で触ったか (持ち替えると既定に戻る)。前の手で残したい MOD を決めていればそれ */
  let touched = !!o.current?.keep;
  // (S-57d2、スイッチ gradeKeepAll) 格の系ごとに最後の残したい MOD (☑ と自分で触ったか) を覚え、持ち替えたらその系の物にする (お告げの omenMemo と同じ。
  // 初めは箱に置いてある手の物。前は同じ系へ持ち替えると箱の元の手の物に戻り、窓の中で替えた ☑ が消えた = レビュワー 2 の小 2)。覚えの無い系は既定
  const keepMemo = new Map<string, { checked: string[]; touched: boolean }>(o.current?.keep ? [[gradeKindOf(o.current.currency), { checked: o.current.keep.map(aimKey), touched: true }]] : []);
  watch(o.held, (h, was) => {
    if (!h) { keepMemo.clear(); touched = false; return; } // 離したら覚えも消す = 持ち直しは既定 (お告げの omenMemo と同じ、S-57d2 ③c)
    if (was) keepMemo.set(gradeKindOf(was), { checked: [...checked.value], touched });
    const m = h ? keepMemo.get(gradeKindOf(h)) : undefined;
    touched = !!m?.touched;
    if (m) checked.value = [...m.checked];
  });
  watch(choices, () => { if (!touched) checked.value = defaults(); }, { immediate: true });
  /**
   * 手に残す MOD (Hand.keep) = ☑ した候補 + この手で消えない狙い (☑ 固定の行 fixed。窓が「自動で ☑」と見せる物)。
   * 前は固定の行を入れず、削減の比べ (whittleAimed) と打った後の印 (nextAimed の keepCut) が固定の狙いを外れに数え、
   * 外れが増えて枠が割れず (差し替えの上限)、結果の箱の中身も前の箱と合わず輪が伸びた (要望 0b039a19、11-10)
   */
  const fixedAims = computed((): Aim[] => {
    const d = s.data.value;
    if (!d) return [];
    const goals = t.doc.value.memoAims ?? [], it = o.item.value;
    // 「いずれか」が取った元素耐性は「いずれか」の札で残す (S-10h2 ①。前は品の元素の名前の普通の狙いで残し、下の箱の ☑ の印に「いずれか」と同じ MOD が 2 つ並んだ = 11-22 フルチェック)
    return fixed.value.flatMap((m) => { const e = it ? eleAimOf(d, it, m) : null; if (e) return [e]; const g = goals.find((x) => aimOn(d, m, x)); return g ? [{ modId: m.modId, tier: g.tier }] : []; });
  });
  /** 人が ☑ した候補だけ (「全部消えてよい」の欄はこれが空か) */
  const chosen = computed((): Aim[] => picks.value.filter((c) => checked.value.includes(aimKey(c.aim))).map((c) => c.aim));
  const aims = computed((): Aim[] => [...chosen.value, ...fixedAims.value.filter((a) => !chosen.value.some((x) => x.modId === a.modId))]);
  function toggle(a: Aim): void {
    const k = aimKey(a), was = [...checked.value]; touched = true;
    // 消去は全部の候補を残せないので、最後の 1 つを押したら前に ☑ した物から移す (S-27b)
    const full = isRemove.value && !was.includes(k) && was.length >= choices.value.length - 1;
    checked.value = was.includes(k) ? was.filter((x) => x !== k) : [...(full ? was.slice(1) : was), k];
  }
  function none(e: Event): void { touched = true; checked.value = []; (e.target as HTMLInputElement).checked = true; }
  const text = (m: StageMod): string => { const it = o.item.value ? o.cardOf(o.item.value) : null; return modText((it ? [...it.prefixes, ...it.suffixes].find((x) => x.modId === m.modId) : null) ?? m); }; // 値はカードと同じ (cardOf、10-28 モンキー見た目 1: 欄 94% / カード 96%)
  /** 選べるのは狙いだけなので一覧の字はいつも MOD の名前 (前は乱数の外れを「外れ MOD」の字で並べた、S-83) */
  // 「いずれか」の候補は箱のカードと同じ「いずれかの元素耐性 (段の幅)」(元素と値は出さない、S-10h2 ④・D-06e ⑤)
  // 「いずれか」2 本以上の木は完成形の並びの番号 ①② を頭に (どこでも同じ番号、S-10h2 ⑥)
  const label = (c: { aim: Aim; mod: StageMod }): string => (c.aim.anyEle ? t.aimShort(eleShown(c.aim)) : text(c.mod));
  /** 残したい MOD (aims) に選ばれた候補の品の MOD の modId (「いずれか」の候補は札の名前と品の元素が違うので、品の側の名前で引く) */
  const keptMods = computed((): Set<string> => { const ks = new Set(aims.value.map(aimKey)); return new Set(choices.value.filter((c) => ks.has(aimKey(c.aim))).map((c) => c.mod.modId)); });
  /** この手で消えない MOD の行の字も値はカードと同じ (木の数値は既定で段の下限、S-202 ②。前は元の品の値で、欄 27% / カード 25% と割れた) */
  // 「いずれか」が取った元素耐性は選べる行 (label) と同じ「いずれかの元素耐性 (段の幅)」(S-10h2 ④。前は「火耐性 +36%」と元素と値で出た、11-22 レシピの洗い)
  const fixedLabel = (m: StageMod): string => { const d = s.data.value, it = o.item.value, e = d && it ? eleAimOf(d, it, m) : null; return e ? t.aimShort({ ...e, anyEle: 1 }) : text(m); };
  /**
   * 聞かないが欄は出す = 候補 1 つの消える手で、消えない狙いがある時 (S-27f、11-07 オーナー「残したいMODってのでまぁデフォでチェック欲しいね 一応ね」)。
   * ☑ 固定の行だけを見せ、打ち方・保存 (Hand.keep) は変えない
   */
  const fixedOnly = computed(() => lone.value && fixed.value.length > 0);
  return { isRemove, isSwap, choices, picks, show, fixed, ask, fixedOnly, checked, chosen, aims, keptMods, toggle, none, label, fixedLabel };
}
export type HandKeep = ReturnType<typeof useHandKeep>;
