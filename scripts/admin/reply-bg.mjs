/**
 * admin/reply-bg.mjs — 返事の裏の分 (R-20、オーナー 12-06「もうこれ印を置いたで済みにしていいよ…エラーになったら済みリスト赤くしたらいいよ」)。
 *   画面の「返事を置く」は印 (txt、静かな返事は put) まで済んだら返し、残り (合図の出し signal・確かめ verify) はここで裏の列 1 本に積んで 1 つずつ回す (Y-111)。
 *   様子は { id: { kind, state: run|ok|err, at, rest, error?, stoppedAt? } } を手元の reply-bg.json に控える (GET /api/reply/bg)。
 *   立ち上げの時に run のまま残っていた物 = 前のサーバーが途中で止まった → 止まった扱い (「続きから」で見直す)。読めた (ok) は 10 分で消す。
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ADMIN_DIR, ensureDir } from "./log.mjs";

const file = () => join(ADMIN_DIR, "reply-bg.json");
const KEEP_OK_MS = 10 * 60e3;
let state = null;
let chain = Promise.resolve();
let running = 0;

function load() {
  if (state) return state;
  try { state = existsSync(file()) ? JSON.parse(readFileSync(file(), "utf8")) ?? {} : {}; } catch { state = {}; }
  let changed = false;
  for (const v of Object.values(state)) {
    if (v.state === "run") { Object.assign(v, { state: "err", error: "管理画面が止まった時に裏の合図・確かめの途中だった (「続きから」で見直す)", stoppedAt: v.rest?.[0] ?? null }); changed = true; }
  }
  if (changed) save();
  return state;
}
function save() {
  const now = Date.now();
  for (const [id, v] of Object.entries(state)) if (v.state === "ok" && now - v.at > KEEP_OK_MS) delete state[id];
  ensureDir();
  writeFileSync(file(), JSON.stringify(state));
}

/** 段の控え (reply-put の reply-<id>.json) から済んだ段を読む。無ければ台本の「済み: x」の言葉から */
function doneSteps(id, said) {
  try {
    const f = join(ADMIN_DIR, `reply-${id}.json`);
    if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8"))?.done ?? [];
  } catch { /* 下へ */ }
  return said.filter((m) => m.startsWith("済み: ")).map((m) => m.slice(4));
}

/** 画面の読み (GET /api/reply/bg) */
export function bgList() {
  load();
  return state;
}
/** 裏の分が回っている・待っている (再起動・使わない時の止めはこれを待つ) */
export const bgBusy = () => running > 0;
export const bgRunning = (id) => load()[id]?.state === "run";
/** 全部の段がその場で済んだ時 (手元の D1 など) は前の様子を消す */
export function bgClear(id) {
  if (load()[id]) { delete state[id]; save(); }
}

/** 印の前 (表の分) で止まったが KV には置けた = 済みのリストに入る物も赤くする */
export function bgFail(id, kind, rest, stoppedAt, error) {
  load();
  state[id] = { kind, state: "err", at: Date.now(), rest, stoppedAt, error: String(error ?? "").slice(0, 400) };
  save();
}

/**
 * 残りの段 rest を裏の列に積む。run(say) = 台本の続き (replyPut の resume)。after() = 済んだ・止まった後に控えを捨てる等
 * 返り = 積んだ時の様子 (画面へそのまま返す)
 */
export function bgStart(id, kind, rest, run, after = () => {}) {
  load();
  state[id] = { kind, state: "run", at: Date.now(), rest };
  save();
  running++;
  const said = [];
  chain = chain.then(async () => {
    try {
      await run((m) => said.push(String(m)));
      state[id] = { kind, state: "ok", at: Date.now(), rest: [] };
    } catch (e) {
      const done = doneSteps(id, said);
      state[id] = { kind, state: "err", at: Date.now(), rest: rest.filter((x) => !done.includes(x)), stoppedAt: rest.find((x) => !done.includes(x)) ?? null, error: String(e?.message ?? e).slice(0, 400) };
    } finally {
      running--;
      save();
      try { after(); } catch { /* 控えを捨てるだけ */ }
    }
  });
  return state[id];
}
