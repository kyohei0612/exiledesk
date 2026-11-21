<!--
  StageItemCard.vue — クラフトステージのアイテム枠 (2026-09-27、ADR-001)

  ゲームのアイテムの見た目 (レアリティの色の見出し → 種類・アイテムレベル → 固有 → プレ / サフィ)。
  カレンシーを持った状態でここを押すと 1 手打つ (Craft of Exile と同じ操作)。直前の手で付いた MOD は光らせ、消えた MOD は
  取り消し線で一瞬残す (変化が動画で見えるように)。
  2026-10-02 (POE2Tube 要望 ㉔): カタリストの品質で伸びた MOD は伸びた後の数値を水色で (素の値は title)、&tags=1 で MOD の横にタグの札。
  2026-09-28 (POE2Tube 要望 ⑧): ベースの数値 (防御力・武器の物理ダメージ・フラスコの回復量) を品質込みで出す (品質 1% ごとに 1% more、
  poe2db の Quality)。ユニーク (名前と色)・未鑑定 (MOD を隠す)・壊れた・ソケットの絵・スキルジェムのサポート枠。
-->
<script setup lang="ts">
import { type StageItem, type StageMod, bondedFor, isGem, allMods, unfracturable, classLabel, tagLabel, cardTierName, craftedKindOf, isEmotionMod } from "../../../services/craft-stage/engine";
import { flag } from "../../../web/release-flags";
import STAT_ORDER from "../../../data/stat-order.json";
import { fmtChance, isRareChance } from "../../../utils/format-pct";
import { modText, nameOf, baseNameOf, tr } from "../../../i18n/lang";
import { computed, ref } from "vue";
import { qualityLabelOf } from "../../../services/htc/quality";
import { isFlask } from "../../../services/craft-stage/stage-bases";
import { implicitRows, propRows } from "../../../services/craft-stage/stage-props";
import { runeArt } from "../../../components/art/rune-art";
import { uniqueLines } from "../../../services/craft-stage/stage-uniques";
import { rollLines } from "../../../services/craft-stage/roll-text";
import { BASE_VALUES_ON, ONE_VALUE, augmentLineOf, modLineOf, shownModText } from "./base-values";
import { fracNames } from "./frac-split";
import { boostedMod, hasExtraCatalyst, scaledAugment } from "../../../services/craft-stage/stage-core";
import { shownTags, TAG_STYLE } from "../../../services/craft-stage/mod-list";
import { craftStage } from "../../../state/craft-stage";
import { skillQualityOf } from "../../../services/craft-stage/skill-quality";
import { useDismiss } from "../../../utils/use-dismiss";
import RichText from "../../decor/RichText.vue";
import RuneforgedRows from "./RuneforgedRows.vue";
import { vFitText } from "../../../utils/fit-text";
import type { RowTag, RowToggle } from "./stage-item-row-tag";
import { TIER } from "../../../state/for-share/tier-word";
import { isPhoneWidth } from "../../../utils/use-phone";

/**
 * minH: 枠の最低の高さ (px)。動画モードの撮影用で、一番長い時の高さを確保して中身は上詰めにする (手ごとに枠が伸び縮みしない)。
 * compact: 撮影用。英語のベース名を出さず、区切りの余白を詰める (詰めた分だけ拡大できる。MOD の文字を 1080p で 32px 以上に)
 */
/** doomed: 今持っている物を打つと消える・入れ替わる・数値が変わる・固定される候補 (ゲームと同じく打つ前に色を付ける。2026-10-04 削減、2026-10-17 全部の手に) */
/** qualityRow = modsOnly でも品質の行を出す (スマホのシミュの箱、S-94h。オーナー 11-01「カード内にゲーム仕様で品質かいてくれ」) */
const props = defineProps<{ qualityRow?: boolean; /** modsOnly でもソケットの丸 (刺さったルーンの絵) の行を出す (シミュの結果の箱、S-81b) */ socketRow?: boolean; item: StageItem; /** カードの下の案内の代わりに出す 1 行 (聖別の見本、M-55) */ note?: string; /** 品質の行と暗黙の間の小さな見出し (シミュの完成形のカードの「完成形の MOD」、S-31d) */ modsHead?: string; added: readonly StageMod[]; removed: readonly StageMod[]; holding: boolean; flashKey: number; minH?: number; compact?: boolean; focus?: string | null; width?: number; showTags?: boolean; doomed?: readonly string[]; /** 付く空き (側ごとに光らせる枠の数。spec/preview.ts) */ open?: Record<"prefix" | "suffix", number> | null; /** MOD の行に × を出して外せる (手で打つ画面) */ removable?: boolean; /** 付いた瞬間の確率 (無ければステージの工程から。スパムシミュレーターの運試しは自分の物を渡す) */ chances?: ReadonlyMap<string, number> | null; /** MOD の行ごとの札 (modId → 文と色。シミュの「外れ MOD」など。渡さなければ出ない) */ rowTags?: ReadonlyMap<string, RowTag> | null; /** フラクチャーの印の MOD (modId)。2 つ以上付いていれば 1 行「フラクチャー MOD ×n」にまとめ、ホバーで中身 (シミュの完成形、2026-10-23 オーナー) */ fractureGroup?: readonly string[] | null; /** × を出さずに、MOD の行の右クリックで fracture を出す (シミュの完成形。removable なら言わなくても出る) */ fracturable?: boolean; clickFracture?: boolean; /** 明示の MOD の行にホバーした時だけ小さな × (remove を出す)。ルーン・暗黙・列の幅は変えない (シミュの完成形、2026-10-24 オーナー「アイテムにつく UI から × で消したい」) */ rowRemove?: boolean; /** 段を「S2 以上」(英語 S2+) と出す。狙いの段 (シミュの完成形、2026-10-24 オーナー「S2 なら S2 以上って書かんと」)。一番上の段 (1) には付けない */ tierAtLeast?: boolean; /** MOD の行だけ (題の帯・種類・アイテムレベル・品質・ベースの値・ソケット・ルーン・エンチャント・暗黙を出さない。シミュのツリーの箱の中の小さなカード、2026-10-26 オーナー「枠は現状のアイテムの枠」) */ modsOnly?: boolean; /** 左の段の札 (P1・S2 以上・暗黙) の列と右の空きを半分ほどに・字を 10px に、空いた分 MOD の文を 16px に (シミュの細い右の列の完成形、10-26 夜オーナー「ティアの表示は小さくていいから、その分文字大きく」) */ tightTier?: boolean; /** modsOnly でも題の帯 (ベース名) だけは出す (シミュのツリーの箱、10-26 夜オーナー「『不在のアミュレット』っていう感じで枠作ってほしい」) */ withTitle?: boolean; /** MOD の行の札の後ろに押せる札 (modId → 文字・押された状態。押すと toggle)。渡さなければ出ない (シミュの完成形の「途中で消える」、オーナー 10-27 夜) */ rowToggles?: ReadonlyMap<string, RowToggle> | null; /** MOD の行の束 (modId → 束の番号)。渡すと (束が無くて null でも) 並びは全部プレ → 全部サフィ、各側の中は ふつう → エッセンス・合金 (束の番号の順)、冒涜だけ一番下。渡さなければ並びは今のまま (シミュの完成形、S-30b・U-10) */ rowGroup?: ReadonlyMap<string, number> | null}>();
/** 行の押せる札 (rowToggles)。スイッチ rowToggle が切れている間は渡されても出さない */
const ROW_TOGGLE = flag("rowToggle");
/** 完成形の札 (tightTier = シミュの右の列だけ) は MOD の行を縮めず折り返す (S-78c、スイッチ goalCardFull) */
const fitOn = computed(() => !(flag("goalCardFull") && props.tightTier));
const toggleOf = (m: StageMod): RowToggle | null => (ROW_TOGGLE && !m.unrevealed ? props.rowToggles?.get(m.modId) ?? null : null);
/** 行の札の色 */
const ROW_TAG_TONE: Record<RowTag["tone"], string> = { bad: "bg-rose-500/25 text-rose-200", warn: "bg-amber-500/25 text-amber-100", good: "bg-emerald-500/25 text-emerald-200", info: "bg-sky-500/20 text-sky-100" };
/** replace の札を行の名前にする時の文字の色 */
const ROW_TAG_TEXT: Record<RowTag["tone"], string> = { bad: "text-orange-400" /* 外れ MOD はオレンジ (11-10 オーナー「外れＭＯＤもあと色変えてあっげ無いとねオレンジに」、消える候補は赤 = stage-doomed) */, warn: "text-amber-200", good: "text-emerald-300", info: "text-sky-200" };
const isDoomed = (m: StageMod): boolean => !!props.doomed?.includes(m.modId);
/** 行の × (rowRemove)。removable の × がある時・持っている時・未発現には出さない */
const rowX = (m: StageMod): boolean => !!props.rowRemove && !props.removable && !props.holding && !m.unrevealed;
const ROW_X = "rounded px-1 text-[12px] leading-none text-rose-300/80 opacity-0 transition-opacity hover:bg-rose-500/20 hover:text-rose-200 focus-visible:opacity-100 max-md:px-2 max-md:py-1 max-md:text-[15px] max-md:opacity-50";
/** 行の左 (P / S) と右 (↓・確率・×) の枠は同じ幅。MOD の文がカードの真ん中に来る (2026-10-17 オーナー「全体的に左に寄ってる、MOD は真ん中、→ に %、← に P,S」) */
const sideColW = computed(() => (props.removable ? "w-[4.5rem] max-md:w-[5.25rem]" : props.tightTier ? (props.tierAtLeast ? "w-9 whitespace-nowrap" : "w-6") : props.tierAtLeast ? "w-[4.25rem] max-md:w-[3.5rem] whitespace-nowrap" : "w-[3rem] max-md:w-[3rem]")); // ↓ を外した分 (2026-10-17) 細く
/** modsOnly (シミュのツリーの箱の中の小さなカード) は左の列を P1 が入る幅に (2026-10-26 オーナー「枠両端余ってんね空白なんで？」)。右にも同じ幅の空きを置いて文をカードの真ん中に (完成形のアイテムと同じ形、10-26 夜オーナー「ここだけアイテムの形にして」) */
const leftColW = computed(() => (props.modsOnly && !props.removable && !props.tierAtLeast ? "w-7" : sideColW.value));
/** 未発現の行の崩れた文字。どの行も同じ並び・同じフォント (行ごとに変えると形がばらばらで気持ち悪い。2026-10-17 オーナー) */
const UNREVEALED_GLYPHS = "ʘɿɕʞɞ ʖɷɦɕɷʞ";
/** 付く空きの枠 (プレ → サフィ) */
const openRows = computed(() => (["prefix", "suffix"] as const).flatMap((side) => Array.from({ length: props.open?.[side] ?? 0 }, () => ({ side }))));
/** 両側が光っている時は「どちらかに付く」 */
const openTitle = computed(() => ((props.open?.prefix ?? 0) && (props.open?.suffix ?? 0) ? tr("光っている枠のどれかに付く (どちらの側かは運)", "Rolls into one of the lit slots (which side is luck)") : tr("ここに付く", "Rolls here")));
/**
 * スポットライト (POE2Tube 要望 ⑪-2、URL の focus=<MOD の id か系統>): その MOD の行だけ光らせて少し大きく、他は暗く
 */
const isFocus = (m: StageMod): boolean => !!props.focus && (m.modId === props.focus || m.modId.endsWith(`/${props.focus}`) || m.family === props.focus);
const anyFocus = computed(() => !!props.focus && [...props.item.prefixes, ...props.item.suffixes].some(isFocus));
const emit = defineEmits<{ use: []; socket: [n: number]; unsocket: [n: number]; remove: [modId: string]; fracture: [m: StageMod]; jump: [modId: string]; toggle: [modId: string]; implicit: [line: number, values: number[]] }>();
/** 暗黙の値の幅 (「6–9 から 11–15」、英語は「6–9 to 11–15」) */
const rangeLabel = (rs: Array<[number, number, number]>): string => rs.map(([lo, hi, d]) => (lo === hi ? lo.toFixed(d) : `${lo.toFixed(d)}–${hi.toFixed(d)}`)).join(tr(" から ", " to "));
/** 暗黙の値を 1 刻み上下した値 (範囲の中だけ。範囲が 2 つ以上なら全部を同じ向きに)。動かせなければ null */
function stepImplicit(r: { raw: number[]; ranges: Array<[number, number, number]> }, dir: 1 | -1): number[] | null {
  const next = r.raw.map((v, k) => {
    const [lo, hi, d] = r.ranges[k]!;
    const p = 10 ** d;
    return Math.min(hi, Math.max(lo, Math.round((v + dir / p) * p) / p));
  });
  return next.some((v, k) => v !== r.raw[k]) ? next : null;
}
/** ルーンを外す (2026-10-09): ソケットの右クリック、またはルーンの効き目の行のクリック。手で組んでいる時だけ (removable) */
function onUnsocket(e: MouseEvent, n: number): void {
  // 持っている時の右クリックは「手放す」(外の CraftStage に任せる)。2026-10-10 点検: 持ったまま右クリックでルーンが外れていた
  if (props.holding || !props.removable || !props.item.augments?.[n - 1]) return;
  e.preventDefault();
  e.stopPropagation();
  emit("unsocket", n);
}
/**
 * ルーンの入ったソケットを押した (2026-10-03): そのソケットを指して打つ (置き換え)。親が持っている物を見て決める
 * (ルーン以外を持っている時は、アイテムを押したのと同じ)。空のソケットはアイテムを押したのと同じ
 */
function onSocket(e: MouseEvent, n: number): void {
  if (!props.holding || !props.item.augments?.[n - 1]) return;
  e.stopPropagation();
  emit("socket", n);
}

/** ゲームのレアリティの色 */
// 本文のまわりはゲームと同じくレアリティの色の細い線 (外の太い飾り枠は無し。名前の枠がそのまま窓の一番上。2026-10-10 オーナー「上いらん」)
const TONE = {
  normal: { name: "text-rarity-normal", frame: "border-stage-frame-normal" },
  magic: { name: "text-rarity-magic", frame: "border-stage-frame-magic" },
  rare: { name: "text-rarity-rare", frame: "border-stage-frame-rare" },
  unique: { name: "text-rarity-unique", frame: "border-stage-frame-unique" },
} as const;
const tone = computed(() => TONE[props.item.rarity]);
/** カーソルが乗っている物 (今できることの帯の出し分け) */
const hover = ref<"mod" | "rune" | null>(null);
const phoneW = isPhoneWidth();
const hint = computed((): string => {
  if (props.note) return props.note;
  if (props.holding) return phoneW ? tr("押すと使う (下の帯の「使う」でも)", "Tap to use (or “Use” in the bar below)") : tr("押すと使う · 右クリック / Esc で手放す", "Click to use · Right-click / Esc to drop");
  if (!props.removable) return "";
  if (allMods(props.item).some((m) => m.unrevealed)) return tr("下の候補を選んで「発現」", "Pick an option below, then Reveal");
  if (hover.value === "mod") return props.clickFracture ? tr("押すとフラクチャー (もう一度で外す、右クリックでも) · × で外す", "Click to fracture (again to unfracture, right-click works too) · × to remove") : tr("押すと MOD 一覧のその行へ · 右クリックでフラクチャー (もう一度で外す) · × で外す", "Click to find it in the mod list · Right-click to fracture (again to unfracture) · × to remove");
  if (hover.value === "rune") return tr("右クリックでルーンを外す", "Right-click to remove the rune");
  if (props.clickFracture) return tr("MOD を押すとフラクチャー · × で外す · R で 1 手戻す", "Click a mod to fracture · × to remove · R to undo");
  return phoneW ? "" : tr("MOD を右クリックでフラクチャー · × で外す · R で 1 手戻す", "Right-click a mod to fracture · × to remove · R to undo");
});
/** 名前の枠は 1 行 (ベース名) にそろえる。ユニークだけ 2 行 (名前 + ベース)。2026-10-10 オーナー「1 行でいい、ちゃんとしたベース名で統一」 */
const twoLine = computed(() => !!props.item.unique);
/** 種類の言葉 (フラスコ・ジェムはレアリティの代わりに出す) */
// ゲームと同じく装備の種類 (アミュレット・鎧 …)。レアリティは名前の枠の色で分かる (2026-10-10)
const kindJa = computed(() => (isGem(props.item.cls.category) ? tr("スキルジェム", "Skill Gem") : isFlask(props.item.cls.category) ? tr("フラスコ", "Flask") : classLabel(props.item.cls.category, false)));
/**
 * ベースの数値 (品質・ローカル MOD・ルーンを反映、stage-props.ts)。変わった値は青 (ゲームと同じく増えた数値は青)
 */
const baseRows = computed(() => propRows(props.item));
/** 未鑑定なら MOD を隠す */
const hidden = computed(() => props.item.identified === false);
// 範囲 (20-30) はゲームのように振った値で (要望 ㉝ の 5)
/** 付いた瞬間の確率 (工程の記録から。後から付き直した物は新しい方)。右端に出す。記録はエミュの台の物なので、渡されたのがエミュのアイテムそのものの時だけ (シミュの箱・動画の台は自分の chances を渡す。2026-10-24) */
const chances = computed(() => {
  const m = new Map<string, number>();
  if (props.item !== craftStage.item.value) return m;
  for (const e of craftStage.log.value) for (const [id, c] of Object.entries(e.chances ?? {})) m.set(id, c as number);
  return m;
});
const chanceOf = (m: { modId: string }): number | null => (props.chances ?? chances.value).get(m.modId) ?? null;
// 暗黙の MOD: 振った値・中身のタグ・カタリストの品質で伸びた値 (stage-props の implicitRows、2026-10-12)
const implicits = computed(() => implicitRows(props.item).map((r) => ({ ...r, tags: props.showTags ? shownTags(r.tags) : [] })));
const isNew = (m: StageMod): boolean => props.added.some((a) => a.modId === m.modId && !!a.fractured === !!m.fractured);
/** 今付いた珍しい段 (付いた瞬間の確率 ≤ 0.2%)。神のオーブのフィルターのような枠・光の柱・文字の光を一瞬 (2026-10-16 オーナー「神のフィルターでエフェクト付きで」「一瞬文字光的なやつ」) */
/** 左端の段の数字 (P3 の 3)。エッセンス・合金で付いた MOD はトレードと同じ 0 (エンジンの cardTierName、2026-10-24 オーナー。本番はスイッチ essCard が入るまで普通の段) */
const ESS_CARD = flag("essCard");
const tierLabel = (m: StageMod): string => (ESS_CARD && craftStage.data.value ? cardTierName(craftStage.data.value, m) : m.tierName ?? "");
const tierNo = (m: StageMod): string => tierLabel(m).replace(/^T/, "");
/** 行の左の札 (P3・S2)。tierAtLeast なら「S2 以上」/「S2+」(1 と、エッセンス・合金の 0 はそのまま。10-25 オーナー「P0 以上」が変) */
const sideTier = (r: { side: string; m: StageMod }): string => {
  // 札が段を出さないと言う行 (シミュの外れ MOD、S-82b) は側の字だけ
  const n = props.rowTags?.get(r.m.modId)?.noTier ? "" : tierNo(r.m);
  return `${r.side === "プレフィックス" ? "P" : "S"}${n}${props.tierAtLeast && n && n !== "1" && n !== "0" ? tr(" 以上", "+") : ""}`;
};
const isRareNew = (m: StageMod): boolean => isNew(m) && chanceOf(m) != null && isRareChance(chanceOf(m)!);
/** ワンド・スタッフの品質で上がる付与スキルの物 */
const skillQ = computed(() => skillQualityOf(props.item.base, props.item.cls.category, props.item.quality));
/** 品質の種類 (カタリスト。「品質 (マナモッド)」) */
const qualityLabel = computed(() => qualityLabelOf(props.item.qualityTag));
/** ベースの品質とは別にカタリストの品質を持つベース (グラスピングメイル)。品質の行を 2 つに分ける */
const extraCat = computed(() => hasExtraCatalyst(props.item.base));
/** MOD の種類ごとの色と札 (ゲームの色に寄せる: フラクチャー = 金、エッセンス = 薄い青。冒涜は文字は普通の青で、行をトレードと同じ緑の帯に。2026-10-17 オーナー「MOD の色は赤じゃなくて他の MOD と同じで」) */
function look(m: StageMod): { cls: string; tag: string } {
  if (m.unrevealed) return { cls: "", tag: "" };
  if (m.fractured) return { cls: "text-mod-fractured", tag: tr("フラクチャー", "Fractured") };
  // 札は無し: 行の緑の帯で冒涜と分かる (2026-10-17 オーナー「冒涜って文字はいらん」)
  if (m.desecrated) return { cls: "text-rarity-magic", tag: "" };
  // 液化した感情 (ジュエル) で付いた物はデリリウム (2026-10-11 オーナー「デリリウムに変えて」)
  if (isEmotionMod(m)) return { cls: "text-mod-crafted", tag: tr("デリリウム", "Delirium") };
  // エッセンスか合金かはエンジンの craftedKindOf (付け方の印ではなく MOD の出どころ。貼り付けた物も、2026-10-24 オーナー「冒涜よろしく MOD の横にエッセンス」。スイッチ essCard)
  const kind = ESS_CARD && craftStage.data.value ? craftedKindOf(craftStage.data.value, m) : null;
  if (kind) return { cls: "text-mod-crafted", tag: kind === "alloy" ? tr("合金", "Alloy") : tr("エッセンス", "Essence") };
  if (m.crafted) return { cls: "text-mod-crafted", tag: tr("エッセンス", "Essence") };
  // 要望 ㉙: 特殊 MOD のルーンの MOD (重みは仮定) / アルダーのルーンで属性を変えた MOD
  // 札は「ルーン」だけ (POE2Tube 要望 ㉚-3: 動画では「データサイトでは特殊 MOD の出やすさは全部同じ = 完全にランダムな抽選」と説明する。
  // 重みが仮定なのは結果 JSON の assumed_weight に残る)
  if (m.rune) return { cls: "text-rarity-magic", tag: tr("ルーン", "Rune") };
  if (m.convertedFrom && m.convertedBy !== "flux") return { cls: "text-rarity-magic", tag: tr("アルダー", "Aldur") };
  return { cls: "text-rarity-magic", tag: "" };
}
/** ユニークの効果 (poe2db のページから。値はユニークごとに決まった 1 つ。ページの無いユニークは空) */
const uLines = computed(() => (props.item.rarity === "unique" && props.item.unique ? rollLines(props.item, uniqueLines(props.item.unique.en), props.item.unique.en, props.item.uniqueScale) : []));
const rows = computed(() => {
  // 行のキー: フラックスで変えた MOD はフラクチャーの物と同じ modId になりうる (火耐性 F + 冷気 → 火)。同じキーの行は Vue が取り違えて
  // 消えずに残り、「アルダーの MOD が増える」に見えていた (要望 28a9398d)。同じ modId は出てきた順の番号で分ける
  const seen = new Map<string, number>();
  const keyOf = (m: StageMod): string => { const n = seen.get(m.modId) ?? 0; seen.set(m.modId, n + 1); return n ? `${m.modId}~${n}` : m.modId; };
  const list = [...props.item.prefixes.map((m) => ({ m, side: "プレフィックス", key: keyOf(m) })), ...props.item.suffixes.map((m) => ({ m, side: "サフィックス", key: keyOf(m) }))].map((r) => {
    // カタリストの品質で伸びた数値 (伸びない MOD は null)
    const b = boostedMod(props.item, r.m, craftStage.data.value ?? undefined);
    // 画面用のタグ (クライアントの implicit_tags) を先に。r.m.tags は確率用 (カタリスト等) なので中身のタグが無い MOD がある (2026-10-05)
    const em = craftStage.data.value?.mods.get(r.m.modId);
    const tags = props.showTags ? shownTags(em?.displayTags ?? r.m.tags ?? em?.tags ?? []) : [];
    // ゲームと同じ並び: プレ / サフィで分けず、説明文の表の順 (stat-order.json)。分からない物は後ろ (プレ → サフィのまま)
    const st = (r.m as { stats?: string[] }).stats?.[0] ?? (em?.tiers?.[0] as { stats?: string[] } | undefined)?.stats?.[0];
    const ord = st != null ? (STAT_ORDER as Record<string, number>)[st] ?? 1e9 : 1e9;
    // 開発版は素の値の文 + 盛った値を小さく (2026-10-21 J11、base-values.ts)
    const line = BASE_VALUES_ON ? modLineOf(props.item, r.m) : null;
    return { ...r, text: line ? line.text : b ? modText(b) : modText(r.m), shown: line?.shown ?? null, boosted: line ? !!line.shown : !!b, tags, ord };
  });
  // 表に無い MOD が 1 つでもあると、表にある物だけ上に来てプレ・サフィが混ざる (ジュエルは表に無い MOD が多い)。その時はプレ → サフィで分ける
  // (2026-10-18 オーナー「なんでジュエルだけサフィとプレの順番がぐちゃぐちゃ」)
  const bySide = list.some((r) => r.ord >= 1e9);
  const sideOf = (r: { side: string }): number => (bySide && r.side === "サフィックス" ? 1 : 0);
  // 冒涜の MOD (未発現も) はゲーム・トレードと同じく一番下 (2026-10-17 オーナー「冒涜って基本一番下よね」)
  const low = (r: { m: StageMod }): number => Number(!!(r.m.desecrated || r.m.unrevealed));
  const sideNo = (r: { side: string }): number => (r.side === "サフィックス" ? 1 : 0);
  // rowGroup を渡した画面 (シミュの完成形。束が無くて null でも) は全部プレ → 全部サフィ、各側の中は ふつう (ゲームの順) → エッセンス・合金 (束の番号の順)、
  // 冒涜だけ一番下。付けた順に依らない (同じ順なら modId)。11-01 オーナー「完成カードのプレサフィがバラバラよな」→「A」(S-30b・U-10)
  if (props.rowGroup !== undefined) {
    const d = craftStage.data.value;
    const craft = (r: { m: StageMod }): number => (r.m.crafted || (d && craftedKindOf(d, r.m)) ? 1 + (props.rowGroup?.get(r.m.modId) ?? 0) : 0);
    return list.sort((x, y) => low(x) - low(y) || sideNo(x) - sideNo(y) || craft(x) - craft(y) || x.ord - y.ord || (x.m.modId < y.m.modId ? -1 : x.m.modId > y.m.modId ? 1 : 0));
  }
  return list.sort((x, y) => low(x) - low(y) || sideOf(x) - sideOf(y) || x.ord - y.ord);
});
/** 右クリックでフラクチャーを付け外しできる行 (持っていない時だけ。未発現・冒涜は付かない) */
const canFracture = (m: StageMod): boolean => !props.holding && (!!props.removable || !!props.fracturable) && (!!m.fractured || !unfracturable(craftStage.data.value, props.item, m));
function onFracture(e: MouseEvent, m: StageMod): void {
  if (!canFracture(m)) return;
  e.preventDefault();
  e.stopPropagation();
  emit("fracture", m);
}
/** MOD の行を押した: clickFracture の時は右クリックと同じ手 (PC もスマホも同じ。フラクチャーにできない行だけ MOD 一覧へ、M-18) */
function onRowClick(e: MouseEvent, m: StageMod): void {
  if (props.holding || m.unrevealed) return;
  e.stopPropagation();
  if (props.clickFracture && canFracture(m)) { emit("fracture", m); return; }
  emit("jump", m.modId);
}
/** フラクチャーの印をまとめた行 (印の MOD が 2 つ以上付いている時だけ)。まとめた MOD は下の行から外す */
const fracRows = computed(() => {
  const g = props.fractureGroup;
  const hit = g?.length ? rows.value.filter((r) => g.includes(r.m.modId)) : [];
  return hit.length >= 2 ? hit : [];
});
/** ✦ のまとめ行・小窓の行の名前: 札が行の名前を替える時 (「いずれかの元素耐性」、S-10h2 ④) は札の文、無ければ MOD の文 */ const fracText = (r: { m: StageMod; text: string }): string => (props.rowTags?.get(r.m.modId)?.replace ? props.rowTags.get(r.m.modId)!.text : r.text);
const plainRows = computed(() => (fracRows.value.length ? rows.value.filter((r) => !fracRows.value.includes(r)) : rows.value));
/**
 * まとめた行を枠ごとに開く (S-11c、スイッチ fracSplit。オーナー 11-13「フラクチャー３MOD、P1狙いMOD×３P1狙いMOD×３の３つならべないと」)。
 * ✦ の行 1 つ (どれか 1 つが固定) + 残りの狙いの行 (印の数 − 1)。名前は短く (frac-split.ts)。閉じている間は「フラクチャー MOD ×n」の 1 行
 */
const FRAC_SPLIT = flag("fracSplit");
const fracSplit = computed(() => {
  const fr = fracRows.value;
  if (!FRAC_SPLIT || !fr.length) return null;
  const names = fracNames(fr.map((r) => r.text), fr.map((r) => (props.rowTags?.get(r.m.modId)?.replace ? fracText(r) : null))).join(" / ");
  const sides = [...new Set(fr.map((r) => (r.side === "プレフィックス" ? "P" : "S")))];
  const tags = new Set(fr.map((r) => sideTier(r)));
  const one = sides.length === 1 ? (sides[0] === "P" ? "text-stage-prefix" : "text-stage-suffix") : "";
  return {
    head: { tag: `${sides.join("·")}✦`, text: tr(`フラクチャー: ${names} のどれか 1 つ`, `Fractured: one of ${names}`) },
    rest: { tag: tags.size === 1 ? [...tags][0]! : sides.join("·"), cls: one, text: tr(`残りのどれか (${names})`, `Any of the rest (${names})`), n: fr.length - 1 },
  };
});
/** まとめた行の小窓: ホバーで出し、押すと出したまま (スマホ)。枠の外を押す・Esc で閉じる */
const fracOpen = ref(false);
/**
 * (スイッチ fracOneRow、開発版だけ) 枠ごとの行の時、カードは「P✦ フラクチャー: … のどれか 1 つ」の 1 行だけ (「残りのどれか」の行を出さない)。
 * 中身の小窓は下の行に被せず、P✦ の下に開いて下の行を押し下げる (11-16 オーナー「この場合Ｐ♦のみかな表示的には」、owner-frac-hover-1116.png)
 */
const FRAC_ONE_ROW = flag("fracOneRow");
const fracEl = ref<HTMLElement | null>(null);
useDismiss(() => fracOpen.value, [() => fracEl.value], () => { fracOpen.value = false; }, { swallow: false });
</script>

<template>
  <div
    data-stage-card class="st-card relative w-[480px] max-md:w-full select-none border bg-card-bg shadow-[0_0_30px_rgba(0,0,0,0.6)] transition"
    :style="{ ...(minH ? { minHeight: `${minH}px` } : {}), ...(width ? { width: `${width}px` } : {}) }"
    :class="[tone.frame, holding ? 'cursor-pointer ring-2 ring-amber-400/70 hover:ring-amber-300' : '', item.destroyed ? 'stage-destroyed' : '']"
    @click="holding && emit('use')"
  >
    <!-- 壊れた (可能性のオーブの外れ) -->
    <div v-if="item.destroyed" class="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-lg bg-black/60">
      <p class="rotate-[-8deg] rounded border-2 border-rose-500/80 px-4 py-1 text-2xl font-bold tracking-[0.2em] text-rose-400">{{ tr("壊れた", "Destroyed") }}</p>
    </div>
    <!-- 解呪 / サルベージで無くなった (要望 ⑰-5) -->
    <div v-if="item.disposed" class="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-lg bg-black/65">
      <p class="rotate-[-8deg] rounded border-2 border-amber-300/80 px-4 py-1 text-2xl font-bold tracking-[0.2em] text-amber-200">{{ item.disposed === "disenchant" ? tr("解呪した", "Disenchanted") : tr("サルベージした", "Salvaged") }}</p>
    </div>
    <!-- 見出し: ゲームのアイテムの説明と同じ名前の枠 (クライアントの ItemsHeader の絵、ベースのカードと同じ ihead-*)。窓の中に絵は出さない
         (2026-10-10 オーナー「アイテムのぞいた時は上、ここにアイコンとか出てたらダメじゃね」。ユニークは 2 行 = 名前 + ベース) -->
    <div v-if="!modsOnly || withTitle" class="st-head" :class="[`st-${item.rarity}`, twoLine ? 'two' : 'one', item.disposed ? 'stage-crumble' : '']">
      <p v-if="item.unique" class="st-name" :class="tone.name">{{ nameOf(item.unique) }}</p>
      <p class="st-name" :class="tone.name" data-rec="item-name">{{ baseNameOf(item) }}</p>
    </div>
    <!-- 解呪 / サルベージで崩れる (要望 ⑰-21) -->
    <div class="space-y-1 px-4 text-center" :class="[tightTier ? 'text-[16px]' : 'text-[13px]', modsOnly ? '!px-2' : '', compact ? 'pb-2' : 'pb-4', item.disposed ? 'stage-crumble' : '']">
      <!-- 題の枠に詰めない (オーナー 11-01「こんな枠に近くないようUI調整してくれ」) -->
      <div v-if="modsOnly && qualityRow && (item.quality > 0 || (extraCat && (item.catalystQuality ?? 0) > 0))" data-card-quality-rows class="space-y-1 pb-1 pt-3">
      <p v-if="item.quality > 0" data-card-quality class="text-[12px] text-white/50">{{ extraCat ? qualityLabelOf(null) : qualityLabel }}: <span class="text-rarity-magic">+{{ item.quality }}%</span></p>
      <p v-if="extraCat && (item.catalystQuality ?? 0) > 0" data-card-quality class="text-[12px] text-white/50">{{ qualityLabel }}: <span class="text-rarity-magic">+{{ item.catalystQuality }}%</span></p>
      </div>
      <!-- modsOnly のソケットの行 (シミュの結果の箱、S-81b): 完成形のカードと同じ丸、刺さった丸はルーンの絵。見るだけ (押しても外さない) -->
      <div v-if="modsOnly && socketRow && item.sockets" data-card-socket-row class="flex justify-center gap-1.5 pb-0.5" :class="qualityRow && (item.quality > 0 || (extraCat && (item.catalystQuality ?? 0) > 0)) ? 'pt-0.5' : 'pt-3'">
        <span v-for="i in item.sockets" :key="'s' + i + (item.augments?.[i - 1]?.key ?? '')" :data-stage-socket="i" :title="item.augments?.[i - 1] ? tr(`${i} 番目: ${nameOf(item.augments[i - 1]!)}`, `Socket ${i}: ${nameOf(item.augments[i - 1]!)}`) : tr(`${i} 番目: 空き`, `Socket ${i}: empty`)" class="grid place-items-center rounded-full border-2 border-stage-socket-rim bg-bg-elevated shadow-[inset_0_0_4px_rgba(0,0,0,0.9)]" :class="item.augments?.[i - 1] ? 'stage-socket-glow h-7 w-7' : 'h-4 w-4'">
          <img v-if="item.augments?.[i - 1] && runeArt(item.augments[i - 1]!.en)" :src="runeArt(item.augments[i - 1]!.en)!" alt="" class="h-6 w-6 object-contain" draggable="false" />
        </span>
      </div>
      <template v-if="!modsOnly">
      <!-- 種類 → アイテムレベル (英語のベース名は出さない、2026-10-10 オーナー)。要求レベル・能力値は出さない (2026-10-10 オーナー「邪魔、出さなくていい」) -->
      <p class="pt-1 text-[12px] text-white/50">{{ kindJa }}</p>
      <!-- ジュエルはアイテムレベルで付く物が変わらない (MOD は全部レベル 1・重みは全部同じ) ので出さない (2026-10-12 オーナー) -->
      <p v-if="!isGem(item.cls.category) && item.cls.category !== 'Jewels'" class="text-[12px] text-white/50">{{ tr("アイテムレベル", "Item Level") }}: <span class="text-white">{{ item.itemLevel }}</span></p>
      <p v-if="item.quality > 0" class="text-[12px] text-white/50">{{ extraCat ? qualityLabelOf(null) : qualityLabel }}: <span class="text-rarity-magic">+{{ item.quality }}%</span></p>
      <p v-if="extraCat && (item.catalystQuality ?? 0) > 0" class="text-[12px] text-white/50">{{ qualityLabel }}: <span class="text-rarity-magic">+{{ item.catalystQuality }}%</span></p>
      <!-- ワンド・スタッフの品質は付与スキルの品質 (上がる物はスキルごと、skill-quality.ts。2026-10-17 オーナー) -->
      <p v-for="sq in skillQ" :key="sq.name" class="text-[12px] text-white/50">{{ tr(`${sq.name} の品質`, `${sq.name} quality`) }}: <span v-for="(l, i) in sq.lines" :key="i" class="text-rarity-magic"><RichText :text="l" /></span></p>
      <!-- ベースの数値 (品質で増えた値は青)。ルーンフォージ版のあるベースはワードで出す切り替え付き (RuneforgedRows) -->
      <RuneforgedRows :item="item" :rows="baseRows" />
      <!-- ソケット (熟練工のオーブ) の絵 -->
      <div v-if="item.sockets" class="flex justify-center gap-1.5 py-0.5">
        <!-- はめたルーン (要望 ⑰-1) はソケットの中に絵 -->
        <span v-for="i in item.sockets" :key="'s' + i + (item.augments?.[i - 1]?.key ?? '')" :data-stage-socket="i" @mouseenter="hover = item.augments?.[i - 1] ? 'rune' : null" @mouseleave="hover = null" :title="item.augments?.[i - 1] ? tr(`${i} 番目: ${nameOf(item.augments[i - 1]!)}${removable ? ' (右クリックで外す)' : ''}`, `Socket ${i}: ${nameOf(item.augments[i - 1]!)}${removable ? ' (right-click to remove)' : ''}`) : tr(`${i} 番目: 空き`, `Socket ${i}: empty`)" class="grid place-items-center rounded-full border-2 border-stage-socket-rim bg-bg-elevated shadow-[inset_0_0_4px_rgba(0,0,0,0.9)]" :class="item.augments?.[i - 1] ? 'stage-socket-glow h-7 w-7' : 'h-4 w-4'" @click="onSocket($event, i)" @contextmenu="onUnsocket($event, i)">
          <img v-if="item.augments?.[i - 1] && runeArt(item.augments[i - 1]!.en)" :src="runeArt(item.augments[i - 1]!.en)!" alt="" class="h-6 w-6 object-contain" draggable="false" />
        </span>
      </div>
      <!-- ルーンの効き目 (MOD とは別の行。ゲームと同じくプロパティの下) -->
      <p v-for="(a, i) in item.augments ?? []" :key="'r' + i + a.key" class="stage-row-in text-stage-rune" :class="removable && !holding ? 'cursor-pointer hover:line-through' : ''" :title="removable && !holding ? tr(`${nameOf(a)} を外す`, `Remove ${nameOf(a)}`) : undefined" @click="!holding && onUnsocket($event, i + 1)" @contextmenu="onUnsocket($event, i + 1)">{{ BASE_VALUES_ON ? augmentLineOf(item, a).text : modText(scaledAugment(item, a)) }}<span v-if="BASE_VALUES_ON && augmentLineOf(item, a).shown" data-boosted-value class="ml-1 text-[10px] text-stage-boost" :title="tr('ソケットの効果で盛った効果', 'Boosted by socket effect')">({{ augmentLineOf(item, a).shown }})</span></p>
      <!-- 絆 (Bonded): シャーマンの「マジの叡智」を取った人だけに効く行。ゲームのツールチップと同じくルーンの効き目の後に薄く (見せるだけ、11-05) -->
      <template v-for="(a, i) in item.augments ?? []" :key="'b' + i + a.key">
        <p v-if="bondedFor(a.en, item)" data-stage-bonded class="stage-row-in text-stage-rune opacity-50" :title="tr('絆: シャーマンの「マジの叡智」を取った時だけ効く', 'Bonded: only active with the Shaman\'s Wisdom of the Maji')">{{ tr("絆", "Bonded") }}: {{ tr(bondedFor(a.en, item)!.ja, bondedFor(a.en, item)!.en) }}</p>
      </template>
      <!-- スキルジェムのサポート枠 (宝飾職人のオーブ) -->
      <div v-if="item.gemSockets" class="flex items-center justify-center gap-1.5 py-0.5 text-[12px] text-white/50">
        {{ tr("サポート枠", "Support Gem Sockets") }}
        <span v-for="i in item.gemSockets" :key="'g' + i" class="h-3.5 w-3.5 rotate-45 border-2 border-stage-gem-socket bg-stage-gem-socket-bg" />
      </div>
      <!-- ヴァールのエンチャント (ゲームと同じく固有の上) -->
      <template v-if="item.enchant">
        <div class="st-sep" :class="[`st-sep-${item.rarity}`, compact ? 'my-0.5' : 'my-1.5']" />
        <p class="text-stage-enchant">{{ modText(item.enchant) }}</p>
        <p v-if="item.enchant2" class="text-stage-enchant">{{ modText(item.enchant2) }}</p>
      </template>
      <p v-if="modsHead" data-card-mods-head class="pt-1 text-[11px] tracking-wide text-stage-mods-head/80">{{ modsHead }}</p>
      <template v-if="implicits.length">
        <div class="st-sep" :class="[`st-sep-${item.rarity}`, compact ? 'my-0.5' : 'my-1.5']" />
        <!-- 暗黙の MOD は左に「暗黙」(MOD の行の P / S と同じ列。2026-10-10 オーナー) -->
        <p v-for="(t, i) in implicits" :key="'i' + i" class="flex items-center gap-2 px-2 py-0.5">
          <!-- 下に値の幅 (トレードサイトの「[6–9 から 11–15]」と同じ。暗黙はティアが無いので下限・上限が分かるように。2026-10-12 オーナー) -->
          <span class="shrink-0 text-left leading-tight text-white/45" :class="[tightTier ? 'text-[10px]' : 'text-[11px]', t.ranges.length ? (tightTier ? 'min-w-6' : 'min-w-7') : tightTier ? 'w-6' : 'w-7']">{{ tr("暗黙", "Impl.") }}<span v-if="t.ranges.length" class="block whitespace-nowrap text-[10px] tabular-nums text-white/40">[{{ rangeLabel(t.ranges) }}]</span></span>
          <!-- 入らなければ字を縮めて 1 行、10px でも入らなければ語の切れ目で折る (fit-text.ts、10-26 夜オーナー) -->
          <span v-fit-text="fitOn" class="min-w-0 flex-1 text-center text-rarity-magic">
            <span v-if="BASE_VALUES_ON && t.boosted" :title="tr('素の値 (品質で盛る前)。小さい文は品質で盛った値', 'Base value (before quality). The small text is the boosted value')">{{ t.baseText }}<span data-boosted-value class="ml-1 text-[10px] text-stage-boost">({{ t.text }})</span></span>
            <span v-else :class="t.boosted && !ONE_VALUE ? 'text-stage-boost' : ''" :title="t.boosted ? tr('品質で伸びた数値', 'Boosted by quality') : undefined">{{ t.text }}</span>
            <span v-for="g in t.tags" :key="g" class="ml-1.5 whitespace-nowrap rounded px-1.5 py-px align-middle text-[10px] not-italic" :class="TAG_STYLE[g]!.cls">{{ tagLabel(g) }}</span>
          </span>
          <!-- 暗黙はティアが無いので、値を範囲の中で上下するボタン (MOD の行の ↓ の位置。2026-10-12 オーナー) -->
          <span v-if="removable && t.ranges.length" class="flex shrink-0 items-center gap-0.5">
            <button type="button" class="rounded px-1 text-[11px] leading-none text-white/45 hover:bg-white/10 hover:text-white/85 disabled:opacity-20 max-md:px-2 max-md:py-1" :disabled="!stepImplicit(t, -1)" :title="tr('値を 1 下げる', 'Lower by 1')" @click.stop="emit('implicit', i, stepImplicit(t, -1)!)">▼</button>
            <button type="button" class="rounded px-1 text-[11px] leading-none text-white/45 hover:bg-white/10 hover:text-white/85 disabled:opacity-20 max-md:px-2 max-md:py-1" :disabled="!stepImplicit(t, 1)" :title="tr('値を 1 上げる', 'Raise by 1')" @click.stop="emit('implicit', i, stepImplicit(t, 1)!)">▲</button>
          </span>
          <span v-else class="shrink-0" :class="tightTier ? 'w-6' : 'w-7'" />
        </p>
      </template>
      <div v-if="!isFlask(item.cls.category) && !isGem(item.cls.category)" class="st-sep" :class="[`st-sep-${item.rarity}`, compact ? 'my-0.5' : 'my-1.5']" />
      </template>
      <!-- modsOnly も MOD の上にゲームの区切りの絵 (完成形のアイテムと同じ形) -->
      <div v-else class="st-sep my-1" :class="`st-sep-${item.rarity}`" />
      <!-- 未鑑定: MOD を隠す (ゲームと同じく赤い「未鑑定」) -->
      <p v-if="hidden" class="py-1 font-bold text-stage-corrupt">{{ tr("未鑑定", "Unidentified") }}</p>
      <!-- MOD (冒涜の MOD の行はゲームと同じ緑がかった暗い帯と枠。2026-10-07 オーナー「アイテムに出る時ゲーム仕様に、色だけ、冒涜 MOD のみ」。付いた物は光る。キーを手ごとに変えて光らせ直す。TransitionGroup は leave が光の animation 待ちで残るので使わない) -->
      <div v-if="!hidden" class="space-y-1">
        <!-- フラクチャーの印が 2 つ以上: 1 行にまとめ、ホバー (スマホは押す) でどれが重なっているかを小窓に。小窓の行は押すと MOD 一覧へ、右クリックで印を外す (2026-10-23 オーナー) -->
        <div v-if="fracRows.length" ref="fracEl" data-fracture-group class="group/fg relative" @mouseenter="hover = 'mod'" @mouseleave="(hover = null), (fracOpen = false)">
          <!-- 枠ごとの行 (S-11c、スイッチ fracSplit): ✦ の行 + 残りの狙いの行。小窓は今と同じくホバー・押すで -->
          <template v-if="fracSplit">
            <p data-fracture-head class="flex cursor-pointer items-center gap-2 rounded px-2 py-0.5 text-mod-fractured hover:bg-white/[0.04]" @click.stop="fracOpen = !fracOpen">
              <span class="shrink-0 whitespace-nowrap text-left font-bold" :class="[leftColW, tightTier ? 'text-[10px]' : 'text-[12px]']">{{ fracSplit.head.tag }}</span>
              <span v-fit-text="fitOn" class="min-w-0 flex-1 text-center">{{ fracSplit.head.text }}</span>
              <span class="shrink-0" :class="modsOnly ? leftColW : sideColW" />
            </p>
            <p v-for="i in FRAC_ONE_ROW ? 0 : fracSplit.rest.n" :key="`fr-rest-${i}`" data-fracture-rest class="flex cursor-pointer items-center gap-2 rounded px-2 py-0.5 text-rarity-magic hover:bg-white/[0.04]" @click.stop="fracOpen = !fracOpen">
              <span class="shrink-0 whitespace-nowrap text-left font-bold tabular-nums" :class="[leftColW, tightTier ? 'text-[10px]' : 'text-[12px]', fracSplit.rest.cls]">{{ fracSplit.rest.tag }}</span>
              <span v-fit-text="fitOn" class="min-w-0 flex-1 text-center">{{ fracSplit.rest.text }}</span>
              <span class="shrink-0" :class="modsOnly ? leftColW : sideColW" />
            </p>
          </template>
          <p v-else class="flex cursor-pointer items-center gap-2 rounded px-2 py-0.5 text-mod-fractured hover:bg-white/[0.04]" @click.stop="fracOpen = !fracOpen">
            <span class="shrink-0 text-left font-bold" :class="[leftColW, tightTier ? 'text-[10px]' : 'text-[12px]']">{{ [...new Set(fracRows.map((r) => (r.side === "プレフィックス" ? "P" : "S")))].join("·") }}</span>
            <span v-fit-text="fitOn" class="min-w-0 flex-1 text-center">{{ tr(`フラクチャー MOD ×${fracRows.length}`, `Fractured mod ×${fracRows.length}`) }}</span>
            <span class="shrink-0" :class="modsOnly ? leftColW : sideColW" />
          </p>
          <div data-fracture-pop class="space-y-0.5 rounded border border-stage-frame-rare bg-stage-pop-bg/95 px-2 py-1.5 text-[12px]" :class="FRAC_ONE_ROW && fracSplit ? ['mx-1 mt-0.5', fracOpen ? 'block' : 'hidden group-hover/fg:block'] : ['absolute left-1/2 top-full z-30 w-max min-w-[260px] max-w-[440px] -translate-x-1/2 shadow-[0_6px_20px_rgba(0,0,0,0.7)]', fracOpen ? 'visible' : 'invisible group-hover/fg:visible']">
            <p class="pb-0.5 text-[11px] text-white/45">{{ FRAC_ONE_ROW && fracSplit ? tr("この中のどれか 1 つが固定され、残りはフラクチャー無しの普通の MOD", "One of these gets fractured; the rest are normal (unfractured) mods") : tr("この中のどれか 1 つが固定される", "One of these gets fractured") }}</p>
            <p v-for="r in fracRows" :key="r.key" data-fracture-member :data-card-mod="r.m.modId" class="group/fm flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-mod-fractured hover:bg-white/[0.06]" :title="canFracture(r.m) ? tr('右クリックでフラクチャーの印を外す', 'Right-click to remove the fracture mark') : undefined" @click.stop="emit('jump', r.m.modId)" @contextmenu="onFracture($event, r.m)">
              <span class="min-w-7 shrink-0 whitespace-nowrap text-left font-bold tabular-nums" :class="r.side === 'プレフィックス' ? 'text-stage-prefix' : 'text-stage-suffix'">{{ sideTier(r) }}</span>
              <span class="min-w-0 flex-1">{{ fracText(r) }}</span>
              <button v-if="rowX(r.m)" type="button" data-row-remove :class="[ROW_X, 'group-hover/fm:opacity-100']" :title="tr('この MOD を外す', 'Remove this mod')" @click.stop="emit('remove', r.m.modId)">×</button>
            </p>
          </div>
        </div>
        <p
          v-for="r in plainRows"
          :data-card-mod="r.m.modId"
          :data-doomed="isDoomed(r.m) ? '' : undefined"
          @click="onRowClick($event, r.m)"
          @mouseenter="hover = r.m.unrevealed ? null : 'mod'"
          @mouseleave="hover = null"
          :key="isNew(r.m) ? `${r.key}#${flashKey}` : r.key"
          class="group/row relative flex items-center gap-2 rounded py-0.5"
          :class="[modsOnly ? '!gap-1 px-1' : 'px-2', r.m.desecrated ? 'g-abyss-row' : '', look(r.m).cls, isNew(r.m) && !(anyFocus && !isFocus(r.m)) ? (isRareNew(r.m) ? 'stage-mod-new-rare' : tierLabel(r.m) === 'T1' ? 'stage-mod-new-top' : 'stage-mod-new') : '', anyFocus ? (isFocus(r.m) ? 'z-10 scale-[1.08] bg-amber-300/20 font-bold ring-2 ring-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.55)] transition' : 'opacity-35 transition') : '']"
          :title="isDoomed(r.m) ? (doomed!.length > 1 ? tr(`この手で変わる候補 (${doomed!.length} つ)`, `May change with this use (${doomed!.length} candidates)`) : tr('この手で変わる', 'Changes with this use')) : canFracture(r.m) ? (clickFracture ? (r.m.fractured ? tr('押すとフラクチャーを外す (右クリックでも)', 'Click to unfracture (right-click works too)') : tr('押すとフラクチャー (この MOD を固定、右クリックでも)', 'Click to fracture this mod (right-click works too)')) : r.m.fractured ? tr('右クリックでフラクチャーを外す', 'Right-click to unfracture') : tr('右クリックでフラクチャー (この MOD を固定)', 'Right-click to fracture this mod')) : undefined"
          @contextmenu="onFracture($event, r.m)"
        >
          <!-- 珍しい段が付いた瞬間の光の柱 (ドロップの光の柱のように、行から上へ伸びて消える) -->
          <span v-if="isRareNew(r.m)" aria-hidden="true" class="stage-rare-beam pointer-events-none absolute bottom-1/2 left-1/2 z-20 w-10" />
          <!-- トレードサイトと同じ: 左端に P1 / S5 (プレ / サフィと段)、真ん中に MOD の文 (長い物は折り返す)、右端に付いた瞬間の確率と × (2026-10-10 オーナーの見本) -->
          <span class="shrink-0 text-left font-bold tabular-nums" :class="[leftColW, tightTier ? 'text-[10px]' : 'text-[12px]', r.side === 'プレフィックス' ? 'text-stage-prefix' : 'text-stage-suffix']">{{ sideTier(r) }}</span>
          <!-- 札は文の続き: 入らなければまず字を縮めて 1 行 (v-fit-text)、10px でも入らない時だけ折れる。modsOnly (箱の中) は縮めずに次の行へ折り、その行の間を詰める (10-26 夜オーナー「折る感じで」) (st-mo-mid。行の余白も詰めて入る幅を広げる。10-26 夜オーナー「フラクチャーと MOD の行間も狭く」「入りそうなら入れていい、臨機応変に」) -->
          <span v-fit-text="!modsOnly && fitOn" class="min-w-0 flex-1 text-center" :class="modsOnly ? 'st-mo-mid' : ''">
            <!-- 消える候補は文字をオレンジに (フラクチャーのくすんだ金色と被らない色。2026-10-07 オーナー「光るの文字にしようか、フラクチャーの色被らんようにオレンジで」) -->
            <!-- 未発現はゲームと同じく緑の崩れた文字 (中身は分からない。ホバーで「未発現の冒涜 MOD (側)」。2026-10-17 オーナー「アイテムについた冒涜未発現はこの感じ、全体的に緑」) -->
            <!-- 札で名前を替えた行 (外れ MOD など) も、消える候補ならオレンジ (10-27 シミュの手の窓で消去を持った時に外れの行だけ色が付かなかった) -->
            <span v-if="rowTags?.get(r.m.modId)?.replace" data-row-tag-name :class="isDoomed(r.m) ? 'font-bold text-stage-doomed' : ROW_TAG_TEXT[rowTags.get(r.m.modId)!.tone]" :title="rowTags.get(r.m.modId)!.title">{{ rowTags.get(r.m.modId)!.text }}</span>
            <!-- 未発現も消える候補ならオレンジ (削減のお告げは未発現を MOD レベル 1 で数える E-33。11-06 オーナー「なら冒涜未発現もオレンジになるはず」) -->
            <span v-else-if="r.m.unrevealed" data-unrevealed class="font-sans tracking-wider" :class="isDoomed(r.m) ? 'font-bold text-stage-doomed' : 'text-stage-unrevealed [text-shadow:0_0_6px_rgba(140,220,80,0.75)]'" :title="r.text">{{ UNREVEALED_GLYPHS }}</span>
            <span v-else-if="r.shown" :class="isDoomed(r.m) ? 'font-bold text-stage-doomed' : ''" :title="tr('素の値 (上乗せを抜いた値)。小さい数字は品質・効果・聖別で盛った値', 'Base value (without boosts). The small number is the boosted value')">{{ r.text }}<span data-boosted-value class="ml-1 text-[10px] tabular-nums text-stage-boost">({{ r.shown }})</span></span>
            <span v-else :class="[isDoomed(r.m) ? 'font-bold text-stage-doomed' : r.boosted && !ONE_VALUE ? 'text-stage-boost' : '']" :title="r.boosted ? tr(`品質で伸びた数値 (素は ${modText(r.m)})`, `Boosted by quality (base: ${modText(r.m)})`) : undefined">{{ r.text }}</span>
            <span v-if="rowTags?.get(r.m.modId)?.after" data-row-tag-after class="ml-1.5 whitespace-nowrap align-middle font-sans text-[12px] font-bold not-italic" :style="{ color: `rgb(${rowTags.get(r.m.modId)!.after!.rgb})`, textShadow: `0 0 6px rgba(${rowTags.get(r.m.modId)!.after!.rgb},0.7)` }" :title="rowTags.get(r.m.modId)!.after!.title">{{ rowTags.get(r.m.modId)!.after!.text }}</span>
            <span v-if="look(r.m).tag" class="whitespace-nowrap align-middle text-[10px] opacity-80" :class="modsOnly ? 'st-mo-tag ml-1' : 'ml-1.5'">{{ look(r.m).tag }}</span>
            <span v-for="t in r.tags" :key="t" class="ml-1.5 whitespace-nowrap rounded px-1.5 py-px align-middle text-[10px] not-italic" :class="TAG_STYLE[t]!.cls">{{ tagLabel(t) }}</span>
            <!-- 押せる札 (rowToggles): 文の続きなので、入らなければ v-fit-text が文と一緒に字を縮め、下限でも入らなければ行の下へ折る (メモ feedback-shrink-then-wrap) -->
            <button v-if="toggleOf(r.m)" type="button" data-row-toggle :aria-pressed="toggleOf(r.m)!.on" :disabled="toggleOf(r.m)!.disabled" class="g-plain ml-1.5 inline-block whitespace-nowrap rounded border px-1.5 py-px align-middle font-sans text-[10px] leading-[1.4] not-italic transition disabled:cursor-not-allowed disabled:opacity-35 max-md:px-2 max-md:py-0.5 max-md:text-[11px]" :class="toggleOf(r.m)!.on ? 'border-amber-300/70 bg-amber-500/25 text-amber-100' : 'border-white/20 bg-black/40 text-white/70 hover:border-amber-300/50 hover:text-white/90'" :title="toggleOf(r.m)!.title" @click.stop="emit('toggle', r.m.modId)" @contextmenu.stop>{{ toggleOf(r.m)!.text }}</button>
            <span v-if="rowTags?.get(r.m.modId) && !rowTags.get(r.m.modId)!.replace" data-row-tag class="ml-1.5 whitespace-nowrap rounded px-1.5 py-px align-middle text-[10px] font-sans not-italic" :class="ROW_TAG_TONE[rowTags.get(r.m.modId)!.tone]" :title="rowTags.get(r.m.modId)!.title">{{ rowTags.get(r.m.modId)!.text }}</span>
          </span>
          <!-- 右端 (↓・確率・×) は行ごとに中身が違うので枠の幅を決めておき、真ん中の文字をどの行もそろえる (2026-10-17 オーナー「% が無いからずれた、枠幅決めて中央ぞろえ」) -->
          <span v-if="!modsOnly || removable || chanceOf(r.m) != null" class="flex shrink-0 items-center justify-end gap-1" :class="sideColW">
            <!-- ↓ (MOD 一覧のこの行へ) は外した。行を押すと MOD 一覧のその行を枠で囲んで見せる (2026-10-17 オーナー「この矢印めっちゃ気になる、MOD クリックでその挙動に」) -->
            <span v-if="chanceOf(r.m) != null" data-rec-part="odds" class="w-11 text-right text-[11px] tabular-nums" :class="isRareChance(chanceOf(r.m)!) ? 'font-bold text-amber-300' : 'text-[var(--exile-color-text-tertiary)]'" :title="tr(`付いた瞬間に、この${TIER}が付く確率 (その${TIER}の重み ÷ この手で付きうる全部の重み)`, 'Chance this tier rolled when it was added (tier weight ÷ total weight of everything that step could add)')">{{ fmtChance(chanceOf(r.m)!) }}</span>
            <button v-if="removable && !r.m.unrevealed" type="button" class="rounded px-1 text-[12px] leading-none text-rose-300/70 hover:bg-rose-500/20 hover:text-rose-200 max-md:px-2 max-md:py-1 max-md:text-[16px]" :title="tr('この MOD を外す (費用 0、1 手戻すで戻る)', 'Remove this mod (free, Undo brings it back)')" @click.stop="emit('remove', r.m.modId)">×</button>
          </span>
          <span v-else class="shrink-0" :class="leftColW" />
          <!-- rowRemove の × は右端に重ねる (列の幅・真ん中の文字の位置を変えない) -->
          <button v-if="rowX(r.m)" type="button" data-row-remove class="absolute right-1 top-1/2 -translate-y-1/2 bg-card-bg/80 group-hover/row:opacity-100" :class="ROW_X" :title="tr('この MOD を外す', 'Remove this mod')" @click.stop="emit('remove', r.m.modId)">×</button>
        </p>
      </div>
      <!-- 付く空き: 持っている物で新しい MOD が付きうる枠を緑で光らせる (両側が空いていれば両方、大いなる高貴なら側ごとに 2 つまで。2026-10-17 オーナー) -->
      <div v-if="!hidden && openRows.length" data-open-slots class="mt-1 space-y-1">
        <p v-for="(o, i) in openRows" :key="'open' + i + o.side" class="flex items-center gap-2 rounded bg-emerald-400/10 px-2 py-0.5 shadow-[0_0_10px_rgba(52,211,153,0.35)]" :title="openTitle">
          <span class="w-7 shrink-0 text-left text-[12px] font-bold" :class="o.side === 'prefix' ? 'text-stage-prefix' : 'text-stage-suffix'">{{ o.side === "prefix" ? "P" : "S" }}</span>
          <span class="min-w-0 flex-1 text-center text-[12px] font-bold text-emerald-200">{{ o.side === "prefix" ? tr("＋ プレフィックスの空き (ここに付く)", "+ Open prefix (can roll here)") : tr("＋ サフィックスの空き (ここに付く)", "+ Open suffix (can roll here)") }}</span>
        </p>
      </div>
      <!-- ユニークの効果 (要望 ⑨)。クライアントの表に「どのユニークがどの MOD」が無いので poe2db のページ (保存済み) から -->
      <div v-if="!hidden && uLines.length" class="space-y-1">
        <p v-for="(t, i) in uLines" :key="'u' + i" class="px-2 py-0.5 text-rarity-magic">{{ t }}</p>
      </div>
      <!-- ページの無いユニークは名前だけ (撮影用は注記も出さない) -->
      <p v-if="!rows.length && !uLines.length && !hidden && !isFlask(item.cls.category) && !isGem(item.cls.category) && !(compact && item.rarity === 'unique')" class="py-1 text-white/30">{{ item.rarity === "unique" ? (compact ? "" : tr("(このユニークの効果はデータに無い)", "(no data for this unique's effects)")) : tr("MOD なし", "No mods") }}</p>
      <!-- 消えた MOD (直前の手) -->
      <p v-for="(m, i) in removed" :key="'x' + i + m.modId + flashKey" class="stage-mod-gone text-rose-300/80 line-through">{{ ONE_VALUE ? shownModText(item, m) : modText(m) }}</p>
      <p v-if="item.corrupted" class="pt-1 font-bold text-stage-corrupt">{{ tr("コラプト", "Corrupted") }}</p>
      <p v-if="item.sanctified" class="pt-1 font-bold text-amber-200">{{ tr("聖別", "Sanctified") }}</p>
      <!-- 2026-09-29 に足したカレンシーの印 (apply-extra.ts) -->
      <p v-if="item.siphoner" class="text-stage-corrupt">{{ tr("キル閾値 (ヴァールサイフォナー)", "Kill threshold (Vaal Siphoner)") }}</p>
      <p v-if="item.mirrored" class="pt-1 font-bold text-sky-200">{{ tr("ミラー", "Mirrored") }}</p>
      <p v-if="item.foreseen" class="pt-1 text-violet-200">{{ tr("予見 (次の手の結果が見える)", "Foreseen (next result is shown)") }}</p>
    </div>
    <!-- 今できることの帯 (カードのすぐ下、場所は固定)。持っている時・MOD / ルーンに乗せた時・何もしていない時で出し分ける
         (2026-10-10 オーナー「持った時右クリで解除とか出してくれてるのめっちゃ親切、できること全部その欄に、MOD にカーソル合わしたら右クリックでフラクチャーとか」) -->
    <p v-if="hint" data-rec-part="card-hint" class="absolute -bottom-6 left-0 right-0 truncate text-center text-[11px] max-md:static max-md:mt-1 max-md:overflow-visible max-md:whitespace-normal" :class="holding ? 'text-amber-200/90' : 'text-white/45'">{{ hint }}</p>
  </div>
</template>

<style scoped>
/* 名前の枠: ゲームの絵 (GameItemCard と同じ ihead-*、scripts/build-ui-art-from-client.mjs)。1 行は高さ 56 の絵、2 行は 88 の絵 */
.st-head {
  /* 絵はベース・ジェムのカード (GameItemCard) と同じ縮め方 (左右 36px)。元の大きさ (56px) だと画面の拡大で絵がぼやけて「貼った画像」に見えた
     (2026-10-10 オーナー「この部分画像はってあるみたいでブス」) */
  border-style: solid; border-image-slice: 0 56 fill; border-image-width: 0 36px; border-image-repeat: stretch;
  min-height: 40px; display: flex; flex-direction: column; justify-content: center; padding: 5px 44px; text-align: center;
}
.st-head.two { border-image-slice: 0 80 fill; border-image-width: 0 49px; min-height: 56px; padding: 6px 56px; }
/* 字はゲームのアイテムの説明と同じく明朝 (ベース・ジェムのカード GameItemCard と同じ) */
.st-card { font-family: "Noto Serif JP", "Yu Mincho", "YuMincho", "Hiragino Mincho ProN", Georgia, serif; }
.st-name { font-weight: 700; font-size: 18px; letter-spacing: 0.04em; line-height: 1.3; text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9); }
.st-normal { border-image-source: url("/ui-art/ihead-normal.webp"); }
.st-magic { border-image-source: url("/ui-art/ihead-magic.webp"); }
.st-rare.one { border-image-source: url("/ui-art/ihead-rare-1.webp"); }
.st-rare.two { border-image-source: url("/ui-art/ihead-rare.webp"); }
.st-unique.one { border-image-source: url("/ui-art/ihead-unique-1.webp"); }
.st-unique.two { border-image-source: url("/ui-art/ihead-unique.webp"); }
/* 区切りの線はゲームの絵 (ItemsSeparator*、ベース・ジェムのカードと同じ isep-*。2026-10-10 オーナー「ここの区切りだけしっかりかっこいい、うちはただの線」) */
.st-sep { height: 8px; max-width: 364px; margin-left: auto; margin-right: auto; background: center / 100% 100% no-repeat; }
.st-sep-normal { background-image: url("/ui-art/isep-normal.webp"); }
.st-sep-magic { background-image: url("/ui-art/isep-magic.webp"); }
.st-sep-rare { background-image: url("/ui-art/isep-rare.webp"); }
.st-sep-unique { background-image: url("/ui-art/isep-unique.webp"); }
/* modsOnly の行: 包む側の行の高さを小さくし (札だけの行が低くなる)、MOD の文は普通の行の高さに戻す */
.st-mo-mid { line-height: 0.9; }
.st-mo-mid > * { line-height: 1.3; }
.st-mo-mid > .st-mo-tag { line-height: 1.1; }
</style>
