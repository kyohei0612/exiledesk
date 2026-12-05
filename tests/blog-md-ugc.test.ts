/**
 * 人の記事 (ugc) の描き方 — docs/spec/post.md P-20 (書ける 9 つ)・P-21 (運営の部品を通さない)・P-102 (危ないタグが入らない)
 */
import { describe, expect, it } from "vitest";
import { blogHtml } from "../src/services/blog/blog-md";

const img = (src: string): string => `/blog/u/abc123defg/${src}`;
const ugc = (md: string): string => blogHtml(md, img, "ja", { ugc: true });
/** P-102: 出た HTML のタグに入ってはいけない物 (逃がした字の中は見ない) */
const BAD = /<script|<svg|<iframe|<style|<details|<aside|<table|<code|<h1|<h4/i;
const ALLOWED = /^<\/?(p|br|h2|h3|strong|a|ul|ol|li|blockquote|figure|img|figcaption|hr)[\s>/]/;
const badTags = (html: string): string[] => (html.match(/<[^>]*>/g) ?? []).filter((t) => !ALLOWED.test(t) || /\son\w+=|javascript:|data:|class=|style=/i.test(t));

describe("P-20 書ける 9 つ", () => {
  it("段落・行末の \\ の改行", () => {
    expect(ugc("一行目\\\n二行目\n三行目\n\n次の段落")).toBe("<p>一行目<br>二行目 三行目</p>\n<p>次の段落</p>");
  });
  it("見出し 2・3", () => {
    expect(ugc("## 大\n### 小")).toBe("<h2>大</h2>\n<h3>小</h3>");
  });
  it("太字とリンク (http・https だけ、rel=ugc)", () => {
    expect(ugc("**太** と [先](https://example.com/a?b=1&c=2)")).toBe(
      '<p><strong>太</strong> と <a href="https://example.com/a?b=1&amp;c=2" rel="ugc nofollow noopener" target="_blank">先</a></p>',
    );
  });
  it("箇条書き・番号", () => {
    expect(ugc("- あ\n- い\n\n1. う\n2. え")).toBe("<ul><li>あ</li><li>い</li></ul>\n<ol><li>う</li><li>え</li></ol>");
  });
  it("引用 (中は段落だけ)", () => {
    expect(ugc("> 一\n> 二\n>\n> 三")).toBe("<blockquote><p>一 二</p><p>三</p></blockquote>");
  });
  it("画像 i/<n> と alt", () => {
    expect(ugc("![図の説明](i/3)")).toBe('<figure><img src="/blog/u/abc123defg/i/3" alt="図の説明" loading="lazy" /><figcaption>図の説明</figcaption></figure>');
    expect(ugc("![](i/1)")).toBe('<figure><img src="/blog/u/abc123defg/i/1" alt="" loading="lazy" /></figure>');
  });
  it("区切り線", () => {
    expect(ugc("上\n\n---\n\n下")).toBe("<p>上</p>\n<hr>\n<p>下</p>");
  });
});

describe("P-21 運営の部品・危ない物を通さない", () => {
  const evil = [
    "<script>alert(1)</script>",
    "<svg onload=alert(1)></svg>",
    '<img src=x onerror="alert(1)">',
    "<iframe src=//x></iframe>",
    "[押す](javascript:alert(1))",
    "[押す](JavaScript:alert(1))",
    "[押す](data:text/html,<script>alert(1)</script>)",
    '[押す](https://x.com/"onmouseover="alert(1))',
    "[押す](//evil.com)",
    "![x](https://evil.com/a.png)",
    "![x](javascript:alert(1))",
    "![x](i/1\" onerror=\"alert(1))",
    ":::summary\n中\n:::",
    ":::chart bar 題\nlabels: a\nx: 1\n:::",
    ":::fold 開く\n中\n:::",
    ":::metan happy\nこんにちは\n:::",
    "> [!まとめ] 題\n> 中",
    "| a | b |\n|---|---|\n| 1 | 2 |",
    "#### 四段",
    "# 一段",
    "`code`",
    "<style>body{display:none}</style>",
    "**<b>太</b>**",
    "- <svg/onload=alert(1)>",
    "> <script>x</script>",
    "## <img src=x onerror=alert(1)>",
  ];
  for (const md of evil) {
    it(JSON.stringify(md), () => {
      const html = ugc(md);
      expect(html).not.toMatch(BAD);
      // タグは P-20 の物だけ・on…= や javascript: の属性なし
      expect(badTags(html)).toEqual([]);
    });
  }
  it("javascript: のリンクは字だけ", () => {
    expect(ugc("[押す](javascript:alert(1))")).toBe("<p>押す)</p>");
  });
  it(":::・<svg・[!…]・表は字として出る", () => {
    expect(ugc(":::summary\n中\n:::")).toBe("<p>:::summary 中 :::</p>");
    expect(ugc("<svg><circle/></svg>")).toBe("<p>&lt;svg&gt;&lt;circle/&gt;&lt;/svg&gt;</p>");
    expect(ugc("> [!まとめ] 題")).toBe("<blockquote><p>[!まとめ] 題</p></blockquote>");
  });
  it("外の画像は字のまま (描かない)", () => {
    expect(ugc("![x](https://evil.com/a.png)")).toBe("<p>![x](https://evil.com/a.png)</p>");
  });
  it("運営の形 (ugc なし) は今までどおり部品を描く", () => {
    expect(blogHtml(":::summary\n中\n:::", img, "ja")).toContain('<aside class="box summary">');
  });
  it("長い md も止まらずに描ける (20,000 字)", () => {
    const md = Array.from({ length: 400 }, (_, k) => (k % 5 === 0 ? `## 見出し ${k}` : k % 7 === 0 ? `- 項目 ${k}` : `本文の行 **${k}** [リンク](https://example.com/${k}) です。`)).join("\n\n");
    const t = performance.now();
    const html = ugc(md);
    expect(performance.now() - t).toBeLessThan(200);
    expect(badTags(html)).toEqual([]);
  });
});
