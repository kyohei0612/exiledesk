/**
 * キー: 0 入口 · 1〜6 タブ (要望・バグ / クラフト箱 / お題の予定 / 記事 / 記録 / スイッチ) · j / k 行の次・前 · r 返事の欄 · Ctrl+Enter 確かめの窓 → 置く ·
 * e 済み (要望 = 返事なしで済み、選んだ物があればまとめて / 記事 = 出す) · h 保留 · x 選ぶ (要望の一覧) / 落とす (箱) / 隠す (記事) ·
 * Ctrl+A 全部を選ぶ (要望の一覧) · Esc 選びを外す → やめる · z 元に戻す (8 秒の待ち) · / か Ctrl+K 命令の行 (探す)。
 * ページの部品が手を「層」で登録し (useViewKeys)、App が 1 つの keydown で配る。層は prio の高い順・新しい順に聞き、
 * 手が false を返したら次の層へ回す (例: 要望の一覧の e は選んだ物が無ければ 1 件の e へ)。入力欄の中では 1 字のキーを効かせない。
 * 確かめの窓が開いている間は窓の側が受ける。
 */
import { computed, onBeforeUnmount, onMounted, reactive } from "vue";
import { confirmState } from "./confirm";
import { undoLast } from "./queue";
import { back, goPage, PAGES } from "./console";

export type KeyName = "j" | "k" | "e" | "x" | "h" | "r" | "submit" | "selAll" | "esc";
/** false を返すと次の層へ回す */
export type KeyMap = Partial<Record<KeyName, () => unknown>>;
interface Layer { id: number; map: KeyMap; help: [string, string][]; prio: number }

export const ui = reactive({
  /** 命令の行の入力欄 (Ctrl+K・/ で焦点) */
  cmdEl: null as HTMLInputElement | null,
  layers: [] as Layer[],
});
let seq = 0;

export function useViewKeys(map: KeyMap, help: [string, string][], prio = 0) {
  const id = ++seq;
  onMounted(() => { ui.layers.push({ id, map, help, prio }); });
  onBeforeUnmount(() => { const i = ui.layers.findIndex((l) => l.id === id); if (i >= 0) ui.layers.splice(i, 1); });
}

const ordered = () => [...ui.layers].sort((a, b) => b.prio - a.prio || b.id - a.id);
/** その手を層の順に聞く。誰かが受けたら true */
export function runKey(k: KeyName): boolean {
  for (const l of ordered()) { const f = l.map[k]; if (f && f() !== false) return true; }
  return false;
}
export const hasKey = (k: KeyName) => ui.layers.some((l) => !!l.map[k]);
/** 命令の行の下のキーの一覧 (同じキーは上の層の物だけ) */
export const keyHelp = computed(() => {
  const seen = new Set<string>();
  const out: [string, string][] = [];
  for (const l of ordered()) for (const h of l.help) if (!seen.has(h[0])) { seen.add(h[0]); out.push(h); }
  return out;
});

function typing(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el) return false;
  // チェック・ラジオは字を打たないので、押した後もキー (x・Ctrl+A・Esc…) を効かせる
  if (el.tagName === "INPUT") return !["checkbox", "radio", "button"].includes((el as HTMLInputElement).type);
  return el.isContentEditable || ["TEXTAREA", "SELECT"].includes(el.tagName);
}

export function onGlobalKey(e: KeyboardEvent) {
  if (confirmState.open) return; // 窓の側で受ける
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (document.activeElement === ui.cmdEl) ui.cmdEl?.blur(); else ui.cmdEl?.focus();
    return;
  }
  if (mod && e.key === "Enter") {
    if (e.target === ui.cmdEl) return; // 命令の行は自分で受ける
    if (hasKey("submit")) { e.preventDefault(); runKey("submit"); }
    return;
  }
  if (e.key === "Escape") {
    if (typing(e.target)) { (e.target as HTMLElement).blur(); return; }
    if (!runKey("esc")) void back();
    return;
  }
  if (typing(e.target) || e.altKey) return;
  if (mod && e.key.toLowerCase() === "a") { if (hasKey("selAll")) { e.preventDefault(); runKey("selAll"); } return; }
  if (mod || (e.repeat && !"jk".includes(e.key))) return;
  if (e.key === "/") { e.preventDefault(); ui.cmdEl?.focus(); return; }
  if (e.key === "z") { e.preventDefault(); undoLast(); return; }
  if (e.key === "0") { e.preventDefault(); void goPage("home"); return; }
  if ("123456".includes(e.key) && e.key.length === 1) { e.preventDefault(); void goPage(PAGES[Number(e.key) - 1]); return; }
  const k = e.key as KeyName;
  if (["j", "k", "e", "x", "h", "r"].includes(k) && hasKey(k)) { e.preventDefault(); runKey(k); }
}
