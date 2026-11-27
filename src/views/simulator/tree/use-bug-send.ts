/**
 * use-bug-send.ts — カードの下の「不具合を送る」ボタンの状態 (送っている・送れなかった・待つ秒の数え下げ・札の字)。
 * 止まりのカード (TreeStopCards、S-72h) と予測不可のカード (TreeGoalStop、S-33e ⑨・スイッチ oddSend) で同じ。送る中身と数えは tree-bug-send
 */
import { onBeforeUnmount, ref } from "vue";
import { tr } from "../../../i18n/lang";
import { sendTreeBug, sentKeys, waitSec } from "./tree-bug-send";

export function useBugSend() {
  /** 送っている・送れなかったカード (鍵ごと) */
  const busy = ref<Record<string, "sending" | "error">>({});
  /** 待つ秒の数え下げ (待つ間だけ 1 秒ごとに数え直す) */
  const wait = ref(waitSec());
  let tick: ReturnType<typeof setInterval> | null = null;
  function startTick(): void {
    wait.value = waitSec();
    if (tick || wait.value <= 0) return;
    tick = setInterval(() => { wait.value = waitSec(); if (wait.value <= 0 && tick) { clearInterval(tick); tick = null; } }, 1000);
  }
  startTick();
  onBeforeUnmount(() => { if (tick) clearInterval(tick); });
  /** 送る (同じ鍵は 1 回だけ)。text は押した時に作る */
  async function send(key: string, box: string, text: () => string, odd?: string): Promise<void> {
    if (busy.value[key] === "sending" || sentKeys.value.has(key)) return;
    if (waitSec() > 0) { startTick(); return; } // 別のタブで送った等で待ちに入っていた時も数え下げを出す
    busy.value = { ...busy.value, [key]: "sending" };
    const r = await sendTreeBug(key, box, text(), odd);
    const rest = { ...busy.value };
    delete rest[key];
    busy.value = r.ok || "wait" in r ? rest : { ...rest, [key]: "error" };
    startTick();
  }
  const label = (key: string): string => sentKeys.value.has(key) ? tr("送りました", "Sent")
    : busy.value[key] === "sending" ? tr("送っています…", "Sending…")
    : wait.value > 120 ? tr(`あと ${Math.ceil(wait.value / 60)} 分`, `Wait ${Math.ceil(wait.value / 60)} min`) // 1 時間の上限の断り (Y-43b) は長い
    : wait.value > 0 ? tr(`あと ${wait.value} 秒`, `Wait ${wait.value}s`)
    : busy.value[key] === "error" ? tr("送れなかった・もう一度送る", "Not sent. Send again")
    : tr("不具合を送る", "Send bug");
  const disabled = (key: string): boolean => sentKeys.value.has(key) || busy.value[key] === "sending" || wait.value > 0;
  const title = (key: string): string | undefined => (wait.value > 0 && !sentKeys.value.has(key) ? tr("続けて送れるのは 3 回まで。前に送ってから 1 分あけると送れる", "You can send 3 in a row. Wait a minute after the last one") : undefined);
  return { send, label, disabled, title, sentKeys };
}
