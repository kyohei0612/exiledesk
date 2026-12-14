/**
 * tree-built.ts — 保存・共有に組み上がった木も持たせる (S-104b、開く速さの案 E。11-10 オーナー「作ってよい」)。
 * 保存の形は今までどおり打ち方 (S-104) が正で、組み上がった木 (箱・自動の ↩・まとめ) は「同じ組み方の版で、同じ打ち方から組んだ物」の時だけ使う写し。
 * 版 = 木の組み方の版 (scripts/tree-build-hash.mjs の指紋、本番の作りで __TREE_BUILD__ に埋める)。版が違う・打ち方が違う・写しが無い時は
 * 今どおり打ち方から組み直す (S-100 の「今の決まりで組み直す」はそのまま)。開発の画面 (vite dev) とテストは版が空 = 写しを作らず使わない
 */
import { ref } from "vue";
import type { TreeDoc } from "./tree-model";
import { toRecipeV1 } from "./tree-recipe-v1";
import { eleSlotsBack } from "./tree-ele-slot";
import { DEV_BUILD } from "../../../web/release-flags";
import { unpackJson } from "../../craft-stage/share";

declare const __TREE_BUILD__: string | undefined;
/** 画面の ?off= で切ったスイッチ (開発版の作りだけ効く。名前を並べて版に足す = 切り方が違えば写しを使わない、11-13 最終チェック長 12) */
const offKey = (): string => { if (!DEV_BUILD) return ""; try { const v = new URLSearchParams(location.search).get("off"); return v ? `|off=${v.split(",").filter(Boolean).sort().join(",")}` : ""; } catch { return ""; } };
/**
 * (S-104b ⑦) 開発の画面 (vite serve) の版: 開発サーバーが HTML に入れた今のファイルの指紋 (scripts/vite-tree-build.mjs)。入っていれば開発の画面。
 * 効くファイルが保存されると開発サーバーが知らせ、この画面は読み直すまで写しを作らず使わない (stale。モジュールの差し替えでも消えないよう window に持つ)
 */
type DevWin = { __EXILEDESK_TREE_BUILD__?: string; __EXILEDESK_TREE_STALE__?: boolean };
const devWin: DevWin = import.meta.env.DEV && typeof window !== "undefined" ? (window as unknown as DevWin) : {};
/** 開発の画面か (開発サーバーが版を入れた) */
export const DEV_SERVE_BUILD = typeof devWin.__EXILEDESK_TREE_BUILD__ === "string";
const build0 = typeof __TREE_BUILD__ === "string" && __TREE_BUILD__ ? __TREE_BUILD__ : (devWin.__EXILEDESK_TREE_BUILD__ ?? "");
/** 木の組み方の版 (空 = 写しを作らない・使わない) */
export const TREE_BUILD: string = build0 ? build0 + offKey() : "";
if (DEV_SERVE_BUILD && import.meta.hot) import.meta.hot.on("exiledesk:tree-build", (v: string) => { if (v !== devWin.__EXILEDESK_TREE_BUILD__) devWin.__EXILEDESK_TREE_STALE__ = true; });
/** 今使える版 (開発の画面で読み込んだ後にファイルが変わった間は空 = 写しを作らない・使わない) */
const liveBuild = (): string => (devWin.__EXILEDESK_TREE_STALE__ ? "" : TREE_BUILD);

/** 組み上がった木の写し: v = 組み方の版、rec = 組んだ打ち方の指紋、doc = 組み上がった木 (例のアイテムは外す = 保存の形の examples を使う) */
export interface TreeBuilt { v: string; rec: string; doc: TreeDoc; /** ゲーム 1.0 の決まりで組んだ印 (12-14 から付ける。無い写しは版の指紋で見分ける、recipe C15) */ g?: 1 }

/** 写しを持つ木の大きさの上限 (JSON の字数) */
const BUILT_MAX = 200_000;
/** 鍵の並びに依らない JSON (打ち方の比べ用) */
const stable = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x as object).sort().map((k) => [k, (x as Record<string, unknown>)[k]])) : x));
/** 打ち方の指紋 (例のアイテム・写しは入れない) */
const recOf = (d: TreeDoc): string => { const { examples: _e, built: _b, ...r } = toRecipeV1(d); return stable(r); };

/** 組み上がった木 d の写し (版が空・箱の無い保存の形なら作らない) */
export function builtOf(d: TreeDoc): TreeBuilt | undefined {
  // 古いレシピ (S-104e) は元の写しのまま (古い箱に今の版を付けない = 開き直しても古いレシピ)。今の決まりで組み直しても同じと分かった写しは今の版 (S-104g ⑥)
  if (d.oldBuilt) { const b = JSON.parse(JSON.stringify(d.oldBuilt)) as TreeBuilt; if (TREE_BUILD && isOldSame(d)) { b.v = TREE_BUILD; b.g = 1; } return b; }
  const v = liveBuild();
  if (!v || !d.boxes?.start || d.pre10 || d.schema?.startsWith("exiledesk-recipe/")) return undefined; // 1.0 より前の印の木は 1.0 の写しを付けない (recipe C15)
  const { examples: _e, built: _b, ...doc } = d, s = JSON.stringify(doc);
  // 大きすぎる木は写しを持たない (保存したレシピは手元の保存の場所に積むので。開く時は今どおり組み直す)
  if (s.length > BUILT_MAX) return undefined;
  return { v, rec: recOf(d), doc: JSON.parse(s) as TreeDoc, g: 1 };
}

/** 組み上がった木の完成形が「いずれかの元素耐性」の ①② に借りた元素の MOD (番号の順。名札を戻す時の向き先) */
const anyEleIds = (d: TreeDoc): string[] => (d.memoAims ?? []).filter((a) => a.anyEle && !a.eleOne).sort((x, y) => x.anyEle! - y.anyEle!).map((a) => a.modId);

/** デイリーの順位から開く木の提出の数 (D-50h・recipe C1)。rebuilt = 写しが無く打ち方から組み直した、key = 開いた時の打ち方 (変わったら 1 行を出さない) */
export interface DailyPast { cost: number; rate: number; rebuilt?: boolean; key?: string }
/** 打ち方の並びの鍵 (開いた後に手を置く・外すと変わる) */
const picksKey = (d: TreeDoc): string => { try { return JSON.stringify(toRecipeV1(d).picks ?? []); } catch { return ""; } };
const isPast = (p: unknown): p is DailyPast => !!p && typeof p === "object" && typeof (p as DailyPast).cost === "number" && typeof (p as DailyPast).rate === "number";
/**
 * デイリーの順位から開く木 (提出の数 dailyPast がある木) で、提出の木に入った写し builtZ があれば、組み方の版を比べず組み直さずにその木 (recipe C1)。
 * 写しが無い・読めない・提出の数が無い時は null (今どおり)
 */
export async function fromDailyPast(tree0: TreeDoc): Promise<TreeDoc | null> {
  if (!isPast(tree0.dailyPast) || typeof tree0.builtZ !== "string" || !tree0.builtZ) return null;
  try {
    const b = (await unpackJson(tree0.builtZ as string)) as TreeDoc | null;
    if (!b?.boxes?.start) return null;
    // 写しは開いた木の形 = 例のアイテムの札も写しの完成形が借りた元素へ (「いずれか ①②」の名札、S-10h2 ⑨)
    const tree = eleSlotsBack(tree0, anyEleIds(b));
    const doc = JSON.parse(JSON.stringify(b)) as TreeDoc;
    delete doc.built;
    if (tree.examples) doc.examples = JSON.parse(JSON.stringify(tree.examples)) as NonNullable<TreeDoc["examples"]>;
    // 読み替えさせない印 (daily-open が付ける) は写しにも (写しに印が無いと完成形が「いずれかの元素耐性」に読み替わった、デイリー部長 23)
    if (tree.eleAny) doc.eleAny = tree.eleAny;
    return doc;
  } catch { return null; }
}
/** 開いた木 done に提出の数と写しを載せる (保存したレシピにも残る)。rebuilt = 打ち方から組み直した */
export function markDailyPast(tree: TreeDoc, done: TreeDoc, rebuilt: boolean): void {
  if (!isPast(tree.dailyPast)) return;
  done.dailyPast = { cost: tree.dailyPast.cost, rate: tree.dailyPast.rate, ...(rebuilt ? { rebuilt: true } : {}), key: picksKey(done) };
  if (tree.builtZ) done.builtZ = tree.builtZ;
}
/** 木の上の 1 行に出す提出の数 (打ち方が開いた時と同じ間だけ)。無ければ null */
export function dailyPastOf(d: TreeDoc): DailyPast | null {
  const p = d.dailyPast;
  return isPast(p) && (!p.key || p.key === picksKey(d)) ? p : null;
}
/** 提出の数の 1 行を打ち方を変えて出さなくなった間も、同じ高さの空きを残すか (木が上へ跳ねない、recipe C1 ③・決め 6 = ア、スイッチ dailyPastKeep)。残す時はその数 */
export function dailyPastGap(d: TreeDoc): DailyPast | null {
  const p = d.dailyPast;
  return isPast(p) && !dailyPastOf(d) ? p : null;
}

/** 保存の形 tree の写しが今の組み方の版・同じ打ち方なら、組み上がった木 (例のアイテムは保存の形の物)。使えなければ null = 組み直す */
export function fromBuilt(tree: TreeDoc): TreeDoc | null {
  const b = tree.built, v = liveBuild();
  if (!v || !b || !b.doc?.boxes?.start) return null;
  // 組み方の版が違う写しは、古いレシピとして写しのまま見るだけにする (S-104e、スイッチ oldRecipeView)。無ければ今どおり組み直す
  // 開発の画面はファイルを直すたびに版が変わるので、版の違う写しは見るだけにせず組み直す (S-104b ⑦)
  const old = b.v !== v;
  if (old && DEV_SERVE_BUILD) return null;
  // (S-104b ⑧、開発版の作りだけ) 「いずれかの元素耐性」の木は、保存の形が「いずれか ①②」の名札で写しの指紋は開いた木 (借りた元素) の形なので
  // 比べがいつも外れていた。名札を写しの完成形が借りた元素へ戻してから比べる (fromDailyPast と同じ戻し方。例のアイテムの札も戻した物を使う)
  let src = tree;
  try {
    if (b.rec !== recOf(tree)) {
      if (!DEV_BUILD) return null;
      src = eleSlotsBack(tree, anyEleIds(b.doc));
      if (b.rec !== recOf(src)) return null;
    }
  } catch { return null; }
  const doc = JSON.parse(JSON.stringify(b.doc)) as TreeDoc;
  if (src.examples) doc.examples = JSON.parse(JSON.stringify(src.examples)) as NonNullable<TreeDoc["examples"]>;
  if (old) doc.oldBuilt = JSON.parse(JSON.stringify(b)) as TreeBuilt;
  return doc;
}
/**
 * (スイッチ recipeFrozen、S-104g ⑥) 今の決まりで組み直しても出す木が同じと分かった古い写しの鍵 (版・打ち方の指紋・木の字数と指紋)。
 * 保存したレシピ・共有の写しは書き直さない (S-100c、12-02) = 次に開いた時はまた裏で比べる
 */
const sameOld = ref<ReadonlySet<string>>(new Set());
const oldKey = (b: TreeBuilt): string => { const s = JSON.stringify(b.doc); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return `${b.v}\n${b.rec}\n${s.length}:${h}`; };
/** (S-104g ⑥) 比べで見ない箱の印: 置き場所と、編集の時だけ付く印 (最後に完成を押した印 doneNow・人が手を消した印 sameOff。組み直しでは付かない) */
const NO_SHAPE = new Set(["x", "y", "doneNow", "sameOff", "copied"]);
/**
 * (S-104g ⑥) 出す木の形の指紋: 箱の番号をスタートからの道順 (outs の順に幅優先、届かない箱は後ろ) で振り直してから比べる。
 * 組み直しは番号を頭から振るので、編集で付いた番号 (消した箱の抜け・置いた順) と違っても、同じ木なら同じ指紋。番号の数え (seq) も見ない
 */
function shapeOf(d: TreeDoc): string {
  const { built: _b, oldBuilt: _o, examples: _e, dailyPast: _p, builtZ: _z, droppedOld: _d, midDropped: _m, seq: _s, boxes, ...r } = d;
  const order: string[] = [], seen = new Set<string>(), q = ["start"];
  while (q.length) { const i = q.shift()!; if (seen.has(i) || !boxes[i]) continue; seen.add(i); order.push(i); q.push(...boxes[i]!.outs); }
  order.push(...Object.keys(boxes).filter((i) => !seen.has(i)).sort());
  const no = new Map(order.map((i, n) => [i, `#${n}`]));
  const ren = (v: unknown): unknown => typeof v === "string" ? (no.get(v) ?? v) : Array.isArray(v) ? v.map(ren)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [no.get(k) ?? k, ren(x)])) : v;
  return stable({ ...(ren(r) as object), boxes: order.map((i) => ren(Object.fromEntries(Object.entries(boxes[i]!).filter(([k]) => !NO_SHAPE.has(k))))) });
}
/**
 * 出す木の比べ (写し・例のアイテム・古い印・デイリーの数・開いた時の知らせ (前の版の決めを外した数 = 打ち方の比べにも入れない物)・箱の置き場所は入れない)。
 * 箱の番号・番号の数え・編集の時だけの印も見ない (S-104g ⑥。前は番号ごと比べて、手で組んだ木はほぼ全部「差あり」= 版が変わると帯が出た)
 */
export const sameShown = (a: TreeDoc, b: TreeDoc): boolean => shapeOf(a) === shapeOf(b);
export const markOldSame = (b: TreeBuilt): void => { sameOld.value = new Set([...sameOld.value, oldKey(b)]); };
/** 古い写しのまま開いたが、今の決まりで組み直しても同じ木と分かった (印も 1 行も出さない、S-104g ⑥) */
export const isOldSame = (d: TreeDoc): boolean => !!d.oldBuilt && sameOld.value.has(oldKey(d.oldBuilt));
/** 古いレシピ (S-104e) の印のある木か (印の間は 100 人回す・最終チェックを止め、触る前に今の決まりで組み直す) */
export const isOldRecipe = (d: TreeDoc): boolean => (!!d.oldBuilt && !isOldSame(d)) || !!d.pre10;
/**
 * (recipe C15、スイッチ pre10View) ゲーム 1.0 より前の決まりで組んだ写しか。写しにゲームの版の番号は無いので、1.0 の出し (v1.0.0 = 12-12) から
 * 1.0.5 までの本番の組み方の版 (各出しの commit を scripts/tree-build-hash.mjs で数えた指紋) と、それ以後の写しに付く印 g (builtOf) で見分ける。
 * どちらにも当たらない写し = 1.0 より前。写しの無い保存は、保存の時刻が 1.0 の出しより前なら開く時に印 pre10 を付ける (tree-pre10 の pre10Mark)
 */
const AFTER_10 = new Set(["678a9e9d6dd5c4ff", "5bd8cba5629b1854", "f108807f4509eea2", "48bc59bf6600bf1f"]);
export const isPre10Built = (b: TreeBuilt): boolean => !b.g && !AFTER_10.has(b.v.split("|")[0]!);
/** 古いレシピの印の木で、その写しが 1.0 より前 (見るだけ・触ると「新しい版で組み直す」の案内、recipe C12) */
export const isPre10 = (d: TreeDoc): boolean => !!d.pre10 || (isOldRecipe(d) && isPre10Built(d.oldBuilt!));
