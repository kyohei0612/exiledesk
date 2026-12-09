/**
 * 1.0 の新しい素材 6 品 (フォージマーク 3・ブラッドヴァイアル 3) の説明の行 (E-43、オーナー 12-09「カードの詳細がないな」)
 *
 * currency-hover-*.json は client-export から scripts/build-currency-hover-ja.mjs が作り直す (直に書くと消える) ので、
 * 6 品の分は marks-100.json (公式の札の文) から組んで currency-hover.ts が辞書に足す。形は他の鍵と同じ { n, e, s }。
 * ① 分かる所 = 公式の札の文 (ja は公式の日本語、en は poe2db の英語)
 * ② 詳しい動き = このエミュでの打ち方 (付く MOD の中身は未公開 = 仮の動き)
 */
import marksRaw from "../craft-stage/marks-100.json";
import type { Lang } from "../../i18n/lang";

interface MarkRow { ja: string; textJa: string; text: string; mark: string }
interface Hover { n: string; e: string[]; s: string }

/** 辞書の鍵 (英語名を小文字・英数字だけに潰した形。currencyHoverOf と同じ) */
const keyOf = (en: string): string => en.toLowerCase().replace(/[^a-z0-9]/g, "");

const EXTRA = {
  ja: {
    forgemark: "アイテムの MOD を選んでフォージマーク (印) を付け、リフォージの作業台で固定 ([Fracture|フラクチャー]) に置き換える。印は素材 1 個で 3 つまで付け外しできる。",
    bloodmark: "アイテムのサフィックスを選んでブラッドマーク (印) を付け、リフォージの作業台で固定 ([Fracture|フラクチャー]) に置き換える。印は素材 1 個で 3 つまで付け外しできる。",
    note: "※付く MOD の中身は未公開のため、今は選んだ MOD がそのまま固定になる仮の動き。",
  },
  en: {
    forgemark: "Pick a modifier on the item to mark with a Forgemark, then replace it with a [Fracture|Fracture] (locked) at the Reforging Bench. One material can add or remove up to 3 marks.",
    bloodmark: "Pick a suffix on the item to mark with a Bloodmark, then replace it with a [Fracture|Fracture] (locked) at the Reforging Bench. One material can add or remove up to 3 marks.",
    note: "* The modifier that is actually added is not public yet, so for now the modifier you picked simply becomes the locked one (provisional behavior).",
  },
} as const;

/** 6 品の辞書の行 (読み込んだ辞書の言語に合わせる) */
export function markHoverEntries(l: Lang): Record<string, Hover> {
  const out: Record<string, Hover> = {};
  for (const [en, v] of Object.entries((marksRaw as unknown as { marks: Record<string, MarkRow> }).marks)) {
    const x = EXTRA[l === "en" ? "en" : "ja"];
    const official = l === "en" ? [v.text] : v.textJa.split("\n").filter((s) => s.trim());
    out[keyOf(en)] = { n: l === "en" ? en : v.ja, e: [...official, x[v.mark as "forgemark" | "bloodmark"], x.note], s: "1 / 20" };
  }
  return out;
}
