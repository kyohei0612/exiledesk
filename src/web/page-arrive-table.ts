/**
 * page-arrive-table.ts — ページを読み込んだ来方ごとに、前の画面 (中身) と送りの位置を戻すかの表 (shared-ui U-27。12-04 決まりの機械管理を強くする、デザイン部長。オーナー 12-04「あ、い」)。
 * 正はこの表 1 枚。page-memo.ts の cameBack (中身)・backNav (位置) が引き、紙 shared-ui.md の U-27 の表は台本 scripts/shared-ui-table.mjs がここから作る (手で書き換えない)。
 * 来方を足すと、ここに答えを書くまで型が通らない。来方の見分け (performance の navigation の type・版替わりの印・referrer) は page-memo.ts の arriveKind。
 * 上の切り替えタブで来た時 (読み込みでない) は page.ts の topOfPage (一番上・最初から)、シミュは戻るでも空から (紙の U-27 の行)。
 * import を持たない (台本が node で直に読むため)。
 */

/** 来方 (並びは紙の並び) */
export const ARRIVE_KINDS = ["back", "stale", "link", "reload", "fresh"] as const;
export type ArriveKind = (typeof ARRIVE_KINDS)[number];

export interface ArriveRule {
  /** 紙に出す来方 */
  ja: string;
  /** 前の画面 (離れる前の中身) を戻すか (page-memo の cameBack・remember) */
  content: boolean;
  /** 前の送りの位置 (スクロール) を戻すか (page-memo の backNav → page.ts の履歴の番号ごとの位置)。戻さない時は一番上 */
  place: boolean;
}

/** オーナー 10-25「開き直したら全部最初の画面、ブクマから来たら絶対最初、リロードはそのページを読み込み直したのと一緒」「戻るは前の画面」・10-28 (ロゴで来ると位置は一番上) */
export const ARRIVE_RULES: Record<ArriveKind, ArriveRule> = {
  back: { ja: "ブラウザの戻る・進む", content: true, place: true },
  stale: { ja: "版替わりの自動の読み直し (人が押したのでない、印 exiledesk-stale-reload の 90 秒の窓)", content: true, place: true },
  link: { ja: "このサイトの中のリンク (記事・使い方のロゴ・ヘッダー = 同じ origin から)", content: true, place: false },
  reload: { ja: "リロード", content: false, place: false },
  fresh: { ja: "開き直し・ブックマーク・アドレスの打ち直し・外のサイトから", content: false, place: false },
};
