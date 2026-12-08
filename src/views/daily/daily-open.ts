/**
 * daily-open.ts — 締めた日の順位の人のレシピをシミュで開く (D-50b)。共有のレシピの URL (#recipe=) と同じ道を通すので、
 * 開くのは保存したレシピの写し (触っても元は変わらない)。PC はシミュの木、スマホは見るだけの画面に着く (recipe-share の openSharedRecipe)
 */
import { nextTick, ref } from "vue";
import { packJson } from "../../services/craft-stage/share";
import { openSharedRecipe } from "../../state/for-share/sim-links";
import { closeDailyPage, openDailyPage } from "../../web/page";
import { dailyPage, type DailyView } from "../../state/web-page";
import { DAILY_BUILT, rankRecipeOf, viewPost } from "./daily-api";
import type { Course } from "./daily-course";
import { fillBothAims } from "./daily-both-aims";
import { flag } from "../../web/release-flags";

/**
 * デイリーのページに戻った時、URL の #recipe= を外す (D-50b)。上の openRankRecipe は木を開くために一覧の履歴に #recipe= を置くので、
 * ブラウザの戻るで一覧へ来るとそのまま残っていた (11-22 スマホのデイリーの導線 1)。履歴の番号 (state) はそのまま
 */
export function dropRecipeHash(): void {
  if (!location.hash.startsWith("#recipe=")) return;
  try { history.replaceState(history.state, "", location.pathname + location.search); } catch { /* 外せなくても読める */ }
}

/** 開けたら true。今日の分・木が無い・つながらない時は false (画面が一言出す) */
async function openRankRecipe(id: string, name: string, day: string, course?: Course): Promise<boolean> {
  const got = await rankRecipeOf(id, name, course); // course = 2 コースの人の行 (D-39f)
  if (!got) return false;
  let t: unknown;
  try { t = JSON.parse(got.recipe); } catch { return false; }
  // 開けた時に 1 回、開いた記録を置く (D-50e。自分のレシピ・記録しない端末は送らない)
  viewPost(id, name, course);
  // シミュの「いずれかの元素耐性」(S-10h) の読み替えをさせない印。お題の判定は元素ごとなので、写しも元素ごとの狙いのまま開く (シミュ部長 49 と合わせ、11-14)
  if (t && typeof t === "object") (t as { eleAny?: number }).eleAny = 1;
  // 「2 つとも付いた」箱の手の ☑ が保存で落ちた提出 (いずれか 2 本を偉大なる高貴などで狙った手) は、開く前に補う (11-23、daily-both-aims)
  if (t && typeof t === "object") fillBothAims(t as { picks?: unknown; memoAims?: unknown });
  // 提出した時の形のまま開く印 (D-50h): 提出の数を渡す。写し builtZ は提出の木に入ったまま。受けるのはシミュの口 (版を比べず写しで開く・写しが無ければ注記)
  if (DAILY_BUILT && t && typeof t === "object" && got.cost != null && got.rate != null) (t as { dailyPast?: { cost: number; rate: number } }).dailyPast = { cost: got.cost, rate: got.rate };
  const code = await packJson({ v: 2, n: `${name} (${day})`, t });
  // #recipe= は一覧を閉じる前に置く (閉じると木のページが開き、開き直し resumeTree が #recipe= を見て前のレシピを戻さない。
  // 後に置くと、前に開いた昨日のレシピで今日のレシピが上書きされた、11-14 オーナーのスマホ。URL の書き直し urlFor は # を残す)
  // (dailyBackSave、オーナー 12-09「修正しようか」) 履歴の番号 (history.state の edIdx) を残し、一覧は先に閉じない。
  // 前は state を null にし、一覧を閉じて (クラフト台の履歴が 1 つ積まれる) から木を開いたので、木からの戻るの窓で「保存せず進む」を選ぶとクラフト台へ落ちた。
  // 木を開く openTreePage がデイリーを閉じるのと木を開くのを一度にするので、戻るは 木 → 開いた元のデイリーの画面
  const back = flag("dailyBackSave");
  history.replaceState(back ? history.state : null, "", `${location.pathname}${location.search}#recipe=${code}`);
  if (!back) closeDailyPage();
  openSharedRecipe();
  return true;
}

/**
 * デイリーのボタンでページを移る (D-15b)。移った先は頭から出す (前のページの位置のままだと、スマホで新しいページの途中が出た、11-09 オーナー「スクロールがきもい」)。
 * 送るのは履歴を積んだ後 (page.ts は積む時に今の位置を戻り先として覚えるので、先に送ると戻るで頭に戻ってしまう)。移るのをやめた時 (保存の確かめ) は送らない
 */
export function goDaily(to: DailyView): void {
  openDailyPage(to);
  void nextTick(() => { const d = dailyPage.value; if (d && d.view === to.view && (d.q ?? null) === (to.q ?? null)) window.scrollTo(0, 0); });
}

/**
 * 諦めた後にその日の順位の表へ移る (D-37b2、スイッチ dailyGiveRank、オーナー 12-09「普通にレシピ見たい人いるから諦めてランキング表示ボタン作ってくれ」)。
 * お題のページ (頭から出す D-15b) へ移り、描けたら順位の表の頭まで送る。もうお題のページなら移らずに送るだけ
 */
export function goRank(id: string): void {
  const d = dailyPage.value;
  if (!(d && d.view === "detail" && d.q === id)) goDaily({ view: "detail", q: id });
  // goDaily の頭へ送る (nextTick) の後で送る。表は描くのに 1 拍かかるので次の描きの後
  void nextTick(() => requestAnimationFrame(() => document.querySelector("[data-daily-rank]")?.scrollIntoView({ block: "start" })));
}

/**
 * 挑戦のページを直に開いた時 (別のタブ・ブックマーク・前の挑戦の URL) に、下へ一覧を敷く = ブラウザの戻るで 挑戦 → 一覧 (D-37k)。
 * 敷くのはこの読み込みの最初のページが挑戦の時の 1 回だけ (読み直し・戻る / 進むで来た時は前の履歴があるので敷かない)。
 * 履歴の番号 (edIdx) は page.ts が最初のページに付けた 0 のまま 2 つとも置く (page.ts の番号とずれない。0 どうしの戻るはそのまま移る)
 */
let seated = false;
export function seatListUnder(): void {
  if (seated) return;
  seated = true;
  try {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const st = history.state as { edIdx?: unknown } | null;
    if (nav?.type !== "navigate" || (st?.edIdx ?? 0) !== 0 || new URLSearchParams(location.search).get("page") !== "daily-start") return;
    const here = location.href;
    const list = new URL(here);
    list.searchParams.delete("q");
    list.searchParams.set("page", "daily");
    list.hash = "";
    history.replaceState(st, "", list);
    history.pushState(st, "", here);
  } catch { /* 積めなくても挑戦は開く */ }
}

/** 順位の表で使う: busy = 開いている途中の名前、failed = 開けなかった名前 (行の下に一言) */
export function useRankRecipe() {
  const busy = ref<string | null>(null);
  const failed = ref<string | null>(null);
  async function open(id: string, name: string, day: string, course?: Course): Promise<void> {
    if (busy.value) return;
    busy.value = name; failed.value = null;
    const ok = await openRankRecipe(id, name, day, course);
    busy.value = null;
    if (!ok) failed.value = name;
  }
  return { busy, failed, open };
}
