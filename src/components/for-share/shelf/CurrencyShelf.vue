<!--
  CurrencyShelf.vue — クラフトステージの棚 (2026-09-27、ADR-001)

  オーナー:「操作は Craft of Exile 仕様 — カレンシーアイコンをクリックしてカーソルに持ち、アイテムをクリックで適用」
  「カレンシーっていうかクラフトに使える奴全部だねこのステージは」。
  タブ: オーブ・骨 / エッセンス (そのベースで使える物) / カタリスト (指輪・アミュレット) / ルーン (ソケットの付く部位、効き目のある物だけ) /
  お告げ (掛けておくと次の関係する手で食う)。ルーンのタブは 2026-09-29 オーナー「ルーン関係タブでまとめてもいいかも」。
  並べる物・名前・値段は [[craft-stage-shelf.ts]]、1 つの見た目は [[ShelfButton.vue]]。
-->
<script setup lang="ts">
import { parseKey, planSpec, socketCapOf } from "../../../services/craft-stage/engine";
import { parseRuneKey } from "../../../services/craft-stage/stage-runes";
import { emotionKeysFor } from "../../../services/craft-stage/apply-emotion";
import { scrollBoxOf } from "../../../utils/keep-place";
import { hoverStack } from "../../../state/hover-stack";
import { toCss } from "../../../utils/zoom";
import { GAP_X, GAP_Y } from "../../../utils/anchor-place";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useDismiss } from "../../../utils/use-dismiss";
import ShelfButton from "./ShelfButton.vue";
import ShelfUnusableToggle from "./ShelfUnusableToggle.vue";
import { unusableShown, unusableToggleOn } from "./shelf-unusable";
import StageOmenTune from "./StageOmenTune.vue";
import Disclosure from "../../ui/Disclosure.vue";
import { useShelf } from "../../../state/for-share/shelf-context";
import { bonesFor, CRAFT_RUNE_KEYS, essenceShelf, markShelf, nameOfKey, omenGroupsFor, ORBS, runesFor, tabletShelf, waystoneShelf } from "../../../state/for-share/craft-stage-shelf";
import { tr } from "../../../i18n/lang";
import { TIER } from "../../../state/for-share/tier-word";
import { isPhoneShape } from "../../../utils/phone-shape";

const emit = defineEmits<{ hold: [key: string] }>();
type ShelfTab = "usable" | "orb" | "essence" | "rune" | "omen";
/** 最初に開くタブ。エミュレーターもシミュレーターも「使用可能」(2026-10-09 オーナー「エミュレーターではデフォルトで使用可能」「シミュレーターも使用可能からスタート」) */
/** full: タブを全部出す (シミュレーターの編集など、お告げのタブが要る所)。手で打つ画面は「使用可能」だけ (2026-10-10 オーナー「ここはもはや使用可能だけでいい、機能してなかったらバグ」) */
/**
 * inlineHeld: お告げの欄を持った札に重ねて浮かせず、タブの下に並べて出す (シミュレーターの打ち方。上に出ると「この手にする」の行に重なって押せなかった。
 * 2026-10-19 テスト走行)。エミュレーターは今まで通り重ねる
 */
const props = withDefaults(defineProps<{ initialTab?: ShelfTab; full?: boolean; inlineHeld?: boolean; /** 切り替え「使えない物も表示」は棚の外 (エミュの見出しのスパムシミュレーターの左隣、CraftStage) に置く。棚の中には出さない (U-13) */ toggleOutside?: boolean }>(), { initialTab: "usable", full: false, inlineHeld: false, toggleOutside: false });
/** 棚の中に切り替えを出すか (シミュの手の棚) */
const toggleIn = computed(() => unusableToggleOn && !props.toggleOutside);
const craftStage = useShelf();
/** 名前は棚のアイテムで引く (シミュの棚は箱の見本。2026-10-24) */
const nameOf = (k: string): string => nameOfKey(k, craftStage.item.value);
const tab = ref<ShelfTab>(props.initialTab);
/**
 * 持った物に掛けられるお告げの欄 (呼ぶ側の slot "held") は、持ったアイコンの「見た目の行」のすぐ下に差し込み、下の行を押し下げる
 * (2026-10-22 オーナー「ポップアップはダメ」: 前は棚の上に重ねて浮かせ、下のカオスなどの行を隠していた)。今のタブにアイコンが無い時だけ、タブの下に並べて出す
 */
const root = ref<HTMLElement | null>(null);
const scroller = ref<HTMLElement | null>(null);
/** 中の一覧を送ったら、重ねた欄も付いて行く (お告げ) / 閉じる (エッセンスの段) */
function onInnerScroll(): void { essOpen.value = null; placeAnchor(); }
/**
 * お告げの欄の入れ物: 持っているカレンシーのアイコン (data-key) と同じ見た目の行の最後の後ろに、全幅の箱を 1 つ差し込む (欄は Teleport でここへ)。
 * 升目 (PC) でも折り返し (スマホ) でも、次の行から下へずれる。アイコンが今のタブに無ければ null (タブの下に出す)
 */
const holder = ref<HTMLElement | null>(null);
function dropHolder(): void { holder.value?.remove(); holder.value = null; }
const anchor = ref<{ style: Record<string, string> } | null>(null);
function placeAnchor(): void {
  const k = craftStage.held.value, r = root.value;
  if (!k || !r || props.inlineHeld) { dropHolder(); return; }
  let btn = [...r.querySelectorAll<HTMLElement>(`[data-key="${CSS.escape(k)}"], [data-ess-keys~="${CSS.escape(k)}"]`)].find((b) => b.offsetParent && !b.closest("[data-held-row]") && !b.closest(".ess-anchor"));
  if (btn?.parentElement?.hasAttribute("data-ess-keys")) btn = btn.parentElement;
  const grid = btn?.parentElement;
  if (!btn || !grid) { dropHolder(); return; }
  let h = holder.value;
  // 測る間は欄を外す (欄が行を切ったままだと、後から足した札 = 「使えない物も表示」の灰色が持った物の行に並ばず次の行へ押された。12-31)
  if (h?.parentElement === grid && h.nextElementSibling) h.remove();
  const kids = [...grid.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.hasAttribute("data-held-row"));
  const last = kids.filter((c) => Math.abs(c.offsetTop - btn!.offsetTop) < 4).pop() ?? btn;
  if (h && h.previousElementSibling === last) return; // 同じ所 (差し込んで大きさが変わった時の呼び直し)
  if (!h) {
    h = document.createElement("div");
    h.setAttribute("data-held-row", "");
    Object.assign(h.style, { gridColumn: "1 / -1", flexBasis: "100%", width: "100%", justifySelf: "stretch", margin: "2px 0 4px" });
  }
  last.after(h);
  holder.value = h;
}
/**
 * アイコンを軸に重ねて出す欄 (お告げ・エッセンスの段) の位置。ふだんはアイコンのすぐ下、下で切れる (欄の高さが分かってから) ならすぐ上。
 * 画面の座標は拡大率 (zoom) 込みなので CSS の px に直す。棚の中の一覧が送られている時は、その枠の下端を見える所の下とする (2026-10-10)。距離は anchor-place.ts の GAP
 */
function popPlace(r: HTMLElement, btn: HTMLElement, pop?: HTMLElement): Record<string, string> {
  const rr = r.getBoundingClientRect(), b = btn.getBoundingClientRect();
  const px = (v: number): string => `${Math.round(toCss(v))}px`;
  const side: Record<string, string> = b.left - rr.left < rr.width / 2 ? { left: px(Math.max(0, b.left - rr.left - GAP_X)) } : { right: px(Math.max(0, rr.right - b.right - GAP_X)) };
  const below = { top: `${Math.round(toCss(b.bottom - rr.top + GAP_Y))}px`, ...side };
  if (!pop) return below;
  const inner = scroller.value;
  const sc = inner && inner.scrollHeight > inner.clientHeight ? inner : scrollBoxOf(r);
  // スマホは画面の下に固定の帯 (持っている物 → 使う) があるので、その上までを見える所とする
  const bar = isPhoneShape() ? document.querySelector<HTMLElement>(".fixed.bottom-0")?.getBoundingClientRect().height ?? 0 : 0;
  const viewBottom = Math.min(sc ? sc.getBoundingClientRect().bottom : Infinity, window.innerHeight) - bar;
  const h = pop.getBoundingClientRect().height;
  if (b.bottom + GAP_Y + h <= viewBottom) return below;
  return { top: `${Math.round(toCss(b.top - rr.top - h - GAP_Y))}px`, ...side };
}
let anchorRo: ResizeObserver | null = null;
watch([() => craftStage.held.value, () => tab.value, () => craftStage.item.value], () => void nextTick(placeAnchor), { immediate: true });
onMounted(() => { if (root.value && typeof ResizeObserver === "function") { anchorRo = new ResizeObserver(() => placeAnchor()); anchorRo.observe(root.value); } });
onBeforeUnmount(() => { anchorRo?.disconnect(); dropHolder(); });
/**
 * オーブ・骨のタブ: 今のアイテムに使える (光っている) 物を前に、使えない物を後ろに (2026-10-05 オーナー「使える光ってるオーブを丸ごと前に
 * 持ってきちゃおうか。1 段目に入らなければ折り返して 2 段目に。その方がこれ使えるんだなってなる」)。まとまり (変成・増強…) の並びは保つ
 */
const orbSplit = computed(() => {
  const it = craftStage.item.value;
  void craftStage.omens.value;
  const shown = (k: string): boolean => !craftStage.hidden?.(k);
  // 棚に出さない物 (シミュレーションに要らない物) は写しから外す (ORBS は共通の一覧なので書き換えない)
  const groups = [...ORBS, { kind: "bones", label: tr("骨", "Bones"), keys: bonesFor(it) }, ...markShelf(), ...tabletShelf(it), ...waystoneShelf(it)].map((g) => ({ ...g, keys: g.keys.filter(shown) }));
  // お告げを抜きにして打てる物は全部 (掛けたままのお告げのせいで打てない物も残し、ボタンに理由を出す。2026-10-10「錬金の後に高貴が打てない」)
  const ok = (k: string): boolean => !(craftStage.usableBare ?? craftStage.usable)(k);
  return {
    usable: groups.map((g) => ({ kind: g.kind, keys: g.keys.filter(ok) })).filter((g) => g.keys.length),
    unusable: groups.map((g) => ({ kind: g.kind, keys: g.keys.filter((k) => !ok(k)) })).filter((g) => g.keys.length),
  };
});
// クラフトに関わるルーンだけ (他は外す。2026-10-10 オーナー「ルーンいらんくね、クラフト機能のない奴は外そう、邪魔だし」)。
// 外したルーンを打つ処理 (stage-runes.ts) は古い手順の再生のため残す
const runes = computed(() => runesFor(craftStage.item.value).map((g) => ({ ...g, keys: g.keys.filter((k) => CRAFT_RUNE_KEYS.includes(k)) })).filter((g) => g.keys.length));
/**
 * ルーンのタブの「その他のルーン」: クラフトに関わらないルーン・ソウルコア・アイドルも全部 (段ごと)。使用可能のタブには出さない
 * (2026-10-10 オーナー「その他ルーンってとこにやっぱ表示しておくか、使用可能には表示せず、悪さできそうだし色々」: 効果の増加で数値が伸びるため)
 */
const otherRunes = computed(() => runesFor(craftStage.item.value).map((g) => ({ ...g, keys: g.keys.filter((k) => !CRAFT_RUNE_KEYS.includes(k)) })).filter((g) => g.keys.length));
/** ソケット: 今の数 / 熟練工の上限、はめたルーンの数 */
const sockets = computed(() => {
  const it = craftStage.item.value;
  return it ? { cap: socketCapOf(it.base, it.cls.category), now: it.sockets ?? 0, used: it.augments?.length ?? 0 } : null;
});
/** ルーンのタブを出すか: ソケットがある (「兜として得る」ベースは元から 1) か、熟練工で足せる部位 (2026-10-13) */
const hasSockets = computed(() => !!sockets.value && (sockets.value.cap > 0 || sockets.value.now > 0));
const essences = computed(() => essenceShelf(craftStage.data.value, craftStage.item.value));
// カタリストは棚に出さない: 品質の種類は品質の帯で選ぶ (2026-10-10 オーナー「カタリストいらんわもう」)。打つ処理は古い手順の再生のため残す
/**
 * 使用可能のタブ (実験、2026-10-05 オーナー「他のエッセンスとかも。使用可能ってタブを足して、そこに使える物だけ全部」)。
 * オーブ・骨 / エッセンス / カタリスト / ルーン (ソウルコア・アイドルも) のうち、今のアイテムに打てる物だけを種類ごとに。お告げは掛けておく物なので入れない
 */
/** 先頭に出すルーン (棚の文脈の runeFirst、シミュの使用ルーン) */
const first = computed(() => craftStage.runeFirst?.() ?? []);
const notFirst = (k: string): boolean => !first.value.includes(k);
type Sec = { label: string; keys: string[]; off: string[]; kind?: string; fold?: boolean };
const usableAll = computed((): Sec[] => {
  const it = craftStage.item.value;
  void craftStage.omens.value;
  // ここもお告げ抜きで (掛けたままのお告げのせいで打てない物を消さず、ボタンに理由を出す。2026-10-10)
  const ok = (k: string): boolean => !(craftStage.usableBare ?? craftStage.usable)(k);
  // off = 「使えない物も表示」(U-13、12-31) を入れている間だけ、打てない物 (灰色で節の後ろ)。節の数 (n) は keys だけ
  const sec = (label: string, keys: string[], kind?: string): Sec => { const seen = keys.filter((k) => !craftStage.hidden?.(k)); return { label, keys: seen.filter(ok), off: unusableShown.value ? seen.filter((k) => !ok(k)) : [], kind }; };
  const essOk = (g: { keys: string[] }): boolean => g.keys.some((k) => ok(k) && !craftStage.hidden?.(k));
  const blocked = new Set(essBlocked.value.map((b) => b.id));
  return [
    sec(tr("オーブ・骨", "Orbs & Abyssal Bones"), [...ORBS.flatMap((g) => g.keys), ...bonesFor(it), ...markShelf().flatMap((g) => g.keys), ...tabletShelf(it).flatMap((g) => g.keys), ...waystoneShelf(it).flatMap((g) => g.keys)]),
    // エッセンスは種類ごとに 1 つ (押すと段を出す)。どれかの段が使えれば出す (2026-10-10 オーナー「レッサー・グレーター・パーフェクトは 1 つに集約」)。灰色 + 理由の種類 (essBlocked) は off に入れない
    { label: tr("エッセンス", "Essences"), keys: essences.value.filter(essOk).map((g) => g.kind), off: unusableShown.value ? essences.value.filter((g) => !essOk(g) && !blocked.has(g.kind) && g.keys.some((k) => !craftStage.hidden?.(k))).map((g) => g.kind) : [], kind: "essence-families" } as Sec,
    // 液化した感情 (デリリウム、ジュエル。2026-10-11): そのジュエルで使える物だけ (古代の版は時を失ったジュエル)
    sec(tr("液化した感情 (デリリウム)", "Liquid Emotions (Delirium)"), emotionKeysFor(it)),
    // シミュの完成形の使用ルーン (hand E20) はルーンの節の先頭に。ほかの節からは外す
    ...(hasSockets.value && first.value.length ? [sec(tr("使用ルーン", "Runes in use"), [...first.value])] : []),
    // ルーンはルーンのタブと同じ段ごとのまとまり (クラフトに関わる物だけ)
    ...(hasSockets.value ? runes.value.map((g) => sec(g.label, g.keys.filter(notFirst), g.kind)) : []),
    // 「使用可能」だけの時は、クラフトに関わらない物を 4 つの節に分けて一番下に (どれも最初は畳む。2026-10-10 オーナー
    // 「ルーン (クラフトルーン以外)・遺産・ソウルコア・アイドルはたたんで」)。ルーンは段をまとめて 1 つ (押すとレッサー〜パーフェクト)
    ...(!props.full && hasSockets.value ? otherSecs.value.map((x) => ({ ...sec(x.label, x.keys.filter(notFirst), x.kind), off: [], fold: true })) : []),
  ].filter((x) => x.keys.length || x.off.length);
});
const usableCount = computed(() => usableAll.value.reduce((a, x) => a + x.keys.length, 0));
/**
 * 節が丸ごと消えた訳 (スイッチ shelfWhy、U-13): 棚に載る物が全部打てない時だけ「エッセンス: 理由」を 1 行。理由はエンジンの useReason、多い物を 1 つ。
 * 詰まり「ブリーチの後の箱でエッセンスの列が丸ごと消え、訳が画面に出ない」
 */
const shelfWhy = computed(() => {
  if (craftStage.item.value?.rarity === "normal") return []; // 真っ白は打てないのが当たり前なので出さない (オーナー 10-31)
  void craftStage.omens.value;
  const why = (k: string): string | null => (craftStage.usableBare ?? craftStage.usable)(k);
  const line = (label: string, keys: string[]): { label: string; reason: string }[] => {
    const seen = keys.filter((k) => !craftStage.hidden?.(k));
    const reasons = seen.map(why);
    if (!seen.length || reasons.some((r) => !r)) return [];
    const count = new Map<string, number>();
    for (const r of reasons) count.set(r!, (count.get(r!) ?? 0) + 1);
    return [{ label, reason: [...count].sort((a, b) => b[1] - a[1])[0]![0] }];
  };
  // 対象の合う段だけで見る (レアにパーフェクトの無い種類の「マジックにだけ」を理由にしない)
  const essKeys = essences.value.flatMap((g) => essByRarity(g.keys));
  const essFit = essKeys.filter(fitsItem);
  return [
    ...line(tr("エッセンス", "Essences"), essFit.length ? essFit : essKeys),
    ...(hasSockets.value ? line(tr("ルーン", "Runes"), runes.value.flatMap((g) => g.keys)) : []),
  ];
});
/**
 * 対象は合うのに打てないエッセンス・合金の種類 (U-13)。使用可能から黙って消さず、エッセンスの節の後ろに灰色 + 理由で残す。
 * 合金は段が 1 つなので、種類ごと消えると理由の出る所が無かった (要望 fb-db323e44)。対象の合わない段 (マジックのパーフェクトなど) だけの種類は出さない。
 * エッセンスが 1 つも打てない時は出さず、今の 1 行 (shelfWhy) に任せる (コラプトなどで灰色が並ぶだけになる)
 */
const essBlocked = computed((): { id: string; k: string; reason: string }[] => {
  void craftStage.omens.value;
  const why = (k: string): string | null => (craftStage.usableBare ?? craftStage.usable)(k);
  const out: { id: string; k: string; reason: string }[] = [];
  let anyOk = false;
  for (const g of essences.value) {
    const ks = g.keys.filter((k) => !craftStage.hidden?.(k));
    if (ks.some((k) => !why(k))) { anyOk = true; continue; }
    const fit = ks.filter(fitsItem);
    if (!fit.length) continue;
    const count = new Map<string, number>();
    for (const k of fit) { const r = why(k)!; count.set(r, (count.get(r) ?? 0) + 1); }
    out.push({ id: g.kind, k: fit[fit.length - 1]!, reason: [...count].sort((a, b) => b[1] - a[1])[0]![0] });
  }
  return anyOk ? out : [];
});
/** クラフトに関わらない物の 4 つの節 (ルーン・遺産・ソウルコア・アイドル) */
const otherSecs = computed(() => {
  const all = otherRunes.value;
  const of = (kinds: string[]) => all.filter((g) => kinds.includes(g.kind)).flatMap((g) => g.keys);
  const special = of(["special"]);
  const legacy = special.filter((k) => !!parseRuneKey(k)?.en.startsWith("Legacy of"));
  return [
    { label: tr("ルーン", "Runes"), keys: [...of(["lesser", "normal", "greater", "perfect"]), ...special.filter((k) => !legacy.includes(k))], kind: "rune-families" },
    { label: tr("遺産", "Legacies"), keys: legacy, kind: "legacy" },
    { label: tr("ソウルコア", "Soul Cores"), keys: of(["soulcore"]), kind: "soulcore" },
    { label: tr("アイドル", "Idols"), keys: of(["idol"]), kind: "idol" },
  ].filter((x) => x.keys.length);
});
/** 畳んだ節はスマホも PC も閉じた状態から、押すと開く (U-51 の例外、オーナー 12-12「デフォは閉じてて」)。「今のアイテムには使えない物」も畳んだまま */
/** 押して開いた節 */
const foldFlip = ref(new Set<string>());
const foldOpen = (kind: string): boolean => foldFlip.value.has(kind);
/** その他のルーン (外側) を開いているか */
const otherOpen = ref(false);
const toggleFold = (kind: string): void => { const n = new Set(foldFlip.value); if (n.has(kind)) n.delete(kind); else n.add(kind); foldFlip.value = n; };
/** ルーンの段をまとめる: 英語名から Lesser / Greater / Perfect を外した物が同じなら同じ種類 */
const RUNE_TIER = /^(Lesser|Greater|Perfect) /;
const runeFam = (k: string): string => `rf:${k.slice("rune:".length).replace(RUNE_TIER, "")}`;
const RUNE_ORDER = (k: string): number => { const m = RUNE_TIER.exec(k.slice("rune:".length))?.[1]; return m === "Lesser" ? 0 : m === "Greater" ? 2 : m === "Perfect" ? 3 : 1; };
/** 段をまとめた物の鍵の並び (エッセンスは種類の名前、ルーンは rf:<英語名>) */
function groupKeys(id: string): string[] {
  if (id.startsWith("rf:")) return otherRunes.value.flatMap((g) => g.keys).filter((k) => runeFam(k) === id).sort((a, b) => RUNE_ORDER(a) - RUNE_ORDER(b));
  return essByRarity(essences.value.find((g) => g.kind === id)?.keys ?? []);
}
/** その鍵の対象 (レアリティ・部位) がこのアイテムに合うか (エンジンの planSpec の offTarget) */
function fitsItem(k: string): boolean {
  const d = craftStage.data.value, it = craftStage.item.value;
  return !!d && !!it && planSpec(d, it, k, [])?.offTarget === false;
}
/**
 * エッセンスの段はアイテムに対象の合う段だけ: レアはパーフェクトだけ (段が 1 つなので欄を出さず、押したらそのまま持つ)、マジックはパーフェクトを出さない
 * (2026-10-18 オーナー「レアの時のエッセンスはパーフェクトのみだから選ばせる工程なくして」)。どれも合わなければ普通の段 (groupRep と同じ)、それも無ければそのまま
 */
function essByRarity(ks: string[]): string[] {
  const fit = ks.filter(fitsItem);
  if (fit.length) return fit;
  const plain = ks.filter((k) => { const pk = parseKey(k); return !(pk.type === "essence" && pk.tier === "perfect"); });
  return plain.length ? plain : ks;
}
/**
 * まとめたアイコンに使う鍵: 使える段のうち一番上 (レアならパーフェクト)。どれも使えなければ普通の段
 * (2026-10-10 オーナー「使える奴があるならグレーアウトは間違ってる」: 普通の段を出していて、レアで灰色になっていた)
 */
/** 普通の段のエッセンスの鍵か (鍵の読みはエンジンの parseKey) */
const isNormalEssence = (k: string): boolean => { const p = parseKey(k); return p.type === "essence" && p.tier === "normal"; };
function groupRep(id: string): string {
  const ks = groupKeys(id);
  const usableKs = ks.filter((k) => !craftStage.usable(k));
  if (usableKs.length) return usableKs[usableKs.length - 1]!;
  return (id.startsWith("rf:") ? ks.find((k) => RUNE_ORDER(k) === 1) : ks.find(isNormalEssence)) ?? ks[0] ?? id;
}
/** 段の欄の見出し: 種類の名前 (普通の段の名前。無ければ使う鍵の名前)。アイコンの名前は今使える一番上の段 (2026-10-10 オーナー「今使えるエッセンスの最上位を表に」) */
function groupLabel(id: string): string {
  const ks = groupKeys(id);
  const base = id.startsWith("rf:") ? ks.find((k) => RUNE_ORDER(k) === 1) : ks.find(isNormalEssence);
  return nameOf(base ?? groupRep(id));
}
/** 節の中身 (ルーンは段をまとめた id、エッセンスは種類、ほかは鍵そのまま) */
const secItems = (sec: { kind?: string; keys: string[] }): string[] => (sec.kind === "rune-families" ? [...new Set(sec.keys.map(runeFam))] : sec.keys);
const isGroup = (sec: { kind?: string }): boolean => sec.kind === "essence-families" || sec.kind === "rune-families";
/** 開いているエッセンスの種類 (段の欄) */
const essOpen = ref<string | null>(null);
const essPos = ref<Record<string, string> | null>(null);
function openEss(kind: string, ev: MouseEvent): void {
  hoverStack.leave(); // 出ていたカードは閉じる (欄に自分が入るので、元のアイコンのカードは要らない)
  if (essOpen.value === kind) { essOpen.value = null; return; }
  essOpen.value = kind;
  // 基準は中のボタン (包みの span は行の箱で測られてずれた)
  const r = root.value, wrap = ev.currentTarget as HTMLElement, btn = wrap.querySelector<HTMLElement>("button") ?? wrap;
  if (!r) return;
  essPos.value = popPlace(r, btn);
  void nextTick(() => { const pop = r.querySelector<HTMLElement>(".ess-anchor .held-pop-in"); if (pop) essPos.value = popPlace(r, btn, pop); });
}
function pickEss(k: string): void { essOpen.value = null; emit("hold", k); }
watch(() => craftStage.item.value, () => (essOpen.value = null));
// 段を選ぶ欄は枠の外を押す・Esc で閉じる (開けたボタンを押すのは今まで通り閉じる。2026-10-22 オーナー、全部の画面の決まり)
useDismiss(() => !!essOpen.value, [() => root.value?.querySelector<HTMLElement>(".ess-anchor"), () => (essOpen.value ? root.value?.querySelector<HTMLElement>(`[data-ess-keys~="${CSS.escape(groupKeys(essOpen.value)[0] ?? "")}"]`) : null)], () => { essOpen.value = null; });
const TABS = computed(() => (!props.full ? [] : [
  { id: "usable" as const, label: `${tr("使用可能", "Usable")} (${usableCount.value})` },
  { id: "orb" as const, label: tr("オーブ・骨", "Orbs & Abyssal Bones") },
  { id: "essence" as const, label: `${tr("エッセンス", "Essences")} (${essences.value.length})` },
  ...(hasSockets.value ? [{ id: "rune" as const, label: tr("ルーン", "Runes") }] : []),
  { id: "omen" as const, label: craftStage.omens.value.length ? tr(`お告げ (${craftStage.omens.value.length} 枚掛け)`, `Omens (${craftStage.omens.value.length} active)`) : tr("お告げ", "Omens") },
]));
</script>

<template>
  <div ref="root" class="relative" data-shelf-root>
    <!-- 棚の中では送らない (2026-10-11 オーナー「カレンシーはスクロール禁止、スクロールは全体だけ、例外は工程の中」) -->
    <div ref="scroller" @scroll="onInnerScroll">
    <div v-if="TABS.length" class="mb-2 flex flex-wrap gap-1 text-[12px]">
      <button
        v-for="t in TABS" :data-ui="`shelf-tab=${t.id}`"
        :key="t.id"
        type="button"
        class="g-tab !min-h-[30px] !px-4 !text-[13px] vo:!min-h-10"
        :class="tab === t.id ? 'on' : ''"
        @click="tab = t.id"
      >{{ t.label }}</button>
    </div>

    <!-- 使用可能 (実験): 今のアイテムに打てる物だけを種類ごとに -->
    <div v-if="tab === 'usable'" class="space-y-2">
      <!-- 切り替え「使えない物も表示」はエミュは見出しのスパムシミュレーターの左隣 (toggleOutside)、シミュの手の棚は一番上の節の見出しの行の右端 (行を足さない。節が無い時は「使える物はありません」の行、畳みの節だけの時だけ 1 行。U-13、12-31) -->
      <p v-if="toggleIn && usableAll.length && usableAll.every((x) => x.fold)" class="mb-0.5 flex text-[10px]"><ShelfUnusableToggle /></p>
      <div v-for="(sec, si) in usableAll.filter((x) => !x.fold)" :key="sec.kind ?? sec.label">
        <p class="mb-0.5 flex items-center gap-2 text-[10px]">
          <span class="opacity-60">{{ sec.label }} ({{ secItems(sec).length }})</span>
          <Disclosure v-if="sec.fold" :open="foldOpen(sec.kind ?? '')" class="text-[10px]" @update:open="toggleFold(sec.kind ?? '')" />
          <ShelfUnusableToggle v-if="si === 0 && toggleIn" />
        </p>
        <!-- PC は升目で横幅いっぱいに均等に (右に空きを残さない。2026-10-11 オーナー「間空くぐらいなら調整して」) -->
        <div v-if="!sec.fold || foldOpen(sec.kind ?? '')" class="flex flex-wrap gap-1.5 vo:gap-x-1.5 pcv:grid pcv:grid-cols-[repeat(auto-fill,minmax(84px,1fr))] pcv:justify-items-center">
          <template v-if="isGroup(sec)">
            <template v-for="id in secItems(sec)" :key="id">
              <span v-if="groupKeys(id).length > 1" :data-ess-keys="groupKeys(id).join(' ')" @click.capture.stop="openEss(id, $event)">
                <ShelfButton :k="groupRep(id)" :label="nameOf(groupRep(id))" :corner="tr(`全 ${groupKeys(id).length} ${TIER}`, `${groupKeys(id).length} tiers`)" />
              </span>
              <ShelfButton v-else :k="groupKeys(id)[0] ?? id" @pick="emit('hold', $event)" />
            </template>
            <!-- 対象は合うのに打てない種類は灰色 + 理由 (押しても持たない。U-13) -->
            <template v-if="sec.kind === 'essence-families'">
              <div v-for="b in essBlocked" :key="'x' + b.id" data-shelf-blocked class="flex w-[80px] flex-col items-center vo:w-[calc(25vw-1.6rem)] vo:min-w-[60px]">
                <ShelfButton :k="b.k" class="cursor-not-allowed" />
                <span class="mt-0.5 block w-full text-center text-[9.5px] leading-tight text-rose-300/90 vo:text-[10px]">{{ tr("・", "· ") }}{{ b.reason }}</span>
              </div>
            </template>
          </template>
          <template v-else>
            <ShelfButton v-for="k in sec.keys" :key="k" :k="k" @pick="emit('hold', $event)" />
          </template>
          <!-- 「使えない物も表示」の間だけ: 打てない物を打てる物の後ろに灰色で。押しても持たない、理由は乗せた時・長押しのカード (useReason)。エッセンスは種類ごとに普通の段 -->
          <ShelfButton v-for="k in sec.off" :key="'off' + k" :k="isGroup(sec) ? groupRep(k) : k" data-shelf-off class="cursor-not-allowed" />
        </div>
      </div>
      <p v-for="w in shelfWhy" :key="w.label" data-shelf-why class="text-[11px] leading-snug text-[var(--exile-color-text-secondary)]">{{ w.label }}: {{ w.reason }}</p>
      <!-- その他のルーン: まず外側でまとめて畳み、開くと中にルーン・遺産・ソウルコア・アイドルの節 (それぞれも畳む)。2026-10-10 オーナー「2 重構造」 -->
      <div v-if="usableAll.some((x) => x.fold)">
        <p class="mb-0.5 flex items-center gap-2 text-[10px]">
          <span class="opacity-60">{{ tr("その他のルーン", "Other runes") }} ({{ usableAll.filter((x) => x.fold).reduce((n, x) => n + secItems(x).length, 0) }})</span>
          <Disclosure v-model:open="otherOpen" class="text-[10px]" />
        </p>
        <div v-if="otherOpen" class="space-y-1.5 border-l border-white/10 pl-3">
          <div v-for="sec in usableAll.filter((x) => x.fold)" :key="sec.kind ?? sec.label">
            <p class="mb-0.5 flex items-center gap-2 text-[10px]">
              <span class="opacity-60">{{ sec.label }} ({{ secItems(sec).length }})</span>
              <Disclosure :open="foldOpen(sec.kind ?? '')" class="text-[10px]" @update:open="toggleFold(sec.kind ?? '')" />
            </p>
            <div v-if="foldOpen(sec.kind ?? '')" class="flex flex-wrap gap-1.5 vo:gap-x-1.5 pcv:grid pcv:grid-cols-[repeat(auto-fill,minmax(84px,1fr))] pcv:justify-items-center">
              <template v-if="isGroup(sec)">
                <template v-for="id in secItems(sec)" :key="id">
                  <span v-if="groupKeys(id).length > 1" :data-ess-keys="groupKeys(id).join(' ')" @click.capture.stop="openEss(id, $event)">
                    <ShelfButton :k="groupRep(id)" :label="nameOf(groupRep(id))" :corner="tr(`全 ${groupKeys(id).length} ${TIER}`, `${groupKeys(id).length} tiers`)" />
                  </span>
                  <ShelfButton v-else :k="groupKeys(id)[0] ?? id" @pick="emit('hold', $event)" />
                </template>
              </template>
              <template v-else>
                <ShelfButton v-for="k in sec.keys" :key="k" :k="k" @pick="emit('hold', $event)" />
              </template>
            </div>
          </div>
        </div>
      </div>
      <p v-if="!usableCount" class="flex items-center gap-2 text-[12px]"><span class="opacity-50">{{ tr("今のアイテムに使える物はありません", "Nothing usable on this item") }}</span><ShelfUnusableToggle v-if="!usableAll.length && toggleIn" /></p>
      <div v-if="$slots.held && !holder && !anchor" class="mt-2" data-held-box><slot name="held" /></div>
    </div>

    <!-- 使える物を前に、使えない物は線の下に (2026-10-05)。持っているカレンシーのお告げは使える物の直後 -->
    <div v-else-if="tab === 'orb'">
      <div class="flex flex-wrap gap-x-4 gap-y-2 vo:gap-x-1.5">
        <template v-for="g in orbSplit.usable" :key="'u' + g.kind">
          <div class="flex flex-wrap gap-1.5 vo:contents">
            <ShelfButton v-for="k in g.keys" :key="k" :k="k" @pick="emit('hold', $event)" />
          </div>
        </template>
        <p v-if="!orbSplit.usable.length" class="text-[12px] opacity-50">{{ tr("今のアイテムに使える物はありません", "Nothing usable on this item") }}</p>
      </div>
      <div v-if="$slots.held && !holder && !anchor" class="mt-2" data-held-box><slot name="held" /></div>
      <!-- 今のアイテムに使えない物は「使えない物も表示」の間だけ線の下に灰色で (前の畳みは 12-31 にこの切り替えへ。押しても持たない、U-13) -->
      <p v-if="toggleIn && orbSplit.unusable.length" class="mb-1 mt-3 flex border-t border-white/10 pt-2 text-[10px]"><ShelfUnusableToggle /></p>
      <div v-if="unusableShown && orbSplit.unusable.length" class="flex flex-wrap gap-x-4 gap-y-2 vo:gap-x-1.5">
        <div v-for="g in orbSplit.unusable" :key="'x' + g.kind" class="flex flex-wrap gap-1.5 vo:contents">
          <ShelfButton v-for="k in g.keys" :key="k" :k="k" data-shelf-off class="cursor-not-allowed" />
        </div>
      </div>
    </div>

    <div v-else-if="tab === 'essence'" class="flex flex-wrap gap-x-4 gap-y-2 vo:gap-x-1.5">
      <template v-for="g in essences" :key="g.kind">
        <div class="flex flex-wrap gap-1.5 vo:contents">
          <ShelfButton v-for="k in groupKeys(g.kind)" :key="k" :k="k" @pick="emit('hold', $event)" />
        </div>
      </template>
      <p v-if="!essences.length" class="text-[12px] opacity-50">{{ tr("このベースに使えるエッセンスはありません", "No essences for this base") }}</p>
    </div>


    <div v-else-if="tab === 'rune'">
      <!-- ソケットの説明と熟練工のオーブは出さない: 新品は最初から規格外の最大のソケット、コラプトでもう 1 つ (2026-10-10 オーナー「こいつもう不必要」) -->
      <!-- 段ごとのまとまり (クラフトに関わるルーンだけ) -->
      <div class="space-y-2">
        <div v-for="g in runes" :key="g.kind">
          <p class="mb-0.5 flex items-center gap-2 text-[10px]">
            <span class="opacity-60">{{ g.label }}</span>
          </p>
          <div class="flex flex-wrap gap-1.5 vo:contents">
            <ShelfButton v-for="k in g.keys" :key="k" :k="k" @pick="emit('hold', $event)" />
          </div>
        </div>
      </div>
      <p v-if="!runes.length && !otherRunes.length" class="text-[12px] opacity-50">{{ tr("このベースに効くルーンはありません", "No runes for this base") }}</p>
      <!-- その他のルーン (クラフトの決まりは変えないが、効果の増加で数値が伸びる物) -->
      <template v-if="otherRunes.length">
        <p class="mb-1 mt-3 border-t border-white/10 pt-2 text-[11px] text-[var(--exile-color-text-secondary)]">{{ tr("その他のルーン", "Other runes") }}</p>
        <div class="space-y-2">
          <div v-for="g in otherRunes" :key="'o' + g.kind">
            <p class="mb-0.5 text-[10px] opacity-60">{{ g.label }}</p>
            <div class="flex flex-wrap gap-1.5 vo:contents">
              <ShelfButton v-for="k in g.keys" :key="k" :k="k" @pick="emit('hold', $event)" />
            </div>
          </div>
        </div>
      </template>
    </div>

    <div v-else>
      <p class="mb-2 flex flex-wrap items-center gap-2 text-[11px]"><span class="opacity-60">{{ tr("押すと掛けておきます (何枚でも)。打っても外れません (外す時はもう一度押す)。", "Click to activate (any number). They stay on after you craft (click again to remove).") }}</span></p>
      <div class="flex flex-wrap gap-x-4 gap-y-2 vo:gap-x-1.5">
      <div v-for="g in omenGroupsFor(craftStage.item.value)" :key="g.kind" v-show="g.keys.length">
        <p class="mb-0.5 text-[10px] opacity-60">{{ g.label }}</p>
        <div class="flex flex-wrap gap-1.5 vo:contents">
          <div v-for="k in g.keys" :key="k" class="flex flex-col items-center"><ShelfButton :k="k" omen @pick="craftStage.toggleOmen($event)" /><StageOmenTune :k="k" /></div>
        </div>
      </div>
      </div>
    </div>
    <!-- オーブ以外のタブ (エッセンス等) で持った時は一番下 (お告げのタブは棚そのものがお告げなので出さない) -->
    <div v-if="tab !== 'orb' && tab !== 'usable' && tab !== 'omen' && $slots.held && !holder && !anchor" class="mt-3" data-held-box><slot name="held" /></div>
    </div>
    <!-- 持っている物のお告げは、そのアイコンの行のすぐ下に差し込む (下の行を押し下げる。2026-10-22 オーナー「ポップアップはダメ」)。エッセンスの段を選ぶ窓を開いている間は出さない -->
    <Teleport v-if="$slots.held && holder && !essOpen" :to="holder"><div data-held-box><slot name="held" /></div></Teleport>
    <div v-if="$slots.held && anchor && !essOpen" class="held-anchor" :style="anchor.style" data-held-box><div class="held-pop-in"><slot name="held" /></div></div>
    <!-- エッセンスの段: 種類のアイコンを押すと、お告げの欄と同じ形で出す。使えない段は灰色と理由 (2026-10-10 オーナー) -->
    <div v-if="essOpen && groupKeys(essOpen).length && essPos" class="ess-anchor held-anchor" :style="essPos" :data-ess-for="groupKeys(essOpen).join(' ')">
      <div class="held-pop-in p-2">
        <p class="mb-1 text-[11px] text-white/60">{{ groupLabel(essOpen) }}</p>
        <div class="flex flex-wrap gap-1.5">
          <div v-for="k in groupKeys(essOpen)" :key="k" class="flex w-[86px] flex-col items-center">
            <ShelfButton :k="k" @pick="pickEss" />
            <span v-if="craftStage.usable(k)" class="mt-0.5 block w-full text-left text-[9.5px] leading-tight text-rose-300/90">・{{ craftStage.usable(k) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* エッセンスの段の欄は、そのアイコンのすぐ下に重ねて出す (下の行を押し下げない)。2026-10-10 オーナー「毎回画面がめっちゃ動く」「アイコンの下まで持ってきていい」 */
.held-anchor { position: absolute; z-index: 30; max-width: min(640px, 100%); }
.held-pop-in {
  background: var(--exile-color-panel-pop); border-radius: 8px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(167, 139, 250, 0.35);
}
</style>
