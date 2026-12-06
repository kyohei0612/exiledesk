/**
 * 作り物の出しの進み (GET /api/release の見本、Y-117)。?fake&releasing の時だけ出しの最中。
 *   開いてから時間で段が進む (上げは 1 秒に 9 ファイル)。&relstop = 出す前の見張りで止まった見本、&reldone = 済んだ直後の見本。
 */
import type { ReleaseRes, RelStage, RelStageState } from "../api/types";

const STAGES: [string, string][] = [["d1", "D1"], ["worker", "Worker"], ["tsc", "型"], ["guard", "見張り"], ["build", "作り"], ["preguard", "出す前の見張り"], ["upload", "上げ"], ["verify", "版の確認"], ["push", "push"]];
const T0 = Date.now() - 13 * 60e3; // 13 分前に始めた形
const OPEN = Date.now();

export function fakeRelease(q: URLSearchParams): ReleaseRes {
  const marked = q.has("releasing");
  if (!marked && !q.has("reldone")) return { marked: false, markAt: null, found: true, sig: "none", ver: "0.1.879", done: true, stages: STAGES.map(([id, ja]) => ({ id, ja, state: "done" })), startedAt: T0 - 86400e3, endedAt: T0 - 86000e3, lines: [] };
  const sec = (Date.now() - OPEN) / 1000;
  const done = q.has("reldone");
  const stop = q.has("relstop");
  // 上げの段から始めて、上げが 154 に届いたら版の確認へ
  const n = stop ? 0 : done ? 154 : Math.min(154, 51 + Math.floor(sec * 9));
  const cur = done ? -1 : stop ? 5 : n < 154 ? 6 : 7;
  const st = (i: number): RelStageState => (done || i < cur ? (i === 0 ? "skip" : "done") : i === cur ? (stop ? "fail" : "run") : "wait");
  const stages: RelStage[] = STAGES.map(([id, ja], i) => ({ id, ja, state: st(i) }));
  const lines = [
    { hm: "14:44", text: "準備に入った" },
    { hm: "14:44", text: "server/live deploy 済み Version 6c140499" },
    { hm: "14:45", text: "型チェック済み rc=0" },
    { hm: "14:45", text: "commit 済み、deploy:web 開始" },
    ...(stop ? [{ hm: "14:57", text: "詰まり: 出す前の見張りで止まった (daily-topic 比べが VITE_SIGNAL で落ちた、出てない)" }] : []),
    ...(cur === 7 ? [{ hm: "14:58", text: "Web deploy 済み Version 4a32bd44、版確認・push へ" }] : []),
    ...(done ? [{ hm: "14:58", text: "Web deploy 済み Version 4a32bd44、版確認・push へ" }, { hm: "14:59", text: "済み 全部 (push・後片付け)" }] : []),
  ];
  return {
    marked: !done, markAt: T0, found: true, sig: `${cur}|${n}|${stop}`, ver: "0.1.880", stages, current: cur >= 0 ? STAGES[cur][0] : null,
    upload: stop ? null : { n, m: 154 }, stopped: stop ? "[出す前の見張り] 止めました: daily-topic が落ちた: Cannot read properties of undefined (reading 'VITE_SIGNAL')" : null,
    done, board: { now: done ? "全部済み" : stop ? "止まり" : "deploy:web", stuck: stop ? "出す前の見張り" : "なし", updated: "14:58" },
    startedAt: T0, endedAt: done ? T0 + 15 * 60e3 : null, lastAt: Date.now() - 30e3, lines, tries: stop ? 2 : 1,
  };
}
