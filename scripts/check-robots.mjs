#!/usr/bin/env node
/**
 * check-robots.mjs — 「巡回だけの Bot (SemrushBot) は robots.txt で止める」(system Y-83) の見張り (1215-D-14 ⑤)。
 * 本番に出る robots.txt (public/robots.txt、vite が dist-web の根へ写す) に、止める Bot の組 (User-agent: <Bot> の下に Disallow: /) が在るかを見る。
 *   node scripts/check-robots.mjs [--root <dir>]   … 無ければ「[robots]」の行を出して終わりの値 1
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TAG = "[robots]";
/** 止める Bot (Y-83)。足す時は紙の行と一緒に */
const BLOCKED = ["SemrushBot"];
const ri = process.argv.indexOf("--root");
const root = resolve(ri >= 0 ? process.argv[ri + 1] : join(dirname(fileURLToPath(import.meta.url)), ".."));
const FILE = join(root, "public", "robots.txt");

/** robots.txt の組: [{ agents: [小文字], rules: [[種類, 値]] }] (続けて並ぶ User-agent は同じ組) */
export function groupsOf(text) {
  const groups = [];
  let g = null, inAgents = false;
  for (const raw of text.split(/\r?\n/)) {
    const m = /^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/.exec(raw.replace(/#.*$/, ""));
    if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2];
    if (k === "user-agent") { if (!inAgents) { g = { agents: [], rules: [] }; groups.push(g); } g.agents.push(v.toLowerCase()); inAgents = true; }
    else if (k === "allow" || k === "disallow") { inAgents = false; if (g) g.rules.push([k, v]); }
    else inAgents = false;
  }
  return groups;
}
/** その Bot を丸ごと止めているか: Bot の名前の組に Disallow: / が在り、Allow が無い */
export const blocks = (groups, bot) => groups.some((g) => g.agents.includes(bot.toLowerCase()) && g.rules.some(([k, v]) => k === "disallow" && v === "/") && !g.rules.some(([k, v]) => k === "allow" && v));

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!existsSync(FILE)) { console.log(`${TAG} public/robots.txt が無い (${root})。Bot を止める行が本番に出ない (Y-83)`); process.exit(1); }
  const groups = groupsOf(readFileSync(FILE, "utf8"));
  const open = BLOCKED.filter((b) => !blocks(groups, b));
  for (const b of open) console.log(`${TAG} public/robots.txt に ${b} を止める組が無い (User-agent: ${b} の下に Disallow: /、Allow は書かない。Y-83)`);
  if (!open.length) console.log(`${TAG} ○ 止める Bot ${BLOCKED.join("・")}`);
  process.exit(open.length ? 1 : 0);
}
