/**
 * キー (6b・6c): 全部の画面で同じ意味。今の画面が手を登録し (useViewKeys)、App が 1 つの keydown で配る。
 *   j/k 移る · e 済み (要望 = 返事なしで済み / 記事 = 出す) · x 落とす (箱) / 隠す (記事) · h 保留 · r 返事の欄へ
 *   z 元に戻す (8 秒の待ち) · / 探す · Ctrl+K 命令窓 · Ctrl+Enter 置く · Esc やめる
 * 入力欄の中では j/k などの 1 字のキーを効かせない。確かめの窓・命令窓が開いている間は窓の側が受ける。
 */
import { onBeforeUnmount, onMounted, reactive } from "vue";
import { confirmState } from "./confirm";
import { undoLast } from "./queue";

export type KeyName = "j" | "k" | "e" | "x" | "h" | "r" | "submit";
export type KeyMap = Partial<Record<KeyName, () => void>>;

export const ui = reactive({
  palette: false,
  /** 今の画面の探す欄 (/ で焦点) */
  searchEl: null as HTMLInputElement | null,
  /** 今の画面の手 (目次の下のキーの一覧にも使う) */
  keys: {} as KeyMap,
  help: [] as [string, string][],
});

export function useViewKeys(map: KeyMap, help: [string, string][]) {
  onMounted(() => { ui.keys = map; ui.help = help; });
  onBeforeUnmount(() => { if (ui.keys === map) { ui.keys = {}; ui.help = []; } });
}

function typing(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

export function onGlobalKey(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!confirmState.open) ui.palette = !ui.palette;
    return;
  }
  if (confirmState.open || ui.palette) return; // 窓の側で受ける
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    if (ui.keys.submit) { e.preventDefault(); ui.keys.submit(); }
    return;
  }
  if (e.key === "Escape" && typing(e.target)) { (e.target as HTMLElement).blur(); return; }
  if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "/") { e.preventDefault(); ui.searchEl?.focus(); return; }
  if (e.key === "z") { e.preventDefault(); undoLast(); return; }
  const k = e.key as KeyName;
  const fn = ui.keys[k];
  if (fn && ["j", "k", "e", "x", "h", "r"].includes(k)) { e.preventDefault(); fn(); }
}
