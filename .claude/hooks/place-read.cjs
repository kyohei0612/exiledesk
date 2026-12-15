// 今の場所の読み (cd・pushd / popd の追い方)。cmd-read.cjs の walk が区切りごとに呼ぶ部品 (動かす物は無い。読むだけ)。
// 場所は「言い切れる時だけ」読む (1215-R5-2・1215-R5-3): 字の道の cd だけ追い、読めない物の後は null (= 使う側は相対の道を解けない物として止める・聞く側に倒す)。
//   - cd の先は実の道 (junction・8.3 の短い名を解いた物)。-- の後ろの語が先。知らない旗・`-`・+N・glob・{a,b} の入る先は読めない
//   - pushd は前の場所を積み、popd は積んだ場所へ戻る (積みが無ければ読めない)
//   - 中が読めないまま場所を変えうる物 (eval・source / . ・trap・alias・名前が変数や $( ) のコマンド) の後と、
//     コマンドの字に CDPATH・autocd など cd の読み方を変える物・cd の入る関数の定義が在る時は、その先ずっと読めない
//   - 動かないかもしれない cd (&& ・|| の後・if / for / { } の中・先の置き場が無い) は、前の場所も候補に残す。
//     && でつないだ先は cd が動いた時だけ回るので候補にせず、鎖が切れた所 (; ・改行・|| など) から候補に戻す
//   info.moves = 許可の窓が「今の場所を言い切れない」と見る印 (pushd / popd・旗つきの cd・変数の入る先・上の読めない物)
//   tracker(h, dirs0, ps, lost) … h = cmd-read の { resolveAt, longName, homeDir, oddHead }。sep(字)・enter(info)・leave(info, 次の区切り) を walk が順に呼ぶ
const fs = require("fs");

const CD = /^(cd|chdir|set-location|sl|pushd|push-location)$/, PUSH = /^(pushd|push-location)$/, POP = /^(popd|pop-location)$/;
const LOSE = /^(eval|source|\.|trap|alias|enable|iex|invoke-expression|import-module|ipmo)$/;
const WORD = "cd|pushd|popd|chdir|set-location|sl|push-location|pop-location";
const ANY_CD = new RegExp(String.raw`(?<![\w.\/\\$-])(?:${WORD})(?![\w.\/\\-])`, "gi");
const FN_DEF = /(?:(?<![\w-])function\s+[\w-]+|(?<![\w-])[\w-]+\s*\(\s*\))\s*\{/;
const LOST_TEXT = /CDPATH|\bautocd\b|cdable_vars|expand_aliases|PROMPT_COMMAND|BASH_ENV/;
const OPEN = /^(if|for|while|until|case|select)$/, CLOSE = /^(fi|done|esac)$/, INNER = /^(then|do|else|elif|\{)$/;

/** コマンドの字に、場所の読みを全部あてにできなくする物が在るか (cd の読み方を変える設定・最初の関数の定義より後ろの cd) */
function lostText(text) {
  const s = String(text);
  if (LOST_TEXT.test(s)) return true;
  const fn = FN_DEF.exec(s);
  if (!fn) return false;
  let last = -1;
  for (const m of s.matchAll(ANY_CD)) last = m.index;
  return last > fn.index;
}

/** cd の語の読み: { a: 先の語 (無ければ null)・odd: 読めない (知らない旗・`-`・+N)・flag: 旗つき・many: 先が 2 つ以上 } */
function cdArg(info, ps) {
  const out = [];
  let dd = false, flag = false;
  for (const w of info.rest) {
    const x = w.t;
    if (!dd && /^-/.test(x)) {
      if (x === "--" && !ps) { dd = true; flag = true; continue; }
      if (ps ? !/^-(path|literalpath|lp|passthru)$/i.test(x) : !/^-[LPe@]+$/.test(x)) return { odd: true };
      flag = true; continue;
    }
    if (!dd && (/^\+\d*$/.test(x) || /^\/d$/i.test(x))) { if (x[0] === "+") return { odd: true }; flag = true; continue; }
    out.push(w);
  }
  return { a: out[0] || null, flag, many: out.length > 1 };
}

function tracker(h, dirs0, ps, lost0) {
  let cur = dirs0[0], alts = dirs0.slice(1), pend = [], lost = !!lost0, blk = 0, prev = "";
  const stack = [];
  let dstack = [];
  const uniq = (a) => [...new Set(a)];
  const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
  return {
    sep(s) {
      if (s === "(") stack.push([cur, alts, pend, lost, dstack.slice()]);
      else if (s === ")" && stack.length) [cur, alts, pend, lost, dstack] = stack.pop(); // かっこの中の cd は外へ出さない
      if (!/^(?:&&|\|&?)$/.test(s)) { alts = uniq([...alts, ...pend]); pend = []; } // 管の先は同じ鎖の中
      prev = s;
    },
    enter(info) {
      if (lost) { cur = null; alts = []; pend = []; info.moves = true; }
      info.dir = cur; info.dirs = uniq([cur, ...alts]);
    },
    leave(info, next) {
      const ws = info.words, w0 = ws[0] ? ws[0].t : "", n = info.name, hw = info.word;
      const cond = prev === "&&" || prev === "||" || blk > 0 || INNER.test(w0) || (!ps && OPEN.test(w0));
      for (const [k, w] of ws.entries()) {
        if (w.q) continue;
        if (w.t === "{" || (!ps && k === 0 && OPEN.test(w.t))) blk++;
        else if (w.t === "}" || (!ps && k === 0 && CLOSE.test(w.t))) blk = Math.max(0, blk - 1);
      }
      if (info.pipe.length === 1 && (CD.test(n) || POP.test(n))) { // 管の中の cd は外へ出さない
        const old = uniq([cur, ...alts]);
        let to = null;
        if (POP.test(n)) { info.moves = true; to = info.rest.length || !dstack.length ? null : dstack.pop(); }
        else {
          const r = cdArg(info, ps), push = PUSH.test(n), a = r.a;
          const open = !!a && (a.sub || /[$`*?[\]{}]|%\w+%/.test(a.t) || h.oddHead(a.t));
          if (r.odd || r.flag || push || open) info.moves = true;
          if (push) dstack.push(cur);
          if (r.odd || r.many || (a && (a.sub || /[*?[\]{}]/.test(a.t)))) to = null;
          else if (!a) to = push || ps ? null : h.homeDir();
          else to = h.resolveAt(cur, a.t);
          if (to) to = h.longName(to.replace(/^([A-Za-z]:)$/, "$1/")).replace(/^([A-Za-z]:)$/, "$1/"); // ドライブの根は C:/ の形で持つ (C: は「そのドライブの今の場所」と読まれる)
        }
        if (!cond && to && isDir(to)) alts = [];
        else if (next === "&&" && prev !== "||") { pend = uniq([...pend, ...old]); alts = []; }
        else alts = old;
        cur = to;
      }
      // 名前が変数・$( )・{a,b} のコマンド (PowerShell の $名前 = 値 と $名前 だけの文は除く)。'…' の中の $ は字
      const bare = hw ? String(hw.raw).replace(/'[^']*'/g, "") : "";
      const oddName = !!hw && (hw.sub || ((/[$`]/.test(bare) || (!hw.q && /[*?[\]{}]/.test(hw.t))) && !/^(?:[{}?%]|\[\[?)$/.test(hw.t) && !(ps && /^\$/.test(hw.t) && (!info.rest.length || /^(?:[-+*\/%.]|\?\?)?=$/.test(info.rest[0].t)))));
      if (LOSE.test(n) || oddName) { lost = true; info.moves = true; }
    },
  };
}

module.exports = { tracker, lostText };
