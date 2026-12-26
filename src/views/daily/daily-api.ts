/**
 * daily-api.ts — デイリーのサーバーの口 (D-56、server/live/src/daily/)。画面はここしか呼ばない。
 * 一覧 (GET /daily.json) は reactive な控え `daily.remote` に入れ、画面は同期の関数で読む。書く口 (名前・スタート・提出・札・投稿) は async。
 * この端末に残すのは名前の控え (nickId + 本人の確かめのコード、画面には出さない D-52)・挑戦の写しと木 (D-32「木は端末に残す」)・自分の投稿 (D-15) だけ。
 * 時刻の式は daily-time.ts (server/live/src/daily/time.ts と同じ)、投稿の口は daily-box-api.ts。時刻と 1 日 1 回の正はサーバー (D-32)
 */
import { reactive, toRaw } from "vue";
import { WEB_API_BASE } from "../../web/config";
import { SLOTS } from "./daily-gen";
import { awardsOf, shownAward, type Award, type DayResult } from "./daily-titles";
import { byScore, rankCmp, squaredDay, zeroRanked } from "./daily-score";
import { DEV_BUILD } from "../../web/release-flags";
import { keepTabTree, tabTreeOf } from "./daily-tree-keep";
import { noPrices, slimTries } from "./daily-slim";
import { RECIPE_MAX, recipeBytes, recipeKb, type RecipeLarge } from "./daily-recipe-size";
import { awayOff, dropPick, pickedCourse, type Course } from "./daily-course";
import { trackOnce } from "../../utils/track";
import { swapSlot, type DailyTopic, type DailyRecord, type DailyTry, type DailyRankRow, type DailyNick, type DailyBoxItem, type Title, type WeekDay, type Remote, type Local } from "./daily-shape";
export { SLOT_KEYS, TREE_N, TREE_MAX, treeCount, slotsOf, SUBMIT_NOTE_MAX, swapSlot, addSlot, copySlot } from "./daily-shape";
export type { DailyAim, DailyTopic, DailyRecord, DailyTry, TreeRun, DailySlot, DailyRankRow, DailyNick, DailyBoxItem } from "./daily-shape";
import { canStartAt, DAY, dayNoOf, endOf, H16, HARD_LIMIT_MS, HARD_MIN, JST, startOk, TIME_LIMIT_MS, todayId, untilRefresh, CLOSE_TEXT, closedText } from "./daily-time";
export { canStartAt, CLOSE_TEXT, closedText, DAY, dayNoOf, H16, HARD_LIMIT_MS, HARD_MIN, JST, TIME_LIMIT_MS, todayId, untilRefresh };

/** 順位に載る完成率の下限 (%、D-02)。11-09 から 1 人でも完成すれば載る (100 人回しなので 1%、前は 90) */
export const SOLVE_RATE = 1;
export const NICK_MAX = 12;
/** 名前の幅の上限 (D-51a、スイッチ nickWidth、サーバーの nick.ts と同じ): 全角 10 字 = 半角 20 字。半角 = U+0000〜00FF・半角カナ */
export const NICK_WIDTH_MAX = 20;
export const nickWidth = (s: string): number => [...s].reduce((n, c) => { const p = c.codePointAt(0)!; return n + (p <= 0xff || (p >= 0xff61 && p <= 0xff9f) ? 1 : 2); }, 0);
/** 曜日の部位の名前 (D-05、0 = 月) */
export const SLOT_NAMES: readonly { ja: string; en: string }[] = SLOTS.map(({ ja, en }) => ({ ja, en }));

const KEY = "exiledesk.daily.v4";
function loadLocal(): Local {
  const empty: Local = { tries: {}, box: [] };
  try { return { ...empty, ...(JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Local> | null) }; } catch { return empty; }
}
/** わざと捨てた挑戦の控え (サーバーに行が無い = 置き場のリセット等)。save で保存の側から拾い直さない */
const dropped = new Set<string>();
let wiped = false, nickDropped = false; // nickDropped = 名前をわざと消した (合言葉が通らない、D-51b)。save で保存の側の名前を拾い直さない
/**
 * 控えを書く。前は画面の控えを丸ごと書き戻したので、挑戦を始める前から開いていた別のタブが一覧を移る (refreshDaily)・称号を数え直すたびに、
 * ほかのタブが書いた今日の挑戦と投稿を古い控えで消していた (11-15 オーナー「俺の記録表示されてるのに始めるボタンになってるよ」→「別タブだったかも、読み直しても始めるのままだった」、D-56b)。
 * 書く前に保存の側を読み、こちらに無い挑戦・投稿と、こちらでまだ終わっていない同じ挑戦の終わった印を拾ってから書く (画面を揺らさないよう素の物へ)
 */
export function save(): void {
  try {
    const raw = toRaw(daily.local), st = wiped ? null : loadLocal();
    for (const [id, s] of Object.entries(st?.tries ?? {})) {
      const cur = raw.tries[id];
      if (dropped.has(id)) continue;
      if (!cur) raw.tries[id] = s;
      else if (cur.startedAt === s.startedAt && s.ended && !cur.ended) raw.tries[id] = { ...cur, ...s, ...(cur.tree && !s.tree ? { tree: cur.tree } : {}) };
    }
    for (const [id, s] of Object.entries(st?.tries2 ?? {})) {
      const cur = raw.tries2?.[id];
      if (dropped.has(id)) continue;
      if (!cur) (raw.tries2 ??= {})[id] = s;
      else if (cur.startedAt === s.startedAt && s.ended && !cur.ended) raw.tries2![id] = { ...cur, ...s, ...(cur.tree && !s.tree ? { tree: cur.tree } : {}) };
    }
    for (const b of st?.box ?? []) if (!raw.box.some((x) => x.id === b.id)) raw.box.push(b);
    if (!raw.nick && st?.nick && !nickDropped) raw.nick = st.nick; // 名前も拾う (D-52、要望 fb-5a910915): 名前を決める前から開いていた古いタブが後で書くと、別のタブで決めた名前を消していた
    // 大きい中身 (相場の写し・木) は続けている挑戦の 1 枠だけ。終わった前の日の挑戦は成績だけの行で書く (D-32c、daily-slim。画面の控えは触らない)
    const out = { ...raw, tries: slimTries(raw.tries, todayId(), TIME_LIMIT_MS).tries, ...(raw.tries2 ? { tries2: slimTries(raw.tries2, todayId(), TIME_LIMIT_MS).tries } : {}) };
    let text = JSON.stringify(out);
    try { localStorage.setItem(KEY, text); } catch {
      // (D-32c・fb-8921f13c) 置き場が一杯: 挑戦の行の相場の写し (prices、1 件 ≒ 56 万字) を外して書き直す。
      // 写しは挑戦を開くたびにサーバーが返す (startTry → keepStarted が上書き) ので、外しても木と名前の合言葉は残り、開き直しても続きから
      const lite = JSON.stringify({ ...out, tries: noPrices(out.tries), ...(out.tries2 ? { tries2: noPrices(out.tries2) } : {}) });
      if (lite !== text) { text = lite; try { localStorage.setItem(KEY, text); trackOnce("daily:store-lite"); return; } catch { /* 下の手へ */ } }
      // 置き場が一杯 (11-18): 前の控えより小さい時だけ、前の控えを消してから書く (空いた分に必ず入る。大きくなる時に消すと名前の合言葉ごと失う)。
      // それでも書けない時も、今日の木はタブの写し (daily-tree-keep) から続きを開ける。黙らずに印と console に残す
      const old = localStorage.getItem(KEY);
      if (old && text.length <= old.length) { localStorage.removeItem(KEY); localStorage.setItem(KEY, text); }
      else { console.warn(`[daily] 端末の置き場が一杯で控えを書けない (${text.length} 字)`); trackOnce("daily:store-full"); }
    }
  } catch { /* 覚えられなくてもその場は動く */ }
}

/** 画面が読む控え。remote = 最後に読んだ GET /daily.json、failed = 読めなかった */
export const daily = reactive<{ remote: Remote | null; failed: boolean; local: Local }>({ remote: null, failed: false, local: loadLocal() });
/** 過去のお題の 1 日分 (D-50m、GET /daily/past.json?id=。読むのは daily-past.ts)。今週の外の締めた日も、お題・順位・札を今週と同じ読み口で出す */
export const pastDays = reactive<Record<string, { topic: DailyTopic; ranks: DailyRankRow[]; ranksEasy?: DailyRankRow[]; titles: Record<string, Title> }>>({});
/** 行き先。開発の時だけ手元の口 (`pnpm dev:daily-api` が立てる wrangler dev、VITE_DAILY_API で替えられる)。本番は WEB_API_BASE */
const API = import.meta.env.DEV ? ((import.meta.env.VITE_DAILY_API as string | undefined) ?? "http://localhost:8797") : WEB_API_BASE;
/** サーバーへ 1 回。POST は text/plain で送る (CORS の下見を出さない、no-log.ts と同じ)。つながらない・200 でない時は null */
export async function call<T>(path: string, body?: unknown): Promise<T | null> {
  try {
    const r = await fetch(`${API}${path}`, body === undefined ? { credentials: "omit" } : { method: "POST", credentials: "omit", headers: { "content-type": "text/plain;charset=UTF-8" }, body: JSON.stringify(body) });
    return r.ok ? ((await r.json()) as T) : r.status === 413 ? ({ error: "large" } as T) : null; // 413 = 体が大きすぎる (提出の木、D-56)
  } catch { return null; }
}
export const auth = (): { nickId: string; code: string } | null => { const n = daily.local.nick; return n ? { nickId: n.id, code: n.code } : null; };

/** 開発版だけ (D-37h): 手元の置き場が `pnpm daily:reset` で消されたら (控えの名前がサーバーに無い)、控えを捨てて同じ名前で作り直す。読み込みごとに 1 回 */
let devChecked = false;
async function devFollowReset(): Promise<void> {
  const n = daily.local.nick;
  if (devChecked || !n) return;
  devChecked = true;
  const r = await call<DailyNick | { error: string }>("/daily/nick", { name: n.name, code: n.code });
  if (!r || !("error" in r) || r.error !== "wrong") return;
  daily.local = { tries: {}, box: [] };
  wiped = true;
  save();
  wiped = false;
  await createNick(n.name);
}

/** 一覧を読み直す (ページを開いた時・16:00 を越えた時)。端のキャッシュで 60 秒は古いことがある (D-56)。自分の投稿の状態も読む */
export async function refreshDaily(): Promise<void> {
  if (import.meta.env.DEV) await devFollowReset();
  const r = await call<Remote>("/daily.json");
  daily.failed = !r;
  if (r) daily.remote = awayOff(r);
  const ids = daily.local.box.filter((b) => b.status === "wait" || b.status === "ok").map((b) => b.id);
  if (!ids.length) return;
  const st = await call<{ box: Array<{ id: string; status: DailyBoxItem["status"]; why: string | null }> }>(`/daily/box.json?ids=${ids.join(",")}`);
  for (const x of st?.box ?? []) {
    const b = daily.local.box.find((y) => y.id === x.id);
    if (b) { b.status = x.status; if (x.why) b.why = x.why; else delete b.why; }
  }
  save();
}

// --- 2 コース (D-39e・D-39f、2 コースの表のサーバー) ---

/** 2 コースの形か (サーバーの two) */
export const twoOn = (): boolean => !!daily.remote?.two;
/** そのコースを今始められるか (2 コースでない時は今までの 14:50) */
export const canStartCourse = (now: number, course: Course): boolean => startOk(now, course, twoOn());
/** どちらかのコースを今始められるか (初心者の無いお題はハードだけ) */
export const canStartAny = (now: number, easy: boolean): boolean => canStartCourse(now, "hard") || (easy && canStartCourse(now, "easy"));
/** 挑戦の時間の終わり (D-39e) */
export const endOfTry = (t: Pick<DailyTry, "startedAt" | "course" | "endsAt">): number => endOf(t, twoOn());
/** 挑戦の長さ (帯の導火線の分母) */
export const limitOfTry = (t: Pick<DailyTry, "startedAt" | "course" | "endsAt">): number => endOfTry(t) - t.startedAt;
/**
 * 今の挑戦 = 2 つ目があれば 2 つ目、無ければ 1 つ目 (画面・帯・提出はこれ)。
 * ただし 2 つ目が終わっていて 1 つ目がまだ終わっていない時は 1 つ目 (D-50c2: 初心者の挑戦中にハードの順位を見てハードだけ諦めると、諦めの行が後から 2 つ目に入る。初心者は続けられるまま)
 */
const act = (id: string): DailyTry | undefined => {
  const a = daily.local.tries2?.[id], b = daily.local.tries[id];
  return a && b && tryOver(a) && !tryOver(b) ? b : (a ?? b);
};
/** その日の自分の挑戦 (始めた順、2 つまで) */
export const triesOf = (id: string): DailyTry[] => [daily.local.tries[id], daily.local.tries2?.[id]].filter((x): x is DailyTry => !!x);
/** そのコースの挑戦 */
export const tryOfCourse = (id: string, c: Course): DailyTry | null => triesOf(id).find((t) => (t.course === "easy" ? "easy" : "hard") === c) ?? null;
/** 挑戦が終わったか (提出・諦め・時間切れ) */
export const tryOver = (t: DailyTry, now = Date.now()): boolean => !!t.ended || leftMs(t, now) <= 0;
/**
 * 次に挑めるコース (D-39f): 2 コースの形で、今の挑戦が終わっていて、まだ挑んでいないコースが 1 つある時だけ。締め切りは見ない (ボタンの灰色は画面が決める)。
 * easy = そのお題に初心者がある
 */
export function nextCourse(id: string, easy: boolean, now = Date.now()): Course | null {
  if (!twoOn() || !easy) return null;
  const ts = triesOf(id);
  if (ts.length !== 1 || !tryOver(ts[0]!, now)) return null;
  return ts[0]!.course === "easy" ? "hard" : "easy";
}
/** 2 コースの日の提出の文 (D-35c・D-39f「片方は済み、もう片方は挑戦できる」): 今の挑戦のコースと、もう片方をまだ始められるか。2 コースでない日・挑戦の無い時は null */
export function otherCourseOf(id: string, now = Date.now()): { done: Course; other: Course; open: boolean } | null {
  const t = act(id);
  if (!twoOn() || !t || !daily.remote?.week.find((d) => d.id === id)?.t?.easyN) return null;
  const done: Course = t.course === "easy" ? "easy" : "hard", other: Course = done === "easy" ? "hard" : "easy";
  return { done, other, open: id === todayId(now) && !tryOfCourse(id, other) && canStartCourse(now, other) };
}
// 読み込みの時に 1 度、終わった前の日の大きい行が控えに残っていれば縮めて書き直す (D-32c の移し。前は 1 件 ≒ 57 万字を日ごとに足していた)
if (slimTries(daily.local.tries, todayId(), TIME_LIMIT_MS).changed) save();

// --- お題と棚 (GET /daily.json) ---

const withJa = (t: DailyTopic, baseJa: (en: string) => string): DailyTopic => ({ ...t, baseJa: baseJa(t.base) });
/** 今週の棚 (月〜日、16:00 区切り)。来ていない日はお題無しで曜日の部位だけ (D-60d) */
export function weekBoard(baseJa: (en: string) => string): WeekDay[] {
  return (daily.remote?.week ?? []).map((d) => ({ ...d, t: d.t ? withJa(d.t, baseJa) : null }));
}
/** お題 1 つ。サーバーが返すのは今週と昨日だけ (過去の日は読んだ pastDays から、D-50m)。無ければ null */
export function topicOfId(baseJa: (en: string) => string, id: string): DailyTopic | null {
  const r = daily.remote;
  const t = r?.week.find((d) => d.id === id)?.t ?? (r?.yesterdayTopic?.id === id ? r.yesterdayTopic : null) ?? pastDays[id]?.topic ?? null;
  return t ? withJa(t, baseJa) : null;
}

// --- 挑戦 (D-32・D-33・D-56) ---

/** 今の挑戦 (2 コースで 2 つ目を始めた後は 2 つ目、D-39f) */
export const getTry = (id: string): DailyTry | null => act(id) ?? null;
export type StartError = "notToday" | "closed" | "nick" | "net";
/** POST /daily/start。今日のお題だけ、14:50 まで、1 日 1 回 (もう始めていれば同じ挑戦が返り、始め直せない)。ここで初めて MOD が来る */
export async function startTry(id: string): Promise<DailyTry | StartError> {
  const a = auth();
  if (!a) return "nick";
  // 窓で選んだコース (D-39c)。続きから・選ばずに始める時は送らない (行があればサーバーは元のコースのまま返す)。
  // 捨てるのはサーバーが答えた後だけ (つながらずに送り直す時も同じコースで送る、最終チェック #7)
  const course = pickedCourse(id);
  const r = await call<(DailyTry & { error?: undefined }) | { error: string }>("/daily/start", { ...a, id, ...(course ? { course } : {}) });
  if (!r) return "net";
  // 合言葉が通らない = サーバーにこの名前が無い (置き場を作り直した等)。端末の名前を消してその場で決め直してもらう (D-51b)。選んだコースは決め直した後の送り直しに残す
  if (r.error === "nick") { delete daily.local.nick; nickDropped = true; save(); return "nick"; }
  dropPick();
  if (r.error !== undefined) return r.error === "closed" ? "closed" : "notToday";
  return keepStarted(id, r as DailyTry);
}
/** サーバーが返した挑戦を控えへ。2 コースで 1 つ目とコースが違えば 2 つ目の枠 (tries2、D-39f) */
function keepStarted(id: string, r: DailyTry): DailyTry {
  const first = daily.local.tries[id];
  const second = twoOn() && !!first && first.startedAt !== r.startedAt && (first.course ?? "hard") !== (r.course ?? "hard");
  const box = second ? (daily.local.tries2 ??= {}) : daily.local.tries;
  // 木を引き継ぐのは同じ挑戦 (始めた時刻が同じ) の時だけ
  const had = box[id], same = had?.startedAt === r.startedAt;
  box[id] = { ...r, ...(same && had?.fractured ? { fractured: had.fractured } : {}), ...(same && had?.from ? { from: had.from } : {}), ...(same && had?.tree ? { tree: had.tree, ...(had.treeAt ? { treeAt: had.treeAt } : {}) } : {}), ...(same && had?.saved ? { saved: had.saved } : {}), ...(same && had?.builtZ ? { builtZ: had.builtZ } : {}), ...(same && had?.run ? { run: had.run } : {}), ...(same && had?.slots ? { slots: had.slots, cur: had.cur } : {}) };
  // 端末の控えに木が無い (置き場が一杯で書けなかった) 時は、このタブの写しから続きを開く (D-32、11-18)
  const now = box[id]!, tab = tabTreeOf(id, now.startedAt);
  if (tab?.slots && !now.slots) { now.slots = tab.slots; now.cur = tab.cur; } // 3 本の木もタブの写しから (D-33b ⑥)
  if (tab?.tree && (!now.tree || tab.at > (now.treeAt ?? 0)) && (tab.cur ?? 0) === (now.cur ?? 0)) { now.tree = tab.tree; now.treeAt = tab.at; if (tab.builtZ) now.builtZ = tab.builtZ; }
  save();
  return box[id]!;
}
/**
 * 端末の控えが終わった挑戦 (時間切れ・諦めた・提出した) の時、サーバーに行がまだあるかを聞く (POST /daily/mine、読むだけ。11-10)。
 * 置き場でリセットされて行が無ければ控えを捨て、一覧のボタンを「始める」に戻す。つながらない・古いサーバー (404) の時は控えのまま
 */
export async function recheckTry(id: string): Promise<void> {
  const a = auth();
  if (!a || !daily.local.tries[id]) return;
  const r = await call<{ has?: boolean }>("/daily/mine", { ...a, id });
  if (r?.has === false && daily.local.tries[id]) { dropped.add(id); delete daily.local.tries[id]; if (daily.local.tries2) delete daily.local.tries2[id]; save(); }
}
/**
 * 今日のお題の真ん中のボタンの前に、端末の挑戦の控えをそろえる (D-56b、11-15 オーナー「本番同じブラウザで俺の記録表示されてるのに始めるボタンになってるよ」)。
 * ① 端末の控えを読み直す (挑戦を始める前から開いていた別のタブは、読み込み時の控えのままで「始める」を出していた)。
 * ② それでも控えが無い・終わっていない時は、サーバーに自分の行を聞き (POST /daily/mine、読むだけ)、行が終わっていれば (提出・諦め) 控えをその行で埋める = 別の端末・別のブラウザで挑戦した日も「挑戦済み」。
 * 行の中身を返さない古いサーバー・つながらない時は今まで通り
 */
export async function syncTodayTry(id: string): Promise<void> {
  const st = loadLocal();
  for (const k of ["tries", "tries2"] as const) {
    const stored = st[k]?.[id], cur = daily.local[k]?.[id];
    if (stored && (!cur || stored.startedAt !== cur.startedAt || (!!stored.ended && !cur.ended))) (daily.local[k] ??= {})[id] = stored;
  }
  const a = auth(), t = act(id);
  // 2 コースは 1 つ目が終わっていても 2 つ目が別の端末で始まっているかもしれないので聞く (2 つとも終わっていれば聞かない)
  if (!a || (t?.ended && (!twoOn() || triesOf(id).length >= 2))) return;
  const r = await call<{ has?: boolean; try?: DailyTry; tries?: DailyTry[] }>("/daily/mine", { ...a, id });
  const list = twoOn() && r?.tries?.length ? r.tries : r?.try ? [r.try] : [];
  let changed = false;
  // 1 つ目を別の端末でした日は、この端末の 2 つ目が 1 つ目の枠にいるので 2 つ目の枠へ移す (木を失わない)
  if (list.length === 2 && daily.local.tries[id]?.startedAt === list[1]!.startedAt) { (daily.local.tries2 ??= {})[id] = daily.local.tries[id]!; delete daily.local.tries[id]; changed = true; }
  for (const [i, got] of list.entries()) {
    // 1 コースの時は終わった行だけ (今まで通り)。2 コースは 2 つ目の挑戦中の行も拾う
    if (got.topicId !== id || (!got.ended && !(twoOn() && i > 0))) continue;
    const box = i === 0 ? daily.local.tries : (daily.local.tries2 ??= {});
    const now = box[id];
    if (now && now.startedAt === got.startedAt && (!got.ended || now.ended)) continue;
    // 同じ挑戦なら端末の木・始め方は残して、終わった印と数だけサーバーの物に
    box[id] = now && now.startedAt === got.startedAt ? { ...now, ...got } : got;
    changed = true;
  }
  if (changed) save();
}
export function updateTry(id: string, patch: Partial<Pick<DailyTry, "fractured" | "from" | "tree" | "saved" | "builtZ" | "run">>): void {
  const t = act(id);
  if (!t) return;
  Object.assign(t, patch);
  if ("tree" in patch) t.treeAt = Date.now();
  save();
  if ("tree" in patch || "builtZ" in patch) keepTabTree(id, t.startedAt, t.tree, t.builtZ, t.treeAt ?? Date.now(), t.slots, t.cur);
}
/** 端末の控えで木を足す・写す (D-40c ⑤⑥)。f は daily-shape の addSlot / copySlot */
export function editSlots(id: string, f: (t: DailyTry) => unknown): void {
  const t = act(id);
  if (!t) return;
  f(t);
  save();
  keepTabTree(id, t.startedAt, t.tree, t.builtZ, t.treeAt ?? Date.now(), t.slots, t.cur);
}
/** 端末の控えの今の木を替える (D-33b) */
export function switchTreeSlot(id: string, k: number): void {
  const t = act(id);
  if (!t || k === (t.cur ?? 0)) return;
  swapSlot(t, k);
  save();
  keepTabTree(id, t.startedAt, t.tree, t.builtZ, t.treeAt ?? Date.now(), t.slots, t.cur);
}
/** POST /daily/giveup (D-37b)。提出なしで終える。始め直しはできない (D-33)。始めていない時も諦めの印を置く (今日の順位のレシピを見る前、D-50c)。終えられたら true */
export async function giveUpTry(id: string, want?: Course): Promise<boolean> {
  const a = auth();
  if (!a) return false;
  // 2 コース (D-39f ⑤): 今の挑戦が終わっていなければそのコース、終わっていればまだ挑んでいないコース (サーバーが選ぶ)
  // want = 順位のタブのコース (D-50c ②): そのコースだけを諦めにする
  const cur = act(id), course = twoOn() && want ? want : twoOn() && cur && !tryOver(cur) ? (cur.course ?? "hard") : null;
  const r = await call<(DailyTry & { error?: undefined }) | { ended?: undefined; error: string }>("/daily/giveup", { ...a, id, ...(course ? { course } : {}) });
  if (!r?.ended) return false;
  const t = twoOn() ? triesOf(id).find((x) => x.startedAt === r.startedAt && (x.course ?? "hard") === (r.course ?? "hard")) : daily.local.tries[id];
  if (t) t.ended = true;
  else if (!daily.local.tries[id]) daily.local.tries[id] = r;
  else (daily.local.tries2 ??= {})[id] = r;
  save();
  return true;
}
/** 今日のお題にまだ挑戦できるか (始めていない・14:50 まで、または時間が残り諦めていない)。今日の順位のレシピを見る前の窓を出すか (D-50c) */
export function canStillTry(id: string, now = Date.now()): boolean {
  if (id !== todayId(now)) return false;
  // 端末の控えを読み直す: 挑戦を始める前から開いていた別のタブは控えを読み込み時の 1 回しか読まないので、挑戦中でも「始めていない」と見て 14:50 過ぎは窓なしで開いた (11-14)
  const st = loadLocal();
  for (const k of ["tries", "tries2"] as const) {
    const stored = st[k]?.[id];
    if (stored && stored.startedAt !== daily.local[k]?.[id]?.startedAt) (daily.local[k] ??= {})[id] = stored;
  }
  const t = act(id), easy = !!daily.remote?.week.find((d) => d.id === id)?.t?.easyN;
  if (!t) return twoOn() ? canStartAny(now, easy) : canStartAt(now);
  if (!t.ended && leftMs(t, now) > 0) return true;
  // 2 コース (D-39f ⑤): もう片方のコースをまだ始められる間も挑戦できる
  const next = nextCourse(id, easy, now);
  return !!next && canStartCourse(now, next);
}
/** 残り時間 (実際の時計、ページを閉じても進む)。終わりはコースごと (D-39e) */
export const leftMs = (t: DailyTry, now = Date.now()): number => endOfTry(t) - now;
/**
 * 提出で送る木: 打ち方 (exiledesk-recipe/1) に、画面の組み上がった木の写し builtZ を足す (D-50h)。
 * 写しが無い・読めない時は打ち方だけ (検算 runCost と打ち方の読みは builtZ を読まない)
 */
function recipeToSend(t: DailyTry): string | null {
  if (!t.tree || !t.builtZ || !DAILY_BUILT) return t.tree ?? null;
  try { return JSON.stringify({ ...(JSON.parse(t.tree) as Record<string, unknown>), builtZ: t.builtZ }); } catch { return t.tree; }
}
/** POST /daily/submit。1 回だけで、出したら挑戦は終わり (D-35c)。木 (recipe) も一緒に送る (D-55、検算 D-58 の材料)。1 時間 + 30 秒を過ぎたらサーバーが断る */
export async function submitTry(id: string, cost: number, rate: number, note = "", now = Date.now(), /** 1 個あたりの運の幅 (D-56c、無ければ送らない) */ band: [number, number] | null = null): Promise<{ ok: boolean; best: DailyRecord | null; /** 一言が悪口・URL で断られた (D-35e) */ badNote?: boolean; /** 木が大きすぎる (D-56、送る前に数える・サーバーが断った時も) */ large?: RecipeLarge }> {
  const a = auth(), t = act(id), recipe = t ? recipeToSend(t) : null, size = recipe ? recipeBytes(recipe) : 0;
  if (!a || !t || size > RECIPE_MAX) return { ok: false, best: t?.best ?? null, ...(size > RECIPE_MAX ? { large: { kb: recipeKb(size), maxKb: recipeKb(RECIPE_MAX) } } : {}) };
  const r = await call<{ ok?: boolean; best?: DailyRecord | null; error?: string; max?: number }>("/daily/submit", { ...a, id, ...(twoOn() ? { course: t.course ?? "hard" } : {}), cost, rate, recipe, ...(note.trim() ? { note: note.trim() } : {}), ...(band ? { band } : {}) });
  if (r?.error === "note" || r?.error === "large") return { ok: false, best: t.best ?? null, ...(r.error === "note" ? { badNote: true } : { large: { kb: recipeKb(size), maxKb: recipeKb(r.max ?? 48 * 1024) } }) }; // 古いサーバーは max を返さない (48KB)
  // 前に出していた (別の画面・別の PC) 時も終わりの印を付ける
  if (r?.error === undefined && (r as { done?: boolean } | null)?.done) { t.ended = true; t.submitted = true; save(); }
  if (!r?.ok) return { ok: false, best: t.best ?? null };
  t.ended = true;
  t.submitted = true;
  t.last = { cost, rate, ms: now - t.startedAt, at: now, ...(band ? { band } : {}) };
  if (note.trim()) t.note = note.trim();
  if (r.best) t.best = r.best; else delete t.best;
  save();
  return { ok: true, best: t.best ?? null };
}
/** 提出の後から一言を足す・直す・消すか (D-35e): 今日のお題で、この端末から提出して順位に載る記録がある時 */
export const canEditNote = (id: string, now = Date.now(), course?: Course): boolean => id === todayId(now) && !!rankedRecord(id, course);
/** 順位の表に載る自分の記録: 解決 (best)、0% も載せる日 (D-35g) は提出した 0% の記録 (last) も。無ければ undefined。course = そのコースの挑戦 (D-39f、無ければ今の挑戦) */
export function rankedRecord(id: string, course?: Course): DailyRecord | undefined {
  const t = course ? tryOfCourse(id, course) : act(id);
  if (!t?.submitted) return undefined;
  return t.best ?? (zeroRanked(id) ? t.last : undefined);
}
/** 置いた一言を自分の行に重ねる間 (順位の表は 60 秒の写し、D-35e) */
const NOTE_FRESH_MS = 120_000;
/** POST /daily/note (D-35e)。空で消す。返り: ok / bad (悪口・URL) / fail (つながらない・今日でない・提出していない) */
export async function noteTry(id: string, note: string, now = Date.now(), course?: Course): Promise<"ok" | "bad" | "fail"> {
  const a = auth(), t = course ? tryOfCourse(id, course) : act(id);
  if (!a || !t) return "fail";
  const r = await call<{ ok?: boolean; note?: string | null; error?: string }>("/daily/note", { ...a, id, ...(twoOn() ? { course: t.course ?? "hard" } : {}), note: note.trim() });
  if (r?.error === "note") return "bad";
  if (!r?.ok) return "fail";
  t.note = r.note ?? "";
  t.noteAt = now;
  save();
  return "ok";
}
/**
 * POST /daily/live (D-57b): 挑戦中の最新の木 (端末の控えの tree = 提出と同じ形) と動作の列をサーバーへ置く。呼ぶのは daily-live.ts だけ (15 秒まとめ・離れる時)。
 * last = 離れる時 (ページが閉じても届くよう keepalive)。返り: true = 置けた、false = もう受けない (終わった挑戦・名前が違う)、null = つながらない・古いサーバー
 * 端末で「記録しない」を選んだ人 (Y-63) からは送らない (false = 止める。LIVE_NO_LOG、オーナー 11-13)
 */
export async function livePost(id: string, acts: readonly object[], last = false): Promise<boolean | null> {
  const a = auth(), t = act(id);
  if (!a || !t || t.ended || optedOut()) return false; // 「記録しない」の端末から挑戦中の控えを送らない (D-57b)
  try {
    const r = await fetch(`${API}/daily/live`, { method: "POST", credentials: "omit", keepalive: last, headers: { "content-type": "text/plain;charset=UTF-8" }, body: JSON.stringify({ ...a, id, ...(twoOn() ? { course: t.course ?? "hard" } : {}), tree: t.tree ?? null, acts }) });
    if (!r.ok) return null;
    const j = (await r.json()) as { ok?: boolean; ended?: boolean; error?: string };
    return j.ended || j.error === "nick" || j.error === "notStarted" ? false : j.ok ? true : null;
  } catch { return null; }
}

// --- 順位と称号 (D-50・D-54・D-100〜103) ---

/** その日の順位をスコアで並べるか (D-02b、出すまでは開発版の画面だけ) */
export const rankByScore = (id: string): boolean => byScore(id, DEV_BUILD);
/**
 * 順位 (D-50)。解決だけ、費用の安い順 (D-02b の日からはスコアの小さい順、同じなら使った時間の短い人)、それも同じなら先の人 (サーバーの並びのまま = 安定の並べ替え)。
 * 自分の行はサーバーの数が正 (回し直しで差し替えた数も出す、11-11 ブラック 82)。サーバーの表は 60 秒古いことがあるので、サーバーに自分の行がまだ無い間だけこの端末の記録を足す
 */
export function rankOf(id: string, course: Course = "hard"): DailyRankRow[] {
  // コースごとの表 (D-50k)。自分の記録を足すのは自分のコースの表だけ
  const me = daily.local.nick?.name, mine = tryOfCourse(id, course) ?? undefined, best = mine ? rankedRecord(id, course) : undefined;
  // 後から置いた一言 (D-35e) は置いた直後だけ端末の物を重ねる (サーバーの表が追いつくまで)
  const fresh = mine?.noteAt != null && Date.now() - mine.noteAt < NOTE_FRESH_MS;
  const withNote = (r: DailyRankRow): DailyRankRow => { if (!fresh) return r; const { note: _n, ...rest } = r; return mine!.note ? { ...rest, note: mine!.note } : rest; };
  const rows = ((course === "easy" ? daily.remote?.ranksEasy : daily.remote?.ranks)?.[id] ?? (course === "easy" ? pastDays[id]?.ranksEasy : pastDays[id]?.ranks) ?? []).map((r) => (r.name === me ? withNote({ ...r, me: true }) : r));
  if (best && me && !rows.some((r) => r.me)) rows.push({ name: me, cost: best.cost, rate: best.rate, ms: best.ms, me: true, ...(mine?.note ? { note: mine.note } : {}), ...(best.band ? { band: best.band } : {}) });
  const score = rankByScore(id);
  return rows.sort((a, b) => rankCmp(a, b, score, squaredDay(id)));
}
/** GET /daily/recipe.json。締めた日の順位の人の木 (exiledesk-recipe/1 の JSON、D-50b)。今日の分・無い時は null */
export async function rankRecipe(id: string, name: string, course?: Course): Promise<string | null> {
  return (await rankRecipeOf(id, name, course))?.recipe ?? null;
}
/** 同じ口で、提出の数 (順位と同じ cost・rate) も一緒に (D-50h。返さない古いサーバーの時は数が無い) */
export async function rankRecipeOf(id: string, name: string, course?: Course): Promise<{ recipe: string; cost?: number; rate?: number } | null> {
  // 2 コースの人は行が 2 つあるのでコースを付ける (D-39f)。無い時は今まで通り
  const r = await call<{ recipe?: string | null; cost?: number; rate?: number }>(`/daily/recipe.json?id=${encodeURIComponent(id)}&name=${encodeURIComponent(name)}${course && twoOn() ? `&course=${course}` : ""}`);
  return r?.recipe ? { recipe: r.recipe, ...(typeof r.cost === "number" ? { cost: r.cost } : {}), ...(typeof r.rate === "number" ? { rate: r.rate } : {}) } : null;
}
/**
 * 提出した時の形のまま開く (D-50h): 提出で組み上がった木の写し builtZ を送り、順位から開く時に写しと提出の数を渡す。
 * 出すまでは開発版の画面だけ (シミュの受ける口ができるまでは渡すだけ)。出す時は true か、デザインにスイッチを足してもらう
 */
export const DAILY_BUILT: boolean = DEV_BUILD;
/** 写しの上限 (縮めた字数)。超える木は写しを付けない (開く時は打ち方から組み直して注記、D-50h) */
export const BUILT_Z_MAX = 16 * 1024;
/** 端末で「記録しない」を選んだか (utils/no-log.ts の控えと同じ鍵)。手元の開発版・録画の時の「送らない」は見ない = 開発版は手元の口に置くだけなので試せる */
const optedOut = (): boolean => { try { return localStorage.getItem("exiledesk.noLog") === "1"; } catch { return false; } };
/**
 * POST /daily/view (D-50e、スイッチ dailyViews): 順位の行を押してレシピが開けた時に 1 回だけ送る (押した時の 1 回 = Y-100 の例外、D-57)。
 * 名前を決めていれば合言葉つき (運営の側で誰が開いたか分かる)、決めていなければ名前なしで数だけ。自分のレシピは送らない。
 * 端末で「記録しない」を選んだ人 (Y-63) からは送らない。返りは見ない (届かなくても画面は変わらない)
 */
export function viewPost(id: string, name: string, course?: Course): void {
  if (optedOut() || name === daily.local.nick?.name) return;
  void call("/daily/view", { ...(auth() ?? {}), id, name, ...(course && twoOn() ? { course } : {}) });
}
/** 卓の右 = 昨日の上位 3 人 (D-60d)。解決 (完成率 1% 以上) の人だけ = 0% の行は入れない (D-35g) */
export const yesterdayTop = (): DailyRankRow[] => (daily.remote ? rankOf(daily.remote.yesterday).filter((r) => r.rate >= SOLVE_RATE).slice(0, 3) : []);

/** 日の結果 (daily_results の形)。サーバーに自分の称号を返す口がまだ無いので、締めた日の自分の挑戦からこの端末で数える (TITLES は空、D-103)。数えるのはハードの挑戦だけ (D-101) */
function myResults(): DayResult[] {
  const nick = daily.local.nick, today = daily.remote?.today;
  if (!nick || !today) return [];
  const ids = new Set([...Object.keys(daily.local.tries), ...Object.keys(daily.local.tries2 ?? {})]);
  return [...ids].flatMap((id) => tryOfCourse(id, "hard") ?? []).flatMap((t) => {
    const top = topicOfId((x) => x, t.topicId);
    if (!top || t.topicId >= today) return [];
    const rows = rankOf(t.topicId), place = t.best ? rows.findIndex((r) => r.me) + 1 : 0;
    return [{ day: t.topicId.slice(1), nick: nick.name, place: place || null, cost: t.best?.cost ?? 0, rate: (t.best ?? t.last)?.rate ?? 0, ms: (t.best ?? t.last)?.ms ?? 0, solvedN: rows.filter((r) => r.rate >= SOLVE_RATE).length, enteredN: top.tries, slot: top.slot, base: top.base }];
  });
}
/** 自分の称号 (計算し直して覚える。消した称号は昔の称号で残る)。控えは toRaw に書く (computed の中から呼ばれるので画面を揺らさない) */
export function myAwards(): Award[] {
  const raw = toRaw(daily.local);
  if (!raw.nick) return [];
  const a = awardsOf(raw.nick.name, myResults(), raw.awards ?? []);
  if (JSON.stringify(a) !== JSON.stringify(raw.awards ?? [])) { raw.awards = a; save(); }
  return a;
}
export const myTitlePick = (): string | null => daily.local.titlePick ?? null;
/** POST /daily/title。持っている称号だけ選べる。null で「一番格上」に戻す */
export async function setTitlePick(id: string | null): Promise<boolean> {
  const a = auth();
  if (!a || (id && !myAwards().some((x) => x.id === id))) return false;
  const r = await call<{ ok?: boolean }>("/daily/title", { ...a, titleId: id });
  if (!r?.ok) return false;
  if (id) daily.local.titlePick = id; else delete daily.local.titlePick;
  save();
  return true;
}
/** 名前の横の札 (D-54)。自分は計算した称号、ほかの人はサーバーの札 */
export function titleOfName(name: string): Title | null {
  const past = (): Title | null => Object.values(pastDays).find((x) => x.titles[name])?.titles[name] ?? null; // 過去のお題の札 (D-50m)
  if (name === daily.local.nick?.name) return shownAward(myAwards(), myTitlePick()) ?? daily.remote?.titles[name] ?? past();
  return daily.remote?.titles[name] ?? past();
}

// --- ニックネーム (D-51・D-52) ---

export const myNick = (): DailyNick | null => daily.local.nick ?? null;
/** 名前の断りの訳 (server/live/src/daily/nick.ts の NickError と同じ)。net = つながらない */
export type NickError = "empty" | "long" | "url" | "reserved" | "bad" | "taken" | "wrong" | "busy" | "net";
/**
 * POST /daily/nick (決める)。返るコードは画面に出さず端末の控えにだけ置く (始める・提出の本人の確かめ、D-52)。
 * コードで名前を戻す道は 11-23 に消した (オーナー「引き継ぎコードいらんわ」。サーバーの口は戻す形も受けるまま)
 */
export async function createNick(name: string): Promise<DailyNick | NickError> {
  const r = await call<DailyNick | { error: NickError }>("/daily/nick", { name });
  if (!r) return "net";
  if ("error" in r) return r.error;
  daily.local.nick = r; nickDropped = false;
  save();
  return r;
}
