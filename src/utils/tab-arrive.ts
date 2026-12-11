/**
 * 上の切り替えタブで来た直後か (スイッチ backPlace、U-27)。web/page.ts の topOfPage が印を付け、開いた時に自分で送る部品 (ベース選びの一覧など) は
 * この間 (2 秒) は送らずに一番上のまま (オーナー 10-28「エミュレーターとか押したらさ、MODにスクロールされるでしょ。…一番上にそのまま案内させておkだよ」)
 */
let at = -Infinity;
export const markTabArrive = (): void => { at = performance.now(); };
export const cameByTab = (): boolean => performance.now() - at < 2000;
/** 今の画面の移りが上のタブ (topOfPage) で起きたか。移りの見張り (look-mark.ts) が移った直後に読むので短く 0.5 秒 (その後の段の移りは数えない、U-49e ①⑥) */
export const justArrivedByTab = (): boolean => performance.now() - at < 500;

/** ベースを押した直後か (1.5 秒)。ベース選びの部品 (BaseCatalog) はどの置き場の物もこの間は一覧へ送らない (オーナー 10-28「ベースを選んで、最初の挙動でスクロールがMODから始まる」) */
let picked = -Infinity;
export const markBasePick = (): void => { picked = performance.now(); };
export const justPickedBase = (): boolean => performance.now() - picked < 1500;

/**
 * 上の切り替えタブを押して移った (離れる時の確かめ U-28 を通った) 時に呼ぶ口 (U-27「状態も最初から」)。各画面が自分の状態を最初に戻す。
 * 呼ぶのはエミュレーター・シミュレーターのタブ (ModeTabs の pick)。受け手はエミュ (views/craft-stage/use-tab-fresh.ts)・シミュ (views/simulator/tree/use-sim-tab-fresh.ts)。
 * go = タブの移り (シミュはベース選びを開く)。受け手が true を返したら預かった = 確かめ (U-28) を聞いてから受け手が go を呼ぶ。誰も預からなければすぐ go
 */
export type TabName = "hand" | "sim";
type TabFn = (t: TabName, go: () => void) => boolean | void;
const tabFns = new Set<TabFn>();
export function onTabPick(fn: TabFn): () => void {
  tabFns.add(fn);
  return () => { tabFns.delete(fn); };
}
let pickT: TabName | null = null, pickAt = -Infinity;
export const tabPicked = (t: TabName, go: () => void = () => {}): void => {
  pickT = t; pickAt = performance.now();
  for (const fn of tabFns) if (fn(t, go) === true) return;
  go();
};
/** 上のタブで t を押した直後か (5 秒まで・読んだら消える)。受け手がまだ居ない画面 (シミュの外から来て木のページが後から開く) が開いた時に読む */
export function takeTabPick(t: TabName): boolean {
  const hit = pickT === t && performance.now() - pickAt < 5000;
  pickT = null;
  return hit;
}
