/**
 * currency-fav.ts — カレンシー相場の ★ お気に入りの覚える所 (A-17c)
 *
 * 画面 (CurrencyRanking.vue・components/currency/RankingTable.vue) は下の口だけを呼び、localStorage を直に読まない。
 *   favs / isFav / toggleFav   `exiledesk.currency.fav`     (品の番号 apiId、足した順、30 まで)
 *   FAV_CATEGORY              左の分類の「★ お気に入り」の値 (categoryFilter に入れる。押すと ★ の物だけの表)
 * アプリと Web (A-19) で同じ口。置き場はそれぞれのブラウザ (アプリは Tauri の WebView) なので ★ は別々。
 * 形と言葉はヴァールの天秤の ★ (gem-corrupt/vaal-memory.ts の ①) にそろえた。読めない JSON・形の違う物は黙って空。
 * 読みは Vue の ref (同じタブの別の画面がすぐ替わる)、ほかのタブの書きは `storage` の知らせで読み直す。
 */
import { ref, type Ref } from "vue";

export const CURRENCY_FAV_KEY = "exiledesk.currency.fav";
export const CURRENCY_FAV_MAX = 30;
/** 左の分類の「★ お気に入り」(ゲームの分類の名前と重ならない値) */
export const FAV_CATEGORY = "★fav";

function readRaw(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}
function writeRaw(key: string, v: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* 保存できなくてもその場では使える */
  }
}

const parseFavs = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x !== ""))].slice(0, CURRENCY_FAV_MAX) : [];

const favData = ref<string[]>(parseFavs(readRaw(CURRENCY_FAV_KEY)));

/** ★ の品 (apiId、足した順) */
export const favs: Readonly<Ref<string[]>> = favData;
export function isFav(apiId: string): boolean {
  return favData.value.includes(apiId);
}
/** ★ を付け外す。30 を超えて足そうとした時は足さずに "full" */
export function toggleFav(apiId: string): "added" | "removed" | "full" {
  const cur = favData.value;
  if (cur.includes(apiId)) {
    favData.value = cur.filter((x) => x !== apiId);
    writeRaw(CURRENCY_FAV_KEY, favData.value);
    return "removed";
  }
  if (cur.length >= CURRENCY_FAV_MAX) return "full";
  favData.value = [...cur, apiId];
  writeRaw(CURRENCY_FAV_KEY, favData.value);
  return "added";
}

// ほかのタブ (Web を 2 枚開いた時) の書きを読み直す
try {
  window.addEventListener("storage", (e) => {
    if (e.key === CURRENCY_FAV_KEY) favData.value = parseFavs(readRaw(CURRENCY_FAV_KEY));
  });
} catch {
  /* window の無い所 (検算の台本) */
}
