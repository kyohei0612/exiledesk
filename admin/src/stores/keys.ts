/**
 * キー (全部の中身で同じ意味): j / k 次・前 · 1〜4 計器 · r 返事の欄 · Ctrl+Enter 確かめの窓 → 置く · Esc やめる ·
 * e 済み (要望 = 返事なしで済み / 記事 = 出す) · h 保留 · x 落とす (箱) / 隠す (記事) · z 元に戻す (8 秒の待ち) ·
 * / か Ctrl+K 命令の行 (探す)。
 * 真ん中の中身が手を登録し (useViewKeys)、App が 1 つの keydown で配る。入力欄の中では 1 字のキーを効かせない。
 * 確かめの窓が開いている間は窓の側が受ける。
 */
import { onBeforeUnmount, onMounted, reactive } from "vue";
import { confirmState } from "./confirm";
import { undoLast } from "./queue";
import { back, goKind, step } from "./console";

export type KeyName = "j" | "k" | "e" | "x" | "h" | "r" | "submit";
export type KeyMap = Partial<Record<KeyName, () => void>>;

export const ui = reactive({
  /** 命令の行の入力欄 (Ctrl+K・/ で焦点) */
  cmdEl: null as HTMLInputElement | null,
  /** 今の中身の手 (命令の行のキーの一覧にも使う) */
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
  if (confirmState.open) return; // 窓の側で受ける
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (document.activeElement === ui.cmdEl) ui.cmdEl?.blur(); else ui.cmdEl?.focus();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    if (e.target === ui.cmdEl) return; // 命令の行は自分で受ける
    if (ui.keys.submit) { e.preventDefault(); ui.keys.submit(); }
    return;
  }
  if (e.key === "Escape") {
    if (typing(e.target)) { (e.target as HTMLElement).blur(); return; }
    void back();
    return;
  }
  if (typing(e.target) || e.ctrlKey || e.metaKey || e.altKey || e.repeat && !"jk".includes(e.key)) return;
  if (e.key === "/") { e.preventDefault(); ui.cmdEl?.focus(); return; }
  if (e.key === "z") { e.preventDefault(); undoLast(); return; }
  if ("1234".includes(e.key) && e.key.length === 1) { e.preventDefault(); void goKind((["req", "box", "post", "log"] as const)[Number(e.key) - 1]); return; }
  const k = e.key as KeyName;
  const fn = ui.keys[k] ?? (k === "j" ? () => void step(1) : k === "k" ? () => void step(-1) : undefined);
  if (fn && ["j", "k", "e", "x", "h", "r"].includes(k)) { e.preventDefault(); fn(); }
}
