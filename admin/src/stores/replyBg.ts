/**
 * 返事の裏の合図・確かめ (R-20、オーナー 12-06「もうこれ印を置いたで済みにしていいよ…エラーになったら済みリスト赤くしたらいいよ」)。
 *   返事は印まで済んだら済みのリストへ行き、残りはサーバーが裏で回す。ここは GET /api/reply/bg を回っている間だけ 3 秒ごとに読み、
 *   済んだ・止まった時に知らせて一覧を読み直す。止まった物 (err) は済みのリストの行が赤くなり、その行から「続きから」を押せる。
 */
import { computed, watch } from "vue";
import { api } from "../api/client";
import type { ReplyBg, ReplyResult } from "../api/types";
import { loadState, res } from "./app";
import { say } from "./notice";

export const bgMap = computed<Record<string, ReplyBg>>(() => res.rbg.data.value ?? {});
export const bgOf = (id: string): ReplyBg | null => bgMap.value[id] ?? null;
/** 行の様子: 回っている・止まった (読めた・無しは null) */
export const bgMark = (id: string): "run" | "err" | null => { const b = bgOf(id); return b?.state === "run" || b?.state === "err" ? b.state : null; };
/** 止まった数 (済みのリストの見出しに赤で出す) */
export const bgErrs = (kind: ReplyBg["kind"]) => Object.values(bgMap.value).filter((b) => b.kind === kind && b.state === "err").length;
export const STEP_JA: Record<string, string> = { put: "返事を置く", txt: "印を付ける", signal: "合図のサイトを出す", verify: "本番で読めたかの確かめ" };

let timer: ReturnType<typeof setTimeout> | null = null;
async function tick() {
  timer = null;
  const before = { ...bgMap.value };
  await res.rbg.load();
  let changed = false;
  for (const [id, v] of Object.entries(bgMap.value)) {
    if (before[id]?.state !== "run" || v.state === "run") continue;
    changed = true;
    if (v.state === "ok") say(`返事 ${id} は本番で読めました (裏の確かめ済み)`, "ok", id);
    else say(`返事 ${id} の裏の${STEP_JA[v.stoppedAt ?? ""] ?? "確かめ"}で止まりました — 済みのリストの赤い行から「続きから」`, "err", id);
  }
  if (changed) void Promise.all([res.feedback.load(), res.box.load(), res.log.load()]);
  if (!timer && Object.values(bgMap.value).some((b) => b.state === "run")) timer = setTimeout(tick, 3000); // 読み直しの watch が先に積んでいたら二重にしない
}
/** 回っている物がある間だけ読む (返事を置いた時・続きからの後・開いた時) */
export function watchBg(soon = 1500) {
  if (timer) return;
  timer = setTimeout(tick, soon);
}
watch(() => res.rbg.data.value, (d) => { if (d && Object.values(d).some((b) => b.state === "run")) watchBg(3000); });

/** 止まった行の「続きから」(POST /api/reply/resume = 台本の --resume。印まで済んでいれば即返り、残りはまた裏で) */
export async function resumeBg(id: string, kind: ReplyBg["kind"]): Promise<ReplyResult | null> {
  try {
    const r = await api.post<ReplyResult>("/api/reply/resume", { id, kind });
    if (r.ok) say(`続きから回しています · ${r.bg ? "残りは裏で確かめ" : "済み"}`, "ok", id);
    else say(r.error ?? "また止まりました", "err", id);
    await res.rbg.load();
    watchBg();
    void Promise.all([res.feedback.load(), res.box.load(), res.log.load(), loadState()]);
    return r;
  } catch (e) {
    say((e as Error).message, "err", id);
    return null;
  }
}
