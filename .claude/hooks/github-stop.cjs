// G-63 GitHub を通さない間 (印 ~/.claude/exiledesk-github-stop がある間) は、GitHub へ行く git・gh を止める
// オーナー 11-29「ちょっと合図があるまでギットハブ経由しないようにしないといけない」「1440 は残して、その形で進めて」
// 止める物: git push (手元のパス・「.」へは通す)・git fetch・git pull・git remote update・gh (auth status 以外)
// 最新版の置き場は本線の手元の main (C:\Users\kyohei\ExileDesk)。合図が出たらブラックが印を消す
const fs = require("fs");
const os = require("os");
const path = require("path");

const MARK = path.join(os.homedir(), ".claude", "exiledesk-github-stop");

function githubBlock(raw) {
  if (!fs.existsSync(MARK)) return null;
  const cmd = String(raw)
    .replace(/<<-?\s*["']?(\w+)["']?[^\n]*\n[\s\S]*?\n\1(?=\s|$)/g, "")
    .replace(/(?:-m|--message)\s*("(?:[^"\\]|\\.)*"|'[^']*')/g, "");
  const GIT = String.raw`\bgit(?:\s+-[Cc]\s+(?:"[^"]*"|'[^']*'|\S+))*\s+`;
  for (const s of cmd.split(/[;&|\n]+/)) {
    const push = s.match(new RegExp(GIT + String.raw`push\b(.*)$`));
    if (push) {
      // 行き先が手元のパス (「.」・C:/・/c/・../ など) なら通す
      const dest = push[1].split(/\s+/).filter((w) => w && !w.startsWith("-"))[0] || "origin";
      if (!/^(\.|\.\.?[\\/]|[A-Za-z]:[\\/]|\/)/.test(dest)) return why("git push");
      continue;
    }
    if (new RegExp(GIT + String.raw`(fetch|pull|remote\s+update)\b`).test(s)) return why("git fetch / pull");
    // gh はコマンドの頭の物だけ (文の中の「gh」で止めない)
    if (/^\s*(?:\(|\{|\$\(|&\s*)?(?:\S+\.exe\s+)?gh(?:\.exe)?\s+(?!auth\s+status\b)[a-z]/.test(s)) return why("gh");
  }
  return null;
}

function why(what) {
  return `GitHub を通さない間は ${what} をしない (G-63、オーナー 11-29「合図があるまでギットハブ経由しないように」)。` +
    `最新版は本線の手元の main (C:\\Users\\kyohei\\ExileDesk)。作業場の物は commit して、` +
    `本線に書きかけが無いのを見てから git -C C:/Users/kyohei/ExileDesk merge --ff-only <作業場の枝> で入れる (早送りできなければ作業場で git rebase main してから)。` +
    `新しい作業は本線の main から始める。合図はブラックが印 ~/.claude/exiledesk-github-stop を消して出す`;
}

module.exports = { githubBlock };
