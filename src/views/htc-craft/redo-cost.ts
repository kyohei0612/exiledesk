/**
 * redo-cost.ts — やり直しの費用から取り方を決める (2026-09-25)
 *
 * オーナー:「やり直しの費用から先に決めた方がいい気がする、どのパターンでも」。狙い 1 つごとに取り方 (カオス / 高貴 / 冒涜 /
 * エッセンス) を並べ、1 回の値段・当たる確率・**外れた時のやり直し費用** (外れを消す値段 + その時に消えうる物を作り直す費用) から
 * 見込みを出す。冒涜と最初のカオスは 1 つずつしか使えないので、どの狙いに使うかの組み合わせを全部見積もって安い物を採る。
 * 決まり (いつ外れの消し方が確定になるか) は [[RULES]] にまとめる。細かい順番の最終判断は今まで通りシミュレーター ([[auto-pick.ts]])。
 */
import { CRAFTED_SOURCES } from "../../vendor/poe2htc/engine/pool";
import { catalysingMultiplier, catalystCountFor, catalystPriceKey } from "../../services/htc/catalysing";
import { catalystsFor } from "../../services/htc/quality";
import { type Side } from "../../services/simulator/htc/step-odds";
import { familyBlocked, occupiedKeysOf, tierWeight } from "../../services/mods/mod-rules";
import type { ItemBase, Mod } from "../../vendor/poe2htc/engine/types";
import type { TierTarget } from "../../vendor/poe2htc/optimizer/optimize";
import { autoTreeMeta, breachPlanned, type AutoTreeInput } from "./tree-auto";
import { OMEN, BREACH_FAMILY, FACTION_OMEN, FACTION_TAG, ABYSS_MARK_FLOOR } from "../../services/htc/omens";
import { bossOmenAllowed, desecrationBoneFor, desecrationOmenForMod } from "../../vendor/poe2htc/engine/probability";
// 型と決まり (RULES) は 2026-09-26 に redo-cost-types.ts へ分けた
import type { Bone, MethodEstimate, RedoPlan, Reroll } from "./redo-cost-types";
export * from "./redo-cost-types";

export function planByRedoCost(inp: AutoTreeInput, cls: ItemBase, itemLevel: number): RedoPlan | null {
  const { data: d, prices: p } = inp;
  const cur = (k: string): number => p.currency[k] ?? p.omens[k] ?? Infinity;
  const fixed = new Set(inp.fixedIds);
  const ts = inp.targets.filter((t) => !fixed.has(t.modId) && d.mods.has(t.modId));
  if (!ts.length) return null;
  const mod = (id: string): Mod => d.mods.get(id)!;
  const sideOf = (id: string): Side => (mod(id).type === "prefix" ? "prefix" : "suffix");
  const key = (s: Side): "prefixes" | "suffixes" => (s === "prefix" ? "prefixes" : "suffixes");
  const w = (m: Mod, minIdx: number, floor: number): number => tierWeight(m, minIdx, itemLevel, floor);
  // 同じ引数で何度も呼ばれる (候補の組み合わせごと) ので覚えておく。2026-09-26: 前回の続きで 0.2 秒固まっていた
  const poolMemo = new Map<string, number>();
  // 付いている系統 (固定済みの狙い) はもう付かないので、抽選の元から外す (Craft of Exile と同じ。2026-09-26 精度上げ)
  const occupied = new Set(inp.fixedIds.flatMap((id) => { const m = d.mods.get(id); return m ? occupiedKeysOf(m) : []; }));
  // desec = "altered" は変質した鎖骨 (異界の MOD も引く元に入る。2026-09-27)
  const poolW = (s: Side, floor: number, desec: boolean | "altered", tag: string | null, mult: number): number => {
    const mk = `${s}|${floor}|${desec}|${tag}|${mult}`;
    const hit = poolMemo.get(mk);
    if (hit != null) return hit;
    const ow = desec === "altered" ? (cls.pools.otherworldly?.[key(s)] ?? []) : [];
    const v = [...cls.pools.normal[key(s)], ...(desec ? cls.pools.desecrated[key(s)] : []), ...ow].reduce((a, id) => {
      const m = d.mods.get(id);
      if (!m || familyBlocked(m, occupied)) return a;
      const k = tag && catalystsFor(m).some((c) => c.tag === tag) ? mult : 1;
      return a + w(m, 0, floor) * k;
    }, 0);
    poolMemo.set(mk, v);
    return v;
  };
  /** 勢力のお告げが効くか (武器・装飾品の、勢力のタグ付きの冒涜 MOD) → お告げ */
  const factionOf = (m: Mod) => (bossOmenAllowed(cls.category) && m.source === "desecrated" ? desecrationOmenForMod(m) : undefined);
  /** その側でその勢力の冒涜の MOD が何個出うるか (付いている系統・段の届かない物を除く) */
  const factionCount = (s: Side, fo: keyof typeof FACTION_TAG, floor: number): number =>
    cls.pools.desecrated[key(s)].filter((id) => { const x = d.mods.get(id); return !!x && x.tags.includes(FACTION_TAG[fo]) && !familyBlocked(x, occupied) && w(x, 0, floor) > 0; }).length;
  /** 異界の MOD (変質した鎖骨で冒涜した時だけ候補に入る。装飾品だけ) */
  const owIds = new Set([...(cls.pools.otherworldly?.prefixes ?? []), ...(cls.pools.otherworldly?.suffixes ?? [])]);
  const isOtherworldly = (id: string): boolean => owIds.has(id);
  /** 比べる骨 (変質した鎖骨は装飾品だけ) */
  const BONES: Bone[] = ["desecrate", "desecrate_ancient", ...(owIds.size ? (["desecrate_altered"] as const) : [])];
  const shielded = new Set(inp.protectedSides ?? []);
  const fixedSides = new Set(inp.fixedSides ?? []);
  const limits = inp.limits ?? { prefix: 3, suffix: 3 };
  const loose = (s: Side): number => inp.startLoose?.[s] ?? 0;
  const breach = breachPlanned(inp);
  /**
   * 触媒の高貴のお告げを使わない組み方か (自動で組む時と同じ決め事: ブリーチを先に外す・プレの冒涜がブリーチを食う等)。
   * 組み合わせ (カオス・冒涜に回す物) ごとに変わるので、組み合わせを回す所で入れ直す (2026-09-26: 前は使えない時も 40% の倍率で数えていた)
   */
  let catalystOff = false;
  /** カオスで取る狙いの側 (組み合わせごと。カオスは最初の手なので、以降その側に 1 つ残っている) */
  let chaosOn: Side | null = null;
  const otherOf = (s: Side): Side => (s === "prefix" ? "suffix" : "prefix");
  /**
   * 側のお告げが要らない形か (シミュレーターの omenNeeded と同じ決まりを、見積もりで分かる範囲だけ。2026-09-26 オーナー承認:
   * 効かないお告げの代を取らない)。消えない物 = 固定済み + 触らない MOD。分からない時はお告げを払う側に倒す
   */
  const lockedOn = (s: Side): number => {
    const c0 = inp.startCount?.[s], l0 = inp.startLoose?.[s];
    return (c0 != null && l0 != null ? c0 - l0 : 0) + (inp.startKeep?.[s] ?? 0);
  };
  const qualityMax = (inp.baseQuality ?? 20) + (breach ? 20 : 0);

  /** 狙いの段が届く一番高い下限 (完全の高貴は段 50 未満を出さない) */
  const reach = (t: TierTarget): number => Math.max(...mod(t.modId).tiers.filter((_, i) => i >= (t.minTierIndex ?? 0)).map((x) => x.ilvl), 0);
  const finish = (e: Omit<MethodEstimate, "expected">): MethodEstimate => {
    const tries = e.p > 0 ? 1 / e.p : Infinity;
    return { ...e, expected: e.why ? Infinity : e.perTry * tries + e.perMiss * Math.max(0, tries - 1) };
  };

  /** 高貴で取る (k = その側に先に置いた固定でない狙いの数、redoPrior = それらの作り直し費用の平均) */
  /**
   * 高貴で取る (k = その側に先に置いた固定でない狙いの数、redoPrior = それらの作り直し費用の平均)。
   * オーブ (完全 / 上級 / 普通) とカタリスト (無し / 効くカタリストの一番安い物) を全部見積もって安い物 (2026-09-25 実測:
   * 合格の下限がレベル 50 以上なら完全、それ未満なら上級が安い。触媒の高貴はカタリストが安ければ 3〜5 倍安く、アタックのように
   * 高い物でもカタリスト無しよりは安いが、同じ MOD に安い物が効くならそちら)
   */
  function exaltEst(t: TierTarget, k: number, redoPrior: number, kOther = 0, redoOther = 0): MethodEstimate {
    const s = sideOf(t.modId), m = mod(t.modId);
    // 貼り付けに品質の種類があるなら、その種類が効く狙いだけカタリストを使う (種類を替えると品質が 0 からになり、側が埋まった後は
    // 元の種類に戻せない)。品質の種類が無ければ効くカタリストの一番安い物。
    // ブリーチの MOD を先に外す組み方 (両側 2 枠以下) では入れ直しが 20% までしか戻らないのでカタリストは使わない
    const narrow = limits.prefix <= 2 && limits.suffix <= 2;
    const cats = (breach && narrow) || catalystOff ? [] : catalystsFor(m).map((c) => c.tag).sort((a, b) => cur(catalystPriceKey(a)) - cur(catalystPriceKey(b)));
    const tag = inp.qualityTag ? (cats.includes(inp.qualityTag) ? inp.qualityTag : null) : cats[0] ?? null;
    const others = k + (shielded.has(s) ? loose(s) : 0);
    const risky = shielded.has(s);
    // 外れの消し方は 2 通りを見積もって安い方 (オーナー 2026-09-25:「お告げ使って消去回す時も決めなあかん」):
    //   側の消去のお告げ … 消えるのはその側の物だけ。同じ側の狙いは巻き込む (お告げ代 10〜18 神)
    //   素の消去 … 両側の固定でない物から 1 つ (6 カオス)。反対側の狙いも巻き込む
    // 巻き込む分 = (巻き込む確率) × (作り直しの費用)。守りたい物が反対側にしか無ければお告げは要らず、同じ側にあるなら
    // お告げを払っても守れない (2026-09-25 金の指輪: 素の消去 523 神 / 右側のお告げ 1,162 神)
    const otherSide = kOther + (shielded.has(s === "prefix" ? "suffix" : "prefix") ? loose(s === "prefix" ? "suffix" : "prefix") : 0);
    const missSide = cur("annul") + cur(OMEN.annul[s]) + (others > 0 ? (others / (others + 1)) * redoPrior : 0);
    const nAll = others + otherSide + 1;
    const missPlain = cur("annul") + (others > 0 ? (others / nAll) * redoPrior : 0) + (otherSide > 0 ? (otherSide / nAll) * redoOther : 0);
    const perMiss = Math.min(missSide, missPlain);
    const plainAnnul = missPlain <= missSide;
    const r = reach(t);
    // 反対側が消えない物 (+ 先にカオスで取った狙い) で埋まっていれば、高貴はこの側にしか付かないのでお告げは要らない
    const o = otherOf(s);
    const noOmen = lockedOn(o) + (chaosOn === o ? 1 : 0) >= limits[o];
    let best: MethodEstimate | null = null;
    for (const [orb, floor] of [["exalt_perfect", 50], ["exalt_greater", 35], ["exalt", 0]] as const) {
      if (r < floor) continue;
      for (const useTag of tag ? [tag, null] : [null]) {
        const mult = useTag ? catalysingMultiplier(qualityMax) : 1;
        const refill = useTag ? catalystCountFor(qualityMax) * cur(catalystPriceKey(useTag)) + cur("OmenofCatalysingExaltation") : 0;
        const pHit = (w(m, t.minTierIndex ?? 0, floor) * mult) / poolW(s, floor, false, useTag, mult);
        const e = finish({ modId: t.modId, side: s, method: "exalt", catalyst: useTag, orb, plainAnnul, perTry: cur(orb) + (noOmen ? 0 : cur(OMEN.exalt[s])) + refill, p: pHit, perMiss, safe: plainAnnul ? others + otherSide === 0 : others === 0,
          ...(noOmen ? { noSideOmen: true } : {}),
          ...(risky ? { why: "触らない MOD がある側 (消去で巻き込む)" } : {}) });
        if (!best || e.expected < best.expected) best = e;
      }
    }
    return best!;
  }
  /** 冒涜で取る (その側に固定でない物が k 個ある = 満杯なら置き換えで巻き込む) */
  function desecrateEst(t: TierTarget, k: number, bone: Bone, reroll: Reroll, redoPrior = 0, faction = false, echoes = true): MethodEstimate {
    const s = sideOf(t.modId), m = mod(t.modId);
    const floor = bone === "desecrate_ancient" ? 40 : 0;
    // 異界の MOD は変質した鎖骨でしか付かない
    const owOnly = isOtherworldly(t.modId);
    // 勢力のお告げ: 候補はその勢力の冒涜の MOD だけ・MOD ごとに等しく、3 択に入る確率 = min(3, N) / N、その中で狙いの段の割合
    const fo = faction ? factionOf(m) : undefined;
    // 深淵の印の輪: 印から冒涜すると段の下限 33 (仮)。古代の骨とは重ならないので骨は普通の物だけ
    const markFloor = reroll === "abyss" ? Math.max(floor, ABYSS_MARK_FLOOR) : floor;
    let pHit: number;
    if (fo) {
      const n = factionCount(s, fo, floor);
      const all = w(m, 0, floor);
      const q = n > 0 && all > 0 ? (Math.min(3, n) / n) * (w(m, t.minTierIndex ?? 0, floor) / all) : 0;
      pHit = echoes ? 1 - (1 - q) ** 2 : q;
    } else {
      const p1 = owOnly && bone !== "desecrate_altered" ? 0 : w(m, t.minTierIndex ?? 0, markFloor) / poolW(s, markFloor, bone === "desecrate_altered" ? "altered" : true, null, 1);
      pHit = 1 - (1 - p1) ** (echoes ? 6 : 3);
    }
    // 冒涜は最後の手。反対側が消えない物 + 狙い全部で埋まり、この側に枠があれば、ネクロマンシーのお告げは要らない
    const o = otherOf(s);
    const noOmen = lockedOn(o) + ts.filter((x) => sideOf(x.modId) === o).length >= limits[o]
      && limits[s] - (inp.startCount?.[s] ?? limits[s]) - k > 0;
    // 印の置き換えは側が決まっているのでネクロマンシーは要らない
    const perTry = cur(bone) + (noOmen || reroll === "abyss" ? 0 : cur(OMEN.necromancy[s])) + (echoes ? cur("OmenofAbyssalEchoes") : 0) + (fo ? cur(FACTION_OMEN[fo]) : 0);
    let why: string | undefined;
    if (faction && !fo) why = "勢力のお告げが効かない (防具・勢力の無い MOD)";
    if (fo && bone === "desecrate_altered") why = "勢力のお告げと変質した鎖骨は一緒に使わない";
    if (inp.desecratedTaken) why = "冒涜の MOD がもう付いている";
    if (reach(t) < floor) why = "古代の骨では段が届かない";
    if (owOnly && bone !== "desecrate_altered") why = "異界の MOD は変質した鎖骨でしか付かない";
    // 上書き: 枠 2 つの側で残りがフラクチャーだけ
    const canOw = limits[s] === 2 && fixedSides.has(s) && k === 0 && !(shielded.has(s) && loose(s) > 0);
    const ess = [...d.mods.values()].filter((x) => x.id.startsWith(m.id.split("/")[0] + "/") && CRAFTED_SOURCES.has(x.source) && x.type === s && x.family !== BREACH_FAMILY && x.family !== "EssenceAbyss")
      .map((x) => cur(`essence:perfect:${x.id}`)).filter((v) => Number.isFinite(v)).sort((a, b) => a - b)[0];
    if (reroll === "overwrite" && (!canOw || ess == null)) why = why ?? "上書きは残りがフラクチャーの枠 2 つの側だけ";
    // 深淵の印の輪: 防具・武器、アストリッド (クラフト MOD 2 つ)、その側に他の狙いも触らない物も無い。外れ 1 回 = 結晶化 2 つ + 上書き + 深淵のエッセンス
    const abyssPrice = cur(`essence:perfect:${cls.id}/PerfectEssence_EssenceAbyss`);
    if (reroll === "abyss") {
      const ok = desecrationBoneFor(cls.category) !== "collarbone" && (inp.craftedLimit ?? 1) >= 2 && !essences.length && !shielded.has(s)
        && (inp.startKeep?.[s] ?? 0) === 0 && k === 0 && ts.filter((x) => x.modId !== t.modId && sideOf(x.modId) === s).length === 0;
      if (!ok || ess == null || !Number.isFinite(abyssPrice)) why = why ?? "深淵の印の輪は防具・武器でアストリッドを差し、その側に他の狙いが無い時だけ";
      if (bone !== "desecrate" || fo) why = why ?? "深淵の印の輪は普通の骨だけ";
    }
    const perMiss = reroll === "overwrite" ? cur(OMEN.crystallisation[s]) + (ess ?? Infinity)
      : reroll === "abyss" ? 2 * cur(OMEN.crystallisation[s]) + (ess ?? Infinity) + abyssPrice
      : cur("OmenofLight") + cur("annul");
    // 満杯の側への冒涜は固定でない物を 1 つ置き換える (光で回す時)。上書きの形 (k = 0) は確定
    const full = limits[s] - (inp.startCount?.[s] ?? 0) - k <= 0;
    const risk = reroll === "light" && full && k > 0 ? k / (k + 1) : 0;
    // 満杯の側への冒涜は、最初の 1 回だけ固定でない物を置き換える (後は冒涜の外れが枠を埋め、光で消して打ち直すので
    // 巻き込まない)。その 1 回分の作り直し費用を足す (2026-09-26 レビュー: クラフター C の指摘で risk * 0 だったのを直した。
    // 外れのたびに足すと数えすぎで、見積もりが回した平均の 2 倍になった)
    const e = finish({ modId: t.modId, side: s, method: "desecrate", bone, reroll, perTry, p: pHit, perMiss, safe: risk === 0, ...(why ? { why } : {}), ...(noOmen || reroll === "abyss" ? { noSideOmen: true } : {}),
      ...(fo ? { faction: true } : {}), ...(echoes ? {} : { echoes: false }) });
    // 深淵の印の輪は最初の印の 1 回分 (深淵のエッセンス + 結晶化) を足す
    const first = reroll === "abyss" ? abyssPrice + cur(OMEN.crystallisation[s]) : 0;
    return risk > 0 || first ? { ...e, expected: e.expected + risk * redoPrior + first } : e;
  }
  /**
   * カオスで取る (最初の 1 つ)。カオスは固定でない物を 1 つ消してから、**枠の空いている側に** 1 つ足す。消える物で空く側が
   * 変わるので、消える物ごとに「空いている側の重み」の中の狙いの割合を出して平均する (2026-09-26 精度上げ: 前は満杯の側の
   * 重みも分母に入れて低く出ていた)
   */
  function chaosEst(t: TierTarget): MethodEstimate {
    const s = sideOf(t.modId), m = mod(t.modId);
    const good = w(m, t.minTierIndex ?? 0, 0);
    const cnt = inp.startCount, lo = inp.startLoose;
    let pHit: number;
    if (!cnt || !lo) {
      pHit = good / (poolW("prefix", 0, false, null, 1) + poolW("suffix", 0, false, null, 1));
    } else {
      // 消える側 (抹消のお告げならその側だけ)。固定でない物が無ければ消えずに足すだけ
      const from = (["prefix", "suffix"] as Side[]).filter((x) => !(inp.chaosSide && !inp.chaosOk && x !== inp.chaosSide));
      const n = from.reduce((a, x) => a + lo[x], 0);
      const cases: Array<[Side | null, number]> = n > 0 ? from.filter((x) => lo[x] > 0).map((x) => [x, lo[x] / n]) : [[null, 1]];
      pHit = cases.reduce((acc, [r, pr]) => {
        const open = (["prefix", "suffix"] as Side[]).filter((x) => cnt[x] - (x === r ? 1 : 0) < limits[x]);
        if (!open.includes(s)) return acc;
        const W = open.reduce((a, x) => a + poolW(x, 0, false, null, 1), 0);
        return acc + (W > 0 ? pr * (good / W) : 0);
      }, 0);
    }
    const ok = inp.chaosOk || (inp.chaosSide && inp.chaosSide === s);
    return finish({ modId: t.modId, side: s, method: "chaos", erasure: !inp.chaosOk, perTry: cur("chaos") + (inp.chaosOk ? 0 : cur(OMEN.erasure[s])), p: pHit, perMiss: 0, safe: true, ...(ok ? {} : { why: "触らない MOD があるのでカオスは使えない" }) });
  }
  function essenceEst(t: TierTarget): MethodEstimate {
    const s = sideOf(t.modId);
    // 反対側に外せる物 (開始の固定していない物・先にカオスで取った狙い・ブリーチの MOD) が無ければ、結晶化のお告げは要らない
    const o = otherOf(s);
    const noOmen = inp.startLoose != null && inp.startLoose[o] === 0 && chaosOn !== o && !(breach && o === "prefix");
    return finish({ modId: t.modId, side: s, method: "essence", perTry: cur(`essence:perfect:${t.modId}`) + (noOmen ? 0 : cur(OMEN.crystallisation[s])), p: 1, perMiss: 0, safe: true,
      ...(noOmen ? { noSideOmen: true } : {}) });
  }

  const normals = ts.filter((t) => mod(t.modId).source === "normal");
  const essences = ts.filter((t) => CRAFTED_SOURCES.has(mod(t.modId).source) && mod(t.modId).family !== BREACH_FAMILY);
  const desecOnly = ts.filter((t) => mod(t.modId).source === "desecrated");
  if (desecOnly.length > 1) return null;
  const bestDesec = (t: TierTarget, k: number, redoPrior = 0): MethodEstimate => {
    const cands: MethodEstimate[] = [];
    // 勢力のお告げ (使える時だけ) × 反響の有無も比べる (2026-10-03、SaVeQ「反響は高い時は使わない」)
    const factions = factionOf(mod(t.modId)) ? [false, true] : [false];
    for (const bone of BONES) for (const rr of ["overwrite", "light", "abyss"] as const) for (const f of factions) for (const ec of [true, false]) cands.push(desecrateEst(t, k, bone, rr, redoPrior, f, ec));
    return cands.reduce((a, b) => (b.expected < a.expected ? b : a));
  };

  // 組み合わせ: カオスで引く 1 つ (無しも) × 冒涜に回す 1 つ (無しも)。残りの普通の狙いは高貴 (側ごとに、当たりやすい順に置く)
  const desecCands: Array<TierTarget | null> = desecOnly.length ? [desecOnly[0]!] : [null, ...normals];
  // フラクチャーの後の 1 発目はカオススパム (オーナー 2026-09-25、確率実験場: 守る物が無い間は素のカオスが最安)。
  // ただし「カオスで付けた物と同じ側に、後で高貴を何度も打つ」形だと、外れの消去で巻き込んでカオスからやり直しになり、
  // 高貴を先に揃えて一番出にくい物を最後に冒涜で取る方が安い (金の指輪 サフィにキャスピ T1 + 耐性 2 つ: カオス先 523 神 /
  // 耐性の高貴 → キャスピ冒涜 365 神)。なので「使わない」も候補に残し、見積もりと回した結果で決める
  const chaosCands: Array<TierTarget | null> = [null, ...(inp.chaosOk || inp.chaosSide ? normals : [])];
  let best: RedoPlan | null = null;
  for (const dc of desecCands) for (const cc of chaosCands) {
    if (dc && cc && dc.modId === cc.modId) continue;
    // 自動で組む時と同じ入力で、カタリストを使う組み方かを見る (pickAutoTree が渡す物と同じ)
    catalystOff = autoTreeMeta({ ...inp, chaosPick: cc?.modId ?? null, desecratePick: dc && mod(dc.modId).source === "normal" ? dc.modId : null,
      ...(cc ? {} : { chaosOk: false, chaosSide: null }) }).catalystOff;
    chaosOn = cc ? sideOf(cc.modId) : null;
    const rows: MethodEstimate[] = essences.map(essenceEst);
    if (cc) rows.push(chaosEst(cc));
    const placed: Record<Side, number> = { prefix: 0, suffix: 0 };
    const redoSum: Record<Side, number> = { prefix: 0, suffix: 0 };
    if (cc) { placed[sideOf(cc.modId)] += 1; redoSum[sideOf(cc.modId)] += rows[rows.length - 1]!.expected; }
    const rest = normals.filter((t) => t.modId !== dc?.modId && t.modId !== cc?.modId)
      .sort((a, b) => exaltEst(b, 0, 0).p - exaltEst(a, 0, 0).p);
    for (const t of rest) {
      const s = sideOf(t.modId);
      const o: Side = s === "prefix" ? "suffix" : "prefix";
      const e = exaltEst(t, placed[s], placed[s] ? redoSum[s] / placed[s] : 0, placed[o], placed[o] ? redoSum[o] / placed[o] : 0);
      rows.push(e); placed[s] += 1; redoSum[s] += e.expected;
    }
    if (dc) { const ds = sideOf(dc.modId); rows.push(bestDesec(dc, placed[ds], placed[ds] ? redoSum[ds] / placed[ds] : 0)); }
    const total = rows.reduce((a, r) => a + r.expected, 0);
    if (!Number.isFinite(total)) continue;
    if (!best || total < best.total) {
      const dr = rows.find((r) => r.method === "desecrate");
      const exaltTiers = Object.fromEntries(rows.filter((r) => r.method === "exalt" && r.orb).map((r) => [r.modId, r.orb!]));
      // 側ごと: その側の高貴の狙いのうち、外れの多い (見込みの大きい) 物の消し方に合わせる
      const annulSides: Partial<Record<Side, "plain" | "side">> = {};
      for (const sd of ["prefix", "suffix"] as Side[]) {
        const ex = rows.filter((r) => r.method === "exalt" && r.side === sd).sort((x, y) => y.expected - x.expected)[0];
        if (ex) annulSides[sd] = ex.plainAnnul ? "plain" : "side";
      }
      best = { rows, total, chaosPick: cc?.modId ?? null, desecratePick: dc && mod(dc.modId).source === "normal" ? dc.modId : null, exaltTiers, annulSides,
        ...(dr?.reroll ? { reroll: dr.reroll } : {}), ...(dr?.bone === "desecrate" ? { bone: "preserved" as const } : {}),
        ...(dr && !dr.faction ? { faction: false } : {}), ...(dr?.echoes === false ? { echoes: false } : {}) };
    }
  }
  return best;
}
