/**
 * tree-hit.ts — 当たりの判定の置き場はシミュのここ 1 か所 (オーナー 11-22 (spec-fix-decisions.md の 3)「当たり云々はシミュ管理ではエンジンはデータベースやろ」)。
 * 木とデイリーの当たりはここを呼ぶ。エンジン (aimHits・aimHeldIn・apply-essence の段の数え) は元の式とデータのまま呼ぶだけ、系統の比べは mod-rules (E-11)。
 * デイリー (views/daily) は呼ぶだけで、スイッチと日の門の決め (dailyLowHit・NEW_JUDGE_FROM・忍者産のお題か) は引数で渡す。
 *  ① MOD 1 つが札に当たるか: modHits (木。エンジンの aimHits + エッセンスの火・冷気・雷耐性を付いた値で読み替え = S-10h ⑨、スイッチ essEleHit)
 *  ② MOD 1 つがお題の狙いに当たるか: aimModHit (デイリーの完成 D-35b。エンジンの aimHits + 段の幅の下の端で比べる lowHitOf = D-35b ⑤)
 *  ③ 「いずれか」で数える狙いの割り当て: eleUnmet (デイリーの完成 D-06c)、狙いの全部: unmetAims
 *  ④ エッセンス / 合金を打たない時の同格以上: essenceHold (木の枝 S-33e、値の下限どうし)
 * ① と ② の物差しは別の決め (木 = 付いた値、デイリー = 段の下の端で値の運を入れない) なので名前を分けて並べる
 */
import { aimHits, anyEleIds, familiesOf, isCraftedSource, makeStageMod, type AimHitOpts, type AimTarget, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { essenceTarget, essenceTierIndex, essenceTierVerdict, isInfiniteEssence } from "../../craft-stage/apply-essence";
import { tierNoOf } from "../../craft-stage/tier-rank";
import { tierDisplayRanges } from "../../mods/stat-scale";
import { hasFamily, sharesFamily } from "../../mods/mod-rules";
import { aimTargetOf, ELE_FAMILIES } from "./tree-ele-any";
import { effectOf } from "./tree-hands";
import { flag, type Flag } from "../../../web/release-flags";

type ModOf = NonNullable<ReturnType<PatchData["mods"]["get"]>>;
type AimLike = { modId: string; tier: number; skip?: readonly number[] };

// ── ① エッセンスの火・冷気・雷耐性を値で一般の段に読み替える (S-10h ⑨、スイッチ essEleHit。オーナー 11-16「Bで　グレーターはエッセンスの方…実装はしてくれ」) ──
// 当たりを見る前に、エッセンスの耐性の MOD の写しを「同じ部位・同じ系統の一般の MOD で、段の値の下限が付いた値以下の一番上の段」として足して渡す。品・表示・E-11h の数えは元の MOD のまま
const isEss = (src: string | undefined): boolean => src === "essence" || src === "perfect_essence";
/** 同じ部位 (head = modId の「/」まで)・同じ系統の一般の MOD (data.mods の並びで最初の物)。data ごとに覚える (付ける 1 回目が約 50ms だった、11-15 63) */
const normalMemo = new WeakMap<PatchData, Map<string, ModOf | null>>();
function normalOf(data: PatchData, head: string, family: string): ModOf | null {
  let memo = normalMemo.get(data);
  if (!memo) { memo = new Map(); normalMemo.set(data, memo); }
  const key = `${head}|${family}`;
  if (memo.has(key)) return memo.get(key)!;
  let normal: ModOf | null = null;
  for (const [id, x] of data.mods) if (id.startsWith(head) && x.source === "normal" && hasFamily(x, family)) { normal = x; break; }
  memo.set(key, normal);
  return normal;
}
/**
 * (S-31h ⑦、スイッチ essChaosHit、12-03 オーナー「エッセンスに理想手でフラックス付けたらネームレスになる意味が分からん」r/AC1bojK4) エッセンスの混沌耐性も読み替える。
 * 虚無のフラックスでエッセンスの雷耐性が変わった混沌耐性 (エッセンスの MOD のまま、E-73) や破滅のエッセンスの混沌耐性が、同じ幅の完成形の混沌耐性に当たらず外れ (ネームレス) になっていた
 */
export const essChaosHitOn = (): boolean => flag("essChaosHit" as Flag);
/** エッセンスの火・冷気・雷耐性 (スイッチ essChaosHit の下は混沌耐性も) 1 つ → 値で読み替えた一般の MOD の写し (読み替えられない・対象外なら null) */
export function essEleAsNormal(data: PatchData, m: StageMod): StageMod | null {
  if (m.unrevealed) return null;
  const mod = data.mods.get(m.modId);
  if (!mod || !isEss(mod.source)) return null;
  const fam = familiesOf(mod).find((f) => ELE_FAMILIES.includes(f) || (f === "ChaosResistance" && essChaosHitOn())); // 系統は mod-rules と同じ familiesOf で見る (E-11)
  const v = m.values[0];
  if (!fam || v == null) return null;
  const normal = normalOf(data, m.modId.slice(0, m.modId.indexOf("/") + 1), fam);
  if (!normal) return null;
  let ti = -1; // 段は下から上へ (添字が大きいほど上)。下限 (ranges[0][0]) が値以下の一番上の段
  normal.tiers.forEach((t, i) => { const lo = t.ranges[0]?.[0]; if (lo != null && lo <= v) ti = i; });
  if (ti < 0) return null;
  return { ...makeStageMod(normal, m.side, ti, () => 0), values: [...m.values] };
}
/** 当たりを見る MOD の並び: スイッチが入っていれば読み替えの写しを後ろに足す (元の MOD はそのまま = 狙いがエッセンスの MOD の時も今どおり当たる) */
export function withEssEle(data: PatchData | undefined, mods: readonly StageMod[]): readonly StageMod[] {
  if (!data) return mods;
  const add = mods.flatMap((m) => { const n = essEleAsNormal(data, m); return n ? [n] : []; });
  return add.length ? [...mods, ...add] : mods;
}
/** 木: MOD が札 t に当たるか (エンジンの aimHits、エッセンスの火・冷気・雷耐性は値で一般の段に読み替えても見る) */
export function modHits(m: StageMod, t: AimTarget, o: AimHitOpts): boolean {
  if (aimHits(m, t, o)) return true;
  const n = o.data ? essEleAsNormal(o.data, m) : null;
  return !!n && aimHits(n, t, o);
}

// ── ② デイリー: 段の幅の下の端で比べる (D-35b ⑤、スイッチ dailyLowHit。オーナー 11-12「超越の合金さしたら下限値一緒だから完成になるのかな？ってイメージだね」) ──
// 同じ MOD (同じ系統・数字を抜いた文が同じ行) なら、付いた MOD の段の幅の下の端 ≥ お題の段の幅の下の端 で当たり。付いた値・品質・カタリストは見ない (値の運で完成が変わらない)。
// 行が複数ある MOD は狙いと同じ文の行だけ比べる (合金のおまけの行は問わない)。文は言語に依らないようデータの英語の文で比べる
/** 文の 1 行: 数字を抜いた形・値の下の端 (出てきた順)・守りの種類の集まり・能力値を 1 つに畳んだ形 */
type Row = { shape: string; lows: number[]; defs: string[]; attr: string; attrAny: boolean };
const NUM = /\((-?\d+(?:\.\d+)?)[-–](-?\d+(?:\.\d+)?)\)|\d+(?:\.\d+)?|#/g;
const DEF_WORD = "(?:Armour|Evasion Rating|Evasion|Energy Shield)";
/** 守りの種類の並び (「Armour, Evasion and Energy Shield」「Evasion and Energy Shield」「Energy Shield」) */
const DEF_LIST = new RegExp(`${DEF_WORD}(?:(?:, | and | or )${DEF_WORD})*`, "g");
const ATTR_WORD = "(?:Strength|Dexterity|Intelligence)";
/** 「または」で並べた能力値 (無限のエッセンスの「Strength, Dexterity or Intelligence」)。「and」の並び (両方付く別の MOD) は入れない */
const ATTR_ANY = new RegExp(`${ATTR_WORD}(?:, ${ATTR_WORD})* or ${ATTR_WORD}`);
const ATTR_ONE = new RegExp(ATTR_WORD, "g");
/** 幅の弱い方の端 (0 に近い方。減少の MOD は負の数で持つ) */
const weak = (a: number, b: number): number => (Math.abs(a) <= Math.abs(b) ? a : b);
/** その段の文を行に分け、行ごとの形と下の端を出す。文の穴と段の幅が合わない時は null (比べられない) */
function rowsOf(mod: ModOf, tier: ModOf["tiers"][number]): Row[] | null {
  const ranges = tierDisplayRanges(tier as never);
  let r = 0, bad = false;
  const rows = String(mod.text ?? "").split("\n").filter((s) => s.trim()).map((line): Row => {
    const lows: number[] = [];
    // 「#」は段の幅、文に字で書いてある数 (完全なエッセンスの「+3 to Level …」) はその数そのもの (fillModText と同じ読み方)
    const shape = line.replace(NUM, (tok: string, a?: string, b?: string) => {
      if (tok === "#") { const x = ranges[r++]; if (!x) bad = true; else lows.push(weak(Number(x[0]), Number(x[1] ?? x[0]))); }
      else if (a !== undefined) lows.push(weak(Number(a), Number(b)));
      else lows.push(Number(tok));
      return "#";
    });
    const defs = [...new Set((shape.match(DEF_LIST) ?? []).flatMap((s) => s.match(new RegExp(DEF_WORD, "g")) ?? []).map((s) => s.replace(" Rating", "")))];
    const s = shape.replace(DEF_LIST, "<守り>").trim();
    // 能力値: 「または」の並びは 1 つに畳む。能力値の語がちょうど 1 つの行も同じ形に畳んで、並びの行と比べられるようにする
    const attrAny = ATTR_ANY.test(s), one = (s.match(ATTR_ONE) ?? []).length === 1;
    return { shape: s, lows, defs, attr: attrAny ? s.replace(ATTR_ANY, "<能力値>") : one ? s.replace(ATTR_ONE, "<能力値>") : s, attrAny };
  });
  return bad || rows.some((x) => x.lows.some((v) => Number.isNaN(v))) ? null : rows;
}
/**
 * 狙いの行 w を付いた MOD の行 g が満たすか: 形が同じ・下の端が全部届く。守りの種類を並べた共通の文は狙いの守りの種類を全部含む時だけ同じ形、
 * 「または」で並べた能力値の共通の文は能力値を畳んだ形が同じなら同じ形 (付いた能力値が狙いと同じかは系統の比べで決まっている)
 */
const meets = (w: Row, g: Row): boolean =>
  (w.shape === g.shape || (g.attrAny && !w.attrAny && w.attr === g.attr)) && w.lows.length === g.lows.length && w.defs.every((d) => g.defs.includes(d))
  && w.lows.every((v, i) => { const x = g.lows[i]!; return v === 0 ? true : Math.sign(x) === Math.sign(v) && Math.abs(x) >= Math.abs(v); });
/**
 * 付いた MOD (id と段の添字) がお題の狙い a に当たるか。比べられない時 (文が無い・穴と幅が合わない・段が無い) は null = 呼ぶ側が前の比べ方へ。
 * 系統が違えば外れ。行は「狙いの行が全部、付いた MOD のどれかの行で満たされる」(付いた側の余りの行は問わない)
 */
export function lowHitOf(data: PatchData, a: AimLike, gotId: string, gotIndex: number): boolean | null {
  const want = data.mods.get(a.modId), got = data.mods.get(gotId);
  if (!want || !got) return null;
  if (!sharesFamily(want, got)) return false;
  const wt = want.tiers[want.tiers.length - a.tier], gt = got.tiers[gotIndex];
  if (!wt || !gt) return null;
  const wr = rowsOf(want, wt), gr = rowsOf(got, gt);
  if (!wr || !gr || !wr.length) return null;
  return wr.every((w) => gr.some((g) => meets(w, g)));
}
/**
 * デイリー: その MOD がお題の狙い a に当たるか (D-35b: 完成は MOD の種類と段だけ、付けた手は問わない)。木と同じエンジンの aimHits (同じ系統・同じ文も当たり) に加え、
 * low (スイッチ dailyLowHit で日の門の後のお題) なら段の幅の下の端で比べ、比べられない時と low でない時は「同じ系統で効果の文も同じなら段の名前の T で比べる」
 * (エッセンスの MOD の段の名前は普通の MOD の段に合わせてある、apply-essence の normalTierOf。11-11 オーナー「このデイリーの形で完成にならないわけは」)
 */
export function aimModHit(data: PatchData, m: StageMod, a: AimLike, low: boolean): boolean {
  if (aimHits(m, aimTargetOf(data, a), { data, sameText: true })) return true;
  if (m.unrevealed) return false;
  if (low) { const r = lowHitOf(data, a, m.modId, m.tierIndex); if (r !== null) return r; }
  const want = data.mods.get(a.modId), got = data.mods.get(m.modId);
  if (!want || !got || !sharesFamily(want, got) || got.text !== want.text) return false;
  return tierNoOf(m) <= a.tier && !a.skip?.includes(tierNoOf(m)); // 外した段は当たりでない (S-38c)
}

// ── ③ 「いずれか」で数える狙いの割り当てと、狙いの全部 (デイリーの完成 D-06c・D-35b) ──
/**
 * 「いずれか」で数える狙いのうち、品の MOD で埋まらない物 (段の厳しい順に割り当て。段が入れ子なので、厳しい狙いから届く MOD を 1 つずつ取れば足りるかが決まる)。
 * hit = 1 つの MOD が 1 つの元素の狙いに当たるか。同じ MOD を 2 つの狙いに使わない
 */
export function eleUnmet<A extends AimLike>(data: PatchData, mods: readonly StageMod[], aims: readonly A[], hit: (m: StageMod, a: AimLike) => boolean): A[] {
  const used = new Set<number>(), miss: A[] = [];
  for (const a of [...aims].sort((x, y) => x.tier - y.tier)) {
    const ids = anyEleIds(data, a.modId);
    const i = mods.findIndex((m, k) => !used.has(k) && ids.some((id) => hit(m, { modId: id, tier: a.tier })));
    if (i < 0) miss.push(a);
    else used.add(i);
  }
  return aims.filter((a) => miss.includes(a));
}
/**
 * 品の MOD で埋まらない狙い (デイリーの完成の物差し)。ele = 「いずれか」で数える狙いか (忍者産のお題の一般の火・冷気・雷耐性)、その狙いは違う元素で数える割り当て、
 * ほかは 1 つずつ aimModHit。low は aimModHit へ
 */
export function unmetAims<A extends AimLike>(data: PatchData, mods: readonly StageMod[], aims: readonly A[], o: { low: boolean; ele: (a: A) => boolean }): A[] {
  const hit = (m: StageMod, a: AimLike): boolean => aimModHit(data, m, a, o.low);
  const ele = aims.filter(o.ele);
  if (flag("eleStack" as Flag)) return oneToOne(mods, aims, (m, a) => (ele.includes(a) ? anyEleIds(data, a.modId).some((id) => hit(m, { modId: id, tier: a.tier })) : hit(m, a)));
  const miss = new Set<A>([...aims.filter((a) => !ele.includes(a) && !mods.some((m) => hit(m, a))), ...eleUnmet(data, mods, ele, hit)]);
  return aims.filter((a) => miss.has(a));
}

/**
 * (スイッチ eleStack、S-08l・E-73a) 狙いと品の MOD を 1 対 1 に割り当て、埋まらない狙いを返す (1 つの MOD は狙い 1 つだけ満たす)。
 * フラックスで同じ元素耐性が並ぶ品は、同じ狙いが n 行あれば MOD も n 個要る。割り当ては増やせる道を探す形 (段の入れ子に頼らず、狙いの並びで答えが変わらない)
 */
function oneToOne<A extends AimLike>(mods: readonly StageMod[], aims: readonly A[], fits: (m: StageMod, a: A) => boolean): A[] {
  const owner = new Array<number>(mods.length).fill(-1);
  const take = (ai: number, seen: Set<number>): boolean => {
    for (let mi = 0; mi < mods.length; mi++) {
      if (seen.has(mi) || !fits(mods[mi]!, aims[ai]!)) continue;
      seen.add(mi);
      if (owner[mi]! < 0 || take(owner[mi]!, seen)) { owner[mi] = ai; return true; }
    }
    return false;
  };
  const miss = aims.filter((_, ai) => !take(ai, new Set()));
  return aims.filter((a) => miss.includes(a));
}

// ── ④ エッセンス / 合金を打たない時の同格以上 (木の枝 S-33e) ──
/**
 * エッセンス / 合金を打たない時 (前の普通の MOD と系統が被る = S-33e): 飛ばす (同格以上) / 塞がる (エッセンスと同じ MOD)。打つ時は null。
 * 被るかはエンジンの E-56 (essenceTierVerdict) に聞き、同格以上かは木の決まりで値の下限どうしを比べる (11-08 夜オーナー「値で見るしかないよなエッセンスの同じMODファミリーなら」
 * 「MODの下限が24以下ならかな指標　下限値だけみたらいいよ」「これもツリーruleでしょ」): 付いている普通の MOD の段の値の幅の下限が、エッセンス / 合金で付く値の幅の下限以上なら同格以上。
 * 値が 2 つ以上ある MOD は全部の値で比べ、1 つでも下回ればエッセンスと同じ MOD。クラフト MOD・タグで被る時は今まで通り塞がる
 */
export function essenceHold(data: PatchData, item: StageItem, key: string): "skip" | "blocked" | null {
  if (effectOf(key) !== "essence") return null;
  const v = essenceTierVerdict(data, item, key)?.verdict;
  if (v !== "skip" && v !== "blocked") return null;
  const t = isInfiniteEssence(key) ? null : essenceTarget(data, item, key), lows = t?.mod.tiers[essenceTierIndex(t.level, t.mod)]?.ranges.map((r) => r[0] ?? 0);
  if (!t || !lows) return v;
  const held = [...item.prefixes, ...item.suffixes];
  const high = (f: string): boolean => held.some((m) => { const md = data.mods.get(m.modId); return !!md && familiesOf(md).includes(f) && !m.crafted && !isCraftedSource(md.source) && lows.every((lo, i) => (m.ranges[i]?.[0] ?? lo) >= lo); });
  return familiesOf(t.mod).every(high) ? "skip" : "blocked";
}
