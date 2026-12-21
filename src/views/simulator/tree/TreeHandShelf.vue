<!--
  TreeHandShelf.vue — ツリーの右の欄: 箱の次に打つ手を、クラフト台のカレンシーの棚から選ぶ (2026-10-22 オーナー「下の＋も同じ感じにしてええよ」、TreeHandPick の置き換え)。
  その箱の見本 (tree-sample.ts) を provideShelf で棚に渡すので、打てない手は灰色。持った物 + お告げを「この手にする」で箱の手に。
  結果の箱は手の種類で決める (カオス = 入れ替え、消去 = 消す、カタリスト = 品質だけ、それ以外 = 足す、カオススパム = 当たりだけ)。入力はカオススパムだけ。
  触媒のお告げの手は、前に「品質だけ上げる手」(カタリストの札) を自動で足す (10-22 オーナーの案 A。前の「先に打つカタリスト」の選びと 1 枚札は消した)。
  10-22 オーナー「今の箱の時点のアイテムに付けるイメージ」: 上にその箱の時点のアイテムのカード、棚から持ってカードを押すとその手になる (エミュと同じ、文字のボタンは無し)。
  骨のアビスの反響はお告げの枠の中 (HeldOmens の slot、お告げと同じ並び)。足す手の「狙い無し」は左の「当たりの箱にする MOD」のチェックの一番下 (10-25)。重ね窓の枠は TreeHandPage
-->
<script setup lang="ts">
import { computed, nextTick, ref, toRaw, watch } from "vue";
import { craftStage as s } from "../../../state/craft-stage"; // 名前・絵は木のベースで引く handName・handIcon (骨の名前が部位で変わる。窓だけ「鎖骨」になった、10-28 モンキー 8)
import StageItemCard from "../../../components/for-share/item/StageItemCard.vue";
import CurrencyShelf from "../../../components/for-share/shelf/CurrencyShelf.vue"; // 節の全部が打てない時の訳 1 行は共通の棚のまま (hand A5)
import HeldOmens from "../../../components/for-share/shelf/HeldOmens.vue";
import HeldCursor from "../../../components/for-share/shelf/HeldCursor.vue";
import { ESSENCE_KEYS, omensAllowedFor, useReason, type StageItem, type StageMod, sameModId, modIdSet } from "../../../services/craft-stage/engine";
import { omensFor, unrevealedOf } from "../../../services/craft-stage/engine";
import { effectOf, rerollsValues } from "../../../services/simulator/tree/tree-hands"; import { isForgeHand } from "../../../services/simulator/tree/tree-reforge"; import { aimsOf } from "../../../services/simulator/tree/tree-sample";
import { RUNE_PREFIX, runeNameOf } from "../../../services/craft-stage/engine";
import { shapeSampleWithNote } from "../../../services/simulator/tree/tree-sample-shape"; import { withEleHeld } from "../../../services/simulator/tree/tree-ele-start"; import { eleItemOf, eleShelfBlock } from "./tree-ele-held"; import { holdLazy } from "./tree-hand-lazy";
import { addsRandomMod, ECHO, isBone, isCatalyst, TREE_CATALYSTS } from "../../../services/simulator/tree/tree-hands";
import { handIcon as iconOf, handLabel, handName, outNameOf, boxesEn, sureFracNote } from "./tree-names";
import TreeVeilCheck from "./TreeVeilCheck.vue"; import TreeCatPick from "./TreeCatPick.vue"; import { shelfCardOff, shelfCardOn } from "./use-shelf-card"; import { noAlchemyNote, noAlchemyNoteOn, spamLinkOn, spamNote } from "./tree-no-alchemy"; import { openSpamFromSim } from "../../../state/for-share/sim-links"; import { dailyPage } from "../../../state/web-page";
import TreeRevealCard from "./TreeRevealCard.vue"; import TreeAimRows from "./TreeAimRows.vue"; import TreeAimOrNote from "./TreeAimOrNote.vue";
import TreeKeepList from "./TreeKeepList.vue"; import TreeDivinePick from "./TreeDivinePick.vue"; import TreeHeldPick from "./TreeHeldPick.vue"; import { divineStart } from "../../../services/simulator/tree/tree-divine"; import TreeAimLocked from "./TreeAimLocked.vue"; import { lockedAimRows } from "./tree-aim-why";
import { useHandKeep } from "./use-hand-keep"; import { useHandRune } from "./use-hand-rune"; import { useHandReforge } from "./use-hand-reforge"; import TreeBoxModBtn from "./TreeBoxModBtn.vue"; import TreeHandDoneBtn from "./TreeHandDoneBtn.vue"; import { bothLabel, useEleSecond } from "./use-ele-aims"; import { useEleSingles } from "./use-ele-aims";
import { RESULT, RESULT_NO_LOST } from "./tree-hand-result"; import { noSampleText } from "../../../services/simulator/tree/tree-no-sample";
import { heldTags } from "./tree-gone-tags"; import { isLightAnnul } from "../../../services/simulator/tree/tree-keep"; import { cardFor } from "./box-card"; import { lvRowTags } from "./tree-whittle-marks"; import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import { aimKey, fractureMarks, sameHand, setHand, type Aim, type DivineTarget, type Hand, type HandKind } from "../../../services/simulator/tree/tree-model"; import { useTierSkips } from "./tree-tier-skip"; import { fracNoneWhy, noMarkFrac, sureFracDoc } from "../../../services/simulator/tree/tree-sure-frac";
import { useTree } from "./use-tree"; import TreeBackClear from "./TreeBackClear.vue";
import { useSimShelf } from "../use-sim-shelf";
import { infiniteAim } from "../../../services/simulator/tree/tree-outcome";  import { sameAimMod } from "../../../services/simulator/tree/tree-hand-core"; import { fracStopNote, stopSureFrac } from "./tree-frac-stop"; import { fracNoAim } from "../../../services/simulator/tree/tree-frac-pick";
import { gradeKindOf, gradeOnly } from "../../../services/simulator/tree/tree-grade-keep";
import { dropCountOf, drawnBelow, FREE_EFFECTS, handOf, hitAimsOf, holdsAimOf, hitChoicesOf, kindOf, needAimOf, onlyOf, problemOf, type OnlyOut } from "./tree-hand-plan"; import { laneNoteOf } from "./tree-lane-ask"; import { armQuitAll, quitChoiceOf } from "./tree-whittle-quit";
import { tr } from "../../../i18n/lang"; import { isEleMod } from "../../../services/simulator/tree/tree-ele-any";
import { stageHelp } from "../../../state/for-share/craft-stage-help";
import { useViewOnly } from "../../../utils/view-only";
import { simOp } from "../../../web/track";
import { fixedValues } from "./tree-fixed-values";
import { previewUse } from "../../../services/craft-stage/engine";
import { useDismiss } from "../../../utils/use-dismiss";
import { useHandLater } from "./use-hand-later"; import { whittleHint } from "./tree-whittle-hint";
import { heldOutNames } from "../../../services/simulator/tree/tree-foresee";
import { keepsMods } from "../../../services/simulator/sim-engine";

const props = defineProps<{ boxId: string; current: Hand | null }>();
/** pick の preCatalyst はいつも null (前にカタリストを自動で足さない、sim-rules-hand E26。口は古い保存の木の読み直し tree-rebuild と同じ applyPick のため残す) */
/** only = 起こりうる結果の一覧 (tree-hand-plan の onlyOf = tree-outcome の possibleOutsOf、光のお告げ + 消去など) */
const emit = defineEmits<{ pick: [hand: Hand, kind: HandKind, aims: Aim[], preCatalyst: string | null, only: OnlyOut]; clear: []; close: []; aim: []; done: [] }>();
const t = useTree();

/** 見本は箱のカードと同じ物 (S-82、11-02 オーナー「仕組みとしてはツリーで出してるカードとイコールでおｋ」) */
const sample = computed(() => (s.data.value ? shapeSampleWithNote(s.data.value, withEleHeld(s.data.value, t.doc.value, held.value, omens.value), props.boxId) : null)); // 持ったエッセンスとぶつからない元素で「いずれか」を付ける (start H9b)
const item = computed(() => sample.value?.item ?? null);
/** 出すカードの MOD の値は木の中で揃える (箱・完成形のカードと同じ、tree-fixed-values。10-26 夜 カードが +49・手の窓が +48 で食い違った)。打つ・判定は見本の値のまま */
/**
 * 持った物を打つ前に光らせる: 消える・入れ替わる候補の MOD (オレンジの文字) と付く空き (緑の枠)。エミュの CraftStage と同じエンジンの previewUse
 * (10-27 オーナー「削減やらエッセンスやら、エミュだと消す候補の MOD の色を変えるよね。それをシミュにも同じのを導入しよう」)。打てない時は出さない。
 * 木の箱のカードには出さない (10-27 に箱へも出す書き換えをオーナーが止めた)
 */
const preview = computed(() => { const d = s.data.value, it = item.value, h = held.value; return d && it && h && !problem.value && !runePick.value ? previewUse(d, it, h, omens.value, { essence: true }) : null; });
const cardOf = (it: StageItem): StageItem => (s.data.value ? fixedValues(s.data.value, t.doc.value, it, props.boxId) : it);
/** 狙いに当たらない MOD の行は「外れ MOD」(箱のカードと同じ組み立て box-card の cardFor に持った手の札を重ねる。10-25 オーナー「プラスで MOD 選んだ時ハズレ MOD の表示が溶けてる」) */
// 削減の手前の枠の印 (比べる相手・▼＝▲、S-65c ⑧) は持った手の札で替えた後にも同じ作りで付け直す (替える所が「比べる相手」を消し、外れ MOD の札を印の無い札で上書きしていた。11-10 オーナー「ここでもリンクさせてくれ」)
const rowTags = (it: StageItem | null) => { if (!s.data.value || !it) return null; const c = cardFor(s.data.value, t.doc.value, props.boxId, it); return lvRowTags(s.data.value, t.doc.value, props.boxId, c.item, removeTags(c.item, c.tags)); };
/**
 * 残したい MOD を選ぶ手を持った時のカードの札 (☑ を変えるとすぐ変わる。10-27 夜オーナー、スイッチ heldTags)。作りは tree-gone-tags (box B6・B9、スイッチ goneTag = ☑ の無い候補は名前 + 「消えてもいい」)。
 * ☑ した完成形の狙いは前の手で外れでも狙いに戻る (結果の箱の判定 nextAimed と同じ)。替えるのは消えうる候補の MOD だけ (光のお告げなら冒涜だけ、S-27b)
 */
/** 残したい MOD・消えうる候補の見分け (品の MOD の modId で引く。前の removeTags の keep・cand と同じ) */
// (S-27i、スイッチ goneMiss) 候補 1 つの手は、札も打つ手と同じ残す MOD (loneKeep = ネームド全部) で見る
const keepOf = () => { const keep = modIdSet(loneGone.value ? loneKeep.value.map((a) => a.modId) : [...k.aims.value.map((a) => a.modId), ...k.keptMods.value]), cand = modIdSet(k.choices.value.map((c) => c.mod.modId)); return { kept: (m: StageMod) => keep.holds(m.modId), cand: (m: StageMod) => cand.holds(m.modId), n: k.choices.value.length }; };
const removeTags = (it: StageItem, tags: Map<string, RowTag>): Map<string, RowTag> => heldTags(s.data.value!, t.doc.value, it, tags, { ask: keepAsk.value, ...keepOf(), light: !!held.value && isLightAnnul(s.data.value!, { currency: held.value, omens: omens.value }, it) }, props.boxId);
/** 当たりの MOD が決まっていない当たりの箱 (棚は出さずに先に MOD を選ばせる、tree-hand-plan の needAimOf) */
const needAim = computed(() => needAimOf(t.doc.value, props.boxId, sample.value?.note));
const held = ref<string | null>(props.current?.currency ?? null);
const omens = ref<string[]>(props.current ? [...props.current.omens] : []);
const spam = ref(!!props.current?.repeat);
const spamMax = ref<number | null>(props.current?.repeat?.max ?? null);
/**
 * 足す手で当たりの箱にする狙い (aimKey)。チェックした MOD ごとに当たりの箱、どれも付かなければ外れの箱。1 つも無い = 狙い無し (何も無い状態は作らない)。
 * 既定は狙い無し (10-26 夜オーナー「デフォルトは狙い無しでチェック付けといてくれ」。その前の 10-26 昼は候補に全部チェックだった)。
 * 当たるまで繰り返す手だけは候補に全部チェック (狙い無しが無い)。MOD を押すと狙い無しが外れ、全部外すと狙い無しに戻る、
 * 狙い無しを押すと MOD が全部外れる。自分で触ったら、その持った物の間はそのまま (持ち替えると既定に戻る)。前に開いた手はその当たりの箱の MOD
 */
const checked = ref<string[]>((() => {
  const c = props.current, d = t.doc.value;
  if (!c || c.free) return [];
  return (d.boxes[props.boxId]?.outs ?? []).flatMap((o) => { const x = d.boxes[o]; return x?.out === "hit" && x.aim ? [aimKey(x.aim)] : []; });
})());
const isFracture = computed(() => !!held.value && effectOf(held.value) === "fracture" && !!fractureMarks(t.doc.value).length); const sureFrac = computed(() => sureFracDoc(t.doc.value)); // 確定でない木の乱数は狙いの欄。sureFrac = デイリーとシミュの (b) の確定フラクチャー (D-03・S-43a、tree-sure-frac)
/**
 * 骨の手のアビスの反響のお告げ (発現の候補を 1 回引き直す) = お告げの並びの「アビスの反響のお告げ」そのもの (omens に ECHO)。骨を持ったら既定で掛ける
 * (10-22 オーナー「お告げは必ず反響を使わんとやばいよ」、10-26 夜「オンは嘘だし、でかいアイコンもある」: 前は並びとは別の印と大きな札で、並びの方は掛かっていなかった)。
 * 前の手を開いた時はその手のまま
 */
const echo = computed(() => omens.value.includes(ECHO));
/** 付く MOD を選べない手 (足す・カオス。当たりの箱にする MOD のチェックと狙い無しを出す) */
const canFree = computed(() => !!held.value && (FREE_EFFECTS.includes(effectOf(held.value)) || (effectOf(held.value) === "fracture" && !fractureMarks(t.doc.value).length))); const fracAll = (): boolean => !!held.value && ((effectOf(held.value) === "fracture" && !fractureMarks(t.doc.value).length) || isForgeHand(held.value)); // (hand I5) フォージマーク・血の小瓶も ☑ を既定で全部 // (hand H2) 印の無い木のフラクチャーは ☑ を既定で狙いに
/**
 * Esc: 持っている時は持った物を離すだけ (窓は閉じない。手のある箱も右クリックと同じ = 窓の文「Esc で手放す」どおり、10-31 ブラック 22)。2 回目の Esc で窓 (ModalShell) が閉じる = 何も替えない
 * (オーナー 10-22「枠の外・Esc で取り消し」)。前は window の捕まえる段で聞いていたが、窓の Esc が先に受けて持ったまま窓ごと閉じていた (10-27 モンキー 7 の残り)。
 * 共通の useDismiss に載せると、窓は中で開いている物を先に閉じる (cancelTopIn)。窓の中を押しても離さない (離すのは同じ札・右クリック・Esc)
 */
useDismiss(() => !!held.value, [() => document.querySelector<HTMLElement>("[data-tree-shelf]")], () => release(), { swallow: false, keep: '[aria-modal="true"]' });
/** 持つ / 離す (クラフト台と同じ: 同じ物をもう一度押す・右クリック・Esc = 離す。お告げの欄も閉じる、オーナー 10-22) 棚・打てるかは use-sim-shelf */
/**
 * 棚に渡すアイテム = この箱の見本のまま。品質の無い所で触媒のお告げを選んでも前にカタリストの手を自動で足さない (品質が要るで打てず、置いた木は止まり・最終チェックの要確認で気付く。
 * sim-rules-hand E26、オーナー 12-03「自動はダメ。止まるが正解そしたら要確認で気付ける」。前は品質を最大まで入れた品を渡し、前にカタリストの手を足していた)
 */
const shelfItem = item;
/** スマホの下の帯に出す持った札の説明 (PC は札に乗せると出るカードと同じ文、** の太字の印は外す。省略しない。10-26 夜オーナー「スマホも PC と同じ動きに」) */
const heldHelp = computed(() => (held.value ? stageHelp(held.value, s.data.value, shelfItem.value).map((l) => l.replace(/\*\*/g, "")) : []));
/**
 * 錯乱のエッセンス (付くノータブルがランダム) はシミュでは選べない (10-27 昼オーナー。エミュには残す)。灰色で理由を短く と同じ扱い。
 * 前の木に入っている錯乱の手は開けば今まで通り (持ち直さなければ替わらない)
 */
/** 錯乱のエッセンスの鍵 (名前はデータから handName で引く) */
const DELIRIUM = Object.keys(ESSENCE_KEYS).find((k) => ESSENCE_KEYS[k]?.en === "Essence of Delirium") ?? "";
/** 棚の灰色 (錯乱・フラクチャー無しの木・フラクチャー 1 回・予見・フラックス) は写す前と同じ 1 本 (tree-copy-block の shelfBlock、S-190d) */
// 完成形の使用ルーンは棚のルーンの節の先頭に (hand E20、11-05 オーナー「おｋ先頭で」)
const { release, onHold, onShelfDown } = useSimShelf(shelfItem, held, omens, (k) => eleShelfBlock(s.data.value, t.doc.value, props.boxId, item.value, k), () => (t.doc.value.goalRunes ?? []).map((en) => `${RUNE_PREFIX}${en}`), (k) => eleItemOf(s.data.value, t.doc.value, props.boxId, k));
/** 棚の札を持つ = 普通の手 (スパムを持っていたら外して持ち替える。同じカオスを押した時も普通のカオスへ) */
function onShelfHold(k: string): void {
  simOp("hold", k);
  if (spam.value) { spam.value = false; held.value = k; return; }
  // 同じ札をもう一度押すと離す = PC と同じ (10-26 夜オーナー「スマホも PC と同じ動きに、もう一度押すと閉じる」。前はスマホだけ離さずお告げの欄へ送っていた、モンキー 7 の 25)。
  // お告げの欄へ送るのは持った時だけ (下の watch)
  onHold(k);
}
/** ツリーの棚は打てる札だけを出すので、印が無いせいで出ないフラクチャーは窓に理由を 1 行 (アイテムには打てる時だけ) */
/** 錯乱のエッセンスがこのアイテムに打てるのに棚から外している時は、窓に理由を 1 行 (シミュの棚は打てる札だけを出すので灰色の札は出ない) */
const delirHidden = computed(() => { const d = s.data.value, it = item.value; return !!d && !!it && Object.keys(ESSENCE_KEYS).some((k) => ESSENCE_KEYS[k]?.en === "Essence of Delirium" && !useReason(d, it, k)); });
// 品の状態で効かないお告げ (紋章のある品の骨のネクロマンシー、hand-table A22) も落とす = エンジンの omensFor に箱の見本を渡す
const used = computed(() => (held.value ? omensFor(held.value, omens.value, item.value ?? undefined) : []));

/**
 * 当たりの箱にできる狙い = この手で付きうる完成の狙い (tree-hand-plan の hitAimsOf、狙い無しでも繰り返しでもない形で聞く)。
 * 付く MOD を選べない手だけ (足す・カオス。10-25 オーナー「全カレンシーで上記の表示して、カオスとか対応してない」、エッセンス・合金は出さない)
 */
/**
 * 無限のエッセンス (筋力・器用さ・知性のどれかがランダム) = 付きうる能力値のうち完成の狙いにある物を ☑ で当たりにする (10-27 オーナー。
 * ☑ の無い能力値は外れ MOD)。完成の狙いに 1 つも無ければ欄を出さず、結果は外れだけ (オーナー「狙い MOD に無いなら全部等しく外れ。ここは外れ MOD をただ付ける作業」)
 */
const isInfinite = computed(() => !!held.value && infiniteAim(held.value));
/** 骨の手の「発現させる」☑ (既定は無し = 未発現のまま次へ、TreeVeilCheck)。発現させる時は発現で出うる MOD 全部が狙いの候補 */
const veilOn = ref(!!props.current && isBone(props.current.currency) && props.current.veil !== "keep" && !props.current.free); // 前の版の骨の手 (veil 無し) は同じ手で発現 = ☑ あり
const boneVeil = computed(() => !!held.value && isBone(held.value));
/** スマホの発現の手の ☑ は選んだ物だけ。選ぶのはエミュと同じ MOD の一覧 (hand F12) */
const pagedAims = computed(() => ((boneVeil.value && veilOn.value) || held.value === "reveal" ? aimChoices.value.filter((a) => checked.value.includes(aimKey(a))) : addsRandomMod(held.value) ? aimChoices.value.filter((a) => !extraOf(a)) : aimChoices.value)); // 普通の手で足した狙いはタグだけ (hand C14)
// ☑ が 1 つ以上の時だけ発現 (pick)、☑ なしは未発現のまま次へ (S-32、オーナー 12-02「なんも選ばずに狙い無し冒涜うったら未発現で次の枠行くだけ」)
const veil = computed(() => (boneVeil.value ? (veilOn.value && checked.value.length ? "pick" as const : "keep" as const) : undefined));
// 反響は外さない: 未発現の骨に掛けても選べて「今は意味なし」と出るだけ (problemOf、S-32。オーナー 12-02「選べるけど意味なしってでるだけ」)
function setVeil(v: boolean): void { veilOn.value = v; checked.value = []; }
/** 骨の 2 択 (S-32): 発現 = veil pick + ☑、未発現 = veil keep。前の「狙い無し (その場で発現)」の丸と、反響で狙い無しへ移す動き (11-30 要望 e123cbfd) は 12-02 にやめた */
const boneMode = computed((): "reveal" | "keep" => (veil.value === "pick" ? "reveal" : "keep"));
function setBoneMode(m: "reveal" | "keep"): void {
  touched = true;
  if (m === "keep") setVeil(false);
}
const extraAims = ref<Aim[]>(!props.current ? [] : (t.doc.value.boxes[props.boxId]?.outs ?? []).flatMap((o) => { const x = t.doc.value.boxes[o]; return x?.out === "hit" && x.aim && (x.aim.stone || !(t.doc.value.memoAims ?? []).some((g) => sameModId(g.modId, x.aim!.modId))) ? [x.aim] : []; })); // 発現で選ぶ置き石 (TreeVeilCheck の「ほかの MOD を選ぶ」)
const extraOf = (a: Aim): boolean => extraAims.value.some((x) => (x.stone || a.stone ? aimKey(x) === aimKey(a) : !!s.data.value && sameAimMod(s.data.value, x, a))); // (hand F14、スイッチ veilStone) 冒涜・発現の窓で選んだ MOD は置き石の印 = 完成形に同じ MOD があっても選んだ段のまま別の狙い (前は完成形の段の ☑ に替わった)。普通の手で足す狙い (hand C14) は今のまま
// 窓で選んだ一般の火・冷気・雷耐性は元素を決めた狙い (eleOne)。完成形の「いずれか」は同じ元素の名前を借りるので、印が無いと「いずれか」に揃えられた (S-10h ⑩、11-23 オーナー「冒涜で火耐性を選ぶとなぜかいずれか耐性と表示される」)
function addPicked(a0: Aim): void { const d = s.data.value, a: Aim = d && isEleMod(d, a0.modId) ? { ...a0, eleOne: true } : a0, st = !addsRandomMod(held.value), g = st ? null : aimChoices.value.find((x) => sameModId(x.modId, a.modId) && !x.anyEle); if (g) { if (!checked.value.includes(aimKey(g))) toggleAim(g); return; } const x: Aim = st ? { ...a, stone: true } : a; if (!extraOf(x)) extraAims.value.push(x); if (!checked.value.includes(aimKey(x))) toggleAim(x); }
const tiers = useTierSkips({ doc: () => t.doc.value, boxId: props.boxId, current: !!props.current && !props.current.free, data: () => s.data.value, extraAims, checked, checkedAims: () => checkedAims.value, touch: () => { touched = true; }, add: (a) => addPicked(a) }); // 狙いの段を 1 つずつ外す (hand C15、スイッチ tierSkip)
function dropPicked(a: Aim): void { const d = s.data.value, g = d ? (checkedAims.value.find((x) => x.stone && sameAimMod(d, x, a)) ?? checkedAims.value.find((x) => sameAimMod(d, x, a))) : null; if (g) toggleAim(g); }
const revealable = computed(() => !!item.value && !!unrevealedOf(item.value)); // 未発現の冒涜が付いた箱は棚に「発現」の札 (TreeRevealCard)
const outOf = (o: Parameters<typeof outNameOf>[1], a?: Aim | null): string => outNameOf(hand.value, o, a, props.boxId);
const rf = useHandReforge(() => s.data.value, () => t.doc.value.memoAims ?? [], () => (s.data.value ? aimsOf(s.data.value, t.doc.value) : []), held, item, () => props.current); // リフォージ先の ☑ (hand I2・I2b。狙いの候補が混ぜた素材を見るので aimChoices より前)
const aimChoices = computed((): Aim[] => {
  const d = s.data.value, it = item.value;
  if (d && it && held.value && isInfinite.value) return hitAimsOf(d, t.doc.value, props.boxId, it, handOf({ held: held.value, omens: omens.value, spam: false, spamMax: null, free: false, echo: echo.value }), t.goals.value);
  if (!d || !it || !held.value) return [];
  const base = hitChoicesOf(d, t.doc.value, props.boxId, it, { held: held.value, omens: omens.value, echo: echo.value, veil: boneVeil.value ? "pick" : veil.value, mix: rf.mix.value }, t.goals.value).map(tiers.withSkip); // 段を外した完成の狙い (hand C15)
  // 骨・発現: 完成の狙いの候補 + 窓で選んだ MOD (選んだ段のまま。この箱の候補に同じ MOD が無ければ、完成形にある MOD でも捨てずに足す = hand F10)
  return base.concat(boneVeil.value || held.value === "reveal" || addsRandomMod(held.value) ? extraAims.value.filter((x) => x.stone || !base.some((g) => sameAimMod(d, g, x))) : []);
});
/** 今は付けられない完成形の狙い (グレーで並べ、ホバーで訳。11-08 オーナー「狙いMODは必ず表示で付けれないならグレーアウト」。骨の発現は TreeVeilCheck が持つ) */
const ele2 = useEleSecond(aimChoices), ele1 = useEleSingles(aimChoices, item, props.current && !props.current.free ? (t.doc.value.boxes[props.boxId]?.outs ?? []).flatMap((o) => { const x = t.doc.value.boxes[o]; return x?.out === "hit" && x.aim ? [x.aim] : []; }) : [], () => t.doc.value); // ele2 =「☐ 2 個目の MOD も狙う」と単発の手の灰色の 2 本目を出さない (S-10h ②)、ele1 =「いずれか」の下の火・冷気・雷の単体の ☑ (S-10h ⑩)
const lockedAims = computed(() => (noMod.value || boneVeil.value || held.value === "reveal" ? [] : lockedAimRows(s.data.value, item.value, ele2.lockGoals(t.goals.value), aimChoices.value, hand.value, (a) => t.aimLabel(a))));
/** チェックした狙い (候補にある物だけ) */
const checkedAims = computed((): Aim[] => aimChoices.value.filter((a) => checked.value.includes(aimKey(a)))); const pickedAims = computed((): Aim[] => ele1.apply(checkedAims.value)); // pickedAims = 「いずれか」を外して単体で ☑ した元素も (S-10h ⑩。単体の札は「いずれか」と鍵が同じことがあるので ☑ の並びには入れない)
/** チェックを自分で触ったか (新しい手の既定 = 狙い無し、を上書きしない)。持ち替えると既定に戻る */
let touched = false; // 持ち替えで戻すのは下の watch(held) 1 か所
/**
 * スマホ: 持ったら、お告げの欄 (無ければ持った札) の下の端が下の帯の上の端より 12px 上に来る所まで送る
 * (10-26 オーナー「右側のお告げが出たのに画面外のまま」。10-27 オーナー「めっちゃ下までスクロールされてる、下の枠は下のバーの上の枠を下限として少し px を空けて」)。
 * 持った札が窓の上へ隠れるほどは送らない (札とお告げの欄が両方見える位置)
 */
async function showOmens(): Promise<void> {
  await nextTick();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); // 下の帯 (持った物の説明つき) の高さが決まってから
  const root = document.querySelector<HTMLElement>("[data-tree-hand-pick]");
  const card = held.value ? root?.querySelector<HTMLElement>(`[data-shelf][data-key="${held.value}"]`) : null;
  const el = root?.querySelector<HTMLElement>("[data-held-omens]") ?? card;
  const bar = root?.querySelector<HTMLElement>("[data-tree-hand-use-bar]");
  if (!root || !el || !bar) return;
  let sc: HTMLElement | null = root.parentElement;
  while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
  if (!sc) return;
  const down = el.getBoundingClientRect().bottom - (bar.getBoundingClientRect().top - 12);
  const room = card ? card.getBoundingClientRect().top - (sc.getBoundingClientRect().top + 8) : Infinity;
  const dy = Math.min(Math.max(down, 0), room);
  if (Math.abs(dy) > 1) sc.scrollBy({ top: dy, behavior: "smooth" });
}
watch(held, (k) => { if (k && phone.value) void showOmens(); });
// 新しい手の既定 = 狙い無し (10-26 夜オーナー「デフォルトは狙い無しでチェック付けといてくれ」)。当たるまで繰り返す手は狙い無しが無いので候補に全部チェック
watch([aimChoices, spam], ([l, sp]) => { if (!props.current && !touched) checked.value = sp || fracAll() ? l.map(aimKey) : []; }, { immediate: true });
/** MOD が付かない・消えない・入れ替わらない手 (神・ヒネコラなど、エンジンの keepsMods): 狙いの ☑ はグレーアウト、狙い無しだけ (11-06 オーナー「狙い無しのみ表示でこのさいグレーアウトさせちゃっていいよ」) */
const noMod = computed(() => { const d = s.data.value, it = shelfItem.value, h = held.value; return !!d && !!it && !!h && keepsMods(d, it, h, omens.value); });
watch(noMod, (v) => { if (v) checked.value = []; }, { immediate: true });
/** 神のオーブの手 (S-202): ☑ の狙いの MOD の数値の目標を全部決めてから置く (TreeDivinePick)。予見リセットはヒネコラの後の神だけ */
const divOn = computed(() => !!held.value && rerollsValues(held.value));
const divTargets = ref<DivineTarget[]>(props.current?.targets ? props.current.targets.map((x) => ({ ...x })) : []);
const divReset = ref(!!props.current?.foreReset);
/** 決める値の数 (☑ の狙いの MOD で神が振り直す物の値の数) */
const divNeed = computed(() => (item.value ? [...item.value.prefixes, ...item.value.suffixes].filter((m) => !m.fractured && !m.unrevealed && m.ranges.length && t.goals.value.some((a) => sameModId(a.modId, m.modId))).reduce((n, m) => n + m.values.length, 0) : 0));
const noModTitle = (): string => tr("この手は MOD を付けない・消さない・入れ替えない (狙い無しだけ)", "This craft adds, removes and swaps no mods (no target only)");
/** チェックの一覧を出す (MOD が付く・入れ替わる手) */
/** 「狙い無し」の ☑ を出すか (PC・スマホ共通) */
const freeShown = computed(() => !spam.value && !boneVeil.value && !isForgeHand(held.value)); // リフォージの手は狙い無しにできない (hand I5)
const showAims = computed(() => !divOn.value && (canFree.value || (isInfinite.value && aimChoices.value.length > 0)));
/** 狙い無し = MOD を 1 つもチェックしていない。当たるまで繰り返す時は狙い無しも「どれでも」も無い (MOD を 1 つ以上チェックするまで確定しない、10-25 オーナー) */
const freeOn = computed(() => showAims.value && !spam.value && !pickedAims.value.length && !(boneVeil.value && boneMode.value === "reveal")); // 骨の発現は狙い無しにしない (10-28 オーナー)。骨の狙い無し・未発現は狙い無しの手
/** 狙い無しを押す = MOD を全部外す (もう狙い無しの時に押しても外れない。値が同じだと Vue が描き直さず、チェックだけ外れて見えた) */
function toggleFree(e: Event): void { const vWas = veilOn.value; touched = true; checked.value = []; ele1.clear(); if (boneVeil.value && vWas) veilOn.value = false; (e.target as HTMLInputElement).checked = true; } // 骨: 狙い無し = 未発現のまま次へ
/** 単体の ☑ (S-10h ⑩。「いずれか」が ☑ の間は含まれるので押せない) */ function onSingle(a: Aim, fam: string): void { touched = true; ele1.toggle(a, fam, checked.value.includes(aimKey(a))); const any = ele1.apply(checkedAims.value).length > 0; if (boneVeil.value && any) veilOn.value = true; else if (boneVeil.value && veilOn.value && !any) veilOn.value = false; } /* 骨は単品の ☑ でも発現 (toggleAim と同じ、S-10h ⑩) */ function toggleAim(a: Aim): void {
  const k = aimKey(a), cur = checkedAims.value.map(aimKey); touched = true; ele1.reset(a);
  checked.value = ele2.fix(cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]);
  const vWas = veilOn.value; if (boneVeil.value && !vWas && !cur.includes(k)) { veilOn.value = true; } else if (boneVeil.value && vWas && !checked.value.length) { veilOn.value = false; } // 骨で ☑ = 発現させる、最後の ☑ を外したら未発現のまま (10-28 オーナー)
 
}
/** 確かめの窓 (S-57): 持つ・☑ を替えるでは何も出さず、下の箱が消える手をカードに打った瞬間に出す。続けるとそのまま打つ */
const warnOpen = ref(false); // 消える数が 0 になったら窓を閉じてそのまま置く (S-57「0 なら窓を出さない」、猿 752 で「下の 0 箱が消えます」が出た) は下の watch(goneNow)
/** 残したい MOD (消去 S-27 と の消える手 S-27d。use-hand-keep) */
const k = useHandKeep({ boxId: props.boxId, current: props.current, item, held, omens, cardOf });
/**
 * 手を替えた時の持ち越しはここ 1 か所 (S-57d2 ③)。同じ系の格だけの替え (高貴 ↔ 上級、骨の保存された ↔ 古代) はお告げ (掛けられない物は外す)・☑・残したい MOD・発現を引き継ぐ。
 * ほか (別の物へ・離して持ち直し・元の物へ戻る) は前の手の覚えを何も引き継がず既定から。箱の手は窓を開いた時だけ (11-24 オーナー「手を放すってか手を変えるって話でしょ」「お告げだけじゃなくて全てに言えること」)
 */
watch(held, (h, was) => {
  touched = false;
  if (h && was && gradeKindOf(h) === gradeKindOf(was)) { const ok = new Set<string>(omensAllowedFor(h)); omens.value = omens.value.filter((o) => ok.has(o) || (o === ECHO && isBone(h))); return; }
  omens.value = []; checked.value = spam.value || fracAll() ? aimChoices.value.map(aimKey) : []; extraAims.value = []; ele1.clear(); veilOn.value = false; divTargets.value = []; divReset.value = false; k.reset();
});
const keepAsk = k.ask;
/**
 * (S-27i、スイッチ goneMiss、⑦ R4・R9) 消えうる候補が 1 つで ☑ の窓が出ない消える手 (候補 1 つのカオス・消去・パーフェクトエッセンス・光のお告げなど) は、
 * 窓でネームドを全部 ☑ したのと同じ残したい MOD を持たせる = 印ありのネームド (見本・エッセンス / 合金・置き石みな同じ) が消えたら「狙いが消えた」、外れ MOD は「外れが消えた」。
 * オーナー 12-02「狙いが消えた かな」(前の 11-28「消えてもいいMODに選ばれたらそれはハズレMODとして扱う」は窓の出ない手では撤回)
 */
const loneGone = computed(() => !keepAsk.value && k.choices.value.length === 1);
const loneKeep = computed((): Aim[] => [...k.aims.value, ...k.picks.value.map((c) => c.aim).filter((a) => !k.aims.value.some((x) => aimKey(x) === aimKey(a)))]);
/** 残したい MOD の欄を出すか = 聞く手で選べる狙いが 1 つ以上ある時 (外れしか消えない時は出さない、S-27b) と、候補 1 つの消える手で消えない狙いを ☑ 固定で見せる時 (hand D7。打ち方の keep は聞く時だけ) */
const keepShow = computed(() => k.show.value || k.fixedOnly.value);
/** 上の段の「付ける狙い」= エッセンスの MOD (持ったら自動の ☑、S-27d) */
const addLabels = computed((): string[] => (keepShow.value && !!held.value && effectOf(held.value) === "essence" ? hitAims.value.map((a) => t.aimLabel(a)) : []));
/** ルーンのソケットの選び (hand E4、use-hand-rune) */
const { runeAt, socketWhy, runeHold, runePick, RUNE_PICK, runeNote, onSocket } = useHandRune(held, item, shelfItem, () => problem.value, () => ok());
const handRaw = computed((): Hand | null => (held.value ? handOf({ held: held.value, omens: omens.value, spam: spam.value, spamMax: spamMax.value, free: freeOn.value && !spam.value, echo: echo.value, veil: veil.value, ...(keepAsk.value ? { keep: k.aims.value } : loneGone.value ? { keep: loneKeep.value } : {}), ...(divOn.value && divTargets.value.length ? { targets: divTargets.value.map((x) => ({ ...x })), ...(divReset.value && item.value?.foreseen ? { foreReset: true as const } : {}) } : {}) }) : null));
const hand = computed((): Hand | null => { const h0 = handRaw.value, h = h0 && rf.on.value ? { ...h0, marks: [...rf.marks.value] } : h0; return h && runeAt.value && runeHold.value ? { ...h, currency: `${RUNE_PREFIX}${runeNameOf(h.currency)}@${runeAt.value}` } : h; });
const kind = computed((): HandKind | null => (hand.value ? kindOf(hand.value) : null)); /** 削減を含む手の分かれ方の一行 (S-65c ⑨) */ const lvHint = computed(() => (s.data.value && !problem.value ? whittleHint(s.data.value, t.doc.value, props.boxId, hand.value) : null));
/** 結果の箱の文 (写しに手を付けて「狙いが消えた」が出来るかを見る) */
const resultText = computed((): [string, string] | null => {
  const h = hand.value, k = kind.value;
  if (!h || !k) return null;
  const smp = sample.value, ns = noSampleText(h, !!smp && smp.note !== "none" && !smp.note?.startsWith("cant:")); if (ns) return ns; // 手ごとの決まった形 (ルーン・フラックス・ヒネコラ = 打った後 1 つ、見本の無い神 = 以上 / 未満。A28・tree-no-sample)。見本のある神は届く枝の数だけ (下の数え)
  if (shownOnly.value === undefined) return ["…", "…"]; // 数えている間は組み直さない (run F11 ①)
  const alt = RESULT_NO_LOST[k];
  if (!alt || holdLazy(h)) return RESULT[k];
  const d = structuredClone(toRaw(t.doc.value));
  setHand(d, props.boxId, h, k, hitAims.value, null, undefined, holdsAimOf(d, props.boxId));
  return d.boxes[props.boxId]?.outs.some((o) => d.boxes[o]?.out === "lost") ? RESULT[k] : alt;
});
/** 当たりの箱の既定 (tree-hand-plan の hitAimsOf) */
const hitAims = computed((): Aim[] => {
  // チェックした MOD が当たりの箱 (当たるまで繰り返す時は、どれかが付くまで = tree-sample の handAims)。何も無ければ 0 (繰り返しなら problemOf が止める)
  // チェックの無い狙いは当たりの箱にしない (10-27 朝オーナー「チェックしてないものまで勝手につく」= バグ。f468861b の (a) を戻した)
  if (showAims.value) return pickedAims.value;
  const d = s.data.value, it = item.value, h = hand.value;
  return d && it && h ? hitAimsOf(d, t.doc.value, props.boxId, it, h, t.goals.value) : [];
});
/** 結果が 1 通りの手か (tree-hand-plan の onlyOf) */
const onlyNow = computed(() => (hand.value && s.data.value && !holdLazy(hand.value) ? onlyOf(s.data.value, t.doc.value, props.boxId, hand.value, null, hitAims.value) : null));
/** (hand A9) 持っただけでは数えず、置く時に 1 回だけ数える (同じ手・同じ木なら使い回す)。goneClick = 置く時に数えた「替えると消える箱」 */
const goneClick = ref(0); let clickMemo: { k: string; v: OnlyOut } | null = null;
const countNow = (): OnlyOut => { const h = hand.value, d = s.data.value; if (!holdLazy(h) || !h || !d) return onlyNow.value; const k = handKey(); if (clickMemo?.k !== k) clickMemo = { k, v: onlyOf(d, t.doc.value, props.boxId, h, null, hitAims.value) }; return clickMemo.v; };
/** 印の無い木の狙い無しのフラクチャーで、打てるのに狙いの MOD が品に 1 つも無い (sim-rules-hand H4) = 「使う」でポップを出して置かせない (手の窓の「打てない」にはしない) */
const fracNoAimNow = computed(() => !!s.data.value && fracNoAim(s.data.value, toRaw(t.doc.value), item.value, hand.value, onlyNow.value));
/** 窓の文の結果の箱: 同じ手のままなら今ある箱 (足した箱も、S-21)、替える時は見本の数え */
const { later } = useHandLater();
/** 描画の中で木を組み直さない: 札を先に動かし、数えは絵の後 (run F11 ①)。キーは手と木 */
const handKey = (): string => JSON.stringify([hand.value, hitAims.value, null, Object.keys(t.doc.value.boxes).length, t.doc.value.seq]);
const only = later(handKey, onlyNow);
const shownOnly = computed(() => {
  const b = t.doc.value.boxes[props.boxId], h = hand.value;
  if (holdLazy(h)) return b?.hand && JSON.stringify(toRaw(b.hand)) === JSON.stringify(h) ? b.outs.map((o) => t.doc.value.boxes[o]).filter((c): c is NonNullable<typeof c> => !!c).map((c) => ({ out: c.out, aim: c.aim ?? null })) : null; // (hand A9) 持っただけの時は今ある箱か既定の文
  // 骨の 3 択 (発現 / 狙い無し / 未発現) を替えるのは別の手 (今ある箱を出さない、S-32)
  if (!only.value || !b?.hand || !h || b.hand.currency !== h.currency || b.hand.omens.join() !== h.omens.join() || b.hand.veil !== h.veil || !!b.hand.free !== !!h.free || JSON.stringify(b.hand.keep ?? []) !== JSON.stringify(h.keep ?? []) || JSON.stringify(b.hand.marks ?? []) !== JSON.stringify(h.marks ?? [])) return only.value; // ☑ を替えた時も新しい数え (S-57。前は ☑ を外しても「狙いが消えた」が残った、11-21)
  const l = b.outs.map((o) => t.doc.value.boxes[o]).filter((c): c is NonNullable<typeof c> => !!c);
  return l.length > only.value.length ? l.map((c) => ({ out: c.out, aim: c.aim ?? null })) : only.value;
});
/** 窓の「結果の箱」の文 (予見の箱で持つ手は 当たり + ハズレ だけ = tree-foresee の heldOutNames、S-39 ②) */
const boxesLine = computed((): string => { const l = shownOnly.value, one = (n: string): string => tr(`${n}だけ (結果は 1 通り)`, `${n} only (one possible result)`), n = l && heldOutNames(t.doc.value, props.boxId, l, (o) => outOf(o.out, o.aim)); return !l ? (resultText.value ? tr(resultText.value[0], resultText.value[1]) : "") : n ? (n.length === 1 ? one(n[0]!) : n.join(" + ")) : l.length === 1 ? one(outOf(l[0]!.out, l[0]!.aim)) : [...new Set(l.map((o) => bothLabel(o, outOf(o.out, o.aim))))].join(" + ");
});
/** この手に替えると消える箱の数 (結果の箱から先。手の種類が同じなら 0。写しに打って数える) */
const goneNow = computed((): number => {
  const h = hand.value, k = kind.value;
  if (!props.current || !h || !k) return 0;
  // 別の手は下を全部消す。同じ手で ☑ を替える時だけ手を決める時と同じ組み替えで数える (S-57)
  const d = toRaw(t.doc.value);
  // 高貴・カオスの格だけ替えた時も組み替えで数える (無くなる結果の箱の下だけ消える、box H5)
  const b = d.boxes[props.boxId];
  return sameHand(props.current, h) || (!!b && gradeOnly(d, b, h, hitAims.value)) ? (holdLazy(h) ? goneClick.value : dropCountOf(d, props.boxId, h, k, hitAims.value, null, onlyNow.value)) : drawnBelow(d, props.boxId).length;
});
/** この箱の見本に打てない手は確定させない (tree-hand-plan の problemOf) */
// 入れ替えるソケットを選ぶ番は、ソケットを押した時にそのソケットで断る (左のソケットの訳を出さない)
const problem = computed((): string | null => (runePick.value ? null : rf.why.value ? rf.why.value : noMarkFrac(t.doc.value, hand.value) && !fracNoAimNow.value && fracNoneWhy(t.doc.value, hand.value, onlyNow.value) ? fracNoneWhy(t.doc.value, hand.value, onlyNow.value) : divOn.value && divTargets.value.length < divNeed.value ? tr("狙いの MOD を全部「完了」にして", "Press Done on every target mod first") : hand.value && item.value && s.data.value ? problemOf(s.data.value, item.value, veil.value === "keep" && echo.value && !hand.value.omens.includes(ECHO) ? { ...hand.value, omens: [...hand.value.omens, ECHO] } : hand.value, hitAims.value) : null)); // 未発現の骨に掛けた反響は手に乗らない (エンジンの omensFor が落とす) ので、棚で掛けた形で「今は意味なし」を見る (S-32)
const gone = later(handKey, goneNow); const quitC = computed(() => quitChoiceOf(toRaw(t.doc.value), props.boxId, hand.value)); // 確かめの窓の「削減を全部やめる」(box G14)
/**
 * スマホは手を 2 段の質問で選ぶ (10-26 夜オーナー OK): 1 段目 = 棚でカレンシー・お告げを持つ (狙いのチェックの欄は出さない)、
 * 2 段目 = 「どれが付いたら当たり?」(付きうる狙い aimChoices だけ、既定は狙い無し)。狙い無しのままなら 1 段目の帯の「狙い無しで決める」ですぐ決める。
 * 当たるまで繰り返す手は狙い無しが無いので 2 段目だけ。PC は今のまま (チェックの欄は持った物の欄の中)
 */
const phone = useViewOnly();
const aimStep = ref(false);
/**
 * スマホの 10-27 昼の直し : 持った物の説明は既定で閉じる (開くのは任意)。
 * 消去は高貴・カオスと同じく、まず持って「使う ›」→ 次のページで残したい MOD (上に ☑ の並び、一番下に全部消えてよい、既定オン。「n MOD 外れ MOD」は出さない)
 */
const P27 = computed(() => phone.value);
/** カオススパムオーブの札と呼び名を出さない (10-27 昼オーナー「特殊過ぎて逆に困る」)。前に保存した当たるまでの手は開けば今まで通り (spam のまま決められる) */
const helpOpen = ref(false);
const keepStep = ref(false);
watch(held, () => { aimStep.value = false; keepStep.value = false; helpOpen.value = false; });
function use(): void {
  const h = hand.value, k = kind.value;
  if (h && k) emit("pick", h, k, hitAims.value, null, countNow());
}
function ok(): void {
  simOp("hand-decide");
  if (runePick.value) { socketWhy.value = RUNE_PICK(); return; }
  if (!hand.value || !kind.value || problem.value || (!!item.value && !!s.data.value && stopSureFrac(s.data.value, toRaw(t.doc.value), item.value, hand.value, onlyNow.value))) return; // 確定フラクチャーが置けない品・印の無い木で狙いの MOD が無い品はポップアップで断る (S-43a・sim-rules-hand H4)
  if (holdLazy(hand.value)) { const d = toRaw(t.doc.value), b = d.boxes[props.boxId], h = hand.value!; goneClick.value = props.current && (sameHand(props.current, h) || (!!b && gradeOnly(d, b, h, hitAims.value))) ? dropCountOf(d, props.boxId, h, kind.value!, hitAims.value, null, countNow()) : 0; } // (hand A9) 消える箱は置く時に数える
  if (goneNow.value > 0) warnOpen.value = true; else use();
} watch(() => goneNow.value, (n) => { if (warnOpen.value && !(n > 0)) { warnOpen.value = false; use(); } });
</script>

<template>
  <!-- エミュのクラフトの画面と同じ並び: 左にアイテムのカード (幅もエミュと同じ既定)、右にカレンシーの棚。スマホは縦積み (カードが上) (10-24 オーナー「右側カレンシーで左側アイテムの姿勢はエミュ産で慣れてる」) -->
  <div v-if="needAim" data-tree-hand-need-aim class="flex flex-col items-start gap-3 py-6 text-[14px]">
    <p>{{ tr("この当たりの箱は、まだ当たりの MOD が決まっていません。先に MOD を選ぶと、この箱のアイテムができて次の手を選べます", "This hit box has no target mod yet. Pick the mod first; then the item at this box exists and you can choose the next craft") }}</p>
    <button type="button" data-tree-hand-pick-aim class="g-btn-red min-h-10 px-4" @click="emit('aim')">{{ tr("当たりの MOD を選ぶ", "Pick the hit mod") }}</button>
  </div>
  <div v-else data-tree-hand-pick class="min-h-0 items-start gap-4 text-[13px] grid vo:grid-cols-[minmax(0,1fr)] pcv:flex pcv:flex-wrap" @contextmenu="held && ($event.preventDefault(), release())">
    <!-- この箱の時点のアイテム (見本)。持ってカードを押す = この手にする (エミュと同じ操作) -->
    <!-- カードの下はエミュと同じく空ける (持っている間はカードのすぐ下に「押すと使う · 右クリック / Esc で手放す」が重ねて出る) -->
    <div class="flex min-w-0 flex-col gap-8 pcv:w-[min(480px,100%)] pcv:shrink-0">
      <div data-tree-hand-card :class="held && problem ? 'cursor-not-allowed opacity-60' : ''" :title="problem ?? undefined"><StageItemCard :row-group="null" v-if="shelfItem" :item="cardOf(shelfItem)" :note="runeNote" @socket="onSocket" :row-tags="rowTags(shelfItem)" :row-toggles="rf.toggles.value" @toggle="rf.toggle" :added="[]" :removed="[]" :holding="!!held && !problem" :flash-key="0" :doomed="preview?.change ?? []" :open="preview?.open ?? null" @use="ok" /></div>
      <div class="flex min-w-0 flex-col gap-1.5">
        <div class="flex flex-wrap items-center gap-2 self-start"><TreeBoxModBtn :box-id="boxId" /><TreeHandDoneBtn v-if="!current" :box-id="boxId" @done="emit('done')" /></div><!-- 完成は MOD 一覧の右 (end B4) --><p class="text-[12px] opacity-70">{{ tr("棚から持って、カードを押すとこの箱の次の手になる", "Hold a currency from the shelf and click the item to make it this box's next craft") }}</p>
        <slot v-if="!held" name="below-mod" /><!-- MOD 一覧の下 (カオススパムまでスキップ、hand A7)。カレンシーを持ったら消す -->
        <!-- 打たずに分ける (分かれ目) のボタンは 10-25 に外した (オーナー「分かれ道マジでややこしいからボタンいらない」)。分かれ目は見本の木にある物だけ、窓 TreeSplitPick で行を直せる -->
        <p v-if="noAlchemyNoteOn(shelfItem?.rarity, held)" data-tree-hand-no-alchemy class="text-[12px] text-amber-200/90">{{ noAlchemyNote(handName("alchemy")) }}<template v-if="spamLinkOn(true, !!dailyPage)"><br />{{ spamNote().lead }} <button data-ui="tree-hand-spam-link" type="button" class="underline decoration-amber-200/50 hover:text-amber-100" @click="void openSpamFromSim(t.doc.value.base, t.doc.value.itemLevel)">{{ spamNote().link }}</button></template></p><!-- 錬金を探して迷わない案内 2 行 (hand A1c。② はデイリーの木では出さない) -->
        <p v-if="delirHidden" data-tree-hand-delirium-off class="text-[12px] text-rose-200/90">{{ handName(DELIRIUM) }}: {{ tr("シミュでは使えない (付くノータブルがランダム)", "not usable in the simulator (the notable is random)") }}</p>
        <div v-if="current" class="flex flex-wrap items-center gap-2 self-start"><button data-ui="tree-hand-clear" type="button" class="g-btn sm self-start" @click="emit('clear')">{{ tr("この手を消す (下も消える)", "Remove this craft (and below)") }}</button><TreeBackClear :box-id="boxId" /></div><!-- 戻りを外す (S-142s3、箱の × の代わり) -->

    <!-- 持っている物と、残した入力 (触媒の高貴のカタリストの品質・カオススパム) -->
    <div v-if="held" class="flex flex-col gap-1.5 rounded-md bg-white/[0.04] p-2">
      <div class="flex min-w-0 items-center gap-1.5">
        <span class="flex shrink-0 items-center -space-x-1"><img v-for="ic in [held, ...used].filter((x) => !!iconOf(x))" :key="ic" :src="iconOf(ic)" alt="" class="size-6 object-contain" /></span>
        <b class="min-w-0 truncate vo:overflow-visible vo:whitespace-normal vo:break-words" :title="hand ? handLabel(hand) : ''">{{ [handName(held), ...used.map(handName), ...(echo && isBone(held) ? [handName(ECHO)] : [])].join(tr("・", " + ")) }}</b>
      </div><p v-if="lvHint" data-tree-hand-lv-hint class="break-words text-[12px] text-amber-200">{{ tr(lvHint[0], lvHint[1]) }}</p><!-- 分かれ方の一行は手の名前のすぐ下 (送らずに見える、S-65c ⑨) -->
      <!-- カタリストの手はここで種類を替える (棚にカタリストが無い、10-22 13 通り組んだ #7) -->
      <div v-if="isCatalyst(held)" data-tree-hand-cats class="flex flex-wrap gap-1">
        <!-- 絵は相場に無く出ないので名前 (「のカタリスト」を省く、10-22 開発版で空の四角が並んだ) -->
        <button v-for="c in TREE_CATALYSTS" :key="c" type="button" data-tree-hand-cat :data-cat="c" class="min-h-7 rounded-md border px-2 text-[12px]" :class="c === held ? 'border-amber-300 bg-amber-500/20 text-amber-100' : 'border-white/10 hover:bg-white/10'" :aria-label="handName(c)" :aria-pressed="c === held" @mouseenter="shelfCardOn($event, c, shelfItem)" @mouseleave="shelfCardOff()" @click="held = c">{{ handName(c).replace(/のカタリスト$| Catalyst$/, "") }}</button>
      </div>
      <!-- フラクチャー: デイリーの印の時は確定・オーブ 3 個分 (D-03)、ほかはエンジンの乱数のまま (hand H6。前の決まりは 11-05 に撤回) -->
      <p v-if="isFracture" data-tree-hand-frac-rule class="text-[12px] opacity-70">{{ fracStopNote(s.data.value, t.doc.value, item, hand, onlyNow) ?? (sureFrac ? sureFracNote(s.data.value, item) : tr("固定できる MOD のどれか 1 つがゲームと同じ乱数で固定される。印の狙いが ✦ になれば当たり、ほかの MOD なら外れ。オーブは 1 回 1 個", "One of the mods that can be fractured is picked at random, as in the game. The marked mod becomes a hit; any other mod is a miss. 1 orb per use")) }}</p>
      <!-- 足す手: 当たりの箱にする狙いをチェック (複数可)。チェックした MOD ごとに当たり、どれも付かなければ外れ、0 個 = 狙い無し (10-25 オーナー) -->
      <TreeDivinePick v-if="divOn && item" :item="item" :aims="t.goals.value" :targets="divTargets" :fore-reset="divReset" :problem="problem" :start="(modId, vi) => (item ? divineStart(t.doc.value, boxId, item, { modId, vi }) : null)" @targets="divTargets = $event" @fore-reset="divReset = $event" @decide="ok" @cancel="release()" /> <TreeHeldPick v-if="hand && item" :box-id="boxId" :hand="hand" :item="item" />
      <div v-if="showAims && !phone" data-tree-hand-aims class="flex flex-col gap-1 text-[12px]">
        <span v-if="spam && !pickedAims.length" data-tree-hand-aim-need class="text-rose-200/90">{{ tr("狙う MOD を選んで", "Pick a target mod") }}</span>
        <span v-else-if="noMod" data-tree-hand-nomod class="opacity-80">{{ noModTitle() }}</span>
        <TreeAimOrNote v-else :plain='tr("狙う MOD (☑ の MOD ごとに当たりの箱を作る。どれか 1 つ付けば当たり)", "Target mods (one hit box per ☑ mod; any one landing is a hit)")' />
        <TreeAimRows :aims="ele2.rows((boneVeil || held === 'reveal' || addsRandomMod(held)) ? aimChoices.filter((a) => !extraOf(a)) : aimChoices)" :seconds="ele2.seconds.value" :singles="ele1.singles.value" :shown-of="(a, f) => ele1.shown(a, f, checked.includes(aimKey(a)))" @single="onSingle" :checked="checkedAims.map(aimKey)" :no-mod="noMod" :no-mod-title="noModTitle()" :free="freeShown" :frac-ids="item ? [...item.prefixes, ...item.suffixes].filter((m) => m.fractured).map((m) => m.modId) : []" @toggle="toggleAim"><template #mid><TreeAimLocked :rows="lockedAims" />
        <!-- 狙い無し (MOD とは排他。前はお告げの列の札、10-25 オーナー「狙い無しも左のチェックに付けるといいね」) -->
        <TreeVeilCheck v-if="boneVeil || held === 'reveal' || addsRandomMod(held)" :no-check="held === 'reveal' || addsRandomMod(held)" :plain="addsRandomMod(held)" :box-id="boxId" :item="item" :hand="hand" :model-value="veilOn || held === 'reveal'" :mode="boneMode" @mode="setBoneMode" @update:model-value="setVeil" @add="addPicked" :chosen="checkedAims.map((a) => ({ aim: a, label: t.aimLabel(a), extra: extraOf(a) }))" @drop="dropPicked" @swap="tiers.swap" :echo="echo" @echo="(v) => (omens = v ? [...omens.filter((o) => o !== ECHO), ECHO] : omens.filter((o) => o !== ECHO))" /></template>
        <label v-if="freeShown" data-tree-hand-free class="tap-row flex min-h-7 cursor-pointer items-center gap-2" :title="tr('狙い無し (空きを 1 つ埋めるだけ。当たり / 外れに分けない)', 'No target (just fill an open slot; no hit / miss split)')">
          <input data-ui="tree-hand-free" type="checkbox" :checked="freeOn" @change="toggleFree($event)" />{{ tr("狙い無し (何が付いても次へ)", "No target (anything counts)") }}
        </label></TreeAimRows>
      </div>
      <!-- 消去: 残したい MOD (10-27 オーナー)。既定は全部消えてよい = ✦ 以外は「n MOD 外れ MOD」、同じ形の箱になるまで消去の箱を並べる -->
      <TreeKeepList v-if="keepShow && !P27" :k="k" :adds="addLabels" />
      <p v-if="kind && !(divOn && divTargets.length < divNeed) && !fracStopNote(s.data.value, t.doc.value, item, hand, onlyNow)" class="text-[11px] opacity-70 pcv:truncate" :title="boxesLine">{{ tr("結果の箱", "Result boxes") }}: {{ boxesLine }}</p>
      <!-- 替える時は、消える箱の数を先に小さく (オーナー 10-22。1 つ戻す / Ctrl+Z で戻せる)。持ち直しは棚で別の物を押すだけ。決めるのはカードを押す -->
      <div class="flex min-h-[1lh] flex-wrap items-center gap-1.5 text-[11px]"><!-- ☑ を押すたびにこの行が出たり消えたりして窓が上下に揺れたので、1 行ぶんの高さをいつも取る (11-12 オーナー「絶対この2行のせいだろ」) -->
        <span v-if="problem && !divOn" data-tree-hand-problem class="text-[11px] text-rose-200/90">{{ tr(`この箱では打てない: ${problem}`, `Can't be used on this box: ${problem}`) }}</span>
        <span v-else-if="gone" data-tree-hand-gone class="text-[11px] text-rose-200/90">{{ tr(`替えると下の ${gone} 箱が消える (1 つ戻すで戻せる)`, `Replacing removes ${boxesEn(gone)} below (Undo restores)`) }}</span>
      </div>
    </div>
      </div>
    </div>

    <div data-tree-shelf class="pcv:min-w-[min(100%,320px)] pcv:flex-1 pcv:basis-0" @pointerdown="onShelfDown">
      <!-- カオススパムオーブ (シミュだけの札、レアの時だけ)。棚の札と同じ形 (ShelfButton の枠・絵・名前)、絵はカオスオーブそのまま、
           右上に「上級」「完全」と同じ形の札で「スパム」、見分けは札と枠の色だけ (10-25 オーナー、前の ↻ の印はこれに置き換え) -->
      <TreeRevealCard v-if="revealable" :on="held === 'reveal'" @hold="onShelfHold('reveal')" />
      <TreeCatPick :item="shelfItem" :held="held" @hold="onShelfHold" /><CurrencyShelf @hold="onShelfHold">
        <!-- 持った物に掛けられるお告げ = クラフト台と同じ部品と置き場 (HeldOmens.vue を持ったアイコンのすぐ下に重ねる。inline-held だと棚の一番下で見切れた、10-21 本物のマウス)。
             足す手は同じ欄に「狙い無し」(適当打ち、オーナー 10-22「お告げの欄の中に適当打ちがまだ無い」) -->
        <template v-if="omensAllowedFor(held).length || (!!held && isBone(held))" #held><HeldOmens><!-- アビスの反響は並びのお告げの 1 つ (骨を持つと既定で掛かる)。前は並びとは別の大きな札「アビスの反響」を置いていた (10-26 夜オーナー「でかいアイコンもある」) -->
        </HeldOmens></template>
      </CurrencyShelf>
    </div>
    <!-- スマホだけ: 持っている間は下に「使う」の帯 (カードの「下の帯の『使う』でも」の帯。カードまで戻らず親指で決められる、10-25 シミュ 29 の点検) -->
    <!-- 320 で帯の右が切れた (棚の並びの最小の幅で枠ごと広がった) ので、スマホの並びの列は最小 0。帯は窓の下の余白 (12px) まで下げて、下に棚が覗かないように -->
    <div v-if="held" data-tree-hand-use-bar class="sticky -bottom-3 z-10 -mx-3 -mb-3 border-t border-white/10 bg-[#0c0a08]/95 px-3 pb-5 pt-2 pcv:hidden">
      <p class="mb-1 break-words text-[12px] font-bold text-amber-100">{{ tr(`${handName(held)} を持っている`, `Holding ${handName(held)}`) }}</p>
      <button v-if="heldHelp.length && P27" type="button" data-tree-hand-help-toggle class="mb-1 min-h-9 text-[12px] text-[#c9b48a] underline decoration-white/20" :aria-expanded="helpOpen" @click="helpOpen = !helpOpen">{{ helpOpen ? tr("説明を閉じる ▴", "Hide details ▴") : tr("説明 ▾", "Details ▾") }}</button>
      <p v-if="heldHelp.length && (!P27 || helpOpen)" data-tree-hand-held-help class="mb-2 break-words text-[12px] leading-snug text-sim-body">{{ heldHelp.join(" ") }}</p>
      <!-- 狙いを選べる手は 2 つ: 狙い無し (今のチェック) のまま決める / 2 段目で狙いを選ぶ。繰り返しの手は 2 段目だけ -->
      <div v-if="showAims" class="flex gap-2">
        <!-- 左は普通の「キャンセル」(持った札を離す)、右は狙いを選ぶ (今の手を直す時は「狙いを再度選ぶ」)。10-27 オーナー「このまま決めるは日本語として変」 -->
        <button type="button" data-tree-hand-cancel class="g-btn !min-h-11 min-w-0 flex-1 whitespace-normal text-[14px] leading-tight" @click="release()">{{ tr("キャンセル", "Cancel") }}</button>
        <button type="button" data-tree-hand-aim-step class="g-btn-red !min-h-11 min-w-0 flex-1 whitespace-normal text-[14px] leading-tight" @click="aimStep = true">{{ current ? tr("使う (狙いを選び直す) ›", "Use (pick targets again) ›") : tr("使う (狙いを選ぶ) ›", "Use (pick targets) ›") }}</button>
      </div>
      <div v-else-if="keepShow && P27" class="flex gap-2">
        <button type="button" data-tree-hand-cancel class="g-btn !min-h-11 min-w-0 flex-1 whitespace-normal text-[14px] leading-tight" @click="release()">{{ tr("キャンセル", "Cancel") }}</button>
        <button type="button" data-tree-hand-keep-step class="g-btn-red !min-h-11 min-w-0 flex-1 whitespace-normal text-[14px] leading-tight" @click="keepStep = true">{{ tr("使う ›", "Use ›") }}</button>
      </div>
      <button v-else type="button" data-tree-hand-use class="g-btn-red min-h-11 w-full text-[15px]" :disabled="!!problem" @click="ok">{{ tr("使う (この手にする)", "Use (make it this craft)") }}</button>
    </div>
    <!-- スマホの 2 段目「当たりにする MOD」(画面いっぱい、持った物の手で付きうる狙いだけ)。手の窓 (スマホは画面いっぱい) の中に重ねる:
         body へ出すと手の窓から見て枠の外の押しになり、MOD を押すと窓ごと閉じた (10-27) -->
      <div v-if="phone && aimStep && held && showAims" data-tree-hand-aim-page class="fixed inset-0 z-[320] flex flex-col bg-sim-panel text-[14px]">
        <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-4 text-center">
          <p class="break-words text-[12px] text-sim-dim">{{ hand ? handLabel(hand) : handName(held) }}</p>
          <h2 class="mt-1 text-[17px] font-bold text-[#f0e4c8]">{{ tr("当たりにする MOD", "Mods that count as a hit") }}</h2>
          <p class="mt-1 break-words text-[12px] text-sim-dim"><template v-if="spam || noMod">{{ spam ? tr("当たるまで繰り返す手は、狙う MOD を 1 つ以上選ぶ", "For a repeat-until-hit craft, pick at least one target") : noModTitle() }}</template><TreeAimOrNote v-else big :plain='tr("☑ の MOD ごとに当たりの箱を作る。どれか 1 つ付けば当たり", "One hit box per ☑ mod; any one landing is a hit")' /></p>
          <div data-tree-hand-aims class="mt-3 flex flex-col gap-1.5 text-left">
            <TreeAimRows big :aims="ele2.rows(pagedAims)" :seconds="ele2.seconds.value" :singles="ele1.singles.value" :shown-of="(a, f) => ele1.shown(a, f, checked.includes(aimKey(a)))" @single="onSingle" :checked="checkedAims.map(aimKey)" :no-mod="noMod" :no-mod-title="noModTitle()" :free="freeShown" :frac-ids="item ? [...item.prefixes, ...item.suffixes].filter((m) => m.fractured).map((m) => m.modId) : []" @toggle="toggleAim"><template #mid><TreeAimLocked big :rows="lockedAims" />
            <TreeVeilCheck v-if="boneVeil || held === 'reveal' || addsRandomMod(held)" big :no-check="held === 'reveal' || addsRandomMod(held)" :plain="addsRandomMod(held)" :box-id="boxId" :item="item" :hand="hand" :model-value="veilOn || held === 'reveal'" :mode="boneMode" @mode="setBoneMode" @update:model-value="setVeil" @add="addPicked" :chosen="checkedAims.map((a) => ({ aim: a, label: t.aimLabel(a), extra: extraOf(a) }))" @drop="dropPicked" @swap="tiers.swap" :echo="echo" @echo="(v) => (omens = v ? [...omens.filter((o) => o !== ECHO), ECHO] : omens.filter((o) => o !== ECHO))" /></template>
            <label v-if="freeShown" data-tree-hand-free class="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-white/10 bg-black/20 px-3">
              <input data-ui="tree-hand-free" type="checkbox" class="size-5 shrink-0" :checked="freeOn" @change="toggleFree($event)" /><span class="min-w-0 break-words">{{ tr("狙い無し (何が付いても次へ)", "No target (anything counts)") }}</span>
            </label></TreeAimRows>
          </div>
          <div v-if="keepShow && !k.isRemove.value" class="mt-3 text-left"><h3 class="mb-1.5 text-[15px] font-bold text-[#f0e4c8]">{{ tr("残したい MOD", "Mods to keep") }}</h3><TreeKeepList big :k="k" /></div>
          <p v-if="kind && !fracStopNote(s.data.value, t.doc.value, item, hand, onlyNow)" class="mt-2 break-words text-[12px] opacity-70">{{ tr("結果の箱", "Result boxes") }}: {{ boxesLine }}</p>
          <p v-if="problem" class="mt-1 break-words text-[12px] text-rose-200/90">{{ tr(`この箱では打てない: ${problem}`, `Can't be used on this box: ${problem}`) }}</p>
        </div>
        <div class="flex gap-2 border-t border-white/10 px-3 py-2">
          <button type="button" data-tree-hand-aim-back class="g-btn !min-h-11 shrink-0 px-3" @click="aimStep = false">‹ {{ tr("戻る", "Back") }}</button>
          <button type="button" data-tree-hand-aim-go class="g-btn-red !min-h-11 min-w-0 flex-1 text-[15px]" :disabled="!!problem" @click="ok">{{ tr("決める", "Decide") }}</button>
        </div>
      </div>
    <!-- スマホの消去の 2 ページ目「残したい MOD」(aimStep のページと同じ形。上に ☑ の並び、一番下に全部消えてよい。10-27 昼オーナー) -->
      <div v-if="P27 && keepStep && held && keepShow" data-tree-hand-keep-page class="fixed inset-0 z-[320] flex flex-col bg-sim-panel text-[14px]">
        <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-4 text-center">
          <p class="break-words text-[12px] text-sim-dim">{{ hand ? handLabel(hand) : handName(held) }}</p>
          <h2 class="mt-1 text-[17px] font-bold text-[#f0e4c8]">{{ tr("残したい MOD", "Mods to keep") }}</h2>
          <p class="mt-1 break-words text-[12px] text-sim-dim">{{ tr("☑ の MOD が消えたら「狙いが消えた」。☑ の無い MOD は消えてもいい", "A ☑ mod removed = Target lost; unchecked mods may go") }}</p>
          <div class="mt-3"><TreeKeepList big :k="k" :adds="addLabels" /></div>
          <p v-if="kind && !fracStopNote(s.data.value, t.doc.value, item, hand, onlyNow)" class="mt-2 break-words text-[12px] opacity-70">{{ tr("結果の箱", "Result boxes") }}: {{ boxesLine }}</p>
          <p v-if="problem" class="mt-1 break-words text-[12px] text-rose-200/90">{{ tr(`この箱では打てない: ${problem}`, `Can't be used on this box: ${problem}`) }}</p>
        </div>
        <div class="flex gap-2 border-t border-white/10 px-3 py-2">
          <button type="button" data-tree-hand-keep-back class="g-btn !min-h-11 shrink-0 px-3" @click="keepStep = false">‹ {{ tr("戻る", "Back") }}</button>
          <button type="button" data-tree-hand-keep-go class="g-btn-red !min-h-11 min-w-0 flex-1 text-[15px]" :disabled="!!problem" @click="ok">{{ tr("決める", "Decide") }}</button>
        </div>
      </div>
    <!-- 「この手以降は削除されます」(スマホ、別の札を持った・狙いを変えた瞬間) -->
    <div v-if="warnOpen && goneNow > 0" data-tree-hand-warn class="fixed inset-0 z-[330] flex items-center justify-center bg-black/60 px-4">
      <div class="w-full max-w-sm rounded-xl border border-rose-400/60 bg-[#1d0f10] px-4 py-3 text-center">
        <p class="text-[16px] font-bold text-rose-100">{{ tr("この手以降は削除されます", "Everything after this craft will be removed") }}</p>
        <!-- 窓の数は実際に消える数 (S-57)。前の below は下の箱全部 (描かない通り抜けも) で、結果が同じ手でも n と出た (⑦ R1) -->
        <p data-tree-hand-warn-n :data-n="goneNow" class="mt-1 break-words text-[13px] text-[#e8d8c8]">{{ tr(`続けるとこの箱から下の ${goneNow} 箱が消えます (1 つ戻すで戻せる)`, `Continuing removes ${boxesEn(goneNow)} below this one (Undo restores them)`) }}<span data-tree-hand-warn-lane class="mt-1 block empty:hidden">{{ laneNoteOf(t.doc.value, boxId, hand, kind, hitAims, null, onlyNow) }}</span><span v-if="quitC" data-tree-hand-warn-quit-note class="mt-2 block font-bold text-amber-200">{{ tr(`ほかの箱にも削減の手が ${quitC.others} つ残っています。`, quitC.others === 1 ? "1 other frame still has a Whittling craft." : `${quitC.others} other frames still have a Whittling craft.`) }}</span></p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" data-tree-hand-warn-stop class="g-btn !min-h-11 flex-1" @click="warnOpen = false">{{ tr("やめる", "Cancel") }}</button>
          <button type="button" data-tree-hand-warn-go class="g-btn-red !min-h-11 flex-1" @click="warnOpen = false; use()">{{ quitC ? tr("この箱だけ替える", "Change this frame only") : tr("続ける", "Continue") }}</button><button v-if="quitC" type="button" data-tree-hand-warn-quit class="g-btn-red !min-h-11 basis-full" @click="warnOpen = false; armQuitAll(); use()">{{ tr(`削減を全部やめる (${quitC.frames} つの箱 → 1 つの箱)`, `Stop Whittling everywhere (${quitC.frames} frames → 1 box)`) }}</button>
        </div>
      </div>
    </div>
    <!-- 持っている物の絵をカーソルに付ける (エミュと同じ共有の部品、スマホは出ない。10-26 オーナー「パソコン版持ってるかわからんから…エミュと同じ仕様で」) -->
    <HeldCursor :src="held ? iconOf(held) : null" />
  </div>
</template>

