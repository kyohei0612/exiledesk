/**
 * stage-runes-data.ts — ルーン・ソウルコア・アイドルの表 (stage-runes.json) と絆 (rune-bonded.json) を、スイッチ patch100a の前後で読み分ける 1 か所
 * (ジン部長 12-09、E-75・E-77 の 1.0 の行。紙 docs/org/emulator/notes/2026-12-09-patch100-plan.md の #23〜#35)。
 * 1.0 の差分は stage-runes-100.json (パッチノート 1.0.0 の数と文)。元の表は書き換えない (スイッチを切ると 0.4 のまま)。
 * RUNES・BONDED は元の表と同じ鍵の入れ物で、読む時ごとに patch100On() を見る (テストの pinPatch100 で前後を切り替えられるように)
 */
import runesRaw from "./stage-runes.json";
import bondedRaw from "./rune-bonded.json";
import patchRaw from "./stage-runes-100.json";
import { patch100On } from "./patch100";

type Stat = { id: string; value: number };
type Effect = { cat: string; catJa: string; stats: Stat[]; ja: string; en: string };
type Row = { ja: string; available: boolean | null; effects: Effect[] } & Record<string, unknown>;
type Bonded = Record<string, Record<string, { ja: string; en: string }>>;
type Patch = {
  rows: Record<string, { ja?: string; available?: boolean; enNow?: string }>;
  effects: Record<string, Record<string, { stats: Stat[]; ja: string; en: string }>>;
  bonded: Bonded;
};

const BASE = (runesRaw as unknown as { runes: Record<string, Row> }).runes;
const BASE_BONDED = (bondedRaw as unknown as { bonded: Bonded }).bonded;
const P = patchRaw as unknown as Patch;

/** 1.0 の名前 (英語)。鍵は 0.4 の英語名のまま (手順・URL の鍵を変えない) */
export const enNameIn100 = (en: string): string | null => P.rows[en]?.enNow ?? null;

const RUNES_100: Record<string, Row> = Object.fromEntries(Object.entries(BASE).map(([en, r]) => {
  const row = P.rows[en], eff = P.effects[en];
  if (!row && !eff) return [en, r];
  const { enNow: _enNow, ...rest } = row ?? {};
  return [en, { ...r, ...rest, effects: r.effects.map((e) => (eff?.[e.cat] ? { ...e, ...eff[e.cat]! } : e)) }];
}));
const BONDED_100: Bonded = Object.fromEntries(Object.entries(BASE_BONDED).map(([en, rows]) => [en, P.bonded[en] ? { ...rows, ...P.bonded[en] } : rows]));

/** 元の表と同じ鍵のまま、読む時にスイッチで 0.4 / 1.0 の行を返す */
function switched<T extends object>(base: T, next: T): T {
  return new Proxy(base, { get: (t, k) => Reflect.get(patch100On() ? next : t, k) });
}
export const RUNES_RAW = switched(BASE, RUNES_100);
export const BONDED_RAW = switched(BASE_BONDED, BONDED_100);
