/**
 * tree-confirm.ts — 最終チェックの「要確認」(end A11 ③、案 B、スイッチ stopWin。オーナー 11-25「b」)。
 * 抜けられない輪・完成に着かない道・狙い無しのカオス (run B5) は止まり (未設定) でなく要確認。数えは箱ごとでなく輪・道ごと
 * (完成に着かない箱どうしを親子と ↩ でつないだまとまり 1 つ = 1 つ)。要確認が残る間は「100 人回す」を灰色、全部直すと回せる (sim-rules-end A11。「このままでいい」のボタンは出さない)
 */
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { tr } from "../../../i18n/lang";
import { blocksRun, type CheckIssue } from "./tree-check";
import type { TreeDoc } from "./tree-model";
import { MATCH, RESTART } from "./tree-shape";
import { flag, type Flag } from "../../../web/release-flags";
import { idealHidden } from "./tree-ideal-hide";

/** 要確認に数える知らせの種類 (輪・完成に着かない・狙い無しのカオス・品質の無い 2 周目が触媒のお告げで止まる ↩ = catBack、S-60f 11-28) */
const KINDS = new Set<string>(["loop", "noDone", "noAimSwap", "catBack"]);
/**
 * (end A11 ③ 11-28) 最終チェックを押して初めて分かる止まりも要確認 (オーナー「要確認でおｋ 未設定ではないからな最終チェック押せるって事は」):
 * 戻り先の手が打てない (backHand)・ルーンの刺し忘れ (runeMiss)・下に手のある箱に中身の違う形が着く (frameMix)。輪・道とまとめず 1 つずつ
 */
const ONE = new Set<string>(["catBack", "backHand", "runeMiss", "frameMix"]);
/** この知らせは要確認か */
export const isConfirm = (x: Pick<CheckIssue, "kind">): boolean => KINDS.has(x.kind) || ONE.has(x.kind);
/**
 * 下の帯・上の札の「未設定 n つ」に数えるか (案ア、オーナー 11-25「あ」)。直さないと回せない物 (合格を止める = blocksRun) だけ。
 * 要確認 (isConfirm) は数えない。知らせ 7 種類 (↩ の中身違いなど) は 12-03 から数える (sim-rules-end A8 ⚠3 決)。箱ごとの数えは tree-unset の unsetIds
 */
export const isUnset = (x: Pick<CheckIssue, "kind">): boolean => !isConfirm(x) && blocksRun(x.kind);

/** 要確認 1 つ (輪・道 1 つ)。key = 頭の箱 + まとまりの箱 (木を変えて顔ぶれが変わると別の要確認 = 見た印も外れる) */
export interface ConfirmGroup { key: string; head: string; boxes: string[]; title: string; why: string; /** 狙い無しのカオスの箱 (「手を開いて ☑ を付ける」で開く) */ aimBox?: string;
  /** (catBack) 品質の無い 2 周目の人が止まる触媒のお告げの手の箱。頭 = 止まる人が通る ↩ の箱 (S-60f、11-28) */ stopAt?: string;
  /** (1 つずつの要確認) 知らせの種類 (カードの言葉を分ける) */ kind?: string;
  /** (catBack、スイッチ lapTwo) 同じ所で止まる ↩ の箱を 1 枚にまとめた時の ↩ の箱。今は作らない (12-03 まとめの分かれ道を消した)。confirm-focus.ts は無ければ頭 1 つで読む */ backs?: string[];
  /** (catBack、スイッチ annulBack) 直す所 = 品質の無い品が入る ↩ の箱 (頭と同じ、S-201g ⑧ 11-29) */ branch?: string }

const depthOf = (doc: TreeDoc, id: string): number => { let n = 0; for (let b = doc.boxes[id]; b?.parent; b = doc.boxes[b.parent]) n++; return n; };
/** 箱の手の名前 (画面は品のベースから引く口を渡す = ルームの名前も出る。無ければデータの名前) */
const nameIn = (doc: TreeDoc, id: string, nameOf: (key: string) => string): string => { const h = doc.boxes[id]?.hand; return h ? nameOf(h.currency) : tr("箱", "box"); };
/** 箱の ↩ の行き先 (分かれ目の ↩ も。スタートからやり直しは start)。要確認のカード (checkCard) が輪の道を書くのにも使う */
export const backOf = (doc: TreeDoc, id: string): string[] => {
  const b = doc.boxes[id];
  if (b?.split) return b.split.flatMap((r) => (r.to ? [r.to] : []));
  if (!b?.back || b.back === MATCH) return [];
  return [b.back === RESTART ? "start" : b.back];
};

/**
 * (sim-rules-run B12、スイッチ stackSibOnly、オーナー 12-04「ア」) 理想手のレーンに描いた未設定がある間は、完成まで隠す外れ (layout C11) を指す要確認を出さない
 * = 「未設定 n 個・次へ」で先に未設定を埋めさせる (埋めると外れが出て、その時に要確認が出て直せる)。指す = 箱・先の未設定の箱 (unsetAt) が隠す外れ、
 * または輪・完成に着かない道 (loop・noDone) の先 (下と ↩ の行き先) の手の無い箱が隠す外れ。要望 ea0d6afb・e5cb3f11 (いとこの重ねを開いた後)
 */
export function deferHiddenConfirm(doc: TreeDoc, issues: readonly CheckIssue[]): CheckIssue[] {
  if (!flag("stackSibOnly" as Flag)) return [...issues];
  const ih = idealHidden(doc);
  if (!ih.size || !issues.some((x) => isUnset(x) && !ih.has(x.boxId))) return [...issues];
  const open = (id: string): boolean => { const b = doc.boxes[id]; return !!b && !b.hand && !b.back && !b.done && !b.split?.length; };
  const behind = (x: CheckIssue): boolean => {
    if (ih.has(x.boxId) || (x.unsetAt && ih.has(x.unsetAt))) return true;
    if (x.kind !== "loop" && x.kind !== "noDone") return false;
    const seen = new Set<string>([x.boxId]), q = [...(doc.boxes[x.boxId]?.outs ?? []), ...backOf(doc, x.boxId)];
    while (q.length) {
      const id = q.shift()!; if (seen.has(id)) continue; seen.add(id);
      const b = doc.boxes[id]; if (!b) continue;
      if (open(id)) { if (ih.has(id)) return true; continue; }
      q.push(...b.outs, ...backOf(doc, id));
    }
    return false;
  };
  return issues.filter((x) => !(isConfirm(x) && behind(x)));
}

/** 要確認の知らせを輪・道ごとにまとめる (上の段から、同じ段は左から) */
export function confirmGroups(doc: TreeDoc, issues: readonly CheckIssue[] | null | undefined, nameOf: (key: string) => string = (k) => nameOfKey(k, null)): ConfirmGroup[] {
  // 完成の箱が 1 つも無い木の「完成の箱がまだありません」(noDone) は輪・道でなく組みかけなので数えない
  if (!Object.values(doc.boxes).some((b) => b.done === "main")) return [];
  const all = (issues ?? []).filter((x) => isConfirm(x) && doc.boxes[x.boxId]);
  if (!all.length) return [];
  // 止まる ↩ (catBack) は輪・道とまとめず 1 つずつ (直すのはその ↩ の箱、止まるのは下の触媒のお告げ)。最終チェックで分かる止まり (backHand・runeMiss・frameMix) も 1 つずつ
  const at = (id: string): [number, number] => [depthOf(doc, id), doc.boxes[id]?.x ?? 0];
  const cmp = (a: string, z: string): number => at(a)[0] - at(z)[0] || at(a)[1] - at(z)[1];
  const ones = all.filter((x) => ONE.has(x.kind) && (x.kind !== "catBack" || (x.stopAt && doc.boxes[x.stopAt])));
  // (S-201g ⑥、スイッチ lapTwo) 同じ箱で止まる ↩ を 1 枚にまとめる分かれ道は消した (12-03 死蔵の片付け)。annulBack (本番に出し済み) が
  // 「戻る枝が複数ある時は、最後に戻った枝ごとに要確認 1 つ」(オーナー 11-28「原因となってるなら枝の最終の数だけ要確認出したら？」) で ⑥ のまとめを止めるので、まとめは通らなかった
  const cat = ones.map((x): ConfirmGroup => {
    const at = depthOf(doc, x.boxId) + 1;
    if (x.kind !== "catBack") return { key: `${x.kind}:${x.boxId}`, head: x.boxId, boxes: [x.boxId], kind: x.kind, title: tr(`${at} 段目: ${x.text}`, `Step ${at}: ${x.text}`), why: x.text };
    const stop = x.stopAt!, stopStep = depthOf(doc, stop) + 1;
    return {
      key: `cat:${x.boxId}:${stop}`, head: x.boxId, boxes: [x.boxId, stop], stopAt: stop, kind: x.kind,
      // (スイッチ annulBack) 直す所 = この ↩ の箱そのもの (品質の無い品が入って ↩ で戻る箱。↩ をやめて手を置けばここで止まりが消える)。
      // 前はこの ↩ を結果に持つ手の箱 (親) を指していた (オーナー 11-29「直す枠の親を指してしまってる…1フラクチャー1ハズレのとこやね」r/d-ff66fc2cf6)
      ...(flag("annulBack" as Flag) ? { branch: x.boxId } : {}),
      title: tr(`${at} 段目の ↩ で戻った人が ${stopStep} 段目の${nameIn(doc, stop, nameOf)}で止まります`, `Runs returning (↩) from step ${at} stop at the ${nameIn(doc, stop, nameOf)} on step ${stopStep}`),
      why: x.text,
    };
  });
  const hit = all.filter((x) => !ONE.has(x.kind));
  const ids = new Set(hit.map((x) => x.boxId));
  const noAim = new Set(hit.filter((x) => x.kind === "noAimSwap").map((x) => x.boxId));
  // まとまり = 要確認の箱どうしを親子・↩ でつないだ物 (完成に着かない箱は下も ↩ の先も完成に着かないので、輪 1 つ・道 1 つが 1 つにまとまる)
  const up = new Map<string, string>([...ids].map((id) => [id, id]));
  const root = (id: string): string => { let r = id; while (up.get(r) !== r) r = up.get(r)!; up.set(id, r); return r; };
  const join = (a: string, b: string): void => { if (ids.has(a) && ids.has(b)) up.set(root(a), root(b)); };
  for (const id of ids) {
    const b = doc.boxes[id]!;
    if (b.parent) join(id, b.parent);
    for (const o of b.outs) join(id, o);
    for (const t of backOf(doc, id)) join(id, t);
  }
  const by = new Map<string, string[]>();
  for (const id of ids) by.set(root(id), [...(by.get(root(id)) ?? []), id]);
  return [...by.values()].map((boxes) => {
    const sorted = [...boxes].sort(cmp);
    // 頭 = 狙い無しのカオスがあればその箱 (直す所)、無ければまとまりの一番上の手の箱
    const aimBox = sorted.find((id) => noAim.has(id));
    const head = aimBox ?? sorted.find((id) => doc.boxes[id]?.hand) ?? sorted[0]!;
    const step = depthOf(doc, head) + 1;
    const title = tr(`${step} 段目の${nameIn(doc, head, nameOf)}から先が完成に進みません`, `Nothing after the ${nameIn(doc, head, nameOf)} on step ${step} reaches a done box`);
    // 戻り先 = 狙い無しのカオスはその打った後の ↩ の先、輪はまとまりの中の一番上の ↩ の先
    const from = aimBox ? doc.boxes[aimBox]!.outs : boxes;
    const backs = [...new Set(from.flatMap((id) => backOf(doc, id)))].sort(cmp);
    const top = backs[0], topStep = top ? depthOf(doc, top) + 1 : 0, topName = top ? nameIn(doc, top, nameOf) : "";
    const k = boxes.filter((id) => doc.boxes[id]?.hand).length;
    // (sim-rules-run B9) 輪でなく先に未設定の箱があるだけの時は、その知らせ (「この先の n 段目に未設定の箱がある」) を原因に
    const unsetAhead = hit.find((x) => x.kind === "loop" && boxes.includes(x.boxId) && x.unsetAt);
    const why = unsetAhead ? unsetAhead.text : aimBox
      ? top
        ? tr(`狙う MOD が決まっていない (狙い無し) ので、打っても ${topStep} 段目の${topName}へ戻るだけ`, `No target mod is ticked, so every roll just returns to the ${topName} on step ${topStep}`)
        : tr("狙う MOD が決まっていない (狙い無し) ので、当たりの箱が出ない", "No target mod is ticked, so no hit box ever appears")
      : top
        ? k > 1
          ? tr(`外れが ↩ で ${topStep} 段目の${topName}へ戻り、${k} つの手の箱の間を回るだけで完成の箱へ着かない`, `Misses return (↩) to the ${topName} on step ${topStep} and just circle between ${k} crafts without reaching a done box`)
          : tr(`外れが ↩ で ${topStep} 段目の${topName}へ戻るだけで、完成の箱へ着く道が無い`, `Misses only return (↩) to the ${topName} on step ${topStep}; no way to a done box`)
        : tr("行き先が失敗か決めていない箱で終わり、完成の箱へ着く道が無い", "Every path ends in a fail or an undecided box; no way to a done box");
    return { key: `${head}:${[...boxes].sort().join(",")}`, head, boxes: sorted, title, why, ...(aimBox ? { aimBox } : {}) };
  }).concat(cat).sort((a, z) => cmp(a.head, z.head));
}
