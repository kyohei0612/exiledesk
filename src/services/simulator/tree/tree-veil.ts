/**
 * tree-veil.ts — 骨 (冒涜) の手の発現の分け方 (10-27 夜オーナー)。
 * ゲームどおり未発現のまま次の手を打てる (veil keep)。発現させる時 (骨の手の「発現させる」☑ = veil pick、後から打つ発現の手 REVEAL_KEY) は、
 * 発現で出うる MOD から ☑ の物が出て選べたら当たり、出なければ外れ。発現の 3 つの出方・アビスの反響はエンジンの revealOffers / reveal:N のまま (tree-sample の revealBy)。
 * ☑ の MOD が完成の狙いに無い物 (置き石。例: 全耐性の前に冷気耐性で系統を埋める) は、その手の時だけ当たりで、以降は冒涜の外れ MOD (aimsOf で数えない)。
 * 付いている間その MOD として箱の中身に持つ (hand F13、placedAims。完成の狙いには入らないので aimsOf では今のまま数えない)
 */
import { aimHits, ESSENCE_KEYS, parseKey, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { aimTargetOf } from "./tree-ele-any";
import { isInfiniteEssence, isQualityCapMod } from "../../craft-stage/apply-essence";
import { addsRandomMod, isBone } from "./tree-hands";
import type { Aim, Hand, TreeDoc } from "./tree-model";
import { docHeld } from "./tree-sample";
import { flowNo } from "./tree-flow-once";
import { sameAimMod } from "./tree-hand-core";
import { markOf } from "./tree-ele-mark";

/** 後から打つ発現の手のキー (エンジンの発現は reveal:N。どれを選ぶかは tree-sample の revealBy が ☑ で決める) */
export const REVEAL_KEY = "reveal";
/** 後から打つ発現の手か */
export const isRevealHand = (key: string | undefined): boolean => key === REVEAL_KEY;
/**
 * 骨の手の発現の読み方 (box H7)。前の版の骨の手 (veil の無い物 = 打ったら発現まで進む) は、☑ (当たりの札) が無ければ「未発現のまま」(keep。
 * 10-31 朝オーナー決め 4「A 今は違うけど古いやつどーするって話なら」)。☑ のある前の手は開いた時の組み直し (tree-rebuild の oldVeil) が「発現させる」(pick) を付ける
 * (10-30 オーナー「59は修正で」)。閉じている間は veil のまま (無ければ前の分け方)
 */
// (試し、頼み A) 狙い無し (free) の骨は未発現のまま = ☑ なしの骨は同じ手で発現しない (オーナー 12-02)
const veilOf = (h: Pick<Hand, "currency" | "veil" | "free">): Hand["veil"] => (isBone(h.currency) && h.free ? "keep" : h.veil ?? (isBone(h.currency) ? "keep" : undefined));
/** 骨の手に、保存の ☑ (aims) の有無で読み方を付ける (box H7。組み直しの tree-rebuild が呼ぶ)。☑ があり狙い無しでない骨だけ発現 (pick)、ほかは未発現のまま (keep) */
/** (試し、頼み A) 前は veil の無い前の版の骨だけ。☑ なしの「発現」「狙い無し」も未発現へ (オーナー 12-02「冒涜を選ばずに骨を打ったら未発現枠が下にでるだけ」) */
export const oldVeil = (h: Hand, aims: readonly unknown[]): Hand => {
  if (!isBone(h.currency)) return h;
  if (h.veil !== "keep" && aims.length && !h.free) return h.veil === "pick" ? h : { ...h, veil: "pick" };
  // 画面で「未発現」を選んだ手と同じ形 (veil keep + 狙い無しの印 free) にそろえる
  return h.veil === "keep" ? h : { ...h, veil: "keep", free: true };
};
/** 骨の手を未発現のまま次へ (結果は「未発現の冒涜が付いた」1 つ) */
export const veilKeep = (h: Pick<Hand, "currency" | "veil" | "free"> | null | undefined): boolean => !!h && isBone(h.currency) && veilOf(h) === "keep";
/** 発現で ☑ の MOD を選ぶ手 (骨の「発現させる」☑・後から打つ発現の手) */
export const veilPick = (h: Pick<Hand, "currency" | "veil" | "free"> | null | undefined): boolean => !!h && (isRevealHand(h.currency) || (isBone(h.currency) && veilOf(h) === "pick"));
/**
 * 木が変わらない間 (holdDocSig の 1 回の中) は 1 回だけ作る。どちらも箱を全部なめるので、回し・見本作りの 1 手ごとに呼ぶと 1 手の重さが箱の数に比例した
 * (11-06 sim-speed: ワンド 34 箱の 100 人回しの 4 割強)。外では毎回作る (木を書き換える途中で呼ばれる)
 */
const PLACED = new WeakMap<TreeDoc, [number, Aim[]]>(), MID = new WeakMap<TreeDoc, [number, Aim[]]>();
export const onceHeld = <T>(m: WeakMap<TreeDoc, [number, T]>, doc: TreeDoc, make: () => T): T => {
  // 外でも画面の木の 1 回の描きの中なら 1 回 (流れの番号は負で持つ。箱のカードが MOD ごとに作り直し、矢筒 500 箱で 1 手 1.4 秒、要望 20632b68)
  const n = docHeld(doc) || -flowNo(doc);
  if (!n) return make();
  const had = m.get(doc);
  if (had && had[0] === n) return had[1];
  const v = make();
  m.set(doc, [n, v]);
  return v;
};
/** 木の発現で選ぶ手 (と普通の手で足した狙い hand C14) の当たりの札のうち、完成形に無い物 = 置き石 (hand F13。エッセンスの「ブロックに使う」は 11-07 に撤回 (今は hand G2) = 置き石は発現だけ)。完成形にあるかはエンジンの sameAimTarget */
export const placedAims = (data: PatchData, doc: TreeDoc): Aim[] => onceHeld(PLACED, doc, () => placedRaw(data, doc));
function placedRaw(data: PatchData, doc: TreeDoc): Aim[] {
  const goals = doc.memoAims ?? [];
  const plain = Object.values(doc.boxes).flatMap((b) => (b.out === "hit" && b.aim && b.parent && (veilPick(doc.boxes[b.parent]?.hand) || infinitePicked(doc.boxes[b.parent]?.hand?.currency) || addsRandomMod(doc.boxes[b.parent]?.hand?.currency)) && !goals.some((g) => sameAimMod(data, g, b.aim!)) ? [b.aim] : []));
  return plain;
}
/**
 * (hand F14) 完成形と同じ MOD を冒涜・発現の窓で選んだ置き石 (印 stone)。placedAims には入れない (名前の印の組は MOD の種類で数えるので、入れると完成形の狙いと混ざる)。
 * 代わりに、冒涜で付いたその MOD は完成形の狙いに数えない (goalsOn・stoneHeld) = 完成の数え・「狙いが消えた」に入らず、カードは置き石の名前 (tree-row-tags)
 */
const GOAL_STONES = new WeakMap<TreeDoc, [number, Aim[]]>();
export const goalStones = (data: PatchData, doc: TreeDoc): Aim[] => onceHeld(GOAL_STONES, doc, () => {
  const goals = doc.memoAims ?? [], out: Aim[] = [];
  for (const b of Object.values(doc.boxes)) if (b.out === "hit" && b.aim?.stone && goals.some((g) => sameAimMod(data, g, b.aim!)) && !out.some((x) => sameAimMod(data, x, b.aim!))) out.push(b.aim);
  return out;
});
/** 完成形の狙い g の MOD が、品 it に置き石 (冒涜で付いた、完成形と同じ MOD の置き石) として付いているか。冒涜で付ける完成形の狙い (via) は置き石にしない */
export const stoneHeld = (data: PatchData, doc: TreeDoc, g: Aim, it: StageItem): boolean => {
  if (g.via || g.stone) return false;
  const st = goalStones(data, doc);
  const mods = [...it.prefixes, ...it.suffixes].filter((m) => m.desecrated && !m.unrevealed);
  return mods.length > 0 && st.some((s) => sameAimMod(data, s, g) && mods.some((m) => aimHits(m, aimTargetOf(data, s), { data, sameText: true })));
};
/** 品 it に冒涜で付いている、完成形と同じ MOD の置き石 (hand F14)。スイッチ veilStoneAim の下では当たりに数える札 (外れにしない) */
export const stonesOn = (data: PatchData, doc: TreeDoc, it: StageItem): Aim[] =>
  (doc.memoAims ?? []).filter((g) => stoneHeld(data, doc, g, it)).flatMap((g) => goalStones(data, doc).filter((x) => sameAimMod(data, x, g)));
/** 無限のエッセンスの窓で ☑ した能力値の当たりの箱か (完成形に無くても選べる = 置き石と同じ扱い、hand G3。スイッチ treeInfinitePick) */
const infinitePicked = (key: string | undefined): boolean => !!key && isInfiniteEssence(key);
/** 置き石 = 発現で選んだ MOD。発現した後はほかのネームドと同じ: 残したい MOD の窓で既定の ☑、印ありで消えたら「狙いが消えた」(hand F13・sim-rules-hand F13・SG-02)。完成の数えには入れない */
export const stoneAims = (data: PatchData, doc: TreeDoc): Aim[] => placedAims(data, doc);
/** 手で付ける MOD が 1 つに決まるエッセンスの MOD (無限のエッセンスは決まらないので無し) */
const ESSENCE_MOD = new Map<string, string | null>();
export const essenceModOf = (key: string | undefined): string | null => { const had = ESSENCE_MOD.get(key ?? ""); if (had !== undefined) return had; const r = essenceModRaw(key); ESSENCE_MOD.set(key ?? "", r); return r; };
/** 鍵の読みはエンジンの parseKey (essence の modId。ブリーチは modId 無し) */
const essenceModRaw = (key: string | undefined): string | null => { const k = key ? parseKey(key) : null; return k?.type === "essence" && k.modId && !isInfiniteEssence(key!) ? k.modId : null; };
/** ブリーチのエッセンスで付く MOD (品質の最大値の系統。指輪とアミュレットで別の modId) */
const BREACH_IDS = new WeakMap<PatchData, string[]>();
const breachIds = (data: PatchData): string[] => { let r = BREACH_IDS.get(data); if (!r) BREACH_IDS.set(data, (r = [...data.mods.keys()].filter((id) => isQualityCapMod(data, id)))); return r; };
/**
 * 手で付ける MOD の候補 (essenceModOf の物。ブリーチのエッセンスは鍵 essence:breach に modId が無いので品質の最大値の MOD、hand G2)。
 * (スイッチ essKeep) 閉じている間はブリーチを拾わない = 前どおり、付いた時から「外れ MOD」で ☑ しても比べる相手に入らない
 */
export const essenceModsOf = (data: PatchData, key: string | undefined): string[] => {
  const e = essenceModOf(key);
  if (e) return [e];
  const k = key ? parseKey(key) : null;
  return k?.type === "essence" && k.breach ? breachIds(data) : [];
};
/**
 * 木の手で打つエッセンスの MOD のうち完成形に無い物。付いた時から外れ (hand G2、11-07 オーナー「そもそも狙いモッドじゃないエッセンスでしょ例外なくハズレMODと同じ扱いで
 * ハズレMOD エッセンスって表示でいいよ」。前の「途中の狙い」= 道の上で狙いと同じ印は撤回)。使うのはカードの行を「外れ MOD」にせず MOD の文のまま出す所だけ
 * (S-82、11-07 オーナー「つけたエッセンスはそのままカードに表示させよう」。前の札「外れ MOD (エッセンス)」と完成形のカードの「途中で消える」行はやめた (今は hand G2・E25))
 */
export const midAims = (data: PatchData, doc: TreeDoc): Aim[] => onceHeld(MID, doc, () => midRaw(data, doc));
function midRaw(data: PatchData, doc: TreeDoc): Aim[] {
  const goals = doc.memoAims ?? [];
  return essAimsRaw(data, doc).filter((a) => !goals.some((g) => sameAimMod(data, g, a)));
}
/** 無限のエッセンスで付きうる能力値の MOD (同じ名前・同じ強さのエッセンスの鍵の MOD。品を見ない)。無限のエッセンスでない鍵は [] */
const INFINITE_MODS = new Map<string, string[]>();
export const infiniteModsOf = (key: string | undefined): string[] => {
  if (!key || !isInfiniteEssence(key)) return [];
  let r = INFINITE_MODS.get(key);
  if (!r) { const en = ESSENCE_KEYS[key]?.en; INFINITE_MODS.set(key, (r = Object.keys(ESSENCE_KEYS).filter((k) => ESSENCE_KEYS[k]?.en === en).flatMap((k) => { const p = parseKey(k); return p.type === "essence" && p.modId ? [p.modId] : []; }))); }
  return r;
};
const ESS_ALL = new WeakMap<TreeDoc, [number, Aim[]]>();
/**
 * (S-33n ①) 木の手のエッセンス / 合金で付きうる MOD 全部 (完成形にある物も)。ネームドの「エッセンス / 合金の MOD」と「エッセンスと同じ系統」の元 (tree-family-mark)。
 * 無限のエッセンスは付きうる能力値を全部 (狙い無しで打って付いた能力値もエッセンスの MOD = ネームド、⑦ R5)
 */
export const essAims = (data: PatchData, doc: TreeDoc): Aim[] => onceHeld(ESS_ALL, doc, () => essAimsRaw(data, doc));
function essAimsRaw(data: PatchData, doc: TreeDoc): Aim[] {
  const out = new Map<string, Aim>();
  for (const b of Object.values(doc.boxes)) for (const k of [...essenceModsOf(data, b.hand?.currency), ...infiniteModsOf(b.hand?.currency)]) out.set(k, { modId: k, tier: 99 });
  return [...out.values()];
}

/** 打った前後で、発現して付いた MOD (前に無く、後で未発現でない冒涜の MOD)。発現していなければ null */
export function revealedOf(before: StageItem, after: StageItem): StageMod | null {
  const had = new Set([...before.prefixes, ...before.suffixes].filter((m) => !m.unrevealed).map((m) => m.modId));
  return [...after.prefixes, ...after.suffixes].find((m) => m.desecrated && !m.unrevealed && !had.has(m.modId)) ?? null;
}
/** 発現した MOD が当たる ☑ の札 (段は「その段以上」、同じ文の別の modId も当たり = 木の当たりの判定と同じ) */
export function revealHitOf(data: PatchData, m: StageMod | null, own: readonly Aim[]): Aim | null {
  if (!m) return null;
  return own.find((a) => aimHits(m, aimTargetOf(data, a), { data, sameText: true })) ?? null;
}

const SINGLES = new WeakMap<TreeDoc, [number, Aim[]]>();
/**
 * 木の中の単体で選んだ火・冷気・雷の札 (手の窓の単体の行・骨 / 発現の窓 = eleOne。当たりの箱の札・「どれか」の箱・残したい MOD)。印ごとに 1 つ (先に見つけた段)。
 * 箱の中身の狙いの組 (tree-judge の contentAims) と ☑ の札の並び (tree-miss の aimedList) に入れる。ほかの MOD の札と同じく本物の modId の印で引く
 */
export const singleEleAims = (doc: TreeDoc): Aim[] => onceHeld(SINGLES, doc, () => {
  const out = new Map<string, Aim>();
  for (const b of Object.values(doc.boxes)) for (const a of [...(b.aim ? [b.aim] : []), ...(b.anyOf ?? []), ...(b.hand?.keep ?? [])]) if (a.eleOne && !out.has(markOf(null, a))) out.set(markOf(null, a), { modId: a.modId, tier: a.tier, eleOne: true });
  return [...out.values()];
});
