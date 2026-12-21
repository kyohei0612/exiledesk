/**
 * 押した数の数え (Y-67、2026-11-14 オーナー「使ってないボタンとか把握したいし分析周りちょっと強化しようか」「ボタンの数えも足してええよ」)。
 * Web の押せる物 (ボタン・タブ・切り替え・リンク) を押した数を端末の中で名前ごとに数え、track.ts の pull (離れる時の 1 便) で
 * ui_tally {t: {名前: 回数}, s: 開いてから何秒目か} を 1 件だけ記録に足す (エミュの手の数え useTally と同じ。D1 の行も問い合わせも増えない)。
 * 名前 (12-21 オーナー「どのクリックで押せるところ後から何回押されたとか色々分析できるように」で整理):
 *   ① data-ui (「.」で始まる物は使い回しの部品の名札で、前に近い親の名前を付ける。例 HelpTip の .help → stage-settings.help)
 *   ② その物の最初の data-* (値が短い英数なら =値)
 *   ③ リンク (<a>) は link:<行き先の種類>@<近い親の名前>。行き先はよそのサイトなら名前 (poe.ninja)、このサイトなら道の頭の 1 段 (about・blog・page=guide)
 *   ④ どれも無ければ ?<一番近い親の名前> (= どれか分からない。scripts/check-ui-names.mjs が数える)
 *   ボタンの字・入力欄の中身・URL の残り (クエリ・記事の id) は入れない (Y-62)。
 * 数えない: スイッチ uiTally が閉じている・記録しない端末 (Y-63)・チュートリアルの中 (Y-65、エミュのコースとシミュのチュートリアル)
 */
import { craftStage } from "../state/craft-stage";
import { noLog } from "../utils/no-log";

const SEL = 'button, [role="button"], [role="tab"], input[type="checkbox"], input[type="radio"], a[href], [data-ui]';
/** 1 便の名前の数の上限。12-21 に 12 月の記録 14,184 便を数えた: 名前の数は真ん中 5・上から 1% で 49・一番多い便で 93。名前を細かく分けた分の余りを見て 100 → 150 */
const MAX_NAMES = 150;
const MAX_LEN = 48;
/** 値を名前に入れてよい形 (英数と - _ . : だけ、20 字まで。文や人が打った物は入らない) */
const SAFE_VAL = /^[A-Za-z0-9_.:-]{1,20}$/;
const tally = new Map<string, number>();
const pauses: Array<() => boolean> = [];

/** チュートリアルの間など、数えない時を足す (シミュのチュートリアルが自分の「始まっている」を渡す) */
export function pauseUiTallyWhen(f: () => boolean): void { pauses.push(f); }

/** その物の最初の data-* (Vue の scoped の data-v-* は外す) */
function dataName(el: Element): string | null {
  for (const a of Array.from(el.attributes)) {
    const n = a.name;
    if (!n.startsWith("data-") || n.startsWith("data-v-") || n === "data-ui") continue;
    const k = n.slice(5);
    return SAFE_VAL.test(a.value) ? `${k}=${a.value}` : k;
  }
  return null;
}
/** 一番近い親の名前 (data-ui か最初の data-*。「.」で始まる部品の名札は飛ばす) */
function parentName(el: Element): string | null {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const ui = p.getAttribute("data-ui");
    const u = ui && !ui.startsWith(".") ? ui : dataName(p);
    if (u) return u;
  }
  return null;
}
/** リンクの行き先の種類 (よそはサイトの名前、このサイトは道の頭の 1 段。残りは入れない) */
function linkDest(a: HTMLAnchorElement): string {
  let u: URL;
  try { u = new URL(a.href, location.href); } catch { return "?"; }
  if (u.origin !== location.origin) return u.hostname.replace(/^www\./, "").slice(0, 24) || "?";
  const seg = u.pathname.split("/").filter((x) => x && x !== "en")[0] ?? "";
  if (!seg || seg === "web.html" || seg === "index.html") { const pg = u.searchParams.get("page"); return pg && SAFE_VAL.test(pg) ? `page=${pg}` : "top"; }
  return SAFE_VAL.test(seg) ? seg.replace(/\.html$/, "") : "page";
}
/** 押した物の名前 (上の ①〜④)。開発版の見張り (check-ui-names) も同じ物を使う */
export function uiName(el: Element): string {
  const ui = el.getAttribute("data-ui");
  if (ui) return (ui.startsWith(".") ? `${parentName(el) ?? ""}${ui}` : ui).slice(0, MAX_LEN);
  const own = dataName(el);
  if (own) return own.slice(0, MAX_LEN);
  const par = parentName(el);
  if (el instanceof HTMLAnchorElement) return `link:${linkDest(el)}${par ? `@${par}` : ""}`.slice(0, MAX_LEN);
  return par ? `?${par}`.slice(0, MAX_LEN) : "?";
}

/** 開発版だけの数え (送らない。見張りの台本が名前ごとに分かれたかを見る) */
const devSeen = new Map<string, number>();

function count(el: Element | null): void {
  if (!el) return;
  if (craftStage.play.value === "lesson" || pauses.some((f) => f())) return;
  if (import.meta.env.DEV) { const d = uiName(el); devSeen.set(d, (devSeen.get(d) ?? 0) + 1); }
  if (noLog()) return;
  const n = uiName(el);
  if (!tally.has(n) && tally.size >= MAX_NAMES) return;
  tally.set(n, (tally.get(n) ?? 0) + 1);
}

/** 入口で 1 回 (track.ts の startTracking から)。select は開いただけでは数えず、選び替えた時に数える */
export function startUiTally(): void {
  document.addEventListener("click", (e) => { const t = e.target; if (t instanceof Element) count(t.closest(SEL)); }, { capture: true, passive: true });
  document.addEventListener("change", (e) => { const t = e.target; if (t instanceof HTMLSelectElement) count(t); }, { capture: true, passive: true });
  // 開発版だけ: 見張りの台本が画面の押せる物の名前を引く口 (本番の作りには入らない)
  if (import.meta.env.DEV) Object.assign(window, { __uiName: uiName, __uiTallyDev: () => Object.fromEntries(devSeen) });
}

/** 溜まった数を取り出して空にする (track.ts の pull から)。無ければ null */
export function takeUiTally(): Record<string, number> | null {
  if (!tally.size) return null;
  const t = Object.fromEntries(tally);
  tally.clear();
  return t;
}
