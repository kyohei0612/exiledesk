/**
 * 作り物の出しの進み (GET /api/release の見本、Y-117)。?fake&releasing の時だけ出しの最中。
 *   開いてから時間で段が進む (上げは 1 秒に 9 ファイル)。&relstop = 出す前の見張りで止まった見本、&reldone = 済んだ直後の見本。
 *   &relreal=run|stop|done = 本物の v0.1.883 の記録を途中で切って読んだ物 (release-883.json、段の箱のホバーの中身を本物の数字で見る)。
 *   段の中身 (items) は release-883.json の済みの行を、作り物の段の様子で塗り替えて出す (一覧はここに持たない)。
 */
import type { ReleaseRes, RelItem, RelStage, RelStageState } from "../api/types";
import real from "./release-883.json";
import real904 from "./release-904.json";
import real1215 from "./release-1215.json";

type Snap = Omit<ReleaseRes, "marked" | "markAt" | "found" | "sig">;
/** 段の様子に合わせて中身の行の様子を塗り替える (済みの段は本物の行のまま) */
const itemsFor = (stages: RelStage[]): Record<string, RelItem[]> => Object.fromEntries(stages.map((s) => {
  const rows = ((real.done as Snap).items?.[s.id] ?? []) as RelItem[];
  let first = true;
  return [s.id, rows.map((it) => {
    if (s.state === "done") return it;
    if (s.state === "run" || s.state === "fail") { const st: RelStageState = first ? s.state : "wait"; first = false; return { ...it, state: st, note: st === "wait" ? "" : it.note, history: undefined }; }
    return { ...it, state: s.state, note: "", history: undefined };
  })];
}));

const STAGES: [string, string][] = [["checkall", "先の見張り"], ["screen", "画面の確かめ"], ["bump", "版上げ"], ["d1", "D1"], ["worker", "Worker"], ["tsc", "型"], ["guard", "見張り"], ["build", "作り"], ["preguard", "出す前の見張り"], ["upload", "上げ"], ["verify", "版の確認"], ["push", "push"], ["tidy", "後片付け"]];
const T0 = Date.now() - 13 * 60e3; // 13 分前に始めた形
const OPEN = Date.now();

export function fakeRelease(q: URLSearchParams): ReleaseRes {
  const pick = q.get("relreal") as "run" | "stop" | "done" | null;
  if (pick && real[pick]) {
    const r = real[pick] as Snap;
    return { ...r, marked: pick !== "done", markAt: T0, found: true, sig: `real-${pick}`, ver: "0.1.883", startedAt: T0, endedAt: pick === "done" ? Date.now() - 60e3 : null, lastAt: Date.now() - 30e3 };
  }
  // &relreal=pre|vis|up|done904 = 本物の v0.1.904 の記録を check-all の最中・見た目の見張りの最中・上げの途中・済みで切って読んだ物
  // (release-904.json、12-11 出す前の見張りの並びと ↻・完了の %)
  const p904 = pick as unknown as "pre" | "vis" | "up" | "done904" | null;
  if (p904 && p904 in real904) {
    const r = real904[p904] as unknown as Snap;
    return { ...r, marked: p904 !== "done904", markAt: T0, found: true, sig: `real-${p904}`, ver: "0.1.904", startedAt: T0, endedAt: p904 === "done904" ? Date.now() - 60e3 : null, lastAt: Date.now() - 30e3 };
  }
  // &relreal=ca108|stop108|newpre|newdone = 12-15 の段取り (先に裏で check-all) の記録を切って読んだ物 (release-1215.json)。
  //   ca108 = v1.0.8 の check-all と 1461 が同時に回っている所、stop108 = v1.0.8 が check-all の赤で中止、newpre・newdone = v1.0.7 の記録に先の見張りを足した通しの見本
  //   時刻は切った時が 30 秒前になるようにずらす (段ごとの分がそのまま出る)
  const p1215 = pick as unknown as keyof typeof real1215 | null;
  if (p1215 && p1215 in real1215) {
    const r = real1215[p1215] as unknown as Snap & { cutAt: number };
    const d = Date.now() - 30e3 - r.cutAt;
    const sh = (t?: number | null) => (t == null ? t : t + d);
    const done = p1215 === "newdone";
    return { ...r, stages: r.stages?.map((s) => ({ ...s, from: sh(s.from), to: sh(s.to) })), marked: !done, markAt: sh(r.startedAt) ?? T0, found: true, sig: `real-${p1215}`, startedAt: sh(r.startedAt), endedAt: sh(r.endedAt), lastAt: sh(r.lastAt) };
  }
  const marked = q.has("releasing");
  if (!marked && !q.has("reldone")) return { marked: false, markAt: null, found: true, sig: "none", ver: "0.1.879", done: true, stages: STAGES.map(([id, ja]) => ({ id, ja, state: "done" })), startedAt: T0 - 86400e3, endedAt: T0 - 86000e3, lines: [] };
  const sec = (Date.now() - OPEN) / 1000;
  const done = q.has("reldone");
  const stop = q.has("relstop");
  // 上げの段から始めて、上げが 154 に届いたら版の確認へ
  const n = stop ? 0 : done ? 154 : Math.min(154, 51 + Math.floor(sec * 9));
  const cur = done ? -1 : stop ? 8 : n < 154 ? 9 : 10;
  const st = (i: number): RelStageState => (done || i < cur ? (i === 3 ? "skip" : "done") : i === cur ? (stop ? "fail" : "run") : "wait");
  const stages: RelStage[] = STAGES.map(([id, ja], i) => ({ id, ja, state: st(i) }));
  const lines = [
    { hm: "14:44", text: "準備に入った" },
    { hm: "14:44", text: "server/live deploy 済み Version 6c140499" },
    { hm: "14:45", text: "型チェック済み rc=0" },
    { hm: "14:45", text: "commit 済み、deploy:web 開始" },
    ...(stop ? [{ hm: "14:57", text: "詰まり: 出す前の見張りで止まった (daily-topic 比べが VITE_SIGNAL で落ちた、出てない)" }] : []),
    ...(cur === 10 ? [{ hm: "14:58", text: "Web deploy 済み Version 4a32bd44、版確認・push へ" }] : []),
    ...(done ? [{ hm: "14:58", text: "Web deploy 済み Version 4a32bd44、版確認・push へ" }, { hm: "14:59", text: "済み 全部 (push・後片付け)" }] : []),
  ];
  return {
    marked: !done, markAt: T0, found: true, sig: `${cur}|${n}|${stop}`, ver: "0.1.880", stages, items: itemsFor(stages), current: cur >= 0 ? STAGES[cur][0] : null,
    upload: stop ? null : { n, m: 154 }, stopped: stop ? "[出す前の見張り] 止めました: daily-topic が落ちた: Cannot read properties of undefined (reading 'VITE_SIGNAL')" : null,
    done, board: { now: done ? "全部済み" : stop ? "止まり" : "deploy:web", stuck: stop ? "出す前の見張り" : "なし", updated: "14:58" },
    startedAt: T0, endedAt: done ? T0 + 15 * 60e3 : null, lastAt: Date.now() - 30e3, lines, tries: stop ? 2 : 1,
  };
}
