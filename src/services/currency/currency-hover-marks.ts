/**
 * 1.0 の新しい素材 6 品 (フォージマーク 3・ブラッドヴァイアル 3) の説明の行 (E-43、オーナー 12-09「カードの詳細がないな」)
 *
 * currency-hover-*.json は client-export から scripts/build-currency-hover-ja.mjs が作り直す (直に書くと消える) ので、
 * 6 品の分は marks-100.json (公式の札の文) から組んで currency-hover.ts が辞書に足す。形は他の鍵と同じ { n, e, s }。
 * ① 分かる所 = 公式の札の文 (ja は公式の日本語、en は poe2db の英語)。ゲームの札の形: 見出しと値の行 (p) + 効果の文 (e)
 * ② このエミュでの打ち方は「このステージでの動き」(mark-help.ts)。効果の欄は公式の札の文だけ (オーナー 12-09「効果と詳細をしっかり分けて」)
 */
import marksRaw from "../craft-stage/marks-100.json";
import type { Lang } from "../../i18n/lang";
import { client100On } from "../htc/client-100-on";

interface MarkRow { ja: string; textJa: string; text: string; mark: string; maxItemLevel: number | null; minModLevel: number | null }
interface Hover { n: string; e: string[]; s: string; p?: Array<[string, string]> }

/** 辞書の鍵 (英語名を小文字・英数字だけに潰した形。currencyHoverOf と同じ) */
const keyOf = (en: string): string => en.toLowerCase().replace(/[^a-z0-9]/g, "");

/** 公式の札の文から効果の文を取る (1 行目の「最低モッドレベル: 65」と最後の「このアイテムを右クリックし…」は外す。ほかのカレンシーのカードも使い方の行は出していない)。
 *  言葉のリンクの印は辞書にある物だけ (レア = ItemRarity・矢筒 = Quiver) */
const effectOf = (l: Lang, v: MarkRow): string => {
  if (l === "en") return v.text.replace(/\. (Maximum Item Level|Minimum Modifier Level) \d+$/, "").replace(/\bRare\b/, "[ItemRarity|Rare]").replace(/\bQuiver\b/, "[Quiver|Quiver]");
  const ls = v.textJa.split("\n").filter((x) => x.trim());
  return ls.slice(1, -1).join("").replace("レア", "[ItemRarity|レア]").replace("矢筒", "[Quiver|矢筒]");
};

/** 6 品の辞書の行 (読み込んだ辞書の言語に合わせる)。p = ゲームの札の見出しと値の行 (スタック数・最低モッドレベル / 最大アイテムレベル) */
export function markHoverEntries(l: Lang): Record<string, Hover> {
  const out: Record<string, Hover> = {};
  // client100 の間は 16 品ともクライアント 1.0 の説明 (重ね表 currency-hover-100-*.json、poe2db と照らし済み) を使う = 12-09 の公式の札では上書きしない (E-43 の client100 の行)
  if (client100On()) return out;
  const en = l === "en";
  for (const [name, v] of Object.entries((marksRaw as unknown as { marks: Record<string, MarkRow> }).marks)) {
    const p: Array<[string, string]> = [[en ? "Stack Size" : "スタック数", "20/20"]];
    if (v.minModLevel != null) p.push([en ? "Minimum Modifier Level" : "最低モッドレベル", String(v.minModLevel)]);
    if (v.maxItemLevel != null) p.push([en ? "Maximum Item Level" : "最高アイテムレベル", String(v.maxItemLevel)]);
    out[keyOf(name)] = { n: en ? name : v.ja, e: [effectOf(l, v)], s: "1 / 20", p };
  }
  return out;
}
