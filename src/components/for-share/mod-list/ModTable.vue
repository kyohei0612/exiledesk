<!--
  ModTable.vue — 「このベースに付く MOD」の表の土台 (共通管理 for-share、2026-10-23 オーナー: 両方の画面で一緒の部品は共通、画面ごとの物は差し込みで足す)。 (shared-ui U-12b・U-22・U-40b)
  エンジンの MOD 一覧 (modListFor) を、種類の節 (目次のタブ・検索) × プレフィックス / サフィックスの 2 列 × 1 系統 1 行で並べ、行を押すと段の表を開くだけ。
  画面ごとの物は持たない: エミュ (持った時の %・狙いのチェック・次の手で狙う・付ける・重みを直す) は views/craft-stage/StageModList.vue、
  シミュ (狙いにする) は views/simulator/tree/TreeGoalPage.vue が、下の props (数字の出し方) と slot (行・段の前後) で足す。
  見た目の決まりの出どころは前の StageModList.vue (2026-09-29〜) のコメントのまま。
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { isEssenceGroup, modListFor, rowHasModId, rowModIds, rowTopTier, sameModId, tagLabel, type ListRow, type ListTier, type ModGroup, type PatchData, type StageItem } from "../../../services/craft-stage/engine";
import { FACTION_TAGS, factionOf, groupLabelOf, runeEnOf, shownTags, TAG_STYLE } from "../../../services/craft-stage/mod-list";
import { fmtPct } from "../../../utils/format-pct";
import { tr } from "../../../i18n/lang";
import { keepPlace, revealOpened, scrollSectionTop, scrollToTop } from "../../../utils/keep-place";
import { useDismiss } from "../../../utils/use-dismiss";
import Disclosure from "../../ui/Disclosure.vue";
import DataNote from "../../ui/DataNote.vue";
import { essName, isGoldEss, sectionNote, srcMark, tierName, toneOf } from "./stage-mod-list-look";
import ModSrcIcon from "./ModSrcIcon.vue"; import ModText from "./ModText.vue"; import ModWords from "./ModWords.vue"; import { tabGlow } from "./mod-source";
import { blockedTitle, canRollNow, tierFreeShare } from "./use-held-shares";
import { TIER } from "../../../state/for-share/tier-word";
import { rowsAtLevel } from "./level-rows";
import { isPhoneShape } from "../../../utils/phone-shape"; import { PICK_CLOSE } from "./pick-close";
import { rowFamilyNames, sameFamilyRows, type SameRow } from "./family-names"; import { modRowOf } from "./mod-row-of";
import { useNameTip } from "./use-name-tip"; import ModNameTip from "./ModNameTip.vue"; import { useSearchHit } from "./use-search-hit";
/** ティアの列の幅: 「ティア」が 1 行で入る分 (段・英語の T は前のまま) */
const tierW = tr(TIER.length > 1 ? "w-9" : "w-6", "w-6");
/** 右の 3 列 (出やすさ・ティア・Lv) は見出しと値を真ん中揃えに (オーナー 10-28「真ん中ぞろえにしてくれるかズレてる」、tierWord と同じスイッチ) */
const COL = "text-center";

export interface ModSection { g: ModGroup; sid: string; label: string; rune: string | null; socketed: boolean; count: number; columns: Array<{ side: "prefix" | "suffix"; title: string; items: ListRow[]; top: number }> }
/** 何行かを 1 行に畳む (U-12i。シミュの完成形の「いずれかの元素耐性」= 火・冷気・雷)。members = 畳む行の ListRow.id (開いた時はこの順)、share = 0〜1 */
export interface ModFold { key: string; members: readonly string[]; text: string; tags?: readonly string[]; share: number }

const props = withDefaults(defineProps<{
  data: PatchData | null;
  item: StageItem | null;
  /** 重ねの窓の中 (目次の帯の左右の余白を詰めない時は false) */
  overlay?: boolean;
  /** 行の % (既定 = 出やすさ = 同じ側の重みの割合。今は付かない行は 0) */
  share?: (r: ListRow) => number;
  /** 段の % の文字 (既定 = 出やすさを段の重みで割った物) */
  tierShare?: (r: ListRow, t: ListTier) => string;
  /** 行・段を薄くする (既定 = 同じ系統が付いている・差していないルーン) */
  rowDim?: (r: ListRow) => boolean;
  tierDim?: (r: ListRow, t: ListTier) => boolean;
  /** 薄くする行・段 (rowDim・tierDim の答え) を薄くせず出さない。行が 0 の節は見出しごと出さない (U-12d、スイッチ modHide は渡す側で見る) */
  hideDim?: boolean;
  rowTitle?: (r: ListRow) => string | undefined;
  tierTitle?: (r: ListRow, t: ListTier) => string | undefined;
  shareTitle?: (r: ListRow) => string;
  /** % の列の見出しと色 (sky = 持っている物の確率) */
  shareHead?: string;
  tone?: "amber" | "sky";
  /** 節を下へ回す (既定 = 差していないルーンの節) */
  sectionLate?: (sec: ModSection) => boolean;
  /** 「↑ クラフトへ」のボタン (渡した時だけ出す) */
  toCraft?: () => void;
  /** 開いた段の表を閉じない所 (行から出る小窓など) */
  keepOpen?: readonly string[];
  /** 出す種類 (既定 = 全部。次の手で狙うの窓は打って付く種類だけ) */
  groups?: readonly ModGroup[];
  /** 選んでいる行に印を付ける (次の手で狙うの窓) */
  rowOn?: (r: ListRow) => boolean;
  /** 行の「付いている」の札を呼ぶ側の見方で出す (シミュの箱の品 = 狙いの窓と同じ判定、layout J5)。渡さなければ r.on */
  onOf?: (r: ListRow) => boolean;
  /** 選んでいる段 (狙い・付ける)。T4 以下なら段の表を最初から全部開く (U-34) */
  tierOn?: (r: ListRow, t: ListTier) => boolean;
  /** 段の行をスマホ・狭い列でも 1 行のまま (差し込みが小さいボタン 1 つの時。文だけ折る) */
  tierOneLine?: boolean;
  /** 留まる目次の帯を上端から空ける px (既定 0。シミュの完成形の設定は 12 = ページの留まる物の top-3 と同じ、2026-11-03 ブラック 36)。空きは帯の色の影で埋める (下の行が透けた、11-03 オーナー) */
  stickTop?: number;
  /** 畳む行 (U-12i)。その列で一番上に来る仲間の位置に 1 行、▸ で仲間の行を字下げで下に並べる。slot fold-tier (ティアの列)・fold-lead (行の左) */
  folds?: readonly ModFold[];
  /** 選んでいる畳む行に印を付ける (rowOn と同じ見た目) */
  foldOn?: (f: ModFold) => boolean;
  /** 畳む行を開かせない (U-12i2、デイリーの MOD 一覧の窓)。▸ を出さず押せない、% と棒は仲間の行の今の % (share) の合計 */
  foldShut?: boolean;
  /** アイテムレベルで段を絞る (U-12l)。一般の節の段を MOD レベル ≤ maxLevel だけに (tierOn の段は残す)、段が残らない行は出さない */
  maxLevel?: number;
  /** 差しているルーンの特殊 MOD の行を一般の節に混ぜ、行にルーンの名前の札 (U-12n、MOD 一覧の窓の「特殊 MOD」オン)。差していないルーンは今どおり別の節 */
  runeMix?: boolean;
  /** ルーンの節の札 (コルの狩り 11 など) に付ける ON / OFF (U-12n)。ja = ルーンの名前。null = 付けない。ON の札は混ぜた後も残し、押すと一般の節へ */
  runeSwitch?: (ja: string) => { on: boolean; why: string | null; icon?: string | null } | null;
  runeToggle?: (ja: string) => void;
  /** % の列と後ろの棒を出さない (U-12t、シミュの後から打つ発現の窓)。ティア・Lv の列はそのまま */ noShare?: boolean; /** その部位のブラッド MOD の節も出す (0%、エミュの MOD 一覧だけ。12-14) */ blood?: boolean;
}>(), { overlay: false, stickTop: 0, shareHead: undefined, tone: "amber", keepOpen: () => ["[data-helptip-pop]"] });
const rows = computed(() => {
  const all = props.data && props.item ? modListFor(props.data, props.item, { blood: props.blood }) : [];
  // アイテムレベルで一般の節を絞り、文・Lv・出やすさも残った段で (U-12l)
  return props.maxLevel == null ? all : rowsAtLevel(all, props.maxLevel, props.tierOn);
});
/** 今は付かない行は 0% (骨を持っていない時の式、use-held-shares の canRollNow) */
const cannowBase = (r: ListRow): boolean => canRollNow(r, false);
const shareOf = (r: ListRow): number => (props.share ? props.share(r) : cannowBase(r) ? r.share : 0);
const dimOf = (r: ListRow): boolean => (props.rowDim ? props.rowDim(r) : r.blocked || (r.group === "rune" && !r.socketed));
const tierDimOf = (r: ListRow, t: ListTier): boolean => (props.tierDim ? props.tierDim(r, t) : !!t.blockedBy);
/** 出す段 (hideDim の時は薄くする段を外す、U-12d) */
const tiersOf = (r: ListRow): ListTier[] => (props.hideDim ? r.tiers.filter((t) => !tierDimOf(r, t)) : r.tiers);
const tierShareText =(r: ListRow, t: ListTier): string => (props.tierShare ? props.tierShare(r, t) : !cannowBase(r) ? "0%" : tierFreeShare(r, t));
const colTop = (items: readonly ListRow[]): number => Math.max(0.0001, ...items.map(shareOf));
const pct = (x: number): string => fmtPct(x);
/** MOD 名のホバー = 名前 + 系統の正式名 (U-12o)。畳む行は仲間の行の系統を全部。スイッチ modSameFamily は「同一ファミリー」= 同じ系統の別の行の文 (オーナー 12-01) */
const rowFams = (r: ListRow): string[] => rowFamilyNames(props.data, r);
const foldFams = (f: ModFold, items: readonly ListRow[]): string[] => [...new Set(items.filter((x) => f.members.includes(x.id)).flatMap(rowFams))];
const same = (mine: ListRow[]): readonly (string | SameRow)[] | null => sameFamilyRows(props.data, rows.value, mine, props.item?.cls.category === "Jewels"); // 同一ファミリー U-12q・1 MOD 1 行・出どころの絵 U-12q2 (12-02)
const nameTip = useNameTip(); // 自前の吹き出し (U-12o)。名前の所は title を空にしてブラウザの文と二重にしない

/** 畳む行 (U-12i): 開いている畳む行の key */
const foldOpen = ref(new Set<string>());
/** 列の 1 行: f あり = 畳む行 (r は一番上の仲間)、sub = 開いた畳む行の下の仲間 */
type ViewEntry = { r: ListRow; f: ModFold | null; sub: boolean };
const foldOf = (id: string): ModFold | undefined => props.folds?.find((f) => f.members.includes(id));
/** 列の並び: 仲間の行は一番上に来る仲間の位置に畳む行 1 つ、開いていれば仲間を下に (仲間が 1 つも無い畳む行は出さない) */
function viewOf(items: readonly ListRow[]): ViewEntry[] {
  if (!props.folds?.length) return items.map((r) => ({ r, f: null, sub: false }));
  const out: ViewEntry[] = [];
  const done = new Set<string>();
  for (const r of items) {
    const f = foldOf(r.id);
    if (!f) { out.push({ r, f: null, sub: false }); continue; }
    if (done.has(f.key)) continue;
    done.add(f.key);
    out.push({ r, f, sub: false });
    if (!props.foldShut && foldOpen.value.has(f.key)) for (const id of f.members) { const m = items.find((x) => x.id === id); if (m) out.push({ r: m, f: null, sub: true }); }
  }
  return out;
}
/** 畳んだ後の系統の数 */
const foldedLen = (items: readonly ListRow[]): number => viewOf(items).filter((e) => !e.sub).length;
/** 棒の 100% (畳む行の % も入れる) */
const foldShare = (f: ModFold, items: readonly ListRow[]): number => (props.foldShut ? items.filter((r) => f.members.includes(r.id)).reduce((n, r) => n + shareOf(r), 0) : f.share);
const barTop = (items: readonly ListRow[]): number => Math.max(colTop(items), ...viewOf(items).map((e) => (e.f ? foldShare(e.f, items) : 0)));
function toggleFold(key: string, ev: Event): void {
  keepPlace(ev.currentTarget as Element, () => { const n = new Set(foldOpen.value); if (n.has(key)) n.delete(key); else n.add(key); foldOpen.value = n; });
}
/** 仲間の行へ飛ぶ時は畳む行を開く */
function openFoldOf(id: string): void { if (props.foldShut) return; const f = foldOf(id); if (f && !foldOpen.value.has(f.key)) foldOpen.value = new Set([...foldOpen.value, f.key]); }

/** 節の並び (既定)。普通 → ルーン → 冒涜 → 創生の樹など → 異界 → エッセンス (2026-10-11 オーナー)・ブラッド (blood を渡した時だけ、12-14)。エッセンスはマジック用とレア用を 1 つの節に */
const GROUPS: ModGroup[] = ["normal", "rune", "desecrated", "special", "otherworldly", "essence", "blood"];
/** 混ぜる行 (U-12n): 差しているルーンの行は一般の節に */
const mixed = (r: { group: ModGroup; socketed?: boolean }): boolean => !!props.runeMix && r.group === "rune" && !!r.socketed;
const inGroup = (r: { group: ModGroup; socketed?: boolean }, g: ModGroup): boolean => (mixed(r) ? g === "normal" : r.group === g || (g === "essence" && isEssenceGroup(r.group)));
const useGroups = computed(() => (props.groups ? GROUPS.filter((g) => props.groups!.includes(g)) : GROUPS));
const counts = computed(() => Object.fromEntries(GROUPS.map((g) => [g, rows.value.filter((r) => inGroup(r, g)).length])) as Record<ModGroup, number>);
const query = ref(""); useSearchHit(() => listEl.value, query); // 当たった字に色 (U-12r5、要望 72ff8a12)
// 検索欄は U-12r4 で戻した (オーナー 12-06 夜)。下の金の案内は文字の幅の目立つ札 (U-12r2、12-02、styles/mod-source.css)
/** U-12r3 (オーナー 12-02。0.1.857 で本番入りしたスイッチ essFamilyRows は 12-05 に片付けた G-56): 見出しの「出やすさ」を「確率」に。同じ系統をまとめたエッセンスの行は MOD ごとにエッセンスの札 (ModText)、行の後ろの 1 つの札は出さない */
const multi = (r: ListRow): boolean => rowModIds(r).length > 1, subOf = (r: ListRow, id: string): ListRow => modRowOf(r, id, props.item), onMod = (r: ListRow, id: string): boolean => (props.onOf ? props.onOf(subOf(r, id)) : subOf(r, id).on), rowOnTag = (r: ListRow): boolean => (props.onOf ? props.onOf(r) : r.on) && !(multi(r) && rowModIds(r).some((id) => onMod(r, id))), essEach = (r: ListRow): boolean => multi(r) && isEssenceGroup(r.group), modTags = (id: string): string[] => { const m = props.data?.mods.get(id); return m ? shownTags(m.displayTags ?? m.tags) : []; }, essMore = (r: ListRow): string => (new Set(tiersOf(r).flatMap((t) => (t.essence ? [t.essence.en] : []))).size > 1 ? tr("他", " +") : ""); // まとめた行は MOD ごとにタグ (オーナー 12-02「タグとかちがうからね擦傷」)。段の表のエッセンスが 2 種類以上なら札に「他」(12-02「精神のエッセンス他みたいな名前に」)
/** 開いている段の表 (種類:系統) */
const expanded = ref<string | null>(null);
const listEl = ref<HTMLElement | null>(null);
// 開いた段の表は行の外を押す・Esc で閉じる (押した物には届ける。2026-10-22 オーナー「キャンセルは枠の外をクリックで」)
// 棚・帯のカレンシーやお告げの札 (ShelfButton の data-rec="shelf:…") を押して持ち替えても閉じない (U-12g、スイッチ tierKeepHeld、
// オーナー 11-13「ティア開いた状態でカレンシー持ち直した際閉じちゃうから開けっ放しでおｋ」)。同じ系統が新しい表にもあれば開いたまま
useDismiss(() => !!expanded.value, [() => (expanded.value ? listEl.value?.querySelector<HTMLElement>(`[data-row-key="${CSS.escape(expanded.value)}"]`) : null), ...props.keepOpen.map((q) => () => document.querySelector<HTMLElement>(q))], () => { expanded.value = null; }, { swallow: false, keep: '[data-rec^="mod:"], [data-rec^="shelf:"]' });
/** 少しの間光らせる行・枠で囲む段 (カードから飛んで来た時、jumpTo) */
const flashKey = ref<string | null>(null);
let flashTimer: ReturnType<typeof setTimeout> | undefined;
const jumped = ref<{ key: string; modId: string; rank: string | null } | null>(null);
const isJumpTier = (key: string, modId: string, rank: string): boolean => !!jumped.value && jumped.value.key === key && sameModId(jumped.value.modId, modId) && jumped.value.rank === rank;

const SHOWN_TIERS = 3;
const moreOpen = ref<string | null>(null);
watch(expanded, () => { moreOpen.value = null; });
function tierView(key: string, r: ListRow): { shown: ListTier[]; rest: number; forced: boolean } {
  const all = tiersOf(r);
  // 付かない段を隠す表 (hideDim) で T1〜T3 が全部隠れた時は、残った段の上から 3 段を出す (U-34、11-16)
  const top = all.some((t) => t.tier <= SHOWN_TIERS) ? all.filter((t) => t.tier <= SHOWN_TIERS) : all.slice(0, SHOWN_TIERS);
  const deep = all.filter((t) => !top.includes(t));
  const forced = deep.some((t) => props.tierOn?.(r, t) || isJumpTier(key, t.modId ?? r.id, t.rank));
  return { shown: forced || moreOpen.value === key ? all : top, rest: deep.length, forced };
}
/** もっと見る / たたむ。押したボタンは画面の同じ所に残す (U-24) */
function toggleMore(key: string, e: Event): void {
  keepPlace(e.currentTarget as Element, () => { moreOpen.value = moreOpen.value === key ? null : key; });
}

/** 選び終える手 (小窓の付け方の項目 PICK_CLOSE、U-12m。全部の画面で 1 つの決まり) を押したら、画面の側の処理の後で段の表を閉じる。押した行は画面の同じ所に残す。小窓 (付け方) は body にあるので document で受ける */
function onPicked(e: MouseEvent): void {
  const key = expanded.value;
  if (!key || !(e.target instanceof Element) || !e.target.closest(PICK_CLOSE)) return;
  setTimeout(() => {
    if (expanded.value !== key) return;
    keepPlace(listEl.value?.querySelector(`[data-row-key="${CSS.escape(key)}"] [data-rec^="mod:"]`), () => { expanded.value = null; });
  });
}
onMounted(() => document.addEventListener("click", onPicked, true));
onBeforeUnmount(() => document.removeEventListener("click", onPicked, true));
/** 行を押して段の表を開く / 閉じる。押した行は画面の同じ所に残し、表はその下に開く。開いた時は行と段の表が全部見える所まで送る (2026-10-19) */
function toggleRow(key: string, ev: MouseEvent): void {
  const row = (ev.currentTarget as HTMLElement).closest("[data-row-key]"); keepPlace(ev.currentTarget as HTMLElement, () => { expanded.value = expanded.value === key ? null : key; }); if (expanded.value === key) revealOpened(row);
}
/** 種類ごとの節 (中身のある物だけ)。ルーンの特殊 MOD はルーンごとに別の節で、見出しはルーンの名前 (2026-10-04 オーナー) */
const sections = computed((): ModSection[] => {
  const q = query.value.trim();
  const parts: Array<{ g: ModGroup; sid: string; label: string; rune: string | null }> = useGroups.value.filter((g) => counts.value[g]).flatMap((g): Array<{ g: ModGroup; sid: string; label: string; rune: string | null }> =>
    g === "rune"
      ? [...new Set(rows.value.filter((r) => r.group === "rune" && !mixed(r)).map((r) => r.runeJa ?? ""))].map((ja) => ({ g, sid: `rune:${ja}`, label: tr(ja, runeEnOf(ja)), rune: ja }))
      : [{ g, sid: g as string, label: groupLabelOf(g, props.item), rune: null as string | null }],
  );
  return parts.map(({ g, sid, label, rune }): ModSection => {
    const all = rows.value.filter((r) => inGroup(r, g) && (rune == null || r.runeJa === rune));
    const list = all.filter((r) => !(props.hideDim && dimOf(r)) && (!q || r.text.toLowerCase().includes(q.toLowerCase()) || r.tags.some((t) => TAG_STYLE[t]?.ja.includes(q) || t.replace(/_/g, " ").includes(q.toLowerCase()))));
    const columns = (["prefix", "suffix"] as const).map((side) => {
      const items = list.filter((r) => r.side === side).sort((a, b) => b.share - a.share || b.topLevel - a.topLevel);
      return { side, title: side === "prefix" ? tr("プレフィックス", "Prefix") : tr("サフィックス", "Suffix"), items, top: Math.max(0.0001, ...items.map((r) => r.share)) };
    });
    const socketed = rune != null && all.some((r) => r.socketed);
    return { g, sid, label, rune, socketed, count: foldedLen(list), columns };
  })
    // 検索で 0 件の節は出さない。hideDim で行が 0 になった節も出さない (U-12d)
    .filter((sec) => (!q || sec.count) && (!props.hideDim || sec.count))
    // 既定は GROUPS の並び。下へ回す節 (sectionLate) は一番下へ
    .map((sec, i) => ({ sec, i, off: props.sectionLate ? props.sectionLate(sec) : sec.rune != null && !sec.socketed }))
    .sort((a, b) => Number(a.off) - Number(b.off) || a.i - b.i)
    .map((x) => x.sec);
});
/**
 * 目次の札 = 節ごと + ON / OFF の付くルーンで節の無い物 (U-12n)。ON で一般に混ぜたルーン (押すと一般の節へ)・カレンシーのオンで節が隠れたルーンも札を残し、ON / OFF を押せるようにする
 */
const tocTabs = computed(() => {
  const own = sections.value.map((sec) => ({ sid: sec.sid, go: sec.sid, label: sec.label, count: sec.count, rune: sec.rune, g: sec.g }));
  if (!props.runeSwitch) return own;
  const has = new Set(own.map((t) => t.rune));
  const rest = [...new Set(rows.value.filter((r) => r.group === "rune" && r.runeJa && !has.has(r.runeJa) && props.runeSwitch!(r.runeJa)).map((r) => r.runeJa!))];
  return [...own, ...rest.map((ja) => ({ sid: `rune-on:${ja}`, go: props.runeSwitch!(ja)?.on ? "normal" : `rune:${ja}`, label: tr(ja, runeEnOf(ja)), count: foldedLen(rows.value.filter((r) => r.group === "rune" && r.runeJa === ja)), rune: ja as string | null, g: "rune" as ModGroup }))];
});
const switchOf = (ja: string | null) => (ja != null && props.runeSwitch ? props.runeSwitch(ja) : null);
/** 目次: タブを押すとその節へスクロール。スクロールに合わせて今見ている節のタブを光らせる */
const sectionEls = new Map<string, HTMLElement>();
const active = ref<string>("normal");
function jump(g: string): void {
  active.value = g;
  if (phone && secClosed.value.has(g)) toggleSec(g);
  void nextTick(() => {
    const el = sectionEls.get(g);
    if (el && listEl.value) scrollSectionTop(el, listEl.value, tocH.value ? tocEl.value : null);
  });
}
/** スマホ: 種類の節は見出しを押して畳める。全部開いた状態が既定 (2026-10-26 オーナー「基本スマホは省略したらダメ」。前は普通だけ開いていた)、検索中は全部開く */
const phone = isPhoneShape();
/** 節の見出しの青の札 (U-18)。ジュエルは全部の節、ほかは一般・ルーン・冒涜専用・異界 (11-09 オーナー「ジュエルに関しては注意書きないし一般に」「全部それで」) */
const noteOf = (sec: ModSection) => props.item?.cls.category === "Waystones" ? null : sectionNote(sec.g, !!sec.rune, props.item?.cls.category === "Jewels"); // ウェイストーンは節の札なし (重みはみな同じ = 一覧の頭の札、M-16d)
const secClosed = ref(new Set<string>());
function toggleSec(sid: string): void {
  const n = new Set(secClosed.value);
  if (n.has(sid)) n.delete(sid); else n.add(sid);
  secClosed.value = n;
}
const secShown = (sid: string): boolean => !phone || !!query.value.trim() || !secClosed.value.has(sid);
let io: IntersectionObserver | null = null;
function observe(): void {
  io?.disconnect();
  io = new IntersectionObserver((entries) => {
    const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    const g = seen ? ([...sectionEls].find(([, el]) => el === seen.target)?.[0] ?? null) : null;
    if (g) active.value = g;
  }, { rootMargin: "-20% 0px -70% 0px" });
  for (const el of sectionEls.values()) io.observe(el);
}
watch(sections, () => void nextTick(observe), { immediate: true });
const tocEl = ref<HTMLElement | null>(null);
const tocH = ref(0);
const measureToc = (): void => { const el = tocEl.value; tocH.value = el && getComputedStyle(el).position === "sticky" ? el.offsetHeight : 0; };
let tocRo: ResizeObserver | null = null;
watch(tocEl, (el) => { tocRo?.disconnect(); if (el) { tocRo = new ResizeObserver(measureToc); tocRo.observe(el); measureToc(); } });
onBeforeUnmount(() => { io?.disconnect(); tocRo?.disconnect(); });
function setSection(g: string, el: unknown): void {
  if (el instanceof HTMLElement) sectionEls.set(g, el);
  else sectionEls.delete(g);
}
/** まとめた行の段は MOD ごとにタグが違うので、段の表の行にその段の MOD のタグを出す (2026-10-18 オーナー) */
/**
 * 段の表は入れている列の幅で組み方を変える (モンキー 10-27 夕の 10: シミュの完成の MOD で PC の半分の列にエッセンス名・ボタン 2 つが並び、MOD の文が 1 文字幅の縦書きになった)。
 * 列 42rem 未満 = エッセンス名を文の下へ (スマホと同じ)、32rem 未満 = 行を折り返して差し込みのボタンは 2 段目いっぱいに (スマホと同じ)
 */
/**
 * U-12j (スイッチ modOneLine、オーナー 11-15「折り曲げて2行にしたくない」「やすさとティア逆だし右詰め」): PC は系統の行・畳む行の名前を 1 行で後ろを「…」(乗せると全文)。
 * 段の表は数を見出しと同じ並び・位置 (出やすさ・ティア・Lv) の 1 つの td に入れ、差し込みのボタン (tier-actions) は文と数の間。スマホ・狭い列はボタンを 2 段目へ (order-last)
 */
/** U-12j3 (スイッチ wordPhrase、オーナー「修正」): 名前と段の文は言葉の切れ目で折る (日本語だけ効く。英語は今までどおり) */
const PHRASE = "[word-break:auto-phrase]";
// 文は切らずに poe2db と同じく幅いっぱいで折り返し (句の切れ目で折らない)、札は文の後ろに続けて (オーナー 12-02、styles/mod-source.css の .mod-row-flow)
const wrapCls = "mod-row-flow";
function tierRowShape(): string[] {
  const one = props.tierOneLine;
  return [one ? "vo:items-center vo:[&>[data-tier-text]~td:not([data-tier-end])]:order-last" : "vo:flex-wrap vo:[&>[data-tier-text]~td:not([data-tier-end])]:order-last vo:[&>[data-tier-text]~td:not([data-tier-end])]:basis-full",
    !one ? "@max-lg/tcol:flex @max-lg/tcol:flex-wrap @max-lg/tcol:[&>[data-tier-text]~td:not([data-tier-end])]:order-last @max-lg/tcol:[&>[data-tier-text]~td:not([data-tier-end])]:basis-full" : ""];
}
/**
 * U-12k (スイッチ factionChips、オーナー 11-18「クルガルなのにMOD一覧に勢力が出てないからアマナムつければいいと誤解しちゃう」→ 案 A):
 * 勢力の混ざる冒涜の系統は見出しに混ざる勢力の札を全部 (アマナム → クルガル → ウラマン の順)、段の行にその段の MOD の勢力の札。
 * 札は全部の行で MOD の文の後ろ・タグの先頭 (オーナー 11-19「MODのケツでいいタグの配置　MOD名が見えん」)
 */
const factionsOf = (tags: readonly string[]): string[] => FACTION_TAGS.filter((f) => tags.includes(f));
const rowFactions = (r: ListRow): string[] => {  return factionsOf(r.tags); };
/** 勢力の混ざる行: 札が 2〜3 つ増えて名前が切れるので、名前に 1 行目を丸ごと渡し、勢力の札とタグは 2 行目 (オーナー 11-19「MOD名が見えん」) */
const mixedRow = (r: ListRow): boolean => factionsOf(r.tags).length > 1;
const tierFaction = (r: ListRow, t: ListTier): string | null => {
  if (!mixedRow(r) || !t.modId) return null;
  const m = props.data?.mods.get(t.modId);
  return m ? factionOf([...(m.displayTags ?? []), ...m.tags]) : null;
};
const tierTags = (r: ListRow, t: ListTier): string[] => { if (!t.modId || sameModId(t.modId, r.id) && r.tiers.every((u) => sameModId(u.modId ?? "", t.modId!))) return []; const m = props.data?.mods.get(t.modId); return m ? shownTags(m.displayTags ?? m.tags) : []; };

/**
 * その MOD の行のある節・行を探して開き、一気に送って少し光らせる (カードの MOD を押した時。2026-10-10 オーナー「MOD をクリックしたらその MOD のあるとこまでスクロール」)。
 * rank = アイテムに付いている段 (その段だけ枠で囲む)。見つかれば true
 */
function jumpTo(modId: string, rank: string | null): boolean {
  query.value = "";
  const hit = sections.value.flatMap((sec) => sec.columns.flatMap((c) => c.items.map((r) => ({ sec, r })))).find(({ r }) => sameModId(r.id, modId) || rowHasModId(r, modId));
  if (!hit) return false;
  const key = `${hit.sec.sid}:${hit.r.id}`;
  if (phone && secClosed.value.has(hit.sec.sid)) toggleSec(hit.sec.sid);
  openFoldOf(hit.r.id);
  active.value = hit.sec.sid;
  expanded.value = key;
  jumped.value = { key, modId, rank };
  void nextTick(() => requestAnimationFrame(() => {
    scrollToTop(listEl.value?.querySelector(`[data-row-key="${CSS.escape(key)}"]`) ?? null, "auto", "center");
    flashKey.value = key;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => (flashKey.value = null), 1400);
  }));
  return true;
}
/** その MOD の行の段の表を開く (送らず、見えるまでだけ。検索はそのまま)。見つかれば true */
function openRow(rowId: string): boolean {
  for (const sec of sections.value) for (const c of sec.columns) if (c.items.some((r) => r.id === rowId)) {
    const key = `${sec.sid}:${rowId}`;
    openFoldOf(rowId);
    expanded.value = key;
    void nextTick(() => revealOpened(listEl.value?.querySelector(`[data-row-key="${CSS.escape(key)}"]`)));
    return true;
  }
  return false;
}
defineExpose({ jumpTo, jump, openRow, counts, sections });
</script>

<template>
  <div ref="listEl" data-mod-list class="@container text-[12px]">
    <!-- 目次 (押すとその種類までスクロール。スクロールしても上に残る) と検索。スマホは検索を目次の横送りの外 -->
    <input v-model="query" type="search" :placeholder="tr('文面やタグで探す (例: 耐性、ライフ)', 'Search text or tags')" class="mb-2 w-full rounded-lg border border-white/15 bg-black/30 px-2 py-1.5 pcv:hidden" />
    <div ref="tocEl" data-mod-toc :style="stickTop ? { top: `${stickTop}px`, boxShadow: `0 -${stickTop}px 0 0 var(--exile-color-panel-toc)` } : undefined" class="sticky top-0 z-10 -mx-3 mb-4 flex flex-wrap items-center gap-1.5 bg-panel-toc/95 px-3 py-1.5 backdrop-blur vo:static vo:flex-nowrap vo:overflow-x-auto">
      <button v-if="props.toCraft" type="button" class="tbtn mr-1 vo:shrink-0" :title="tr('アイテムのカードへ戻る', 'Back to the item')" data-ui="modtable-to-craft" @click="props.toCraft()">{{ tr("↑ クラフトへ", "↑ Craft") }}</button>
      <!-- 節の切り替えはほかのタブと同じ .g-tab (2026-10-18 オーナーの UI 点検)。細い帯に合うよう低く -->
      <template v-for="t in tocTabs" :key="t.sid">
        <!--
          ルーンの札の ON / OFF (U-12n、MOD 一覧の窓)。前の「特殊 MOD」の段の札の見た目 (オーナー 11-29 夜「ONOFFがついたやつのがすきだったな。逆輸入して」):
          1 つの枠にルーンの絵・名前・数・ON / OFF。ON の間は光る枠と紫の ON。名前の所を押すと節へ、ON / OFF の所を押すと切り替え。1 つの塊なので帯の折り返しで分かれない
        -->
        <span v-if="switchOf(t.rune)" data-toc-tab data-rune-tab :aria-label="t.label" v-bind="tabGlow(t.g, t.rune ? runeEnOf(t.rune) : null)" class="g-tab !min-h-[28px] !gap-1 !pl-1.5 !pr-2 !text-[12px] vo:shrink-0" :class="[switchOf(t.rune)!.on ? 'on' : '', switchOf(t.rune)!.why ? 'opacity-40' : '']">
          <button type="button" role="tab" :aria-selected="active === t.sid" data-ui="modtable-tab" class="inline-flex min-w-0 items-center gap-1.5" @click="jump(t.go)">
            <img v-if="switchOf(t.rune)!.icon" :src="switchOf(t.rune)!.icon!" alt="" class="size-5 shrink-0 object-contain" />
            {{ t.label }} <span class="rounded-full bg-black/25 px-1.5 text-[11px] tabular-nums">{{ t.count }}</span>
          </button>
          <button type="button" :data-rune-on="t.rune" :aria-pressed="switchOf(t.rune)!.on" :disabled="!!switchOf(t.rune)!.why" class="shrink-0 rounded-sm px-1 text-[10px] font-bold leading-[14px]" :class="[switchOf(t.rune)!.on ? 'bg-violet-500/70 text-white' : 'bg-black/40 text-[var(--exile-color-text-tertiary)]', switchOf(t.rune)!.why ? 'cursor-not-allowed' : '']" :title="switchOf(t.rune)!.why ?? tr(`押すと${t.label}を差した形で、特殊 MOD を一般の表に混ぜて見る (もう一度で OFF)`, `Press to view as if ${t.label} were socketed: its mods join the General list (press again for OFF)`)" @click="props.runeToggle?.(t.rune!)">{{ switchOf(t.rune)!.on ? "ON" : "OFF" }}</button>
        </span>
        <button v-else type="button" role="tab" :aria-selected="active === t.sid" class="g-tab !min-h-[28px] !px-4 !text-[13px] vo:shrink-0" :class="active === t.sid ? 'on' : ''" :data-src="srcMark(t.g)" v-bind="tabGlow(t.g, t.rune ? runeEnOf(t.rune) : null)" @click="jump(t.go)">
          <ModSrcIcon :g="t.g" :rune="t.rune" :jewel="props.item?.cls.category === 'Jewels'" class="mr-1" />{{ t.label }} <span class="ml-0.5 rounded-full bg-black/25 px-1.5 text-[11px] tabular-nums">{{ t.count }}</span>
        </button>
      </template>
      <slot name="toc-extra" />
      <input v-model="query" type="search" :placeholder="tr('文面やタグで探す (例: 耐性、ライフ)', 'Search text or tags')" class="ml-auto w-60 rounded-lg border border-white/15 bg-black/30 px-2 py-0.5 vo:hidden" />
    </div>
    <!-- 検索欄の代わりの案内 (スイッチ modJumpHint、オーナー 12-01)。金の枠で目立たせる -->
    <p data-mod-jump-hint class="mod-jump-hint2">{{ tr("上の枠を押すと、その欄へ飛べます。", "Press a box above to jump to that section.") }}</p>
    <slot name="notes" />

    <p v-if="query.trim() && !sections.length" data-mod-none class="py-4 text-center opacity-50">{{ tr("見つかりません", "No matches") }}</p>
    <!-- hideDim で全部の節が消えた時 (例: MOD が上限まで付いた品で高貴を持つ) は一言 (U-12d、オーナー 11-13「出そうか」) -->
    <p v-else-if="props.hideDim && !query.trim() && !sections.length" data-mod-empty class="py-4 text-center opacity-50">{{ tr("付けられる MOD はありません", "No mods can be added") }}</p>
    <section data-mod-sec v-for="sec in sections" :key="sec.sid" :ref="(el) => setSection(sec.sid, el)" class="mb-4 scroll-mt-12">
      <h3 class="mb-3 mt-1 flex flex-wrap items-center gap-2 text-[13px] font-bold vo:min-h-11 vo:cursor-pointer" @click="phone && toggleSec(sec.sid)">
        <span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5" :class="toneOf(sec).tab"><ModSrcIcon :g="sec.g" :rune="sec.rune" :jewel="props.item?.cls.category === 'Jewels'" class="-ml-1" />{{ sec.label }}</span>
        <span data-chip="count" class="font-normal opacity-50">{{ sec.count }} {{ tr("系統", "groups") }}</span>
        <span v-if="sec.rune" class="font-normal opacity-60">{{ sec.socketed ? tr("はめている", "Socketed") : tr("差していないので 0% (付ければルーンも差す)", "Not socketed, so 0% (adding one also sockets the rune)") }}</span>
        <!-- 重みが公開されていない欄は、こちらが入れた重みの出どころを青の札で。押すと出どころ (2026-10-09 オーナー、11-08「注意書きはE」U-46) -->
        <DataNote v-if="noteOf(sec)" :text="noteOf(sec)!.short" :detail="noteOf(sec)!.detail" />
        <span v-else-if="sec.g === 'special'" class="font-normal opacity-60">{{ tr(`創生の樹・ハンドラップ専用の MOD · カレンシーでは付かない · ${TIER}の表の「付ける」で手で付けるだけ`, "Mods exclusive to the Genesis Tree and Wraps · Cannot roll from currency · Add them manually with “Add” in the tier table") }}</span>
        <Disclosure tag="span" kind="section" :open="secShown(sec.sid)" class="ml-auto font-normal pcv:hidden" />
      </h3>
      <!-- プレ・サフィの左右は一覧の幅で決める (窓が狭い小さいパソコンは縦に積む。2026-10-11 オーナー) -->
      <div v-if="secShown(sec.sid)" class="grid gap-3 @4xl:grid-cols-2">
        <div v-for="col in sec.columns" :key="col.side" class="min-w-0" :class="'@container/tcol'">
          <p data-mod-col-head class="mb-1 flex items-baseline gap-2 border-b border-white/10 pb-1 pr-2" :class="'sticky z-[5] bg-panel-toc/95 pt-0.5'" :style="{ top: `${tocH + (tocH ? stickTop : 0)}px` }">
            <slot name="col-lead" :col="col" />
            <b class="whitespace-nowrap text-[var(--exile-color-text-primary)]">{{ col.title }}</b>
            <span data-chip="count" class="whitespace-nowrap text-[var(--exile-color-text-tertiary)]">{{ foldedLen(col.items) }} {{ tr("系統", "groups") }}</span>
            <span class="ml-auto flex gap-1 text-[11px] text-[var(--exile-color-text-tertiary)]"><span v-if="!noShare" data-chip="share" class="w-14 whitespace-nowrap" :class="[COL, props.tone === 'sky' ? 'text-sky-200' : '']">{{ props.shareHead ?? tr("確率", "Chance") }}</span><span data-chip="tier" class="whitespace-nowrap" :class="[COL, tierW]">{{ tr(TIER, "T") }}</span><span data-chip="lv" class="w-7" :class="COL">Lv</span></span>
          </p>
          <!-- hideDim で片側の行が全部消えた時は、枠 (見出しと列) はそのまま・中は空 (U-12d、オーナー 11-12「プレサフィだけは非表示でもそのまま枠は残しておいてくれただ何もないけど」) -->
          <p v-if="!col.items.length && !props.hideDim" class="py-2 opacity-40">{{ tr("無し", "None") }}</p>
          <template v-for="{ r, f, sub } in viewOf(col.items)" :key="f ? `fold:${f.key}` : r.id">
          <!-- 畳む行 (U-12i): ▸ で仲間の行を下に開く。ティアの列は差し込み (段のプルダウン)、Lv は「‐」。棒は行の後ろに敷く -->
          <div v-if="f" class="mb-1" :data-fold-key="f.key">
            <div class="relative flex items-center gap-0 overflow-hidden rounded-md" :class="props.foldOn?.(f) ? 'bg-[rgba(163,52,42,0.30)] ring-1 ring-[var(--exile-color-border-brass)]' : ''" @pointerenter="nameTip.enter($event, f.text, () => foldFams(f, col.items), () => same(col.items.filter((x) => f.members.includes(x.id))))" @pointermove="!nameTip.tip.value && nameTip.enter($event, f.text, () => foldFams(f, col.items), () => same(col.items.filter((x) => f.members.includes(x.id))))" @pointerleave="nameTip.leave()" @pointerdown="nameTip.leave()">
              <span v-if="!noShare" class="pointer-events-none absolute inset-y-0 left-0" :class="toneOf(sec).bar" :style="{ width: `${(foldShare(f, col.items) / barTop(col.items)) * 100}%` }" />
              <slot name="fold-lead" :fold="f" />
              <button type="button" :data-rec="`fold:${f.key}`" :aria-expanded="foldShut ? undefined : foldOpen.has(f.key)" :disabled="foldShut" class="relative min-w-0 flex-1 rounded-md px-2 py-1 text-left transition" :class="foldShut ? 'cursor-default' : 'hover:bg-white/[0.05]'" @click="toggleFold(f.key, $event)">
                <span class="flex min-w-0 items-center gap-x-1 gap-y-0.5 leading-tight" :class="wrapCls">
                  <span v-if="!foldShut" class="w-3 shrink-0 text-[10px] text-[var(--exile-color-text-tertiary)]" aria-hidden="true">{{ foldOpen.has(f.key) ? "▾" : "▸" }}</span>
                  <span class="mr-0.5 min-w-0 text-[13px] text-stage-mod" title="" @pointerdown="nameTip.leave()"><ModText :text="f.text" /></span>
                  <span v-for="g in f.tags ?? []" :key="g" class="shrink-0 whitespace-nowrap rounded-sm px-1 py-px text-[10px] leading-none" :class="TAG_STYLE[g]?.cls">{{ tagLabel(g) }}</span>
                </span>
              </button>
              <span class="relative flex shrink-0 items-center gap-1 pr-2 tabular-nums">
                <span v-if="!noShare" data-chip="share" class="w-14 text-[13px] font-bold" :class="[COL, props.tone === 'sky' ? 'text-sky-200' : 'text-amber-100']">{{ pct(foldShare(f, col.items)) }}</span>
                <!-- U-12j: Lv の「‐」は出さず、差し込み (段の選び・付ける) を行の右端へ詰める (オーナー 11-15「いずれかはレベルのとこ無視で右詰め」) -->
                <span class="flex min-w-6 whitespace-nowrap text-[12px]" :class="'justify-end'"><slot name="fold-tier" :fold="f" /></span>
              </span>
            </div>
          </div>
          <div v-else class="mb-1" :data-row-key="`${sec.sid}:${r.id}`" :class="[flashKey === `${sec.sid}:${r.id}` ? 'row-jump' : '', 'scroll-mt-8', sub ? 'ml-5' : '']">
            <!-- 1 系統 1 行。後ろの棒が % (列の一番大きい物を 100%) -->
            <div class="flex items-center gap-0" :class="props.rowOn?.(r) ? 'rounded-md bg-[rgba(163,52,42,0.30)] ring-1 ring-[var(--exile-color-border-brass)]' : ''">
            <slot name="row-lead" :row="r" />
            <button
              type="button"
              :data-rec="`mod:${r.id}`"
              class="relative min-w-0 flex-1 overflow-hidden rounded-md px-2 py-1 text-left transition hover:bg-white/[0.05]"
              :class="[dimOf(r) ? 'opacity-40' : '', expanded === `${sec.sid}:${r.id}` ? 'bg-white/[0.06]' : '']"
              :title="props.rowTitle ? props.rowTitle(r) : r.blocked ? blockedTitle(r) : undefined"
              @click="toggleRow(`${sec.sid}:${r.id}`, $event)" @pointerenter="nameTip.enter($event, r.text, () => rowFams(r), () => same([r]))" @pointermove="!nameTip.tip.value && nameTip.enter($event, r.text, () => rowFams(r), () => same([r]))" @pointerleave="nameTip.leave()" @pointerdown="nameTip.leave()"
            >
              <span v-if="!noShare" class="pointer-events-none absolute inset-y-0 left-0" :class="toneOf(sec).bar" :style="{ width: `${(shareOf(r) / barTop(col.items)) * 100}%` }" />
              <!-- タグは MOD 名の横に細く、右は poe2db と同じく % ・ 段の数 (緑) ・ 一番上の段のレベル (灰) を数字だけ (2026-10-04 オーナー) -->
              <span class="relative flex items-center gap-2">
                <!-- タグはアイテムの札と同じ色の札。入らなければ次の行へ折り返して全部見せる (2026-10-19 オーナー) -->
                <span class="flex min-w-0 flex-1 items-center gap-x-1 gap-y-0.5 leading-tight" :class="mixedRow(r) ? 'flex-wrap' : wrapCls">
                  <!-- 勢力 (アマナム・クルガル・ウラマン) は文の頭に札で (2026-10-16 オーナー)。factionChips の時は文の後ろ・タグの先頭 (U-12k、オーナー 11-19「MODのケツでいい」) -->
                  <span class="mr-0.5 min-w-0 text-[13px] text-stage-mod" :class="mixedRow(r) ? 'pcv:basis-full' : ''" title="" @pointerdown="nameTip.leave()"><ModText :row="r" :text="r.text" :ess-each="essEach(r)" :tags-of="multi(r) ? modTags : undefined"><template #mod-end="{ modId }"><template v-if="multi(r)"><span v-if="onMod(r, modId)" data-on-each class="ml-1 inline-block whitespace-nowrap rounded-sm bg-emerald-500/25 px-1 py-px align-[1px] text-[10px] leading-none text-emerald-200">{{ tr("付いている", "On item") }}</span><slot name="row-tag" :row="subOf(r, modId)" /></template></template></ModText></span>
                  <span v-for="f in rowFactions(r)" :key="f" data-faction class="shrink-0 whitespace-nowrap rounded-sm px-1 py-px text-[10px] leading-none" :class="TAG_STYLE[f]?.cls">{{ tagLabel(f) }}</span>
                  <span v-for="g in multi(r) ? [] : shownTags(r.tags)" :key="g" class="shrink-0 whitespace-nowrap rounded-sm px-1 py-px text-[10px] leading-none" :class="TAG_STYLE[g]?.cls">{{ tagLabel(g) }}</span>
                  <span v-if="mixed(r) && r.runeJa" data-rune-chip class="shrink-0 whitespace-nowrap rounded-sm border border-violet-400/50 bg-violet-500/15 px-1 py-px text-[10px] leading-none text-violet-100">{{ tr(r.runeJa, runeEnOf(r.runeJa)) }}</span>
                  <span v-if="essName(r, props.item) && !essEach(r)" data-ess-tag :data-ess-perfect="r.group === 'perfect_essence' && isGoldEss(rowTopTier(r)?.essence?.en) || undefined" class="shrink-0 whitespace-nowrap rounded-sm border border-sky-400/40 px-1 py-px text-[10px] leading-none text-sky-200">⚗ {{ essName(r, props.item) }}{{ essMore(r) }}</span>
                  <span v-if="rowOnTag(r)" class="shrink-0 whitespace-nowrap rounded-sm bg-emerald-500/25 px-1 py-px text-[10px] leading-none text-emerald-200">{{ tr("付いている", "On item") }}</span>
                  <slot v-if="!multi(r)" name="row-tag" :row="r" /><!-- まとめた行は MOD ごとに ModText の後ろ (mod-end、12-17) -->
                </span>
                <span class="flex shrink-0 items-center gap-1 tabular-nums">
                  <slot name="row-badge" :row="r" />
                  <span v-if="!noShare" data-chip="share" class="w-14 text-[13px] font-bold" :class="[COL, props.tone === 'sky' ? 'text-sky-200' : 'text-amber-100']" :title="props.shareTitle ? props.shareTitle(r) : (r.group === 'desecrated' || r.group === 'otherworldly') ? tr('骨を使わないと付かない', 'Only rolls via a Bone') : tr('確率 (同じ側の重みの割合)','Chance (share of weight on the same side)')">{{ pct(shareOf(r)) }}</span>
                  <span data-chip="tier" class="text-[12px] text-[var(--exile-color-text-secondary)]" :class="[COL, tierW]" :title="tr(`${TIER}の数 ${tiersOf(r).length}`, `Tiers: ${tiersOf(r).length}`)">{{ tiersOf(r).length }}</span>
                  <span data-chip="lv" class="w-7 text-[12px] text-[var(--exile-color-text-tertiary)]" :class="COL" :title="tr(`T1 の MOD レベル ${r.topLevel}`, `T1 mod level: ${r.topLevel}`)">{{ r.topLevel }}</span>
                </span>
              </span>
            </button>
            </div>
            <template v-if="expanded === `${sec.sid}:${r.id}`">
              <slot name="row-open" :row="r" />
              <table class="mt-1 w-full text-[11px]">
                <tbody>
                  <tr v-for="t in tierView(`${sec.sid}:${r.id}`, r).shown" :key="`${t.modId ?? r.id}:${t.rank}`" class="group border-b border-white/5 vo:flex" :class="[...tierRowShape(), tierDimOf(r, t) ? 'opacity-35' : '', isJumpTier(`${sec.sid}:${r.id}`, t.modId ?? r.id, t.rank) ? 'bg-amber-400/15 outline outline-2 outline-amber-300/80' : '']" :title="props.tierTitle ? props.tierTitle(r, t) : t.blockedBy ? blockedTitle(t) : undefined">
                    <slot name="tier-lead" :row="r" :tier="t" />
                    <td data-tier-text class="py-0.5 text-stage-mod vo:min-w-0 vo:flex-1" :class="['@max-lg/tcol:min-w-0 @max-lg/tcol:flex-1', 'pl-2', PHRASE]"><ModWords :text="t.text" /><span v-if="tierFaction(r, t)" data-tier-faction class="ml-1 inline-block whitespace-nowrap rounded-sm px-1 py-px align-[1px] text-[10px] leading-none" :class="TAG_STYLE[tierFaction(r, t)!]?.cls">{{ tagLabel(tierFaction(r, t)!) }}</span><span v-for="g in tierTags(r, t)" :key="g" class="ml-1 inline-block whitespace-nowrap rounded-sm px-1 py-px align-[1px] text-[10px] leading-none" :class="TAG_STYLE[g]?.cls">{{ tagLabel(g) }}</span><span v-if="isJumpTier(`${sec.sid}:${r.id}`, t.modId ?? r.id, t.rank)" data-jump-tier class="ml-1.5 rounded-sm bg-amber-400/25 px-1 py-px text-[10px] leading-none text-amber-100">{{ tr("付いている", "On item") }}</span><span v-if="t.essence" data-ess-chip :data-ess-perfect="isGoldEss(t.essence.en) || undefined" class="ml-1 inline-block whitespace-nowrap rounded-sm border border-sky-400/40 px-1 py-px align-[1px] text-[10px] leading-none text-sky-200">⚗ {{ tr(t.essence.ja, t.essence.en) }}</span></td>
                    <!-- 段の名前 (Zaffre など) は英語しか無いので出さない。エッセンスの節はエッセンスの名前なので出す (2026-10-18 オーナー) -->
                    <template v-if="t.essence" />
                    <td v-else-if="isEssenceGroup(r.group)" class="py-0.5 pl-2 opacity-60 vo:hidden">{{ tierName(r, t.name) }}</td>
                    <slot name="tier-actions" :row="r" :tier="t" />
                    <!-- U-12j2 (tierNumFit): 横並び (スマホ・狭い列) の時は w-px を外して中身の幅に (前は 1px の欄から数が左の文へはみ出して重なった) -->
                    <td data-tier-end class="w-px whitespace-nowrap py-0.5 pr-2 vo:ml-auto vo:shrink-0" :class="['@max-lg/tcol:ml-auto @max-lg/tcol:shrink-0', 'vo:w-auto @max-lg/tcol:w-auto']">
                      <span class="flex items-center justify-end gap-1 tabular-nums">
                        <span v-if="!noShare" data-chip="share" class="w-14 opacity-80" :class="[COL, props.tone === 'sky' ? 'text-sky-200' : '']" :title="t.weight ? tr(`重み ${t.weight}`, `Weight ${t.weight}`) : undefined">{{ tierShareText(r, t) }}</span>
                        <span data-chip="tier" class="font-bold text-amber-200" :class="[COL, tierW]">{{ t.rank }}</span>
                        <span data-chip="lv" class="w-7 opacity-70" :class="COL">{{ t.ilvl }}</span>
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div v-if="tierView(`${sec.sid}:${r.id}`, r).rest && !tierView(`${sec.sid}:${r.id}`, r).forced" class="flex justify-center py-0.5" data-tier-more>
                <Disclosure :open="moreOpen === `${sec.sid}:${r.id}`" :rest="tierView(`${sec.sid}:${r.id}`, r).rest" class="min-h-7 rounded-md px-3 hover:bg-white/5 vo:min-h-10 vo:w-full vo:justify-center" @click.stop="toggleMore(`${sec.sid}:${r.id}`, $event)" />
              </div>
            </template>
          </div>
          </template>
        </div>
      </div>
    </section>
    <ModNameTip :tip="nameTip.tip.value" />
  </div>
</template>

<!-- 段の行のボタン (tbtn) の見た目は styles/game-ui.css (11-27 に寄せた)。目次の折り返しはエミュ・シミュの表で同じなので scoped にしない -->
<style>
/* 目次はどの幅でも折り返して全部見せる (横送りで右の札が隠れない、U-53c・スイッチ fitWidth) */
:root:root [data-mod-toc] { flex-wrap: wrap; overflow-x: visible; }
:root:root [data-mod-toc] > button { flex-shrink: 1; min-width: 0; max-width: 100%; white-space: normal; text-align: left; } /* 目次より長い札 (320 の「創生の樹など (カレンシーでは付かない)」) は字を折る */
</style>

<style scoped>
/* カードから飛んで来た行: ふわっと金に (付いた瞬間の光り方と同じ色) */
.row-jump { animation: row-jump 1.4s ease-out; border-radius: 6px; }
@keyframes row-jump { 0% { background: rgba(250, 204, 21, 0); } 15% { background: rgba(250, 204, 21, 0.18); } 100% { background: rgba(250, 204, 21, 0); } }
</style>
