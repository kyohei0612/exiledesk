/**
 * 来週の予定を前もって組む (設計図 D-80e、12-16 mondayplan1216)。daily-roll.mjs --d1 の日課から呼ぶ。
 * 組む日 (16:00 に始まる日) が金・土・日の回は、その日の分を書いた後に、来週 (次の月曜〜) の予定がまだ無ければ組んで本番の D1 に書く。
 * 月曜 9:00〜16:00 に家の PC が点かなくても、Worker の控え (settleFromPlan、D-59) が印のある予定 (D-80f) から月曜のお題を出せる。
 * 組み方は月曜 9:00 の回と同じ関数 (_daily-roll-entry.ts の roll の ① と、明日から先の確かめ planFix)。書くのは week と planFix だけ。
 * 種類の数え (D-05b) は、出たお題に今週のまだお題の出ていない日の予定を足す (月曜の回で組むのと同じ数えに近づける)。
 * 月曜の回は予定があれば ① を飛ばし、いつもどおり月曜の日を D-82・D-05b で整える。落ちても日課は止めない (呼ぶ側が受ける)。
 */
const DAYMS = 86400e3;
const nameOfNo = (n) => new Date(n * DAYMS).toISOString().slice(0, 10);
const noOfName = (s) => Math.round(Date.parse(`${s}T00:00:00Z`) / DAYMS);
/** 月 = 0 … 日 = 6 (server/live/src/daily/time.ts の weekdayOf と同じ) */
const weekdayOf = (no) => (new Date(no * DAYMS).getUTCDay() + 6) % 7;
/** 前もって組む回 = 組む日が金 (4)・土・日。3 回の機会のうち 1 回回れば月曜に間に合う */
export const AHEAD_FROM = 4;

/**
 * @param {{ R: any, M: any, db: any, data: any, ver: string, now: number, target: string, dry: boolean }} o
 * @returns {Promise<string[]>} 記録の行
 */
export async function nextWeekPlan({ R, M, db, data, ver, now, target, dry }) {
  const no = noOfName(target), wd = weekdayOf(no);
  if (wd < AHEAD_FROM) return [];
  const thisMonday = no - wd, monday = nameOfNo(thisMonday + 7);
  const lin = await R.rollJson(db, now, monday);
  if (lin.plan.length) return [`来週の予定 (${monday}〜): もうある`];
  // 今週のまだお題の出ていない日 (組む日から。--dry ではその日のお題もまだ無い) は、予定の種類を出た物として数える (D-05b)。品の中身は使わないので狙いは空
  const { results: rest } = await db
    .prepare("SELECT day, slot, item_class, base FROM daily_plan WHERE day >= ? AND day < ? ORDER BY day")
    .bind(target, monday)
    .all();
  const have = new Set(lin.topics.map((t) => t.day));
  const guess = (rest ?? []).filter((p) => !have.has(p.day)).map((p) => ({ id: `d${p.day}`, day: p.day, slot: p.slot, item_class: p.item_class, base: p.base, box_id: null, sample_id: null, seed: null, prices: null, ilvl: null, aims: null, type_snap: null }));
  lin.topics = [...lin.topics, ...guess].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
  // 締め・投稿の確かめ・お題は月曜の回の物なので捨てる (挑戦も空にして、締めを組ませない)
  lin.tries = [];
  const { body, log } = M.roll(data, lin, ver, false);
  const out = { ...(body.week ? { week: body.week } : {}), ...(body.planFix ? { planFix: body.planFix } : {}) };
  const lines = log.filter((l) => /^(型|予定|お題に使える人)/.test(l)).map((l) => `来週 ${l}`);
  if (!out.week) return [...lines, `来週の予定 (${monday}〜): 組めなかった`];
  const marks = out.week.plan.filter((p) => p.checked).length;
  const fixed = new Set((out.planFix ?? []).filter((p) => p.checked).map((p) => p.day));
  const checked = new Set([...out.week.plan.filter((p) => p.checked).map((p) => p.day), ...fixed]).size;
  lines.push(`来週の予定 (${monday}〜): ${out.week.plan.length} 日を組んだ・印 ${checked}/7 (組んだ時 ${marks}、直して ${fixed.size})${dry ? " (書かない)" : ""}`);
  if (!dry) lines.push(`来週の予定 (d1): ${JSON.stringify(await R.rollPost(db, out, null))}`);
  return lines;
}
