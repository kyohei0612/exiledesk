/**
 * _unique-page-alias.mjs — クライアントのユニーク名 (unique-art.json の名前) と poe2db 1.0 の頁・トレードの名前の違い (12-18 jin-rest-1218)
 *
 * SAME_AS: クライアントの綴りが違うだけで、トレードの名前 (= poe2db の頁の英語名) で前から入っている物。重ねて足さない。
 * PAGE_SLUG: poe2db の頁の名前が slugOf (アポストロフィを消し、記号を _ に) と違う物。頁は EXTRA_PAGES に 12-18 に 1.2 秒おきで取った。
 * 取れなかった物 (poe2db 1.0 で 404): Aerisvane's Wings・Husk of Dreams・Infernoclasp・Sekhema's Resolve (3 つ)・The Dancing Mirage。
 * 頁はあるが入れない物: Echo of Kalandra (ベースの行が無い)・Kingsguard (中身が空)・Graveturn Bell (頁 Dead_Ringer のベースが「[DNT]」= 未完成)。
 */
export const EXTRA_PAGES = "data-cache/poe2db-unique-pages-2026-12-18b";
/** クライアントの名前 → トレード・poe2db の名前 (前から入っている) */
export const SAME_AS = {
  Brynabas: "Byrnabas",
  "Horns of Bynden": "Horns of Brynden",
  "Splinter of Loratta": "Splinter of Lorrata",
  "The Immortan": "The Road Warrior",
};
/** クライアントの名前 → poe2db の頁 (EXTRA_PAGES の <slug>_jp.html) */
export const PAGE_SLUG = {
  "Seven-League Step": "Seven-League_Step",
};
