/**
 * tree-model-start.ts — 木の始めの形のうち ✦ の印・スタートのレアリティ・新しい木 (tree-model.ts が 500 行を超えたので分けた、11-16 整理 ③)。
 * 始まりの品 startOf と前の版の移し migrateStart は tree-model に残す。呼ぶ所は tree-model から (出し直している)
 */
import { startOf, TREE_SCHEMA_N, type Aim, type TreeDoc, type TreeRarity } from "./tree-model";
import { sideOfMod, type PatchData } from "../../craft-stage/engine";
import { genesisOn, isGenesisMod } from "./tree-genesis";

/** フラクチャーの印 (完成の狙いのうち ✦ = 固定する MOD。2 つ以上は全部固定、6 つまで = E-40 の道具の固定。オーナー 12-18「どれかじゃなくて」。前は 10-23「どれか 1 つが固定されればよい」) */
export const fractureMarks = (d: TreeDoc): Aim[] => (d.memoAims ?? []).filter((a) => a.fractured);
/** 印があってもフラクチャー前から (start.from four) は白 (ノーマル) から始める (10-24 夜オーナー「後者選んだ場合必ず白からはじまる」)。true = ✦ の付いたレアから */
/** ✦ が 2 つ以上 = ✦ を全部固定したレア (フラクチャー済みから) だけ。フラクチャーのオーブは 1 つしか固定しないので白から確定フラクチャー (four) は出さない (start F6、オーナー 12-18「自分でフラクチャーカードクリックでも6つまでに対応しないといけないかもどれかじゃなくて」。前は 10-28 の白ベースからだけ) */
export const multiFracFixed = (d: TreeDoc): boolean => fractureMarks(d).length > 1;
export const startsFractured = (d: TreeDoc): boolean => fractureMarks(d).length > 0 && d.start?.from !== "four";
/**
 * 印ありのスタートの外れの数 (10-25 オーナー「フラクチャーから開始ってのはそのフラクチャーしかない状態で始めて欲しい、外れは自分で付ける」で 3 → 0。
 * 前は ✦ 1 + 外れ 3 = フラクチャーのオーブを打てる MOD 4 つのレア、10-23)。＋で足した MOD はそのまま付く
 */
export const START_JUNK = 0;
/**
 * スタートのレアリティ (10-23 オーナー「切り替えのボタンは置かず印で決まる」): 印あり = レア (✦ + 外れ)、
 * 印なし = ＋ で足した MOD が無ければノーマル (白)、あればレア (完成形がマジックならマジック)
 */
export function startRarity(d: TreeDoc, data?: PatchData | null): TreeRarity {
  if (startsFractured(d)) return "rare";
  return shapeRarity(d, data);
}
/** 始まりの MOD (＋ と外れ) の側ごとの数。data が無ければ側は分からない (null) */
export function startSides(d: TreeDoc, data?: PatchData | null): { prefix: number; suffix: number; total: number } | null {
  const st = startOf(d), j = st.junk ?? {};
  const total = st.mods.length + (j.prefix ?? 0) + (j.suffix ?? 0);
  if (!data) return st.mods.length ? null : { prefix: j.prefix ?? 0, suffix: j.suffix ?? 0, total };
  const p = st.mods.filter((m) => sideOfMod(data, m.modId) === "prefix").length;
  return { prefix: p + (j.prefix ?? 0), suffix: st.mods.length - p + (j.suffix ?? 0), total };
}
/** 始まりの MOD がマジックの枠 (プレ 1・サフィ 1) に入るか (start H5)。側が分からない時は数だけ (2 つまで) */
/** (S-08j2、スイッチ genesisStart) 始まりに創生の樹の MOD がある = 品はレア (創生の樹の品はレアしか無い。白・マジックに付けない) */
export const startHasGenesis = (d: TreeDoc, data?: PatchData | null): boolean => !!data && genesisOn() && startOf(d).mods.some((m) => isGenesisMod(data, m.modId));
export const startFitsMagic = (d: TreeDoc, data?: PatchData | null): boolean => { if (startHasGenesis(d, data)) return false; const s = startSides(d, data); return s ? s.total > 0 && s.prefix <= 1 && s.suffix <= 1 : startOf(d).mods.length <= 2; };
/**
 * (start H5・start H6、スイッチ startShape) フラクチャー済みから始めない木の格は付けた MOD で決める: 0 = 白、プレ 1・サフィ 1 まで = マジック (選びでレア)、ほか = レア。
 * 品を作るのはエンジン (白に付けたらマジック・枠を超えたらレア)。✦ の印の有無は見ない
 */
function shapeRarity(d: TreeDoc, data?: PatchData | null): TreeRarity {
  const st = startOf(d), n = st.mods.length + (st.junk?.prefix ?? 0) + (st.junk?.suffix ?? 0);
  if (!n) return "normal";
  return startFitsMagic(d, data) && !st.asRare ? "magic" : "rare";
}
export function newTree(base: string, itemLevel: number): TreeDoc {
  return {
    schema: `exiledesk-tree/${TREE_SCHEMA_N}`, base, itemLevel, ilvlFit: true, start: { rarity: "rare", mods: [] }, seq: 0,
    boxes: { start: { id: "start", x: 0, y: 0, out: "start", aim: null, hand: null, outs: [], back: null, done: null, parent: null } },
  };
}
