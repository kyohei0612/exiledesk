/**
 * watch-settings-defaults.ts — 監視設定の型・既定値と、localStorage からの読み込み (版の移行を含む)
 *
 * watch-settings.ts から切り出し (2026-09-26)。状態 (ref) は持たない (watch-settings.ts に 1 つだけ)。
 * 呼ぶ側は今まで通り watch-settings から取れる。
 *
 * 決まり: A-41 (docs/spec/app.md) = 監視は手で選んだジェム 7 つまで、外した物は 8 時間「最近外した」に置く。
 * 2026-12-21 (G-07) v5: 使用率ランキング時代の項目 (klass・metric・minUsers・excluded・autoTop・rankingCycleHours) を外した。
 * 前の版の保存は maxGems・manual・droppedAt だけ引き継いで読む (残りの項目は読み飛ばす)。
 */

export interface WatchSettings {
  /** 設定の版。保存の形を変えた時に上げる */
  v: number;
  /** 監視できるジェムの上限。増やすほど trade2 のリクエストが増える */
  maxGems: number;
  /** 手で足したジェム (英語名) */
  manual: string[];
  /**
   * 外した時刻 (英語名 → ミリ秒)。外したジェムを少しの間だけ画面に置いて、戻せるようにする。
   * オーナー指示 2026-09-20:「監視中ジェムの下に除外したジェムたちを置いておこう。
   * 8 時間でキャッシュクリアでそこ表示しなくて OK になるように。メモリ機能的な」。
   */
  droppedAt: Record<string, number>;
}

/** 一括取得の自動の間隔の選択肢 (時間、A-42) */
export const CYCLE_HOUR_OPTIONS = [1, 2, 3, 4, 6, 8, 12, 24] as const;

/** 監視できるジェムの上限 (オーナー指示 2026-09-20「監視ジェム最大 7 にしよう」)。
 *
 * 7 ジェム = 21 銘柄 × 2 = **42 リクエスト**で 1 巡。ログイン中に通っている線が
 * 15 分 60 本 (2026-09-19 の実測) なので、1 巡が 15 分の枠に収まる。
 * 以前の 18 ジェムは 108 リクエストで、どう間隔を空けても 15 分の枠を 2 周ぶん食べていた。
 */
export const MAX_WATCH_GEMS = 7;

/** 既定値 (上限は 2026-09-20 に 18 → 7)。v5 = 2026-12-21 に手で選んだジェムだけの形にした */
export const DEFAULT_WATCH_SETTINGS: WatchSettings = {
  v: 5,
  maxGems: MAX_WATCH_GEMS,
  manual: [],
  droppedAt: {},
};

export const WATCH_SETTINGS_KEY = "exiledesk.watch-settings";

export function loadWatchSettings(): WatchSettings {
  try {
    const raw = localStorage.getItem(WATCH_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_WATCH_SETTINGS };
    // どの版の保存も maxGems・manual・droppedAt は同じ形なので、そのまま引き継ぐ (v4 以前の使用率ランキングの項目は捨てる)
    const s = JSON.parse(raw) as Partial<WatchSettings>;
    const maxGems = clamp(s.maxGems, 1, MAX_WATCH_GEMS, DEFAULT_WATCH_SETTINGS.maxGems);
    return {
      v: DEFAULT_WATCH_SETTINGS.v,
      maxGems,
      manual: capManual(s.manual, maxGems),
      droppedAt: stamps(s.droppedAt),
    };
  } catch {
    return { ...DEFAULT_WATCH_SETTINGS };
  }
}

/** 外した時刻の表 (壊れた値は捨てる) */
const stamps = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (v && typeof v === "object") {
    for (const [k, t] of Object.entries(v as Record<string, unknown>)) if (typeof t === "number" && Number.isFinite(t)) out[k] = t;
  }
  return out;
};

/**
 * 手で足したジェムを上限まで切り詰める。
 *
 * オーナー報告 2026-09-20「監視リストへ追加がなぜかできない、反応しない」:
 * 上限を 7 に下げる前の設定には 7 個より多く入っていることがあり、画面は 7 個しか出さないのに
 * 枠は埋まっているので「監視へ +」がずっと押せない (しかも見た目が変わらないので無反応に見える)
 * 状態になっていた。読み込み時に見えている分だけに揃える。
 */
const capManual = (v: unknown, max: number): string[] => strings(v).slice(0, max);

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function clamp(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? Math.round(v) : fallback;
  return Math.min(max, Math.max(min, n));
}
