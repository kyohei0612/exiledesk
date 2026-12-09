/**
 * forge-pick.ts — 1.0 のフォージマーク・ブラッドマーク (E-43・E-43a、開発版 flag mark100) の画面の手 (M-18b・M-18c)。
 * オーナー 12-09「冒涜の発現みたいな感じでリフォージってボタンに」「カレンシーを付けたらまずフォージマークをクリックやタップで選択してリフォージボタン押せるように」
 * 「リフォージマークはオレンジ色のゲーム仕様で」「2手まで選べるでいい」「3つまでいけんのかね」。
 * 2 手はどちらも普通の打つ手 (工程・費用・1 手戻す): 印 = 素材の鍵 mark:<名前> + hint.remove (選んだ MOD、もう一度で外れる)、リフォージ = 鍵 REFORGE。
 * 印は品の StageMod.mark を見る (画面に持たない)。打てるか・選べる MOD・印の上限はエンジン (apply-mark.ts) の答えだけ (G-06)。
 * 順 (オーナー 12-09「カレンシー付けたらリフォージを選んでくださいとかの方が動きとしてはいいかな　いま持った瞬間選べみたいなかんじだからな」):
 * 素材を持つ (普通の持つ手) → アイテムのカードを押す = 「付けた状態」(画面だけ、手は打たない) → MOD を押すと印の手 1 手 → 付けた状態のまま次の MOD を押せる
 * (オーナー 12-09「2個目の挙動がなんかキャンセルはいるんか知らんけどかくるんだけど」。前は印ごとに持つ手へ戻り、2 つ目の押しは付け直しに食われて札・マウスの絵・灰色の行が出入りした)。
 * やめるのはカードの MOD 以外をもう一度押す・Esc・リフォージ・棚の同じ素材 (離す)・帯の「やめる」。
 */
import { computed, shallowRef, watch } from "vue";
import { craftStage as s } from "../craft-stage";
import { isMark, markBlock, markTargets, pendingMarks, reforgeBlock, REFORGE } from "../../services/craft-stage/apply-mark";
import type { StageMod } from "../../services/craft-stage/engine";
import { tr } from "../../i18n/lang";
import { playSfx } from "../../utils/sfx";

/** 付けた音 (オーナー 12-09「1発目カレンシーつけたら音鳴らんとわかりずらいよねついてるのかどうか」): 打つ音 (印・リフォージは orb) と聞き分けられるよう、品にはめるルーンの音を小さめに。切る設定・重ねないは playSfx のまま */
const playAttachSfx = (): void => playSfx("rune", 0.6);

/** 印の素材を持っていて、今の品に使える (持っているだけ。カードは普通の持つ手)。使えない時は null = 普通の持つ手 (カードを押すと理由、M-41) */
export const forgeHeldKey = computed((): string | null => {
  const k = s.held.value, it = s.item.value;
  if (!k || !it || s.replay.value || !isMark(k)) return null;
  return markBlock(it, k) ? null : k;
});
/** 付けた時の素材と品 (画面だけの状態)。持ち替え・品が替わる (1 手戻す・別の品) と自然に外れる。印の手 (forgeToggle) だけは新しい品へ付け替えて続ける */
const armed = shallowRef<{ key: string; item: object } | null>(null);
// 持ち替え・離す・品が替わる (1 手戻す・別の品) で付けた状態を捨てる。残すと、離して同じ素材を持ち直した時や 1 手戻して前の品に戻った時に付けた状態が生き返った。
// 印の手の後は forgeToggle が先に armed を新しい品へ付け替えるので、ここでは一致して残る
watch([() => s.held.value, () => s.item.value], ([h, it]) => { const a = armed.value; if (a && (a.key !== h || a.item !== it)) armed.value = null; });
/** 素材をアイテムに付けた状態 (= カードの MOD を押して印を付ける状態) の素材の鍵。付けていなければ null */
export const forgeKey = computed((): string | null => {
  const a = armed.value, k = forgeHeldKey.value;
  return a && k && a.key === k && a.item === s.item.value ? k : null;
});
/** カードを押した: 印の素材を持っていれば打たずに付けた状態へ (true = 受けた、付けた音を鳴らす)。付けた状態ならそのまま受ける */
export function forgeAttach(): boolean {
  const k = forgeHeldKey.value, it = s.item.value;
  if (!k || !it) return false;
  // 付けた音は付けていない所から付けた時だけ (付けた状態で受け直す時は鳴らさない。M-18b)
  if (!forgeKey.value) playAttachSfx();
  armed.value = { key: k, item: it };
  return true;
}
/** 付けた状態をやめる (何も減らない、素材は持ったまま)。Esc・カードの外・付けた後にもう一度カードを押す (オーナー 12-09「キャンセルももっかい押したらキャンセルしたい」)。やめたら true */
export function forgeDisarm(): boolean {
  if (!forgeKey.value) return false;
  armed.value = null;
  return true;
}

/** 印を付けられる MOD (エンジンの markTargets。印の付いた MOD も入る = もう一度で外せる) */
const targets = computed((): readonly StageMod[] => {
  const k = forgeKey.value, it = s.item.value;
  return k && it ? markTargets(it, k) : [];
});
export const forgeCanPick = (m: StageMod): boolean => targets.value.includes(m);
/** リフォージ待ちの印 (品の StageMod.mark、固定はまだ) */
export const isPendingMark = (m: StageMod): boolean => !!m.mark && !m.fractured;
/** 品のリフォージ待ちの印 (エンジンの pendingMarks) */
export const forgePending = computed((): StageMod[] => (s.item.value && !s.replay.value ? pendingMarks(s.item.value) : []));

/** 素材の手に選んだ MOD を渡して打つ (カオスの指名と同じ ApplyHint.remove)。hint は state/craft-stage.ts の use が受ける口 */
type UseWithHint = (key: string | null, opts: { quiet?: boolean; hint?: { remove?: string } }) => void;

/** MOD を押した: 選べる MOD なら素材の手で印を付ける / 外す (1 手)。選べない MOD は理由を返す */
export function forgeToggle(m: StageMod): string | null {
  const k = forgeKey.value;
  if (!k) return null;
  if (!forgeCanPick(m)) return tr("この MOD には印を付けられない", "This modifier can't be marked");
  const use: UseWithHint = s.use, before = s.item.value;
  use(k, { hint: { remove: m.modId } });
  // 付けた状態のまま次の印へ (M-18b)。打てなかった時 (上限など) は品が替わらず、理由はエンジンの答えが s.use の外れで出る
  const it = s.item.value;
  if (it && it !== before && armed.value && s.held.value === k) armed.value = { key: k, item: it };
  return null;
}

/** 「リフォージ」の欄を出すか (素材をアイテムに付けた時・品に印が待っている時。持っただけでは出さない = オーナー 12-09「持った瞬間したのリフォージを表示するのではなく付けてから」) */
export const forgeShown = computed(() => !!forgeKey.value || forgePending.value.length > 0);
/** 「リフォージ」が押せない理由 (エンジンの reforgeBlock、null = 押せる) */
export const forgeWhy = computed((): string | null => (s.item.value ? reforgeBlock(s.item.value) : null));
/** リフォージ: 印の MOD を全部固定にする手 (REFORGE) を普通の打つ手で */
export function forgeReforge(): void {
  if (forgeWhy.value) return;
  armed.value = null; // リフォージで付けた状態を終える (M-18b)
  s.use(REFORGE);
}
