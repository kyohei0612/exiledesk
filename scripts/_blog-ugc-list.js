/**
 * u-list.js — ブログの一覧の「みんなの記事」の欄 (docs/spec/post.md P-09・P-23)。build-blog-pages.mjs が /blog/u-list.js に写す (スイッチ blogPost = 開発版の作りだけ)。
 * live の GET /post/list.json?lang=<言語>&n=10 (⑥-1) を読み、新しい 10 本を出す。1 本も無い・読めない時は欄を隠したまま。字は全部 textContent (HTML として入れない)
 */
(function () {
  var box = document.querySelector("[data-ugc-list]");
  if (!box) return;
  var lang = box.getAttribute("data-lang") === "en" ? "en" : "ja";
  var api = box.getAttribute("data-api") || "";
  var ul = box.querySelector("[data-ugc-items]");
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var day = function (ms) { var d = new Date(ms); return isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10); };
  fetch(api + "/post/list.json?lang=" + lang + "&n=10")
    .then(function (r) { return r.ok ? r.json() : { posts: [] }; })
    .then(function (j) {
      var posts = (j && j.posts) || [];
      posts.forEach(function (p) {
        if (!p || !/^[A-Za-z0-9_-]{1,32}$/.test(String(p.id)) || p.lang !== lang) return;
        var li = el("li");
        var a = el("a", "t", String(p.title || ""));
        a.href = "/blog/u/" + p.id + "/";
        li.appendChild(a);
        var meta = [String(p.author || ""), day(p.publishedAt)].filter(Boolean).join(" · ");
        li.appendChild(el("p", "", meta + (p.excerpt ? " · " + String(p.excerpt) : "")));
        ul.appendChild(li);
      });
      if (ul.children.length) box.hidden = false;
    })
    .catch(function () { /* 読めなければ欄を出さない */ });
})();
