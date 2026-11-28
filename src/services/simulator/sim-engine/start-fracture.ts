/**
 * start-fracture.ts — シミュのスタートと完成形のカードの作り (2026-10-23 オーナーの決め「スタートとフラクチャーの形」、シミュ部長の頼み J1・J2。
 * docs/org/simulator/notes/2026-10-23-start-fracture-plan.md)。打つのは全部核の applyCurrency (指名の手 forceKey・素の高貴)、当たりの判定は核の aimHits。
 */
import type { PatchData } from "../../../vendor/poe2htc/engine/types";
import { applyCurrency } from "../../craft-stage/apply-currency";
import { craftedLimitOf, ASTRID_EN } from "../../craft-stage/apply-essence";
import { forceKey } from "../../craft-stage/apply-force";
import { hits } from "../../craft-stage/aim-odds";
import { isCraftedSource, isDesecratedSource } from "../../craft-stage/tier-rank";
import { freshItem } from "../../craft-stage/run-plan";
import { baseSocketsOf } from "../../craft-stage/stage-runes";
import { socketGoalRunes } from "./goal-runes";
import { RUNE_BY_ID } from "../../../vendor/poe2htc/engine/runes";
import { mulberry32 } from "../../htc/rng";
import type { StageItem, StageMod } from "../../craft-stage/types";
import { tr } from "../../../i18n/lang";
import { familyBlocked, occupiedKeysOf, sharesFamily } from "../../mods/mod-rules";

/** 段の名前の T で言う MOD (T1 が一番上)。fractured = ✦ で付ける */
export interface TierMod { modId: string; tier: number; fractured?: boolean }

/** エッセンスの MOD はクラフト MOD の印、冒涜の MOD は冒涜の印で付ける (始まりの形と同じ。冒涜は E-60c、スイッチ goalDesecrate) */
const flagOf = (data: PatchData, m: TierMod): "f" | "e" | "d" | "n" => {
  if (m.fractured) return "f";
  const src = data.mods.get(m.modId)?.source;
  if (isCraftedSource(src)) return "e";
  return isDesecratedSource(src) ? "d" : "n";
};
const keyOf = (data: PatchData, m: TierMod): string => forceKey(m.modId, `T${m.tier}`, flagOf(data, m));
/** クラフト MOD (エッセンス・完全エッセンス・合金で付く物、✦ で付ける物は数えない) */
const isCrafted = (data: PatchData, m: TierMod): boolean => isCraftedSource(data.mods.get(m.modId)?.source) && !m.fractured;
/** クラフト MOD の上限を +1 するルーン (英語名、差す手 rune:<英語名>) */
const ASTRID = ASTRID_EN;

/**
 * フラクチャーの候補から始めのアイテム (J1): 候補のどれか 1 つが ✦ で付いたレア + 外れ junk 個 (既定 3 = フラクチャーのオーブを打てる MOD 4 つのレア)。
 * - どれが固定されるか: ゲームのフラクチャーのオーブは MOD 4 つのレアの固定できる MOD を等しく 1 つ固定する。候補が固定された時に限ると、固定できる候補どうしで等分 (chances)。
 * - 外れ: 素の高貴で 1 つずつ付ける (候補と同じ系統・同じ文の MOD が付いた回は引き直す、tries 回まで)。
 * - extra = ✦ の後・外れの前に指名で付ける MOD (スタートの枠の「＋」で足した物)。外れの数は junk − extra の数 (0 未満は 0)。
 * - from = 白のレアの代わりに使うアイテム (ルーンを先に差した物など)。
 * - avoid = 外れに付けない MOD (ツリーの完成の狙い全部など。同じ MOD・同じ系統で同じ文なら段を問わず引き直す、候補と同じ扱い。2026-10-24 シミュ部長 19 本目:
 *   外れに完成の狙いの MOD が付くと、外れの箱のカオススパムで当たらず上限で外れになっていた)
 * - 固定できる候補が無い・extra や外れが付けられない時は note に理由 (固定できない時のアイテムは白、from があれば from)。
 */
export function fractureStart(data: PatchData, base: string, itemLevel: number, candidates: readonly TierMod[], rng: () => number, o: { junk?: number; tries?: number; extra?: readonly TierMod[]; from?: StageItem; avoid?: readonly TierMod[] } = {}):
  { item: StageItem; fixed: TierMod | null; chances: Record<string, number>; note: string | null } {
  const extra = o.extra ?? [], junk = Math.max(0, (o.junk ?? 3) - extra.length), tries = o.tries ?? 200;
  const rare = o.from ?? freshItem(data, base, itemLevel, "rare");
  const reasons: string[] = [];
  const can = candidates.filter((c) => {
    const r = applyCurrency(data, rare, keyOf(data, { ...c, fractured: true }), mulberry32(1));
    if (!r.applied && r.reason) reasons.push(r.reason);
    return r.applied;
  });
  if (!can.length) return { item: o.from ?? freshItem(data, base, itemLevel), fixed: null, chances: {}, note: reasons[0] ?? tr("固定できる候補が無い", "No candidate can be fractured") };
  const chances = Object.fromEntries(can.map((c) => [`${c.modId}#T${c.tier}`, 1 / can.length]));
  const pick = can[Math.min(can.length - 1, Math.floor(rng() * can.length))]!;
  let item = applyCurrency(data, rare, keyOf(data, { ...pick, fractured: true }), rng).item;
  for (const m of extra) {
    const r = applyCurrency(data, item, keyOf(data, { ...m, fractured: false }), rng);
    if (!r.applied) return { item, fixed: { ...pick, fractured: true }, chances, note: r.reason ?? tr("足した MOD が付けられない", "Cannot add the extra mod") };
    item = r.item;
  }
  for (let i = 0; i < junk; i++) {
    const r = addJunk(data, item, rng, { avoid: [...candidates, ...(o.avoid ?? [])], tries });
    item = r.item;
    if (r.note) return { item, fixed: { ...pick, fractured: true }, chances, note: r.note };
  }
  return { item, fixed: { ...pick, fractured: true }, chances, note: null };
}

/**
 * 外れの MOD を 1 つ付ける (fractureStart の外れと S-12e のスタートの外れ MOD、11-25 ブラック 172)。打つのは核の applyCurrency の素の手:
 * 白 = 変成 (付けるとマジック)・マジック = 増強・レア = 高貴。付いた MOD が avoid (完成の狙いなど) と同じ MOD・同じ系統で同じ文なら段を問わず引き直す (tries 回まで)。
 * side を決めた時は違う側に付いた回も引き直す (側のお告げと同じく、その側の中の重みで引く)。
 * 付けられない時は note に理由 (item は付ける前のまま)
 */
export function addJunk(data: PatchData, item: StageItem, rng: () => number, o: { avoid?: readonly TierMod[]; side?: StageMod["side"]; tries?: number } = {}): { item: StageItem; note: string | null } {
  const tries = o.tries ?? 200;
  const key = item.rarity === "normal" ? "transmute" : item.rarity === "magic" ? "augment" : "exalt";
  const ts = (o.avoid ?? []).map((c) => ({ modId: c.modId, minTierIndex: 0 })), opts = { data, sameText: true };
  const isAvoided = (m: StageMod): boolean => ts.some((t) => hits(m, t, opts));
  for (let k = 0; k < tries; k++) {
    const x = applyCurrency(data, item, key, rng);
    if (!x.applied) return { item, note: x.reason ?? tr("外れの MOD が付けられない", "Cannot add a miss mod") };
    if (x.added.some(isAvoided) || (o.side && x.added.some((m) => m.side !== o.side))) continue;
    return { item: x.item, note: null };
  }
  return { item, note: o.side ? tr("その側に、候補・避ける MOD でない MOD が付かなかった", "Could not roll a mod on that side outside the candidates and the avoided mods") : tr("候補・避ける MOD でない MOD が付かなかった", "Could not roll a mod outside the candidates and the avoided mods") };
}

/**
 * 狙いを付けられる所まで付けた形 (J2、完成形のカード用): 白のベースのレアに mods を順に指名で付け、付けられなかった物は left に理由と返す
 * (MOD の枠を超えた・同じ系統・アイテムレベルが足りない など、核の断りの文)。表示用で、付ける順は渡した順
 */
/**
 * 狙いのルーンの MOD のルーンを嵌めた白のレア (オーナー 10-26「完成形でルーンの特殊 MOD を選んだらソケットに嵌まっている扱い、全体％ね」、シミュ部長 29 本目の頼み)。
 * ツリーにルーンを嵌める手は無いので、完成形の狙いにルーンの MOD があれば、そのルーンが始めから嵌まっている形から始める
 * (付きやすさの重み・クラフト MOD の上限など、ルーンが変える物は打つ処理 = エンジンのまま木の全体に効く)。
 * ソケットは規格外 (要るだけある扱い、オーナー 10-26「ソケットだけど規格外で設定」)。クラフト MOD (エッセンス・合金) が 2 つ以上なら上限に届くまでアストリッドの創造性も嵌める
 * (差す手 rune:… と上限の数え方 craftedLimitOf はエンジンの決まりのまま)。room = goalBlock が「もう 1 つ足せるか」を見る時に空けておくルーンの MOD・クラフト MOD の数。
 * 狙いにルーンの MOD もクラフト MOD 2 つ目も無ければ、白のレアに規格外のソケットだけ (今までのスタートと同じ)
 */
/** 完成形の狙いのために嵌まっている扱いのルーン 1 つ。why = rune-mod (狙いのルーンの特殊 MOD のルーン)・astrid (クラフト MOD 2 つ目からのアストリッドの創造性) */
export interface RequiredRune { en: string; why: "rune-mod" | "astrid" }
function socketFor(data: PatchData, base: string, itemLevel: number, aims: readonly TierMod[], rng: () => number, room: { runes?: number; crafted?: number }): { item: StageItem; runes: RequiredRune[]; added: number } {
  let item = freshItem(data, base, itemLevel, "rare"), added = 0;
  const runes: RequiredRune[] = [];
  const runeIds = [...new Set(aims.flatMap((m) => { const r = data.mods.get(m.modId)?.rune; return r ? [r] : []; }))];
  item = { ...item, sockets: Math.max(item.sockets ?? 0, baseSocketsOf(item.base, item.cls.category), runeIds.length + (room.runes ?? 0)) };
  for (const id of runeIds) {
    const en = RUNE_BY_ID.get(id)?.name.replace(/’/g, "'");
    if (!en) continue;
    const r = applyCurrency(data, item, `rune:${en}`, rng);
    if (r.applied) { item = r.item; runes.push({ en, why: "rune-mod" }); }
  }
  // オーナー 10-26「クラフトMODに関しても2個目選択時からアストリッドを必須ルーンとして設定、要はMOD選んだら自動で設定」
  const craftedNeed = aims.filter((m) => isCrafted(data, m)).length + (room.crafted ?? 0);
  // (S-31g3) アストリッドは空きのソケットがあれば空きに差し、空きが無い時だけ 1 足す。前は空きがあっても 1 足し、手袋で規格外 (E-76a) の 2 を超えて 3 になった
  // (11-28 オーナー「規格外で出せっていったやろすとっろ数」)。空き = ソケット − 差したルーン − 後のルーンの MOD に空けておく数 (room.runes)
  while (craftedLimitOf(item) < craftedNeed) {
    const before = craftedLimitOf(item);
    const free = (item.sockets ?? 0) - (item.augments?.length ?? 0) - (room.runes ?? 0);
    const r = applyCurrency(data, free > 0 ? item : { ...item, sockets: (item.sockets ?? 0) + 1 }, `rune:${ASTRID}`, rng);
    if (!r.applied || craftedLimitOf(r.item) <= before) break;
    if (free <= 0) added++;
    item = r.item;
    runes.push({ en: ASTRID, why: "astrid" });
  }
  return { item, runes, added };
}
/**
 * 狙いの組に要るルーン (英語名と理由、嵌める順)。完成形のアイテム枠のルーンの行に使う。runeSocketed はこれを嵌めた形 (完成形の判定 goalBlock・placeMods が使う)。
 * 木の始めから嵌めた形にする (100 人回す・テストランなど打つ計算に効かせる) のは保留 (オーナー 10-26「くくりがカオススパムとかに影響してくるから最初からオンはおかしい」)
 */
export function requiredRunes(data: PatchData, base: string, itemLevel: number, aims: readonly TierMod[]): RequiredRune[] {
  // (S-31g3) 見せるのは狙いのルーンの MOD のルーンだけ。自動のアストリッドは中で差すだけで、完成形のどこにも見せない
  // (11-28 オーナー「今後アストリッドをカトラに変えるやつとかで完成形の見栄えなんてわかんないでしょそもそも」)
  return socketFor(data, base, itemLevel, aims, mulberry32(1), {}).runes.filter((x) => x.why === "rune-mod");
}
export function runeSocketed(data: PatchData, base: string, itemLevel: number, aims: readonly TierMod[], rng: () => number = mulberry32(1), room: { runes?: number; crafted?: number } = {}): StageItem {
  return socketFor(data, base, itemLevel, aims, rng, room).item;
}
/** placeMods が自動で差したアストリッドの数と、そのために足したソケットの数 (見せる品から外す hideAutoAstrid に渡す) */
export type AutoAstrid = { astrid: number; sockets: number };
/**
 * (S-31g3) 見せる完成形の品 (お題の完成形のカード・木の完成形の札) から、自動で差したアストリッドの創造性とそのために足したソケットを外す。
 * 付けられるか・判定 (goalBlock)・費用は差したままの品で見る。11-28 オーナー「アストリッドは出さなくていいかな。そもそも。」
 */
export function hideAutoAstrid(item: StageItem, auto: AutoAstrid | undefined): StageItem {
  let n = auto?.astrid ?? 0;
  if (!n) return item;
  const augments = (item.augments ?? []).filter((a) => !(a.en === ASTRID && n-- > 0));
  return { ...item, augments, sockets: Math.max((item.sockets ?? 0) - (auto?.sockets ?? 0), augments.length) };
}

export function placeMods(
  data: PatchData, base: string, itemLevel: number, mods: readonly TierMod[], rng: () => number,
  room: { runes?: number; crafted?: number } = {},
  runes: readonly string[] = [],
): { item: StageItem; left: Array<TierMod & { reason: string }>; auto?: AutoAstrid } {
  // 完成形は規格外でルーンの嵌まった形から (runeSocketed)。ルーンの MOD はそのルーンが嵌まっているので指名の手で付く。
  // 使用ルーン (S-31g) はその後に使う順で嵌める (セールの凱旋のサフィ +1 などが枠に効く)
  const sf = socketFor(data, base, itemLevel, mods, rng, room);
  let item = socketGoalRunes(data, sf.item, runes, rng);
  const left: Array<TierMod & { reason: string }> = [];
  for (const m of mods) {
    const r = applyCurrency(data, item, keyOf(data, m), rng);
    if (r.applied) item = r.item;
    else left.push({ ...m, reason: r.reason ?? tr("付けられない", "Cannot add") });
  }
  return { item, left, auto: { astrid: sf.runes.filter((x) => x.why === "astrid").length, sockets: sf.added } };
}

/**
 * 2 つの狙いが、付いている MOD の足すタグで互いに止め合うか (E-11i。系統の重なりは見ない = goalBlock の同じ系統の断りが先)。
 * 判定はエンジンの口 (occupiedKeysOf / familyBlocked) だけ。片方だけ止まる組 (凍結の後の物理ダメージ増加) は先に付ければ完成形にできるので通す
 */
export function tagClash(data: PatchData, a: TierMod, b: TierMod): boolean {
  const x = data.mods.get(a.modId), y = data.mods.get(b.modId);
  if (!x || !y || sharesFamily(x, y)) return false;
  return familyBlocked(y, new Set(occupiedKeysOf(x))) && familyBlocked(x, new Set(occupiedKeysOf(y)));
}
/** tagClash の断りの文 (同じ系統の断りとは分ける) */
export const TAG_CLASH = (): string => tr("付いている MOD が止めるので一緒に付かない", "Blocked by another target mod; they can't be on the same item");

/** goalBlock の狙いの組を付けた形の覚え (表の行ごとに同じ組で呼ばれるので、組ごとに 1 回だけ付ける) */
const placedMemo = new Map<string, StageItem>();
/**
 * 完成形の狙いの組 aims に、もう 1 つ add を足せるか (2026-10-24 シミュ部長 19 本目の頼み、オーナー OK: 付けられない組を選べなくする)。足せなければ理由の文、足せれば null。
 * 見る物: 冒涜の MOD は 1 つまで・付いている MOD の足すタグで止め合う組 (tagClash、E-11i)・クラフト MOD (エッセンス・完全エッセンス・合金で付く物) は craftedLimitOf まで (指名の手はこの 2 つを数えないので、ここで数える)。
 * 枠 (プレ・サフィの数)・同じ系統・アイテムレベルは、狙いの組を placeMods と同じ指名の手で付けた形に add を 1 回付けてみて、核の断りの文をそのまま返す。
 * aims に add と同じ物があれば null (もう選んである)
 */
export function goalBlock(data: PatchData, base: string, itemLevel: number, aims: readonly TierMod[], add: TierMod): string | null {
  if (aims.some((a) => a.modId === add.modId && a.tier === add.tier)) return null;
  if (!data.mods.get(add.modId)) return tr("この MOD はベースに無い", "This mod is not on the base");
  const src = (m: TierMod): string => String(data.mods.get(m.modId)?.source ?? "");
  const all = [...aims, add];
  if (isDesecratedSource(src(add)) && all.filter((m) => isDesecratedSource(src(m))).length > 1) return tr("冒涜の MOD は 1 つまで", "Only 1 desecrated mod per item");
  // 同じ系統 (同じ MOD の別の段も): 指名の手は段を置き換えて通るので、ここで断る。エッセンスの MOD も例外なし (E-11a、11-02 にエッセンスだけ別の系統はやめた)
  const same = (a: TierMod): boolean => { const x = data.mods.get(a.modId), y = data.mods.get(add.modId); return !!x && !!y && sharesFamily(x, y); };
  if (aims.some(same)) return tr("同じ系統の MOD がもう狙いにある", "A mod of the same family is already a target");
  if (aims.some((a) => tagClash(data, a, add))) return TAG_CLASH();
  // 完成形は規格外 (placeMods): add がルーンの MOD ならソケットを 1 つ、クラフト MOD ならアストリッドの創造性の分を空けておいた形に付けてみる (オーナー 10-26)
  const room = { runes: data.mods.get(add.modId)?.rune ? 1 : 0, crafted: isCrafted(data, add) ? 1 : 0 };
  const key = `${base}|${itemLevel}|${room.runes}${room.crafted}|${aims.map((a) => `${a.modId}#${a.tier}${a.fractured ? "f" : ""}`).sort().join(",")}`;
  let item = placedMemo.get(key);
  if (!item) {
    item = placeMods(data, base, itemLevel, aims, mulberry32(1), room).item;
    if (placedMemo.size > 200) placedMemo.clear();
    placedMemo.set(key, item);
  }
  const crafted = (m: TierMod): boolean => isCrafted(data, m);
  if (crafted(add) && all.filter(crafted).length > craftedLimitOf(item)) return tr(`クラフト MOD (エッセンス・合金) は ${craftedLimitOf(item)} つまで`, `Max ${craftedLimitOf(item)} crafted (Essence / Alloy) mod(s)`);
  const r = applyCurrency(data, item, keyOf(data, add), mulberry32(1));
  return r.applied ? null : r.reason ?? tr("付けられない", "Cannot add");
}
