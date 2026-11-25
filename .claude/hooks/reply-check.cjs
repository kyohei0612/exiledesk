// G-59 要望の返事は強制で届ける (11-24 オーナー「返事は強制で固定にしよう」、11-25「返事だけの道おｋ」)
// `kv key put "fbr:<id>"` (返事を置く、R-20) は、合図にその id (頭 8 字) が無ければ止める。合図は
//   スイッチ replySignal が本番 (release-flags.ts の RELEASED) に入った後 = server/signal/public/reply.txt の 1 行目 (返事だけの道、U-36)
//   入る前 = public/force.txt の 2 行目 (前の道)
const fs = require("fs");
const path = require("path");

function signalReleased(repo) {
  try {
    const s = fs.readFileSync(path.join(repo, "src", "web", "release-flags.ts"), "utf8");
    const m = s.match(/const RELEASED[^=]*=\s*new Set<[^>]*>\(\[([\s\S]*?)\]\)/);
    return !!m && /["']replySignal["']/.test(m[1].replace(/\/\/[^\n]*/g, ""));
  } catch { return false; }
}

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
  const neu = signalReleased(repo);
  let line = "";
  try {
    line = neu
      ? fs.readFileSync(path.join(repo, "server", "signal", "public", "reply.txt"), "utf8").split(/\r?\n/)[0] || ""
      : fs.readFileSync(path.join(repo, "public", "force.txt"), "utf8").split(/\r?\n/)[1] || "";
  } catch {}
  const miss = ids.filter((id) => !line.toLowerCase().includes(id));
  if (!miss.length) return null;
  return neu
    ? `要望の返事は強制で届ける (G-59・R-20・U-36): 先に本線の server/signal/public/reply.txt の「返事 …」に ${miss.join(",")} を足して (1 週間を過ぎた id は消す) commit し、それから返事を置く。置いた後は pnpm deploy:signal で合図のサイトだけを置く (本番の置き直し・出しの印は要らない)`
    : `要望の返事は強制で届ける (G-59・R-20・U-36): 先に本線の public/force.txt の 2 行目「返事 …」に ${miss.join(",")} を足して (1 週間を過ぎた id は消す) commit し、それから返事を置く。置いた後は最終チェック長が本番を同じ中身で置き直す (出しの印が要る。返事だけの時はオーナーの「置いて」が「出して」を兼ねる、画面のコードを出す時は「出して」)。返事だけの道 (reply.txt・deploy:signal) はスイッチ replySignal が本番に入ってから`;
}

module.exports = { replyBlock };
