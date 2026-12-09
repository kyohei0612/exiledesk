/**
 * tree-sure-frac.ts — 確定フラクチャー (D-03・S-43a、11-09 オーナー「フラクチャーの際は確定でそのMODが付与され、ハズレは33％とする（3つに1回成功として費用はカウント）」→「おけ両方それでいい」)。
 * ✦ の印 (完成形の「フラクチャー」) があり「ベースから」(フラクチャー済みから始めない) 木は、デイリーもシミュも ✦ の数を問わず、フラクチャーの手は
 * エンジンの起こりうる結果 (stepOutcomes) のうち ✦ の印の MOD が固定された物だけを残す (外れの枝なし)。費用はその手を fracturePool() 回分 (3、1.0 = スイッチ patch100a は 4 = hand H10a)。
 * エンジンは変えない。✦ の印の無い木は乱数のまま (S-41。確定フラクチャーの費用は 11-05 に撤回、11-05 オーナー「ツリーに勝手に足しやがって2度とすんなまじで」)
 */
import { aimHits, allMods, type PatchData, type StageApply, type StageItem, type StageMod } from "../../craft-stage/engine";
import { eleClaimOf, missAims } from "./tree-miss";
import { aimTargetOf } from "./tree-ele-any";
import { stepOutcomes } from "../sim-engine";
import { fracturePool } from "../sim-odds";
import { newlyFractured } from "./tree-frac-pick";
import { effectOf, engineOmens } from "./tree-hands";
import { boxAims, fractureMarks, startsFractured, type Aim, type Hand, type TreeDoc } from "./tree-model";
import { tr } from "../../../i18n/lang";

/**
 * この木のフラクチャーが確定か = ベースから (フラクチャー済みから始めない) で ✦ の印がある木 (✦ の数は問わない。2 つ以上で自動で白ベースからになった木も、✦ のどれか 1 つが固定)。
 * S-43a、オーナー 11-15「フラクチャー固定設定なのに失敗が枠出る」・11-23「フラクチャー失敗はツリーには出さない約束のはず」
 */
export const sureFracDoc = (doc: TreeDoc): boolean => !startsFractured(doc) && fractureMarks(doc).length > 0;
/** この木のこの手が確定フラクチャーか (確定の木のフラクチャーの手) */
export const sureFracOn = (doc: TreeDoc, h: Hand | null | undefined): boolean =>
  !!h && effectOf(h.currency) === "fracture" && (sureFracDoc(doc) || noMarkFrac(doc, h));
/**
 * (S-41b、スイッチ startShape) 印の無い木の乱数のフラクチャーも外れの箱を出さず、狙い MOD が固定された結果だけ・使う物は fracturePool() 回分 (1.0 は 4、確定フラクチャーと同じ 1 つの決まり)。
 * 印の木と違い、狙いごとの箱は分けたまま (☑ ありは ☑ の箱、狙い無しは固定されうる完成の狙いごとの箱)
 */
export const noMarkFrac = (doc: TreeDoc, h: Hand | null | undefined): boolean => !!h && effectOf(h.currency) === "fracture" && !fractureMarks(doc).length;
/**
 * 印の無い木のフラクチャーで起こりうる結果が 0 (☑ の MOD が固定されえない・狙い無しで固定されうる MOD も外れも無い) = 手の窓で断る訳 (sim-rules-hand H13、12-03 朝)。
 * only = 起こりうる結果の一覧 (possibleOutsOf。当たり 0 の時は null)。置けると null
 */
export const fracNoneWhy = (doc: TreeDoc, h: Hand | null | undefined, only: readonly unknown[] | null | undefined): string | null =>
  noMarkFrac(doc, h) && !only?.length ? tr("この品では固定される結果が無い (☑ の MOD がまだ付いていない・未発現・冒涜で付いた物は固定されない)", "Nothing on this item can be fractured this way (ticked mods that aren't on it yet, unrevealed or desecrated mods can't be fractured)") : null;
/** 印の無い木のフラクチャーの手の箱の当たりの札 (子の当たりの箱の狙い) */
export const fracKidAims = (doc: TreeDoc, boxId: string): Aim[] => (doc.boxes[boxId]?.outs ?? []).flatMap((o) => { const c = doc.boxes[o]; return c?.out === "hit" ? boxAims(c) : []; });
/** 固定されてよい狙い: ✦ の印、印の無い木は own (子の当たりの箱の札)、無ければ完成の狙い全部 */
const fracTargets = (doc: TreeDoc, own?: readonly Aim[]): readonly Aim[] => { const m = fractureMarks(doc); return m.length ? m : own?.length ? own : (doc.memoAims ?? []).filter((a) => !a.fractured); };
/** エンジンの結果のうち、固定されてよい狙いが新しく固定された物 (確定フラクチャーの行き先の全部) */
export function sureFracOuts(data: PatchData, doc: TreeDoc, item: StageItem, h: Hand, own?: readonly Aim[]): Array<{ p: number; item: StageItem }> {
  const t = fracTargets(doc, own), ele = eleFixOk(data, doc, item);
  return (stepOutcomes(data, item, h.currency, engineOmens(h)) ?? []).filter((o) => {
    if (o.void) return false;
    const m = newlyFractured(item, o.item);
    return !!m && t.some((a) => aimHits(m, aimTargetOf(data, a), { data, sameText: true }) && ele(a, m));
  });
}
/**
 * 印の無い木 (✦ の印の無い完成形) で「いずれか」の札に固定してよい元素耐性 = 打つ前の品でその番号が取った物 (S-10h2 ①。取られなかった元素耐性は外れなので、
 * 固定されても「いずれか」の当たりにしない。前は文の当たりだけで見て、外れの冷気が固定された人が「① が ✦ になった」の箱へ進み、見本 (火が ✦) と中身が違って止まった)。
 * 完成形より後の番号 (使い回し、S-10h ⑧) は、完成形の本が取っていない元素耐性。✦ の印のある木は今どおり (✦ の本が ✦ の元素耐性を先に取る = 要望 c2f5c5fd)
 */
function eleFixOk(data: PatchData, doc: TreeDoc, item: StageItem): (a: Aim, m: StageMod) => boolean {
  const goals = (doc.memoAims ?? []).filter((a) => a.anyEle);
  if (fractureMarks(doc).length || !goals.length) return () => true;
  // 同じ元素耐性かは系統で見る (元素耐性は元素ごとに 1 系統・品に 1 つ)
  const got = new Map([...eleClaimOf(item, missAims(data, goals))].map(([y, x]) => [x.anyEle!, y.family] as const)), taken = new Set(got.values());
  return (a, m) => { if (!a.anyEle) return true; const fam = got.get(a.anyEle); return fam ? fam === m.family : !taken.has(m.family); };
}

/**
 * 確定フラクチャーの結果: エンジンの結果のうち ✦ の印の MOD が新しく固定された物。外れ (✦ の無い MOD) は固まらない。
 * ✦ の MOD が品に 2 つ以上ある時、どれが固まるかは rng を渡せば回すたびにエンジンの起こりやすさで乱数 (100 人回し)、渡さなければ一番起こりやすい物 (見本・配置の代表)。
 * どれが固まっても同じ 1 つの箱「✦ のどれか」へ進む (S-43a、オーナー 11-23「そらいずれかの耐性でヒットしたら進むって話だから別に乱数で回したときすすめない？」)。
 * 印の MOD が固定される結果が無い (打てない・印の MOD がまだ付いていない) 時は null = 呼ぶ側はいつもどおり打つ
 */
export function sureFracture(data: PatchData, doc: TreeDoc, item: StageItem, h: Hand, rng?: () => number, own?: readonly Aim[]): StageApply | null {
  const hits = sureFracOuts(data, doc, item, h, own);
  if (!hits.length) return null;
  // 乱数は ✦ の候補が 2 つ以上の時だけ引く (1 つの木は回しの乱数の並びを変えない)
  const many = !!rng && hits.length > 1;
  let r = many ? rng!() * hits.reduce((n, o) => n + o.p, 0) : -1;
  const best = many ? hits.find((o) => (r -= o.p) < 0) ?? hits[hits.length - 1]! : hits.reduce((x, y) => (y.p > x.p ? y : x));
  return { applied: true, item: best.item, added: [], removed: [] };
}

/**
 * 確定フラクチャーの箱の札 = 見本で固定される ✦ の印の狙い (✦ の MOD が品に 1 つならその物、2 つ以上なら一番起こりやすい物)。固定されえなければ null。
 * 回しではどの ✦ が固まってもこの 1 つの箱へ進む (tree-outcome の boxOutcomeOf)
 */
export function sureFracAim(data: PatchData, doc: TreeDoc, item: StageItem, h: Hand): Aim | null {
  const r = sureFracture(data, doc, item, h), m = r ? newlyFractured(item, r.item) : null;
  return m ? fractureMarks(doc).find((a) => aimHits(m, aimTargetOf(data, a), { data, sameText: true })) ?? null : null;
}

/**
 * 確定フラクチャーなのに、この品には ✦ の印の MOD が固定されえない (まだ付いていない・未発現の行だけ・冒涜で付いた = E-41) か。
 * true なら「選んだ MOD が固定された」の箱を作らず、手の窓で断る (S-43a、スイッチ treeSureFracNeedMod。
 * 要望 f38701c1: 未発現の付いた品にフラクチャーを置くと、付いていない選んだ MOD が固定された題の箱が出た)。
 * フラクチャーそのものが打てない品 (MOD が 4 つ無い等) はエンジンの断りに任せる = false
 */
export const sureFracMissing = (data: PatchData, doc: TreeDoc, item: StageItem, h: Hand | null | undefined): boolean =>
  sureFracOn(doc, h) && !!stepOutcomes(data, item, h!.currency, engineOmens(h!))?.some((o) => !o.void) && !sureFracture(data, doc, item, h!);

/**
 * 確定フラクチャーが置けない訳 (sureFracMissing の時だけ): "desecrated" = ✦ の MOD が冒涜で付いた物として品にある (E-41 で固定されない)、
 * "none" = ✦ の MOD が品に無い (未発現の行だけの時も)。置ける時は null。手の窓はこの訳ごとの短い文をポップアップで出す
 */
export function sureFracWhy(data: PatchData, doc: TreeDoc, item: StageItem, h: Hand | null | undefined): "desecrated" | "none" | null {
  if (!sureFracMissing(data, doc, item, h)) return null;
  const marks = fractureMarks(doc);
  const des = allMods(item).some((m) => !m.unrevealed && !!m.desecrated && marks.some((a) => aimHits(m, aimTargetOf(data, a), { data, sameText: true })));
  return des ? "desecrated" : "none";
}

/** 置けない訳の字 (ポップアップ・手の窓の一言・開いた木の箱の「打てない手」の印で同じ 1 つ) */
export const sureFracWhyText = (why: "desecrated" | "none"): string =>
  why === "desecrated" ? tr("冒涜で付いた MOD にはフラクチャーを打てません。", "Desecrated mods can't be fractured.") : tr("フラクチャー予定の MOD がまだ付いていません。", "The mod you chose to fracture isn't on this item yet.");

/** 確定フラクチャーで使う物: カレンシーとお告げを fracturePool() 回分 (3 回に 1 回成功 = 33%、1.0 は 4 回に 1 回 = 25%。文は tree-names の sureFracText と同じ数) */
/**
 * 確定フラクチャーの使う物 (S-43a)。オーブとお告げは fracturePool() 回分 (3、1.0 は 4)。スイッチ sureFracAll の間は、今の品でフラクチャーまでに使った物全部も同じ回数分にする
 * (uses − itemUses = 今の品を始めてから使った物、その (回数 − 1) 回分を足す。始まりの品の値段の (回数 − 1) 回分は呼ぶ側が足す = sureFracRedo)
 */
export function useSureFrac(h: Hand, use: (key: string, n: number) => void, uses: Readonly<Record<string, number>> = {}, itemUses: Readonly<Record<string, number>> = {}, redoUse: (key: string, n: number) => void = use): void {
  const pool = fracturePool();
  use(h.currency, pool);
  for (const o of engineOmens(h)) use(o, pool);
  // 作り直しの分 (それまでの使った物の 2 回分) は redoUse へ (まとめの内訳 S-70d。数は同じ)
  for (const [k, n] of Object.entries(uses)) { const d = n - (itemUses[k] ?? 0); if (d > 0) redoUse(k, d * (pool - 1)); }
}
/** 確定フラクチャーで足す始まりの品の数 (スイッチ sureFracAll の間は 2 = 3 回分のうち足りない分 (1.0 は 3)、閉じている間は 0) */
export const sureFracRedo = (): number => (fracturePool() - 1);
/** 箱ごとの確定フラクチャーの作り直し分 (神と、足した始まりの品の数) */
export type FracRedo = Record<string, { div: number; items: number }>;
/** 作り直し分を箱 at に足す (まとめの内訳 S-70d、スイッチ runSumWords の間だけ数える。100 人回しの数は変えない) */
export function fracRedoAdd(acc: FracRedo, at: string, div: number, items: number): void {
  if ((!div && !items)) return;
  const a = (acc[at] ??= { div: 0, items: 0 });
  a.div += div; a.items += items;
}
