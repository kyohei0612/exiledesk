/**
 * tree-model.ts — クラフトの道 (ツリー) の形と組み替え (2026-10-22 オーナー OK「UI の表面だけ作ってやるか」。設計 docs/org/simulator/notes/2026-10-22-manual-sim-design.md の 11)。
 *
 * 箱 = 打った結果 (始まり / 当たり / 外れ / 外れが消えた / 狙いが消えた)。箱の下の矢印 = 次に打つ手 (hand)、矢印の先に結果の箱が横に並ぶ (outs)。
 * 横に並んだ当たりは「どれか 1 つが叶う」。打つ手の種類で必ず付く結果の箱が決まり、消せない (外れの無い手は作れない、オーナー 10-22):
 *   足す手 (高貴) = 当たり + 外れ / 消す手 (消去) = 外れが消えた + 狙いが消えた / 入れ替える手 (カオス) = 当たり + 狙いが消えた + 外れ
 * 戻りの矢印 (back) = 既にある箱を指して、そこの手から続ける。完成 (done) は当たりの箱の印 (完成だけ。妥協は無し、完成か未完成か、オーナー 10-22)。
 * 計算 (100 人回す) はまだ繋がない。ここは形と組み替えだけ (関数は渡した doc を書き換える。1 つ戻すは use-tree.ts が写しで持つ)
 */

import { multiFracWhite, startRarity } from "./tree-model-start";
import type { TreeTune } from "./tree-tune";
import type { RecipeExample, RecipeOrphan, RecipePick } from "./tree-recipe-v1";
import type { DailyPast, TreeBuilt } from "./tree-built";
import type { StageItem } from "../../craft-stage/engine";
import { modIdSet, sameModId } from "../../craft-stage/engine";
import { effectOf } from "./tree-hands";
import { HAND_OUTS, type HandKindT } from "./tree-box-table";
import { gradeOnly, graftOuts, takeOuts } from "./tree-grade-keep"; import { hitSplitKey, plainToo } from "./tree-way-part";

/**
 * any = 狙い無しの手の結果 (何が付いても次へ進む「打った後」、オーナー 10-22 の適当打ち)。
 * pass = 品質だけ上げる手 (カタリスト) の後の通り抜け。画面には箱を描かず、打つ手の札の下に次の手の札 (か＋) をつなぐ
 * (オーナー 10-22「品質だけ上げるくだりがあるでしょ、オーブを打つだけの表示でいいから下に＋」)
 */
/** blocked = エッセンス / 合金が前の普通の MOD の低い段で塞がった (手は使わない・アイテムはそのまま、S-33e) */
export type OutKind = "hit" | "junk" | "junkGone" | "lost" | "any" | "pass" | "branch" | "blocked";
/** fracture = フラクチャーのオーブ (10-22 オーナー「フラクチャーする所から回す」。結果 = 狙いが ✦ になった / 外れが ✦ になった) */
export type HandKind = "add" | "remove" | "swap" | "spam" | "free" | "quality" | "essence" | "fracture";
/** 狙い: MOD と段 (tier = T 何以上、1 = T1 だけ)。フラクチャーの時は「その段」 */
export interface Aim { modId: string; tier: number; /** 同じ MOD が品に 2 つ以上並ぶ時の何番目か (残したい MOD の 2 つ目以降だけ 2・3…。①② は見分けの印だけで MOD としては同じ、hand D14) */ nth?: number; /** フラクチャーの印 (完成の狙いだけ。印の MOD のどれか 1 つが ✦ のレアからスタート、10-23 オーナー) */ fractured?: true;
  /** ✦ の印の狙いの普通側の段 (固定されなかった時に要る段、start E14・スイッチ fracDual)。無ければ tier と同じ。tier は ✦ 側 (フラクチャーの候補の段) */ plainTier?: number;
  /** 付け方の覚え (完成の狙いだけ、S-10b)。冒涜で付ける狙い。木の判定には使わない */ via?: "desecrated"; /** 置き石の印 (hand F14): 冒涜・発現の窓で選んだ MOD。完成形に同じ MOD があっても別の狙い (段は選んだ段、完成形の数えに入れない) */ stone?: true;
  /** 前の作りで完成形の品質のために自動で足したブリーチのエッセンスの MOD の印 (読むだけ。開く時に tree-migrate が狙いから外す、S-31 の撤回 11-07) */ forQuality?: true;
  /** 貼り付けで取り込んだ素の値 (完成の狙いだけ。完成形のカードにそのまま出す、段の中央でなく。段を替えたら外す、10-25 オーナー「コピペした時数値の変更が若干ある」) */ values?: number[]; /** いずれかの元素耐性の n 番 (S-10h、tree-ele-any) と数えない系統 (元素を決めた狙いの系統)・置いた「いずれか」全部の段 (厳しい順、エンジンの割り当て anyEleTiers へ) */ anyEle?: number; eleSkip?: readonly string[]; eleTiers?: readonly number[]; /** 「いずれか」の見本の数 (完成形のカードに同じ行を何行出すか、S-10h ⑪。見せるだけ。無ければ 1) */ show?: 2 | 3; /** 完成形のフラックス (TreeDoc.goalFlux) を掛ける狙いの印 (S-31k ⑥、スイッチ fluxOnly)。「付ける ⌄」でフラックスを選んだ狙いだけに付く */ flux?: true; /** 手の窓で「いずれか」を外して単体で選んだ火・冷気・雷 (元素を決めた手の狙い。「いずれか」の印を写さない、S-10h ⑩ use-ele-aims) */ eleOne?: boolean;
  /** 外した段の T (hand C15、スイッチ tierSkip): tier 以上のうちこの段は当たりでない (例 tier 3・skip [1] = T2・T3 だけ)。当て方はエンジンの skipTiers (aimTargetOf が渡す) */ skip?: number[] }
/** 外した段の並び (小さい順・重ね無し)。無ければ空 */
export const skipOf = (a: { skip?: readonly number[] }): number[] => [...new Set(a.skip ?? [])].sort((x, y) => x - y);
/**
 * 繰り返し (2026-10-22 オーナー「外れ・狙いが消えたの行き先に一番使うのがカオススパム」): 当たりのどれかが付くまで同じ手を打ち続ける。
 * max = 打つ回数の上限 (null = 上限なし)。今はカオススパムだけ画面に出すが、高貴をもう一度・消去にも同じ形で付けられる
 */
export interface Repeat { until: "hit"; max: number | null }
/** 1 手で ☑ の狙いが 2 つ以上付いた結果の鍵 `a:<modId>+<modId>` (「2 つとも付いた」の当たりの箱、hand C8。tree-outcome の withBoth が付ける) */
const BOTH = "a:";
export const bothKeyOf = (hits: readonly { modId: string }[]): string | undefined => { const ids = [...new Set(hits.map((a) => a.modId))].sort(); return ids.length > 1 ? `${BOTH}${ids.join("+")}` : undefined; };
/** 鍵の「同時に付いた狙い」の modId (無ければ []) */
export const bothOf = (key: string | undefined): string[] => key?.split(";").find((s) => s.startsWith(BOTH))?.slice(BOTH.length).split("+").filter(Boolean) ?? [];
/** 当たりの箱の狙いの一覧 (「どれか」の箱は anyOf、ほかは aim 1 つ) */
export const boxAims = (b: { aim: Aim | null; anyOf?: Aim[] }): Aim[] => (b.anyOf?.length ? b.anyOf : b.aim ? [b.aim] : []);
/** その箱が受ける結果の種類 (まとめた種類も) */
export const boxOuts = (b: { out: TreeBox["out"]; mergedOuts?: OutKind[] }): Array<TreeBox["out"]> => [b.out, ...(b.mergedOuts ?? [])];
/** 札の鍵 (同じ MOD + 同じ段以上 = 同じ札) */
export const aimKey = (a: Aim): string => `${a.modId}|${a.tier}${a.skip?.length ? `|x${skipOf(a).join(".")}` : ""}${a.stone ? "|s" : ""}${a.eleOne ? "|1" : ""}${a.nth ? `|n${a.nth}` : ""}`; // (hand D14) 同じ MOD の 2 つ目の札は別の鍵。単体で選んだ元素 (eleOne) は「いずれか」の借りた元素と別の鍵 (S-10h2 ②・根 3)
/** 打つ手: カレンシー + お告げ + (触媒の高貴の時) カタリストで品質を上げてから。repeat があれば当たるまで繰り返す */
export interface Hand {
  currency: string; omens: string[];
  /** 触媒の高貴の前に入れるカタリスト。品質はいつも今の最大まで (1 押しで)。quality = その箱の見本で入った品質、catalystCount = その時の個数 (費用の目安) */
  catalyst: string | null; quality: number; catalystCount?: number;
  /** 狙い無し (何が付いてもよい、空きを 1 つ埋めるだけ。結果は「打った後」の 1 つ、オーナー 10-22「適当打ちで MOD をただ追加する手」) */
  free?: boolean;
  repeat?: Repeat | null;
  /**
   * 消去の「残したい MOD」(手の窓の ☑、10-27 オーナー)。[] = 全部消えてよい = フラクチャー以外は外れ MOD、消去 1 回ごとの箱を直線に並べる (strip)。
   * ☑ があればその MOD が消えた = 狙いが消えた、残った = 外れが消えた (☑ の無い MOD は外れ MOD)。無い (前の版の木) = 木の狙いで分ける
   */
  keep?: Aim[];
  /** ヒネコラで持つ削減をこの枠では打たない (S-39 ②b、11-11 オーナー「打つOR打たないで決めて」): 結果は全部 1 つの「ハズレ (打たない)」箱 (品はそのまま・費用なし)。無ければ打つ */
  noUse?: true;
  /** ヒネコラで持つ削減をこの枠で打つ (S-39 ②b)。noUse も useHeld も無い前の木は、開いた時に既定 (低い = 打つ、同じ・高い = 打たない) にそろえる */
  useHeld?: true;
  /**
   * 予見の枠の次の持つ手 (S-39 ⑧、スイッチ heldMulti、11-11 オーナー「おｋ」): 持った手のハズレ箱 (どれも出なかった) に置いた手を、打つのでなく持つ = もう 1 つ予見で見る。
   * 人は先の手から順に予見の結果を見て、最初に狙いが出た手を使う。無ければ打つ手 (どれも出なかった時のリセット)
   */
  held?: true;
  /** フラクチャーの手で ✦ にする MOD (狙いの modId。10-22 オーナー「設定次第でどの MOD がフラクチャーされるか選べる」)。無ければ乱数 = エンジンどおり。その MOD が付いていない時も乱数 */
  /** 前の版の「✦ にする MOD の指名」(10-25 にやめた。読み込んだ木に残っていても使わない) */
  fractureOf?: string;
  /** フラクチャーの手を ✦ の印の無い木で打った = どの MOD が固定されるかはエンジンの乱数のまま (当たり = 完成の狙いが固定された、外れ = ほかが固定された。10-27 夜オーナー、要望 8a159e29、スイッチ fracRandom) */
  pick?: "random";
  /**
   * 骨 (冒涜) の手の発現 (10-27 夜オーナー): keep = 発現させない (未発現のまま次へ、結果は「未発現の冒涜が付いた」)、
   * pick = 発現させる (発現で出うる MOD から ☑ の物が出て選べたら当たり、ほかは外れ)。無い (前の版の木) = 前のまま同じ手で発現 (完成の狙いの候補を選ぶ)
   */
  veil?: "keep" | "pick";
  /** 神のオーブの手の目標の数値 (S-202、☑ の狙いの MOD の値ごと)。結果は目標の以上 / 未満の 2 枝 (tree-divine) */
  targets?: DivineTarget[];
  /** ヒネコラの後の神の「予見リセット」☑ (S-202 ⑤): 神 1 回で予見を消す。目標は道の手前の神で決めた値 (tree-divine の divineStart)、枝はふつうの神と同じ 2 つ */
  foreReset?: true;
  /** リフォージの手 (城塞の素材) のリフォージ先 (hand I1〜I3)。ネームドは modId、外れ MOD は "junk:prefix" / "junk:suffix" (1 つで外れ 1 つ) */
  marks?: string[];
}
/** 神の目標 1 つ = MOD の vi 番目の値を value 以上に */
export interface DivineTarget { modId: string; vi: number; value: number }
export interface TreeBox {
  id: string;
  x: number;
  y: number;
  out: OutKind | "start";
  /** 当たりの箱の狙い (選ぶまでは null)。「どれか」の箱は anyOf の先頭 */
  aim: Aim | null;
  /**
   * 同じ側の狙いの「どれか」で 1 つの当たりの箱 (10-26 オーナー「狙いモッドがプレフィックスの場合カオススパムで仮に２MODプレフィックス当たり引いたら別に作る方法変わらなくね」、
   * メモ sim-split-by-side「1 つの側の中の『どれか』はパターンがあまり変わらない」)。2 つ以上の時だけ持つ。側が違う狙いは今までどおり別の箱。
   * 付いた物ごとの出方の違いは回す時にエンジンが見る (tree-run は実物のアイテムで進む)
   */
  anyOf?: Aim[];
  /**
   * 同じ形の結果をまとめた箱が、ほかにも受ける結果の種類 (10-26 オーナー「同じ形ってのでハズレMODもまとめれるようにしようよ」)。
   * 例: 外れの箱に「狙いが消えた」をまとめる (着いた形が外れと同じ)。既定はまとめない。今は作らない (前の版の保存にある物だけ。「分ける」で戻せる = splitOuts)
   */
  mergedOuts?: OutKind[];
  /** 外れの枝の鍵: 狙い無しの乱数のフラクチャー = 固定された外れ MOD の側と種類 ("suffix|normal" など、固定後の形が同じ外れは 1 枝。スイッチ fracPick)。
   * 外れ・打った後・外れが消えた = 側ごとの MOD の数の増減 ("s:1|0" など、tree-junk-side。S-65) */
  junkKey?: string;
  /** この箱から打つ次の手 (矢印) */
  hand: Hand | null;
  /** 矢印の先の結果の箱 (並び順 = 画面の左から) */
  outs: string[];
  /** 戻りの矢印の先 (hand と一緒には持たない) */
  back: string | null; /** 人が最後にこの箱へ手を置いた時刻 (ms。applyPick が書き、保存の決めに載せる。自動の手には付けない。要望の場面の「最後に置いた手」が読む。前は newerHome の描く親も見ていた = 11-16 にやめた) */ touched?: number;
  /** 完成の印 (前の版の "compromise" = 妥協は読む時に null = 未完成へ、use-tree の load) */
  /** fail = 失敗 (ここで終わり)。回す時はそこで止めた人を失敗と数える (結果の箱ならどれでも) */
  done: "main" | "fail" | null; /** (S-54 ③) 人の完成の後に見本が完成形を満たす箱を自動で完成にした印 / 人が完成・失敗を外した箱 (自動で付け直さない) */ autoDone?: true; noAutoDone?: true;
  parent: string | null;
  /** 箱ごとの短いメモ (オーナー 10-22、既定は閉じる) */
  note?: string;
  /** × = この箱で付いている MOD のうち要らない物の印 (modId、段は問わない。オーナー 10-22「一度付けた物をバツにする仕組み」) */
  unwanted?: string[];
  /** 戻りの矢印を同じ形の箱へ自動でつないだ (tree-judge-link の linkByContent ほか。手で替えると外す) */
  autoBack?: true;
  /** まだ手の無い同じ形の箱としてまとめた (tree-merge-open。箱は描かず、親の線をまとめ先へ直に引く = 案 A。戻り先を手で替えると autoBack と一緒に効かなくなる) */
  merged?: true;
  /** 人が戻りの矢印を × で外した (自動の矢印を付け直さない。10-26 オーナー「処理は当人が決めれるように」、前は別の箱に手を置くたび linkSameShape が付け直した) */
  noAutoBack?: true;
  /** (S-28n ④) 人が ↩ の箱 (前の段へ戻る結果の箱) に手を置き替えた = 別の道の手の違う幹へまとめ直さない (tree-last-one の ownAnnulOut。保存する) */
  ownBack?: true;
  /** この画面で完成を押した・整理を押した印 (S-198 の案内の元。保存しない) */
  doneNow?: true;
  /** 道の見本で作れない結果の箱の見本 = ↩ で着く人の形 (S-21、tree-hand-plan の addArrivedOuts。保存しない) */
  via?: StageItem[];
  /** 分かれ目 (打たずに分ける、10-22 オーナー OK): 行を上から見て最初に合った行の箱へ進む。hand・back・done・outs とは一緒に持たない。最後の行は「それ以外」(when が空) */
  split?: SplitRule[];
  /** 狙いを持って着く人がいないので「狙いが消えた」の結果の箱を作らなかった (判定 holdsAim。後で持って着く道ができても足し直さない。足し直す healLost は何もしないので 12-03 に消した) */
  noLost?: true;
  /** 要確認 (tree-migrate の読み替えで読めなかった所: out = 結果の種類・aim = 狙い・hand = 打つ手・link = 矢印の先)。checkRaw = 読めなかった元の値 (捨てない) */
  check?: Array<"out" | "aim" | "hand" | "link">; checkRaw?: Record<string, unknown>;
  /** end D3 の同じ手の戻り: 人が選んだ手 (保存の v1 はこれを打ち方として持つ)・fresh = 組み直しで増えた箱 (開いた時だけ、S-107) */ handBack?: Hand; fresh?: true;
  /** ヒネコラで持った手のハズレ (打たない、S-39・tree-foresee の foldMisses。保存しない = 手を決めるたびに付け直す): 人はその手を使わず持つ前のアイテムのままこの箱の手・↩ へ */ seen?: true;
  /** 消去の続きで自動で足した消去の手 (end D12、tree-annul-chain。保存しない = 開く時に同じ決まりで作り直す。人が手を置き替えると外れる) */ autoAnnul?: true; /** 人が自動の消去の手を消した箱 = 自動の消去を足し直さない (end D12 ⑤ カ、保存しない) */ noAnnul?: true; /** 人が手を消した箱 = 兄弟枠に入れない・写す元にもしない (S-190d、スイッチ junkSameHand。保存しない) */ sameOff?: true; /** (run E6、スイッチ sibNext) 兄弟への写しで入った手 (人の手でない)。次の箱がそろわない時に戻すのはこの手だけ。人が手を置くと外れる (保存しない) */ copied?: true; /** (S-190d、スイッチ checkMissOpen) 人が手を替えた時刻 (ms)。この箱の下に後からできた箱へは、それより前に置かれた兄弟枠の手を写さない (保存しない) */ redoAt?: number; /** 最終チェックで止まる手の前に自動で置いたルーンの手 (S-201d の自動、tree-rune-ask の runesBefore。保存しない、人が手を替えると外れる) */ autoRune?: true;
}
/** 分かれ目の条件の範囲 [下, 上] (上は 99 で「以上」) */
export type SplitRange = [number, number];
/** 分かれ目の 1 行の条件 (tree-run の splitTo が読む。全部満たした時に合う。空 = それ以外) */
export interface SplitWhen {
  /** 付いている狙いの数 */
  heldCount?: SplitRange;
  /** 全部付いている狙い (aimKey) */
  has?: string[];
  /** どれも付いていない狙い (aimKey) */
  lacks?: string[];
  /** 外れ (固定でも狙いでもない MOD) の数 */
  junk?: { prefix?: SplitRange; suffix?: SplitRange; any?: SplitRange };
  /** 固定でない MOD の数 */
  free?: { prefix?: SplitRange; suffix?: SplitRange; any?: SplitRange };
}
/** 分かれ目の 1 行 (to = 行き先の箱。画面で選ぶまでは null = そこへ来た人は止まる) */
export interface SplitRule { when: SplitWhen; to: string | null }
/** 始まりの MOD 1 つ (段は指名。fractured = フラクチャー済み、1 つまで) */
export interface StartMod { modId: string; tier: number; fractured?: true }
/**
 * 始まりの形。ツリーはフラクチャーの後だけを扱う (オーナー 10-22) ので画面はレアだけ。magic はフラクチャーが要らない別軸で使い回せるよう残す
 * (フラクチャーがあればレア、エンジンの決まり 10-06)。runes = 先に差すルーン (英語名。セールの凱旋・コルの狩りなど)。ルーンの MOD は force がそのルーンも差す
 */
/** レアリティ (ノーマルの始まり = MOD 無しの白いベース、10-22 オーナー「ノーマルからも始められるように」) */
export type TreeRarity = "normal" | "magic" | "rare";
/** price = この始め方のベースを取引所で買う値段 (神、手入力。結果のまとめで入れる、10-22 オーナー「どの始め方が安いかは結果のまとめで」)。prices は前の版の始め方ごとの値段 */
/** フラクチャーの始め方 (10-24 夜オーナー): fractured = フラクチャー済みを買う、four = フラクチャー前 (4 MOD のレア) から。必ず成功として 1/3 で素材とオーブ ×3 (tree-base-cost の four) */
export type StartFrom = "fractured" | "four";
export interface TreeStart { rarity: TreeRarity; mods: StartMod[]; runes?: string[]; prices?: TreeBasePrices; price?: number; from?: StartFrom;
  /** ✦ が 2 つ以上で白ベースからに自動で替えた (✦ が 1 つに戻ったらフラクチャー済みからへ戻す) */ autoWhite?: true;
  /** デイリーの「フラクチャー無しで始める」の木の印: 手の棚でフラクチャーのオーブを打たせない (start F10、D-03。シミュの木には付けない) */ noFracOrb?: true;
  /** マジックに入る形でもレアで始める (start H6、スイッチ startShape) */ asRare?: true; /** 始まりの外れ MOD の数 (側ごと、何の MOD かは見ない。S-12e) */ junk?: { prefix?: number; suffix?: number } }
/** 始め方ごとのベースの値段 (神、手入力。入れていない物は無い)。始まりの箱のベースの値段を比べる tree-base-cost.ts で使う */
export interface TreeBasePrices { white?: number; four?: number; fractured?: number }
export interface TreeDoc {
  /** 木の形の番号 (exiledesk-tree/N、上げたら tree-migrate の MIGRATIONS に読み替えを足す) */
  schema: `exiledesk-tree/${number}` | `exiledesk-recipe/${number}`;
  /** 保存の形 v1 (exiledesk-recipe/1) の打ち方と要確認の一覧 (tree-recipe-v1.ts、S-104〜recipe D4)。組み直した木も要確認は持ち越す */ picks?: RecipePick[]; orphans?: RecipeOrphan[];
  /** v2 (exiledesk-recipe/2) の例のアイテム (道の札 → 代表の品、S-200 ⑦)。開いた木は保存の時の物を持ち、配置の代表に使う (tree-frame) */ examples?: Record<string, RecipeExample>;
  /** 保存の形に持たせる組み上がった木の写し (S-104b、tree-built)。同じ組み方の版・同じ打ち方の時だけ開く時に使い、組み直しを省く */ built?: TreeBuilt; /** 古いレシピ (S-104e): 組み方の版の違う写しをそのまま開いた木の元の写し (印。保存の写しもこれのまま) */ oldBuilt?: TreeBuilt; /** デイリーの順位から開いた木の提出の数と写し (D-50h・recipe C1、tree-built) */ dailyPast?: DailyPast; builtZ?: string; /** 1.0 より前の写しの無い保存を開いた木の印 (recipe C15、tree-pre10 の pre10Mark) */ pre10?: 1;
  base: string;
  itemLevel: number;
  /** 完成形のレアリティ (0 完成形の設定の箱。無ければレア。スタートの箱の start.rarity とは別、10-22 オーナー) */
  goal?: { rarity: TreeRarity };
  /** アイテムレベルの「適正」(狙いの段が全部付く一番低いレベルに自動で合わせる、オーナー 10-22)。手で数を入れたら外れる。新しい木は既定で入り */
  ilvlFit?: boolean;
  /** ベースを選んだ (完成形の設定でベースを押した・2 へ進んだ・エミュから来た)。白紙の木でも、これがあれば開いた時にベース選びを出さない (10-23) */
  baseChosen?: true;
  /** 前の版の始まりのフラクチャー (読み込みで start へ移す。startOf は両方読む) */
  fracture?: Aim | null;
  /** 始まりの形 (レアリティと付いている MOD。10-22 オーナー「始まりの MOD を決めさせる、ほかは自由」)。無ければ fracture から (startOf) */
  start?: TreeStart;
  /** 始めの形で start の MOD のほかに付いている乱数の MOD の数 (レアは素の高貴、マジックは増強をこの回数打って作る。見本の金の指輪 = 1、無ければ 0。カオスは外せる MOD が要る) */
  startRandom?: number;
  /** エンジンの設定 (触媒の高貴の倍率・聖別の倍率・MOD の重み。無い物は既定、tree-tune.ts)。レシピ・共有の URL にも一緒に乗る */
  tune?: TreeTune;
  /** タブの番号 (ツリー①…、空いている一番小さい番号) と人が付けた名前 (タブのダブルクリック、10-24 夜オーナー)。use-tree の tabLabel */ tabNo?: number; tabName?: string;
  boxes: Record<string, TreeBox>;
  seq: number;
  /** ツリー全体のメモ */
  note?: string;
  /** メモの窓で自由に足した欲しい MOD (ツリーの当たりとは別。オーナー 10-22「メモでは自由に MOD をメモに入れられる」) */
  memoAims?: Aim[]; /** いずれかの元素耐性の決まりで組んだ木の印 (無い木は開く時に読み替え、S-10h ④) */ eleAny?: 1;
  /** 完成形の使用ルーン (英語名、使う順に最大 6。hand E20)。カードの見た目と枠にだけ効き、完成の判定には入れない (オーナー 11-05) */
  goalRunes?: string[]; /** 完成形に置いた耐性フラックスのキー (flux_chaos など。S-31k)。完成形の札は変えた形、完成の判定はフラックスを打った後 */ goalFlux?: string;
  /** 完成形の品質 % (無ければ決めていない。ベースの最大 (20%) を 11% 以上超えるには木でブリーチのエッセンスを打つ。決める欄は hand E1 で無くした、前の保存の値を読む) */
  goalQuality?: number;
  /** 品質も狙う (☑、既定はオフ = 品質は見ない。10-27 夕オーナー)。オンの時だけ完成の箱でも品質を見る (足りない人は止まり) */
  goalQualityOn?: true;
  /** 品質は狙わないを選んだ (カタリストの部位は狙う / 狙わないのどちらかを必ず選ぶ。どちらも無い = 未定で「決めた」を止める、S-31c) */
  goalQualityNo?: true;
  /** 完成形の品質の上限 (エミュの品質の帯の「上限」と同じ。無ければ足し算の上限) と種類 (アクセサリーの品質の種類のタグ) */
  goalQualityCap?: number;
  goalQualityTag?: string;
  /** フラクチャーの設定 (「決めた」の後の窓 TreeStartAsk でフラクチャーにする MOD / 白ベースからのどれか) を答えた。済むまで完成形の窓は × で閉じない (10-27 夜オーナー、スイッチ fracFirst) */
  fracAsked?: true;
  /** 開いた時に外した前の版の決めの数 (今の木に札の箱が無い物、recipe E10。帯に 1 行出すだけ、保存しない) */
  droppedOld?: number;
  /** 開いた時に黙って外した木の途中の余った印の数 (要確認の札の箱が手を持つ物、recipe E13。画面には出さず要望に添えるだけ、保存しない) */
  midDropped?: number;
  /** 前の版の「途中で消える」にしたクラフト MOD (読むだけ。開く時に tree-migrate が完成形から外す、11-07 撤回、今は hand E25) */
  wayMods?: Aim[];
  /**
   * エミュの「シミュレーターへ」で来た時の暗黙の値の振り (エミュのアイテムの rollSeed・implicitRoll・implicitFixed)。完成形のアイテムの暗黙をエミュと同じ値で出す
   * (10-26 夜オーナー「コピーと同じ挙動ならそのまま出すのが流儀」)。base が今の base と違えば使わない
   */
  goalImplicit?: { base: string; rollSeed?: number; implicitRoll?: number; implicitFixed?: Record<number, number[]> };
  /** メモの窓で自由に足した使うカレンシー (値段のキー: カレンシー・お告げ・カタリスト・骨・エッセンス) */
  memoCurrencies?: string[];
}

// アイテムの枠を縮めずに箱の幅いっぱいに出す (乗せた時のカードと同じ 300 + 余白、10-26 オーナー「枠いっぱいに表示していいのにこれ縮小してるから？拡大も欲しいんだけどそこ」) ので 196 → 316、横の間も 220 → 340
export const BOX_W = 316;
// 箱の高さは中身 (アイテムの枠・次どうするか・操作) に合わせて伸びる。これは最低の高さと、重なり・線の目安 (10-26 オーナー「枠は現状のアイテムの枠」)
export const BOX_H = 110;
export const GAP_X = 340;
/**
 * 段の間 (親の下 → 手の札 → 横の棒 → 子の上。直角の木の線が手の札と重ならない広さ、10-22)。10-22 オーナー「少し詰める」で 210 → 200:
 * 見本の木 (11 行) で 1920 の全体表示が 20 → 25% に乗る一番ゆとりのある値 (201 以下で 25%)。札の下と子の箱の間は 1920 で約 27px・1280 で約 24px。
 * 10-25 オーナー「オーブから枠までとかが長さ短すぎる」で 200 → 240 (横の棒は子の 34px 上、use-tree-edges の BUS_DY)
 */
export const GAP_Y = 360;
/** 今の木の形の番号 (schema の exiledesk-tree/N)。1 = 10-25 に段の間を 200 → 240 にした (tree-migrate で古い木の縦を 1.2 倍)。2 = 10-26 に箱の中にアイテムの枠を出して段の間を 240 → 360 (縦を 1.5 倍)・横の間を 220 → 340 (横を 340/220 倍) */
export const TREE_SCHEMA_N = 2;

/** 始まりの形 (前の版の fracture だけの木はフラクチャー 1 つのレア) */
export const startOf = (d: TreeDoc): TreeStart => d.start ?? { rarity: "rare", mods: d.fracture ? [{ ...d.fracture, fractured: true }] : [] };
/**
 * 前の版の形を今の形へ (読み込み・開く時): fracture → start、始まりの MOD の ✦ → 完成の狙いの印 (無ければ狙いに足す)。
 * 乱数の MOD の数 (startRandom) はやめた (印あり = 外れ 3、印なし = 白、10-23 オーナー)
 */
export function migrateStart(d: TreeDoc): void {
  const st = startOf(d);
  const fr = st.mods.filter((m) => m.fractured);
  if (fr.length) {
    const list = d.memoAims ?? [];
    for (const m of fr) { const g = list.find((a) => sameModId(a.modId, m.modId)); if (g) { g.tier = m.tier; g.fractured = true; } else list.push({ modId: m.modId, tier: m.tier, fractured: true }); }
    d.memoAims = list;
  }
  d.start = { ...st, mods: st.mods.filter((m) => !m.fractured) };
  // ✦ が 2 つ以上なら始まりは白ベースから (フラクチャーは木の中で、S-13)
  if (multiFracWhite(d)) { if (d.start.from !== "four") { d.start.from = "four"; d.start.autoWhite = true; } }
  else if (d.start.autoWhite) { d.start.from = "fractured"; delete d.start.autoWhite; }
  delete d.fracture;
  delete d.startRandom;
  d.start.rarity = startRarity(d);
}

/** 戻りの矢印の「形の合う箱へ」(tree-run の MATCH と同じ文字。tree-run は形を読むので、ここは文字だけ持つ) */
export const MATCH_BACK = "match";

/** 結果の箱の並び (手の種類ごとに必ず付く物)。正は表 tree-box-table の HAND_OUTS (紙 hand-table C 節、段 4) */
const OUTS_OF: Record<HandKind, readonly OutKind[]> = HAND_OUTS;
/** 表の手の種類の写しが HandKind と同じか */
const sameHandKind: [HandKind, HandKindT] extends [HandKindT, HandKind] ? true : never = true;
void sameHandKind;
/**
 * 残したい MOD を決めた消去の結果の箱なら、その時点で持っている狙い = 残したい MOD (☑ の無い MOD は外れ MOD、全部消えてよいなら []。10-27 オーナー)。
 * 道の狙いの数え (tree-shape の heldSets・pathHelds) はここで数え直す。そうでなければ null
 */
export function keepCut(d: TreeDoc, c: TreeBox): Aim[] | null {
  const h = c.parent ? d.boxes[c.parent]?.hand : null;
  return h?.keep && h.currency && effectOf(h.currency) === "remove" ? h.keep : null;
}

export function mk(d: TreeDoc, out: OutKind, parent: string): TreeBox {
  const id = `b${++d.seq}`;
  const b: TreeBox = { id, x: 0, y: 0, out, aim: null, hand: null, outs: [], back: null, done: null, parent };
  d.boxes[id] = b;
  return b;
}

/** 箱とその下を全部 (戻りの矢印は辿らない) */
export function subtree(d: TreeDoc, id: string): string[] {
  const out: string[] = [];
  const walk = (x: string): void => { out.push(x); for (const c of d.boxes[x]?.outs ?? []) walk(c); };
  walk(id);
  return out;
}

export function drop(d: TreeDoc, ids: readonly string[]): void {
  const gone = new Set(ids);
  for (const id of ids) delete d.boxes[id];
  for (const b of Object.values(d.boxes)) {
    // 消した箱へまとめていた・つないでいた箱は、戻り先と一緒に自動の印・まとめの印も外す (印だけ残り、後で別の箱へつながった時に描かれず数えられた、10-28 夜オーナー「3 本から合流」)。
    // 同じ手で戻った控え (handBack) も外して未設定へ (S-57。残ると保存の形 v1 がその箱の手として書き、開き直すと消した道の手が戻った、11-23)
    if (b.back && gone.has(b.back)) { b.back = null; delete b.autoBack; delete b.merged; delete b.handBack; }
    for (const r of b.split ?? []) if (r.to && gone.has(r.to)) r.to = null;
  }
}

/** 結果の箱の並び (起こりうる結果の一覧から作る時) */
const OUT_ORDER: OutKind[] = ["hit", "any", "pass", "branch", "lost", "junkGone", "junk", "blocked"];
/** 手の種類 (繰り返しの手は spam) */
export const kindOfHand = (h: Hand, base: HandKind): HandKind => (h.repeat ? "spam" : h.free ? "free" : base);

/**
 * 箱の次の手を決める。手の種類が同じなら結果の箱はそのまま、違えば作り直す。
 * aims を渡すと、当たりの箱をその札の数だけ作る (カオススパムの既定 = まだ付いていない狙いを全部)。
 * only = 起こりうる結果の一覧 (tree-sample の possibleOutsOf。光のお告げ + 消去 = 外れが消えただけ、お告げ無しのエッセンス = 付いた・狙いが消えた など) があれば、その箱だけ。
 * 当たりの箱は一覧の札だけ。一覧が無ければ手の種類ごとの箱 (OUTS_OF)
 */
/** 同じ当たりの箱にまとめる手 (付く MOD を選べない手。エッセンスは付く MOD ごと・フラクチャーは印ごとの箱のまま) */
const GROUPED: readonly HandKind[] = ["add", "swap", "spam"];
/** groupOf = 狙いの側 (渡すと同じ側の狙いは 1 つの当たりの箱、anyOf)。既定は渡さない = 狙いごと (10-26 オーナー「デフォではまとめないほうね」) */
/** 神の目標 (S-202) の鍵 = 目標の違う神は別の手 (同じ手の戻り end D3 で別の目標の神の箱へ戻らない) */
const targetsKey = (h: Hand): string => (h.targets ?? []).map((t) => `${t.modId}:${t.vi}:${t.value}`).sort().join();
/** 残したい MOD の鍵 (☑ の並びは見ない) */
const keepKey = (h: Hand): string => (h.keep ? `k:${h.keep.map((a) => a.modId).sort().join()}` : "");
/**
 * 同じ手か (辞書 sim-dict「同じ手」の 1 つの見方: カレンシー・お告げ (並びは見ない)・残したい MOD・神の目標・骨の発現のさせ方)。
 * 違えば結果が同じでも下を消す (S-57)。自動の ↩・同じ手の戻り (tree-judge-link) もこれを呼ぶ。veil = false で発現のさせ方だけ見ない (tree-judge-link の handOk)
 */
export const sameHand = (a: Hand, b: Hand, veil = true): boolean => a.currency === b.currency && [...a.omens].sort().join() === [...b.omens].sort().join() && keepKey(a) === keepKey(b) && [...(a.marks ?? [])].sort().join() === [...(b.marks ?? [])].sort().join() && targetsKey(a) === targetsKey(b) && (!veil || (a.veil ?? "") === (b.veil ?? ""));
export function setHand(d: TreeDoc, id: string, hand: Hand, kind: HandKind, aims: readonly Aim[] = [], only: ReadonlyArray<{ out: OutKind; aim: Aim | null; junkKey?: string }> | null = null, groupOf?: (a: Aim) => string, holds?: boolean): void {
  // holds = この箱の見本に消せる ☑ の狙いがあるか (判定 holdsAim、tree-hand-plan の holdsAimOf)。決め方はこれ 1 つ (sim-rules-hand B17・SG-05、12-03 朝。前の道の形の数え mayHoldAim は消した)。
  // 判定の無い時 (データを読む前) は持って着きうるとして作る (誰も来ない箱は精査で見える。無い箱は回すと止まる)
  const hold = (): boolean => holds ?? true;
  const b = d.boxes[id];
  if (!b) return;
  // 高貴・カオスの格だけ替えた = 同じ結果の箱は下ごと残す (box H5、スイッチ gradeKeep)。☑ は起こりうる結果で絞る前の物で比べる
  const kept = gradeOnly(d, b, hand, aims) ? takeOuts(d, b) : null;
  // カタリストの手はいつも上限まで = 品質を上げた後 1 つ (「何 % まで」は無い、sim-rules-hand E3。保存の古い quality > 0 の手も上限までとして置き直す)
  const outsOf: readonly OutKind[] = OUTS_OF[kind];
  // 消せる狙いを持って着く人がいなければ「狙いが消えた」は起きない (10-24 モンキー初めての人の回 6)
  const noLost = !only && outsOf.includes("lost") && outsOf.length > 1 && !hold();
  // 印の無い木の乱数のフラクチャー (hand.pick) も当たりだけ (起こりうる結果が取れない時の既定。外れの箱は作らない = H3、前は当たり + 外れ、要望 8a159e29)
  const want = only ? OUT_ORDER.filter((k) => only.some((o) => o.out === k)) : hand.pick === "random" ? (["hit"] as OutKind[]) : noLost ? outsOf.filter((k) => k !== "lost") : outsOf;
  // 「2 つとも付いた」の当たり (鍵 a:、hand C8) は狙いの一覧に入れず、下で鍵ごとの箱にする (入れると同じ狙いの鍵の無い箱が 2 つできた)
  // 同じ狙いが当たりの側の鍵 (S-65e) ごとに 2 回以上並ぶ時は狙い 1 つに (側の箱は下の hitBoxesOf が鍵ごとに作る。前は狙いの数だけ同じ箱が重なり、誰も来ない箱が出た = view G1 の枝の突き合わせ、11-22)。狙いの無い鍵付きの当たり (神の目標以上 dv:ge、hand-table A27) は狙いの箱を作らず下の鍵の箱 1 つ
  // 一覧に「2 つとも付いた」の当たりしか無い (リフォージの印 2 つ = 全部 ☑ の狙いの時だけ当たり、hand I6) 時も一覧の狙いだけ (hand I6a)。前は ☑ の狙いごとに誰も着かない当たりの箱ができ、
  // その見本がリフォージ前の品のままなので固定の無い品として素材をまた持てた (猫ごたつさん 12-17 c9f34060・0466ecdf)
  if (only) { const hs = only.flatMap((o) => (o.out === "hit" && o.aim && !bothOf(o.junkKey).length ? [o.aim] : [])).filter((a, i, l) => l.findIndex((x) => aimKey(x) === aimKey(a)) === i); if (hs.length || only.some((o) => o.out === "hit" && !!o.junkKey && (!o.aim || bothOf(o.junkKey).length > 0))) aims = hs; }
  // 当たりの箱は完成の狙いの順に並べる (手ごとに順が違った、10-26 モンキー 7 の 17)。完成の狙いに無い物は後ろ
  const order = (a: Aim): number => { const i = (d.memoAims ?? []).findIndex((g) => sameModId(g.modId, a.modId)); return i < 0 ? 999 : i; };
  aims = [...aims].sort((x, y) => order(x) - order(y));
  // 起こりうる結果の一覧に「狙いが消えた」が無いのが、まだ誰も狙いを持って着かないからなら印を残す (後で戻りの矢印が付いても足し直さない。人は中身の同じ箱にしか入らない、judgeOne・大本 1)。
  // 持って着く人がいて無いなら、その手では消えない (右側の結晶化で外れだけ消える等) ので足さない
  if (noLost || (only && !want.includes("lost") && outsOf.includes("lost") && !hold())) b.noLost = true; else delete b.noLost;
  // 外れの枝の鍵 (狙い無しの乱数のフラクチャー = 固定された外れの側と種類、スイッチ fracPick。外れ・打った後・外れが消えたの側 = S-65)
  const keysOf = (k: OutKind): string[] => (only ?? []).flatMap((o) => (o.out === k && o.junkKey ? [o.junkKey] : []));
  b.hand = { ...hand, omens: [...hand.omens], repeat: hand.repeat ? { ...hand.repeat } : null, ...(hand.keep ? { keep: hand.keep.map((a) => ({ ...a })) } : {}), ...(hand.marks ? { marks: [...hand.marks] } : {}) };
  b.back = null;
  delete b.split;
  delete b.autoBack; delete b.merged; delete b.handBack; delete b.fresh; delete b.autoAnnul; delete b.autoRune;
  // 手をやり直したら (同じ手を選び直した時も) 下は全部消して、今の品と今の手で結果を作り直す。下の手は残さない (box B16、11-06 オーナー「そもそも手をやり直したら全リセットって話でしょ」。
  // 前は同じ手なら今の箱と先をそのまま残し、上の手で枠が変わった後の古い結果が残った)
  if (!kept) for (const o of b.outs) drop(d, subtree(d, o));
  // この箱へ同じ手で戻っていた箱の控え (handBack) も同じリセット (S-57): 格だけの替えは新しい格へ付け替えて残す、同じ手はそのまま、ほかの替えは捨てる
  resetBackers(d, id, b.hand, !!kept);
  // 当たりの箱は MOD ごと (10-26 オーナー「デフォではまとめないほうね」。groupOf を渡した時の同じ側の「どれか」の箱は「分ける」で戻せる = splitAny)。
  // 前に「動きをまとめる」の箱 (anyOf) を通った道では、どれが付いているかが人ごとに違う (見本 1 人の付いていない狙いだけだと、別の物で着いた人の当たりに箱が無い)。
  // その一覧の狙いも当たりの箱に足す (もう付いている物は回す時に当たりに数えない = aimDiff は新しく付いた物だけ)。groupOf を渡した時だけ同じ側を 1 箱に
  const all = [...aims];
  if (all.length && GROUPED.includes(kind)) for (let x: string | null = id; x; x = d.boxes[x]?.parent ?? null) for (const a of d.boxes[x]?.anyOf ?? []) if (!all.some((y) => sameModId(y.modId, a.modId))) all.push({ ...a });
  all.sort((x, y) => order(x) - order(y));
  const groups: Aim[][] = [];
  for (const a of all) { const g = groupOf && GROUPED.includes(kind) ? groups.find((x) => groupOf(x[0]!) === groupOf(a)) : undefined; if (g) g.push(a); else groups.push([a]); }
  for (const g of groups) g.sort((x, y) => order(x) - order(y));
  // ☑ の無いパーフェクトエッセンスの当たりは入れ替わって消えた MOD ごとの箱 (鍵 `e:`、S-29 のエッセンスの枝、tree-keep の swapKeyOf)。ほかの当たりの鍵 (数え上げられない手の側) は今までどおり 1 箱。☑ のある入れ替える手で未発現が消えた当たり (鍵 e:u、S-27d (ア)) は鍵の無い当たりの箱 (plainHits) と並べる
  // 当たりの側の鍵 (S-65e、tree-outcome の hitSideOf): 一覧に同じ狙いの側の鍵だけの当たりがあれば (2 通り以上の時だけ残る)、側の鍵ごとに 1 箱。まとめた狙い (anyOf) は今のまま 1 箱
  const sideKeysOf = (a: Aim): string[] => [...new Set((only ?? []).flatMap((o) => (o.out === "hit" && o.aim && aimKey(o.aim) === aimKey(a) && hitSplitKey(o.junkKey) ? [o.junkKey!] : [])))]; // 側 (s:) と、スイッチ hitWay の間は付き方 (w:、S-60e2 ②) の鍵
  const hitBoxesOf = (g: Aim[]): string[] => { const ks = g.length === 1 ? plainToo(sideKeysOf(g[0]!), only, g[0]!, aimKey) : []; return (ks.length ? ks : [undefined]).map((k) => { const h = mk(d, "hit", id); h.aim = { ...g[0]! }; if (g.length > 1) h.anyOf = g.map((a) => ({ ...a })); if (k) h.junkKey = k; return h.id; }); };
  const hasSwapKey = (k: string | undefined): boolean => !!k?.split(";").some((x) => x.startsWith("e:")), swapHits = (only ?? []).filter((o, i, l) => o.out === "hit" && o.aim && hasSwapKey(o.junkKey) && l.findIndex((x) => x.out === "hit" && x.junkKey === o.junkKey && !!x.aim && sameModId(x.aim.modId, o.aim!.modId)) === i), plainHits = (): string[] => groups.filter((g, i, l) => l.findIndex((x) => aimKey(x[0]!) === aimKey(g[0]!)) === i && (only ?? []).some((o) => o.out === "hit" && !hasSwapKey(o.junkKey) && !bothOf(o.junkKey).length && !!o.aim && g.some((a) => aimKey(a) === aimKey(o.aim!)))).flatMap(hitBoxesOf);
  // 「2 つとも付いた」の当たりは付いた組ごとに 1 箱 (鍵 a: を持つ、hand C8)。狙い 1 つの当たりの箱の後に並べる
  const bothHits = (only ?? []).filter((o, i, l) => o.out === "hit" && o.aim && bothOf(o.junkKey).length > 0 && l.findIndex((x) => x.out === "hit" && x.junkKey === o.junkKey) === i);
  const bothBoxes = (): string[] => bothHits.map((o) => { const h = mk(d, "hit", id); h.aim = { ...o.aim! }; h.junkKey = o.junkKey; return h.id; });
  b.outs = want.flatMap((k) => (k === "hit" && swapHits.length ? [...plainHits(), ...swapHits.map((o) => { const h = mk(d, "hit", id); h.aim = { ...o.aim! }; h.junkKey = o.junkKey; return h.id; })] : k === "hit" && groups.length ? [...groups.flatMap(hitBoxesOf), ...bothBoxes()] : k === "hit" && bothHits.length ? bothBoxes() : keysOf(k).length ? keysOf(k).map((jk) => { const j = mk(d, k, id); j.junkKey = jk; return j.id; }) : [mk(d, k, id).id]));
  // ここでは ↩ を付けない。消去の結果 (外れが消えた) は狙い無しの手の結果と同じ扱いで外れの道に入れず、同じ中身の手のある箱への自動の ↩ は後の見直しが付ける (S-28f・D16、sim-rules-end D1)
  if (kind === "free") addHits(d, b, aims, order);
  if (kept) graftOuts(d, b, kept);
}

/** 箱の無い狙いの当たりの箱を後ろに足す (setHand の同じ手を選び直した時) */
function addHits(d: TreeDoc, b: TreeBox, aims: readonly Aim[], order: (a: Aim) => number): void {
  const has = modIdSet(b.outs.flatMap((o) => boxAims(d.boxes[o]!).map((a) => a.modId)));
  const add = aims.filter((a) => !has.holds(a.modId)).sort((x, y) => order(x) - order(y));
  if (!add.length) return;
  const at = b.outs.reduce((n, o, i) => (d.boxes[o]!.out === "hit" ? i + 1 : n), 0);
  b.outs.splice(at, 0, ...add.map((a) => { const h = mk(d, "hit", b.id); h.aim = { ...a }; return h.id; }));
}

/** 次の手を消す (結果の箱と、その下も全部) */
export function clearHand(d: TreeDoc, id: string): void {
  const b = d.boxes[id];
  if (!b) return;
  for (const o of b.outs) drop(d, subtree(d, o));
  b.outs = [];
  b.hand = null;
  delete b.autoAnnul; delete b.copied;
}
/**
 * 手を替えた・消した箱 id へ同じ手で戻っていた箱 (手の無い箱の自動の ↩ をたどって id に着く、handBack を持つ箱) の控えを直す (S-57)。
 * next = id の新しい手 (null = 消した)。控えが next と同じ手なら残す・grade (格だけの替え、box H5) なら next へ付け替える・ほかは捨てる
 * (残ると保存の形 v1 がその箱の手として書き、開き直すと前の手の道が戻った、オーナー 11-23 r/5g98EcH4)。
 * 控えを捨てた ↩ はふつうの自動の ↩ として、手を決めた後の見直し (pruneByContent) が中身で見る。
 * 呼ぶのは人が手を替えた (setHand・同じ手の箱へ戻る applyPick)・消した (clearHandAt) 時。中の組み替えの clearHand (同じ手のまま幹へ移す end D4・S-51d) は呼ばない
 */
export function resetBackers(d: TreeDoc, id: string, next: Hand | null, grade = false): void {
  const reaches = (x: TreeBox): boolean => {
    const seen = new Set<string>();
    for (let t: string | null = x.back; t && !seen.has(t); ) {
      if (t === id) return true;
      seen.add(t);
      const tb: TreeBox | undefined = d.boxes[t];
      t = tb && !tb.hand && tb.autoBack ? tb.back : null;
    }
    return false;
  };
  for (const x of Object.values(d.boxes)) {
    if (!x.handBack || !x.autoBack || !reaches(x)) continue;
    if (next && grade) x.handBack = { ...next };
    else if (!next || !sameHand(x.handBack, next)) delete x.handBack;
  }
}

/** 当たりの箱を横に足す (after の右、無ければ当たりの並びの最後) */
export function addHit(d: TreeDoc, parentId: string, after?: string): string | null {
  const p = d.boxes[parentId];
  if (!p?.hand) return null;
  const b = mk(d, "hit", parentId);
  const hits = p.outs.filter((o) => d.boxes[o]!.out === "hit");
  const at = after && p.outs.includes(after) ? p.outs.indexOf(after) + 1 : hits.length ? p.outs.indexOf(hits[hits.length - 1]!) + 1 : 0;
  p.outs.splice(at, 0, b.id); // 位置は並べ (placeTree) が置く (view D16)
  return b.id;
}

/** 消せる箱 = 当たりの箱で、同じ矢印に当たりがほかにもある時だけ (外れ・消えたの箱は消せない) */
export function canRemove(d: TreeDoc, id: string): boolean {
  const b = d.boxes[id];
  if (!b || b.out !== "hit" || !b.parent) return false;
  return d.boxes[b.parent]!.outs.filter((o) => d.boxes[o]!.out === "hit").length > 1;
}

export function removeHit(d: TreeDoc, id: string): void {
  if (!canRemove(d, id)) return;
  const p = d.boxes[d.boxes[id]!.parent!]!;
  p.outs = p.outs.filter((o) => o !== id);
  drop(d, subtree(d, id));
}

export function setAim(d: TreeDoc, id: string, aim: Aim | null): void {
  const b = d.boxes[id];
  // MOD を選び直したら「どれか」は外す (その MOD 1 つの当たりの箱、10-26)
  if (b && b.out === "hit") { b.aim = aim ? { ...aim } : null; delete b.anyOf; }
}

/** 戻りの矢印 (to = null で外す)。次の手のある箱・スタート・自分自身へは張らない (end D13)、分かれ目の箱からも張らない (end D11 ⚠17 勧) */
/** auto = 整理が自動で外した時 (人の × の印 noAutoBack を立てない = 次の手の時にまた候補を探す、S-50e 11-17) */
export function setBack(d: TreeDoc, id: string, to: string | null, auto = false): void {
  const b = d.boxes[id];
  if (!b || b.out === "start" || b.hand) return;
  if (to && (to === id || !d.boxes[to] || b.split)) return;
  if (!to && b.back && !auto) b.noAutoBack = true;
  if (to) delete b.noAutoBack;
  b.back = to;
  delete b.autoBack; delete b.merged; delete b.handBack;
  if (to) b.done = null;
}

// 完成・失敗の印 setDone は完成の判定の置き場 tree-done-rule.ts へ移した (sim-rules-end B10、12-03)
// 箱の配置の小物 (並べ直す・空ける・押す・ずらす・外枠) は tree-model-layout.ts に分けた (1 ファイル 500 行まで、10-28)。呼ぶ所はここから
export { boundsOf, moveBox, shift } from "./tree-model-layout";
// ✦ の印・スタートのレアリティ・新しい木は tree-model-start.ts に分けた (11-16 整理 ③)。呼ぶ所はここから
export { fractureMarks, multiFracWhite, newTree, START_JUNK, startRarity, startsFractured } from "./tree-model-start";
