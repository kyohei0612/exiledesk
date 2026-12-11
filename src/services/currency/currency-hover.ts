/**
 * カレンシーランキングのホバーの中身 (2026-09-26)
 *
 * クライアント原本から作った src/i18n/currency-hover-ja.json (scripts/build-currency-hover-ja.mjs) を引く。
 * エッセンス / 合金は装備の種類ごとに付く MOD、リネージュサポートは説明文、フラグメントは付くモッド、
 * ヴェリシウムは作れる物、シャードは束ねると何になるか、ウェイストーンは開くマップのエリアレベル。
 * 無い物は今までの currency-effects-ja.json (views/currency/format.ts の effectFor) で出す。
 * 約 330KB あるので、使う時に読み込む。
 */
import { shallowRef } from "vue";
import { lang, type Lang } from "../../i18n/lang";
import { markHoverEntries } from "./currency-hover-marks";
import { BOUND_IN_100_EN } from "../craft-stage/augment-bound-100";
import { client100On } from "../htc/client-100-on";

interface CurrencyHover {
  /** 日本語名 */
  n: string;
  /** 説明の行 */
  e?: string[];
  /** スタック数 (「1 / 20」) */
  s?: string;
  /** 札の見出しと値の行 (「最低モッドレベル」「65」。1.0 の素材 6 品、currency-hover-marks.ts) */
  p?: Array<[string, string]>;
  /** 見出し付きの一覧 (「指輪に付く」→ MOD の行) */
  g?: Array<{ h: string; l: string[] }>;
}

const dict = { ja: shallowRef<Record<string, CurrencyHover> | null>(null), en: shallowRef<Record<string, CurrencyHover> | null>(null) };
const loading: Partial<Record<Lang, Promise<void>>> = {};

/** 今の言語の辞書を読み込む (英語の画面では currency-hover-en.json、2026-10-10 英語版) */
export function loadCurrencyHover(l: Lang = lang.value): Promise<void> {
  // クライアント 1.0.0.1 の説明文・増えた品 (スイッチ client100 の間だけ。scripts/build-client-100-hover.mjs の重ね表、engine E-10 の 1.0 の行)
  const v100 = () => (client100On() ? (l === "en" ? import("../../i18n/currency-hover-100-en.json") : import("../../i18n/currency-hover-100-ja.json")) : Promise.resolve(null));
  loading[l] ??= Promise.all([l === "en" ? import("../../i18n/currency-hover-en.json") : import("../../i18n/currency-hover-ja.json"), v100()]).then(([m, o]) => {
    // 1.0 の素材 6 品は表を作り直しても消えないよう別に組んで足す (currency-hover-marks.ts)
    const over = (o ? (o.default ?? o) : {}) as unknown as Record<string, CurrencyHover>;
    const d = { ...(m.default ?? m) as unknown as Record<string, CurrencyHover>, ...over, ...markHoverEntries(l) };
    boundIn100Text(d, l, BOUND_IN_100_EN);
    dict[l].value = d;
  });
  return loading[l]!;
}

/**
 * 1.0 で名指しでソケットバウンドになったオーグメント (augment-bound-100.ts の一覧 = アストリッドの創造性、E-77a) の説明文を、
 * 置き換えられる文から、同じ辞書のセールの凱旋 (前からソケットバウンド) の文に差し替える。辞書はクライアント 0.4 の文のまま
 * (オーナー 12-09「アストリッドはソケットバウンドって説明にセールの凱旋と同じ説明あってもいいよね」)
 */
function boundIn100Text(d: Record<string, CurrencyHover>, l: Lang, names: readonly string[]): void {
  const rx = l === "en" ? /Once socketed[^.]*\./ : /(一度)?ソケットすると[^。]*。/;
  const bound = d.serlestriumph?.e?.map((x) => x.match(rx)?.[0]).find(Boolean);
  if (!bound) return;
  for (const en of names) {
    const k = en.toLowerCase().replace(/[^a-z0-9]/g, "");
    const h = d[k];
    if (h?.e) d[k] = { ...h, e: h.e.map((x) => x.replace(rx, bound)) };
  }
}

/** 英語名から引く (views/currency/format.ts の normName と同じ潰し方)。読み込み前・無い物は null */
export function currencyHoverOf(textEn: string): CurrencyHover | null {
  const l = lang.value;
  if (!dict[l].value) { void loadCurrencyHover(l); return null; }
  return dict[l].value?.[textEn.toLowerCase().replace(/[^a-z0-9]/g, "")] ?? null;
}
