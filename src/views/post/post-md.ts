/**
 * post-md.ts — 書く画面 (Tiptap) の JSON → 人の md (post.md P-20 の 9 つ) と、人の md → 書く画面に入れる HTML (P-22)。
 * 書き出す形は P-20 の表だけ: 段落・行末 `\` の改行・## / ###・**太字**・[字](https://…)・- / 1. (入れ子なし・1 行)・> 引用 (段落だけ)・![alt](i/<n>)・---。
 * 描くのは blog-md.ts の blogHtml の ugc の形 (共通 = ジン部長)。書く画面で開く時も同じ関数で HTML にして Tiptap に入れる (md → 書く画面の写しを別に作らない)
 */
import type { JSONContent } from "@tiptap/core";
import { blogHtml, UGC_POST_LINK } from "../../services/blog/blog-md";

type Mark = { type: string; attrs?: Record<string, unknown> };
const hrefOf = (m: Mark[] | undefined): string | null => {
  const h = m?.find((x) => x.type === "link")?.attrs?.href;
  return typeof h === "string" && /^https?:\/\//i.test(h) ? h : null;
};
const isBold = (m: Mark[] | undefined): boolean => !!m?.some((x) => x.type === "bold");

/** 太字の字を ** で包む。頭と尻の空白は外に出す (`** 字**` は太字にならないため) */
function wrapBold(s: string): string {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)!;
  return m[2] ? `${m[1]}**${m[2]}**${m[3]}` : s;
}
/** リンクの字の中の ] と、URL の中の ) と空白を逃がす (md の形を壊さない) */
const linkText = (s: string): string => s.replace(/\]/g, "］");
const linkHref = (s: string): string => s.replace(/\)/g, "%29").replace(/\s/g, "%20");

/** 行の終わりの字が \ なら全角に (行末の \ は改行の印 P-20 なので。印は hardBreak の分だけ) */
const endSafe = (out: string[]): void => { const k = out.length - 1; if (k >= 0 && out[k]!.endsWith("\\")) out[k] = out[k]!.slice(0, -1) + "＼"; };
/** 段落の中 (字・太字・リンク・改行)。改行は行末 `\` + 改行 (P-20) */
function inline(nodes: JSONContent[] | undefined): string {
  if (!nodes) return "";
  const out: string[] = [];
  let i = 0;
  while (i < nodes.length) {
    const n = nodes[i]!;
    if (n.type === "hardBreak") { endSafe(out); out.push("\\\n"); i++; continue; }
    if (n.type !== "text") { i++; continue; }
    // 同じリンクの続きを 1 つにまとめる (中の太字は ** で包む)
    const href = hrefOf(n.marks as Mark[]);
    const run: JSONContent[] = [];
    while (i < nodes.length && nodes[i]!.type === "text" && hrefOf(nodes[i]!.marks as Mark[]) === href) run.push(nodes[i++]!);
    // 続く太字の字を 1 つにまとめてから包む (`**a****b**` にしない)
    let body = "", bold = "";
    for (const r of run) {
      const t = (r.text ?? "").replace(/\n/g, " ");
      if (isBold(r.marks as Mark[])) { bold += t; continue; }
      if (bold) { body += wrapBold(bold); bold = ""; }
      body += t;
    }
    if (bold) body += wrapBold(bold);
    out.push(href ? `[${linkText(body)}](${linkHref(href)})` : body);
  }
  endSafe(out);
  return out.join("");
}
/** 1 行の頭に来ると md の形に読まれる字を逃がす (段落の字が見出し・箇条書き・引用・区切り線に化けない。行の頭の `<svg` は P-37 の markup に当たるので逃がす) */
const safeHead = (s: string): string => s.split("\n").map((l) => l.replace(/^(\s*)(#{1,6}\s|[-*+]\s|\d+\.\s|>|---+\s*$|:::|!\[|<svg)/i, (_m, sp: string, h: string) => `${sp}${h.replace(/^[#\-*+>:!<]/, (c) => ({ "#": "＃", "-": "－", "*": "＊", "+": "＋", ">": "＞", ":": "：", "!": "！", "<": "＜" })[c]!).replace(/^(\d+)\./, "$1．")}`)).join("\n");
/** 引用の行の頭の `[!` を逃がす (運営の描き方の箱 `> [!…]` に読まれ P-37 の markup に当たるので。`!` を全角にしてリンクの形は残す) */
const safeQuote = (l: string): string => l.replace(/^(\s*)\[!/, "$1[！");

function listItems(n: JSONContent, mark: (i: number) => string): string {
  const start = Number(n.attrs?.start ?? 1) || 1;
  return (n.content ?? []).map((li, i) => {
    // 項目は 1 行 (P-20)。中の段落はつなぐ
    const t = (li.content ?? []).filter((c) => c.type === "paragraph").map((c) => inline(c.content).replace(/\\\n/g, " ")).join(" ").trim();
    return `${mark(start + i)}${t}`;
  }).join("\n");
}

/** 書く画面の JSON → 人の md */
export function toPostMd(doc: JSONContent): string {
  const blocks: string[] = [];
  for (const n of doc.content ?? []) {
    switch (n.type) {
      case "paragraph": { const t = safeHead(inline(n.content)); if (t.trim()) blocks.push(t); break; }
      case "heading": { const t = inline(n.content).replace(/\\\n/g, " ").trim(); if (t) blocks.push(`${n.attrs?.level === 3 ? "###" : "##"} ${t}`); break; }
      case "bulletList": blocks.push(listItems(n, () => "- ")); break;
      case "orderedList": blocks.push(listItems(n, (i) => `${i}. `)); break;
      case "blockquote": {
        const ps = (n.content ?? []).filter((c) => c.type === "paragraph").map((c) => inline(c.content)).filter((t) => t.trim());
        if (ps.length) blocks.push(ps.map((t) => t.split("\n").map((l) => `> ${safeQuote(l)}`).join("\n")).join("\n>\n"));
        break;
      }
      case "image": {
        const num = Number(n.attrs?.n);
        if (Number.isInteger(num) && num > 0) blocks.push(`![${String(n.attrs?.alt ?? "").replace(/[\]\n]/g, " ").trim()}](i/${num})`);
        break;
      }
      case "horizontalRule": blocks.push("---"); break;
    }
  }
  return blocks.join("\n\n") + (blocks.length ? "\n" : "");
}

/** 本文の字数 (md から記号を除いた字、P-37 の too-short・④ の「本文 n 字」)。サーバーの数え方と同じにする (違ったらサーバーが正) */
export function plainChars(md: string): number {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^(#{2,3} |[-*] |\d+\. |> ?|---\s*$)/gm, "")
    .replace(/\*\*|\\$/gm, "")
    .replace(/\s/g, "").length;
}
const linkTargets = (md: string): string[] => [...md.matchAll(/(?<!!)\[[^\]]*\]\(([^)]*)\)/g)].map((m) => m[1]!.trim());
/** 外へのリンクの数 (P-37 の links。画像と人の記事へのリンク P-28 は数えない) */
export const linkCount = (md: string): number => linkTargets(md).filter((h) => !UGC_POST_LINK.test(h)).length;
/** 人の記事へのリンクの数 (P-28、1 記事 20 本まで) */
export const postLinkCount = (md: string): number => linkTargets(md).filter((h) => UGC_POST_LINK.test(h)).length;
/** 人の記事へのリンクの先 (P-28)。読むページの URL と同じ形 (UGC_POST_LINK) */
export const postLinkHref = (id: string): string => `https://exiledesk.com/blog/u/${id}/`;
/** 画像の数 */
export const imageCount = (md: string): number => [...md.matchAll(/!\[[^\]]*\]\(i\/\d+\)/g)].length;

/**
 * 人の md → HTML (プレビュー・書く画面に入れる、P-22)。img は i/<n> → 画面の場所。
 * blogHtml の 4 つ目 { ugc: true } はジン部長が足す (P-20・P-21)。足すまでは今の blogHtml が読む (余る引数は無視される)
 */
export function postHtml(md: string, img: (n: number) => string, lang: "ja" | "en"): string {
  const draw = blogHtml as unknown as (md: string, img: (src: string) => string, lang: "ja" | "en", o: { ugc: boolean }) => string;
  return draw(md, (src) => { const m = /^i\/(\d+)$/.exec(src); return m ? img(Number(m[1])) : ""; }, lang, { ugc: true });
}
/** 書く画面に入れる HTML (図の下の説明は画像の alt に入っているので外す。外さないと段落になる) */
export const editorHtml = (md: string, img: (n: number) => string, lang: "ja" | "en"): string => postHtml(md, img, lang).replace(/<figcaption[\s\S]*?<\/figcaption>/g, "");
