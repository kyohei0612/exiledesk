/**
 * tut-rule-table.ts — シミュのチュートリアルの決まりの表 (12-04、決まりの機械管理を tutorial.md へ広げる。オーナー 12-03 夜「機械的に管理しようルールを全て」)。
 * 紙 docs/spec/tutorial.md の T-21 の表 (道 19 段) と「済みの判定」の表は、この表と src/data/sim-tutorial.json から台本 scripts/tut-rule-table.mjs が作る。
 * 紙の印の間は手で書き換えない。手順を足す・外す時は JSON とこの表の両方を直す (並びが違えば台本が止める)。
 * 実行時の import は無い (台本が node で直に読む)。型だけ tut-data から
 */
import type { TutStepDef } from "./tut-data";

/** 手順の種類 */
export type TutKind = TutStepDef["kind"];

/**
 * 種類ごとの「済み」の判定の言葉 (T-10。判定の中身は use-sim-tutorial.ts の DONE、同じ種類を全部書かないと型が通らない)。
 * 札の「n / 全部」の n = 並びの頭から見て最初の済んでいない手順
 */
export const DONE_RULES: Record<TutKind, { done: string; code: string }> = {
  pick: { done: "完成形の MOD にその MOD がその段・その付け方で入っている", code: "pickOk" },
  goal: { done: "完成形が 4 つとも付け方どおりでほかに無く、始め方をもう聞いた か 始め方の窓が開いている", code: "goalOk・startAskOpen" },
  start: { done: "始め方を聞いた・「フラクチャー済みから」・✦ の印がスペル +3 に付いている", code: "startOk" },
  hand: { done: "役の箱に同じ手 (カレンシー・お告げ・☑ の狙いの当たり・狙い無し・残したい MOD・発現) が付いている。または foldTo の役へ ↩ で畳まれた", code: "handMatches" },
  done: { done: "役の箱が「完成」", code: "box.done = main" },
  fail: { done: "役の箱が「失敗」", code: "box.done = fail" },
  unset: { done: "帯の「次へ」を押した か cj にもう手がある", code: "barUsed" },
  test: { done: "最終チェックを押して ✓ 合格が出ている か 100 人回した", code: "testPressed・[data-tree-test-ok]・ran" },
  run: { done: "済みにしない (最後の段。まとめの後は札の「終わる」)", code: "—" },
  end: { done: "済みにしない", code: "—" },
  note: { done: "札の「次へ」で済ませた", code: "notesDone" },
};

/**
 * T-21 の道の表の 1 段 (並びは T-20 の教える順)。step = JSON の手順の id (並びは JSON と同じ順でないと台本が止める)。out = 並びから外した段の訳 (T-21d)。
 * box は JSON の手順に箱 (役) がある時はその役 (start は「スタート」) と同じでないと台本が止める
 */
export type TutRow = { n: number; teach: string; box: string; press: string; result: string } & ({ step: string; out?: never } | { out: string; step?: never });

export const TUT_ROWS: TutRow[] = [
  { n: 1, step: "pick-spell", teach: "完成形の MOD (フラクチャー)", box: "完成形の設定の MOD 一覧", press: "「全てのスペルスキルのレベル +3」の行 → T1 の「付ける」→「フラクチャー」", result: "✦ の印 (S-10・S-10b)" },
  { n: 2, step: "pick-spirit", teach: "完成形の MOD (ふつう)", box: "同じ", press: "「スピリット」の行 → T1 の「付ける」→「ふつう」", result: "狙い (S-04)" },
  { n: 3, step: "pick-cast", teach: "完成形の MOD (冒涜)", box: "同じ", press: "「キャストスピード」の行 → T1 の「付ける」→「冒涜」", result: "付け方の覚え (Aim.via、判定は同じ、S-10b)" },
  { n: 4, step: "pick-ward", teach: "完成形の MOD (エッセンス)", box: "同じ (エッセンスの節)", press: "「ルーンの合金 (最大ルーンワード)」の行 → 「付ける」→「ふつう」", result: "クラフト MOD は「ふつう」(S-10b)" },
  { n: 5, step: "goal", teach: "完成形の決め", box: "完成形の設定", press: "「決めた」", result: "品質の欄は無く「決めた」だけ (S-31i)" },
  { n: 6, step: "start", teach: "始め方 ✦", box: "始め方の窓", press: "✦ スペル +3 の ☑ と「フラクチャー済みから」→ 始める", result: "スタート = ✦ だけのレア (S-12〜S-14)" },
  { n: 7, step: "start-exalt", teach: "狙い無しの手", box: "スタート", press: "＋ → 高貴 → 狙い無し → カード", result: "打った後 (プレ) p / 打った後 (サフィ) q (側ごと、S-23・S-65)" },
  { n: 8, step: "p-chaos", teach: "カオスで狙う", box: "p", press: "＋ → カオス → ☑ スピリット → カード", result: "スピリット sp / 外れ 2 つ = 自動の ↩ (p・q へ)" },
  { n: 9, out: "兄弟枠 (S-190d)", teach: "同じ手", box: "q", press: "＋ → カオス → ☑ スピリット → カード", result: "スピリットは sp に統合、外れは自動の ↩。8 段目で自動で済み、並びから外れる (T-21d ①)" },
  { n: 10, step: "sp-bone", teach: "骨で冒涜・発現", box: "sp", press: "＋ → 保存された鎖骨 → 右手のネクロマンシー → ☑ キャストスピード → アビスの反響 → カード", result: "キャスト c / 外れ cj (S-32・S-38)" },
  { n: 11, step: "c-exalt", teach: "消える役を足す", box: "c", press: "＋ → 高貴 → 狙い無し → カード", result: "打った後 f" },
  { n: 12, step: "f-ward", teach: "合金で〆", box: "f", press: "＋ → ルーンの合金 (残したい MOD は既定のスピリット) → カード", result: "当たり w / 狙いが消えた wl (S-29・S-27d)" },
  { n: 13, step: "done", teach: "完成", box: "w", press: "「完成にする」(木が一望 = 75% 未満で箱のボタンが出ていなければ先に右下の ＋ で広げる、「完成にする」が木の枠の外なら木をつかんで出す。11-16)", result: "完成 (S-54)、帯の「未設定 n つ」" },
  { n: 14, step: "cj-dex", teach: "外れをエッセンスで置き換え", box: "cj", press: "帯の「次へ」→ ＋ → 無限のパーフェクトエッセンス → カード", result: "外れ (エッセンス) ce" },
  { n: 15, step: "ce-bone", teach: "骨の打ち直し (輪)", box: "ce", press: "＋ → 10 と同じ手", result: "キャスト ch は c へ・外れは cj へ、どちらも自動の ↩ (T-21d ⑤)" },
  { n: 16, out: "完成への道の結果もまとめる (S-50e)", teach: "同じ手でまとめる", box: "ch", press: "帯の「次へ」→ ＋ → 高貴 → 狙い無し → カード (11 と同じ手)", result: "15 段で自動の ↩ になり、並びから外れる (T-21d ⑤)" },
  { n: 17, step: "wl-annul", teach: "消して作り直す", box: "wl", press: "帯の「次へ」→ ＋ → 消去 (残したい MOD 無し) → カード", result: "外れが消えた 2 つ、続きの消去と ↩ (p・q へ) は自動 (S-28g)" },
  { n: 18, step: "test", teach: "最終チェック", box: "回す帯", press: "「最終チェック」→ ✓ 合格を待つ", result: "合格まで「100 人回す」は押せない (S-70)" },
  { n: 19, step: "run", teach: "100 人と結果", box: "回す帯", press: "「100 人回す」→ 結果のまとめ → 「終わる」", result: "完成の割合・費用 (S-01 の 4 段目)" },
];
