/** 済んだ・失敗の知らせ (命令の行の右の端に 1 行。8 秒の待ちがある間はそちらが先) */
import { reactive } from "vue";

export type NoticeTone = "ok" | "err" | "info";
export const notice = reactive({ seq: 0, text: "", id: "", tone: "ok" as NoticeTone, at: 0 });

let timer: ReturnType<typeof setTimeout> | null = null;
export function say(text: string, tone: NoticeTone = "ok", id = "") {
  notice.seq++;
  Object.assign(notice, { text, id, tone, at: Date.now() });
  if (timer) clearTimeout(timer);
  // 失敗は読み終わるまで長めに残す
  timer = setTimeout(() => { notice.text = ""; }, tone === "err" ? 14000 : 8000);
}
export const sayErr = (e: unknown) => say(e instanceof Error ? e.message : String(e), "err");
