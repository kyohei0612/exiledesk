/**
 * use-watch-actions.ts — 自動ジェム監視の監視リストの操作 (反映 / 外す / 戻す)
 * 足すのはジェムコラプトの賭けの「監視」ボタン (state/watch-replace.ts)。検索で足す欄と使用率ランキングは 2026-12-21 に消した (G-07)
 *
 * GemWatch.vue から切り出し (2026-09-26)。状態は画面 (GemWatch.vue) が持ち、ここは受け取って操作するだけ。
 */
import { computed, type ComputedRef, type Ref } from "vue";
import { loadFlow, type FlowStore } from "../../services/market-flow";
import {
  dropWatchGem,
  recentlyDropped,
  restoreWatchGem,
  updateWatchSettings,
  watchSettings,
  type WatchGem,
} from "../../state/watch-settings";
import { rebuildWatches } from "../../state/gem-watch-auto";
import { askConfirm } from "../../state/confirm-dialog";
import { jaGemName } from "./ja-gem-name";

export interface WatchActionDeps {
  gems: ComputedRef<WatchGem[]>;
  flowStore: Ref<FlowStore | null>;
  busy: Ref<boolean>;
  message: Ref<{ ok: boolean; text: string } | null>;
  /** 1 秒ごとの時計 (ミリ秒) */
  nowMs: Ref<number>;
}

export function useWatchActions({ gems, flowStore, busy, message, nowMs }: WatchActionDeps) {
  const s = watchSettings;

  /**
   * 設定を書き換えるだけ。監視の切り替えは「監視を開始」ボタンで明示的に行う
   * (オーナー指示 2026-09-17:「アセンダンシー変えるとすぐ自動取得が止まって新しいのが始まる。
   * 一覧を取得して表示してから、開始ボタンで始めたい」)。
   */
  function apply(patch: Parameters<typeof updateWatchSettings>[0]): void {
    updateWatchSettings(patch);
  }

  /** 設定から決まる監視リストと、今まさに巡回している銘柄の差 */
  const diff = computed(() => {
    const want = new Set(gems.value.map((g) => g.name));
    const now = new Set((flowStore.value?.watches ?? []).filter((w) => w.auto).map((w) => w.key.split("::")[0]));
    const add = [...want].filter((n) => !now.has(n));
    const drop = [...now].filter((n) => !want.has(n));
    return { add, drop, changed: add.length > 0 || drop.length > 0 };
  });

  /** 設定を追跡に反映する */
  async function sync(confirmDrop = false): Promise<void> {
    if (busy.value) return;
    // 今測っているジェムが外れる時は先に確認 (間違えて押した時の保険。2026-09-20)
    if (confirmDrop && diff.value.drop.length > 0) {
      const names = diff.value.drop.map((n) => jaGemName(n)).join(" / ");
      const ok = await askConfirm(`今の監視から ${diff.value.drop.length} ジェムが外れます。\n${names}`, {
        title: "監視リストを入れ替える",
        okLabel: "入れ替える",
      });
      if (!ok) return;
    }
    busy.value = true;
    try {
      await rebuildWatches();
      flowStore.value = await loadFlow();
      message.value = { ok: true, text: `監視リストを更新しました (${gems.value.length} ジェム / ${gems.value.length * 3} 銘柄)` };
    } finally {
      busy.value = false;
    }
  }

  /**
   * 監視リストから 1 件外す (記録は消えない。8 時間は下の「最近外したジェム」から戻せる)。
   */
  async function remove(en: string): Promise<void> {
    dropWatchGem(en);
    await sync();
  }
  /**
   * 最近外したジェム (8 時間だけ置いておく)。オーナー指示 2026-09-20:
   * 「監視中ジェムの下に除外したジェムたちを 1 日だけ置いておこう。8 時間でキャッシュクリアで
   *   そこ表示しなくて OK になるように。メモリ機能的な」。
   * 1 秒ごとの時計 (nowMs) を見ているので、8 時間を過ぎた分は自然に消える。
   */
  const dropped = computed(() => recentlyDropped(nowMs.value));
  function restore(en: string): void {
    if (!restoreWatchGem(en)) {
      message.value = { ok: false, text: `戻せません (監視の上限 ${s.value.maxGems} ジェムに達しています)` };
      return;
    }
    void sync();
  }

  return { apply, diff, sync, remove, dropped, restore };
}
