/**
 * admin/req-state.mjs — 要望の「済み」と「返事を置いたが済みにしていない」の手元の印 (Y-120。本番へは書かない)
 *   done.json  = { <id>: 済みにした時刻 }       (返事なしで済み・返事を置いて済み・台本の済み)
 *   open.json  = { <id>: 返事を置いた時刻 }     (返事を置いた (残す) = 済みに送らない。済みにすると消える)
 *   見え方: 済み = done か「返事があり open に無い」(Y-120 の前に置いた返事は済みのまま)。返事あり・open・done 無し = 「返事済み・まだ」。
 *   書く口はここ 1 か所: 管理画面 (write.mjs の done・doneBulk)・返事の台本 (reply-put.mjs の put の後)・ブラックの台本 (scripts/req-done.mjs)。
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ADMIN_DIR, ensureDir, logBefore, logDone } from "./log.mjs";

const parse = (s) => { try { return JSON.parse(s) ?? {}; } catch { return {}; } };
export const doneFile = () => join(ADMIN_DIR, "done.json");
export const openFile = () => join(ADMIN_DIR, "open.json");
export const readDone = () => (existsSync(doneFile()) ? parse(readFileSync(doneFile(), "utf8")) : {});
export const readOpen = () => (existsSync(openFile()) ? parse(readFileSync(openFile(), "utf8")) : {});
const save = (f, o) => { ensureDir(); writeFileSync(f, JSON.stringify(o)); };

/** 済みにする・外す (外した物は「返事済み・まだ」か「返事なし」に戻る)。記録に 1 行 (kind done、記録から戻せる) */
export function setDone(ids, on, by = "admin", what = "") {
  return setDoneMap(Object.fromEntries(ids.map((id) => [id, on])), by, what || `要望 ${ids.length} 件を${on ? "済みに" : "済みから外す"}`);
}

/** id ごとに済み (true)・外す (false) を決めて書く。記録から戻す (write.mjs の undo の kind done) もここを通る */
export function setDoneMap(want, by, what) {
  const d = readDone(), op = readOpen();
  const ids = Object.keys(want);
  const before = Object.fromEntries(ids.map((id) => [id, !!d[id]]));
  const logId = logBefore({ by, kind: "done", what, target: "done.json", before, after: Object.fromEntries(ids.map((id) => [id, !!want[id]])) });
  for (const id of ids) {
    const on = !!want[id];
    if (on) { d[id] = d[id] ?? Date.now(); delete op[id]; }
    else { delete d[id]; op[id] = op[id] ?? Date.now(); } // 外した返事済みの物は「返事済み・まだ」へ (返事なしの物は open があっても見え方は変わらない)
  }
  save(doneFile(), d); save(openFile(), op);
  logDone(logId, true);
  return logId;
}

/** 返事を置いた直後 (put が通った後): done = true なら済みへ、false なら「返事済み・まだ」に残す */
export function afterReply(id, done) {
  const d = readDone(), op = readOpen();
  if (done) { d[id] = d[id] ?? Date.now(); delete op[id]; }
  else { delete d[id]; op[id] = Date.now(); }
  save(doneFile(), d); save(openFile(), op);
}
