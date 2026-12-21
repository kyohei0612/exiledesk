/**
 * gem-watch-auto.ts — 捌き速度の追跡リストを用意する (2026-09-16)
 *
 * 決まり: A-43 (docs/spec/app.md) = 追跡のリーグは今のリーグ。相場が読めるまでは登録しない
 * (空のリーグで記録を消さない)、新しいリーグが始まったら付け替える。
 *
 * 出品の追跡そのものは Rust 側 (market_flow.rs) が回す (既定は自動で回らない、間隔は設定で選ぶ = A-42)。
 * 何を追うかは自動ジェム監視で手で選んだジェム (ジェムコラプトの賭けの「監視」ボタン) だけ。
 * 2026-12-21 (G-07): poe.ninja の使用率ランキングから上位を入れる道は消した (poe.ninja はもう使えない)。
 */
import { bootLog } from "../utils/boot-timing";
import { isTauriRuntime } from "../utils/isTauriRuntime";
import { loadFlow, setWatches } from "../services/market-flow";
import { rowQuery, SALE_KEYS, SALE_KEY_LABEL, watchKey } from "../views/gem-corrupt/row-query";
import { watchGems } from "./watch-settings";
import { jaSkill } from "../i18n/skills-ja";
import { GEMS } from "../views/gem-corrupt/useGemCorrupt";
import { marketStore } from "./market-store";
import { trade2Site } from "../services/trade2/league";

/** 起動直後は他の取得とぶつかるので少し待つ */
const START_DELAY_MS = 30_000;

let started = false;

/** 並び順に左右されない形にして比べる (Rust 側は key を並べ替えて保存するため) */
function canon(v: unknown): string {
  const walk = (x: unknown): unknown => {
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      return Object.keys(o)
        .sort()
        .reduce<Record<string, unknown>>((acc, k) => {
          acc[k] = walk(o[k]);
          return acc;
        }, {});
    }
    return x;
  };
  return JSON.stringify(walk(v));
}

/**
 * 監視するジェムから追跡リストを作る。1 ジェムにつき 3 条件
 * (レベル 21 / 品質 23% / 完成品) を別々に追う (オーナー指示 2026-09-16:
 * 「品質 23% とかでも売れてるか分からんし」)。
 */
export function watchesFromSettings(): { key: string; label: string; note: string; query: unknown }[] {
  const out: { key: string; label: string; note: string; query: unknown }[] = [];
  for (const gem of watchGems()) {
    for (const key of SALE_KEYS) {
      out.push({
        key: watchKey(gem.name, key),
        label: `${jaSkill(gem.name)} (${SALE_KEY_LABEL[key]})`,
        note: gem.note,
        // メタジェムは検索のカテゴリが違う。画面側と同じ判定にする (2026-09-17 全点検で発覚)
        query: rowQuery(gem.name, key, GEMS.find((g) => g.en === gem.name)?.kind === "meta"),
      });
    }
  }
  return out;
}

/**
 * 今のリーグ (相場の読み込みを待ってから)。読めなければ "" (A-43: その時は登録しない)。
 * ジェムコラプトの "Standard" への落とし (market-store の tradeLeague) は使わない。
 */
async function currentLeague(): Promise<string> {
  try {
    await marketStore.ensureMarket();
  } catch {
    /* 読めない時は下で空になる */
  }
  return marketStore.league.value?.Value ?? "";
}

/** 設定を変えた時に呼ぶ。監視するジェムから追跡リストを作り直す。リーグが読めなければ見送って false */
export async function rebuildWatches(): Promise<boolean> {
  const league = await currentLeague();
  if (!league) return false;
  await setWatches(watchesFromSettings(), league, trade2Site());
  return true;
}

/** 起動時に 1 回だけ呼ぶ。保存済みの検索の形が今のコードと違えば登録し直す */
export function startWatchAutoRefresh(): void {
  if (started || !isTauriRuntime()) return;
  started = true;
  setTimeout(() => void rebuildIfQueryChanged(), START_DELAY_MS);
}

/**
 * 保存済みのクエリが今のコードと違っていたら、またはリーグが今のリーグと違えば登録し直す
 * (2026-09-17 全点検、リーグは 2026-12-21 A-43)。
 *
 * 追跡の検索は登録時のクエリを Rust 側がそのまま使い回すので、検索条件を直しても
 * 保存済みの銘柄は古い条件のまま回り続けていた
 * (status が securable のまま / 5 ソケット条件が入っていない、を実際に踏んだ)。
 * 条件が違えば別の市場を見ているのと同じなので、登録し直して記録も作り直す。
 * リーグが変われば Rust (store.rs の merge_watches) が前のリーグの記録を消して付け替える。
 */
async function rebuildIfQueryChanged(): Promise<void> {
  bootLog("監視リストのそろえ直し: 見る");
  try {
    const league = await currentLeague();
    if (!league) return;
    const flow = await loadFlow();
    const want = watchesFromSettings();
    const stale =
      flow.league !== league ||
      want.length !== flow.watches.length ||
      want.some((w) => {
        const cur = flow.watches.find((x) => x.key === w.key);
        return !cur || canon(cur.query) !== canon(w.query);
      });
    if (!stale) return;
    await setWatches(want, league, trade2Site());
  } catch {
    /* 読めない時は次の起動で */
  }
}
