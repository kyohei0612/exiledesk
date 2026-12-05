// admin-guard.cjs — Y-114 (12-06 ブラック 264、オーナー「お勧め機能とか一旦全部実装しておｋ」): AI は管理画面 (この PC だけ、127.0.0.1:1470) の書く口を叩かない。
// 管理画面の書き込みはオーナーが画面で押した時だけ印なしで通る (Y-113、scripts/_marks.mjs の adminWrite)。AI がその例外を名乗る・合言葉を読む・書く口へ送るのを止める。
// 同じ PC の AI は抜け道を作れるので、これは「うっかり」の守り (強い守りではない)。読む (GET) は通す。
"use strict";

const WHY = "管理画面の書き込み (Y-113) はオーナーが画面で押した時だけ。AI は例外を名乗らない・合言葉を読まない・書く口 (:1470 への POST など) を叩かない (Y-114)。書くなら今の印 (Y-96) で台本を回す";

/** 止める文か null。cmd = Bash / PowerShell のコマンドの字 */
function adminBlock(cmd) {
  const s = String(cmd || "");
  if (/EXILEDESK_ADMIN_(WRITE|NONCE)|exiledesk-admin-nonce/.test(s)) return WHY;
  if (/(127\.0\.0\.1|localhost):1470\b/i.test(s)) {
    const write = /(-X\s*|--request\s+)(POST|PUT|PATCH|DELETE)\b|\s(-d|--data(-raw|-binary|-urlencode)?|-F|--form|--json)[\s=]|method\s*:\s*["'`](POST|PUT|PATCH|DELETE)|-Method\s+(Post|Put|Patch|Delete)\b|Invoke-RestMethod[^\n]*-Body\b/i;
    if (write.test(s)) return WHY;
  }
  return null;
}

module.exports = { adminBlock };
