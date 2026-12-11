/**
 * tree-check.ts — ルート精査 = 最終チェック (2026-10-22 オーナー「今どこで止まるのか、今の状態で付くのかをチェック…穴がある所をエラー表記で」)。費用は出さない。
 * 11-11 から人を回さない (オーナー「んでまだ最終チェック何人か回してるよね。やめさせてくれ。普通に全枠2周して未設定やバグないかのチェックが最終チェックだ」
 * 「基本2週したら止まるかどうか分かるよな」、end A11 ②)。見るのは: 木のチェック (tree-frame-check = 打たずに代表の品で全部の枠を 1 周 + ↩ で着く形でもう 1 周。
 * 行き先の無い結果・打てない手・当たるまでが当たらない形)、0) 形の違う箱への戻り、1) 決めていない芽・MOD を選んでいない当たり、2) 完成に着かない道・抜けられない輪。
 * 前の 4) 5 人をエンジンで辿る・5) 30 人回す (10-22 靴を白紙から組んで足した物) と、押した後の試しの 30 人は外した
 */
import { limitOf, mulberry32, sideOfMod, SIDES, type PatchData, type StageItem } from "../../craft-stage/engine";
import { aimHeldOn, reachableAims } from "./tree-aim";
import { isMissMod, missAims } from "./tree-miss";
import { CATALYSING, effectOf, engineOmens, isCatalyst } from "./tree-hands";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf"; // 名前はクラフト台の棚と同じ (データの名前、10-28 オーナー「名前はエンジンのデータベース参照で固定」)
import { fractureMarks, type TreeBox, type TreeDoc } from "./tree-model";
import { aimsOf, handAims, holdDocSig, sampleOf, startItemOf } from "./tree-sample";
import type { TreeRunResult } from "./tree-run";
import { depthRows } from "./tree-row-tops";
import { MATCH, RESTART } from "./tree-shape";
import { withTreeTune } from "./tree-tune";
import { flowScope } from "./tree-flow-once";
import { frameIssues } from "./tree-frame-check";
import { judgeMemo } from "./tree-judge";
import { canPlay } from "./tree-judge-link";
import { modText, tr } from "../../../i18n/lang";
import { eleDailyText } from "./tree-ele-any";
import { rowVerdictOf } from "./tree-row-verdict"; // ✦ の名前は札の表 1 枚 (S-33n9)
import { runeMisses, runeMissText } from "./tree-rune-miss";
import { drawnBackOf, stripHidden, unsetBox } from "./tree-strip-fold"; import { flag } from "../../../web/release-flags";
import { divineHitBox } from "./tree-divine"; // 神の目標以上の当たりは付く MOD を持たない = 未設定でない (A27)

// 作られない 11 種類 (unfinished・neverHit・quality・unwanted・noMatch・unexpected・stuck・carry・omenWaste・shapeBody・frameDone) は 12-03 に外した (死蔵の片付け)
type CheckKind = "open" | "noAim" | "cantUse" | "noDone" | "loop" | "noCatalyst" | "shape" | "fixedFull" | "orphan" | "frameMix" | "frameMiss" | "runeMiss" | "noAimSwap" | "catBack" | "backHand";
/**
 * 合格を止める = 未設定に数える種類 (sim-rules-end 原則 2・A8 ⚠3 決、run B1・recipe E11・E15): 決めていない箱 (open)・刺し忘れのルーン (S-201d)・frameMix と、
 * 知らせ 7 種類 (打てない cantUse・付く MOD を選んでいない当たり noAim・カタリスト無し noCatalyst・戻り先と中身が違う shape・固定の外れで枠が足りない fixedFull・
 * 行き先の無い結果 frameMiss・組み直しで置けなかった決め orphan)。前は 7 種類は赤い ! だけで回せた (end SG-01)。
 * 要確認 (tree-confirm の isConfirm) に入る物は未設定に数えない (end A11)
 */
const BLOCKS: ReadonlySet<CheckKind> = new Set<CheckKind>(["open", "runeMiss", "frameMix", "noAim", "cantUse", "noCatalyst", "shape", "fixedFull", "frameMiss", "orphan"]);
export const blocksRun = (k: CheckKind): boolean => BLOCKS.has(k);
/** 分かれ目の行き先の無い行の文 (end A5。自動の片付けで行の箱が消えた・古い保存の行) */
const splitGoneText = (): string => tr("この分かれ目の行き先が消えた", "This split's destination is gone");
/** text = 1 行の要約、detail = 開いた時だけ出す詳しい文 (止まりの訳、11-08) */
export interface CheckIssue { boxId: string; kind: CheckKind; text: string; detail?: string; /** (catBack) 戻った人が止まる箱 (戻り先から下の触媒のお告げの手) */ stopAt?: string; /** (loop、sim-rules-run B9) 先にある一番浅い未設定の箱 */ unsetAt?: string }

/** 手も戻りも完成も無い箱の文 (holds = 完成の狙いが全部そろっている) */
// 文は「何が起きているか。何をすればよいか」の 2 文 (11-08 オーナー「普通に日本語がいみわからんな要約の」→ 案に「それでおｋ」)
// 戻る箱 (② 用語の「戻る箱の表」) は戻り先が未設定の時だけ数え、完成・失敗のボタンを出さない (S-54) ので、戻り先を先に決める文 (F1、12-02)
const openText = (b: TreeBox, holds: boolean, doc?: TreeDoc): string => (b.back && doc?.boxes[b.back] ? backOpenText(doc, b.id) : holds ? tr("狙いがそろっていますが、完成にしていません。『完成』を押してください", "All targets are here, but the box isn't finished. Press Finish") : b.out === "start" ? tr("最初の手が決まっていません。＋で手を足してください", "No first craft yet. Add one with ＋") : tr("次の手が決まっていません。＋で手を足すか、『完成』か『失敗』を押してください", "No next step yet. Add a craft with ＋, or press Finish or Fail"));
function backOpenText(doc: TreeDoc, id: string): string {
  const to = drawnBackOf(doc, id), n = to ? (depthRows(doc).get(to) ?? 0) + 1 : 0;
  return tr(`戻り先 (${n} 段目) の箱の次の手がまだ決まっていません。そちらを先に決めるか、＋でこの箱だけの手を足してください`, `The box this returns to (step ${n}) has no next step yet. Decide that box first, or add a craft for this box only with ＋`);
}
const noDoneText = (): string => tr("完成の箱がまだありません。狙いがそろった箱で『完成』を押してください", "No finished box yet. Press Finish on a box that has all targets");
/** 末端の無い木 (どの箱にも手か ↩ がある) の印の文。完成のボタンは手・↩ の無い箱にだけ出る (S-54) ので、外してから押す (F6、12-02) */
const noDoneTipText = (): string => tr("完成の箱がまだありません。どの箱にも次の手か戻り先があるので、狙いがそろった箱の手か戻りを外して『完成』を押してください", "No finished box yet. Every box has a next step or a return, so remove the craft or return from a box with all targets and press Finish");
/**
 * 「完成の箱が無い」の印 (end A8・end SG-01・end A6): 末端の箱 (手・戻り・完成の無い箱、スタートは除く) の当たり → ほかの末端に「完成の箱が無い」。
 * 末端が無い木 (どの箱にも手か ↩ が付いた組み終わった木) は一番深い段の当たりの箱 (当たりが無ければ一番深い段の箱) に未設定 (open)「未設定: 完成にする箱が無い」
 * (前は末端が無いとスタートに落ちた、11-03 オーナー「フルでツリー作った後スタートが未設定ですなんて馬鹿な話ないだろ」・11-05「完成の箱がないなら末端に未設定を出すべきでは」)。
 * スタートしか無い木だけスタート
 */
function noDoneMarks(doc: TreeDoc): CheckIssue[] {
  const tips = noDoneTips(doc);
  // 木に 1 つだけ (一番上・左の箱。11-08 オーナー OK の案「完成の箱が無い → 木に 1 つだけ」。ほかの末端は「次の手が決まっていません」が出ている)
  const b = [...tips.box].sort((a, z) => a.y - z.y || a.x - z.x)[0];
  // 印の箱が失敗の箱 (手も ↩ も無い) なら「手か戻りを外して」は合わないので短い文 (12-03 見た目の確かめ、神の目標以上を失敗にした木。sim-rules-end A6)
  if (b) return [tips.end ? { boxId: b.id, kind: "noDone", text: noDoneText() } : { boxId: b.id, kind: "open", text: b.done === "fail" ? noDoneText() : noDoneTipText() }];
  return [{ boxId: "start", kind: "noDone", text: noDoneText() }];
}
/** 印を付ける箱 (end = 末端の箱) */
function noDoneTips(doc: TreeDoc): { box: TreeBox[]; end: boolean } {
  // (スイッチ sureGone、run B11) 完成まで隠す外れ (end A3) は描かないので印を付けない = 描く箱だけで選ぶ (描く末端が無ければ一番深い段の当たりの箱)。
  // sureGone で餌を消す手の外れ (ライフが付いた等) だけが末端になり、印が描かない箱を指した (daily-2-recipe-today の b63)
  const hid = flag("sureGone") ? stripHidden(doc) : null, boxes = Object.values(doc.boxes).filter((b) => !hid?.has(b.id));
  const tip = (b: TreeBox): boolean => b.id !== "start" && !b.hand && !b.back && !b.done && !b.split;
  const ends = boxes.filter((b) => tip(b) && b.out === "hit");
  if (ends.length) return { box: ends, end: true };
  const tips = boxes.filter(tip);
  if (tips.length) return { box: tips, end: true };
  const rest = boxes.filter((b) => b.id !== "start" && b.out !== "pass"), hits = rest.filter((b) => b.out === "hit"), pool = hits.length ? hits : rest;
  const depth = depthRows(doc), deepest = Math.max(-1, ...pool.map((b) => depth.get(b.id) ?? -1));
  return { box: pool.filter((b) => (depth.get(b.id) ?? -1) === deepest), end: false };
}
/**
 * 見本も人も使わず形だけで数える未設定 (S-70): 穴チェックを押していない間の「! 未設定」の帯と箱の赤枠。
 * 精査の 1) の形だけで分かる穴と「完成の箱が無い」の印と同じ箱を返す
 */
export function unsetIssues(doc: TreeDoc): CheckIssue[] {
  // 木を書き換えないので、畳み・段の数えは 1 回で覚える (flowScope)。開く途中は木を画面に知らせる前に呼ばれ、箱ごとに木全体を数え直して 540 箱で 8.5 秒だった (12-03 r/uC0pZjCS)
  return flowScope(doc, () => unsetRaw(doc));
}
function unsetRaw(doc: TreeDoc): CheckIssue[] {
  const boxes = Object.values(doc.boxes), out: CheckIssue[] = [], hid = stripHidden(doc);
  for (const b of boxes) {
    // 行き先の無い行は画面の手では作れないが、drop (tree-model.ts) が消した箱を指す行を null にする・古い保存 / 共有の URL は読み替えで split を見ないので残す (12-03 死蔵の片付けで確かめた)
    if (b.split?.some((r) => !r.to)) out.push({ boxId: b.id, kind: "open", text: splitGoneText() });
    if (unsetBox(doc, b.id, hid)) out.push({ boxId: b.id, kind: "open", text: openText(b, false, doc) });
    if (b.out === "hit" && !b.aim && !divineHitBox(b)) out.push({ boxId: b.id, kind: "noAim", text: tr("付く MOD を選んでいない", "No mod picked for this hit") });
  }
  if (!boxes.some((b) => b.done === "main")) out.push(...noDoneMarks(doc));
  return ranked(out);
}
/** ルート精査 (木の設定 tune で打つ。一気に回す、台本・テスト用) */
export function checkTree(data: PatchData, doc: TreeDoc): CheckIssue[] {
  const g = checkSteps(data, doc);
  for (;;) { const r = withTreeTune(doc, () => g.next()); if (r.done) return r.value; }
}
/** 精査の 30 人を穴チェックの走行に使い回す時の値段 (run F11)。費用の上限は掛けないので、精査の結果は値段 0 の時と同じ */
export interface CheckPrice { price: (key: string) => number; startCost: number }
/**
 * 最終チェック (呼ぶ側が「最終チェック中…」を先に出してから呼ぶ)。中身は checkTree と同じ。人は回さないので途中の進み (前の「5 人を辿る・30 人回す」) は無い
 * 値段・走行の受け取りは 30 人回しをやめた (11-11) ので使わない (呼ぶ側の形はそのまま)
 */
export async function checkTreeAsync(data: PatchData, doc: TreeDoc, _priced?: CheckPrice, _onRun?: (r: TreeRunResult) => void): Promise<CheckIssue[]> {
  return checkTree(data, doc);
}
/**
 * 精査の中だけの「当たるまで」の上限 (上限無し・これより多い物はここで打ち切る)。付かない狙いの当たるまでが 1 人ごとに 5000 回 (見本の上限) 回り、
 * 30 人回しでページが固まった (10-25 モンキー 3 本目、前に保存した木でも起きる)。打ち切りまで当たらなかった人はその箱で止まる (tree-run の untilHit)、穴として出す。100 人回しの上限は SPAM_CAP (5000)
 */
const CHECK_SPAM_CAP = 1000;
/**
 * 精査に使う木の写し: 当たるまでの上限を CHECK_SPAM_CAP までに (capped)。当たりの狙いがこの箱の見本で 1 つもそのカレンシーで付かない当たるまで (dead) は手を外す
 * (当たらなかった人が形の合う同じ箱へ戻って打ち直し、上限を付けても 1 人の中で回り続けた。今の画面では作れない形、前に保存した木の分)
 */
function capSpam(data: PatchData, doc: TreeDoc): { doc: TreeDoc; capped: Set<string>; dead: Set<string> } {
  const capped = new Set<string>(), dead = new Set<string>();
  const boxes = { ...doc.boxes }, all = aimsOf(data, doc);
  for (const b of Object.values(doc.boxes)) {
    const r = b.hand?.repeat;
    if (!r) continue;
    const item = sampleOf(data, doc, b.id, 1).item;
    const open = handAims(doc, b.id, all).filter((a) => !aimHeldOn(data, item, a, { sameText: true }));
    const reach = reachableAims(data, [item], b.hand!.currency, engineOmens(b.hand!), open, { sameText: true });
    if (open.length && reach && !reach.length) { boxes[b.id] = { ...b, hand: null }; dead.add(b.id); continue; }
    if (r.max != null && r.max <= CHECK_SPAM_CAP) continue;
    boxes[b.id] = { ...b, hand: { ...b.hand!, repeat: { ...r, max: CHECK_SPAM_CAP } } };
    capped.add(b.id);
  }
  return { doc: capped.size || dead.size ? { ...doc, boxes } : doc, capped, dead };
}
function* checkSteps(data: PatchData, doc0: TreeDoc): Generator<never, CheckIssue[]> {
  // チェックの間は木を書き換えないので、見本 (配置の代表の品) の鍵 = 木を丸ごと文字にするのは木ごとに 1 回だけ (holdDocSig の囲み)。
  // 前は箱ごとの見本のたびに作り、大きな木 (351 箱) で最終チェックの 9 割だった (11-28 sim-load 案 3)。答えは同じ
  const { doc, dead } = holdDocSig(doc0, () => capSpam(data, doc0), true);
  const out: CheckIssue[] = [];
  for (const id of dead) out.push({ boxId: id, kind: "cantUse", text: tr("この手で付く狙いが無い (当たりの狙いはこのカレンシーでは付かない。当たるまで繰り返すと終わらないので、精査はここで止まる扱い)", "No target this craft can add (this currency can't add the hit's target; repeating would never end, so the check treats this box as a stop)") });
  const add = (boxId: string, kind: CheckKind, text: string, detail?: string): void => { if (!out.some((x) => x.boxId === boxId && x.kind === kind)) out.push({ boxId, kind, text, ...(detail ? { detail } : {}) }); };
  // 木のチェック (end A11 ②): 打たずに配置の木を辿り、行き先の無い結果・代表で打てない手・完成の条件に届かない完成の箱
  for (const x of holdDocSig(doc0, () => frameIssues(data, doc0), true)) add(x.boxId, x.kind, x.text);
  // 辿りの間は木を書き換えないので、畳み・段の数えは 1 回で覚える (flowScope。上限を掛けた写しは画面の木でないので覚えが効かなかった、12-03)
  return holdDocSig(doc, () => flowScope(doc, () => checkRest(data, doc, dead, out, add)), true);
}
function checkRest(data: PatchData, doc: TreeDoc, dead: ReadonlySet<string>, out: CheckIssue[], add: (boxId: string, kind: CheckKind, text: string, detail?: string) => void): CheckIssue[] {
  const boxes = Object.values(doc.boxes);
  const aims = aimsOf(data, doc);
  /** 判定 (戻り先の比べ・辿りの行き先はこれだけ、box A0・run B1) */
  const J = judgeMemo(data, doc);
  /** 戻りの矢印の行き先 (形の合う箱へ = 行きうる全部、作り直し = 始まり) */
  const backTo = (id: string): string[] => {
    const split = doc.boxes[id]?.split;
    if (split) return split.flatMap((r) => (r.to ? [r.to] : []));
    const back = doc.boxes[id]?.back;
    if (!back) return [];
    if (back === MATCH) return boxes.filter((t) => t.hand && J.fitsBox(id, t.id)).map((t) => t.id);
    return [back === RESTART ? "start" : back];
  };

  // 0) 形の違う箱への戻り (10-26 オーナー「その選択肢が出てくるのは前提狙いMODの状態でなんかする時やろ」): 付いている狙いの組が違う人が行き先の箱に入り、
  // その箱の結果 (狙いが消えた など) が箱の形と合わなくなる。直すのは戻りの箱 (戻り先を同じ形の箱に)
  // 戻り先と中身 (S-60) が違う戻りを「箱どうし」で 1 つに (つなぐ時と同じ規則、run B1)。全部消えてよい消去の直線の止まりも同じ
  for (const b of boxes) {
    if (!b.back || b.back === MATCH || b.back === RESTART || !doc.boxes[b.back] || J.fitsBox(b.id, b.back)) continue;
    // 見本が作れない箱 (誰も着かない) は分からない扱い
    if (!J.contents(b.id) || !J.contents(b.back)) continue;
    add(b.id, "shape", tr("戻り先の箱と中身が違う (狙いの組・外れの側と数と種類・✦・レアリティ・枠 (ソケットの数・エンチャント・予見済み) のどれかが違う人が入る)。直し方: 戻り先を同じ中身の箱にする (↩ で選び直す。選べる箱だけ明るくなる) か、ここに次の手を置く", "The return target holds a different item (targets, misses per side and kind, fractures, rarity, or sockets / enchant / foreseen differ). Fix: return to a box with the same contents (pick again with ↩; only valid boxes are lit), or add a next craft here"));
  }

  // 0b) 戻り先の手がこの箱の代表の品に打てない (置けるのに打てない = 戻った人はそこで止まる。11-11 枝のフルチェック: 骨の発現の後の外れが ↩ 骨の箱へ戻り、
  // 冒涜の MOD を持った人が 2 つ目の骨を打てなかった。オーナー「1周目で気づけない仕組みもどーかと思う」)。1 周目 (打たずに辿る) で止まりとして出す
  for (const b of boxes) {
    const to = b.back && b.back !== MATCH && b.back !== RESTART ? doc.boxes[b.back] : undefined;
    if (!to?.hand || to.done) continue;
    const s = sampleOf(data, doc, b.id, 1);
    if (s.note === "none" || s.note?.startsWith("cant:") || canPlay(data, s.item, to.hand)) continue;
    add(b.id, "backHand", tr(`戻り先の手 (${nameOfKey(to.hand.currency, null)}) がこの箱の品に打てない (戻った人はそこで止まる)。直し方: ここに次の手を置くか、打てる箱へ戻す`, `The return target's craft (${nameOfKey(to.hand.currency, null)}) can't be used on this box's item (runs that return stop there). Fix: add a next craft here, or return to a box where it can be used`));
  }

  // 0b の続き (S-60f ②): 戻り先のすぐの手は打てても、戻った品のカタリストの品質が 0 (前の触媒のお告げで使い切った) なら、
  // 戻り先から下でカタリストの手より先に触媒のお告げの手があると、2 周目の人はそこで止まる (品質は箱の中身に入れない S-60b ので、戻り先の代表の品 = 1 周目の品では見えない。
  // 11-28 オーナーの木 d-53e22ff418: 触媒のお告げの高貴 → 消去で最大品質のエッセンスが消えた → ↩ エッセンスの箱 → 品質 0 のまま触媒のお告げの高貴で止まり、最終チェックは合格だった)
  for (const b of boxes) {
    const to = b.back && b.back !== MATCH && b.back !== RESTART ? doc.boxes[b.back] : undefined;
    if (!to?.hand || to.done) continue;
    const s = sampleOf(data, doc, b.id, 1);
    if (s.note === "none" || s.note?.startsWith("cant:") || (catQ(s.item) && !catUsedAbove(doc, b.id))) continue;
    const at = catOmenBelow(doc, to.id);
    // 未設定でなく要確認 (オーナー 11-28「んまぁ未設定ではないよね？止まる枝があるなら要確認かなどっちかっていうと」。止まるのは 2 周目の人だけで、木の形は組めている)
    if (at && !out.some((x) => x.boxId === b.id && (x.kind === "open" || x.kind === "catBack" || x.kind === "backHand"))) { add(b.id, "catBack", tr(`戻った品は品質が無い (前の${nameOfKey(CATALYSING, null)}で使った) ので、戻り先から下の${depthOf(doc, at)}段目の${nameOfKey(CATALYSING, null)}が打てない (2 周目の人はそこで止まる)`, `This item has no quality left (used by the earlier ${nameOfKey(CATALYSING, null)}), so the ${nameOfKey(CATALYSING, null)} at row ${depthOf(doc, at)} below the return target can't be used (second-lap runs stop there)`)); const last = out[out.length - 1]; if (last?.boxId === b.id && last.kind === "catBack") last.stopAt = at; }
  }

  // 0b の続き (S-201d): 戻り先のすぐの手は打てても、戻り先に差さっているルーンがこの箱の品に無く、そのルーンが無いと戻り先から下の手が打てない
  // (アストリッドの創造性が無いまま合流して 2 つ目のエッセンスで止まる、11-24)。0b と同じく止まりで、最終チェックの窓 (TreeRuneAsk) が数えるので種類は runeMiss (未設定に数える)
  for (const m of runeMisses(data, doc)) if (!out.some((x) => x.boxId === m.from && (x.kind === "open" || x.kind === "backHand"))) add(m.from, "runeMiss", runeMissText(doc, m));

  // 1) 形だけで分かる穴: 決めていない芽・MOD を選んでいない当たり
  // 始まりの MOD は自由 (無くてよい、10-22 オーナー)。付けられない時は見本の理由を出す
  { const note = startItemOf(data, doc, mulberry32(1)).note; if (note) add("start", "cantUse", tr(`始まりの形が作れない: ${note}`, `Can't make the starting item: ${note}`)); }
  const hid = stripHidden(doc);
  for (const b of boxes) {
    if (b.split?.some((r) => !r.to)) add(b.id, "open", splitGoneText());
    if (unsetBox(doc, b.id, hid) && !dead.has(b.id)) add(b.id, "open", openText(b, b.out !== "start" && J.holdsAll(b.id), doc));
    if (b.out === "hit" && !b.aim && !divineHitBox(b)) add(b.id, "noAim", tr("付く MOD を選んでいない", "No mod picked for this hit"));
    // フラクチャーの手は完成の MOD にフラクチャーの印がある木だけ (10-25 オーナー「最初にフラクチャーを決めないとフラクチャーオーブを打てないように」)。前に保存した印の無い木の手は穴に
    if (b.hand && effectOf(b.hand.currency) === "fracture" && b.hand.pick !== "random" && !fractureMarks(doc).length) add(b.id, "cantUse", tr("フラクチャーの印が無い (先に完成の MOD でフラクチャーを決めて)", "No fracture mark (set a fracture on the final mods first)"));
    // 触媒のお告げはカタリストで入れた品質にだけ効く。カタリストを打つ手が無ければ効きは乗らない (10-22 オーナー「ちゃんと打つルートが無いとあかん」)。
    // 品質を上げた後かは見本の品質 (中身、S-31b。品質だけ上げる手の後の通り抜け・「n % まで」の打った後の箱も)
    const afterCat = J.afterQuality(b.id);
    if (b.hand?.omens.includes(CATALYSING) && !afterCat) add(b.id, "noCatalyst", tr(`${nameOfKey(CATALYSING, null)}なのにカタリストを打つ手が無い (前にカタリストの手を置く)`, `${nameOfKey(CATALYSING, null)} without a catalyst craft (place a catalyst craft before it)`));
  }

  // 1a) (hand H12) 固定された外れ MOD (フラクチャーで外れが固定された・始めから固定の外れ) で、その側の完成の狙いが枠に入りきらない = この枝は完成できない
  // (10-27 夜オーナー、カマサのティアラの「外れ MOD が固定された」の箱。スイッチ tidyUnder)。固定は消せないので、レアの枠 − 固定の外れ < その側の狙いの数なら届かない。枝の一番上の箱だけに出す
  {
    // 完成の狙いの印の ✦ (フラクチャー済みからの始まり) は外れでない。aims には当たりの箱の札しか無く、印の ✦ を固定の外れと数えた (11-05 8 MOD ワンド)
    const miss = missAims(data, [...aims, ...fractureMarks(doc)]), stuckFix = new Set<string>();
    for (const b of boxes) {
      if (b.parent && stuckFix.has(b.parent)) { stuckFix.add(b.id); continue; }
      if (b.done) continue;
      let item: StageItem;
      try { item = sampleOf(data, doc, b.id, 1).item; } catch { continue; }
      const rare = { ...item, rarity: "rare" as const };
      for (const side of SIDES) {
        const fixed = (side === "prefix" ? item.prefixes : item.suffixes).filter((m) => m.fractured && isMissMod(m, miss, item));
        const want = aims.filter((a) => sideOfMod(data, a.modId) === side).length;
        if (!fixed.length || limitOf(rare, side) - fixed.length >= want) continue;
        stuckFix.add(b.id);
        const sideJa = side === "prefix" ? "プレフィックス" : "サフィックス", sideEn = side === "prefix" ? "prefix" : "suffix";
        // 名前は表 (S-33n9) の列「✦ で固定」: ネームドは名前、ネームレスは「外れ MOD」(名前も値も出さない、S-33n7。段 4 の洗い: 前は乱数の MOD の文を出した)
        const fixedText = fixed.map((m) => rowVerdictOf({ data, doc, it: item, at: b.id, marks: null, scene: "fixed" }, m).kind === "named" ? eleDailyText(data, doc, m.modId, modText(m)) : tr("外れ MOD", "miss mod")); // デイリーの「いずれか」の木は元素の語を「いずれかの元素耐性」に (start E15 ③)
        add(b.id, "fixedFull", tr(`外れに数える固定された MOD (${fixedText.join("・")}) で${sideJa}の枠が足りず、完成の狙い ${want} つが入りきらない (固定は消せないので、この枝は完成できない)`, `Fixed (fractured) mods counted as misses (${fixedText.join(", ")}) leave too few ${sideEn} slots for the ${want} final target(s) (fractured mods can't be removed, so this branch can never finish)`));
        break;
      }
    }
  }

  // 1b) 前の版の「形の合う箱へ」(match) は、人が戻り先を選ぶのを無くした今 (S-52b) は決めていない箱 = 未設定の印 (10-29 オーナー「直して」)。
  for (const b of boxes) if (b.back === MATCH && !b.autoBack) add(b.id, "open", tr("前の版の「形の合う箱へ」の戻り (今は選べない)。次の手・完成・失敗を決める", "Old \"go to the matching box\" return (no longer selectable). Pick a next craft, Finish, or Fail"));

  // 2) 完成に着かない道・抜けられない輪 (矢印を逆に辿って、完成の箱へ行ける箱を集める)
  // 失敗 (ここで終わり) の箱も道の終わり (完成の箱が無いかは完成だけで見る)
  const done = boxes.filter((b) => b.done === "main");
  // 完成の箱が 1 つも無い時の印 (前の「完成にしていない完成の箱 (unfinished) があれば止めない」は unfinished を作らなくなったので無い。12-03 死蔵の片付け)
  if (!done.length) {
    // スイッチ unsetMark: 印は原因の末端の箱に (手・戻り・完成の無い当たり → 無ければほかの末端の箱)。スタートには付けない、スタートしか無い時だけスタート
    // (end A8・end SG-01、10-28 深夜オーナー「末端の枠のせいだからスタートに出したら行かんでしょそもそも」「スタートの枠しかない時は勿論枠はあると思うが」)
    for (const x of noDoneMarks(doc)) add(x.boxId, x.kind, x.text);
  }
  const reach = new Set(boxes.filter((b) => b.done).map((b) => b.id));
  for (let changed = true; changed;) {
    changed = false;
    for (const b of boxes) {
      if (reach.has(b.id)) continue;
      if (b.outs.some((o) => reach.has(o)) || backTo(b.id).some((x) => reach.has(x))) { reach.add(b.id); changed = true; }
    }
  }
  /**
   * 箱 id から下と ↩ の先を辿って、一番浅い未設定の箱 (1) の未設定の知らせと同じ見方 = unsetBox で、付く狙いの無い手の箱 dead は除く)。
   * 描いた未設定が無ければ、畳み・兄弟の重ねの裏の手の無い箱 (end A4 で数えない箱) を behind で返す (sim-rules-run B9。要望 e5cb3f11 12-04:
   * ↩ の先が重ねの裏の箱で「戻りの輪から抜けられない」としか言わず、直す所が見えなかった)
   */
  const openBelow = (id: string): { at: string; behind: boolean } | null => {
    const seen = new Set<string>([id]), q = [...(doc.boxes[id]?.outs ?? []), ...backTo(id)];
    let best: string | null = null, back: string | null = null;
    const shallow = (x: string, y: string | null): boolean => !y || depthOf(doc, x) < depthOf(doc, y);
    while (q.length) {
      const x = q.shift()!; if (seen.has(x)) continue; seen.add(x);
      const t = doc.boxes[x]; if (!t) continue;
      if (unsetBox(doc, x, hid) && !dead.has(x)) { if (shallow(x, best)) best = x; continue; }
      if (hid.has(x) && !t.hand && !t.back && !t.done && !t.split?.length && !dead.has(x) && shallow(x, back)) back = x;
      q.push(...t.outs, ...backTo(x));
    }
    return best ? { at: best, behind: false } : back ? { at: back, behind: true } : null;
  };
  if (done.length) for (const b of boxes) {
    if (reach.has(b.id) || (!b.hand && !b.back && !b.done && !b.split)) continue; // 決めていない芽は 1) で出している
    if (b.back || b.split) {
      // (S-201f、sim-rules-run B9) 輪ではなく行き先の先に未設定の箱があるだけの時は、その箱を指す (要望 df857f7e「直し方が分からない」、オーナー 12-03)
      const open = openBelow(b.id);
      if (open) {
        const n = depthOf(doc, open.at);
        add(b.id, "loop", open.behind
          ? tr(`この先の ${n} 段目に、重ねた枠の裏で手の決まっていない箱がある (その段の重ねの「展開」で開き、手か『完成』『失敗』を決めると直る)`, `A box with no craft lies ahead at step ${n}, hidden behind stacked boxes (open the stack there, then set its craft or mark it done / failed)`)
          : tr(`この先の ${n} 段目に未設定の箱がある (その箱の手か『完成』『失敗』を決めると直る)`, `An unset box lies ahead at step ${n} (set its craft, or mark it done / failed)`));
        const x = out.find((y) => y.boxId === b.id && y.kind === "loop"); if (x) x.unsetAt = open.at;
      }
      else add(b.id, "loop", tr("戻りの輪から抜けられない (完成の箱へ着く道が無い)", "Stuck in a return loop (no way to a done box)"));
    }
    else if (b.hand && b.outs.every((o) => !reach.has(o))) {
      // 狙い無しの振り直し・入れ替えの手 (カオスなど) は人のミス (run B5)。当たりの箱が出ず、打った後が同じ形の箱へ戻るだけになる。
      // 未設定でなく要確認 (輪・届かないと一緒に tree-confirm で道ごとに数える、end A11 ③)
      if (b.hand.free && effectOf(b.hand.currency) === "swap") add(b.id, "noAimSwap", tr(`狙い無しの${nameOfKey(b.hand.currency, null)}は完成へ進まない (当たりの箱が出ない)。手を開いて狙う MOD に ☑ を付ける`, `${nameOfKey(b.hand.currency, null)} with no target never reaches a done box (no hit box). Open the craft and tick a target mod`));
      else add(b.id, "noDone", tr("この先は完成の箱へ一度も着かない", "Nothing below this ever reaches a done box"));
    }
  }

  // 3) 完成の形の食い違い (完成の箱どうしで揃った狙いの数を比べる doneShape) は 11-07 にやめた: 完成の箱に着いた人はそのまま完成で、狙いの数を数え直さない (S-05)。木のチェックは止まりと輪だけ

  // 4) 5 人を辿る・5) 30 人回すは 11-11 にやめた (オーナー「んでまだ最終チェック何人か回してるよね。やめさせてくれ。普通に全枠2周して未設定やバグないかのチェックが最終チェックだ」
  // 「基本2週したら止まるかどうか分かるよな」、end A11 ②)。人を回さず、頭の木のチェック (tree-frame-check = 代表の品で 1 周 + ↩ で着く形でもう 1 周) と 0)〜2) の形の見方だけ
  return ranked(out);
}

/** 止まる・打てない物を先に (10-22 精査で靴の止まりが完成の札の ! の下に埋もれた) */
/** 品にカタリストの品質が入っているか (tree-judge の afterQuality と同じ見方) */
const catQ = (it: StageItem): boolean => !!it.qualityTag && (it.catalystQuality ?? it.quality ?? 0) > 0;
/**
 * 箱 id に着いた品は、来た道でカタリストの品質を触媒のお告げで使い切った後か (上の箱へ辿り、カタリストの手より先に触媒のお告げの手に会う)。
 * 見本の品は箱の中身から作るので品質が残って見える (品質は中身に入らない S-60b)。お告げが品質を全部使うのは試走の品で見た (11-28、品質 60 → 0)
 */
function catUsedAbove(doc: TreeDoc, id: string): boolean {
  for (let x = doc.boxes[doc.boxes[id]?.parent ?? ""]; x; x = doc.boxes[x.parent ?? ""]) {
    if (x.hand?.omens.includes(CATALYSING)) return true;
    if (x.hand && isCatalyst(x.hand.currency)) return false;
  }
  return false;
}
/** 箱の段 (始まり = 1。表示の「n 段目」と同じ数え) */
const depthOf = (doc: TreeDoc, id: string): number => { let n = 0; for (let x = doc.boxes[id]; x; x = doc.boxes[x.parent ?? ""]) n++; return n; };
/**
 * 箱 id から下 (手の結果の子へ。子の ↩ の先も辿る: 同じ中身の箱へまとめた ↩ の先に手がある、S-51d) で、カタリストの手より先に着く触媒のお告げの手の箱 (無ければ null)
 */
function catOmenBelow(doc: TreeDoc, id: string): string | null {
  const kids = new Map<string, string[]>();
  for (const b of Object.values(doc.boxes)) if (b.parent) kids.set(b.parent, [...(kids.get(b.parent) ?? []), b.id]);
  const seen = new Set<string>(), todo = [id];
  while (todo.length) {
    const x = todo.shift()!, b = doc.boxes[x];
    if (!b || seen.has(x)) continue;
    seen.add(x);
    if (b.hand?.omens.includes(CATALYSING)) return x;
    if (b.hand && isCatalyst(b.hand.currency)) continue; // 品質が戻るので、この先は止まらない
    todo.push(...(kids.get(x) ?? []));
    if (b.back && b.back !== MATCH) todo.push(b.back === RESTART ? "start" : b.back);
  }
  return null;
}
const RANK: Partial<Record<CheckKind, number>> = { runeMiss: 0, cantUse: 1, open: 4, loop: 5, noAimSwap: 5, catBack: 5, backHand: 5, noDone: 6 };
function ranked(list: readonly CheckIssue[]): CheckIssue[] {
  return list.map((x, i) => ({ x, i })).sort((a, z) => (RANK[a.x.kind] ?? 9) - (RANK[z.x.kind] ?? 9) || a.i - z.i).map((v) => v.x);
}
