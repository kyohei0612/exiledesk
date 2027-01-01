/**
 * カレンシーランキングの前回表示の保存・読み出し、カテゴリ欄の集計、絞り込み
 *
 * useCurrencyRanking.ts から切り出し (2026-09-26)。
 * 決まり: A-11 (前回の保存)・A-14 (保存分のレート)・A-15 (名前)・A-18 (分類の絵)
 */
import type { League, RankedItem } from "../../api/poe2scout";
import { jaCurrency } from "../../i18n/currencies-ja";
import { currencyHoverOf } from "../../services/currency/currency-hover";
import { categoryOrderIndex } from "./format";
import { isContentGroup, jaNinjaType, shownGroupRep, SHOWN_CATEGORIES } from "./ninja-categories";
import exchange from "../../i18n/currency-exchange.json";
import { jaCategory } from "../../i18n/categories-ja";
import { lang } from "../../i18n/lang";
import { baseArt } from "../../components/art/base-art";
import { runeArt } from "../../components/art/rune-art";
import { marketArtOf } from "../../services/market/ninja-table";

export interface CategoryDisplay {
  id: string;
  count: number;
  icon: string;
  /** コンテンツの分類か (false = 下の「種類」の見出しの下、A-18) */
  content: boolean;
}

/** 表の品の名前。説明のカードと同じ (ジンのデータ currency-hover が先、無ければ jaCurrency) */
export function rankingNameJa(textEn: string): string {
  return currencyHoverOf(textEn)?.n || jaCurrency(textEn);
}

/** 表の品の名前 (今の言葉で)。英語の画面は poe.ninja の英名のまま (Web のランキング、A-19) */
export function rankingName(textEn: string): string {
  return lang.value === "en" ? textEn : rankingNameJa(textEn);
}

/**
 * 分類の名前の英語 (A-18・A-19)。ゲームの取引所の分類の英名 (クライアントの currency-exchange.json の nameEn。ゲームの言葉は推測しない、A-19) を
 * 見せる分類の取り元の 1 つ目から引く。小分類が決まっていれば小分類の英名。「城塞カレンシー」はオーナーの呼び名なので英語は取引所の名前 (Conquerors)
 */
const EXC = exchange as unknown as { categories: Array<{ id: string; nameEn: string }>; subcategories: Record<string, { nameEn: string }> };
const CATEGORY_EN = new Map<string, string>();
for (const c of SHOWN_CATEGORIES) {
  const [cat, sub] = c.from[0]!.split("/");
  // リネージュは取引所では「Gems」の中の小分類 1 つだけなので小分類の英名
  const en = c.key === "Lineage" ? EXC.subcategories.LineageSupports?.nameEn : sub && sub !== "*" ? EXC.subcategories[sub]?.nameEn : EXC.categories.find((x) => x.id === cat)?.nameEn;
  if (en) CATEGORY_EN.set(`c:${c.key}`, en);
}

/** 分類の名前 (今の言葉で) */
export function categoryLabel(id: string): string {
  return lang.value === "en" ? (CATEGORY_EN.get(id) ?? id.replace(/^[a-z]:/, "")) : jaCategory(id);
}

/** poe.ninja の種類の名前 (取れなかった種類の帯、今の言葉で) */
export function ninjaTypeLabel(type: string): string {
  if (lang.value !== "en") return jaNinjaType(type);
  const c = SHOWN_CATEGORIES.find((x) => x.types.includes(type));
  return (c && CATEGORY_EN.get(`c:${c.key}`)) ?? type;
}

/** 前回の表示内容を残しておく場所 (取得中に画面が真っ白になるのを防ぐ) */
const CACHE_KEY = "exiledesk.currency.snapshot";
/** 2 = poe.ninja の表 (2026-12-21、A-10)。poe2scout の時の写しは読まない */
const CACHE_VERSION = 2;
export interface Snapshot {
  v: number;
  league: string;
  leagues: League[];
  ranking: RankedItem[];
  snapshotEpoch: number | null;
  /** 保存した時のそのリーグのレート (1 神 = ? 高貴 / 1 神 = ? カオス)。古い保存分には無い */
  divinePrice?: number;
  chaosDivinePrice?: number;
  savedAt: number;
}

/**
 * 前回の取得結果を保存する。
 *
 * オーナー指摘 (2026-09-17):「更新中でも前のキャッシュを読み込んで表示してほしい。
 * 何も表示がない現象をやめたい」。トレンド (履歴) は数秒で埋まり量も多いので保存しない。
 */
export function writeSnapshot(s: Omit<Snapshot, "v" | "savedAt">): void {
  try {
    const snap: Snapshot = {
      v: CACHE_VERSION,
      league: s.league,
      leagues: s.leagues,
      ranking: s.ranking,
      snapshotEpoch: s.snapshotEpoch,
      divinePrice: s.divinePrice,
      chaosDivinePrice: s.chaosDivinePrice,
      savedAt: Date.now(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(snap));
  } catch {
    /* 容量超過などで保存できなくても表示は続く */
  }
}

/** 保存分を捨てる (前のリーグの写し。今のリーグの物だけ使う、2026-12-21) */
export function dropSnapshot(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    /* 消せなくても読む側で今のリーグか見る */
  }
}

/** 前回の保存分を読む。無い・版が違う・形が違う時は null (形違いは消す) */
export function readSnapshot(): Snapshot | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const snap = JSON.parse(raw) as Snapshot;
    if (snap?.v !== CACHE_VERSION || !Array.isArray(snap.ranking) || snap.ranking.length === 0) return null;
    // 形が違う (古い版で保存した等) キャッシュで画面を壊さない。1 件検査して駄目なら捨てる
    const sample = snap.ranking[0] as Partial<RankedItem>;
    const shapeOk =
      typeof sample?.apiId === "string" &&
      typeof sample?.itemId === "number" &&
      typeof sample?.text === "string" &&
      typeof sample?.groupId === "string" &&
      typeof sample?.exaltedPrice === "number";
    if (!shapeOk) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    // 控えの絵は保存した時の URL (前は外の絵) のまま。読む時に相場と同じ順 (自前 → 外) に通し直す (E-07、01-01)
    snap.ranking = snap.ranking.map((r) => ({ ...r, icon: marketArtOf(r.text, r.icon) }));
    snap.leagues = (snap.leagues ?? []).map((l) => ({
      ...l,
      // 名前は控えの欄から (古い控えに欄が無ければ "" = 外の絵のまま)
      BaseCurrencyIconUrl: marketArtOf(l.BaseCurrencyText ?? "", l.BaseCurrencyIconUrl),
      ExaltedCurrencyIconUrl: marketArtOf(l.ExaltedCurrencyText ?? "", l.ExaltedCurrencyIconUrl),
      DivineCurrencyIconUrl: marketArtOf(l.DivineCurrencyText ?? "", l.DivineCurrencyIconUrl),
      ChaosCurrencyIconUrl: marketArtOf(l.ChaosCurrencyText ?? "", l.ChaosCurrencyIconUrl),
    }));
    return snap;
  } catch {
    /* 壊れていたら無視して普通に取得する */
    return null;
  }
}

/**
 * 保存分のレート。保存に無い古い形なら行から作る (行の神・カオスの値段はそのリーグのレートで作ってある)。作れなければ null
 */
export function snapshotRates(snap: Snapshot): { divine: number; chaosDivine: number } | null {
  if ((snap.divinePrice ?? 0) > 0 && (snap.chaosDivinePrice ?? 0) > 0) {
    return { divine: snap.divinePrice!, chaosDivine: snap.chaosDivinePrice! };
  }
  const r = snap.ranking.find((x) => x.exaltedPrice > 0 && x.divinePrice > 0 && x.chaosPrice > 0);
  if (!r) return null;
  const divine = r.exaltedPrice / r.divinePrice; // 1 神 = ? 高貴
  const chaosEx = r.exaltedPrice / r.chaosPrice; // 1 カオス = ? 高貴
  return chaosEx > 0 ? { divine, chaosDivine: divine / chaosEx } : null;
}

/** 分類の絵 = 代表の品の絵 (A-18): 画像の束 → 相場の代表の品の絵 → fallback (その分類で一番高い品の絵) */
function groupIcon(groupId: string, ranking: RankedItem[], fallback: string): string {
  const rep = shownGroupRep(groupId);
  if (!rep) return fallback;
  return baseArt(rep) ?? runeArt(rep) ?? ranking.find((r) => r.text === rep)?.icon ?? fallback;
}

/** カテゴリ別の表示用リスト。ranking は神換算降順なので各カテゴリ最初のアイテム = 最高額を代表アイコンに使う。 */
export function buildCategoryDisplayList(ranking: RankedItem[]): CategoryDisplay[] {
  const acc = new Map<string, { count: number; icon: string }>();
  for (const r of ranking) {
    const entry = acc.get(r.groupId);
    if (entry) entry.count += 1;
    else acc.set(r.groupId, { count: 1, icon: r.icon });
  }
  return Array.from(acc.entries())
    .map(([id, e]) => ({ id, count: e.count, icon: groupIcon(id, ranking, e.icon), content: isContentGroup(id) }))
    .sort((a, b) => {
      const d = categoryOrderIndex(a.id) - categoryOrderIndex(b.id);
      return d !== 0 ? d : a.id.localeCompare(b.id);
    });
}

/** カテゴリ + 検索で絞る */
export function filterRanking(ranking: RankedItem[], categoryFilter: string, searchQuery: string): RankedItem[] {
  let list = ranking;
  if (categoryFilter !== "all") {
    list = list.filter((r) => r.groupId === categoryFilter);
  }
  const q = searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter((r) => r.text.toLowerCase().includes(q) || rankingNameJa(r.text).toLowerCase().includes(q) || jaCurrency(r.text).toLowerCase().includes(q));
  }
  // 表示順は「神換算」降順 (オーナー指示 2026-06-01)。同一参照になりうるので slice() してから sort
  return list.slice().sort((a, b) => b.divinePrice - a.divinePrice);
}
