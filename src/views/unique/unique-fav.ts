/**
 * unique-fav.ts — タブ「ユニーク」の ★ お気に入りの覚える所 (app.md A-19b。形・数・言葉はカレンシーの ★ = A-17c の currency-fav.ts と同じ)
 *
 *   favs / isFav / toggleFav   `exiledesk.unique.fav` (poe.ninja の detailsId、足した順、30 まで)
 * カレンシーの ★ とは別の置き場 (品の id の形が違う)。左の分類の「★ お気に入り」の値はカレンシーと同じ FAV_CATEGORY を使う。
 * 読めない JSON・形の違う物は黙って空。ほかのタブの書きは `storage` の知らせで読み直す。
 */
import { ref, type Ref } from "vue";

export const UNIQUE_FAV_KEY = "exiledesk.unique.fav";
export const UNIQUE_FAV_MAX = 30;

const parse = (raw: string | null): string[] => {
  try {
    const v: unknown = raw == null ? null : JSON.parse(raw);
    return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && x !== ""))].slice(0, UNIQUE_FAV_MAX) : [];
  } catch {
    return [];
  }
};
const read = (): string[] => {
  try {
    return parse(localStorage.getItem(UNIQUE_FAV_KEY));
  } catch {
    return [];
  }
};
const write = (v: string[]): void => {
  try {
    localStorage.setItem(UNIQUE_FAV_KEY, JSON.stringify(v));
  } catch {
    /* 保存できなくてもその場では使える */
  }
};

const data = ref<string[]>(read());
export const uniqueFavs: Readonly<Ref<string[]>> = data;
export function isUniqueFav(id: string): boolean {
  return data.value.includes(id);
}
/** ★ を付け外す。30 を超えて足そうとした時は足さずに "full" */
export function toggleUniqueFav(id: string): "added" | "removed" | "full" {
  const cur = data.value;
  if (cur.includes(id)) {
    data.value = cur.filter((x) => x !== id);
    write(data.value);
    return "removed";
  }
  if (cur.length >= UNIQUE_FAV_MAX) return "full";
  data.value = [...cur, id];
  write(data.value);
  return "added";
}

try {
  window.addEventListener("storage", (e) => {
    if (e.key === UNIQUE_FAV_KEY) data.value = read();
  });
} catch {
  /* window の無い所 */
}
