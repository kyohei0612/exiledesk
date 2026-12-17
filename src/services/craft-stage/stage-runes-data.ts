/**
 * stage-runes-data.ts — ルーン・ソウルコア・アイドルの表 (stage-runes.json) と絆 (rune-bonded.json) に 1.0 の差分を重ねる 1 か所
 * (ジン部長 12-09、E-75・E-77 の 1.0 の行。紙 docs/org/emulator/notes/2026-12-09-patch100-plan.md の #23〜#35)。
 * 1.0 の差分は stage-runes-100.json (パッチノート 1.0.0 の数と文)。元の表は書き換えない。
 * ルーン系の 1.0 は 12-17 から本番で読む (オーナー 12-17「ルーンと聖別から」。12-09「実装まだでいいや」で切っていた)。スイッチ client100 と同じ答え
 * (本番は RELEASED)。runes100On() が偽の時は 0.4 の表で答える (ただし 1.0 で手に入らない物の available:false だけはいつも当てる = BASE_NOW)。
 * vitest の中は client100 と同じく環境変数 RUNES100=1 の時だけ 1.0 (golden を 0.4 のままにする、tests/helpers/runes100.ts)。
 * RUNES・BONDED は元の表と同じ鍵の入れ物で、読む時ごとに runes100On() を見る
 */
import runesRaw from "./stage-runes.json";
import bondedRaw from "./rune-bonded.json";
import patchRaw from "./stage-runes-100.json";
import { client100On } from "../htc/client-100-on";

/** 1.0 のルーン系の表を読むか (client100 と同じ。vitest の中は RUNES100=1 の時だけ) */
export const runes100On = (): boolean => {
  const e = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  if (e?.VITEST) return e.RUNES100 === "1";
  return e?.RUNES100 === "1" || (e?.RUNES100 !== "0" && client100On());
};

type Stat = { id: string; value: number };
type Effect = { cat: string; catJa: string; stats: Stat[]; ja: string; en: string };
type Row = { ja: string; available: boolean | null; effects: Effect[] } & Record<string, unknown>;
type Bonded = Record<string, Record<string, { ja: string; en: string }>>;
/**
 * 1.0 で増えた物 (元の表に無い鍵。アルダーの遺産の新しい 7 種など、poe2db の 1.0 の取り込みから入れる)。
 * row は元の表の行と同じ形。決まり (augment-rules.ts) は limitId と同じ種類の元の行を型にして、ja・slots だけ替える (augmentRuleIn100Added)
 */
export type AddedRune = { row: Row; rule: { limitId: string | null; slots: string[] | null; text: string } };
type Patch = {
  rows: Record<string, { ja?: string; available?: boolean; enNow?: string }>;
  effects: Record<string, Record<string, { stats: Stat[]; ja: string; en: string }>>;
  bonded: Bonded;
  added?: Record<string, AddedRune>;
  soulMods?: SoulMod100[];
};
/**
 * 1.0 で値の変わった魂の MOD (ルーンを差すと置き場に入る MOD、E-10a の rune の置き場)。rune = 置き場の鍵、stats = 段の stat、
 * from → to = 段の値の幅 (段が 1 つで幅が from の物だけ差し替える)。当てるのは htc/soul-mods-100.ts
 */
export type SoulMod100 = { ref: string; rune: string; stats: string[]; from: [number, number]; to: [number, number] };

const BASE = (runesRaw as unknown as { runes: Record<string, Row> }).runes;
const BASE_BONDED = (bondedRaw as unknown as { bonded: Bonded }).bonded;
const P = patchRaw as unknown as Patch;
const ADDED = P.added ?? {};
/**
 * 1.0 で手に入らなくなった物 (重ね表の rows で available:false の行 = 先見のルーン 4 段 [1335]・キングスガードの遺産 (disabled))。
 * ルーン系の 1.0 のスイッチ runes100On() に関わらず、今から棚に出さない・はめられない (オーナー 12-12「差分で不要のやつは整理して出ないやつは削除して」、E-77 の 1.0 の行)。
 * 行は消さない (貼り付けの名前引きは読む)
 */
const BASE_NOW: Record<string, Row> = {
  ...BASE,
  ...Object.fromEntries(Object.entries(P.rows).filter(([en, r]) => r.available === false && BASE[en]).map(([en]) => [en, { ...BASE[en]!, available: false }])),
};

/**
 * 画面・手順の文・値段の鍵に出す今の英語名。鍵 (en) は 0.4 の英語名のまま (手順・URL の鍵を変えない)。
 * runes100On() の間だけ 1.0 の名前 (解放のルーン = Rune of Liberation・ルーンファーザーの目の遺産 = Legacy of Eyes of the Runefather、パッチノート 1.0.0)、
 * 偽の間と名前の変わらない物は en のまま。呼ぶ所: run-plan.ts の手の英語の文・棚 (craft-stage-shelf.ts の enOf・priceOfKey)・シミュ (TreeGoalRunes.vue)
 */
export const runeEnNow = (en: string): string => (runes100On() ? P.rows[en]?.enNow ?? en : en);
/** 1.0 で増えた物の行 (runes100On() が偽の時は無い) */
export const addedIn100 = (en: string): AddedRune | null => (runes100On() ? ADDED[en] ?? null : null);
/** 1.0 で値の変わった魂の MOD (runes100On() が偽の時は空) */
export const soulMods100 = (): SoulMod100[] => (runes100On() ? P.soulMods ?? [] : []);

const RUNES_100: Record<string, Row> = {
  ...Object.fromEntries(Object.entries(BASE).map(([en, r]) => {
    const row = P.rows[en], eff = P.effects[en];
    if (!row && !eff) return [en, r];
    const { enNow: _enNow, ...rest } = row ?? {};
    return [en, { ...r, ...rest, effects: r.effects.map((e) => (eff?.[e.cat] ? { ...e, ...eff[e.cat]! } : e)) }];
  })),
  ...Object.fromEntries(Object.entries(ADDED).filter(([en]) => !BASE[en]).map(([en, a]) => [en, a.row])),
};
const BONDED_100: Bonded = {
  ...Object.fromEntries(Object.entries(BASE_BONDED).map(([en, rows]) => [en, P.bonded[en] ? { ...rows, ...P.bonded[en] } : rows])),
  ...Object.fromEntries(Object.entries(P.bonded).filter(([en]) => !BASE_BONDED[en])),
};

/**
 * 元の表と同じ鍵のまま、読む時に runes100On() で 0.4 / 1.0 の行を返す。
 * 鍵の列挙 (Object.keys / entries・in) も 1.0 の表で答える (1.0 で増えた行が棚・貼り付けの名前引きに出るように)
 */
function switched<T extends object>(base: T, next: T): T {
  const cur = (t: T): T => (runes100On() ? next : t);
  return new Proxy(base, {
    get: (t, k) => Reflect.get(cur(t), k),
    has: (t, k) => Reflect.has(cur(t), k),
    ownKeys: (t) => Reflect.ownKeys(cur(t)),
    getOwnPropertyDescriptor: (t, k) => {
      const d = Reflect.getOwnPropertyDescriptor(cur(t), k);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
}
export const RUNES_RAW = switched(BASE_NOW, RUNES_100);
export const BONDED_RAW = switched(BASE_BONDED, BONDED_100);
