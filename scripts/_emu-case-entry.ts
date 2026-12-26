/**
 * _emu-case-entry.ts — emu-case-table.mjs が束ねる入口 (12-04)。表 src/state/emulator/emu-case-table.ts の場面を、画面と同じ関数・本番のデータで回す。
 * M-43 のブラッド MOD の節 (12-14) も、全部の部位で modListFor・useHeldShares・見出しと色の関数を回す (bloodCases)。
 * 写さない: M-43 は for-share の useHeldShares (エミュの StageModList と同じ物)、M-63 はエンジンの routeFromBlockKey・routeOffText。
 * 返すのは「場面 → 画面の答え」の生の数え。表と比べるのは台本の側。
 */
import { applyCurrency, freshItem, groupLabelOf, modListFor, type ListRow, type PatchData, type StageItem } from "../src/services/craft-stage/engine";
import { bloodModIdsFor } from "../src/services/craft-stage/blood-mods";
import { toneOf } from "../src/components/for-share/mod-list/stage-mod-list-look";
import { lang } from "../src/i18n/lang";
import { routeFromBlockKey, routeOffText } from "../src/services/craft-stage/route-race";
import { useHeldShares } from "../src/components/for-share/mod-list/use-held-shares";
import { loadPatchSync } from "./_htc-bridge-entry";
import { baseCatalog, hasQuality } from "../src/services/craft-stage/engine";
import { applyExtras } from "../src/services/htc/patch";
import tablets from "../src/services/htc/tablet-bases.json";
import { bonesFor, tabletShelf, waystoneShelf } from "../src/state/for-share/craft-stage-shelf";
import waystones from "../src/services/htc/waystone-bases.json";
import { omensAllowedFor, waystoneOnlyOmen, waystoneRewardsOf } from "../src/services/craft-stage/engine";

/** 種の決まった乱数 (毎回同じ品) */
function rngOf(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** 回す場面: ベース・打つ手 (始めの品を作る)・持つ物 (null = 持たない)・tiny = 写しのデータで、その部位の一般のサフィックスの最初の MOD の付く段 1 つを重み 0.001 に */
const SCENES: Array<{ name: string; base: string; prep: string[]; held: string | null; seed: number; tiny?: true }> = [
  { name: "指輪 ノーマル 持たない", base: "Gold Ring", prep: [], held: null, seed: 1 },
  { name: "指輪 レア 持たない", base: "Gold Ring", prep: ["alchemy"], held: null, seed: 2 },
  { name: "杖 レア 持たない", base: "Volatile Wand", prep: ["alchemy"], held: null, seed: 3 },
  { name: "指輪 ノーマル 錬金", base: "Gold Ring", prep: [], held: "alchemy", seed: 4 },
  { name: "アミュレット ノーマル 錬金", base: "Gold Amulet", prep: [], held: "alchemy", seed: 5 },
  // M-43b の「1 度も出なかった」段。本物の重みの小ささに頼ると数が載るたびに消える (12-24 に重み 1 の段が無くなった) ので、写しの段 1 つを重み 0.001 に
  { name: "ジュエル ノーマル 錬金 (重み 0.001 の段)", base: "Diamond", prep: [], held: "alchemy", seed: 12, tiny: true },
  { name: "指輪 レア エクザルト", base: "Gold Ring", prep: ["alchemy"], held: "exalt", seed: 6 },
  { name: "指輪 レア カオス", base: "Gold Ring", prep: ["alchemy"], held: "chaos", seed: 7 },
  { name: "指輪 レア 骨", base: "Gold Ring", prep: ["alchemy"], held: "desecrate", seed: 8 },
  { name: "杖 レア エクザルト", base: "Volatile Wand", prep: ["alchemy"], held: "exalt", seed: 9 },
  { name: "指輪 マジック 増強", base: "Gold Ring", prep: ["transmute"], held: "augment", seed: 10 },
];

/** use-held-shares の UNSEEN_SHARE (書き出していないので同じ値をここに。変わったら M-43b の場面が回らず止まる) */
const UNSEEN = 1e-9;
const BONE_GROUPS = new Set(["desecrated", "otherworldly"]);

/** 行の状態 (紙の言葉で。表の縦) */
function stateOf(r: ListRow, heldOn: boolean, boneHeld: boolean, w: number, unseen: boolean): string {
  if (r.blocked || (r.group === "rune" && !r.socketed)) return "blocked";
  if (BONE_GROUPS.has(r.group) && !boneHeld) return "boneOnly";
  if (!heldOn) return r.share > 0 ? "rolls" : "noWeight";
  if (w > 0) return "rolls";
  return unseen ? "unseen" : "heldNo";
}

/** 写しのデータ: 部位の一般のサフィックスの最初の MOD の、アイテムレベル 82 で付く最初の段を重み 0.001 に (本番のデータは変えない) */
function tinyData(data: PatchData, base: string): PatchData {
  const cls = freshItem(data, base, 82).cls;
  const id = cls.pools.normal.suffixes.find((x) => data.mods.get(x)?.tiers.some((t) => t.ilvl <= 82 && t.weight > 0));
  if (!id) return data;
  const m = data.mods.get(id)!;
  const i = m.tiers.findIndex((t) => t.ilvl <= 82 && t.weight > 0);
  const mods = new Map(data.mods);
  mods.set(id, { ...m, tiers: m.tiers.map((t, j) => (j === i ? { ...t, weight: 0.001 } : t)) });
  return { ...data, mods };
}

/** M-43: 場面ごとに全部の行を回し、(持つ / 持たない, 状態, 出し方) の数え */
export function heldCases(): { cells: Record<string, number>; scenes: string[]; rows: number; tiers: number } {
  const live: PatchData = loadPatchSync();
  const cells: Record<string, number> = {};
  const scenes: string[] = [];
  let rows = 0, tiers = 0;
  for (const sc of SCENES) {
    const data = sc.tiny ? tinyData(live, sc.base) : live;
    const rng = rngOf(sc.seed);
    let item: StageItem = freshItem(data, sc.base, 82);
    for (const k of sc.prep) item = applyCurrency(data, item, k, rng).item;
    const list = modListFor(data, item);
    const held = sc.held ? { data, item, key: sc.held, omens: [] as string[], name: sc.held } : null;
    const h = useHeldShares(() => held, () => data);
    const hc = h.heldCands.value;
    if (sc.held && !hc) { scenes.push(`${sc.name}: 持った物の確率が出ない (場面を見直す)`); continue; }
    const heldOn = !!hc;
    const boneHeld = !!hc && "bone" in hc;
    for (const r of list) {
      const ids = new Set(r.tiers.map((t) => t.modId ?? r.id));
      let w = 0;
      let unseen = false;
      for (const id of ids) { w += hc?.byMod.get(id)?.w ?? 0; if (hc?.unseen?.has(id)) unseen = true; }
      const st = stateOf(r, heldOn, boneHeld, w, unseen);
      // 画面の出し方: 持っている時は灰色の行を出さない (StageModList の hide-dim = 持っている時)
      const share = h.shareOf(r), dim = h.rowDim(r);
      const show = heldOn && dim ? "hide" : share === UNSEEN ? "under01" : share === 0 ? (dim ? "dim0" : "zero") : heldOn ? "held" : share === r.share ? "weight" : "other";
      const key = `${heldOn ? "held" : "free"}|${st}|${show}`;
      cells[key] = (cells[key] ?? 0) + 1;
      rows++;
      // 持っている時は段 (ティア) も同じ表で見る (付かない段は ModTable の hideDim で出さない、1 度も出なかった段は <0.1% = M-43b・M-43c)
      if (!hc) continue;
      for (const t of r.tiers) {
        const id = t.modId ?? r.id, idx = h.tierIndexOf(id, t);
        const wt = hc.byMod.get(id)?.tiers.find((x) => x.index === idx)?.w ?? 0;
        const tst = st === "blocked" || st === "boneOnly" ? st : t.blockedBy ? "blocked" : wt > 0 ? "rolls" : hc.unseen?.get(id)?.includes(idx) ? "unseen" : "heldNo";
        // 1 度も出なかった印は use-held-shares の UNSEEN_SHARE (1e-9)。本当にごく小さい確率も字は <0.1% なので、字でなく値で分ける
        const tshow = h.tierDim(r, t) ? "hide" : h.heldTierShare(r, t) === UNSEEN ? "under01" : h.tierShareOf(r, t) === "0%" ? "zero" : "held";
        const tk = `held|${tst}|${tshow}`;
        cells[tk] = (cells[tk] ?? 0) + 1;
        tiers++;
      }
    }
    scenes.push(sc.name);
  }
  return { cells, scenes, rows, tiers };
}

/** M-63: レアの度合い × コラプト × MOD (無し・前だけ・後だけ・両方) の全部の組で、エンジンの答え */
export function routeFromCases(rarities: readonly string[]): Array<{ rarity: string; corrupted: boolean; mods: string; key: string | null }> {
  const data: PatchData = loadPatchSync();
  const rng = rngOf(11);
  const rare = applyCurrency(data, freshItem(data, "Gold Ring", 82), "alchemy", rng).item;
  const pre = rare.prefixes.slice(0, 1), suf = rare.suffixes.slice(0, 1);
  const out: Array<{ rarity: string; corrupted: boolean; mods: string; key: string | null }> = [];
  for (const rarity of rarities)
    for (const corrupted of [false, true])
      for (const [mods, p, s] of [["無し", [], []], ["前だけ", pre, []], ["後だけ", [], suf], ["両方", pre, suf]] as const) {
        const it = { ...rare, rarity, corrupted, prefixes: [...p], suffixes: [...s] } as StageItem;
        out.push({ rarity, corrupted, mods, key: routeFromBlockKey(it) });
      }
  return out;
}

/** 理由の鍵が route-race に文を持つか (無ければ鍵がそのまま返る) */
export const hasOffWords = (k: string): boolean => routeOffText(k) !== k;

/** M-43 ブラッド MOD の節: 全部の部位 (置き場の行ごとに最初のベース) で、節の行・持つ / 持たないの出し方・見出しの日英・節の色 */
export function bloodCases(heldKeys: readonly string[]): {
  classes: number; withTable: number; rows: number; bad: string[]; cells: Record<string, number>; label: { ja: string; en: string }; tone: string;
} {
  const data: PatchData = loadPatchSync();
  const bad: string[] = [], cells: Record<string, number> = {};
  let classes = 0, withTable = 0, rows = 0;
  for (const cls of data.bases.values()) {
    const base = cls.bases?.[0];
    if (!base) continue;
    let item: StageItem;
    try { item = freshItem(data, base, 82); } catch { continue; }
    classes++;
    const ids = bloodModIdsFor(item.cls);
    const off = modListFor(data, item).filter((r) => r.group === "blood").length;
    const list = modListFor(data, item, { blood: true }).filter((r) => r.group === "blood");
    if (off) bad.push(`${cls.id}: blood を頼まないのにブラッドの行が ${off} 出た`);
    if (!ids.length) { if (list.length) bad.push(`${cls.id}: 表の無い部位にブラッドの行が ${list.length} 出た`); continue; }
    withTable++;
    if (!list.length) bad.push(`${cls.id}: 表 ${ids.length} 種があるのに節が出ない`);
    for (const key of [null, ...heldKeys]) {
      const held = key ? { data, item, key, omens: [] as string[], name: key } : null;
      const h = useHeldShares(() => held, () => data);
      const heldOn = !!h.heldCands.value;
      if (key && !heldOn) continue; // この部位で持てない物
      for (const r of list) {
        if (r.share !== 0 || r.liveWeight !== 0) bad.push(`${cls.id} ${r.id}: 表の % ${r.share}・liveWeight ${r.liveWeight} (0 のはず)`);
        const share = h.shareOf(r), dim = h.rowDim(r);
        const show = heldOn && dim ? "hide" : share === 0 ? (dim ? "dim0" : "zero") : "other";
        const k = `${heldOn ? "held" : "free"}|${show}`;
        cells[k] = (cells[k] ?? 0) + 1;
        rows++;
      }
    }
  }
  const was = lang.value;
  lang.value = "ja"; const ja = groupLabelOf("blood", null);
  lang.value = "en"; const en = groupLabelOf("blood", null);
  lang.value = was;
  return { classes, withTable, rows, bad, cells, label: { ja, en }, tone: toneOf({ g: "blood", rune: null }).tab };
}

/**
 * M-16c 石板 (12-25): ベース選び (tablets を渡す / 渡さない)・選んだ時のレアリティ・品質の帯 (hasQuality)・棚 (tabletShelf) を本物の関数で回す。
 * 入口の loadPatchSync は石板を重ねない (ほかの数を変えない) ので、アプリの loadHtcPatch と同じく石板だけ足す (tests/tablet.test.ts と同じ読み方)
 */
export function tabletCases(): { emu: number; sim: number; start: string[]; quality: boolean[]; shelf: string[]; ringShelf: number } {
  type Ex = Parameters<typeof applyExtras>;
  const data: PatchData = applyExtras(loadPatchSync(), { mods: [], items: [] } as unknown as Ex[1], undefined, tablets as unknown as Ex[3]);
  const isTab = (cls: string): boolean => cls.startsWith("Tablets_");
  const emuRows = baseCatalog(data, false, { tablets: true }).filter((b) => isTab(b.cls));
  const sim = baseCatalog(data, false).filter((b) => isTab(b.cls)).length;
  const items = emuRows.map((b) => freshItem(data, b.en, 82));
  return {
    emu: emuRows.length, sim,
    start: [...new Set(items.map((i) => i.rarity))],
    quality: [...new Set(items.map((i) => hasQuality(i)))],
    shelf: [...new Set(items.flatMap((i) => tabletShelf(i).flatMap((g) => g.keys)))],
    ringShelf: tabletShelf(freshItem(data, "Gold Ring", 82)).length,
  };
}

/**
 * M-16d ウェイストーン (12-26): ベース選び (waystones を渡す / 渡さない)・選んだ時のレアリティ・品質の帯・棚 (waystoneShelf・bonesFor)・
 * カオスを持った時のウェイストーンだけのお告げ (omensAllowedFor)・変成 → 王者 → 高貴 でご褒美の合計が上がるか (waystoneRewardsOf) を本物の関数で回す
 */
export function waystoneCases(): { emu: number; sim: number; start: string[]; quality: boolean[]; shelf: string[]; ringShelf: number; bones: string[]; chaosOmens: number; ringChaosOmens: number; sums: number[] } {
  type Ex = Parameters<typeof applyExtras>;
  const data: PatchData = applyExtras(loadPatchSync(), { mods: [], items: [] } as unknown as Ex[1], undefined, tablets as unknown as Ex[3], waystones as unknown as Ex[4]);
  const isWs = (cls: string): boolean => cls.startsWith("Waystones_");
  const emuRows = baseCatalog(data, false, { tablets: true, waystones: true }).filter((b) => isWs(b.cls));
  const sim = baseCatalog(data, false).filter((b) => isWs(b.cls)).length;
  const items = emuRows.map((b) => freshItem(data, b.en, 82));
  const ring = freshItem(data, "Gold Ring", 82);
  const rng = rngOf(16);
  let it = freshItem(data, "Waystone (Tier 16)", 82);
  const sum = (x: StageItem): number => Object.values(waystoneRewardsOf(x) ?? {}).reduce((a, b) => a + b, 0);
  const sums = [sum(it)];
  for (const k of ["transmute", "regal", "exalt"]) { it = applyCurrency(data, it, k, rng, []).item; sums.push(sum(it)); }
  return {
    emu: emuRows.length, sim,
    start: [...new Set(items.map((i) => i.rarity))],
    quality: [...new Set(items.map((i) => hasQuality(i)))],
    shelf: [...new Set(items.flatMap((i) => waystoneShelf(i).flatMap((g) => g.keys)))],
    ringShelf: waystoneShelf(ring).length,
    bones: bonesFor(it),
    chaosOmens: omensAllowedFor("chaos", it).filter(waystoneOnlyOmen).length,
    ringChaosOmens: omensAllowedFor("chaos", ring).filter(waystoneOnlyOmen).length,
    sums,
  };
}
