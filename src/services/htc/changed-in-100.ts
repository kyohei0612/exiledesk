/**
 * changed-in-100.ts — 1.0.0 で付く物が変わった合金とジュエルの液化した感情 (E-51・E-73 の 1.0 の行)。
 *
 * 出どころはパッチノート 1.0.0 (英語が正。日本語版は品の名前がずれる所がある) だけ。値の書いていない物は、
 * そのジュエルのふつうの MOD (付く物と同じ文の物) の値を使う (0.4 の感情の MOD の 96 個中 55 個はふつうの MOD と同じ文・同じ値。
 * 残りはクラフト専用の文)。品ごとの決まりは書かず、「何の MOD に替わったか」の表だけを置き、MOD はデータから引く。
 * オーナー 12-09「パッチに合わせようか」。poe2db の 1.0 (12-11〜) で違えばこの表を直す / 消す。
 * patch.ts の applyExtras の最初 (ジュエル) と最後 (合金の行) で当てる
 */
import type { Mod, PatchData } from "../../vendor/poe2htc/engine/types";
import type { JewelBases } from "./patch-types";

/**
 * 合金・エッセンスの MOD の 1 行の差し替え。group = MOD の id の「/」の後 (部位によらず同じ物)。
 * stat はクライアントの表 (mod-stats.json、filledStatsOf) の差し替え、tag は中身のタグの差し替え
 */
const LINE_SWAPS_100: ReadonlyArray<{ group: string; from: string; to: string; stat: [string, string]; tag: [string, string] }> = [
  // "The Celestial Alloy now grants 5-8% increased Critical Hit Chance when used on Martial Weapons (previously 5-8% increased Attack Speed)."
  { group: "PerfectEssence_IncreasedAccuracy", from: "#% increased Attack Speed", to: "#% increased Critical Hit Chance", stat: ["local_attack_speed_+%", "local_critical_strike_chance_+%"], tag: ["speed", "critical"] },
];
const swapOf = (modId: string) => LINE_SWAPS_100.find((s) => modId.slice(modId.indexOf("/") + 1) === s.group);

/** 合金の行を 1.0 の物にする (文・タグ)。値の幅はそのまま (パッチノートの 5-8% と同じ) */
export function swapLines100(data: PatchData): PatchData {
  const mods = new Map(data.mods);
  for (const [id, m] of data.mods) {
    const s = swapOf(id);
    if (!s || !m.text?.includes(s.from)) continue;
    const tags = (t: readonly string[] | undefined) => t && t.map((x) => (x === s.tag[0] ? s.tag[1] : x));
    mods.set(id, { ...m, text: m.text.replace(s.from, s.to), tags: tags(m.tags)!, ...(m.displayTags ? { displayTags: tags(m.displayTags) } : {}) });
  }
  return { ...data, mods };
}
/** クライアントの表の stat を 1.0 の物にする (filledStatsOf が通す) */
export function swapStats100(modId: string, stats: string[]): string[] {
  const s = swapOf(modId);
  return s ? stats.map((x) => (x === s.stat[0] ? s.stat[1] : x)) : stats;
}

/**
 * 液化した感情で付く物が別の MOD に替わった物。grants = 付く物の文 (値は #)。同じ種類のジュエル (時を失ったか) のふつうの MOD から
 * この文の物を引く (時を失ったジュエルは「Notable / Small Passive Skills in Radius also grant 〜」の形)。そのジュエルに無ければ同じ種類の別の色から。
 * on = その色のジュエルだけ (無ければ感情が付く全部のジュエル)
 */
const EMOTIONS_100: ReadonlyArray<{ item: string; on?: readonly string[]; grants: string }> = [
  // "Ancient Liquid Despair now grants increased Ailment Magnitude on Emeralds (previously Critical Hit Chance for Attacks)."
  { item: "Ancient Liquid Despair", on: ["Jewels_radius_dex"], grants: "#% increased Magnitude of Ailments you inflict" },
  // "Ancient Liquid Despair now grants Increased Skill Effect Duration when applied to Sapphires (previously Critical Hit Chance for Spells)."
  { item: "Ancient Liquid Despair", on: ["Jewels_radius_int"], grants: "#% increased Skill Effect Duration" },
  // "(Ancient) Concentrated Liquid Fear now grants Critical Hit Damage on all Jewels (previously Warcry Speed, Critical Hit Damage for Attacks and ... for Spells)."
  { item: "Concentrated Liquid Fear", grants: "#% increased Critical Damage Bonus" },
  { item: "Ancient Concentrated Liquid Fear", grants: "#% increased Critical Damage Bonus" },
];
/**
 * 液化した感情の文を足す物。"The Ancient Potent Liquid Melancholy now grants Any Time-lost Jewel: Upgrades Radius to Large and
 * 25% reduced effect of Small Passive Skills in Radius (previously no reduced effect)" (半径は前の Very Large から Large)。
 * 1 行目はふつうの MOD の「Upgrades Radius to Large」の文、2 行目の日本語は同じ言い方の増加の MOD (JewelRadiusSmallNodeEffect) に合わせた
 */
const EMOTION_TEXTS_100: ReadonlyArray<{ item: string; likeText: string; addEn: string; addJa: string }> = [
  { item: "Ancient Potent Liquid Melancholy", likeText: "Upgrades Radius to Large", addEn: "25% reduced Effect of Small Passive Skills in Radius", addJa: "範囲内のスモールパッシブスキルの効果が25%減少する" },
];

const RADIUS = /^(?:Notable|Small) Passive Skills in Radius also grant /;
const plain = (text: string) => text.replace(RADIUS, "").replace(/\(-?[0-9.]+--?[0-9.]+\)/g, "#");
const isRadius = (cls: string) => cls.startsWith("Jewels_radius_");
const classOf = (id: string) => id.slice(0, id.indexOf("/"));

/** ジュエルの表 (jewel-bases.json) の感情を 1.0 の物にする。前の感情の MOD は表に残す (前の品の貼り付けの読み・× で外す物は id で引く) */
export function jewels100(j: JewelBases): JewelBases {
  const normal = j.mods.filter((m) => m.source === "normal" && m.text);
  const added: Mod[] = [];
  const emotions: JewelBases["emotions"] = {};
  const byId = new Map(j.mods.map((m) => [m.id, m]));
  for (const [cls, list] of Object.entries(j.emotions)) {
    emotions[cls] = list.map((e) => {
      const swap = EMOTIONS_100.find((x) => x.item === e.item && (!x.on || x.on.includes(cls)));
      if (swap) {
        const like = (m: Mod) => isRadius(classOf(m.id)) === isRadius(cls) && plain(m.text!) === swap.grants;
        const src = normal.find((m) => classOf(m.id) === cls && like(m)) ?? normal.find(like);
        if (!src) return e;
        const code = src.id.slice(src.id.indexOf("/") + 1);
        const id = `${cls}/Emotion100_${code}`;
        if (!added.some((m) => m.id === id)) {
          added.push({ ...src, id, source: "essence", tags: [], tiers: [{ name: e.item, ilvl: 1, weight: 0, ranges: src.tiers[0]?.ranges ?? [] }] });
        }
        return { ...e, code, side: src.type, families: [src.family], text: src.text!, modId: id };
      }
      const more = EMOTION_TEXTS_100.find((x) => x.item === e.item);
      const old = more && byId.get(e.modId);
      const like = more && normal.find((m) => classOf(m.id) === cls && m.text === more.likeText);
      if (!more || !old || !like) return e;
      const text = `${like.text}\n${more.addEn}`;
      byId.set(e.modId, { ...old, text, ...(like.textJa ? { textJa: `${like.textJa}\n${more.addJa}` } : {}) });
      return { ...e, text };
    });
  }
  const mods = [...j.mods.map((m) => byId.get(m.id) ?? m), ...added];
  return { ...j, mods, emotions };
}
