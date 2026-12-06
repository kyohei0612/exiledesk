/**
 * u-react.js — 人の記事の読むページのいいねとコメント欄 (docs/spec/post.md H、P-71〜P-75)。build-blog-pages.mjs が /blog/u-react.js に写す (スイッチ postReact)。
 * 読むページの HTML は web の Worker (server/web/blog-u.js) が描く。形はサーバー管理人の取り決め (共有ノート progress/react-api.md):
 *   [data-react] (data-id・data-api・data-lang) の中の [data-like] (hidden) と [data-likes] (JS 無しの数)、
 *   #comments の h2・ol.cmts > li.cmt[data-cid][data-author] (.cmeta・.cbody・ol.cmts.replies)・li.cmt.gone・.cnone・[data-comment-form]。
 * - いいね (P-71): 名前なし、1 端末 1 回。端末の印は exiledesk.web.uid (blog.js と同じ作り)、押した記事は exiledesk.blog.liked に持つ。押し直しで取り消す。
 * - コメント (P-72〜P-74): デイリーの名前とコード (localStorage exiledesk.daily.v4 の nick) が要る。無ければ名前の窓 (DailyNick.vue と同じ字・同じ口
 *   POST /daily/nick・同じ幅の確かめ。読むページは Vue の無い静的なページなので窓は JS で描く) を出し、決めたらそのまま送る。
 *   1〜400 字・改行 5 つまで・URL 1 つまでを送る前に見て、サーバーの断り (why) と同じ字で赤く出す。返信は 1 段 (返信への返信は親への返信)。
 * - 自分のコメント (author が端末の名前と同じ) にだけ「消す」(押して 3 秒の間にもう一度で消す)。
 * - 読む口は開いた時の GET /post/comments の 1 回だけ (P-76・Y-100)。書いた直後は応答の comment を足す (端のキャッシュ 60 秒)。
 */
(function () {
  var box = document.querySelector("[data-react]");
  var sec = document.getElementById("comments");
  if (!box) return;
  var id = box.getAttribute("data-id") || "";
  var api = box.getAttribute("data-api") || ((document.currentScript && document.currentScript.getAttribute("data-api")) || "");
  var en = (box.getAttribute("data-lang") || document.documentElement.lang) === "en";
  var t = function (ja, e) { return en ? e : ja; };
  var MAX = 400, LINES = 5, NICK = "exiledesk.daily.v4", UID = "exiledesk.web.uid", LIKED = "exiledesk.blog.liked";
  var URL_RE = /https?:\/\/[^\s<>"']+/g;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 置けなくても今の画面は動く */ } }
  function post(path, body) {
    return fetch(api + path, { method: "POST", credentials: "omit", headers: { "content-type": "text/plain;charset=UTF-8" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j = j || {}; if (!r.ok && !j.error) j.error = "net"; return j; }); })
      .catch(function () { return { error: "net" }; });
  }
  function nick() {
    var d = load(NICK, null);
    return d && d.nick && typeof d.nick.id === "string" && typeof d.nick.code === "string" ? d.nick : null;
  }

  /* ---------- いいね (P-71) ---------- */
  var likeBtn = box.querySelector("[data-like]"), likesEl = box.querySelector("[data-likes]");
  if (likeBtn) {
    var uid = "";
    try { uid = localStorage.getItem(UID) || ""; if (!uid) { uid = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); localStorage.setItem(UID, uid); } } catch (e) { uid = ""; }
    var liked = load(LIKED, []); if (!Array.isArray(liked)) liked = [];
    var count = Number(likesEl && likesEl.getAttribute("data-likes")) || 0;
    var on = liked.indexOf(id) >= 0, busy = false;
    var SVG = "http://www.w3.org/2000/svg";
    var heart = document.createElementNS(SVG, "svg"); heart.setAttribute("viewBox", "0 0 24 24"); heart.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(SVG, "path");
    path.setAttribute("d", "M12 20.5s-7.5-4.6-9.3-9.2C1.5 8.1 3.6 4.8 6.9 4.6c2-.1 3.6 1 5.1 2.9 1.5-1.9 3.1-3 5.1-2.9 3.3.2 5.4 3.5 4.2 6.7-1.8 4.6-9.3 9.2-9.3 9.2z");
    heart.appendChild(path);
    var label = el("span", "ugc-like-t", t("いいね", "Like")), num = el("span", "ugc-like-n");
    var tip = el("span", "ugc-like-why"); tip.hidden = true;
    likeBtn.textContent = ""; likeBtn.appendChild(heart); likeBtn.appendChild(label); likeBtn.appendChild(num);
    likeBtn.insertAdjacentElement("afterend", tip);
    var paint = function () {
      likeBtn.setAttribute("aria-pressed", on ? "true" : "false");
      num.textContent = String(count);
      likeBtn.setAttribute("aria-label", t("いいね ", "Like ") + count);
    };
    paint();
    likeBtn.hidden = false;
    if (likesEl) likesEl.hidden = true;
    if (!uid) likeBtn.disabled = true; // 端末に印を置けない (保存を切っている) 時は押せない
    likeBtn.addEventListener("click", function () {
      if (busy) return;
      busy = true; tip.hidden = true;
      var want = !on, before = count;
      on = want; count = Math.max(0, count + (want ? 1 : -1)); paint(); // 先に見せる (戻りで本当の数に合わせる)
      post("/post/like", { id: id, uid: uid, on: want }).then(function (j) {
        busy = false;
        if (typeof j.likes === "number") {
          on = !!j.on; count = j.likes;
          liked = liked.filter(function (x) { return x !== id; }); if (on) liked.push(id);
          store(LIKED, liked.slice(-500));
        } else {
          on = !want; count = before;
          tip.textContent = j.error === "limit" ? t("押す回数が多すぎる。少し待ってからもう一度", "Too many likes. Wait a moment and try again") : t("サーバーにつながらない。少し待ってもう一度押す", "Couldn't reach the server. Try again in a moment");
          tip.hidden = false;
        }
        paint();
      });
    });
  }

  if (!sec) return;
  /* ---------- コメントの並び (P-73・P-74) ---------- */
  var me = nick();
  var list = sec.querySelector("ol.cmts") || sec.insertBefore(el("ol", "cmts"), sec.querySelector("[data-comment-form]"));
  var none = sec.querySelector(".cnone");
  var head = sec.querySelector("h2");
  var formHome = sec.querySelector("[data-comment-form]") || sec.appendChild(el("div"));
  var all = [];

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function when(ms) { var d = new Date(ms); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  /** 本文: 字はそのまま (逃がす = textContent)・改行は br・http / https の URL 1 つだけリンク (Worker と同じ描き方) */
  function bodyOf(s) {
    var div = el("div", "cbody"), linked = false, last = 0, m;
    function text(str) { str.split("\n").forEach(function (line, i) { if (i) div.appendChild(document.createElement("br")); if (line) div.appendChild(document.createTextNode(line)); }); }
    URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(s)) && !linked) {
      text(s.slice(last, m.index));
      var a = el("a", null, m[0]); a.href = m[0]; a.rel = "ugc nofollow noopener"; a.target = "_blank";
      div.appendChild(a); linked = true; last = m.index + m[0].length;
    }
    text(s.slice(last));
    return div;
  }
  function itemOf(c, top) {
    var li = el("li", "cmt" + (c.state === "gone" ? " gone" : "")); li.id = "c-" + c.id; li.setAttribute("data-cid", c.id);
    if (c.state === "gone") { li.appendChild(el("p", "cgone", t("消されたコメント", "Deleted comment"))); return li; }
    li.setAttribute("data-author", c.author);
    var meta = el("p", "cmeta");
    meta.appendChild(el("span", "author", c.author));
    if (c.title_pick && (c.title_pick.ja || c.title_pick.en)) meta.appendChild(el("span", "utitle r" + (Number(c.title_pick.rank) || 0) + (c.title_pick.rank >= 10 ? " top" : ""), en ? c.title_pick.en || c.title_pick.ja : c.title_pick.ja));
    var tm = el("time", null, when(c.at)); tm.setAttribute("datetime", new Date(c.at).toISOString()); meta.appendChild(tm);
    li.appendChild(meta);
    li.appendChild(bodyOf(c.body));
    var act = el("p", "cact");
    var rep = el("button", "creply", t("返信", "Reply")); rep.type = "button";
    rep.addEventListener("click", function () { openReply(top); });
    act.appendChild(rep);
    if (me && c.author === me.name) act.appendChild(delBtn(c.id));
    li.appendChild(act);
    return li;
  }
  /** 消す (P-75): 1 回目で「本当に消す」に替え、3 秒の間にもう一度押すと消す (連打の守り) */
  function delBtn(cid) {
    var b = el("button", "cdel", t("消す", "Delete")), armed = 0, timer = 0;
    b.type = "button";
    b.addEventListener("click", function () {
      if (b.disabled) return;
      if (!armed) { armed = 1; b.textContent = t("本当に消す", "Really delete?"); b.setAttribute("data-armed", ""); timer = setTimeout(function () { armed = 0; b.textContent = t("消す", "Delete"); b.removeAttribute("data-armed"); }, 3000); return; }
      clearTimeout(timer); b.disabled = true;
      var n = nick();
      if (!n) { b.disabled = false; return; }
      post("/post/comment-delete", { nick: n.id, code: n.code, cid: cid }).then(function (j) {
        if (!j.ok) { b.disabled = false; armed = 0; b.removeAttribute("data-armed"); b.textContent = t("消せなかった", "Couldn't delete"); return; }
        var hasReply = all.some(function (c) { return c.parent === cid && c.state === "ok"; });
        all = hasReply ? all.map(function (c) { return c.id === cid ? { id: c.id, parent: c.parent, author: "", title_pick: null, body: "", at: c.at, state: "gone" } : c; }) : all.filter(function (c) { return c.id !== cid; });
        draw();
      });
    });
    return b;
  }
  function draw() {
    var keepForm = form.parentNode && form.parentNode !== formHome;
    if (keepForm) closeReply();
    list.textContent = "";
    var tops = all.filter(function (c) { return !c.parent; });
    tops.forEach(function (c) {
      var li = itemOf(c, c.id);
      var kids = all.filter(function (k) { return k.parent === c.id; });
      if (kids.length) { var ol = el("ol", "cmts replies"); kids.forEach(function (k) { ol.appendChild(itemOf(k, c.id)); }); li.appendChild(ol); }
      list.appendChild(li);
    });
    var n = all.filter(function (c) { return c.state === "ok"; }).length;
    if (head) head.textContent = t("コメント", "Comments") + " (" + n + ")";
    sec.setAttribute("data-comments", String(n));
    if (!none) { none = el("p", "cnone", t("まだコメントはありません。", "No comments yet.")); list.insertAdjacentElement("afterend", none); }
    none.hidden = tops.length > 0;
    list.hidden = tops.length === 0;
  }
  /** Worker が描いた並びを読む (口が読めない時もボタンを付けるため) */
  function fromHtml() {
    var out = [];
    list.querySelectorAll("li.cmt").forEach(function (li) {
      var parentLi = li.parentElement && li.parentElement.closest("li.cmt");
      var tm = li.querySelector(".cmeta time"), body = li.querySelector(".cbody");
      var title = li.querySelector(".cmeta .utitle");
      out.push({
        id: li.getAttribute("data-cid") || "", parent: parentLi ? parentLi.getAttribute("data-cid") : null,
        author: li.getAttribute("data-author") || "", state: li.classList.contains("gone") ? "gone" : "ok",
        at: tm ? Date.parse(tm.getAttribute("datetime") || "") || 0 : 0,
        title_pick: title ? { ja: title.textContent, en: title.textContent, rank: Number((/\br(\d+)/.exec(title.className) || [])[1]) || 0 } : null,
        body: body ? textOf(body) : "",
      });
    });
    return out;
  }
  function textOf(node) { var s = ""; node.childNodes.forEach(function (n) { s += n.nodeName === "BR" ? "\n" : n.textContent; }); return s; }

  /* ---------- 書く欄 (P-72・P-73) ---------- */
  var form = el("form", "cform"); form.noValidate = true;
  var to = el("p", "cto"); to.hidden = true;
  var toName = el("span"), toCancel = el("button", "cto-x", t("返信をやめる", "Cancel reply")); toCancel.type = "button";
  to.appendChild(toName); to.appendChild(toCancel);
  var who = el("p", "cwho");
  var ta = el("textarea"); ta.rows = 3; ta.placeholder = t("コメントを書く", "Write a comment"); ta.setAttribute("aria-label", t("コメント", "Comment")); ta.maxLength = MAX + 50;
  var row = el("div", "crow");
  var cnt = el("span", "ccount"), send = el("button", "csend", t("コメントする", "Post comment")); send.type = "submit";
  row.appendChild(cnt); row.appendChild(send);
  var why = el("p", "cwhy"); why.hidden = true; why.setAttribute("role", "alert");
  [to, who, ta, row, why].forEach(function (x) { form.appendChild(x); });
  formHome.appendChild(form);
  var replyTo = null, sending = false;

  function paintWho() {
    who.textContent = "";
    if (me) {
      who.appendChild(document.createTextNode(t("", "Posting as ")));
      who.appendChild(el("b", null, me.name));
      who.appendChild(document.createTextNode(t(" で書く", "")));
    } else {
      who.appendChild(document.createTextNode(t("コメントにはデイリーのニックネームが要る (読むのは誰でも)。", "Commenting needs your Daily Challenge nickname (anyone can read). ")));
      var b = el("button", "cnick", t("ニックネームを決める", "Choose a nickname")); b.type = "button";
      b.addEventListener("click", function () { askNick(null); });
      who.appendChild(b);
    }
  }
  var WHY = {
    long: function () { return t("1〜400 字・改行は 5 つまで", "1–400 characters, up to 5 line breaks"); },
    url: function () { return t("URL は 1 つまで (http / https だけ)", "Only one link (http / https only)"); },
    bad_word: function () { return t("使えない言葉が入っている", "This comment has a banned word"); },
    repeat: function () { return t("同じコメントは 10 分の間は送れない", "You can't post the same comment again within 10 minutes"); },
    rate: function (s) { return s ? t("書く回数が多すぎる。" + s + " 秒待ってからもう一度", "Too many comments. Try again in " + s + " s") : t("書く回数が多すぎる。少し待ってからもう一度", "Too many comments. Try again later"); },
    auth: function () { return t("この端末の名前を確かめられなかった。デイリーのページを開き直してから書く", "Couldn't verify your nickname. Reopen the Daily Challenge page and try again"); },
    full: function () { return t("この記事のコメントは上限 (500 件) に届いた", "This post has reached the comment limit (500)"); },
    bad: function () { return t("返信先のコメントが無くなった", "The comment you replied to is gone"); },
    "not-found": function () { return t("記事が見つからない", "Post not found"); },
    net: function () { return t("サーバーにつながらない。少し待ってもう一度押す", "Couldn't reach the server. Try again in a moment"); },
  };
  function showWhy(codes, after) {
    if (!codes.length) { why.hidden = true; return; }
    why.textContent = codes.map(function (c) { return (WHY[c] || WHY.net)(after); }).join(" / ");
    why.hidden = false;
  }
  /** 送る前に見る (サーバーと同じ線。悪口・繰り返し・回数はサーバーだけ) */
  function precheck(s) {
    var out = [], n = Array.from(s.trim()).length;
    if (!n || n > MAX || (s.match(/\n/g) || []).length > LINES) out.push("long");
    if ((s.match(URL_RE) || []).length > 1 || /\b(?!https?:)[a-z][a-z0-9+.-]*:\/\//i.test(s)) out.push("url");
    return out;
  }
  function paintCount() {
    var n = Array.from(ta.value).length;
    cnt.textContent = n + " / " + MAX;
    cnt.classList.toggle("over", n > MAX);
    send.disabled = sending || !ta.value.trim();
  }
  ta.addEventListener("input", function () { why.hidden = true; paintCount(); });
  function openReply(topId) {
    var li = document.getElementById("c-" + topId);
    var c = all.filter(function (x) { return x.id === topId; })[0];
    if (!li || !c) return;
    replyTo = topId;
    toName.textContent = c.state === "gone" ? t("消されたコメントへの返信", "Replying to a deleted comment") : t(c.author + " さんへの返信", "Replying to " + c.author);
    to.hidden = false;
    li.appendChild(form);
    ta.focus();
  }
  function closeReply() { replyTo = null; to.hidden = true; formHome.appendChild(form); }
  toCancel.addEventListener("click", closeReply);
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (sending) return;
    var codes = precheck(ta.value);
    if (codes.length) { showWhy(codes); return; }
    if (!me) { askNick(function () { form.requestSubmit ? form.requestSubmit() : send.click(); }); return; }
    sending = true; paintCount(); send.textContent = t("送っている…", "Posting…");
    var body = { nick: me.id, code: me.code, id: id, body: ta.value.trim() };
    if (replyTo) body.parent = replyTo;
    post("/post/comment", body).then(function (j) {
      sending = false; send.textContent = t("コメントする", "Post comment");
      if (j.comment) {
        all = all.filter(function (c) { return c.id !== j.comment.id; }).concat([j.comment]);
        ta.value = ""; showWhy([]);
        var cid = j.comment.id;
        closeReply(); draw(); paintCount();
        var li = document.getElementById("c-" + cid);
        if (li) { li.classList.add("fresh"); li.scrollIntoView({ block: "nearest" }); }
        return;
      }
      showWhy(j.error === "why" && Array.isArray(j.why) && j.why.length ? j.why : [j.error || "net"], j.retryAfter);
      paintCount();
    });
  });

  /* ---------- 名前の窓 (P-03・P-72。字と決まりは DailyNick.vue と同じ、D-51・D-51a) ---------- */
  var WIDTH = 20;
  var width = function (s) { return Array.from(s).reduce(function (n, c) { var p = c.codePointAt(0); return n + (p <= 0xff || (p >= 0xff61 && p <= 0xff9f) ? 1 : 2); }, 0); };
  var NWHY = {
    empty: t("名前を入れる", "Enter a name"),
    long: t("全角 10 字 (半角 20 字) まで", "Up to 20 characters (10 for Japanese/CJK)"),
    url: t("URL は使えない", "URLs aren't allowed"),
    reserved: t("運営に見える名前は使えない", "This name looks official"),
    bad: t("使えない言葉が入っている", "This name has a banned word"),
    taken: t("もう使われている名前。別の名前にする", "That name is taken. Pick another"),
    wrong: t("この名前は使えない。別の名前にする", "This name can't be used. Pick another"),
    busy: t("名前を作りすぎた。1 時間待ってから決める", "Too many names made. Wait an hour and try again"),
    net: t("サーバーにつながらない。少し待ってもう一度押す", "Couldn't reach the server. Try again in a moment"),
  };
  function askNick(then) {
    var bg = el("div", "ugc-nick-bg"), win = el("div", "ugc-nick");
    win.setAttribute("role", "dialog"); win.setAttribute("aria-modal", "true"); win.setAttribute("aria-label", t("ニックネーム", "Nickname"));
    var x = el("button", "ugc-nick-x", "×"); x.type = "button"; x.setAttribute("aria-label", t("閉じる", "Close"));
    var h = el("p", "ugc-nick-h", t("ニックネーム", "Nickname"));
    var p = el("p", null, t("順位に載る名前を決める。このブラウザでずっと同じ名前で遊べて、同じ名前の人は出ない。", "Choose the name shown on the rankings. It stays yours in this browser and no one else can take it."));
    var p2 = el("p", "ugc-nick-sub", t("デイリーと記事のコメントで同じ名前を使う。", "The same name is used for the Daily Challenge and post comments."));
    var inp = el("input"); inp.type = "text"; inp.maxLength = WIDTH + 4; inp.spellcheck = false; inp.autocomplete = "off"; inp.placeholder = t("ニックネーム", "Nickname"); inp.setAttribute("aria-label", t("ニックネーム", "Nickname"));
    var err = el("p", "ugc-nick-why"); err.hidden = true;
    var ok = el("button", "ugc-nick-ok", t("この名前にする", "Use this name")); ok.type = "button";
    var foot = el("div", "ugc-nick-foot"); foot.appendChild(ok);
    [x, h, p, p2, inp, err, foot].forEach(function (n) { win.appendChild(n); });
    bg.appendChild(win); document.body.appendChild(bg);
    var back = document.activeElement;
    inp.focus();
    var close = function () { document.removeEventListener("keydown", onKey); bg.remove(); if (back && back.focus) back.focus(); };
    var onKey = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    bg.addEventListener("mousedown", function (e) { if (e.target === bg) close(); });
    x.addEventListener("click", close);
    inp.addEventListener("input", function () { err.hidden = true; });
    var busy = false;
    var decide = function () {
      if (busy) return;
      var name = inp.value.trim();
      var fail = function (c) { err.textContent = NWHY[c] || NWHY.net; err.hidden = false; };
      if (!name) return fail("empty");
      if (width(name) > WIDTH) return fail("long");
      busy = true; ok.disabled = true;
      post("/daily/nick", { name: name }).then(function (r) {
        busy = false; ok.disabled = false;
        if (!r || r.error || typeof r.id !== "string") return fail(r && r.error);
        var d = load(NICK, null); if (!d || typeof d !== "object") d = { tries: {}, box: [] };
        d.nick = r; store(NICK, d);
        me = nick() || r;
        close(); paintWho(); draw();
        if (then) then();
      });
    };
    ok.addEventListener("click", decide);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); decide(); } });
  }

  all = fromHtml();
  draw(); paintWho(); paintCount();
  if (api && id) {
    fetch(api + "/post/comments?id=" + encodeURIComponent(id), { credentials: "omit" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && Array.isArray(j.comments)) { all = j.comments; draw(); } })
      .catch(function () { /* 読めなければ Worker の並びのまま */ });
  }
})();
