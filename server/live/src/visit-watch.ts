/**
 * 訪問の急な減りの見張り (Y-44b、2027-01-01 オーナー「とゆーか全部やろう」)。もとは 12-29 に帯が「本日 7 人」と出て、数え方の不具合だった件 (165513dca)。
 * 比べる「今日」は帯に配る数そのもの (KV visitors の today)。D1 の数だけを見ると、帯の側だけが壊れた時に気づけない。
 * 相手は昨日・一昨日・7 日前の 1 時間ごとの数 (日が変わった時に 1 回だけ D1 から数えて KV に置く物) の、同じ時刻までの真ん中
 * (前日比だけだと 11-11・12-23 のような急に伸びた日の次の日に鳴った。昨日と 7 日前の少ない方だと、伸びている時期に半分になっても拾えなかった)。読み書きはしない (index.ts の updateVisitors が呼ぶ)
 */
import { LIMITS } from "./gates";

export interface VisitWatchIn {
  /** 帯に配る今日の訪問トータル (読めなければ null) */
  today: number | null;
  /** 9:00 (JST) から何時間たったか (小数) */
  hours: number;
  /** 今日の毎時の帯の数 (0 時間目から。cum[i] = i 時間目に配った数、無い時は null) */
  cum: Array<number | null>;
  /** 昨日・一昨日・7 日前の 1 時間ごとの数 (各 24 本、読めなければ null) */
  past: Array<number[] | null>;
}

const sum = (a: number[], from: number, to: number): number => a.slice(Math.max(0, from), Math.max(0, to)).reduce((n, x) => n + x, 0);
/** 相手 = 読めた日の真ん中 (2 日なら少ない方、無ければ null) */
function base(past: Array<number[] | null>, from: number, to: number): number | null {
  const xs = past.filter((a): a is number[] => !!a).map((a) => sum(a, from, to)).sort((p, q) => p - q);
  return xs.length ? xs[Math.floor((xs.length - 1) / 2)]! : null;
}

/** 鳴らす時はその 1 行 (日報に載る文)、鳴らさない時は null */
export function visitDrop(x: VisitWatchIn): string | null {
  if (x.today == null || !Number.isFinite(x.today)) return "本日の訪問者を数えられない (帯に配る数が無い)";
  const k = Math.floor(x.hours);
  if (k < LIMITS.visitDropFromHours.v) return null;
  const b = base(x.past, 0, k);
  if (b != null && b >= LIMITS.visitDropMinBase.v && x.today < b * LIMITS.visitDropRatio.v) {
    return `本日の訪問者が急に少ない: 9:00 から ${k} 時間で ${x.today} (昨日・一昨日・7 日前の同じ時刻までの真ん中 ${b} の ${Math.round((x.today / b) * 100)}%)`;
  }
  const z = LIMITS.visitZeroHours.v, before = x.cum[k - z];
  if (before != null) {
    const bz = base(x.past, k - z, k);
    if (bz != null && bz >= LIMITS.visitZeroMinBase.v && x.today - before <= 0) {
      return `本日の訪問者が途切れた: 直近 ${z} 時間で 0 (昨日・一昨日・7 日前の同じ ${z} 時間の真ん中 ${bz})`;
    }
  }
  return null;
}
