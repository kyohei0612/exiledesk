/**
 * reforge-outcomes.ts — 城塞の素材のリフォージの手 (素材 + 印 + リフォージを 1 手) の行き先の一覧 (2026-12-17 ジン部長、シミュの頼み J1 = progress/sim-fortress-currency.md の 8)。
 * 打つ処理 (apply-mark.ts) と同じ順でたどる: リフォージ先ごとに applyMark で印を付け (選び方・打てるかはエンジンそのまま)、
 * applyReforge と同じ並び (pendingMarks) で印の MOD を 1 つずつ置き換える。乱数で 1 つ選ぶ代わりに全部の枝に分ける:
 *   フォージマーク・血の小瓶 = fixMark と同じ候補 (markDrawOf → addChoices = 置き場・重み・段の下限・印の MOD と同じ側 (12-22)・同じ系統は付かない E-11a。ブラッド MOD も同じ表)、
 *   アップグレード = 決まった 1 枝 (upgradeMark)。
 * リフォージ先が 2 つ以上なら掛け合わせ (前の印で付いた MOD の系統は次の印の候補から外れる = 打つ処理と同じ)。付く MOD の数値は段の下限 (E-99 と同じ)。
 * 答えの約束は stepOutcomes と同じ: 打てない = []、表せない (印が素材を使ってすぐ固定になるスイッチ S5 = use) = null、多すぎ = "tooMany"、
 * 当たり所で不成立 (ある枝で次の印に付く MOD が無い) = void の 1 つ (品は打つ前のまま)。removed は渡した品の MOD (印の付く前の物)
 * 素材を混ぜる手 (12-18 シミュの頼み、城塞の素材を混ぜる): key を配列にすると targets[i] に key[i] の素材で印を付ける (数は targets と同じ)。
 * リフォージは印ごとの素材 (pendingMarks の markBy) で分かれるので、ほかは同じ。予見の外し (dropForesight) は先頭の鍵。費用はエンジンでは数えない。
 */
type MarkKey = string | readonly string[];
/** i 番目の印の素材の鍵 */
const keyAt = (key: MarkKey, i: number): string => (typeof key === "string" ? key : (key[i] ?? ""));
/** 予見の外し・手の札に使う鍵 (配列なら先頭) */
const headKey = (key: MarkKey): string => (typeof key === "string" ? key : (key[0] ?? ""));
import { allMods, makeStageMod, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { applyMark, markDrawOf, markFixed, markRow, markRules, pendingMarks, reforgeBlock, upgradeMark, MARK_PREFIX } from "../../craft-stage/apply-mark";
import { addChoices } from "../../craft-stage/stage-draw";
import { dropForesight } from "../../craft-stage/apply-extra";
import { tr } from "../../../i18n/lang";
import { STEP_OUTCOMES_MAX, type CardOf, type CardOutcome, type StepOutcome } from "./outcomes";

/** 付く MOD の数値 = 段の下限 (outcomes.ts の LOW と同じ) */
const LOW = (): number => 0;
const TOO_MANY = Symbol("tooMany");
// n = 束ねた道の数 (card 無しの全部の数えなら 1 本ずつ別の行き先になる数)。多すぎ ("tooMany") は card の有無によらずこの和で決める = 全部の数えと同じ時に tooMany (12-18 シミュの頼み)
type Branch = { p: number; top: number; n: number; item: StageItem; added: StageMod[]; removed: StageMod[] };

/** リフォージ先に順に印を付けた品と、印の付く前の MOD の対 (marked → 渡した品の MOD)。打てなければ理由 (エンジンの札そのまま) */
function markAll(data: PatchData, item: StageItem, key: MarkKey, targets: readonly string[]): { item: StageItem; orig: Map<StageMod, StageMod> } | { reason: string } {
  if (!targets.length) return { reason: tr("印を付ける MOD を選ぶ", "Choose a modifier to mark") };
  if (typeof key !== "string" && key.length !== targets.length) return { reason: tr("素材の数と印を付ける MOD の数が違う", "The number of materials and marked modifiers differ") };
  for (let i = 0; i < targets.length; i++) if (!markRow(keyAt(key, i))) return { reason: tr("この手は無い", "Unknown currency") };
  let cur = item;
  const orig = new Map<StageMod, StageMod>();
  for (const [i, t] of targets.entries()) {
    const before = pendingMarks(cur).length;
    const r = applyMark(data, cur, keyAt(key, i), LOW, t);
    if (!r.applied) return { reason: r.reason ?? tr("印を付けられない", "Can't be marked") };
    // 印の付いた MOD をもう一度選ぶと外れる (E-43) = 同じ MOD を 2 回渡した
    if (pendingMarks(r.item).length <= before) return { reason: tr("同じ MOD を 2 回選んだ", "The same modifier was chosen twice") };
    const was = allMods(cur).find((m) => !allMods(r.item).includes(m));
    const now = allMods(r.item).find((m) => !allMods(cur).includes(m));
    if (was && now) orig.set(now, orig.get(was) ?? was);
    cur = r.item;
  }
  const blocked = reforgeBlock(cur);
  return blocked ? { reason: blocked } : { item: cur, orig };
}

/** リフォージの手が打てない理由 (null = 打てる)。木の打てない訳の札に。当たり所の不成立は入らない */
export function markReforgeBlock(data: PatchData, item: StageItem, key: MarkKey, targets: readonly string[]): string | null {
  const m = markAll(data, item, key, targets);
  return "reason" in m ? m.reason : null;
}

/**
 * 品 item に素材 key (`mark:<英語名>`) でリフォージ先 targets (MOD の id か系統、hint.remove と同じ。並びの順に印を付ける) に印を付けてリフォージした行き先の一覧 (p の和は 1)。
 * card を渡すと stepOutcomesByCard と同じ札まとめ (同じ札の行き先は p を足して 1 つ、代表は一番重い 1 本の道。途中の印は MOD・側・札ごと = 次の候補は系統と側で決まり段に左右されない)。
 * ordered を付けると、束ねる札を印の順のまま並べる (並べ替えない = 同じ札の組でも、どの印にどの札が付いたかが違えば別の行き先。
 * シミュの木の当たりの組の札 a: は付いた順で分かれるので、それを保つ。12-18 シミュの頼み、置いた瞬間の固まり)。
 * 渡さなければ段ごとに 1 本ずつ (リフォージ先が 2 つ以上だと STEP_OUTCOMES_MAX を超えやすい = "tooMany")
 */
export function markReforgeOutcomes(data: PatchData, item: StageItem, key: MarkKey, targets: readonly string[]): StepOutcome[] | null | "tooMany";
export function markReforgeOutcomes(data: PatchData, item: StageItem, key: MarkKey, targets: readonly string[], o: { card: CardOf; ordered?: boolean }): CardOutcome[] | null | "tooMany";
export function markReforgeOutcomes(data: PatchData, item: StageItem, key: MarkKey, targets: readonly string[], o: { card?: CardOf; ordered?: boolean } = {}): StepOutcome[] | CardOutcome[] | null | "tooMany" {
  if (!(typeof key === "string" ? [key] : key).every((k) => k.startsWith(MARK_PREFIX))) return null;
  if (markRules().markApplyAt !== "bench") return null;
  const m = markAll(data, item, key, targets);
  if ("reason" in m) return [];
  const pend = pendingMarks(m.item);
  const memo = new Map<string, { sm: StageMod; c: string }>();
  let states: Branch[] = [{ p: 1, top: 1, n: 1, item: m.item, added: [], removed: [] }];
  let vp = 0;
  try {
  pend.forEach((old, i) => {
    const r = markRow(`${MARK_PREFIX}${old.markBy ?? ""}`);
    const final = i === pend.length - 1;
    const next: Branch[] = [];
    let paths = 0;
    for (const s of states) {
      const now = allMods(s.item).find((x) => x === old);
      if (!r || !now) { next.push(s); paths += s.n; continue; }
      const gone = m.orig.get(old) ?? old;
      if (r.mark === "upgrade") {
        const f = upgradeMark(data, s.item, now, LOW);
        if (!f) vp += s.p;
        else { next.push({ ...s, item: f.item, added: [...s.added, f.added], removed: [...s.removed, gone] }); paths += s.n; }
        continue;
      }
      const d = markDrawOf(data, s.item, now, r);
      const cs = addChoices(d.data, d.base, d.floor, d.opts);
      const total = cs.reduce((x, c) => x + c.w, 0);
      // この枝では付く MOD が無い = 打つ処理の applyReforge が不成立 (品は打つ前のまま)
      if (!(total > 0)) { vp += s.p; continue; }
      const g = new Map<string, { w: number; top: number; sm: StageMod; n: number }>(), mks = new Set<string>();
      for (const c of cs) for (const t of c.tiers) {
        const mk = `${c.mod.id}|${c.side}|${t.index}`;
        let x = memo.get(mk);
        if (!x) { const sm = makeStageMod(c.mod, c.side, t.index, LOW); memo.set(mk, (x = { sm, c: o.card ? o.card(markFixed(d.base, sm, now).added, false) : "" })); }
        const k = !o.card ? mk : final ? x.c : `${c.mod.id}|${c.side}|${x.c}`;
        const y = g.get(k);
        const fresh = !mks.has(mk) && mks.add(mk) !== undefined; // 全部の数えは段ごと (mk) に 1 本
        if (!y) g.set(k, { w: t.w, top: t.w, sm: x.sm, n: fresh ? 1 : 0 });
        else { y.w += t.w; if (fresh) y.n++; if (t.w > y.top) { y.top = t.w; y.sm = x.sm; } }
      }
      for (const y of g.values()) {
        const f = markFixed(d.base, y.sm, now);
        next.push({ p: (s.p * y.w) / total, top: (s.top * y.top) / total, n: s.n * y.n, item: f.item, added: [...s.added, f.added], removed: [...s.removed, gone] });
        paths += s.n * y.n;
      }
      if (paths > STEP_OUTCOMES_MAX) throw TOO_MANY;
    }
    states = next;
  });
  } catch (e) {
    if (e === TOO_MANY) return "tooMany";
    throw e;
  }
  if (!states.length) return [];
  const voidOut = vp > 0 ? [{ p: vp, item, added: [], removed: [], void: true as const }] : [];
  if (!o.card) return [...states.map((s) => ({ p: s.p, item: dropForesight(s.item, headKey(key)), added: s.added, removed: s.removed })), ...voidOut];
  const card = o.card;
  const c1 = new Map<StageMod, string>();
  const cardOf = (x: StageMod, gone: boolean): string => { let c = c1.get(x); if (c === undefined) c1.set(x, (c = card(x, gone))); return c; };
  const by = new Map<string, { s: Branch; p: number; top: number }>();
  const line = (xs: string[]): string => (o.ordered ? xs : xs.sort()).join("+");
  for (const s of states) {
    const k = `${line(s.added.map((x) => cardOf(x, false)))}#${line(s.removed.map((x) => cardOf(x, true)))}`;
    const g = by.get(k);
    if (!g) by.set(k, { s, p: s.p, top: s.top });
    else { g.p += s.p; if (s.top > g.top) { g.s = s; g.top = s.top; } }
  }
  const out: CardOutcome[] = [...by].map(([c, g]) => ({ p: g.p, item: dropForesight(g.s.item, headKey(key)), added: g.s.added, removed: g.s.removed, card: c }));
  return voidOut.length ? [...out, { ...voidOut[0]!, card: "" }] : out;
}
