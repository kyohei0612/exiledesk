// admin-guard.cjs — Y-114 (12-06 ブラック 264、オーナー「お勧め機能とか一旦全部実装しておｋ」): AI は管理画面 (この PC だけ、127.0.0.1:1470) の書く口を叩かない。
// 管理画面の書き込みはオーナーが画面で押した時だけ印なしで通る (Y-113、scripts/_marks.mjs の adminWrite)。AI がその例外を名乗る・合言葉を読む・書く口へ送るのを止める。
// 同じ PC の AI は抜け道を作れるので、これは「うっかり」の守り (強い守りではない)。読む (GET の /api/…) は通す。
// 12-15 総点検 1215-F-6・1215-F-7・1215-B-20: 区切りごとに語で読む (読みの土台 cmd-read.cjs)。前は字の式で、-d'…'・-sXPOST・割った口の字・'method':'POST' が通り、-f・-D・grep で名前を探すだけが止まっていた
//   ① 合言葉のファイル (~/.claude/exiledesk-admin-nonce) を道として指す語 (glob・向け先も) は、読むだけの道具でも止める
//   ② 名乗りの変数 (EXILEDESK_ADMIN_WRITE / NONCE) と合言葉の名前は、字を探す・出すだけの区切り (grep・git log -S・echo) と git の文の外にあれば止める
//   ③ 口 (:1470) は、読むだけと分かる形 (curl・wget・Invoke-WebRequest の GET で /api/… の道) だけ通す。画面の HTML には合言葉が入っているので /api/ の外は読まない
"use strict";
const path = require("path");
const cr = require(path.join(__dirname, "cmd-read.cjs"));
const rr = require(path.join(__dirname, "release-read.cjs"));
const pw = require(path.join(__dirname, "prod-write.cjs"));

const WHY = "管理画面の書き込み (Y-113) はオーナーが画面で押した時だけ。AI は例外を名乗らない・合言葉を読まない・書く口 (:1470 への POST など) を叩かない・/api/ の外 (合言葉の入った画面) を読まない (Y-114)。読むのは GET の /api/… だけ (立っているかを見るだけなら curl -s http://127.0.0.1:1470/api/ping か netstat -ano | findstr :1470、1215-R2-8)。書くなら今の印 (Y-96) で台本を回す";
const NAME = /EXILEDESK_ADMIN_(?:WRITE|NONCE)|exiledesk-admin-nonce/i;
const HOSTS = String.raw`(?:localhost|(?:0x[\da-f]+|\d+)(?:\.(?:0x[\da-f]+|\d+)){0,3}|\[[\da-f:.]+\])`;
const HOST = new RegExp(String.raw`(?:\/\/[^\/\s"'\x60]*|(?<![\w.])${HOSTS}):1470(?!\d)`, "i");
const URL_TOK = new RegExp(String.raw`^(?:[a-z]+:)?\/\/[^\/]*:1470(?!\d)|^${HOSTS}:1470(?!\d)`, "i");
const LIST = /^(ls|dir|find|stat|du|test|get-childitem|gci)$/; // 名前を並べるだけの道具は glob が合言葉のファイルに当たっても中を読まない

/** 止める文か null。cmd = Bash / PowerShell のコマンドの字 (変数を開いた物・ほどいた形)、o = { cwd, ps } */
function adminBlock(cmd, o = {}) {
  const s = String(cmd || ""), tight = s.replace(/["'`+\s^\\]+/g, "");
  // 名前・口・~/.claude の glob のどれも無ければ見ない
  if (!/EXILEDESK_ADMIN|admin-n|1470/i.test(tight) && !(/\.claude/i.test(s) && /[*?]/.test(s))) return null;
  return cr.walk(s, { cwd: o.cwd, ps: !!o.ps }, (info) => {
    if (info.all.some((w) => !w.msg && (!/[*?]/.test(w.t) || !LIST.test(info.name)) && pw.nonceWord(w.t, info.dirs))) return WHY;
    if (info.data) return null;
    const toks = rr.toksOf(info), text = toks.join(" ");
    if (NAME.test(text)) return WHY;
    if (!HOST.test(text)) return null;
    if (/^(start|explorer|open|xdg-open)$/.test(cr.baseName(info.words[0] ? info.words[0].t : ""))) return null; // オーナーに画面を開くだけ
    const w = rr.httpWrite(toks);
    if (w === true || (w === null && rr.CODE_HTTP_WRITE.test(text))) return WHY;
    return toks.filter((t) => URL_TOK.test(t)).every((t) => /:1470\/api\//i.test(t)) ? null : WHY;
  });
}

module.exports = { adminBlock };
