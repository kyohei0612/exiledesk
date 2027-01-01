/**
 * _blog-cur-data.mjs — 記事の中のカレンシー名のホバーの中身 (記事編集長、2026-12-06、post.md P-26)。
 * build-blog-pages.mjs が /blog/cur-ja.json・/blog/cur-en.json に書き出し、/blog/cur.js (scripts/_blog-cur.js) が記事の本文の名前を札にする。
 * 中身はジンのデータ src/i18n/currency-hover-{ja,en}.json (クライアント原本) の名前 n と説明 e だけ (頭で書かない。オーナー 12-01)。
 * 載せるのはクラフトの物 = 相場の表 src/services/htc/price-keys.json の currency・bones・omens と、エッセンス (辞書の鍵に essence)。
 * エッセンスは付く MOD の一覧 g も (エミュの棚の札と同じ「○○に付く」)。
 * 絵はエミュの棚と同じ自分のサイトの絵 /base-art/<名>.webp (クライアントの絵。オーナー 12-06 夜「アイコンも付けてくれ分かりづらい」)。
 * 英語名 → 絵の名前は棚の baseArt と同じ順 (src/services/htc/client-100-art.json の currency → src/components/art/base-art.json)。
 * ファイルが public/base-art に無い品は絵なし (外の絵は使わない。オーナー 01-01、スマホで外の絵が「?」になる件)。
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const nk = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** ゲームの書式記号 ([ItemRarity|レア] → レア、[Hit] → Hit) を外す (StageCurrencyCard.vue の plain と同じ) */
const plain = (s) => s.replace(/\[([^|\]]+)\|([^\]]+)\]/g, "$2").replace(/\[([^\]]+)\]/g, "$1");

/** 英語名 → 自分のサイトの絵の道 (/base-art/<名>.webp)。絵の名前が無い・ファイルが無い品は "" */
export function curIcon(root) {
  const read = (p) => JSON.parse(readFileSync(resolve(root, p), "utf8"));
  const c100 = read("src/services/htc/client-100-art.json").currency ?? {};
  const map = read("src/components/art/base-art.json");
  return (en) => {
    const f = c100[en] ?? map[en];
    return f && existsSync(resolve(root, "public/base-art", `${f}.webp`)) ? `/base-art/${f}.webp` : "";
  };
}

/** 本文での書き方の揺れ (日本語): 「高貴なオーブ (上級)」→「上級の高貴なオーブ」「高貴なオーブ（上級）」「高貴なオーブ(上級)」 */
const jaAlias = (n) => {
  const m = /^(.+) \((上級|完全|下級)\)$/.exec(n);
  return m ? [`${m[2]}の${m[1]}`, `${m[1]}（${m[2]}）`, `${m[1]}(${m[2]})`] : [];
};
/** 左右の組 (左側の抹消のお告げ・右側の抹消のお告げ) の左右を外した呼び方 (記事は「抹消のお告げ」と書く) */
const sideOf = { ja: (n) => n.replace(/^(左側|右側|左手|右手)の/, ""), en: (n) => n.replace(/^Omen of (Sinistral|Dextral) /, "Omen of ") };

/**
 * 1 言語 = 札の並び。札 = [呼び方の並び (先頭が見出し), 説明の行, 付く所と MOD の組 (エッセンス・左右の組) か null, 絵の道 (/base-art/…) か ""]
 * @returns {{ ja: Array<[string[], string[], Array<[string, string[]]> | null, string]>, en: … }}
 */
export function curData(root, icon = curIcon(root)) {
  const read = (p) => JSON.parse(readFileSync(resolve(root, p), "utf8"));
  const keys = read("src/services/htc/price-keys.json");
  const dict = { ja: read("src/i18n/currency-hover-ja.json"), en: read("src/i18n/currency-hover-en.json") };
  const want = new Set();
  for (const g of ["currency", "bones", "omens"]) for (const v of Object.values(keys[g] ?? {})) want.add(nk(v.en));
  for (const k of Object.keys(dict.ja)) if (k.includes("essence")) want.add(k);
  const out = { ja: [], en: [] };
  for (const l of ["ja", "en"]) {
    const sides = new Map();
    for (const k of want) {
      const h = dict[l][k];
      if (!h?.n || !h.e?.length) continue;
      const e = h.e.map(plain);
      const row = [[h.n, ...(l === "ja" ? jaAlias(h.n) : [])], e, k.includes("essence") && h.g?.length ? h.g.map((g) => [plain(g.h), g.l.map(plain)]) : null, dict.en[k]?.n ? icon(dict.en[k].n) : ""];
      out[l].push(row);
      const s = sideOf[l](h.n);
      if (s !== h.n) sides.set(s, [...(sides.get(s) ?? []), [h.n, e, row[3]]]);
    }
    const names = new Set(out[l].flatMap((r) => r[0]));
    for (const [s, g] of sides) if (g.length > 1 && !names.has(s)) out[l].push([[s], [], g.map(([n, e]) => [n, e]), g[0][2]]);
  }
  return out;
}
