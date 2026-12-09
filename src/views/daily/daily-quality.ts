/**
 * daily-quality.ts — お題の品質 (D-03d、11-15)。指輪・アミュレット・ジュエルのカタリストの品質 (値と種類) をお題に持たせ、完成に「その種類で n% 以上」を足す。
 * import するのは何も読まない表 daily-rules-table.ts だけ (サーバー server/live と 16:00 の台本も同じここを読む)。品の品質を見る所は daily-cost.ts の qualityMet
 */
import { DAY_GATES } from "./daily-rules-table";

/** お題の品質 = カタリストの種類 (エンジンの CATALYSTS の tag) と % */
export type TopicQuality = { value: number; tag: string };

/** 品質の上限の目安 (ブリーチのエッセンスで +20 の 40% を超える物は読み違いとして捨てる。限界突破の品も 50% まで) */
const QUALITY_MAX = 50;

/** 送られた・置き場から読んだ形を整える。形が違う・0% 以下・種類が無い時は null (= 品質の無いお題、今までどおり) */
export function cleanQuality(v: unknown): TopicQuality | null {
  const q = v as { value?: unknown; tag?: unknown } | null;
  if (!q || typeof q !== "object") return null;
  const value = Number(q.value), tag = typeof q.tag === "string" ? q.tag.trim() : "";
  if (!Number.isInteger(value) || value <= 0 || value > QUALITY_MAX || !/^[A-Za-z_]{1,40}$/.test(tag)) return null;
  return { value, tag };
}

/**
 * お題にする品質の上限 = その品の元の上限 (ブリーチのエッセンス無しでカタリストが届く上限。E-70a の既定 = htc/quality.ts の BASE_MAX_QUALITY 20%)。
 * 1.0 でブリーチのエッセンスの MOD が消えなくなり、「ブリーチ → カタリスト → その MOD を消す」で 20% を超えた品がプレフィックスを 1 つ塞いだままになるので、
 * 20% 超えのお題は完成できない (オーナー 12-09「今ついてる指輪の元の上限で行こう」)。ベースの元の上限が違う品 (ブリーチリング) は
 * 呼ぶ側がエンジンの maxQualityForBase を max に渡す (ここはサーバーも読むのでエンジンを import しない。渡さない所は既定の 20%)
 */
export const TOPIC_QUALITY_MAX = 20;
/** 品の品質 → お題の品質 (上限でそろえる)。max = その品の元の上限 (無ければ既定) */
export const topicQuality = (q: TopicQuality | null | undefined, max: number = TOPIC_QUALITY_MAX): TopicQuality | null => (q ? { tag: q.tag, value: Math.min(q.value, max) } : null);

/** お題の写し (daily_topics.type_snap の JSON) から品質を読む */
export function qualityOfSnap(snap: unknown): TopicQuality | null {
  if (typeof snap !== "string" || !snap) return null;
  try {
    return cleanQuality((JSON.parse(snap) as { quality?: unknown } | null)?.quality);
  } catch {
    return null;
  }
}

/**
 * お題に品質を入れる最初のお題の日 (D-03d の日の門)。16:00 の台本は手元の本線から回るので、本番の Web とサーバーに出す前に品質つきのお題を出さない
 * (古い画面は品質を見ずに提出し、新しい検算は品質で外す = 順位から落ちる)。出した日に「出した後に最初に始まるお題の日」に直す。それまでは来ない日
 */
export const QUALITY_FROM = DAY_GATES.quality.from;
/** その日 ("YYYY-MM-DD"、お題の id "dYYYY-MM-DD" も可) のお題に品質を入れるか。手元の確かめは台本に DAILY_QUALITY_ALL=1 を付ける */
export const qualityOn = (day: string, all = false): boolean => all || day.replace(/^d/, "") >= QUALITY_FROM;
