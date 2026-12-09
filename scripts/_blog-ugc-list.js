/**
 * u-list.js — ブログの一覧 (/blog/・/en/blog/) を人の記事のカードで描く (docs/spec/post.md P-09・P-23・P-24・P-25)。build-blog-pages.mjs が /blog/u-list.js に写す (スイッチ blogPost)。
 * live の GET /post/list.json?lang=<言語>&n=30 (⑥-1) を読み、新しい順にカード (最初の画像 / スイッチ postThumb の時は題から作る自動のサムネ P-27・題・タグの札・名前・出した日) を並べる。
 * 上の札 [data-ugcf] でタグ (beginner・advanced・farming) の絞り込み、タグの無い古い記事は「すべて」にだけ出る。
 * 自分の記事の「編集」は u-mine.js (P-25) に任せる。字は全部 textContent (HTML として入れない)。0 本・読めない時は「まだ記事はありません」
 */
(function () {
  var box = document.querySelector("[data-ugc-list]");
  if (!box) return;
  var lang = box.getAttribute("data-lang") === "en" ? "en" : "ja";
  var api = box.getAttribute("data-api") || "";
  var app = box.getAttribute("data-app") || "/";
  var editText = box.getAttribute("data-edit") || "Edit";
  var thumb = box.hasAttribute("data-thumb") && window.exiledeskThumb ? window.exiledeskThumb : null;
  var tags = {};
  try { tags = JSON.parse(box.getAttribute("data-tags") || "{}") || {}; } catch (e) { /* 札の字が無いだけ */ }
  var ul = box.querySelector("[data-ugc-items]");
  var empty = box.querySelector("[data-ugc-empty]");
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var day = function (ms) { var d = new Date(ms); return isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10); };
  var safeId = function (v) { return /^[A-Za-z0-9]{1,32}$/.test(String(v)) ? String(v) : ""; };

  // タグの札: 押したタグのカードだけ出す (「すべて」で戻す)
  var current = "";
  function show() {
    var n = 0;
    ul.querySelectorAll("li").forEach(function (li) { li.hidden = !!current && li.getAttribute("data-tag") !== current; if (!li.hidden) n++; });
    if (empty) empty.hidden = n > 0;
  }
  document.querySelectorAll("[data-ugcf]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      current = a.getAttribute("data-ugcf") || "";
      document.querySelectorAll("[data-ugcf]").forEach(function (b) { b.classList.toggle("on", b === a); });
      show();
    });
  });

  fetch(api + "/post/list.json?lang=" + lang + "&n=30")
    .then(function (r) { return r.ok ? r.json() : { posts: [] }; })
    .catch(function () { return { posts: [] }; })
    .then(function (j) {
      ((j && j.posts) || []).forEach(function (p) {
        var id = p && safeId(p.id);
        if (!id || p.lang !== lang) return;
        var tag = Object.prototype.hasOwnProperty.call(tags, p.tag) ? p.tag : "";
        var li = el("li", "ugc");
        if (tag) li.setAttribute("data-tag", tag);
        var a = el("a");
        a.href = "/blog/u/" + id + "/";
        // P-27: スイッチ postThumb の時は題から作る自動のサムネ (/blog/u-thumb.js、post-thumb.ts と同じ絵。題の字は thumbSvg が逃がす)
        if (thumb) {
          var th = el("span", "uthumb");
          th.innerHTML = thumb.svg({ id: id, title: String(p.title || ""), tag: tag || null, lang: lang, pick: typeof p.thumb === "string" ? p.thumb : null });
          a.appendChild(th);
        } else {
          var img = el("img");
          img.src = typeof p.cover === "string" && /^\/blog\/u\/[A-Za-z0-9]+\/i\/\d+$/.test(p.cover) ? p.cover : "/web/og.png";
          img.alt = ""; img.width = 1200; img.height = 630; img.loading = "lazy"; img.decoding = "async";
          a.appendChild(img);
        }
        a.appendChild(el("span", "ct", String(p.title || "")));
        var meta = el("span", "um");
        if (tag) meta.appendChild(el("span", "ut", "#" + tags[tag]));
        if (p.author) meta.appendChild(el("span", "", String(p.author)));
        var t = el("time", "", day(p.publishedAt));
        t.setAttribute("datetime", day(p.publishedAt));
        meta.appendChild(t);
        a.appendChild(meta);
        li.appendChild(a);
        var ed = el("a", "ue", editText);
        ed.href = app + (app.indexOf("?") >= 0 ? "&" : "?") + "page=post&id=" + id;
        ed.setAttribute("data-ugc-edit", "");
        ed.setAttribute("data-id", id);
        ed.hidden = true;
        li.appendChild(ed);
        ul.appendChild(li);
      });
      show();
      if (window.exiledeskUgcMine) window.exiledeskUgcMine.reveal();
    });
})();
