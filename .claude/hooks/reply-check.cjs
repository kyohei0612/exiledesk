// G-59 要望の返事は強制で届ける (11-24 オーナー「返事は強制で固定にしよう」、11-25「返事だけの道おｋ」)
// `kv key put "fbr:<id>"` (返事を置く、R-20) は、合図 = server/signal/public/reply.txt の 1 行目 (返事だけの道、U-36) にその id (頭 8 字) が無ければ止める
const fs = require("fs");
const path = require("path");

function replyBlock(raw, repo) {
  const cmd = String(raw)
    .replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "")
    .replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "");
  const ids = [];
  for (const s of cmd.split(/[;&|\n]+/)) {
    if (!/\bkv\s+key\s+put\b/.test(s)) continue;
    const m = s.match(/["']?fbr:([0-9a-f]{8})/i);
    if (m) ids.push(m[1].toLowerCase());
  }
  if (!ids.length) return null;
  let line = "";
  try {
    line = fs.readFileSync(path.join(repo, "server", "signal", "public", "reply.txt"), "utf8").split(/\r?\n/)[0] || "";
  } catch {}
  const miss = ids.filter((id) => !line.toLowerCase().includes(id));
  if (!miss.length) return null;
  return `要望の返事は強制で届ける (G-59・R-20・U-36): 先に本線の server/signal/public/reply.txt の「返事 …」に ${miss.join(",")} を足して (1 週間を過ぎた id は消す) commit し、それから返事を置く。置いた後は pnpm deploy:signal で合図のサイトだけを置く (本番の置き直し・出しの印は要らない)`;
}

module.exports = { replyBlock };
