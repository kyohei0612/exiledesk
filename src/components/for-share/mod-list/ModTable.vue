<!--
  ModTable.vue — 「このベースに付く MOD」の表の土台 (共通管理 for-share、2026-10-23 オーナー: 両方の画面で一緒の部品は共通、画面ごとの物は差し込みで足す)。
  エンジンの MOD 一覧 (modListFor) を、種類の節 (目次のタブ・検索) × プレフィックス / サフィックスの 2 列 × 1 系統 1 行で並べ、行を押すと段の表を開くだけ。
  画面ごとの物は持たない: エミュ (持った時の %・狙いのチェック・次の手で狙う・付ける・重みを直す) は views/craft-stage/StageModList.vue、
  シミュ (狙いにする) は views/simulator/tree/TreeGoalPage.vue が、下の props (数字の出し方) と slot (行・段の前後) で足す。
  見た目の決まりの出どころは前の StageModList.vue (2026-09-29〜) のコメントのまま。
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { isEssenceGroup, modListFor, tagLabel, type ListRow, type ListTier, type ModGroup, type PatchData, type StageItem } from "../../../services/craft-stage/engine";
import { FACTION_TAGS, factionOf, groupLabelOf, runeEnOf, shownTags, TAG_STYLE } from "../../../services/craft-stage/mod-list";
import { fmtPct } from "../../../utils/format-pct";
import { tr } from "../../../i18n/lang";
import { keepPlace, revealOpened, scrollSectionTop, scrollToTop } from "../../../utils/keep-place";
import { useDismiss } from "../../../utils/use-dismiss";
import Disclosure from "../../ui/Disclosure.vue";
import DataNote from "../../ui/DataNote.vue";
import { flag } from "../../../web/release-flags";
import { essName, sectionNote, tierName, toneOf } from "./stage-mod-list-look";
import { blockedTitle, canRollNow, tierFreeShare } from "./use-held-shares";
import { TIER } from "../../../state/for-share/tier-word";
import { isPhoneWidth } from "../../../utils/use-phone";
/** ティアの列の幅: 「ティア」が 1 行で入る分 (段・英語の T は前のまま) */
const tierW = tr(TIER.length > 1 ? "w-9" : "w-6", "w-6");
/** 右の 3 列 (出やすさ・ティア・Lv) は見出しと値を真ん中揃えに (オーナー 10-28「真ん中ぞろえにしてくれるかズレてる」、tierWord と同じスイッチ) */
const COL = flag("tierWord") ? "text-center" : "text-right";
/** hideDim で全部消えた時の一言 (U-12d、開発版だけ) */
const MOD_NONE = flag("modNone");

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
  /**
   * 段の表の中で 1 つを選び終える手 (押した後に段の表を閉じる)。既定 = シミュの「狙いにする」(まだ選んでいない段)・エミュの狙いの窓の「確率を見る」・付け方の窓の項目。
   * 段の中で選び直す物 (含む)・印の付け外し (フラクチャー)・選んだ物を外す手 (.on をもう一度) は閉じない (2026-10-24 オーナー「動きは全部共通に」)
   */
  closeAfter?: string;
  /** 出す種類 (既定 = 全部。次の手で狙うの窓は打って付く種類だけ) */
  groups?: readonly ModGroup[];
  /** 選んでいる行に印を付ける (次の手で狙うの窓) */
  rowOn?: (r: ListRow) => boolean;
  /** 行の「付いている」の札を呼ぶ側の見方で出す (シミュの箱の品 = 狙いの窓と同じ判定、S-145h)。渡さなければ r.on */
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
}>(), { overlay: false, stickTop: 0, shareHead: undefined, tone: "amber", keepOpen: () => ["[data-helptip-pop]"], closeAfter: '[data-mod-pick]:not(.on), [data-rec="aim-decide"], [data-mod-add-menu] [role="menuitem"]:not([aria-disabled="true"])' });

const rows = computed(() => (props.data && props.item ? modListFor(props.data, props.item) : []));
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

/** 節の並び (既定)。普通 → ルーン → 冒涜 → 創生の樹など → 異界 → エッセンス (2026-10-11 オーナー)。エッセンスはマジック用とレア用を 1 つの節に */
const GROUPS: ModGroup[] = ["normal", "rune", "desecrated", "special", "otherworldly", "essence"];
const inGroup = (r: { group: ModGroup }, g: ModGroup): boolean => r.group === g || (g === "essence" && isEssenceGroup(r.group));
const useGroups = computed(() => (props.groups ? GROUPS.filter((g) => props.groups!.includes(g)) : GROUPS));
const counts = computed(() => Object.fromEntries(GROUPS.map((g) => [g, rows.value.filter((r) => inGroup(r, g)).length])) as Record<ModGroup, number>);
const query = ref("");
/** 開いている段の表 (種類:系統) */
const expanded = ref<string | null>(null);
const listEl = ref<HTMLElement | null>(null);
// 開いた段の表は行の外を押す・Esc で閉じる (押した物には届ける。2026-10-22 オーナー「キャンセルは枠の外をクリックで」)
// 棚・帯のカレンシーやお告げの札 (ShelfButton の data-rec="shelf:…") を押して持ち替えても閉じない (U-12g、スイッチ tierKeepHeld、
// オーナー 11-13「ティア開いた状態でカレンシー持ち直した際閉じちゃうから開けっ放しでおｋ」)。同じ系統が新しい表にもあれば開いたまま
const KEEP_ON_HOLD = flag("tierKeepHeld");
useDismiss(() => !!expanded.value, [() => (expanded.value ? listEl.value?.querySelector<HTMLElement>(`[data-row-key="${CSS.escape(expanded.value)}"]`) : null), ...props.keepOpen.map((q) => () => document.querySelector<HTMLElement>(q))], () => { expanded.value = null; }, { swallow: false, keep: KEEP_ON_HOLD ? '[data-rec^="mod:"], [data-rec^="shelf:"]' : '[data-rec^="mod:"]' });
/** 少しの間光らせる行・枠で囲む段 (カードから飛んで来た時、jumpTo) */
const flashKey = ref<string | null>(null);
let flashTimer: ReturnType<typeof setTimeout> | undefined;
const jumped = ref<{ key: string; modId: string; rank: string | null } | null>(null);
const isJumpTier = (key: string, modId: string, rank: string): boolean => !!jumped.value && jumped.value.key === key && jumped.value.modId === modId && jumped.value.rank === rank;

/** 段の表は MOD ごとに T1〜T3 だけ、T4 以下は「もっと見る」で開く (U-34、オーナー 11-05「T４以下は　長くなって邪魔でしょ」)。選んでいる段・飛んで来た段が T4 以下なら最初から全部 */
const TIER_MORE = flag("tierMore");
const SHOWN_TIERS = 3;
const moreOpen = ref<string | null>(null);
watch(expanded, () => { moreOpen.value = null; });
function tierView(key: string, r: ListRow): { shown: ListTier[]; rest: number; forced: boolean } {
  const all = tiersOf(r);
  if (!TIER_MORE) return { shown: all, rest: 0, forced: false };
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

/** 選び終える手 (closeAfter) を押したら、画面の側の処理の後で段の表を閉じる。押した行は画面の同じ所に残す。小窓 (付け方) は body にあるので document で受ける */
function onPicked(e: MouseEvent): void {
  const key = expanded.value;
  if (!key || !flag("tierClose") || !(e.target instanceof Element) || !e.target.closest(props.closeAfter)) return;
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
/** 検索中の節の数は絞った後の数、0 件の節は出さない (スイッチ aimTable、モンキー 10-31「31 系統のまま」) */
const SEARCH_FIT = flag("aimTable");
/** 種類ごとの節 (中身のある物だけ)。ルーンの特殊 MOD はルーンごとに別の節で、見出しはルーンの名前 (2026-10-04 オーナー) */
const sections = computed((): ModSection[] => {
  const q = query.value.trim();
  const parts: Array<{ g: ModGroup; sid: string; label: string; rune: string | null }> = useGroups.value.filter((g) => counts.value[g]).flatMap((g): Array<{ g: ModGroup; sid: string; label: string; rune: string | null }> =>
    g === "rune"
      ? [...new Set(rows.value.filter((r) => r.group === "rune").map((r) => r.runeJa ?? ""))].map((ja) => ({ g, sid: `rune:${ja}`, label: tr(ja, runeEnOf(ja)), rune: ja }))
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
    return { g, sid, label, rune, socketed, count: foldedLen(SEARCH_FIT || props.hideDim ? list : all), columns };
  })
    // 検索で 0 件の節は出さない。hideDim で行が 0 になった節も出さない (U-12d)
    .filter((sec) => (!SEARCH_FIT || !q || sec.count) && (!props.hideDim || sec.count))
    // 既定は GROUPS の並び。下へ回す節 (sectionLate) は一番下へ
    .map((sec, i) => ({ sec, i, off: props.sectionLate ? props.sectionLate(sec) : sec.rune != null && !sec.socketed }))
    .sort((a, b) => Number(a.off) - Number(b.off) || a.i - b.i)
    .map((x) => x.sec);
});
/** 目次: タブを押すとその節へスクロール。スクロールに合わせて今見ている節のタブを光らせる */
const sectionEls = new Map<string, HTMLElement>();
const active = ref<string>("normal");
function jump(g: string): void {
  active.value = g;
  if (phone && secClosed.value.has(g)) toggleSec(g);
  void nextTick(() => {
    const el = sectionEls.get(g);
    if (!flag("tocJump")) { scrollToTop(el); return; }
    if (el && listEl.value) scrollSectionTop(el, listEl.value, tocH.value ? tocEl.value : null);
  });
}
/** スマホ: 種類の節は見出しを押して畳める。全部開いた状態が既定 (2026-10-26 オーナー「基本スマホは省略したらダメ」。前は普通だけ開いていた)、検索中は全部開く */
const phone = isPhoneWidth();
/** 節の見出しの青の札 (U-18)。ジュエルは全部の節、ほかは一般・ルーン・冒涜専用・異界 (11-09 オーナー「ジュエルに関しては注意書きないし一般に」「全部それで」) */
const noteOf = (sec: ModSection) => sectionNote(sec.g, !!sec.rune, props.item?.cls.category === "Jewels");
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
/** 列の見出し (出やすさ・段・Lv) は目次の帯のすぐ下に留める (2026-10-23 モンキー 14「% の右の 2 つの数字に説明が無い」= 送ると見出しが消えていた)。スマホは目次が留まらないので 0 */
const STICKY_HEAD = flag("monkey1023");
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
/** 段ごとの付けるエッセンス・合金の名前 (エンジンの ListTier.essence。PC は横の列、スマホは文の下。本番はスイッチ essTier が入るまで前の段の名前) */
const ESS_TIER = flag("essTier");
/**
 * 段の表は入れている列の幅で組み方を変える (モンキー 10-27 夕の 10: シミュの完成の MOD で PC の半分の列にエッセンス名・ボタン 2 つが並び、MOD の文が 1 文字幅の縦書きになった)。
 * 列 42rem 未満 = エッセンス名を文の下へ (スマホと同じ)、32rem 未満 = 行を折り返して差し込みのボタンは 2 段目いっぱいに (スマホと同じ)
 */
const NARROW = flag("tierNarrow");
/** 段の行のエッセンス名は行の札と同じ枠付きのチップで文の後ろへ続け、入らなければ次の行の頭 (U-12b、スイッチ essChip。オーナー 10-29「枠は必要だねどのみち」) */
const ESS_CHIP = flag("essChip");
/**
 * U-12j (スイッチ modOneLine、オーナー 11-15「折り曲げて2行にしたくない」「やすさとティア逆だし右詰め」): PC は系統の行・畳む行の名前を 1 行で後ろを「…」(乗せると全文)。
 * 段の表は数を見出しと同じ並び・位置 (出やすさ・ティア・Lv) の 1 つの td に入れ、差し込みのボタン (tier-actions) は文と数の間。スマホ・狭い列はボタンを 2 段目へ (order-last)
 */
const ONE = flag("modOneLine");
const NUM_FIT = flag("tierNumFit");
/** U-12j3 (スイッチ wordPhrase、オーナー「修正」): 名前と段の文は言葉の切れ目で折る (日本語だけ効く。英語は今までどおり) */
const PHRASE = flag("wordPhrase") ? "[word-break:auto-phrase]" : "";
const nameCls = [ONE ? "md:truncate" : "", PHRASE].join(" ");
const wrapCls = ONE ? "flex-wrap md:flex-nowrap" : "flex-wrap";
function tierRowShape(): string[] {
  const one = props.tierOneLine;
  if (!ONE) return [one ? "max-md:items-center" : "max-md:flex-wrap max-md:[&>[data-tier-end]~td]:basis-full", NARROW && !one ? "@max-lg/tcol:flex @max-lg/tcol:flex-wrap @max-lg/tcol:[&>[data-tier-end]~td]:basis-full" : ""];
  return [one ? "max-md:items-center max-md:[&>[data-tier-text]~td:not([data-tier-end])]:order-last" : "max-md:flex-wrap max-md:[&>[data-tier-text]~td:not([data-tier-end])]:order-last max-md:[&>[data-tier-text]~td:not([data-tier-end])]:basis-full",
    NARROW && !one ? "@max-lg/tcol:flex @max-lg/tcol:flex-wrap @max-lg/tcol:[&>[data-tier-text]~td:not([data-tier-end])]:order-last @max-lg/tcol:[&>[data-tier-text]~td:not([data-tier-end])]:basis-full" : ""];
}
/**
 * U-12k (スイッチ factionChips、オーナー 11-18「クルガルなのにMOD一覧に勢力が出てないからアマナムつければいいと誤解しちゃう」→ 案 A):
 * 勢力の混ざる冒涜の系統は見出しに混ざる勢力の札を全部 (アマナム → クルガル → ウラマン の順)、段の行にその段の MOD の勢力の札。
 * 札は全部の行で MOD の文の後ろ・タグの先頭 (オーナー 11-19「MODのケツでいいタグの配置　MOD名が見えん」)
 */
const FACTIONS = flag("factionChips");
const factionsOf = (tags: readonly string[]): string[] => FACTION_TAGS.filter((f) => tags.includes(f));
const rowFactions = (r: ListRow): string[] => { if (!FACTIONS) { const f = factionOf(r.tags); return f ? [f] : []; } return factionsOf(r.tags); };
/** 勢力の混ざる行: 札が 2〜3 つ増えて名前が切れるので、名前に 1 行目を丸ごと渡し、勢力の札とタグは 2 行目 (オーナー 11-19「MOD名が見えん」) */
const mixedRow = (r: ListRow): boolean => FACTIONS && factionsOf(r.tags).length > 1;
const tierFaction = (r: ListRow, t: ListTier): string | null => {
  if (!mixedRow(r) || !t.modId) return null;
  const m = props.data?.mods.get(t.modId);
  return m ? factionOf([...(m.displayTags ?? []), ...m.tags]) : null;
};
const tierTags = (r: ListRow, t: ListTier): string[] => { if (!t.modId || t.modId === r.id && r.tiers.every((u) => u.modId === t.modId)) return []; const m = props.data?.mods.get(t.modId); return m ? shownTags(m.displayTags ?? m.tags) : []; };

/**
 * その MOD の行のある節・行を探して開き、一気に送って少し光らせる (カードの MOD を押した時。2026-10-10 オーナー「MOD をクリックしたらその MOD のあるとこまでスクロール」)。
 * rank = アイテムに付いている段 (その段だけ枠で囲む)。見つかれば true
 */
function jumpTo(modId: string, rank: string | null): boolean {
  query.value = "";
  const hit = sections.value.flatMap((sec) => sec.columns.flatMap((c) => c.items.map((r) => ({ sec, r })))).find(({ r }) => r.id === modId || r.tiers.some((t) => (t.modId ?? r.id) === modId));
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
    <input v-model="query" type="search" :placeholder="tr('文面やタグで探す (例: 耐性、ライフ)', 'Search text or tags')" class="mb-2 w-full rounded-lg border border-white/15 bg-black/30 px-2 py-1.5 md:hidden" />
    <div ref="tocEl" data-mod-toc :style="stickTop ? { top: `${stickTop}px`, boxShadow: `0 -${stickTop}px 0 0 var(--exile-color-panel-toc)` } : undefined" class="sticky top-0 z-10 -mx-3 mb-4 flex flex-wrap items-center gap-1.5 bg-panel-toc/95 px-3 py-1.5 backdrop-blur max-md:static max-md:flex-nowrap max-md:overflow-x-auto">
      <button v-if="props.toCraft" type="button" class="tbtn mr-1 max-md:shrink-0" :title="tr('アイテムのカードへ戻る', 'Back to the item')" @click="props.toCraft()">{{ tr("↑ クラフトへ", "↑ Craft") }}</button>
      <!-- 節の切り替えはほかのタブと同じ .g-tab (2026-10-18 オーナーの UI 点検)。細い帯に合うよう低く -->
      <button v-for="sec in sections" :key="sec.sid" type="button" role="tab" :aria-selected="active === sec.sid" class="g-tab !min-h-[28px] !px-4 !text-[13px] max-md:shrink-0" :class="active === sec.sid ? 'on' : ''" @click="jump(sec.sid)">
        {{ sec.label }} <span class="ml-0.5 rounded-full bg-black/25 px-1.5 text-[11px] tabular-nums">{{ sec.count }}</span>
      </button>
      <slot name="toc-extra" />
      <input v-model="query" type="search" :placeholder="tr('文面やタグで探す (例: 耐性、ライフ)', 'Search text or tags')" class="ml-auto w-60 rounded-lg border border-white/15 bg-black/30 px-2 py-0.5 max-md:hidden" />
    </div>
    <slot name="notes" />

    <p v-if="SEARCH_FIT && query.trim() && !sections.length" data-mod-none class="py-4 text-center opacity-50">{{ tr("見つかりません", "No matches") }}</p>
    <!-- hideDim で全部の節が消えた時 (例: MOD が上限まで付いた品で高貴を持つ) は一言 (U-12d、オーナー 11-13「出そうか」) -->
    <p v-else-if="MOD_NONE && props.hideDim && !query.trim() && !sections.length" data-mod-empty class="py-4 text-center opacity-50">{{ tr("付けられる MOD はありません", "No mods can be added") }}</p>
    <section v-for="sec in sections" :key="sec.sid" :ref="(el) => setSection(sec.sid, el)" class="mb-4 scroll-mt-12">
      <h3 class="mb-3 mt-1 flex flex-wrap items-center gap-2 text-[13px] font-bold max-md:min-h-11 max-md:cursor-pointer" @click="phone && toggleSec(sec.sid)">
        <span class="rounded-full px-2.5 py-0.5" :class="toneOf(sec).tab">{{ sec.label }}</span>
        <span class="font-normal opacity-50">{{ sec.count }} {{ tr("系統", "groups") }}</span>
        <span v-if="sec.rune" class="font-normal opacity-60">{{ sec.socketed ? tr("はめている", "Socketed") : tr("差していないので 0% (付ければルーンも差す)", "Not socketed, so 0% (adding one also sockets the rune)") }}</span>
        <!-- 重みが公開されていない欄は、こちらが入れた重みの出どころを青の札で。押すと出どころ (2026-10-09 オーナー、11-08「注意書きはE」U-46) -->
        <DataNote v-if="noteOf(sec)" :text="noteOf(sec)!.short" :detail="noteOf(sec)!.detail" />
        <span v-else-if="sec.g === 'special'" class="font-normal opacity-60">{{ tr(`創生の樹・ハンドラップ専用の MOD · カレンシーでは付かない · ${TIER}の表の「付ける」で手で付けるだけ`, "Mods exclusive to the Genesis Tree and Wraps · Cannot roll from currency · Add them manually with “Add” in the tier table") }}</span>
        <Disclosure tag="span" kind="section" :open="secShown(sec.sid)" class="ml-auto font-normal md:hidden" />
      </h3>
      <!-- プレ・サフィの左右は一覧の幅で決める (窓が狭い小さいパソコンは縦に積む。2026-10-11 オーナー) -->
      <div v-if="secShown(sec.sid)" class="grid gap-3 @4xl:grid-cols-2">
        <div v-for="col in sec.columns" :key="col.side" class="min-w-0" :class="NARROW ? '@container/tcol' : ''">
          <p data-mod-col-head class="mb-1 flex items-baseline gap-2 border-b border-white/10 pb-1 pr-2" :class="STICKY_HEAD ? 'sticky z-[5] bg-panel-toc/95 pt-0.5' : ''" :style="STICKY_HEAD ? { top: `${tocH + (tocH ? stickTop : 0)}px` } : undefined">
            <slot name="col-lead" :col="col" />
            <b class="whitespace-nowrap text-[var(--exile-color-text-primary)]">{{ col.title }}</b>
            <span class="whitespace-nowrap text-[var(--exile-color-text-tertiary)]">{{ foldedLen(col.items) }} {{ tr("系統", "groups") }}</span>
            <span class="ml-auto flex gap-1 text-[11px] text-[var(--exile-color-text-tertiary)]"><span class="w-14 whitespace-nowrap" :class="[COL, props.tone === 'sky' ? 'text-sky-200' : '']">{{ props.shareHead ?? tr("出やすさ", "Weight") }}</span><span class="whitespace-nowrap" :class="[COL, tierW]">{{ tr(TIER, "T") }}</span><span class="w-7" :class="COL">Lv</span></span>
          </p>
          <!-- hideDim で片側の行が全部消えた時は、枠 (見出しと列) はそのまま・中は空 (U-12d、オーナー 11-12「プレサフィだけは非表示でもそのまま枠は残しておいてくれただ何もないけど」) -->
          <p v-if="!col.items.length && !props.hideDim" class="py-2 opacity-40">{{ tr("無し", "None") }}</p>
          <template v-for="{ r, f, sub } in viewOf(col.items)" :key="f ? `fold:${f.key}` : r.id">
          <!-- 畳む行 (U-12i): ▸ で仲間の行を下に開く。ティアの列は差し込み (段のプルダウン)、Lv は「‐」。棒は行の後ろに敷く -->
          <div v-if="f" class="mb-1" :data-fold-key="f.key">
            <div class="relative flex items-center gap-0 overflow-hidden rounded-md" :class="props.foldOn?.(f) ? 'bg-[rgba(163,52,42,0.30)] ring-1 ring-[var(--exile-color-border-brass)]' : ''">
              <span class="pointer-events-none absolute inset-y-0 left-0" :class="toneOf(sec).bar" :style="{ width: `${(foldShare(f, col.items) / barTop(col.items)) * 100}%` }" />
              <slot name="fold-lead" :fold="f" />
              <button type="button" :data-rec="`fold:${f.key}`" :aria-expanded="foldShut ? undefined : foldOpen.has(f.key)" :disabled="foldShut" class="relative min-w-0 flex-1 rounded-md px-2 py-1 text-left transition" :class="foldShut ? 'cursor-default' : 'hover:bg-white/[0.05]'" @click="toggleFold(f.key, $event)">
                <span class="flex min-w-0 items-center gap-x-1 gap-y-0.5 leading-tight" :class="wrapCls">
                  <span v-if="!foldShut" class="w-3 shrink-0 text-[10px] text-[var(--exile-color-text-tertiary)]" aria-hidden="true">{{ foldOpen.has(f.key) ? "▾" : "▸" }}</span>
                  <span class="mr-0.5 min-w-0 text-[13px] text-stage-mod" :class="nameCls" :title="ONE ? f.text : undefined">{{ f.text }}</span>
                  <span v-for="g in f.tags ?? []" :key="g" class="shrink-0 whitespace-nowrap rounded-sm px-1 py-px text-[10px] leading-none" :class="TAG_STYLE[g]?.cls">{{ tagLabel(g) }}</span>
                </span>
              </button>
              <span class="relative flex shrink-0 items-center gap-1 pr-2 tabular-nums">
                <span class="w-14 text-[13px] font-bold" :class="[COL, props.tone === 'sky' ? 'text-sky-200' : 'text-amber-100']">{{ pct(foldShare(f, col.items)) }}</span>
                <!-- U-12j: Lv の「‐」は出さず、差し込み (段の選び・付ける) を行の右端へ詰める (オーナー 11-15「いずれかはレベルのとこ無視で右詰め」) -->
                <span class="flex min-w-6 whitespace-nowrap text-[12px]" :class="ONE ? 'justify-end' : 'justify-center'"><slot name="fold-tier" :fold="f" /></span>
                <span v-if="!ONE" class="w-7 text-[12px] text-[var(--exile-color-text-tertiary)]" :class="COL">‐</span>
              </span>
            </div>
          </div>
          <div v-else class="mb-1" :data-row-key="`${sec.sid}:${r.id}`" :class="[flashKey === `${sec.sid}:${r.id}` ? 'row-jump' : '', flag('aimTable') ? 'scroll-mt-8' : '', sub ? 'ml-5' : '']">
            <!-- 1 系統 1 行。後ろの棒が % (列の一番大きい物を 100%) -->
            <div class="flex items-center gap-0" :class="props.rowOn?.(r) ? 'rounded-md bg-[rgba(163,52,42,0.30)] ring-1 ring-[var(--exile-color-border-brass)]' : ''">
            <slot name="row-lead" :row="r" />
            <button
              type="button"
              :data-rec="`mod:${r.id}`"
              class="relative min-w-0 flex-1 overflow-hidden rounded-md px-2 py-1 text-left transition hover:bg-white/[0.05]"
              :class="[dimOf(r) ? 'opacity-40' : '', expanded === `${sec.sid}:${r.id}` ? 'bg-white/[0.06]' : '']"
              :title="props.rowTitle ? props.rowTitle(r) : r.blocked ? blockedTitle(r) : undefined"
              @click="toggleRow(`${sec.sid}:${r.id}`, $event)"
            >
              <span class="pointer-events-none absolute inset-y-0 left-0" :class="toneOf(sec).bar" :style="{ width: `${(shareOf(r) / barTop(col.items)) * 100}%` }" />
              <!-- タグは MOD 名の横に細く、右は poe2db と同じく % ・ 段の数 (緑) ・ 一番上の段のレベル (灰) を数字だけ (2026-10-04 オーナー) -->
              <span class="relative flex items-center gap-2">
                <!-- タグはアイテムの札と同じ色の札。入らなければ次の行へ折り返して全部見せる (2026-10-19 オーナー) -->
                <span class="flex min-w-0 flex-1 items-center gap-x-1 gap-y-0.5 leading-tight" :class="mixedRow(r) ? 'flex-wrap' : wrapCls">
                  <!-- 勢力 (アマナム・クルガル・ウラマン) は文の頭に札で (2026-10-16 オーナー)。factionChips の時は文の後ろ・タグの先頭 (U-12k、オーナー 11-19「MODのケツでいい」) -->
                  <span class="mr-0.5 min-w-0 text-[13px] text-stage-mod" :class="[nameCls, mixedRow(r) ? 'md:basis-full' : '']" :title="ONE ? r.text : undefined"><span v-for="f in FACTIONS ? [] : rowFactions(r)" :key="f" data-faction class="mr-1 inline-block rounded-sm px-1 py-px align-[1px] text-[10px] leading-none" :class="TAG_STYLE[f]?.cls">{{ tagLabel(f) }}</span>{{ r.text }}</span>
                  <span v-for="f in FACTIONS ? rowFactions(r) : []" :key="f" data-faction class="shrink-0 whitespace-nowrap rounded-sm px-1 py-px text-[10px] leading-none" :class="TAG_STYLE[f]?.cls">{{ tagLabel(f) }}</span>
                  <span v-for="g in shownTags(r.tags)" :key="g" class="shrink-0 whitespace-nowrap rounded-sm px-1 py-px text-[10px] leading-none" :class="TAG_STYLE[g]?.cls">{{ tagLabel(g) }}</span>
                  <span v-if="essName(r, props.item)" class="shrink-0 whitespace-nowrap rounded-sm border border-sky-400/40 px-1 py-px text-[10px] leading-none text-sky-200">⚗ {{ essName(r, props.item) }}</span>
                  <span v-if="props.onOf ? props.onOf(r) : r.on" class="shrink-0 whitespace-nowrap rounded-sm bg-emerald-500/25 px-1 py-px text-[10px] leading-none text-emerald-200">{{ tr("付いている", "On item") }}</span>
                  <slot name="row-tag" :row="r" />
                </span>
                <span class="flex shrink-0 items-center gap-1 tabular-nums">
                  <slot name="row-badge" :row="r" />
                  <span class="w-14 text-[13px] font-bold" :class="[COL, props.tone === 'sky' ? 'text-sky-200' : 'text-amber-100']" :title="props.shareTitle ? props.shareTitle(r) : (r.group === 'desecrated' || r.group === 'otherworldly') ? tr('骨を使わないと付かない', 'Only rolls via a Bone') : tr('出やすさ (同じ側の重みの割合)', 'Chance (share of weight on the same side)')">{{ pct(shareOf(r)) }}</span>
                  <span class="text-[12px] text-[var(--exile-color-text-secondary)]" :class="[COL, tierW]" :title="tr(`${TIER}の数 ${tiersOf(r).length}`, `Tiers: ${tiersOf(r).length}`)">{{ tiersOf(r).length }}</span>
                  <span class="w-7 text-[12px] text-[var(--exile-color-text-tertiary)]" :class="COL" :title="tr(`T1 の MOD レベル ${r.topLevel}`, `T1 mod level: ${r.topLevel}`)">{{ r.topLevel }}</span>
                </span>
              </span>
            </button>
            </div>
            <template v-if="expanded === `${sec.sid}:${r.id}`">
              <slot name="row-open" :row="r" />
              <table class="mt-1 w-full text-[11px]">
                <tbody>
                  <tr v-for="t in tierView(`${sec.sid}:${r.id}`, r).shown" :key="`${t.modId ?? r.id}:${t.rank}`" class="group border-b border-white/5 max-md:flex" :class="[...tierRowShape(), tierDimOf(r, t) ? 'opacity-35' : '', isJumpTier(`${sec.sid}:${r.id}`, t.modId ?? r.id, t.rank) ? 'bg-amber-400/15 outline outline-2 outline-amber-300/80' : '']" :title="props.tierTitle ? props.tierTitle(r, t) : t.blockedBy ? blockedTitle(t) : undefined">
                    <slot name="tier-lead" :row="r" :tier="t" />
                    <td v-if="!ONE" class="w-8 py-0.5 font-bold text-amber-200 max-md:shrink-0" :class="NARROW ? '@max-lg/tcol:shrink-0' : ''">{{ t.rank }}</td>
                    <td data-tier-text class="py-0.5 text-stage-mod max-md:min-w-0 max-md:flex-1" :class="[NARROW ? '@max-lg/tcol:min-w-0 @max-lg/tcol:flex-1' : '', ONE ? 'pl-2' : '', PHRASE]">{{ t.text }}<span v-if="tierFaction(r, t)" data-tier-faction class="ml-1 inline-block whitespace-nowrap rounded-sm px-1 py-px align-[1px] text-[10px] leading-none" :class="TAG_STYLE[tierFaction(r, t)!]?.cls">{{ tagLabel(tierFaction(r, t)!) }}</span><span v-for="g in tierTags(r, t)" :key="g" class="ml-1 inline-block whitespace-nowrap rounded-sm px-1 py-px align-[1px] text-[10px] leading-none" :class="TAG_STYLE[g]?.cls">{{ tagLabel(g) }}</span><span v-if="isJumpTier(`${sec.sid}:${r.id}`, t.modId ?? r.id, t.rank)" data-jump-tier class="ml-1.5 rounded-sm bg-amber-400/25 px-1 py-px text-[10px] leading-none text-amber-100">{{ tr("付いている", "On item") }}</span><span v-if="ESS_CHIP && t.essence" data-ess-chip class="ml-1 inline-block whitespace-nowrap rounded-sm border border-sky-400/40 px-1 py-px align-[1px] text-[10px] leading-none text-sky-200">⚗ {{ tr(t.essence.ja, t.essence.en) }}</span><span v-else-if="ESS_TIER && t.essence" class="block text-[10px] leading-tight opacity-60" :class="NARROW ? 'hidden max-md:block @max-2xl/tcol:block' : 'md:hidden'">{{ tr(t.essence.ja, t.essence.en) }}</span></td>
                    <!-- 段の名前 (Zaffre など) は英語しか無いので出さない。エッセンスの節はエッセンスの名前なので出す (2026-10-18 オーナー) -->
                    <template v-if="ESS_CHIP && t.essence" />
                    <td v-else-if="ESS_TIER && t.essence" class="py-0.5 pl-2 whitespace-nowrap opacity-70 max-md:hidden" :class="NARROW ? '@max-2xl/tcol:hidden' : ''" data-ess-tier>{{ tr(t.essence.ja, t.essence.en) }}</td>
                    <td v-else-if="isEssenceGroup(r.group)" class="py-0.5 pl-2 opacity-60 max-md:hidden">{{ tierName(r, t.name) }}</td>
                    <template v-if="!ONE">
                    <td class="w-14 py-0.5 text-right tabular-nums opacity-70 max-md:shrink-0" :class="[NARROW ? '@max-lg/tcol:shrink-0' : '', props.tierOneLine ? 'max-md:w-11' : '']">Lv {{ t.ilvl }}</td>
                    <td data-tier-end class="w-16 py-0.5 text-right tabular-nums opacity-70 max-md:shrink-0" :class="[props.tone === 'sky' ? 'text-sky-200' : '', NARROW ? '@max-lg/tcol:shrink-0' : '', props.tierOneLine ? 'max-md:w-10' : '']" :title="t.weight ? tr(`重み ${t.weight}`, `Weight ${t.weight}`) : undefined">{{ tierShareText(r, t) }}</td>
                    <!-- スマホは行を折り返し、tier-actions の td (data-tier-end より後ろ) は 2 段目いっぱいに (MOD の文が 1〜3 文字ずつ縦に折れた、シミュ部長 29 10-25) -->
                    <slot name="tier-actions" :row="r" :tier="t" />
                    </template>
                    <!-- U-12j: ボタンは文と数の間、数は見出し (出やすさ・ティア・Lv) と同じ幅・並び・右の空き (pr-2) -->
                    <template v-else>
                    <slot name="tier-actions" :row="r" :tier="t" />
                    <!-- U-12j2 (tierNumFit): 横並び (スマホ・狭い列) の時は w-px を外して中身の幅に (前は 1px の欄から数が左の文へはみ出して重なった) -->
                    <td data-tier-end class="w-px whitespace-nowrap py-0.5 pr-2 max-md:ml-auto max-md:shrink-0" :class="[NARROW ? '@max-lg/tcol:ml-auto @max-lg/tcol:shrink-0' : '', NUM_FIT ? (NARROW ? 'max-md:w-auto @max-lg/tcol:w-auto' : 'max-md:w-auto') : '']">
                      <span class="flex items-center justify-end gap-1 tabular-nums">
                        <span class="w-14 opacity-80" :class="[COL, props.tone === 'sky' ? 'text-sky-200' : '']" :title="t.weight ? tr(`重み ${t.weight}`, `Weight ${t.weight}`) : undefined">{{ tierShareText(r, t) }}</span>
                        <span class="font-bold text-amber-200" :class="[COL, tierW]">{{ t.rank }}</span>
                        <span class="w-7 opacity-70" :class="COL">{{ t.ilvl }}</span>
                      </span>
                    </td>
                    </template>
                  </tr>
                </tbody>
              </table>
              <div v-if="tierView(`${sec.sid}:${r.id}`, r).rest && !tierView(`${sec.sid}:${r.id}`, r).forced" class="flex justify-center py-0.5" data-tier-more>
                <Disclosure :open="moreOpen === `${sec.sid}:${r.id}`" :rest="tierView(`${sec.sid}:${r.id}`, r).rest" class="min-h-7 rounded-md px-3 hover:bg-white/5 max-md:min-h-10 max-md:w-full max-md:justify-center" @click.stop="toggleMore(`${sec.sid}:${r.id}`, $event)" />
              </div>
            </template>
          </div>
          </template>
        </div>
      </div>
    </section>
  </div>
</template>

<!-- 段の行のボタン (tbtn) はエミュ・シミュの差し込み (付ける・狙いにする) でも使うので scoped にしない (2026-10-18) -->
<style>
/* 段の表のボタン: 細い行に合う小さく平たい物 (2026-10-10 オーナー「枠の細さに過剰」) */
.tbtn {
  display: inline-flex; align-items: center; justify-content: center; height: 24px; padding: 0 9px; white-space: nowrap;
  border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 4px; background: rgba(0, 0, 0, 0.35);
  font-size: 11px; color: rgba(255, 255, 255, 0.82); transition: background 0.12s, border-color 0.12s;
}
.tbtn:hover:not(:disabled) { background: rgba(255, 255, 255, 0.08); border-color: rgba(232, 200, 120, 0.55); color: var(--exile-color-btn-hover-text); }
.tbtn:disabled { opacity: 0.35; cursor: not-allowed; }
.tbtn.on { border-color: rgba(239, 90, 70, 0.75); background: rgba(160, 40, 30, 0.35); color: var(--exile-color-btn-on-text); }
@media (max-width: 767px) { .tbtn { height: 34px; padding: 0 12px; font-size: 12px; } }
@media (min-width: 768px) and (max-width: 1279px) { :root[data-flag-twoshapes] .tbtn { height: 34px; padding: 0 12px; font-size: 12px; } } /* U-53 */
/* 目次はどの幅でも折り返して全部見せる (横送りで右の札が隠れない、U-53c・スイッチ fitWidth) */
:root[data-flag-fitwidth] [data-mod-toc] { flex-wrap: wrap; overflow-x: visible; }
:root[data-flag-fitwidth] [data-mod-toc] > button { flex-shrink: 1; min-width: 0; max-width: 100%; white-space: normal; text-align: left; } /* 目次より長い札 (320 の「創生の樹など (カレンシーでは付かない)」) は字を折る */
</style>

<style scoped>
/* カードから飛んで来た行: ふわっと金に (付いた瞬間の光り方と同じ色) */
.row-jump { animation: row-jump 1.4s ease-out; border-radius: 6px; }
@keyframes row-jump { 0% { background: rgba(250, 204, 21, 0); } 15% { background: rgba(250, 204, 21, 0.18); } 100% { background: rgba(250, 204, 21, 0); } }
</style>
