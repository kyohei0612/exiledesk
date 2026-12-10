/**
 * tree-recipe-v1.ts — 保存の形 v1 = 打ち方だけ (S-104〜recipe D2。10-29 オーナー「そしたら古いレシピでも使えるもんな。新旧システム導入しよう」)。
 * 保存するのは木の前提 (TreeDoc の箱以外の欄) と、決めた箱ごとの「人の決め」(picks) だけ。結果の箱・自動の ↩・まとめ・位置は持たず、開くたびに
 * 今の決まりで組み直す (画面側 views/simulator/tree/tree-rebuild.ts)。決めは道の札 (S-106、⑦18 案 A) で箱に結ぶ。
 * 今の木 (schema 0〜2 の TreeDoc) から v1 への口は toRecipeV1 の 1 つだけ (recipe D4、⑦21 案 A。位置の読み替えは要らない)
 */
import { bothOf, boxAims, kindOfHand, type Aim, type Hand, type TreeBox, type TreeDoc } from "./tree-model";
import { CATALYSING, effectOf, PICK_EFFECTS } from "./tree-hands";
import type { StageItem } from "../../craft-stage/types";
import { fromEleSlots } from "./tree-ele-slot";

export const RECIPE_V1 = "exiledesk-recipe/1";
/** 箱 1 つの人の決め。at = 道の札、hand = 打つ手 (☑ は aims、触媒の高貴の前のカタリストは pre)、ほかは箱の印 */
/** back = 前の版で人が選んだ ↩ の行き先 (道の札、または形の合う箱へ match・作り直し restart。S-52b の「読めてそのまま回る」、組み直しで付け直す) */
/** open = 決めの無い削減の手前の枠 (S-65c ⑪、鍵 l:)。保存した時にその枠があった印 (開く時に兄弟の枠の決めを写さない = 写すのは枠の無かった古いレシピだけ) */
export interface RecipePick { at: string; hand?: Hand; aims?: Aim[]; pre?: string; done?: "main" | "fail"; note?: string; unwanted?: string[]; noAutoBack?: true; /** (S-28n ④) ↩ の箱に人が置き替えた手の印 */ ownBack?: true; back?: string; open?: true; /** 人が最後に手を置いた時刻 (newerHome) */ touched?: number; /** 手を替えた時刻の印 (S-190d、スイッチ sibOne。下に後からできた箱へ替える前の兄弟の手を写さない) */ redoAt?: number }
/** 削減の手前の枠の箱か (鍵に l:lo / l:eq / l:hi。tree-whittle の lvPart と同じ見方、読み込みの輪を作らないためここに 1 行) */
const isLvFrame = (b: TreeBox): boolean => /(^|;)l:(lo|eq|hi)(;|$)/.test(b.junkKey ?? "");
/** 要確認の一覧 (S-107、⑦20 案 A): 組み直した木に札が無い決め (gone)・前の版の人の ↩ (back)・分かれ目 (split)・読めなかった箱 (check)。保存し直しても持ち越す */
export interface RecipeOrphan { at: string; why: "gone" | "back" | "split" | "check"; raw: unknown }

/**
 * 保存の形 v2 = v1 + 例のアイテム (S-200 ⑦・決め (c)): 箱ごとの代表の品 (箱のカード) を道の札で持つ。開く時は同じ配置の枝なら保存の例を代表にする (tree-frame)。
 * v1 は例が無いだけの同じ形 (1 段で読む、recipe D4)。例の無い古いレシピはその時だけ種 1 つで出し、次の保存から入れる。% は持たない (決め (d))
 */
export const RECIPE_V2 = "exiledesk-recipe/2";
/** 例のアイテム = 代表の品からベースの欄 (始まりの品と同じ物) を抜いた物 */
export type RecipeExample = Omit<StageItem, "cls" | "base" | "baseJa" | "itemLevel">;
export const slimExample = (it: StageItem): RecipeExample => { const { cls: _c, base: _b, baseJa: _j, itemLevel: _l, ...rest } = it; return clone(rest); };
/** 例のアイテム → 品 (ベースの欄は始まりの品から)。欄の順は始まりの品にそろえる (品の鍵 itemKeyOf は JSON なので、順が違うと同じ品が別の鍵になる) */
const BASE_KEYS = new Set(["cls", "base", "baseJa", "itemLevel"]);
export function fullExample(start: StageItem, ex: RecipeExample): StageItem {
  const out: Record<string, unknown> = {}, e = ex as Record<string, unknown>, s = start as unknown as Record<string, unknown>;
  for (const k of Object.keys(s)) if (BASE_KEYS.has(k)) out[k] = s[k]; else if (k in e) out[k] = clone(e[k]);
  for (const k of Object.keys(e)) if (!(k in out)) out[k] = clone(e[k]);
  return out as unknown as StageItem;
}

/** 保存の形 (v1・v2) か */
export const isRecipeV1 = (d: { schema?: unknown } | null | undefined): boolean => d?.schema === RECIPE_V1 || d?.schema === RECIPE_V2;

/** 結果の箱の札 (親の中で): 結果の種類 + 当たりの MOD + 側の鍵 */
export const outKey = (b: TreeBox): string => `${b.out}${b.aim ? `:${b.aim.modId}#${b.aim.tier}` : ""}${b.junkKey ? `[${b.junkKey}]` : ""}`;
/** 子の箱と道の札 (同じ札が 2 つ以上なら 2 つ目から ~n) */
export function childKeysOf(d: TreeDoc, id: string, key: string): Array<[string, string]> {
  const seen = new Map<string, number>();
  return (d.boxes[id]?.outs ?? []).flatMap((o): Array<[string, string]> => {
    const c = d.boxes[o];
    if (!c) return [];
    const k = `${key}/${outKey(c)}`, n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return [[o, n > 1 ? `${k}~${n}` : k]];
  });
}
/** 箱 1 つの道の札 (親をたどる。見本の種にも使う = box D11、箱の id が組み直しで変わっても同じ見本) */
export function pathKeyOf(d: TreeDoc, id: string): string {
  const b = d.boxes[id];
  if (!b || !b.parent || id === "start") return id === "start" ? "s" : `?${id}`;
  const pk = pathKeyOf(d, b.parent);
  return childKeysOf(d, b.parent, pk).find(([c]) => c === id)?.[1] ?? `${pk}/?${id}`;
}
/** 木の全部の箱の道の札 (スタート = s、上の段から) */
export function pathKeysOf(d: TreeDoc): Map<string, string> {
  const m = new Map<string, string>();
  const q: Array<[string, string]> = d.boxes.start ? [["start", "s"]] : [];
  while (q.length) { const [id, k] = q.shift()!; m.set(id, k); q.push(...childKeysOf(d, id, k)); }
  return m;
}

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/**
 * 当たりの箱の ☑ (前の「どれか」は MOD ごとに分ける、⑦21)。「2 つとも付いた」箱 (鍵 a:、hand C8) の札は先頭の狙いだけなので、
 * 組 (a:) にあってほかの当たりの箱に無い狙いも足す (S-10h2 ⑪: 偉大なる高貴でいずれか 2 本を ☑ すると ② は 1 本だけの箱が無く、☑ が ①① になって ② が落ちた)
 */
function hitAimsOf(d: TreeDoc, b: TreeBox): Aim[] {
  const hits = b.outs.map((o) => d.boxes[o]).filter((c): c is TreeBox => c?.out === "hit");
  const out = hits.flatMap((c) => boxAims(c).map((a) => ({ ...a })));
  const have = new Set(out.filter((a) => !a.eleOne).map((a) => a.modId)), goals = new Map([...(d.memoAims ?? [])].reverse().map((g) => [g.modId, g] as const));
  for (const c of hits) for (const id of bothOf(c.junkKey)) {
    if (have.has(id)) continue;
    const g = goals.get(id), lead = out.find((a) => a.anyEle && !a.eleOne);
    // 完成形に無い札 (いずれかの使い回し = S-10h ⑧) は、付いた「いずれか」の次の番号で
    const a: Aim | null = g ? clone(g) : lead ? { ...clone(lead), modId: id, anyEle: Math.max(...out.filter((x) => x.anyEle && !x.eleOne).map((x) => x.anyEle!)) + 1 } : null;
    if (a) { out.push(a); have.add(id); }
  }
  return hits.length || !b.hand ? out : gotAimsOf(b.hand, b.outs.flatMap((o) => (d.boxes[o]?.out === "lost" ? [d.boxes[o]!.junkKey ?? ""] : [])), d.memoAims ?? []);
}
/**
 * (recipe D2b) 当たりの箱を作らない付ける / 入れ替える手 (残したい MOD の付くカオスなど、hand-table A6) の ☑ は、狙いが消えた箱の付いた狙いの鍵 `g:` (hand D11) にだけ出る。
 * 狙いが消えた箱の鍵 (keys) の g: の MOD を完成の狙い (goals) の札で返す。狙い無し・エッセンスなど付ける / 入れ替える手でなければ [] (エッセンスは ☑ 無しでも g:、hand G4)。
 * 前は当たりの箱からだけ拾い ☑ が [] で保存され、組み直すと g: の枝とその下の決めが消えた (12-05 デイリーのハード 3 本が完成 0%)
 */
export function gotAimsOf(h: Hand, keys: readonly string[], goals: readonly Aim[]): Aim[] {
  if (h.free || !PICK_EFFECTS.includes(effectOf(h.currency))) return [];
  // g: の読みは tree-keep の gotOf と同じ (読み込みの輪を作らないためここに 1 行)
  const ids = new Set(keys.flatMap((k) => k.split(";").find((s) => s.startsWith("g:"))?.slice(2).split(",").filter(Boolean) ?? []));
  // 札の MOD → 完成の狙いの札 (✦ の印でない物を先に。上の hitAimsOf と同じ引き方)
  const byId = new Map([...goals].reverse().sort((a, b) => Number(!!b.fractured) - Number(!!a.fractured)).map((g) => [g.modId, g] as const));
  return [...ids].sort().flatMap((id) => { const g = byId.get(id); return g ? [clone(g)] : []; });
}
const kind = (h: Hand) => kindOfHand(h, effectOf(h.currency));
/** 触媒の高貴の前に足したカタリスト (品質 0 の通り抜け) の箱なら、その通り抜けの箱 (手は 1 つの決めにまとめる = applyPick の pre) */
function preChildOf(d: TreeDoc, b: TreeBox): TreeBox | null {
  const c = b.outs.length === 1 ? d.boxes[b.outs[0]!] : null;
  return b.hand && kind(b.hand) === "quality" && !b.hand.quality && c?.out === "pass" && c.hand?.omens.includes(CATALYSING) ? c : null;
}
/** 箱に置いてある手を置き直せる形 (手・触媒の高貴の前のカタリスト・☑ の狙い)。触媒の高貴の前の通り抜けの箱は 1 つの決めにまとめる。手が無ければ null */
export function handPickOf(d: TreeDoc, b: TreeBox): { hand: Hand; pre: string | null; aims: Aim[] } | null {
  if (!b.hand) return null;
  const pass = preChildOf(d, b);
  return pass ? { hand: clone(pass.hand!), pre: b.hand.currency, aims: hitAimsOf(d, pass) } : { hand: clone(b.hand), pre: null, aims: hitAimsOf(d, b) };
}
/** 保存しない欄 (箱・番号・形の印・画面だけの物) */
const NOT_KEPT = new Set(["schema", "boxes", "seq", "picks", "orphans", "startRarity", "droppedOld", "midDropped", "examples", "built", "oldBuilt"]);

/**
 * 自動のルーン (止まる 1 つ前に挟んだルーンの手、印 autoRune、views の tree-rune-ask の insertAt) を挟む前の形に戻した写し (無ければ d のまま)。
 * 保存しない = 人の手は元の箱・下の決めの付け先も元の道の札のまま書く。開いた後は最終チェックがまた挟む (sim-rules-recipe SG-02 のオーナー 12-03 決「人の決めは書き換えない。自動で置く手は保存しない印付きだけ」、12-03 朝)
 */
function withoutAutoRunes(d: TreeDoc): TreeDoc {
  if (!Object.values(d.boxes).some((b) => b.autoRune)) return d;
  const c = clone(d);
  for (const x of Object.values(c.boxes)) {
    const r = x.autoRune && x.outs.length === 1 ? c.boxes[x.outs[0]!] : undefined;
    if (!x.autoRune || !r) continue;
    x.hand = r.hand; x.outs = r.outs; delete x.autoRune;
    // 挟む時に移した印 (insertAt の keep = handBack・touched・autoAnnul) は戻す。ほかの人の印 (ownBack・redoAt) は元の箱に残っているので、挟んだ箱に有る時だけ写す (② の読み直し 12-03)
    const xr = x as unknown as Record<string, unknown>, rr = r as unknown as Record<string, unknown>;
    for (const k of ["handBack", "touched", "autoAnnul"]) { if (rr[k] !== undefined) xr[k] = rr[k]; else delete xr[k]; }
    for (const k of ["noLost", "ownBack", "redoAt"]) if (rr[k] !== undefined) xr[k] = rr[k];
    for (const o of x.outs) if (c.boxes[o]) c.boxes[o]!.parent = x.id;
    delete c.boxes[r.id];
    for (const b of Object.values(c.boxes)) { if (b.back === r.id) b.back = x.id; for (const s of b.split ?? []) if (s.to === r.id) s.to = x.id; }
  }
  return c;
}
/** 木 (どの版でも) → 保存の形 v1 (打ち方だけ。例のアイテムは外す、入れるのは tree-frame の recipeOf)。保存の形ならそのまま (欄を揃えるだけ)。自動のルーンは書かない (withoutAutoRunes) */
export function toRecipeV1(d0: TreeDoc): TreeDoc {
  const d = isRecipeV1(d0) ? d0 : withoutAutoRunes(d0);
  if (isRecipeV1(d)) { const { examples: _e, built: _b, ...r } = clone(d); return { ...r, schema: RECIPE_V1, boxes: {}, picks: d.picks ?? [], ...(d.orphans?.length ? { orphans: d.orphans } : {}) }; }
  const out: Record<string, unknown> = { schema: RECIPE_V1 };
  for (const [k, v] of Object.entries(d)) if (!NOT_KEPT.has(k) && v !== undefined) out[k] = clone(v);
  const picks: RecipePick[] = [], orphans: RecipeOrphan[] = clone(d.orphans ?? []);
  const keys = pathKeysOf(d);
  for (const [id, at] of keys) {
    const b = d.boxes[id]!, p: RecipePick = { at };
    const viaPre = b.out === "pass" && !!b.parent && preChildOf(d, d.boxes[b.parent]!) === b;
    // 消去の続きの自動の手 (end D12、autoAnnul) は保存しない = 開く時に同じ決まりで作り直す
    const h = b.autoAnnul ? null : b.hand ?? b.handBack ?? null;
    // 消去の続きの手も人の決め (11-04 end D1。前は組み直しで自動で付くので保存しなかった = recipe D2 の 10)
    if (h && !viaPre) {
      const pass = b.hand ? preChildOf(d, b) : null;
      if (pass) { p.hand = clone(pass.hand!); p.pre = b.hand!.currency; p.aims = hitAimsOf(d, pass); } else { p.hand = clone(h); p.aims = b.hand ? hitAimsOf(d, b) : []; }
    }
    if (b.done) p.done = b.done;
    if (b.note) p.note = b.note;
    if (b.unwanted?.length) p.unwanted = [...b.unwanted];
    if (b.noAutoBack) p.noAutoBack = true;
    if (b.ownBack && p.hand) p.ownBack = true; // (S-28n ④) ↩ の箱に置き替えた手は開き直しても戻り先へまとめ直さない
    if (b.touched && p.hand) p.touched = b.touched;
    if (b.redoAt && p.hand) p.redoAt = b.redoAt;
    if (b.back && !b.autoBack && !b.handBack) { const to = b.back === "match" || b.back === "restart" ? b.back : keys.get(b.back); if (to) p.back = to; else orphans.push({ at, why: "back", raw: { back: b.back } }); }
    if (b.split) orphans.push({ at, why: "split", raw: { split: clone(b.split) } });
    if (b.check) orphans.push({ at, why: "check", raw: clone(b.checkRaw ?? null) });
    // 決めの無い削減の手前の枠も「あった」印だけ残す (11-10 段 1 の A: 残さないと開く時に兄弟の枠の手が写り、手を置いていない枠に削減が入った)
    if (Object.keys(p).length === 1 && isLvFrame(b)) p.open = true;
    if (Object.keys(p).length > 1) picks.push(p);
  }
  return { ...(out as unknown as TreeDoc), boxes: {}, seq: 0, picks, ...(orphans.length ? { orphans } : {}) };
}

/** 保存の形 → 組み直す前の木 (前提とスタートの箱だけ、今の形の番号) */
export function premiseOf(rec: TreeDoc, schema: TreeDoc["schema"]): TreeDoc {
  const d = clone(rec) as TreeDoc;
  delete d.picks; delete d.orphans;
  return { ...d, schema, seq: 0, boxes: { start: { id: "start", x: 0, y: 0, out: "start", aim: null, hand: null, outs: [], back: null, done: null, parent: null } } };
}

/** 道の札の神の目標以上 (鍵 dv:ge) を打った後 (any) → 当たり (hit) に読み替える (12-03 朝、hand-table A27・sim-rules-recipe)。例 `s/any[dv:ge]` → `s/hit[dv:ge]` */
export const divineHitKey = (k: string): string => k.replace(/\/any\[([^\]]*)\]/g, (all, inner: string) => (inner.split(";").includes("dv:ge") ? `/hit[${inner}]` : all));
/** 道の札から鍵 x: (消えた途中の狙い、11-07 にやめた) を外す。例 `s/junk[s:0|1;x:A]` → `s/junk[s:0|1]`、`s/junk[x:A]` → `s/junk` */
const noOldKey = (k: string): string => divineHitKey(k).replace(/\[([^\]]*)\]/g, (_, inner: string) => { const parts = inner.split(";").filter((x) => !x.startsWith("x:")); return parts.length ? `[${parts.join(";")}]` : ""; });
/** 読んだ v1 の形を直す (picks の読めない物は要確認へ、捨てない) */
export function healRecipeV1(raw: Record<string, unknown>): TreeDoc {
  const d = fromEleSlots(clone(raw) as unknown as TreeDoc); // 「いずれか ①②」の名札は借りる元素へ戻す (S-10h2 ⑪)
  const ok = (p: unknown): p is RecipePick => !!p && typeof p === "object" && typeof (p as RecipePick).at === "string";
  const list = Array.isArray(d.picks) ? d.picks : [];
  const bad = list.filter((p) => !ok(p)).map((p): RecipeOrphan => ({ at: "?", why: "check", raw: p }));
  // 例のアイテムは札 → 品の形の物だけ (読めない物は捨てる。次に開いた時に種 1 つで出し直す = 決め (c))
  const ex = d.examples && typeof d.examples === "object" && !Array.isArray(d.examples) ? Object.fromEntries(Object.entries(d.examples).filter(([, v]) => !!v && typeof v === "object" && Array.isArray(v.prefixes) && Array.isArray(v.suffixes))) : {};
  if (Object.keys(ex).length) d.examples = Object.fromEntries(Object.entries(ex).map(([k, v]) => [divineHitKey(k), v])); else delete d.examples; // 例の札も神の目標以上を読み替え
  // 消えた途中の狙いの鍵 x: (11-07 にやめた、hand G2) の付いた決めは x: を外した箱へ付ける。外して同じ所になった決めは先の物だけ (後の物は要確認へ)
  const seen = new Set<string>(), picks: RecipePick[] = [];
  for (const p of list.filter(ok)) {
    const q = { ...p, at: noOldKey(p.at), ...(p.back ? { back: noOldKey(p.back) } : {}) };
    if (seen.has(q.at)) { bad.push({ at: q.at, why: "check", raw: p }); continue; }
    seen.add(q.at); picks.push(q);
  }
  return { ...d, base: typeof d.base === "string" ? d.base : "", itemLevel: typeof d.itemLevel === "number" ? d.itemLevel : 82, boxes: {}, seq: 0, picks, ...(bad.length || d.orphans?.length ? { orphans: [...(d.orphans ?? []), ...bad] } : {}) };
}
