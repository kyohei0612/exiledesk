#!/usr/bin/env node
/**
 * daily-roll.mjs — デイリーの 16:00 の切り替え (設計図 D-59、2026-11-05)。予定のタスクで毎朝 9:00 JST に回す (11-24 から。お題が替わるのは 16:00。9:00 の回は今の日をまだ締めず、前の日を ①b で締める、D-59。Y-45 と同じ形)。
 *   ① その週の予定が無ければ、週の取得 (Y-53) の品 → 型 → 月〜日の予定 (D-06)  ② 投稿の機械の確かめ (D-20)
 *   ③ 前の日を締める (順位・日の結果・称号、D-59 ①。--d1 の時は締めそびれた過去の日 (14 日まで) も先に締める ①b)  ④ 次のお題 (D-84)
 *   ⑤ --d1 で組む日が金・土・日の回は、来週の予定が無ければ前もって組む (D-80e、12-16。月曜に PC が点かなくても Worker が予定から出せる)
 * エンジンを使う所は _daily-roll-entry.ts (画面と同じ関数)。この台本は GET /daily/roll.json を読んで POST /daily/topic に書くだけ。
 * 回らなかった日も Worker が週の予定からお題を出すので、毎日は止まらない (台本が回るのは投稿を使う・締める・称号のため)。何度回しても同じ物は二重に書かない。
 *
 *   EXILEDESK_LIVE_KEY=<server/live の REFRESH_KEY> node scripts/daily-roll.mjs [--day YYYY-MM-DD] [--dry]
 *     --day = 組む日 (16:00 に始まる日)。省くと、4:00〜16:00 JST なら次の日 (その日の 16:00 に出るお題 = 朝 9:00 の回)、16:00〜翌 4:00 なら今の日 (遅れて回した時。出ていれば書かない D-21)
 *     --dry = 組んだ物を出すだけで書かない
 *     --verify = 締めで上位 10 人を検算する (D-58、daily-cost.ts の runCost。画面もお題の種・値段で回す形 (11-10) が本番に出た後に始まった日の締めから付ける)
 *   EXILEDESK_LIVE_BASE で行き先を替える (手元の wrangler dev は http://localhost:8787。本番に書かない Y-71)
 *
 *   node scripts/daily-roll.mjs --d1 [--week-only] [--day …] [--dry]   (鍵なし、D-80e、2026-11-09)
 *     --d1 = 口を通さず、Worker と同じ rollJson・rollPost (server/live/src/daily/roll.ts) を本番の D1 に直に (wrangler d1 execute --remote、オーナーのログイン)。
 *            お題の相場の写しは KV の ranking (相場のランキングの表) を wrangler で読み、今の相場の形に直す (server/live の marketJsonOf と同じ、E-07)。覚えていた GET /daily.json (60 秒) は捨てないので、最大 60 秒は前の形が出る
 *     --week-only = 週の予定 (①) だけを書く (元は日曜 16:05 の週の取得の続き、scripts/daily-fetch-home.mjs。週の取得は 12-16 にやめた Y-53)。締め・投稿・お題は書かない
 *   node scripts/daily-roll.mjs --d1 --redo [--day …] [--dry]   (直す口、D-59、2026-11-12。中身は _daily-redo.mjs)
 *     置いた次の日のお題を、出る前 (16:00 より前)・挑戦が 0 の時だけ消して、同じ回の中で組み直す (箱から出たお題なら箱の印も戻す)。
 *     消す前の行は docs/org/daily/notes/redo-<日>-<時刻>.json に控え、組み直しが落ちたら控えから戻す。手で戻すのは --redo-restore <控え>。
 *     予定のタスクは付けない (人が回す時だけ)。--dry = 消す行と組み直したお題を出すだけで書かない
 *     --pick <箱の id|plan> = 箱の候補をその 1 つだけに (plan = 箱を使わず予定のベース)。選んだ物が出なければ戻して止める (12-06、管理画面の「お題を変える」Y-113 ④)
 *     --reject-box "<訳>" = 今のお題の箱の投稿を落ちた (no) にしてから組み直す
 *     --tune <JSON の字|ファイル> = 次のお題の段・聖別の印 (noFrac)・品質だけを直して組み直す。知らせ (D-85b) は流さない。15:50 まで (12-06、管理画面の「次のお題」。中身は _daily-tune.mjs)
 *   明日から先にお題に使える人のいない日があっても取り直さない (D-80f の取り直し = daily-fetch-home.mjs --more は 12-16 に外した。poe.ninja を叩く道を残さない、オーナー 12-16「忍者にかんしては諦めよう」)。
 *   その日は記録に出すだけで、控えのまま (前の週の型・手の辞書、印の無い日はサーバーが前の日のお題をもう 1 日出す D-59)
 */
import { readFileSync } from "node:fs";
import { bundleEntry } from "./_bundle-ts.mjs";
import { longValue, remoteD1, remoteKv } from "./_d1-shim.mjs";
import { d1WriteGate, rollDefaultDay } from "./_marks.mjs";

const BASE = process.env.EXILEDESK_LIVE_BASE ?? "https://exiledesk-live.exiledesk.workers.dev";
const KEY = process.env.EXILEDESK_LIVE_KEY;
const args = process.argv.slice(2);
const DRY = args.includes("--dry");
const D1 = args.includes("--d1");
const WEEK_ONLY = args.includes("--week-only");
// 検算 (D-58)。画面がお題の種・値段で回す形 (11-10) が本番に出る前の日の締めには付けない (前の版の提出は合わない)
const VERIFY = args.includes("--verify");
const dayArg = args[args.indexOf("--day") + 1];
if (!KEY && !D1) {
  console.error("EXILEDESK_LIVE_KEY が要る (server/live の REFRESH_KEY)。鍵なしは --d1");
  process.exit(1);
}

const now = Date.now();
// 4:00〜16:00 JST (= 今の日の後ろ半分、朝 9:00 の回) なら次の日を、16:00〜翌 4:00 (遅れて回した時) なら今の日を組む (D-59)。
// 11-23 まで境目が 14:00 (15:00 に回していた名残) のままで、9:00 の回が今の日を組んで「書く物は無い」で終わった。
// 既定の日は _marks.mjs の 1 か所 (本番の書き換えの 2 段 Y-96 も「その日の分」をこの日で見る)
const target = dayArg && /^\d{4}-\d{2}-\d{2}$/.test(dayArg) ? dayArg : rollDefaultDay(now);

const headers = { "x-exiledesk-key": KEY, "content-type": "application/json" };
const R = D1 ? await bundleEntry("server/live/src/daily/roll.ts") : null;
const db = D1 ? remoteD1() : null;
// 直す口 (D-59、--redo / --redo-restore <控え>): 置いた次の日のお題を 16:00 より前に消して組み直す。この 2 つを付けた時だけ通る (予定のタスクは付けない)
const REDO = args.includes("--redo"), restoreAt = args.indexOf("--redo-restore");
let redo = null;
const tuneAt = args.indexOf("--tune"), TUNE_ARG = tuneAt >= 0 ? args[tuneAt + 1] ?? "" : null;
let tune = null;
if (TUNE_ARG != null && !REDO) { console.error("--tune は --d1 --redo と一緒の時だけ"); process.exit(1); }
if (REDO || restoreAt >= 0) {
  if (!D1 || WEEK_ONLY || VERIFY) { console.error("--redo / --redo-restore は --d1 と一緒の時だけ (--week-only・--verify とは一緒に使えない)"); process.exit(1); }
  const X = await import("./_daily-redo.mjs");
  if (restoreAt >= 0) { console.log(await X.redoRestore(db, args[restoreAt + 1], now, DRY)); process.exit(0); }
  // --after = 出た後の差し替え (オーナーの言葉がある時だけ、D-59)。--reject-box "<訳>" = そのお題の箱の投稿を落ちた (no) にする (組み直しで同じ投稿が出ない)
  const rb = args.indexOf("--reject-box");
  // --tune (D-59、12-06): 段・聖別の印・品質だけを直す。中身の形と 15:50 の門は消す前に見る
  if (TUNE_ARG != null) {
    const T = await import("./_daily-tune.mjs");
    const t = T.readTune(TUNE_ARG);
    const no = t.why ?? (args.includes("--pick") || args.includes("--after") || args.includes("--reject-box") ? "--tune は --pick・--after・--reject-box と一緒に使えない" : T.tuneClosed(now, target) ? `${target} のお題は 15:50 を過ぎたので直さない (D-59・D-20d)` : null);
    if (no) { console.log(`直す口 (--tune): 何も書かずに終わる — ${no}`); process.exit(1); }
    tune = { T, t };
  }
  redo = await X.redoTake(db, now, target, DRY, { after: args.includes("--after"), rejectBox: rb >= 0 ? args[rb + 1] : null });
  if (redo.stop) { console.log(`直す口: 何も書かずに終わる — ${redo.stop}`); process.exit(1); }
  redo.check = () => X.redoCheck(db, redo);
}
let inp;
if (D1) inp = await R.rollJson(db, now, target);
else {
  const res = await fetch(`${BASE}/daily/roll.json?day=${target}`, { headers });
  if (!res.ok) throw new Error(`roll.json: ${res.status} ${(await res.text()).slice(0, 200)}`);
  inp = await res.json();
}

// 束ねた中に読み込みの時に location を読む画面の部品がある (daily-cost → シミュの木 → web/track → utils/no-log、11-08 から)。
// 画面の無い台本なので、無い時だけ住所の無い形を置く (no-log は手元の住所でないので「送る」扱いだが、台本は記録を送らない)
globalThis.location ??= { hostname: "", href: "", search: "", hash: "", pathname: "/" };
// 同じく読み込みの時に history を読む部品 (daily-cost → シミュの木 → use-tree → web/page.ts の histOf、11-14 の 49b1e5f7e から)。11-15 15:01 に落ちた
globalThis.history ??= { state: null, replaceState() {}, pushState() {}, back() {} };
const M = await bundleEntry("scripts/_daily-roll-entry.ts");
const data = M.loadPatchSync();
const ver = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
// 締めそびれた日を拾う (D-59 ①b、11-11): 締めはふだん「組む日の前の日」1 日だけなので、PC が消えていて回らなかった日は後から締まらなかった。
// 挑戦があって日の結果が 0 の過去の日 (14 日まで) を古い順に、その日を前の日とする回で締めだけ書く (称号は全部の日から計算し直すので二重にならない)
if (D1 && !WEEK_ONLY && !redo) {
  const DAYMS = 86400e3, nameOfNo = (n) => new Date(n * DAYMS).toISOString().slice(0, 10), noOfName = (s) => Math.round(Date.parse(`${s}T00:00:00Z`) / DAYMS);
  const tNo = noOfName(target);
  const { results: late } = await db.prepare(
    "SELECT DISTINCT substr(t.topic_id, 2) AS day FROM daily_tries t WHERE substr(t.topic_id, 2) < ? AND substr(t.topic_id, 2) >= ? AND NOT EXISTS (SELECT 1 FROM daily_results r WHERE r.day = substr(t.topic_id, 2)) ORDER BY day",
  ).bind(nameOfNo(tNo - 1), nameOfNo(tNo - 15)).all();
  for (const { day } of late ?? []) {
    const lin = await R.rollJson(db, now, nameOfNo(noOfName(day) + 1));
    const close = M.roll(data, lin, ver, false).body.close;
    if (!close) { console.log(`締めそびれ ${day}: 締められない (お題が無い・まだ終わっていない)`); continue; }
    console.log(`締めそびれ ${day}: 挑戦 ${lin.tries.length}・解決 ${close.results.filter((r) => r.place).length}${DRY ? " (書かない)" : ""}`);
    if (!DRY) console.log(`close (d1): ${JSON.stringify(await R.rollPost(db, { close }, null))}`);
  }
  // 締めた日の結果を称号の計算に入れるため、組む日の材料を読み直す
  if (late?.length && !DRY) inp = await R.rollJson(db, now, target);
}
// 直す口: --dry は消していないので、読んだ材料から置いたお題を抜いた形で組む。組み直しで書くのは 箱の確かめ・予定の揃え直し・お題 だけ (週・締めは書かない)
if (redo && DRY) redo.patch(inp);
// --pick <箱の id|plan> (D-59、12-06 管理画面の「お題を変える」): 組み直す時の箱の候補をその 1 つだけに (plan = 箱を使わず予定のベース)。
// ほかの投稿の確かめは書かない (次の 9:00 に回る)。選んだ物が出なかった時は下で控えから戻して止める
// --tune: 消した行の出元 (箱 / 予定) の材料を読み込みの中で直し、その出元を --pick と同じに選ぶ (_daily-tune.mjs)
if (tune) {
  const a = tune.T.tuneApply(M, data, inp, redo.row, tune.t, target);
  if (a.why) { if (!DRY) await redo.restore(`--tune: ${a.why}`); console.log(`直す口 (--tune): ${DRY ? "" : "控えから戻して"}止める — ${a.why}`); process.exit(1); }
  console.log(`直す口 (--tune): ${a.note}`);
  tune.apply = a;
}
const pickAt = args.indexOf("--pick"), PICK = tune ? tune.apply.pick : pickAt >= 0 ? args[pickAt + 1] ?? "" : null;
if (PICK != null) {
  if (!redo || !/^(plan|[A-Za-z0-9]{4,20})$/.test(PICK)) { if (redo && !DRY) await redo.restore("--pick の形が違う"); console.error("--pick <箱の id|plan> は --redo と一緒の時だけ"); process.exit(1); }
  inp.box = PICK === "plan" ? [] : inp.box.filter((b) => b.id === PICK);
  if (PICK !== "plan" && !inp.box.length) { if (!DRY) await redo.restore(`選んだ投稿 ${PICK} が箱に無い`); console.log(`直す口: 何も書かずに終わる — 選んだ投稿 ${PICK} が箱に無い (wait か ok の物だけ選べる)`); process.exit(1); }
}
let rolled;
try { rolled = M.roll(data, inp, ver, VERIFY); } catch (e) { if (redo && !DRY) await redo.restore(`組み直しが落ちた (${String(e).slice(0, 120)})`); throw e; }
const { body, log } = rolled;
if (redo) { delete body.week; delete body.close; if (!body.topic && !DRY) { await redo.restore("組み直してもお題が出なかった"); process.exit(1); } }
if (PICK != null && (PICK === "plan" ? !body.topic || body.topic.boxId : body.topic?.boxId !== PICK)) {
  const why = `選んだ${PICK === "plan" ? "予定のベース" : `投稿 ${PICK}`}が出なかった (前 6 日に出た種類 D-05b か、確かめ D-20 で落ちた)`;
  for (const l of log) console.log(l);
  if (!DRY) await redo.restore(why);
  console.log(`直す口: ${DRY ? "" : "控えから戻して"}止める — ${why}`);
  process.exit(1);
}
// --tune で直したお題は Worker の見回りも流し直さない (D-85b、topic-notify.ts の quiet)
if (tune && body.topic) body.topic.typeSnap = { ...(body.topic.typeSnap ?? {}), quiet: 1 };
if (WEEK_ONLY) for (const k of Object.keys(body)) if (k !== "week") delete body[k];
for (const l of log) console.log(l);
if (DRY) {
  console.log(JSON.stringify(body, null, 1).slice(0, 4000));
  await aheadWeek();
  process.exit(0);
}
// --d1 は Worker の POST /daily/topic を通らないので、そこでついでに回る「30 日より前の動作の列を空にする」(D-57b) をここで同じ関数で回す。
// 12-10 まで予定のタスクは全部 --d1 で、片付けが 1 度も走っていなかった。落ちてもお題の書き込みは止めない
if (D1 && !WEEK_ONLY && !redo) {
  try { await (await bundleEntry("server/live/src/daily/live.ts")).pruneDailyLive(db, now); console.log("動作の列の片付け (30 日、D-57b): 済み"); }
  catch (e) { console.log(`動作の列の片付け (D-57b): 落ちた (${String(e).slice(0, 120)})`); }
}
if (!Object.keys(body).length) {
  console.log("書く物は無い");
  await aheadWeek();
  process.exit(0);
}
if (D1) {
  // 相場の写し (11-10 で約 540KB) は 1 文に埋めると D1 の 1 文の上限 (100KB) を超えて全部が落ちる (SQLITE_TOOBIG)。
  // お題の行は印だけで入れ、同じ書き込みの中で小分けに足す (D-80e)。Worker の口は値を bind するので要らない
  // 12-21: KV market を止めたので、KV ranking の表から今の形を作る (server/live/src/market.ts の marketJsonOf と同じ)
  const market = body.topic ? await (async () => {
    const raw = remoteKv("ranking");
    if (!raw) return null;
    const { marketOf } = await bundleEntry("server/live/src/market/ninja.ts");
    const e = JSON.parse(raw);
    const m = marketOf(e);
    return JSON.stringify({ at: new Date(e.at).toISOString(), leagues: m.leagues, league: e.league, items: m.items });
  })() : null;
  const big = market ? longValue(db, { table: "daily_topics", col: "prices", id: `d${body.topic.day}`, value: market }) : null;
  let out;
  try { out = await R.rollPost(big ? big.db : db, body, big ? big.mark : market); } catch (e) { if (redo) await redo.restore(`書き込みが落ちた (${String(e).slice(0, 120)})`); throw e; }
  console.log(`topic (d1): ${JSON.stringify(out)}`);
  if (redo) {
    const code = await redo.check();
    // --tune: お題を書けた後に出元 (箱の投稿 / 予定の行) へ直した中身を残す (次の組み直しで元に戻らないように)
    if (tune && code === 0) { await tune.apply.persist(db); console.log(`直す口 (--tune): 出元へ書いた (${tune.apply.pick === "plan" ? `予定 ${target}` : `箱 ${tune.apply.pick}`})`); }
    await pingTopic();
    process.exit(code);
  }
  await pingTopic();
  await aheadWeek();
  process.exit(0);
}
// 12-15 総点検 1215-F-11: 鍵の道 (Worker の口から本番の D1 に書く) も本番の書き換えの関所を通す (Y-96。日課は --d1 の道だけなので、ここは印か管理画面の名乗りが要る)
d1WriteGate("お題の書き込み (鍵の道 POST /daily/topic)");
const w = await fetch(`${BASE}/daily/topic`, { method: "POST", headers, body: JSON.stringify(body) });
console.log(`topic: ${w.status} ${(await w.text()).slice(0, 200)}`);
if (!w.ok) process.exit(1);

/**
 * D-80e (12-16): 組む日が金・土・日の回は、その日の分の後に来週の予定を前もって組む (まだ無い時だけ。中身は _daily-next-week.mjs)。
 * 月曜 9:00〜16:00 に PC が点かなくても、Worker の控え (settleFromPlan) が月曜のお題を出せる。--d1 の日課だけ (--week-only・直す口では回さない)。落ちても日課は止めない
 */
async function aheadWeek() {
  if (!D1 || WEEK_ONLY || redo) return;
  try {
    const { nextWeekPlan } = await import("./_daily-next-week.mjs");
    for (const l of await nextWeekPlan({ R, M, db, data, ver, now, target, dry: DRY })) console.log(l);
  } catch (e) { console.log(`来週の予定 (D-80e): 落ちた (${String(e).slice(0, 160)})`); }
}

/**
 * D-85b: --d1 は Worker を通らずに書くので、お題を書いた後に Worker の鍵なしの口を叩いて #日報・報告 に「今日のお題」を流させる
 * (口は D1 のお題を見て流していない物だけ流す。落ちても書き込みは済んでいるので止めない。叩き損ねても一覧が読まれた時に Worker が拾う)
 */
async function pingTopic() {
  if (!body.topic) return;
  // 置き直しの後の知らせを後で手で出す時は DAILY_NO_PING=1 (知らせの文を決めてから POST /daily/topic-ping を叩く、11-28)
  if (tune) { console.log("お題の知らせ (D-85b): --tune なので出さない"); return; }
  if (process.env.DAILY_NO_PING === "1") { console.log("お題の知らせ (D-85b): DAILY_NO_PING=1 なので出さない (後で topic-ping を叩く)"); return; }
  try {
    const r = await fetch(`${BASE}/daily/topic-ping`, { method: "POST", signal: AbortSignal.timeout(15000) });
    console.log(`お題の知らせ (D-85b): ${r.status} ${(await r.text()).slice(0, 120)}`);
  } catch (e) { console.log(`お題の知らせ (D-85b): 叩けなかった (${String(e).slice(0, 120)})`); }
}

