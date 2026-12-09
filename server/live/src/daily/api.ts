/**
 * デイリーの口 (設計図 D-56)。形は src/views/daily/daily-api.ts の関数と同じ (画面は中身を fetch に替えるだけ)。
 * お題の狙いはスタートした人と締めた日にだけ返す (D-32b)。時刻はサーバーの時計 (D-32)。
 * お題は 16:00 の台本 (scripts/daily-roll.mjs → POST /daily/topic) が書く。台本が回らなかった日は、ここで週の予定 (daily_plan) からそのまま出す (D-84 の ③)
 */
import { authNick, hasBadWord, ipHash } from "./nick";
import type { BoxCard, BoxPost } from "./box-notify";
import { viewCounts } from "./views";
import { turnoutOf, type TurnRow } from "./turnout";
import { courseCol, courseOf, easyAimsOf, easyCols, twoCols, type Course } from "./easy";
import { bandCols, bandField, bandOf } from "./band";
import { giveUpCourse, markOf, pickRow, rowEnd, rowEnded, wantOf, type TwoRow } from "./two";
import { byScore, rankOrderSql, rankWhereSql, squaredDay, zeroRanked } from "../../../../src/views/daily/daily-score";
import { cleanQuality, qualityOfSnap, topicQuality, type TopicQuality } from "../../../../src/views/daily/daily-quality";
import { RECIPE_MAX, recipeBytes } from "../../../../src/views/daily/daily-recipe-size";
import { canStartCourse, dayName, dayNoOf, dayNoOfName, idOf, noOfId, seedOfDay, SOLVE_RATE, startAt, SUBMIT_GRACE_MS, weekdayOf, weekOf } from "./time";

/** 1 日の順位に返す人数 */
const RANK_TOP = 50;
/** 投稿は同じ IP から 1 時間 5 件・item 4KB まで。提出の木 (recipe) は UTF-8 で 1MB まで (D-56・D-50h、上限の数は画面と共有の daily-recipe-size。11-27 に 48KB から上げた = 大きな木が黙って断られたため) */
const BOX_PER_HOUR = 5;
const ITEM_MAX = 4096;
const NOTE_MAX = 100;
/** 提出の一言 (D-35e) は 40 字まで。悪口・URL は断る (書き直してもらう) */
const SUBMIT_NOTE_MAX = 40;
const submitNoteBad = (s: string): boolean => hasBadWord(s) || /https?:|www\.|\.[a-z]{2,}\//i.test(s.normalize("NFKC"));

type Aim = { modId: string; tier: number; ja: string; en: string };
export type TopicRow = { id: string; day: string; week: string; box_id: string | null; sample_id: string | null; slot: number; item_class: string | null; base: string; base_ja: string | null; ilvl: number; aims: string; prices: string | null; seed: number; shown_by: string; /** お題の写し (JSON)。品質 (D-03d) を {quality} で持つ */ type_snap?: string | null; /** 初心者の狙い (D-39b、列 0022) */ aims_easy?: string | null };
type TryRow = { topic_id: string; nick_id: string; started_at: number; submitted_at: number | null; cost: number | null; rate: number | null; checked: number | null; gave_up_at?: number | null; /** コース (D-39、空 = ハード、列 0022) */ course?: string | null; /** 1 個あたりの運の幅 (D-56c、列 0025、空 = 幅なし) */ band_lo?: number | null; band_hi?: number | null };

/**
 * 台本が回らなかった日 (今日まで) を週の予定から出す。出した後は変えない (INSERT OR IGNORE)。
 * 予定の表に台本の確かめの印 (checked、D-80f) の列がある時は、印のある予定だけを出し、印の無い日は前の日のお題をもう 1 日出す (最後の砦。
 * 台本はフル MOD・段 D-04 を確かめた予定にだけ印を付ける。11-10 に古い予定の MOD 5 の弓がそのまま出た)。前の日のお題も無ければ予定のまま。
 * 列の無い D1 (印の列を足す前) は今までどおり予定のまま
 */
/** 管理画面で直した日の品質 (D-80g)。形と上限 (既定の元の上限 20%、TOPIC_QUALITY_MAX。品の元の上限は管理画面の検査 planCheck が先に見る) を整える。読めなければ品質なし */
const pinnedQuality = (s: string | null | undefined): TopicQuality | null => { try { return s ? topicQuality(cleanQuality(JSON.parse(s))) : null; } catch { return null; } };
export async function settleFromPlan(db: D1Database, upTo: number, prices: string | null): Promise<void> {
  const from = upTo - weekdayOf(upTo);
  const days = Array.from({ length: upTo - from + 1 }, (_, i) => dayName(from + i));
  const marks = days.map(() => "?").join(",");
  type PlanRow = { day: string; week: string; slot: number; item_class: string | null; base: string; base_ja: string | null; sample_id: string | null; ilvl: number | null; aims: string; checked?: string | null; aims_easy?: string | null; /** 管理画面で直した日 (D-80g、migrations/0026) */ pinned?: number | null; quality?: string | null };
  const { results: plan } = await db
    .prepare(`SELECT p.* FROM daily_plan p LEFT JOIN daily_topics t ON t.day = p.day WHERE p.day IN (${marks}) AND t.day IS NULL AND p.aims IS NOT NULL ORDER BY p.day`)
    .bind(...days)
    .all<PlanRow>();
  if (!plan.length) return;
  const easy = await easyCols(db);
  /** 出したお題に初心者の狙いを写す (D-39b ⑥。列 0022 の無い D1 では何もしない) */
  const easyTo = async (day: string, aimsEasy: string | null | undefined): Promise<void> => {
    if (easy && aimsEasy) await db.prepare("UPDATE daily_topics SET aims_easy = ? WHERE id = ? AND aims_easy IS NULL").bind(aimsEasy, `d${day}`).run();
  };
  // 前の日から順に 1 日ずつ (続けて落ちた日は、前の日に出した物をまた繰り返す)
  for (const p of plan) {
    // 管理画面で直した日 (D-80g) は書く前に検査を通っているので印と同じに扱い、行の品質をお題の写しへ (D-03d の上限・形は cleanQuality)
    if (!("checked" in p) || p.checked || p.pinned) {
      const q = p.pinned ? pinnedQuality(p.quality) : null;
      await db
        .prepare("INSERT OR IGNORE INTO daily_topics (id, day, week, sample_id, slot, item_class, base, base_ja, ilvl, aims, prices, seed, shown_by, type_snap) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'plan', ?)")
        .bind(`d${p.day}`, p.day, p.week, p.sample_id, p.slot, p.item_class, p.base, p.base_ja, p.ilvl ?? 82, p.aims, prices, seedOfDay(p.day), q ? JSON.stringify({ quality: q }) : null)
        .run();
      await easyTo(p.day, p.aims_easy);
      continue;
    }
    const prev = await db.prepare("SELECT * FROM daily_topics WHERE day = ?").bind(dayName(dayNoOfName(p.day) - 1)).first<TopicRow>();
    if (prev)
      await db
        .prepare("INSERT OR IGNORE INTO daily_topics (id, day, week, box_id, sample_id, slot, item_class, base, base_ja, ilvl, type_snap, aims, prices, seed, shown_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'repeat')")
        .bind(`d${p.day}`, p.day, p.week, prev.box_id, prev.sample_id, prev.slot, prev.item_class, prev.base, prev.base_ja, prev.ilvl ?? 82, prev.type_snap ?? null, prev.aims, prices, seedOfDay(p.day)) // 品質 (D-03d) も前の日のまま
        .run();
    else
      await db
        .prepare("INSERT OR IGNORE INTO daily_topics (id, day, week, sample_id, slot, item_class, base, base_ja, ilvl, aims, prices, seed, shown_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'plan')")
        .bind(`d${p.day}`, p.day, p.week, p.sample_id, p.slot, p.item_class, p.base, p.base_ja, p.ilvl ?? 82, p.aims, prices, seedOfDay(p.day))
        .run();
    await easyTo(p.day, prev ? prev.aims_easy : p.aims_easy); // 繰り返しは前の日の初心者を写す
  }
}

/** コースで絞る (D-50k)。null = 列 0022 の無い D1 (絞らない) */
const courseSql = (c: Course | null): string => (c == null ? "" : c === "easy" ? " AND t.course = 'easy'" : " AND COALESCE(t.course, '') <> 'easy'");
/** 順位 (D-50): 解決だけ・検算で外れた物は除く・費用の安い順 (D-02b の日からはスコアの小さい順、並べは daily-score.ts の 1 か所)・同じなら先に出した人。
 * ZERO_RANK_FROM の日からは完成 0% の提出も、完成した人の下に出した順で載せる (D-35g) */
const rankSql = (topicId: string, course: Course | null = null, band = false): string => `SELECT n.name, t.nick_id, t.started_at, ${course ? "t.course, " : ""}${band ? "t.band_lo, t.band_hi, " : ""}t.cost, t.rate, t.submitted_at - t.started_at AS ms, t.note FROM daily_tries t JOIN daily_nicks n ON n.id = t.nick_id
  WHERE t.topic_id = ? AND ${rankWhereSql(topicId)}${courseSql(course)} ORDER BY ${rankOrderSql(byScore(topicId), zeroRanked(topicId), squaredDay(topicId))} LIMIT ?`;

function topicOut(t: TopicRow, tries: number, closed: boolean): Record<string, unknown> {
  const aims = JSON.parse(t.aims) as Aim[], no = noOfId(t.id)!, quality = qualityOfSnap(t.type_snap), easy = easyAimsOf(t);
  return {
    // 初心者の狙いの数 (D-50k)。中身は狙いと同じく締めた日だけ (D-32b)
    ...(easy ? { easyN: easy.length, ...(closed ? { aimsEasy: easy } : {}) } : {}),
    id: t.id, day: t.day.slice(5).replace("-", "/"), dayNo: no, base: t.base, baseJa: t.base_ja ?? t.base, ilvl: t.ilvl, modCount: aims.length, slot: t.slot, tries,
    // sample = 手の辞書の見本の型から出たお題 (週のファイルが無い時の控え、D-80。daily-gen.ts の devSamples の id は dev- で始まる)
    sample: !!t.sample_id?.startsWith("dev-"), fromBox: !!t.box_id, ...(closed ? { aims, ...(quality ? { quality } : {}) } : {}), // 品質 (D-03d) も狙いと同じく締めた日だけ
  };
}

/** お題の行の束 → 各日の形 (out)・順位 (ranks・ranksEasy)・札 (titles)。GET /daily.json と過去のお題の口 (past.ts) で共用 */
export async function topicsBundle(db: D1Database, topics: TopicRow[], now: number, today: number): Promise<{ out: (no: number) => Record<string, unknown> | null; ranks: Record<string, unknown[]>; ranksEasy: Record<string, unknown[]>; titles: Record<string, { ja: string; en: string; rank: number }>; two: boolean }> {
  // 挑戦の行 (tries = 行の数、シェアの「n 人中」。参加の数と諦めた人の並びは turnout、D-50f・D-50g)
  const turnRows = new Map<string, Array<TurnRow & { course?: string | null; nick_id?: string }>>();
  const easyOn = await easyCols(db), two = easyOn && (await twoCols(db)), bandOn = await bandCols(db);
  /** 行の時間の終わり (D-39e、時間切れの数え) */
  const endFn = (r: TwoRow): number => rowEnd(r, two);
  if (topics.length) {
    // 離席 (D-50g2) は挑戦中の控えを最後に受けた時刻 (daily_live.at) で見る。木の列は読まない
    const { results } = await db.prepare(`SELECT t.topic_id, t.nick_id, t.started_at, t.submitted_at, t.gave_up_at${easyOn ? ", t.course" : ""}, l.at AS last_at FROM daily_tries t LEFT JOIN daily_live l ON l.topic_id = t.topic_id AND l.nick_id = t.nick_id${two ? " AND l.course = t.course" : ""} WHERE t.topic_id IN (${topics.map(() => "?").join(",")})`).bind(...topics.map((t) => t.id)).all<TurnRow & { course?: string | null; nick_id?: string }>();
    for (const r of results) turnRows.set(r.topic_id, [...(turnRows.get(r.topic_id) ?? []), r]);
  }
  const byId = new Map(topics.map((t) => [t.id, t]));
  /** 初心者のあるお題 (D-39)。列 0022 の無い D1 では無し */
  const hasEasy = (t: TopicRow): boolean => easyOn && !!easyAimsOf(t);
  const out = (no: number): Record<string, unknown> | null => {
    const t = byId.get(idOf(no));
    if (!t) return null;
    const rows = turnRows.get(t.id) ?? [];
    if (!hasEasy(t)) { const turn = turnoutOf(rows, now, endFn); return { ...topicOut(t, rows.length, no < today), turnout: turn.counts, out: turn.out }; }
    // 参加の数と諦めた人はコースごと (D-50k)。turnout・out はハード、tries は 2 つの合計
    const hard = turnoutOf(rows.filter((r) => courseOf(r.course) === "hard"), now, endFn), easy = turnoutOf(rows.filter((r) => courseOf(r.course) === "easy"), now, endFn, true);
    return { ...topicOut(t, rows.length, no < today), turnout: hard.counts, out: hard.out, turnoutEasy: easy.counts, outEasy: easy.out };
  };
  const ranks: Record<string, unknown[]> = {}, ranksEasy: Record<string, unknown[]> = {};
  const rankOf = async (t: TopicRow, course: Course | null): Promise<unknown[]> => {
    // 一言 (D-35e)・運の幅 (D-56c) の無い行は欄を付けない
    type Raw = { name: string; nick_id: string; started_at: number; course?: string | null; note?: string | null; band_lo?: number | null; band_hi?: number | null };
    const mine = turnRows.get(t.id) ?? [];
    // 師範代 / 見習い (D-39g、2 コースの表の時だけ)。名前の id・始めた時刻・コースは返さない
    const rows = (await db.prepare(rankSql(t.id, course, bandOn)).bind(t.id, RANK_TOP).all<Raw>()).results.map(({ note, nick_id, started_at, course: c, band_lo, band_hi, ...r }) => {
      const mark = two ? markOf({ course: c, started_at }, mine.filter((x) => x.nick_id === nick_id)) : null;
      return { ...r, ...(note ? { note } : {}), ...(mark ? { mark } : {}), ...bandField({ band_lo, band_hi }) };
    });
    // レシピを開いた人の数 (D-50e)。1 人も開いていない行には欄を付けない (画面は「—」)
    const views = rows.length ? await viewCounts(db, t.id, two ? course : null) : new Map<string, number>();
    return views.size ? rows.map((r) => (views.has(r.name) ? { ...r, views: views.get(r.name) } : r)) : rows;
  };
  // 初心者のあるお題は順位をコースごとに (D-50k、ranks = ハード)。列の無い D1 は絞らない
  for (const t of topics) {
    ranks[t.id] = await rankOf(t, easyOn ? "hard" : null);
    if (hasEasy(t)) ranksEasy[t.id] = await rankOf(t, "easy");
  }
  const names = [...new Set([...Object.values(ranks), ...Object.values(ranksEasy)].flat().map((r) => (r as { name: string }).name))];
  return { out, ranks, ranksEasy, titles: await titlesOf(db, names), two };
}

/** GET /daily.json: 今週の棚 (月〜日、来ていない日は t = null)・各日の順位の上位・昨日の上位 3 人・名前の横の札 */
export async function dailyJson(db: D1Database, now: number, prices: string | null): Promise<unknown> {
  const today = dayNoOf(now), monday = today - weekdayOf(today);
  await settleFromPlan(db, today, prices);
  const from = Math.min(monday, today - 1);
  const { results: topics } = await db.prepare("SELECT * FROM daily_topics WHERE day >= ? AND day <= ? ORDER BY day").bind(dayName(from), dayName(today)).all<TopicRow>();
  const { out, ranks, ranksEasy, titles, two } = await topicsBundle(db, topics, now, today);
  const week = Array.from({ length: 7 }, (_, i) => ({ id: idOf(monday + i), wd: i, md: dayName(monday + i).slice(5).replace("-", "/"), today: monday + i === today, t: monday + i <= today ? out(monday + i) : null }));
  // 昨日の上位 3 人は完成した人だけ (0% の行 D-35g は入れない)
  const yesterday = (ranks[idOf(today - 1)] ?? []).filter((r) => ((r as { rate: number }).rate ?? 0) >= SOLVE_RATE).slice(0, 3);
  return { ...(two ? { two: true } : {}), now, today: idOf(today), yesterday: idOf(today - 1), week, yesterdayTopic: out(today - 1), ranks, ...(Object.keys(ranksEasy).length ? { ranksEasy } : {}), yesterdayTop: yesterday, titles };
}

/** 名前 → 札の称号 (D-54): 選んだ物を持っていればそれ、無ければ格の一番高い物 */
async function titlesOf(db: D1Database, names: string[]): Promise<Record<string, { ja: string; en: string; rank: number }>> {
  if (!names.length) return {};
  const { results } = await db
    .prepare(`SELECT n.name, n.title_pick, a.title_id, a.ja, a.en, a.rank FROM daily_nicks n JOIN daily_awards a ON a.nick_id = n.id WHERE n.name IN (${names.map(() => "?").join(",")}) ORDER BY a.rank DESC, a.first_day`)
    .bind(...names)
    .all<{ name: string; title_pick: string | null; title_id: string; ja: string; en: string; rank: number }>();
  const out: Record<string, { ja: string; en: string; rank: number }> = {};
  for (const r of results) if (!out[r.name] || r.title_id === r.title_pick) out[r.name] = { ja: r.ja, en: r.en, rank: r.rank };
  return out;
}

type Body = Record<string, unknown>;
/** お題の品質 (D-03d) の欄。品質の無いお題は欄ごと無し */
const qualityField = (t: TopicRow): { quality?: { value: number; tag: string } } => {
  const q = qualityOfSnap(t.type_snap);
  return q ? { quality: q } : {};
};
/** 挑戦の行の返り。狙いは行のコースの物 (D-39、初心者の行は初心者の狙い。初心者の狙いが無ければお題の狙い) */
const tryOut = (t: TryRow, topic: TopicRow, two = false) => ({
  topicId: t.topic_id, startedAt: t.started_at, ...(two ? { endsAt: rowEnd(t, true) } : {}), ...(t.gave_up_at ? { ended: true, gaveUpAt: t.gave_up_at } : {}), ...(t.submitted_at ? { ended: true, submitted: true } : {}),
  ...(courseOf(t.course) === "easy" && easyAimsOf(topic) ? { course: "easy", aims: easyAimsOf(topic) as Aim[] } : { aims: JSON.parse(topic.aims) as Aim[] }), ...qualityField(topic), base: topic.base, ilvl: topic.ilvl, seed: topic.seed, prices: topic.prices ? JSON.parse(topic.prices) : null,
  ...(t.cost != null ? { best: t.rate! >= SOLVE_RATE ? { cost: t.cost, rate: t.rate, ms: t.submitted_at! - t.started_at, at: t.submitted_at, ...bandField(t) } : undefined, last: { cost: t.cost, rate: t.rate, ms: t.submitted_at! - t.started_at, at: t.submitted_at, ...bandField(t) } } : {}),
});

/** 自分のその日の行 (始めた順)。2 コースの表では 2 行まで */
const rowsOf = async (db: D1Database, id: string, nickId: string): Promise<TryRow[]> =>
  (await db.prepare("SELECT * FROM daily_tries WHERE topic_id = ? AND nick_id = ? ORDER BY started_at").bind(id, nickId).all<TryRow>()).results;
/** 行を 1 つ指す WHERE (2 コースの表はコースも) */
const rowWhere = (two: boolean): string => (two ? "topic_id = ? AND nick_id = ? AND course = ?" : "topic_id = ? AND nick_id = ?");
const rowBind = (two: boolean, id: string, nickId: string, t: TryRow): unknown[] => (two ? [id, nickId, t.course ?? ""] : [id, nickId]);
/** 2 コースの表 (D-39f) か */
const twoOn = async (db: D1Database): Promise<boolean> => (await easyCols(db)) && (await twoCols(db));

/**
 * POST /daily/start: 今日のお題だけ、始めの締め切りまで、1 日 1 回 (もう始めていれば同じ挑戦を返し、始め直せない)。ここで初めて MOD を返す。
 * 2 コースの表 (D-39f) ではコースごとに 1 回: course の行があればそれを返し、無ければもう片方が終わっている時だけ始める (終わっていなければ busy)。
 * 締め切りはコースごと (D-39e、ハード 14:45・初心者 15:00)
 */
export async function dailyStart(db: D1Database, b: Body, now: number, prices: string | null): Promise<unknown> {
  const nick = await authNick(db, b.nickId, b.code);
  if (!nick) return { error: "nick" };
  const id = typeof b.id === "string" ? b.id : "";
  const topic = await db.prepare("SELECT * FROM daily_topics WHERE id = ?").bind(id).first<TopicRow>();
  const two = await twoOn(db);
  const rows = await rowsOf(db, id, nick.id), want = wantOf(b.course);
  const had = two ? pickRow(rows, want, now, true) : rows[0] ?? null;
  if (had && topic) return tryOut(had, topic, two);
  if (id !== idOf(dayNoOf(now))) return { error: "notToday" };
  const course: Course = courseOf(b.course);
  if (!canStartCourse(now, course, two)) return { error: "closed" };
  if (!topic) {
    await settleFromPlan(db, dayNoOf(now), prices);
    if (!(await db.prepare("SELECT 1 FROM daily_topics WHERE id = ?").bind(id).first())) return { error: "notToday" };
    return dailyStart(db, b, now, prices);
  }
  // 2 つ目は 1 つ目が終わってから (D-39f ③)
  if (two && rows.some((r) => !rowEnded(r, now, true))) return { error: "busy" };
  // コース (D-39): 初心者は初心者の狙いのあるお題で、列 0022 のある D1 だけ。ハードは 2 コースの表では ''、前の表では列を書かない (空 = ハード)
  if (course === "easy" && (!(await easyCols(db)) || !easyAimsOf(topic))) return { error: "noEasy" };
  if (two) await db.prepare("INSERT OR IGNORE INTO daily_tries (topic_id, nick_id, started_at, course) VALUES (?, ?, ?, ?)").bind(id, nick.id, now, courseCol(course)).run();
  else if (course === "easy") await db.prepare("INSERT OR IGNORE INTO daily_tries (topic_id, nick_id, started_at, course) VALUES (?, ?, ?, 'easy')").bind(id, nick.id, now).run();
  else await db.prepare("INSERT OR IGNORE INTO daily_tries (topic_id, nick_id, started_at) VALUES (?, ?, ?)").bind(id, nick.id, now).run();
  const after = await rowsOf(db, id, nick.id);
  const t = two ? pickRow(after, course, now, true) : after[0];
  return tryOut(t!, topic, two);
}

/**
 * POST /daily/mine: 自分の挑戦の行があるかだけを返す (読むだけ、始めない。11-10)。
 * 置き場で挑戦をリセットした人の端末の控え (時間切れ・終わった印) を捨てさせる用。始める口 (/daily/start) は行が無いと新しく始めるので一覧からは呼べない。
 * 2 コースの表では try = 今の行 (終わっていない行、無ければ最後に始めた行) と tries = 行全部 (始めた順、D-39f)
 */
export async function dailyMine(db: D1Database, b: Body, now = Date.now()): Promise<unknown> {
  const nick = await authNick(db, b.nickId, b.code);
  if (!nick) return { error: "nick" };
  const id = typeof b.id === "string" ? b.id : "";
  const two = await twoOn(db);
  const rows = await rowsOf(db, id, nick.id), had = two ? pickRow(rows, null, now, true) : rows[0] ?? null;
  if (!had) return { has: false };
  // 自分の行の中身も返す (D-56b、11-15): 別のタブ・別の端末で挑戦した日も、画面の真ん中を「挑戦済み」にそろえる。本人だけ (合言葉) なので、始めた後の MOD を返してよい
  const topic = await db.prepare("SELECT * FROM daily_topics WHERE id = ?").bind(id).first<TopicRow>();
  return { has: true, ...(topic ? { try: tryOut(had, topic, two), ...(two ? { tries: rows.map((r) => tryOut(r, topic, true)) } : {}) } : {}) };
}

/** POST /daily/submit: 1 回だけ (出したら挑戦は終わり、D-35c。11-09 まで何回でも出せて一番安い解決を残した)。時間の終わり + 30 秒を過ぎたら受けない (D-32・D-39e・D-56)。2 コースの表は course で行を選ぶ */
export async function dailySubmit(db: D1Database, b: Body, now: number): Promise<unknown> {
  const nick = await authNick(db, b.nickId, b.code);
  if (!nick) return { error: "nick" };
  const id = typeof b.id === "string" ? b.id : "";
  const cost = Number(b.cost), rate = Number(b.rate);
  const recipe = typeof b.recipe === "string" ? b.recipe : b.recipe == null ? null : JSON.stringify(b.recipe);
  if (!Number.isFinite(cost) || cost < 0 || cost > 1e9 || !Number.isFinite(rate) || rate < 0 || rate > 100) return { error: "value" };
  if (recipe && recipeBytes(recipe) > RECIPE_MAX) return { error: "large", size: recipeBytes(recipe), max: RECIPE_MAX };
  // 一言 (D-35e): 任意・40 字まで。悪口・URL は提出させずに断る (画面が訳を出して書き直してもらう)
  const note = noteOf(b.note);
  if (note && submitNoteBad(note)) return { ok: false, error: "note" };
  const two = await twoOn(db);
  const rows = await rowsOf(db, id, nick.id), t = two ? pickRow(rows, wantOf(b.course), now, true) : rows[0] ?? null;
  const best = (r: TryRow | null) => (r && r.cost != null && r.rate! >= SOLVE_RATE ? { cost: r.cost, rate: r.rate, ms: r.submitted_at! - r.started_at, at: r.submitted_at, ...bandField(r) } : null);
  if (!t || t.gave_up_at || now > rowEnd(t, two) + SUBMIT_GRACE_MS) return { ok: false, best: best(t) };
  // 出した後は受けない (D-35c)。同時に 2 回押されても 1 回目だけが書く (submitted_at IS NULL の時だけ書き替える)
  if (t.submitted_at) return { ok: false, done: true, best: best(t) };
  // 運の幅 (D-56c): 検査で外れた・無い時は空のまま受ける。列 0025 の無い D1 では書かない
  const band = (await bandCols(db)) ? bandOf(b.band, cost, rate) : null, bandSet = band ? ", band_lo = ?, band_hi = ?" : "";
  const w = await db.prepare(`UPDATE daily_tries SET submitted_at = ?, cost = ?, rate = ?, recipe = ?, note = ?${bandSet} WHERE ${rowWhere(two)} AND submitted_at IS NULL`).bind(now, cost, rate, recipe, note, ...(band ? [band.lo, band.hi] : []), ...rowBind(two, id, nick.id, t)).run();
  if (!w.meta.changes) return { ok: false, done: true, best: best(t) };
  return { ok: true, best: best({ ...t, submitted_at: now, cost, rate, band_lo: band?.lo ?? null, band_hi: band?.hi ?? null }) };
}

/** 一言の整え (D-35e): 空白を 1 つに・前後を落とす・40 字まで。空は null */
const noteOf = (v: unknown): string | null => (typeof v === "string" ? [...v.replace(/\s+/g, " ").trim()].slice(0, SUBMIT_NOTE_MAX).join("") || null : null);

/** POST /daily/note: 提出の後から一言を足す・直す・消す (D-35e、11-13)。今日のお題で提出済みの行だけ。悪口・URL は提出と同じ表で断る、空は消す。2 コースの表は course の行 (付けない時は最後に出した行) */
export async function dailyNote(db: D1Database, b: Body, now: number): Promise<unknown> {
  const nick = await authNick(db, b.nickId, b.code);
  if (!nick) return { error: "nick" };
  const id = typeof b.id === "string" ? b.id : "";
  if (id !== idOf(dayNoOf(now))) return { ok: false, error: "notToday" };
  const note = noteOf(b.note);
  if (note && submitNoteBad(note)) return { ok: false, error: "note" };
  const two = await twoOn(db), want = wantOf(b.course);
  const t = two ? (await rowsOf(db, id, nick.id)).filter((r) => r.submitted_at && (!want || courseOf(r.course) === want)).sort((x, y) => x.submitted_at! - y.submitted_at!).pop() : null;
  if (two && !t) return { ok: false, error: "notSubmitted" };
  const w = await db.prepare(`UPDATE daily_tries SET note = ? WHERE ${rowWhere(two)} AND submitted_at IS NOT NULL`).bind(note, ...(t ? rowBind(true, id, nick.id, t) : [id, nick.id])).run();
  return w.meta.changes ? { ok: true, note } : { ok: false, error: "notSubmitted" };
}

/**
 * POST /daily/giveup: 挑戦を提出なしで終える (D-37b)。今日のお題で、まだ終えていない時だけ。始め直しはできない (D-33 のまま)。
 * 始める前でも効く (D-50c、今日のレシピを見る前の諦め): 行が無ければ started_at = gave_up_at = 今 の行を入れる。始めの締め切りは見ない。
 * 2 コースの表 (D-39f ⑤) は course の行、付けない時は終わっていない行 → まだ始めていないコース。
 * 前に出した提出の記録は消さない (諦めた後の提出は受けない)。返りは start と同じ形 + ended
 */
export async function dailyGiveup(db: D1Database, b: Body, now: number): Promise<unknown> {
  const nick = await authNick(db, b.nickId, b.code);
  if (!nick) return { error: "nick" };
  const id = typeof b.id === "string" ? b.id : "";
  if (id !== idOf(dayNoOf(now))) return { error: "notToday" };
  const topic = await db.prepare("SELECT * FROM daily_topics WHERE id = ?").bind(id).first<TopicRow>();
  if (!topic) return { error: "notToday" };
  if (!(await twoOn(db))) {
    await db.batch([
      db.prepare("INSERT OR IGNORE INTO daily_tries (topic_id, nick_id, started_at, gave_up_at) VALUES (?, ?, ?, ?)").bind(id, nick.id, now, now),
      db.prepare("UPDATE daily_tries SET gave_up_at = ? WHERE topic_id = ? AND nick_id = ? AND gave_up_at IS NULL").bind(now, id, nick.id),
    ]);
    const t = (await rowsOf(db, id, nick.id))[0];
    return t ? tryOut(t, topic) : { error: "notStarted" };
  }
  const c = courseCol(giveUpCourse(await rowsOf(db, id, nick.id), wantOf(b.course), !!easyAimsOf(topic), now, true));
  await db.batch([
    db.prepare("INSERT OR IGNORE INTO daily_tries (topic_id, nick_id, course, started_at, gave_up_at) VALUES (?, ?, ?, ?, ?)").bind(id, nick.id, c, now, now),
    db.prepare("UPDATE daily_tries SET gave_up_at = ? WHERE topic_id = ? AND nick_id = ? AND course = ? AND gave_up_at IS NULL").bind(now, id, nick.id, c),
  ]);
  const t = (await rowsOf(db, id, nick.id)).find((r) => (r.course ?? "") === c);
  return t ? tryOut(t, topic, true) : { error: "notStarted" };
}

/** POST /daily/title: 持っている称号だけ選べる。null で「一番格上」に戻す (D-54) */
export async function dailyTitle(db: D1Database, b: Body): Promise<unknown> {
  const nick = await authNick(db, b.nickId, b.code);
  if (!nick) return { error: "nick" };
  const titleId = typeof b.titleId === "string" ? b.titleId : null;
  if (titleId && !(await db.prepare("SELECT 1 FROM daily_awards WHERE nick_id = ? AND title_id = ?").bind(nick.id, titleId).first())) return { ok: false };
  await db.prepare("UPDATE daily_nicks SET title_pick = ? WHERE id = ?").bind(titleId, nick.id).run();
  return { ok: true };
}

const SRC_MAX = 3000, READ_MAX = 6000;
/**
 * 投稿に添えられた元の形 (D-14c): 貼った文 (@ で始まる行 = トレードのささやきは落とし、上限で切る) と読んだ結果 (揃え直す前の段。中身は解かず、大きすぎれば捨てる) か、
 * エミュから来た印。形が違えば無し
 */
function srcOf(v: unknown): { from: "paste"; text: string; read?: unknown } | { from: "emu" } | null {
  const s = v as { from?: unknown; text?: unknown; read?: unknown } | null;
  if (!s || typeof s !== "object") return null;
  if (s.from === "emu") return { from: "emu" };
  if (s.from !== "paste" || typeof s.text !== "string") return null;
  const text = s.text.replace(/\r\n?/g, "\n").split("\n").filter((l) => !l.trimStart().startsWith("@")).join("\n").trim().slice(0, SRC_MAX);
  if (!text) return null;
  const read = s.read && typeof s.read === "object" && !Array.isArray(s.read) && JSON.stringify(s.read).length <= READ_MAX ? s.read : null;
  return read ? { from: "paste", text, read } : { from: "paste", text };
}

/**
 * 投稿に添えられた絵の元 (D-20c): 確かめの画面のカードの字。Discord の知らせの絵にだけ使う (確かめ・お題には使わない)。
 * 字は長さで切り、行は 12 行まで。名前か MOD の行が無ければ無し (知らせは字だけ)
 */
function cardOf(v: unknown): BoxCard | null {
  const c = v as { n?: unknown; a?: unknown; h?: unknown; r?: unknown; l?: unknown } | null;
  if (!c || typeof c !== "object") return null;
  const str = (x: unknown, n: number): string => (typeof x === "string" ? x : "").replace(/\s+/g, " ").trim().slice(0, n);
  const n = str(c.n, 60);
  const r = (Array.isArray(c.r) ? c.r : []).slice(0, 12).map((x) => {
    const o = (x ?? {}) as { s?: unknown; g?: unknown; t?: unknown; f?: unknown };
    return { s: o.s === "S" ? ("S" as const) : ("P" as const), g: str(o.g, 12), t: str(o.t, 120), ...(o.f ? { f: 1 as const } : {}) };
  }).filter((x) => x.t);
  if (!n || !r.length) return null;
  return { n, a: typeof c.a === "string" && /^[A-Za-z0-9_]{1,80}$/.test(c.a) ? c.a : null, h: (Array.isArray(c.h) ? c.h : []).slice(0, 8).map((x) => str(x, 60)).filter(Boolean), r, l: c.l === "en" ? "en" : "ja" };
}

/** POST /daily/box: 投稿は待ち (wait) で受け、機械の確かめ (D-20、エンジン) は 16:00 の台本が ok / no にする。名前を決めていなくても投稿できる */
export async function dailyBox(db: D1Database, b: Body, ip: string, now: number): Promise<{ error: string } | (BoxPost & { /** 投稿した人の名前 (Discord の通知だけに使う、画面には返さない。routes.ts が外す) */ by: string | null; /** 絵の元 (Discord の知らせの絵だけに使う、画面には返さない。routes.ts が外す) */ card: BoxCard | null })> {
  const nick = b.nickId ? await authNick(db, b.nickId, b.code) : null;
  const note = typeof b.note === "string" ? b.note.slice(0, NOTE_MAX) : "";
  const aims = Array.isArray(b.aims) ? b.aims : [];
  // 品質 (D-03d): 指輪・アミュレット・ジュエルのカタリストの品質と種類。形が違えば無し (今までどおり)
  const quality = cleanQuality(b.quality);
  const core = { base: b.base, baseJa: b.baseJa, ilvl: b.ilvl, aims, ...(quality ? { quality } : {}) };
  if (typeof b.base !== "string" || !b.base || !Number.isInteger(b.ilvl) || !aims.length) return { error: "item" };
  if (JSON.stringify(core).length > ITEM_MAX) return { error: "large" };
  // 貼った元の文と読んだ結果かエミュから来た印 (D-14c)・絵の元 (D-20c)。品の欄の中に足して残すだけで、確かめ・お題には使わない。上限は品の上限と別に切る
  const src = srcOf(b.src), card = cardOf(b.card);
  const item = JSON.stringify({ ...core, ...(src ? { src } : {}), ...(card ? { card } : {}) });
  const ih = await ipHash(ip);
  const n = await db.prepare("SELECT count(*) AS n FROM daily_box WHERE ip_hash = ? AND created > ?").bind(ih, now - 3600_000).first<{ n: number }>();
  if ((n?.n ?? 0) >= BOX_PER_HOUR) return { error: "busy" };
  // 悪口は受けた時に落とす (エンジンが要らない所だけ先に)
  const bad = hasBadWord(note) || (nick ? hasBadWord(nick.name) : false);
  const id = `p${now.toString(36)}${crypto.randomUUID().slice(0, 4)}`;
  await db.prepare("INSERT INTO daily_box (id, created, ip_hash, nick_id, note, item, status, why) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").bind(id, now, ih, nick?.id ?? null, note, item, bad ? "no" : "wait", bad ? "bad-word" : null).run();
  return { id, at: now, note, base: b.base, baseJa: b.baseJa, ilvl: b.ilvl, aims, status: bad ? "no" : "wait", ...(bad ? { why: "bad-word" } : {}), by: nick?.name ?? null, card };
}

/** 自分の投稿の状態 (GET /daily/box.json?ids=、このブラウザが覚えた id だけ。D-15) */
export async function dailyBoxStatus(db: D1Database, ids: string[]): Promise<unknown> {
  const list = ids.filter((x) => /^p[0-9a-z-]{4,24}$/.test(x)).slice(0, 50);
  if (!list.length) return { box: [] };
  const { results } = await db.prepare(`SELECT id, status, why FROM daily_box WHERE id IN (${list.map(() => "?").join(",")})`).bind(...list).all();
  return { box: results };
}

/**
 * GET /daily/recipe.json?id=&name=: 順位の行のレシピ (D-50b、オーナー 11-05「ランキングーはレシピ見れるようにできるよね」)。
 * 締めた日と今日 (今日は見る前に画面が「見たら諦めた扱い」の窓を出す、D-50c)。順位と同じ条件 = 順位に載る行 (0% も載せる日は 0% の提出も、D-35g)・検算で外れていない行だけ
 */
export async function dailyRecipe(db: D1Database, id: string, name: string, now: number, course: Course | null = null): Promise<{ recipe: string | null; cost?: number; rate?: number } | { error: string }> {
  const no = noOfId(id);
  if (no == null || !name || name.length > 40) return { error: "id" };
  // 今日のお題も返す (D-50c、カンニングの窓は画面が出す)。来ていない日は無い
  if (no > dayNoOf(now)) return { error: "open" };
  const r = await db
    .prepare(`SELECT t.recipe, t.cost, t.rate FROM daily_tries t JOIN daily_nicks n ON n.id = t.nick_id WHERE t.topic_id = ? AND n.name = ? AND ${rankWhereSql(id)}${course && (await easyCols(db)) ? courseSql(course) : ""}`)
    .bind(id, name)
    .first<{ recipe: string | null; cost: number | null; rate: number | null }>();
  // 提出の数 (順位と同じ) も返す = 組み上がった木の写しで開いた時に出す (D-50h)
  return r?.recipe ? { recipe: r.recipe, ...(r.cost != null ? { cost: r.cost } : {}), ...(r.rate != null ? { rate: r.rate } : {}) } : { recipe: null };
}

/** その日の始まり (16:00) より前の投稿だけ候補 (D-84)。台本が使う */
export const boxCutoff = (no: number): number => startAt(no);
export { weekOf };
