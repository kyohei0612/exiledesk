/**
 * _daily-roll-entry.ts — daily-roll.mjs が束ねる入口 (2026-11-05、設計図 D-59)。16:00 の切り替えで組む物を、画面と同じエンジン・同じ関数で組む
 * (型 → 予定は daily-gen.ts、投稿の確かめは daily-check.ts の boxCheck、称号は daily-titles.ts。写さない)。
 * roll() は純粋な関数: GET /daily/roll.json の中身を受け、POST /daily/topic に送る物を返す。読み書きは daily-roll.mjs
 */
import type { PatchData } from "../src/services/craft-stage/engine";
import { freshItem, maxQualityOf } from "../src/services/craft-stage/engine";
import { modListFor } from "../src/services/craft-stage/mod-list";
import { parseItemText } from "../src/services/simulator/paste/item-text";
import { htcBaseInfo } from "../src/services/htc/patch";
import { jaTypeName } from "../src/i18n/item-names-ja";
import { blockedKinds, classOfBase, devSamples, kindOk, essenceSwap, floorAims,nextFullSample, planWeek, slotOfClass, topicOfPlan, TOPIC_ILVL, type DailySample, type GenAim } from "../src/views/daily/daily-gen";
import { eleAnyAims } from "../src/views/daily/daily-ele";
import { boxCheck, boxModsOk, fullMods } from "../src/views/daily/daily-check";
import { awardsOf, type Award, type DayResult } from "../src/views/daily/daily-titles";
import { perBoxOn, runCost, topicPrice } from "../src/views/daily/daily-cost";
import { byScore, rankCmp, squaredDay } from "../src/views/daily/daily-score";
import { cleanQuality, qualityOfSnap, qualityOn, topicQuality, type TopicQuality } from "../src/views/daily/daily-quality";
import { topicCard } from "../src/views/daily/daily-topic-card";
import { easyAims } from "../src/views/daily/daily-gen";
import { seedOfDay } from "../server/live/src/daily/time";
/** お題の知らせの絵の元 (D-85b)。手元の確かめが同じ関数で作れるよう出す */
export { topicCard };
export { loadPatchSync } from "./_htc-bridge-entry";
/** 管理画面で予定の 1 行を直す前の検査 (D-80g)。管理画面のサーバーがこの束から呼ぶ */
export { planCheck } from "../src/views/daily/daily-plan-check";
/** 段の字を品とアイテムレベルから引く・既定の段 (D-04) を引いて上書きの印 tierPin を決める (直す口の --tune、_daily-tune.mjs) */
export { aimTextsOf, floorAims } from "../src/views/daily/daily-gen";
import { planCheck } from "../src/views/daily/daily-plan-check";

const DAY = 86400e3, JST = 9 * 3600e3, H16 = 16 * 3600e3;
/** 順位に載る完成率の下限 (%、D-02)。11-09 から 1 人でも完成すれば載る (100 人回しなので 1%、前は 90) */
const SOLVE_RATE = 1;
/** D-05 の部位の表・D-04 の段の決まりの版 (変えたら上げる)。11-10 に D-04 を全部 T3 以上に、予定の確かめの印 (D-80f) もこの版 */
// 11-11: スキルレベル T1・完全なエッセンス 1 つ (D-04b) を足した版。前は "D04T3-D05-2026-11-10"
// 11-12: 段の下限を T3 → T2 (D-04、11-12 のお題から)。前は "D04T3L1-D04bE-D05-2026-11-11"
// 11-13: 段の下限を T2 → T3 に戻す (D-04、11-13 のお題から)。前は "D04T2L1-D04bE-D05-2026-11-12"
// 11-13 (2 回目): 段の下限を T3 → T2 に (D-04、11-13 のお題から、オーナー 11-13「t2でいっちゃうか」)。前は "D04T3L1-D04bE-D05-2026-11-13"
// 11-25: 段の下限を T2 → T1 に (D-04、11-26 のお題から、オーナー 11-25「ティア１にしてくれクラフト箱と忍者産の奴難易度上げよ」)。前は "D04T2L1-D04bE-D05-2026-11-13b"
// 11-27: 段の下限を T1 → T2 に (D-04、11-28 のお題から、オーナー 11-27「デイリーのお題今日からティア２にしといてくれハードモードのお題」)。前は "D04T1-D04bE-D05-2026-11-25"
// 12-06: 段の下限を T2 → T3 に (D-04、12-07 のお題から、オーナー 12-06「例のT1特例以外基本のティアをT3以上に設定してくれ」)。前は "D04T2R-D04bE-D05-2026-11-28"
export const RULES_VER = "D04T3R-D04bE-D05-2026-12-07";

const noOf = (day: string): number => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY);
const nameOf = (no: number): string => new Date(no * DAY).toISOString().slice(0, 10);
const weekdayOf = (no: number): number => (new Date(no * DAY).getUTCDay() + 6) % 7;
const startAt = (no: number): number => no * DAY + H16 - JST;
/** その日の挑戦が全部終わる時刻 = 次の日の 16:00 の 9 分 30 秒前 (14:50 のスタート + 1 時間 + 30 秒) */
const allDoneAt = (no: number): number => startAt(no + 1) - 9.5 * 60e3;

type FetchItem = { slot: string; base: string; ilvl: number | null; quality: number | null; quality_kind: string | null; mods: string; fractured: string | null; desecrated: string | null; corrupted: number; sanctified?: number | null; who: string };
type TopicRow = { id: string; day: string; slot: number; item_class: string | null; base: string; box_id: string | null; sample_id: string | null; seed?: number; prices?: string | null; ilvl?: number; aims?: string; /** お題の写し (品質 D-03d を {quality} で持つ) */ type_snap?: string | null };
type BoxRow = { id: string; created: number; note: string; item: string; status: string; nick: string | null };
type TryRow = { nick_id: string; name: string; started_at: number; submitted_at: number | null; cost: number | null; rate: number | null; recipe: string | null; checked: number | null; /** コース (D-39、列 0022 のある D1 だけ。easy = 初心者) */ course?: string | null };
type ResultRow = { day: string; nick_id: string; place: number | null; cost: number; rate: number; used_ms: number; solved_n: number; entered_n: number; slot: number; base: string };
type AwardRow = { nick_id: string; title_id: string; title_ver: number; first_day: string; ja: string; en: string; rank: number; retired: number };
/** checked = 台本の確かめの印 (D-80f)。表に列がある D1 の行だけがこの鍵を持つ (無い D1 では鍵ごと無い) */
/** quality・pinned = 管理画面で直した日の品質と印 (D-80g、migrations/0026。列の無い D1 では来ない) */
type PlanRow = { day: string; base: string; slot: number; sample_id: string | null; ilvl: number | null; aims: string | null; checked?: string | null; quality?: string | null; pinned?: number | null };
export type RollInput = {
  now: number; target: string; week: string; closing: string; closed: boolean;
  job: { state: string } | null; items: FetchItem[]; samples: Array<{ id: string; base: string; mods: string; n: number }>; prevSamples: Array<{ id: string; base: string; mods: string; n: number }>;
  plan: PlanRow[]; topics: TopicRow[]; box: BoxRow[]; tries: TryRow[]; results: ResultRow[]; awards: AwardRow[];
  /** 予定の表に確かめの印の列がある (D-80f)。その週の予定が無い日曜の組み立てでも分かる。古い材料には無い */
  planMarks?: boolean;
  /** 初心者コースの列 (D-39、migrations/0022) がある。無い D1 には初心者の狙いを送らない (古い材料には無い) */
  easyCols?: boolean;
};

// --- 型 (D-80c): 取った品の英語の文 → エンジンの行の名前と段 ---

/** poe.ninja の文の印 `[EnergyShield|Energy Shield]` → `Energy Shield` */
const plain = (s: string): string => s.replace(/\[([^\]|]*)\|([^\]]*)\]/g, "$2").replace(/\[([^\]]*)\]/g, "$1");

/** 1 品を DailySample の mods に。読めない行が 1 つでもあれば null (1 人分をそのまま使うので欠けた並びは作らない、D-06) */
export function sampleModsOf(data: PatchData, it: FetchItem): DailySample["mods"] | null {
  return sampleReadOf(data, it)?.mods ?? null;
}
/** 1 品を読んだ MOD と、カタリストの品質 (種類の読める物だけ = 指輪・アミュレット・ジュエル。D-03d) */
function sampleReadOf(data: PatchData, it: FetchItem): { mods: DailySample["mods"]; quality: TopicQuality | null } | null {
  const lines = [
    ...(JSON.parse(it.mods) as string[]).map(plain),
    ...(it.fractured ? (JSON.parse(it.fractured) as string[]).map((s) => `${plain(s)} (fractured)`) : []),
    ...(it.desecrated ? (JSON.parse(it.desecrated) as string[]).map((s) => `${plain(s)} (desecrated)`) : []),
  ];
  if (!lines.length) return null;
  const q = it.quality && it.quality_kind ? [`${plain(it.quality_kind)}: +${it.quality}% (augmented)`, "--------"] : [];
  // 取った mods は明示だけ。印の無い文だと読みはベースの暗黙と同じ文の行 (サファイアの指輪の冷気耐性など) とその前を暗黙側に寄せるので、
  // ベースの暗黙を (implicit) 付きで先に置き、印のある形として読ませる (11-05、取得の 3 件が MOD 0 で落ちていた)
  const imp = (htcBaseInfo()[it.base]?.implicits ?? []).flatMap((im) => im.en.split("\n").map((l) => `${l} (implicit)`)); // 不在のアミュレットは 2 行で 1 つ
  const text = ["Item Class: Unknown", "Rarity: Rare", "Daily Sample", it.base, "--------", ...q, `Item Level: ${it.ilvl ?? TOPIC_ILVL}`, "--------", ...(imp.length ? [...imp, "--------"] : []), ...lines, ...(it.corrupted ? ["--------", "Corrupted"] : []), ...(it.sanctified ? ["--------", "Sanctified"] : [])].join("\n"); // 聖別の印で読みが値を ×0.78〜1.22 の幅で段に当てる (S-08f・D-80d)
  let r;
  try {
    r = parseItemText(data, text);
  } catch {
    return null;
  }
  if (!r.base || r.base.en !== it.base || r.skipped.some((s) => s.code !== "pseudoTotal" && s.code !== "hybridPart")) return null;
  let rows;
  try {
    rows = modListFor(data, freshItem(data, it.base, it.ilvl ?? TOPIC_ILVL));
  } catch {
    return null;
  }
  const out: DailySample["mods"] = [];
  for (const m of r.mods) {
    if (!m.modId || !m.tier) return null;
    const row = rows.find((x) => x.id === m.modId || x.tiers.some((t) => t.modId === m.modId));
    if (!row) return null;
    // まとめた行 (麻痺のスタッフの全てのスペルと全ての雷スペル) は読んだ modId も残す。行の名前だけだとお題が行の id の MOD に替わった (11-29、D-04)
    out.push({ name: row.id.slice(row.id.indexOf("/") + 1), tier: Number(m.tier.label.slice(1)) || 1, ...(m.modId !== row.id ? { modId: m.modId } : {}) });
  }
  return out.length ? { mods: out, quality: r.quality?.tag ? cleanQuality(r.quality) : null } : null;
}

const hashOf = (s: string): string => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
};

/** 取り直し (D-80f、daily-fetch-home.mjs --more。12-16 にやめて今は呼ばれない) の品 → 週の型の行 (rollPost の week と同じ形 = 部位の札つき)。予定は組み直さない (毎日の台本の toFull が拾う) */
export function sampleRowsOf(data: PatchData, items: FetchItem[]): Array<DailySample & { itemClass: string | null }> {
  return samplesOf(data, items).samples.map((s) => ({ ...s, itemClass: classOfBase(s.base) }));
}

/** 週の取得の品 → 型 (同じベース・同じ並びは n で数える、同じアカウントは 1 人に) */
export function samplesOf(data: PatchData, items: FetchItem[]): { samples: DailySample[]; read: number; skipped: number; quality: Map<string, TopicQuality> } {
  const by = new Map<string, { s: DailySample; who: Set<string>; qs: TopicQuality[] }>();
  let read = 0, skipped = 0;
  for (const it of items) {
    const got = sampleReadOf(data, it);
    if (!got) { skipped++; continue; }
    const mods = got.mods;
    read++;
    const key = `${it.base}|${mods.map((m) => `${m.name}:${m.tier}${m.modId ? `:${m.modId}` : ""}`).join(",")}`;
    const e = by.get(key) ?? { s: { id: `s-${hashOf(key)}`, base: it.base, mods, n: 0 }, who: new Set<string>(), qs: [] };
    if (!e.who.has(it.who) && got.quality) e.qs.push(got.quality);
    e.who.add(it.who);
    e.s.n = e.who.size;
    by.set(key, e);
  }
  // 型の品質 (D-03d) = 同じ型の人の中で一番多い種類と % (同じ数なら高い %)。品質の無い人の方が多ければ品質なし
  const quality = new Map<string, TopicQuality>();
  for (const e of by.values()) {
    const count = new Map<string, { q: TopicQuality; n: number }>();
    for (const q of e.qs) { const k = `${q.tag}:${q.value}`; const c = count.get(k) ?? { q, n: 0 }; c.n++; count.set(k, c); }
    const top = [...count.values()].sort((a, b) => b.n - a.n || b.q.value - a.q.value)[0];
    if (top && top.n * 2 >= e.s.n) quality.set(e.s.id, top.q);
  }
  return { samples: [...by.values()].map((e) => e.s), read, skipped, quality };
}

// --- 締め (D-59 ①・D-50・D-100・D-101) ---

/** 検算 (D-58)。1 = 合った、-1 = 合わない (順位から外す)、null = 見ない */
export type Verify = (t: TryRow) => number | null;
/** 検算するのは順位の上位だけ (D-58) */
const VERIFY_TOP = 10;

/**
 * お題の種と 16:00 の相場の写し (daily_topics.prices = /boot.json の market と同じ JSON) で、提出の木を daily-cost.ts の runCost で回し直す。
 * 費用 (0.1 神) と完成率が提出と同じなら 1。木が読めない・ベースやフラクチャーが違う時も -1。
 * 値段の引き方は挑戦の画面と同じ topicPrice (daily-cost.ts)。11-10 から画面もお題の種・値段で回す。予定のタスクの締めに --verify を付けるのは、その形が本番に出た後に始まった日から
 */
export function makeVerify(data: PatchData, topic: { base: string; ilvl: number; aims: GenAim[]; seed: number; prices: string | null; perBox?: boolean | "field" | "align"; day?: string; quality?: TopicQuality | null; fromBox?: boolean }): Verify {
  const price = topicPrice(data, topic);
  if (!price) return () => null;
  return (t) => {
    if (!t.recipe || t.cost == null) return -1;
    let r: { cost: number; rate: number } | null = null;
    try {
      r = runCost(data, topic, t.recipe, price);
    } catch {
      r = null;
    }
    return r && Math.abs(r.cost - t.cost) < 0.05 && r.rate === Math.round(t.rate ?? -1) ? 1 : -1;
  };
}

function closeDay(inp: RollInput, verify: Verify): Record<string, unknown> | null {
  if (inp.closed || inp.now < allDoneAt(noOf(inp.closing))) return null;
  const topic = inp.topics.find((t) => t.day === inp.closing);
  if (!topic) return null;
  // 並べは費用の安い順 (D-02b の日からはスコアの小さい順、同じなら使った時間の短い人、daily-score.ts の 1 か所)。それも同じなら先に出した人
  const score = byScore(inp.closing);
  const row = (t: TryRow): { cost: number; rate: number; ms: number; at: number } => ({ cost: t.cost!, rate: t.rate ?? 0, ms: (t.submitted_at ?? 0) - t.started_at, at: t.submitted_at ?? 0 });
  const byCost = (a: { t: TryRow }, b: { t: TryRow }): number => rankCmp(row(a.t), row(b.t), score, squaredDay(inp.closing));
  // 上位 VERIFY_TOP 人 (解決・並べの順) だけ回し直す。外れた人が出たら次の人を繰り上げて見る
  const order = inp.tries.map((t, i) => ({ t, i })).filter(({ t }) => t.cost != null && (t.rate ?? 0) >= SOLVE_RATE).sort(byCost);
  const checked = inp.tries.map((t) => ({ nickId: t.nick_id, checked: t.checked }));
  let passed = 0;
  for (const { t, i } of order) {
    if (passed >= VERIFY_TOP) break;
    if (checked[i]!.checked == null) checked[i]!.checked = verify(t);
    if ((checked[i]!.checked ?? 1) >= 0) passed++;
  }
  const ok = (i: number) => (checked[i]!.checked ?? 0) >= 0;
  const solved = inp.tries.map((t, i) => ({ t, i })).filter(({ t, i }) => t.cost != null && (t.rate ?? 0) >= SOLVE_RATE && ok(i)).sort(byCost);
  const place = new Map(solved.map(({ t }, k) => [t.nick_id, k + 1]));
  const results = inp.tries.map((t, i) => ({
    nickId: t.nick_id, place: place.get(t.nick_id) ?? null, cost: t.cost, rate: t.rate, usedMs: t.submitted_at ? t.submitted_at - t.started_at : null,
    solvedN: solved.length, enteredN: inp.tries.length, slot: topic.slot, itemClass: topic.item_class, base: topic.base, checked: checked[i]!.checked, engineVer: null, facts: { facts_v: 0 },
  }));
  // 称号は全部の日から計算し直す (D-101)。nick は nick_id で見る (名前は変わらないが記録は id で持つ、D-52)
  const all: DayResult[] = [
    ...inp.results.filter((r) => r.day !== inp.closing).map((r) => ({ day: r.day, nick: r.nick_id, place: r.place, cost: r.cost, rate: r.rate, ms: r.used_ms, solvedN: r.solved_n, enteredN: r.entered_n, slot: r.slot, base: r.base })),
    ...results.map((r) => ({ day: inp.closing, nick: r.nickId, place: r.place, cost: r.cost ?? 0, rate: r.rate ?? 0, ms: r.usedMs ?? 0, solvedN: r.solvedN, enteredN: r.enteredN, slot: r.slot, base: r.base })),
  ];
  const prior = new Map<string, Award[]>();
  for (const a of inp.awards) (prior.get(a.nick_id) ?? prior.set(a.nick_id, []).get(a.nick_id)!).push({ id: a.title_id, ja: a.ja, en: a.en, rank: a.rank, ver: a.title_ver, firstDay: a.first_day, ...(a.retired ? { retired: true as const } : {}) });
  const nicks = new Set([...all.map((r) => r.nick), ...prior.keys()]);
  const awards = [...nicks].flatMap((n) => awardsOf(n, all, prior.get(n) ?? []).map((a) => ({ nickId: n, id: a.id, ver: a.ver, firstDay: a.firstDay, count: null, retired: !!a.retired, ja: a.ja, en: a.en, rank: a.rank })));
  return { day: inp.closing, results, checked: checked.filter((c) => c.checked != null), awards };
}

// --- 全体 ---

export type RollOut = { body: Record<string, unknown>; log: string[] };

/**
 * 箱からお題の投稿を 1 つ選ぶ (D-84 ①②)。① その日の予定のベースの投稿 ② 無ければ箱の全部。
 * ①② とも候補の中からお題の日の種 (seedOfDay = お題の種と同じ式) で抽選する = 同じ日・同じ候補なら直す口 (--redo) でも同じ投稿、日が替われば別の目 (D-84b、オーナー 11-28「クラフト箱は本当にランダム？提出順になってる気がするが」)
 */
export function pickBox<T extends { b: { item: string } }>(box: readonly T[], base: string | null, day: string): T | null {
  const same = base ? box.filter((x) => (JSON.parse(x.b.item) as { base: string }).base === base) : [];
  // 候補は id の順に並べてから引く (箱の並びは直す口で戻した投稿が前に来るなどで替わるので、並びに引きの目を左右させない)
  const from = [...(same.length ? same : box)].sort((x, y) => ((x.b as { id?: string }).id ?? "").localeCompare((y.b as { id?: string }).id ?? ""));
  // 日の種は似た字の日どうしで下の桁が偏るので、かき混ぜてから割る (murmur3 の仕上げ)
  let h = seedOfDay(`box:${day}`);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h = (h ^ (h >>> 16)) >>> 0;
  return from.length ? from[h % from.length]! : null;
}

export function roll(data: PatchData, inp: RollInput, engineVer: string, verifyOn = false): RollOut {
  const log: string[] = [];
  const body: Record<string, unknown> = {};
  /** 初心者の狙いを足す (D-39b)。列のある D1 だけ・初心者を出せないお題は足さない。種はその日の種 (お題と同じ) */
  const withEasy = <T extends { day: string; base: string; ilvl: number; aims: GenAim[] | null }>(p: T): T & { aimsEasy?: GenAim[] } => {
    const e = inp.easyCols && p.aims ? easyAims(data, p.base, p.ilvl, p.aims, seedOfDay(p.day), p.day) : null;
    return e ? { ...p, aimsEasy: e } : p;
  };
  const no = noOf(inp.target), monday = no - weekdayOf(no);
  const historyBefore = (d: number) => inp.topics.filter((t) => noOf(t.day) < d).map((t) => ({ slot: t.slot, cls: t.item_class ?? classOfBase(t.base) ?? "", base: t.base }));

  // ① 週の予定 (D-06・D-80b ④): その週の予定がまだ無ければ、取れた型 (足りなければ + 前の週、1 つも無ければ手の辞書) から月〜日を組む
  // pinned = 管理画面で直した日 (D-80g)。見本への差し替え・種類の入れ替え・箱の抽選をせず、同じ検査 (planCheck) だけ通す。品質はその行の物
  const qOf = (s: string | null | undefined): TopicQuality | null => { try { return s ? cleanQuality(JSON.parse(s)) : null; } catch { return null; } };
  let plan: Array<{ day: string; base: string; aims: GenAim[] | null; ilvl: number; slot: number; sampleId: string | null; pinned?: true; quality?: TopicQuality | null }> = inp.plan.map((p) => ({ day: p.day, base: p.base, aims: p.aims ? (JSON.parse(p.aims) as GenAim[]) : null, ilvl: p.ilvl ?? TOPIC_ILVL, slot: p.slot, sampleId: p.sample_id, ...(p.pinned ? { pinned: true as const, quality: qOf(p.quality) } : {}) }));
  // 表に確かめの印の列があるか (D-80f)。列の無い D1 では印を送らない (書くと全部が落ちる)
  const marking = !!inp.planMarks || inp.plan.some((p) => "checked" in p);
  // その回で組んだ週の予定に付けた印 (日曜の組み立て、11-11)。後の「明日から先」の確かめで二重に直さない
  const builtMarks = new Map<string, string>();
  if (!plan.length) {
    const fresh = samplesOf(data, inp.items);
    const prev = inp.prevSamples.map((s) => ({ id: s.id, base: s.base, mods: JSON.parse(s.mods), n: s.n }) as DailySample);
    let samples = fresh.samples, dev = false;
    if (inp.job?.state !== "done") samples = [...samples, ...prev.filter((p) => !samples.some((s) => s.id === p.id))];
    if (!samples.length) { samples = devSamples(data); dev = true; }
    log.push(`型: 取得 ${inp.job?.state ?? "無し"}・品 ${inp.items.length} (読めた ${fresh.read}・外した ${fresh.skipped}) → 型 ${samples.length}${dev ? " (手の辞書の見本)" : inp.job?.state !== "done" ? ` (前の週 ${prev.length} を足した)` : ""}`);
    const days = Array.from({ length: 7 }, (_, i) => nameOf(monday + i));
    const pw = planWeek(data, days, samples, historyBefore(monday), dev);
    // 曜日の部位の型が 1 つも無い日は空のままにせず、その日だけ前の週 → 手の辞書の見本から部位を問わず引く (毎日 1 個出す D-01 が先)
    if (pw.some((p) => !p)) {
      const spare = [...prev, ...devSamples(data)].filter((p) => !samples.some((s) => s.id === p.id));
      const picked = pw.flatMap((p) => (p ? [{ slot: p.slot, cls: classOfBase(p.base) ?? "", base: p.base }] : []));
      const alt = planWeek(data, days, spare, [...historyBefore(monday), ...picked], true);
      pw.forEach((p, i) => {
        if (!p && alt[i]) {
          pw[i] = alt[i];
          samples = [...samples, ...spare.filter((s) => s.id === alt[i]!.sampleId && !samples.some((x) => x.id === s.id))];
        }
      });
      log.push(`型の無い曜日を前の週・見本で埋めた: ${pw.filter(Boolean).length}/7`);
    }
    const rows = pw.map((p) => {
      if (!p) return null;
      const g = topicOfPlan(data, p, samples);
      const base = g?.base ?? p.base; // planWeek はフル MOD の人だけ選ぶので、ふつうは予定のまま
      const aims = g?.aims ?? null;
      // 日曜に組んだ時点でフル MOD (段は D-04、generateTopic が付ける) に届いた日に印 (D-80f、オーナー 11-11「おけ」)。台本が回らない日もサーバーが予定どおり出せる
      const checked = marking && aims && fullMods(data, base, aims) ? RULES_VER : null;
      if (checked) builtMarks.set(p.day, checked);
      return { day: p.day, slot: p.slot, itemClass: classOfBase(base), base, baseJa: jaTypeName(base), sampleId: g?.sampleId ?? p.sampleId, ilvl: g?.ilvl ?? TOPIC_ILVL, aims, ...(checked ? { checked } : {}) };
    });
    body.week = { week: inp.week, samples: samples.map((s) => ({ ...s, itemClass: classOfBase(s.base) })), plan: rows.filter(Boolean).map((p) => (p!.aims ? withEasy({ ...p!, aims: eleAnyAims(data, p!.aims) }) : p)) }; // 火・冷気・雷は「いずれか」で持つ (D-06e。書く所だけで置き換え、比べ・差し替えの中は元の狙いのまま)
    log.push(`予定: ${rows.map((r, i) => `${"月火水木金土日"[i]} ${r ? r.base : "—"}`).join("・")}`);
    plan = rows.flatMap((r) => (r ? [{ day: r.day, base: r.base, aims: r.aims, ilvl: r.ilvl, slot: r.slot, sampleId: r.sampleId }] : []));
  }

  // ② 投稿の機械の確かめ (D-20): 段の下限を D-04 に上げてから、エンジンで作れるか・悪口
  // 通った投稿 (ok) も毎回段を D-04 に揃え直す (前の決まりで通った物が T2 のままお題に出ないように、11-10)。箱の行は書き換えず、お題に使う段だけ
  const checkedBox = inp.box.map((b) => {
    const it = JSON.parse(b.item) as { base: string; ilvl: number; aims: GenAim[] };
    const aims = floorAims(data, it.base, it.ilvl, it.aims);
    if (b.status !== "wait") return { b, status: b.status, aims };
    const why = boxCheck(data, { base: it.base, ilvl: it.ilvl, aims, note: b.note ?? "" }, b.nick ?? "");
    return { b, status: why ? "no" : "ok", why, aims };
  });
  const newly = checkedBox.filter((x) => x.b.status === "wait");
  if (newly.length) {
    body.box = newly.map((x) => ({ id: x.b.id, status: x.status, why: x.why ?? null, aims: x.aims }));
    log.push(`投稿の確かめ: ${newly.length} 件 (通った ${newly.filter((x) => x.status === "ok").length})`);
    // 落とした投稿は 1 件ずつ訳も日報に (D-20「落とした物は … 日報に「落とした」と訳を載せる」。訳は daily_box.why と同じ字 = boxCheck の返り)
    for (const x of newly) if (x.status === "no") log.push(`落とした: ${x.b.id} ${(JSON.parse(x.b.item) as { base: string }).base} — 訳 ${x.why}`);
  }

  // ③ 前の日を締める (D-59 ①)
  const ct = inp.topics.find((t) => t.day === inp.closing);
  const verify: Verify = verifyOn && ct?.aims ? makeVerify(data, { fromBox: !!ct.box_id, base: ct.base, ilvl: ct.ilvl ?? TOPIC_ILVL, aims: JSON.parse(ct.aims) as GenAim[], seed: ct.seed ?? 1, prices: ct.prices ?? null, perBox: perBoxOn(ct.day), day: ct.day, quality: qualityOfSnap(ct.type_snap) }) : () => null; // quality = お題の品質 (D-03d、無ければ品質を見ない) // day = 日の門 (新しい完成の物差しが効く日か、daily-cost.ts の NEW_JUDGE_FROM)
  const close = closeDay({ ...inp, tries: inp.tries.filter((t) => t.course !== "easy") }, verify);
  if (close) {
    body.close = close;
    log.push(`締め ${inp.closing}: 挑戦 ${inp.tries.length}・解決 ${(close.results as Array<{ place: number | null }>).filter((r) => r.place).length}`);
  }

  // 予定の 1 人分がフル MOD に届かなければ、同じ部位の次の 1 人へ (D-82、オーナー 11-09「フルMODだけにして」。判定を足す前に組んだ週の予定もここで差し替わる)
  type PlanDay = (typeof plan)[number];
  const weekSamples = [...inp.samples, ...inp.prevSamples].map((x) => ({ id: x.id, base: x.base, mods: JSON.parse(x.mods), n: x.n }) as DailySample);
  const toFull = (day: PlanDay): PlanDay => {
    // 段は D-04 (全部 T3、12-07 のお題から。11-28〜12-06 は T2、11-26・11-27 は T1、11-13〜11-25 は T2 以上、11-10〜11-12 は T3 以上)。前の決まりで組んだ予定の段もここで揃える (変わった時だけ新しい物 = planFix で書き戻す)
    if (day.aims && fullMods(data, day.base, day.aims)) {
      // 完全なエッセンスを 1 つ (D-04b、11-11)。もう入っていればそのまま
      const fl = essenceSwap(data, day.base, day.ilvl ?? TOPIC_ILVL, floorAims(data, day.base, day.ilvl ?? TOPIC_ILVL, day.aims), weekSamples).aims;
      // 字も比べる (段を揃えた時に元の段の字が残っていた予定を、引き直した字で書き戻す、11-11)
      return fl.some((a, i) => a.modId !== day.aims![i]!.modId || a.tier !== day.aims![i]!.tier || a.ja !== day.aims![i]!.ja) ? { ...day, aims: fl } : day;
    }
    const seen = new Set(historyBefore(noOf(day.day)).map((h) => h.base));
    // 同じ部位 (今週と前の週の型 → 手の辞書の見本) → 部位を問わず (同じ順)。部位を問わず引いた時は出す部位の札も品に合わせる
    const n = nextFullSample(data, day.day, day.base, weekSamples, seen, day.sampleId) ?? nextFullSample(data, day.day, day.base, devSamples(data), seen, null)
      ?? nextFullSample(data, day.day, null, weekSamples, seen, day.sampleId) ?? nextFullSample(data, day.day, null, devSamples(data), seen, null);
    log.push(`予定 ${day.day} ${day.base} はフル MOD でない (${day.aims?.length ?? 0} 個) → ${n ? `${n.s.base} (${n.aims.length} 個)` : "フル MOD の人がどこにもいない、予定のまま"}`);
    if (!n) return day;
    const c = classOfBase(n.s.base);
    return { ...day, base: n.s.base, aims: n.aims, sampleId: n.s.id, ilvl: TOPIC_ILVL, slot: (c && slotOfClass(c)) ?? day.slot };
  };
  // 同じ種類は 7 日に 1 回 (D-05b、宝飾品は例外): 予定の日の種類が前 6 日に出ていれば、その曜日のまとまりの別の種類 → 種類を問わず (今週と前の週の型 → 手の辞書の見本) の出せる種類へ。どこにも無ければ予定のまま (毎日 1 個 D-01 が先)
  const kindFit = (day: PlanDay, block: ReadonlySet<string>): PlanDay => {
    if (kindOk(day.base, block)) return day;
    const seen = new Set(historyBefore(noOf(day.day)).map((h) => h.base)), wd = weekdayOf(noOf(day.day));
    const n = nextFullSample(data, day.day, null, weekSamples, seen, null, { block, slot: wd }) ?? nextFullSample(data, day.day, null, devSamples(data), seen, null, { block, slot: wd })
      ?? nextFullSample(data, day.day, null, weekSamples, seen, null, { block }) ?? nextFullSample(data, day.day, null, devSamples(data), seen, null, { block });
    log.push(`予定 ${day.day} ${day.base} は種類 ${classOfBase(day.base)} が 7 日の中で出ている (D-05b) → ${n ? n.s.base : "出せる種類がどこにも無い、予定のまま"}`);
    if (!n) return day;
    const c = classOfBase(n.s.base);
    return { ...day, base: n.s.base, aims: n.aims, sampleId: n.s.id, ilvl: TOPIC_ILVL, slot: (c && slotOfClass(c)) ?? day.slot };
  };
  /** 管理画面で直した日 (D-80g): 9:00 にも同じ検査を通す。落ちた日は null (お題を置かない・予定を書き戻さない) */
  const pinnedFit = (day: PlanDay): PlanDay | null => {
    const r = planCheck(data, { base: day.base, ilvl: day.ilvl, aims: day.aims ?? [], quality: day.quality ?? null });
    if ("why" in r) { log.push(`⚠ 管理画面で直した予定 ${day.day} ${day.base} が検査に落ちた (${r.why}、D-80g) → 見本に替えず、この台本はお題を置かない`); return null; }
    return { ...day, aims: r.aims, ilvl: r.ilvl, quality: r.quality };
  };
  /** 予定の 1 日を整える: 管理画面で直した日は pinnedFit、ほかは D-82 のフル MOD → D-05b の種類 */
  const fitDay = (day: PlanDay, block: ReadonlySet<string>): PlanDay | null => (day.pinned ? pinnedFit(day) : kindFit(toFull(day), block));
  /** 出たお題の日と種類 (D-05b の数え) */
  const shown: Array<{ day: string; cls: string | null }> = inp.topics.map((t) => ({ day: t.day, cls: t.item_class ?? classOfBase(t.base) }));

  // ④ お題 (D-84): 箱にその日の予定のベース → 箱から抽選 → 予定。候補はその日の 16:00 より前に通った投稿で、そのベースのフル MOD 以上の物だけ (前に通った物も見直す)
  if (!inp.topics.some((t) => t.day === inp.target)) {
    // お題の品質 (D-03d): 箱は投稿の品質、予定は今週取った忍者の品の型の品質。日の門 (QUALITY_FROM) より前の日は入れない
    const withQ = qualityOn(inp.target, (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.DAILY_QUALITY_ALL === "1");
    const snap = (raw: TopicQuality | null | undefined, base: string, ilvl: number): { typeSnap?: { quality: TopicQuality } } => { const q = raw && withQ ? topicQuality(raw, maxQualityOf(freshItem(data, base, ilvl))) : null; return withQ && q ? { typeSnap: { quality: q } } : {}; }; // 上限超えはその品の元の上限 (白の品の maxQualityOf、既定 20%) にそろえる (1.0 でブリーチの MOD が消えない、オーナー 12-09)
    const planned = plan.find((p) => p.day === inp.target);
    const block = blockedKinds(inp.target, shown); // 前 6 日に出た種類 (D-05b、宝飾品は数えない)
    const day = planned ? fitDay(planned, block) : null;
    const boxAll = checkedBox.filter((x) => x.status === "ok" && x.b.created < startAt(no) && boxModsOk(data, (JSON.parse(x.b.item) as { base: string }).base, x.aims)); // 箱は D-14e (スイッチ dailyBoxAnyMods の下では数を問わない)
    // 箱も前 6 日に出た種類の投稿は候補から外す (D-05b)。外した投稿は ok のまま箱に残り、種類が空いた日に候補へ戻る
    const box = boxAll.filter((x) => kindOk((JSON.parse(x.b.item) as { base: string }).base, block));
    if (block.size) log.push(`7 日の中で出た種類 (D-05b): ${[...block].join("・")}${boxAll.length > box.length ? ` → 箱から外した ${boxAll.length - box.length}` : ""}`);
    const pick = planned?.pinned ? null : pickBox(box, day?.base ?? null, inp.target); // 管理画面で直した日は箱から引かない (D-80g)
    // 抽選の候補を記録に残す (D-84b。どの投稿の中から引いたかを後から見られるように)
    log.push(`箱の候補 ${box.length} (予定のベース ${day?.base ?? "なし"} と同じ ${box.filter((x) => (JSON.parse(x.b.item) as { base: string }).base === day?.base).length}): ${box.map((x) => `${x.b.id} ${(JSON.parse(x.b.item) as { base: string }).base}`).join("・")}`);
    if (pick) {
      const it = JSON.parse(pick.b.item) as { base: string; ilvl: number; quality?: unknown };
      const cls = classOfBase(it.base);
      const q = cleanQuality(it.quality);
      body.topic = { day: inp.target, boxId: pick.b.id, slot: (cls && slotOfClass(cls)) ?? weekdayOf(no), itemClass: cls, base: it.base, baseJa: jaTypeName(it.base), ilvl: it.ilvl, aims: eleAnyAims(data, pick.aims), ...snap(q, it.base, it.ilvl), engineVer, rulesVer: RULES_VER };
      log.push(`お題 ${inp.target}: 投稿 ${pick.b.id} (${it.base}${withQ && q ? `・品質 ${q.tag} ${q.value}%` : ""})`);
    } else if (day?.aims) {
      const q = day.pinned ? day.quality ?? null : day.sampleId ? samplesOf(data, inp.items).quality.get(day.sampleId) : null; // 管理画面で直した日は行の品質 (D-80g)
      body.topic = { day: inp.target, sampleId: day.sampleId, slot: day.slot, itemClass: classOfBase(day.base), base: day.base, baseJa: jaTypeName(day.base), ilvl: day.ilvl, aims: day.aims && eleAnyAims(data, day.aims), ...snap(q, day.base, day.ilvl), engineVer, rulesVer: RULES_VER };
      log.push(`お題 ${inp.target}: 予定 (${day.base}${withQ && q ? `・品質 ${q.tag} ${q.value}%` : ""})`);
    } else log.push(`お題 ${inp.target}: 出せる物が無い${planned?.pinned ? " (管理画面で直した予定が検査に落ちた、D-80g)" : ""}`);
    // お題の知らせ (D-85b) に付ける品の絵の元を、お題の写しに一緒に残す (Worker はエンジンを持たないので MOD の側をここで引く)
    const t = body.topic as { base: string; ilvl: number; aims: GenAim[]; aimsEasy?: GenAim[]; boxId?: string; typeSnap?: { quality?: TopicQuality } } | undefined;
    if (t) Object.assign(t, withEasy({ day: inp.target, base: t.base, ilvl: t.ilvl, aims: t.aims }));
    const card = t ? topicCard(data, t.base, t.ilvl, t.aims, t.typeSnap?.quality ?? null, !!t.boxId) : null; // 忍者産は「いずれか」の字 (D-85b、決め 10)
    // 初心者の 2 通目の絵の元 (D-85b ②)。初心者は「いずれか」にしない (D-39b ⑧) ので元素ごとの字 = 箱のお題と同じ扱い。見出しの下の行の頭に「初心者コース」
    const easyCard = t?.aimsEasy ? topicCard(data, t.base, t.ilvl, t.aimsEasy, t.typeSnap?.quality ?? null, true) : null;
    if (t && card) t.typeSnap = { ...(t.typeSnap ?? {}), card, ...(easyCard ? { cardEasy: { ...easyCard, h: ["初心者コース", ...easyCard.h] } } : {}) } as typeof t.typeSnap;
  } else log.push(`お題 ${inp.target}: もう出ている`);

  // 今週の残りの予定 (明日から) も直して Worker の予定を書き換える。台本が回らなかった日の控えもフル MOD になる (お題の出た日は Worker が触らない)
  // D-80f: 表に確かめの印の列があれば、明日から先の予定を全部確かめ、フル MOD (段は D-04) に届いた日に印 (決まりの版) を付けて書き戻す。
  // 届かない日 (どこにも候補が無い) は印を付けず needMore に出す (記録だけ。忍者の取り直しは 12-16 に外した = 印の無い日はサーバーが前の日のお題を出す D-59)。列の無い D1 は変わった日だけ (前のまま)
  // D-05b: 種類の数えは 出たお題 + 今書くお題 + 先に直した予定の日 (古い日から順に決める)。そのためお題を決めた後に回す
  const nt = body.topic as { day: string; base: string } | undefined;
  const fixedDays = [...shown, ...(nt ? [{ day: nt.day, cls: classOfBase(nt.base) }] : [])];
  // 管理画面で直した日 (D-80g) は書き戻さない (検査に落ちても元のまま = 運営が直す)
  const ahead = plan.filter((p) => noOf(p.day) > no && !inp.topics.some((t) => t.day === p.day)).sort((x, y) => noOf(x.day) - noOf(y.day)).map((p) => {
    const b = p.pinned ? (pinnedFit(p), p) : kindFit(toFull(p), blockedKinds(p.day, fixedDays));
    fixedDays.push({ day: b.day, cls: classOfBase(b.base) });
    return [p, b] as const;
  });
  const isFull = (p: PlanDay): boolean => !!p.aims && fullMods(data, p.base, p.aims);
  const marked = (d: string): string | null => builtMarks.get(d) ?? inp.plan.find((p) => p.day === d)?.checked ?? null;
  const fixes = ahead.filter(([a, b]) => a !== b || (marking && isFull(b) && marked(b.day) !== RULES_VER)).map(([, b]) => b);
  if (fixes.length) body.planFix = fixes.map((p) => ({ day: p.day, slot: p.slot, itemClass: classOfBase(p.base), base: p.base, baseJa: jaTypeName(p.base), sampleId: p.sampleId, ilvl: p.ilvl, aims: p.aims && eleAnyAims(data, p.aims), ...(marking && isFull(p) ? { checked: RULES_VER } : {}) })).map(withEasy);
  const short = ahead.filter(([, b]) => !b.pinned && !isFull(b)).map(([, b]) => b.day);
  // 印の列がある D1 (= D-80f を出した後) だけ記録に出す。取り直し (daily-fetch-home.mjs --more) は 12-16 にやめた (Y-53)
  if (short.length && marking) { body.needMore = short; log.push(`お題に使える人が足りない日: ${short.join("・")} (取り直しはしない、印の無い日は前の日のお題 D-80f)`); }
  return { body, log };
}
