// G-59 要望の返事は強制で届ける (11-24 オーナー「返事は強制で固定にしよう」、11-25「返事だけの道おｋ」)
// `kv key put "fbr:<id>"` (返事を置く、R-20) は、合図 = server/signal/public/reply.txt の 1 行目 (返事だけの道、U-36) にその id (頭 8 字) が無ければ止める
// 12-15 総点検 1215-A2-18・1215-A2-24: 区切りごとに語で読む (読みの土台 cmd-read.cjs)。fbr: の id が字で読めない put (fbr:$id)・中の読めない kv bulk put は止める。
//   手元の KV (--local) と、字を探す・出すだけの区切り (grep・echo)・git の文は見ない
const fs = require("fs");
const path = require("path");
const cr = require(path.join(__dirname, "cmd-read.cjs"));

const SEP = String.raw`["'\s,]+`;
function replyBlock(raw, repo, o = {}) {
  const ids = [];
  let unread = "";
  const one = (s, dirs) => {
    if (new RegExp(`(^|${SEP})--local\\b`).test(s)) return;
    for (const m of s.matchAll(new RegExp(`\\bkv(?::key|${SEP}key)${SEP}put${SEP}("[^"]*"|'[^']*'|\\S+)`, "g"))) {
      if (!/^["']?fbr:/i.test(m[1])) continue;
      const id = /fbr:([0-9a-f]{8})/i.exec(m[1]);
      if (id) ids.push(id[1].toLowerCase()); else unread = unread || `kv key put ${m[1].slice(0, 30)} (id が字で読めない)`;
    }
    // kv bulk put <file>: 中の鍵を読む (読めなければ止める)
    for (const m of s.matchAll(new RegExp(`\\bkv(?::bulk|${SEP}bulk)${SEP}put${SEP}("[^"]*"|'[^']*'|\\S+)`, "g"))) {
      const file = m[1].replace(/^["']|["']$/g, "");
      let keys = null;
      for (const d of dirs) { try { const j = JSON.parse(fs.readFileSync(cr.resolveAt(d, file), "utf8")); if (Array.isArray(j)) { keys = j.map((x) => String((x && x.key) || "")); break; } } catch {} }
      if (!keys) { unread = unread || `kv bulk put ${file.slice(0, 40)} (中が読めない)`; continue; }
      for (const k of keys) { const id = /^fbr:([0-9a-f]{8})/i.exec(k); if (id) ids.push(id[1].toLowerCase()); else if (/^fbr:/i.test(k)) unread = unread || `kv bulk put の鍵 ${k.slice(0, 30)}`; }
    }
  };
  cr.walk(String(raw), { cwd: o.cwd, ps: !!o.ps }, (info) => { if (!info.data) one(cr.render([{ seg: info.seg }], "plain"), info.dirs); return null; });
  const tail = "置いた後は pnpm deploy:signal で合図のサイトだけを置く (本番の置き直し・出しの印は要らない)";
  if (unread) return `要望の返事は強制で届ける (G-59・R-20・U-36): ${unread}。合図 (reply.txt) の id と照らせないので、鍵を fbr:<id> の字で書く (ふだんは台本 node scripts/reply-put.mjs)。${tail}`;
  if (!ids.length) return null;
  let line = "";
  try {
    line = fs.readFileSync(path.join(repo, "server", "signal", "public", "reply.txt"), "utf8").split(/\r?\n/)[0] || "";
  } catch {}
  const miss = ids.filter((id) => !line.toLowerCase().includes(id));
  if (!miss.length) return null;
  return `要望の返事は強制で届ける (G-59・R-20・U-36): 先に本線の server/signal/public/reply.txt の「返事 …」に ${miss.join(",")} を足して (1 週間を過ぎた id は消す) commit し、それから返事を置く。${tail}`;
}

module.exports = { replyBlock };
