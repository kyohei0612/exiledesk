/**
 * tree-run-retry.ts — 100 人回しの 1 人分の乱数の列と、予期せぬ狙い MOD で止まった人のやり直し (S-33g ②、スイッチ goalRetry)。
 * オーナー 11-16「予期せぬで止まったらそのルートはカウントには残すけどやり直してもっかい最初から挑戦にしたら損した感じにならんでしょ」「やり直しはおすすめで」
 * (おすすめ = 1 人 10 回まで (goalRetryMax、sim-tree.md と同じ)、超えたら止まりで終わり。100 人回しではやり直す前に使った費用は足さない = 最後の 1 回分だけ (S-33g ③)。
 * 足すのは 1 人目の作り直し (firstTryRun、end E2) だけ)。tree-run.ts が 500 行に届いたので分けた。
 */
import { mulberry32 } from "../../craft-stage/engine";
import { pathKeyOf } from "./tree-run-path";
import { alignKeyOf, fieldKeyOf, handFamily } from "./tree-run-field";
import type { StageItem } from "../../craft-stage/engine";
import type { Hand, TreeDoc } from "./tree-model";

/** 箱ごとの列 (perBox)。種・何人目・箱の名前を混ぜて 1 本ずつ作る。やり直しも同じ列の続きを引く (同じ木なら同じ数) */
// (スイッチ pathRng、D-58b) doc を渡すと鍵は箱の名前でなく道筋 (tree-run-path の pathKeyOf) = 組み直して名前が変わっても同じ木なら同じ数。
// 同じ人が同じ箱へ何度来ても同じ列の続きを引く (目はだぶらない)。閉じている間は今のまま箱の名前
// (D-58d、field = デイリーの回しで日の門の後・スイッチ dailyField) 打つ手の箱は打つ直前の品 item と手 hand の場で引く (tree-run-field の fieldKeyOf)。
// 同じ人が同じ場に同じ手で k 回目に来たら同じ列の k 番目。"start" (始めの品・作り直し) は item が無いので今のまま
// (D-58d、align = デイリーで日の門 ALIGN_FROM から) 打つ手は 1 回打つごとに新しい列 = 種・何人目・手の系統 (格を除くカレンシー)・その人がその系統で乱数を引いた何回目 (tree-run-field の alignKeyOf)。
// 品の顔ぶれ・格・箱は鍵に入らないので、格だけ替えた手・MOD の顔ぶれだけ違う品でも同じ一様の目から引く (共通の乱数)。k は最初の 1 目を引いた時に数える (打たずに飛ばした手・早送りの周は数えない)
const streamOf = (seed: number, i: number, key: string): (() => number) => {
  let h = 2166136261 ^ seed;
  for (const c of `${i}|${key}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return mulberry32(h >>> 0);
};
export function boxStreams(seed: number, i: number, doc?: TreeDoc, mode?: boolean | "field" | "align"): (box: string, item?: StageItem, hand?: Hand | null) => () => number {
  const m = new Map<string, () => number>(), keys = new Map<string, string>(), nth = new Map<string, number>();
  const keyOf = (box: string): string => { if (!doc) return box; const hit = keys.get(box); if (hit !== undefined) return hit; const k = pathKeyOf(doc, box); keys.set(box, k); return k; };
  return (box, item, hand) => {
    if (mode === "align" && item) {
      const fam = handFamily(hand);
      let f: (() => number) | null = null;
      return () => { if (!f) { const k = (nth.get(fam) ?? 0) + 1; nth.set(fam, k); f = streamOf(seed, i, alignKeyOf(fam, k)); } return f(); };
    }
    const key = mode === "field" && item ? fieldKeyOf(item, hand ?? null) : keyOf(box);
    let f = m.get(key);
    if (!f) m.set(key, (f = streamOf(seed, i, key)));
    return f;
  };
}

/** (start A7) 回しの perBox → boxStreams の引き方。"align" (デイリーの ALIGN_FROM から) だけ新しい枝、ほかは前と同じ (field か否か) */
export const perBoxMode = (p: boolean | "field" | "align" | undefined): boolean | "align" | "field" => (p === "align" ? "align" : p === "field" ? "field" : false);

export const goalRetryMax = (): number => 10;

/** 予期せぬ狙い MOD で止まった時の中身 (止まりの窓 S-33e ⑧、スイッチ stopWin): hand = 打てなかったエッセンス / 合金の鍵 (ess だけ)・mod = 邪魔した (先に付いた) MOD */
export interface OddWhat { hand?: string; mod?: string; /** 打てなかったエッセンス / 合金の箱 */ box?: string }
/** 止まりの窓の 1 組 (止めた手の箱 at × 原因 kind × 打てなかった手 hand) の回数と、邪魔した MOD ごとの回数 */
export interface StopWinRow { kind: "goal" | "ess" | "low"; at: string; hand?: string; /** 打てなかったエッセンス / 合金の箱 (最初に数えた人の) */ box?: string; n: number; mods: Record<string, number> }

/** やり直しで足し合わせる 1 人分の結果の形 (tree-run の Person のうち使う所) */
export interface RetryPart {
  end: string; cost: number; visits: { box: string; cost: number; pass?: true }[]; uses: Record<string, number>; restarts: number; odd: Set<string>;
  goalAt?: string; essAt?: string; ltAt?: string; oddWhat?: OddWhat;
  /** やり直す前に予期せぬ狙い MOD で止まった所 (古い順。結果のまとめの「予期せぬ狙い MOD で止まった」の数えに残す) */
  retried?: Array<{ goalAt?: string; essAt?: string; ltAt?: string; oddWhat?: OddWhat }>;
  /** 確定フラクチャーで足した始まりの品の数と箱ごとの作り直し分 (S-43a・S-70d。100 人のやり直しの前の分は足さない = S-33g ③) */
  redo?: number; fracRedo?: Record<string, { div: number; items: number }>;
}

/** 予期せぬ狙い MOD (S-33g ②・S-33e ⑧・低いティア S-33g) で止まり、まだやり直せる人か */
export const retryable = (p: RetryPart): boolean => p.end === "stuck" && !!(p.goalAt || p.essAt || p.ltAt) && (p.retried?.length ?? 0) < goalRetryMax();

const addFracRedo = (a: RetryPart["fracRedo"], b: RetryPart["fracRedo"]): NonNullable<RetryPart["fracRedo"]> => {
  const out: NonNullable<RetryPart["fracRedo"]> = {};
  for (const m of [a, b]) for (const [id, f] of Object.entries(m ?? {})) { const o = (out[id] ??= { div: 0, items: 0 }); o.div += f.div; o.items += f.items; }
  return out;
};
/**
 * 止まった前の挑戦 prev とやり直した挑戦 next を 1 人分にする。止まった所は retried に残す。
 * 100 人回し (S-33g ③): やり直しは費用に入れない = 費用・使った物・通った道・作り直し・確定フラクチャーは最後の 1 回分だけ
 * (11-30 オーナー「フラクチャーに関してもやり直しは費用に含めない」「２はやっていいね 絶対おかしいからね」)。
 * keep = 1 人目の挑戦 (end E2) は前のとおり足す (作り直しの回数・打ち止めの神に数える)
 */
export function mergeRetry<P extends RetryPart>(prev: P, next: P, keep = false): P {
  const stop = { ...(prev.goalAt ? { goalAt: prev.goalAt } : {}), ...(prev.essAt ? { essAt: prev.essAt } : {}), ...(prev.ltAt ? { ltAt: prev.ltAt } : {}), ...(prev.oddWhat ? { oddWhat: prev.oddWhat } : {}) };
  if (!keep) return { ...next, odd: new Set([...prev.odd, ...next.odd]), retried: [...(prev.retried ?? []), stop, ...(next.retried ?? [])] };
  const uses = { ...prev.uses };
  for (const [k, n] of Object.entries(next.uses)) uses[k] = (uses[k] ?? 0) + n;
  return {
    ...next, cost: prev.cost + next.cost, uses, restarts: prev.restarts + next.restarts + 1, odd: new Set([...prev.odd, ...next.odd]),
    visits: [...prev.visits, ...next.visits.map((v) => ({ ...v, cost: v.cost + prev.cost }))],
    retried: [...(prev.retried ?? []), stop, ...(next.retried ?? [])],
    ...(prev.redo || next.redo ? { redo: (prev.redo ?? 0) + (next.redo ?? 0) } : {}),
    ...(prev.fracRedo || next.fracRedo ? { fracRedo: addFracRedo(prev.fracRedo, next.fracRedo) } : {}),
  };
}

/**
 * 1 人目の挑戦 (end E2): 予期せぬ狙い MOD で止まったら最初から作り直す (11-16 オーナー「1人目も予期せぬなら作り直しで」)。
 * 100 人のやり直しの上限 (goalRetryMax) は無く、足した費用が打ち止めの神 (capDiv) を超えるか作り直しが手の上限 (capSteps) 回に届いたら打ち止め。one は 1 回分 (同じ乱数の列の続き)
 */
export function firstTryRun<P extends RetryPart>(one: () => P, capDiv: number, capSteps: number): P {
  let p = one();
  for (let k = 0; p.end === "stuck" && (p.goalAt || p.essAt || p.ltAt); k++) {
    if (p.cost > capDiv || k >= capSteps) return { ...p, end: "capped" } as P;
    p = mergeRetry(p, one(), true);
  }
  return p;
}

/**
 * 予期せぬ狙い MOD の止まりの数え (S-33g ②・S-33e ⑧・低いティア)。goal / ess / low = 止めた手の箱ごとの回数 (やり直した分も入れる)、
 * stuckOdd = 止まりで終わった人のうち予期せぬ狙い MOD で止まった人の、止まった箱ごとの人数 (止まりの欄で「予期せぬ」と「木の不具合」を分ける)
 */
export function stopCounts(people: readonly (RetryPart & { at: string })[]): { goalStop: Record<string, number>; essStop: Record<string, number>; lowStop: Record<string, number>; stuckOdd: Record<string, number>; stopWin?: Record<string, StopWinRow> } {
  const goalStop: Record<string, number> = {}, essStop: Record<string, number> = {}, lowStop: Record<string, number> = {}, stuckOdd: Record<string, number> = {};
  const add = (m: Record<string, number>, k: string): void => { m[k] = (m[k] ?? 0) + 1; };
  // 止まりの窓: 止めた手の箱 × 原因 × 打てなかった手ごとに回数と邪魔した MOD を数える
  const win: Record<string, StopWinRow> = {};
  const addWin = (kind: StopWinRow["kind"], at: string, w?: OddWhat): void => {
    if (!win) return;
    const hand = kind === "ess" ? w?.hand : undefined, k = `${kind}|${at}|${hand ?? ""}`;
    const r = (win[k] ??= { kind, at, ...(hand ? { hand } : {}), ...(hand && w?.box ? { box: w.box } : {}), n: 0, mods: {} });
    r.n++; if (w?.mod) add(r.mods, w.mod);
  };
  for (const p of people) {
    for (const s of [...(p.retried ?? []), ...(p.end === "stuck" ? [p] : [])]) {
      if (s.goalAt) { add(goalStop, s.goalAt); addWin("goal", s.goalAt, s.oddWhat); }
      if (s.essAt) { add(essStop, s.essAt); addWin("ess", s.essAt, s.oddWhat); }
      if (s.ltAt) { add(lowStop, s.ltAt); addWin("low", s.ltAt, s.oddWhat); }
    }
    if (p.end === "stuck" && (p.goalAt || p.essAt || p.ltAt)) add(stuckOdd, p.at);
  }
  return { goalStop, essStop, lowStop, stuckOdd, ...(win ? { stopWin: win } : {}) };
}
