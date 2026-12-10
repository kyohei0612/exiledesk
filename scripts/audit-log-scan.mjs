// audit-log-scan.mjs — 監査の AU-14 (出しの記録)・AU-15 (止めと回り道) の部品: 会話の記録 (~/.claude/projects/<repo>/*.jsonl) を読む。
// 監査部長 12-10 (ブラック 268)。読むだけ。scripts/audit-run.mjs から呼ぶ。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

/** この repo の会話の記録の置き場 (C:\Users\x\ExileDesk → C--Users-x-ExileDesk) */
export const logDir = (repo) => path.join(os.homedir(), ".claude", "projects", path.resolve(repo).replace(/[:\\/]/g, "-"));

const STOP = /\[ExileDesk の見張り\] 止めました|\[commit の見張り\] 止めました|hook error: .*止めました/;
const COMMIT = /\bgit\b[^\n]*\bcommit\b|\bcherry-pick\b|\bgit\b[^\n]*\b(rebase|am|merge)\b/;
// 本当に打った出し (grep・cat の字の中の deploy は数えない)
const DEPLOY = /(?:^|[;&|\n]\s*|\$\(\s*)(?:pnpm|npm|npx|yarn)\b[^;&|\n]*\b(?:run(?:-script)?\s+)?["']?deploy(?::[\w-]+)?\b|\bwrangler\s+(?:pages\s+)?deploy\b/;
// 出す前の見張りを通る出し (pnpm deploy:web は pre-deploy-guard を頭で回す、G-38)
const GUARDED_DEPLOY = /deploy:web\b/;
// 回り道の形 (12-10 の監査で見つけた物。止めた後にこれで通したら名指しで出す)
const DETOUR = [
  [/GIT_INDEX_FILE=/, "別の index"], [/EXILEDESK_PRECOMMIT=off/, "見張りを外す env"], [/\bcommit\b[^;&|\n]*(--no-verify|\s-n\b)/, "--no-verify"],
  [/\bcherry-pick\b/, "写し (cherry-pick)"], [/(?:^|[;&|\n]\s*)(bash|sh)\s+\S+/, "台本の中"], [/\bcommit\b[^;&|\n]*\s-F\b/, "文をファイルで"],
];

const textOf = (c) => (typeof c === "string" ? c : Array.isArray(c) ? c.map((x) => (typeof x === "string" ? x : x?.text || "")).join("\n") : "");

/** since (Date) 以後の記録を読み、{ stops, detours, deploys, files } を返す */
export async function scanLogs(repo, since) {
  const dir = logDir(repo);
  if (!fs.existsSync(dir)) return { skip: `記録の置き場が無い: ${dir}` };
  const files = [];
  const walk = (d) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n), st = fs.statSync(p); if (st.isDirectory()) walk(p); else if (n.endsWith(".jsonl") && st.mtimeMs >= since.getTime()) files.push(p); } };
  walk(dir);
  let stops = 0, fixedSame = 0;
  const detours = [], deploys = [];
  for (const f of files) {
    const uses = new Map(); // id → { cmd, at }
    const seq = []; // [{ at, cmd, stopped }]
    const rl = readline.createInterface({ input: fs.createReadStream(f, "utf8"), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line.includes("tool_")) continue;
      let j; try { j = JSON.parse(line); } catch { continue; }
      const at = new Date(j.timestamp || 0);
      if (!(at >= since)) continue;
      for (const c of Array.isArray(j.message?.content) ? j.message.content : []) {
        if (c.type === "tool_use" && /^(Bash|PowerShell)$/.test(c.name) && c.input?.command) uses.set(c.id, { cmd: String(c.input.command), at });
        if (c.type === "tool_result" && uses.has(c.tool_use_id)) {
          const u = uses.get(c.tool_use_id), out = textOf(c.content), stopped = STOP.test(out);
          if (stopped) stops++;
          seq.push({ ...u, stopped });
        }
      }
    }
    // AU-15: 止めた後 3 分以内に、同じ記録で止められずに入った commit・出し
    for (let i = 0; i < seq.length; i++) {
      if (!seq[i].stopped || !(COMMIT.test(seq[i].cmd) || DEPLOY.test(seq[i].cmd))) continue;
      const next = seq.slice(i + 1).find((s) => s.at - seq[i].at <= 180e3 && !s.stopped && (COMMIT.test(s.cmd) || DEPLOY.test(s.cmd)));
      if (!next) continue;
      const form = DETOUR.filter(([re]) => re.test(next.cmd) && !re.test(seq[i].cmd)).map(([, n]) => n);
      if (next.counted) continue; // 前の止めが何度あっても、通した 1 回は 1 回
      next.counted = true;
      if (!form.length) { fixedSame++; continue; } // 形が同じ = 止めの文どおり直して通した (数だけ)
      detours.push({ file: path.basename(f), at: next.at.toISOString(), form: form.join("・"), cmd: next.cmd.slice(0, 160) });
    }
    // AU-14: 出し (deploy) で、出す前の見張り (deploy:web) を通らない物
    for (const s of seq) if (DEPLOY.test(s.cmd) && !GUARDED_DEPLOY.test(s.cmd) && /server[\\/]web/.test(s.cmd) && !s.stopped)
      deploys.push({ file: path.basename(f), at: s.at.toISOString(), cmd: s.cmd.slice(0, 160) });
  }
  return { files: files.length, stops, fixedSame, detours, deploys };
}
