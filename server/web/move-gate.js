// Web 版の Worker (Y-30・Y-101)。ここを通るのはシェアの /s/*・/og/*・レシピの短い URL /r/*・消したベースのページ /bases/* (410)・整理した記事 /blog/<slug> (410・301) だけ (wrangler.jsonc の run_worker_first)。ページ・絵・JS は静的な置き場から直接
// 2026-10-25 トップ (/・/index.html・/web.html) を外した (Bot の巡回が 1 日の枠の大半を食っていた。notes/2026-10-25-www-redirect-rule.md)。
// 前はここで旧 URL (web.exiledesk.workers.dev)・www のクローラーにだけ 301 を返していた。www の 301 は Cloudflare の Redirect Rules (ダッシュボード) へ、
// workers.dev の 301 はやめた (アドレス変更は 10-11 に済み、canonical は exiledesk.com)。人は今までどおり web.html の script でデータごと移る
import { ogCard } from "./og-card.js";
import { recipeShare } from "./recipe-share.js";
import { basesGone, blogGone } from "./gone.js";
import { blogU } from "./blog-u.js";

export default {
  async fetch(request, env, ctx) {
    // 人が書く記事の読むページ・画像・一覧・サイトマップ (/blog/u/*、blog-u.js・設計図 post.md ⑥-2)。BLOG_POST=1 の時だけ (スイッチ blogPost)
    const ugc = await blogU(request, env, ctx);
    if (ugc) return ugc;
    // カオススパムの自慢のカード (/s/spam・/og/spam.png。og-card.js)
    const og = await ogCard(request, env, ctx);
    if (og) return og;
    // シミュのレシピの短い URL (/r/new・/r/<id>。recipe-share.js、2026-10-26)
    const recipe = await recipeShare(request, env, ctx);
    if (recipe) return recipe;
    // 消したベースのページ (/bases/・/en/bases/ の下、2026-10-31) は 410 (gone.js)
    const gone = basesGone(request);
    if (gone) return gone;
    // 整理した記事 (2026-11-09): 消した物は 410、まとめた物は受け皿へ 301 (gone.js)
    const blog = blogGone(request);
    if (blog) return blog;
    return env.ASSETS.fetch(request);
  },
};
