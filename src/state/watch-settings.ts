/**
 * watch-settings.ts — 捌き速度の「何を監視するか」の設定 (オーナー指示 2026-09-17)
 *
 * 監視するのは手で選んだジェムだけ (2026-12-21 から。前は poe.ninja の使用率の上位も入れていた)。
 *
 * 保存先はこの PC の localStorage。実際の追跡登録は state/gem-watch-auto.ts が行う。
 */
import { computed, ref } from "vue";
import {
  loadWatchSettings,
  WATCH_SETTINGS_KEY,
  type WatchSettings,
} from "./watch-settings-defaults";

// 型・既定値・読み込みは watch-settings-defaults.ts へ (2026-09-26 の分割)。今まで通りここから取れる
export {
  DEFAULT_WATCH_SETTINGS,
  MANUAL_ONLY,
  MAX_WATCH_GEMS,
  WATCH_METRIC_LABEL,
  CYCLE_HOUR_OPTIONS,
  RANKING_CYCLE_OPTIONS,
  type WatchMetric,
  type WatchSettings,
} from "./watch-settings-defaults";

const state = ref<WatchSettings>(loadWatchSettings());

export const watchSettings = computed(() => state.value);

export function updateWatchSettings(patch: Partial<WatchSettings>): WatchSettings {
  state.value = { ...state.value, ...patch };
  try {
    localStorage.setItem(WATCH_SETTINGS_KEY, JSON.stringify(state.value));
  } catch {
    /* 保存できなくてもその場では効く */
  }
  return state.value;
}

/** 手動で監視するジェムを足す (上限まで)。既に入っていれば何もしない */
export function addManualGem(en: string): boolean {
  const s = state.value;
  if (!en || s.manual.includes(en)) return false;
  if (s.manual.length >= s.maxGems) return false;
  // 一度外した物を手で足し直したら、除外も解く (外したままだと後で自動の上位に戻れない)
  updateWatchSettings({ manual: [...s.manual, en], excluded: s.excluded.filter((x) => x !== en) });
  return true;
}

export function removeManualGem(en: string): void {
  updateWatchSettings({ manual: state.value.manual.filter((x) => x !== en) });
}

/**
 * 監視リストから 1 件外す。手で足した物は消し、使用率ランキングから入った物は除外に入れる。
 * どちらも記録は消えない (7 日以内に戻せば続きから追える)。
 */
export function dropWatchGem(en: string): void {
  const s = state.value;
  const droppedAt = { ...s.droppedAt, [en]: Date.now() };
  if (s.manual.includes(en)) {
    updateWatchSettings({ manual: s.manual.filter((x) => x !== en), droppedAt });
    return;
  }
  updateWatchSettings({ excluded: s.excluded.includes(en) ? s.excluded : [...s.excluded, en], droppedAt });
}

/** 外したジェムを画面に置いておく時間 (自動巡回の 1 巡と同じ 8 時間) */
export const DROPPED_KEEP_MS = 8 * 3600 * 1000;

/**
 * 最近外したジェム (新しい順)。8 時間を過ぎた分は落とす。
 * 「戻す」で監視に入れ直せるようにするための一時置き場 (オーナー指示 2026-09-20)。
 */
export function recentlyDropped(now = Date.now()): { name: string; at: number }[] {
  return Object.entries(state.value.droppedAt)
    .filter(([, at]) => now - at < DROPPED_KEEP_MS)
    .map(([name, at]) => ({ name, at }))
    .sort((a, b) => b.at - a.at);
}

/** 外したジェムを監視に戻す (除外も解いて、一時置き場からも消す) */
export function restoreWatchGem(en: string): boolean {
  const s = state.value;
  const droppedAt = { ...s.droppedAt };
  delete droppedAt[en];
  if (s.manual.includes(en) || s.manual.length >= s.maxGems) {
    updateWatchSettings({ excluded: s.excluded.filter((x) => x !== en), droppedAt });
    return s.manual.includes(en);
  }
  updateWatchSettings({ manual: [...s.manual, en], excluded: s.excluded.filter((x) => x !== en), droppedAt });
  return true;
}

/** 一時置き場から消す (戻さずに忘れる) */
export function forgetDropped(en: string): void {
  const droppedAt = { ...state.value.droppedAt };
  delete droppedAt[en];
  updateWatchSettings({ droppedAt });
}

export function isManualGem(en: string): boolean {
  return state.value.manual.includes(en);
}

export interface WatchGem {
  name: string;
  /** 手動で足したか (2026-12-21 から手で選んだ物だけなので常に true) */
  manual: boolean;
  /** 画面に出すメモ */
  note: string;
}

/**
 * 設定から「監視するジェム」を決める。手で選んだジェムだけ (合計 maxGems まで)。
 * 2026-12-21 (G-07): poe.ninja の使用率ランキングから上位を入れる道は消した。
 */
export function watchGems(s: WatchSettings = state.value): WatchGem[] {
  return s.manual.slice(0, s.maxGems).map((name) => ({ name, manual: true, note: "手動で追加" }));
}
