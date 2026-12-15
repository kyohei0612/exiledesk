// deploy-signal.mjs — 返事の合図だけの別サイト (server/signal、U-36・R-20・G-59) を置く。`pnpm deploy:signal`
// 置く前に server/signal/public が reply.txt と _headers (と止めるスイッチの maint.txt、Y-116・全体アナウンスの announce.json、Y-118) だけで、reply.txt が「返事 <頭 8 字,…>」の 1 行 (か空) かを見る。頭は英数 8 字 (要望の id と、クラフト箱の投稿の id = D-20d)。
// 違えば置かずに止める (本番のサイトの物が混ざらない)。--dry-run は形と下の変わりを見て、wrangler も --dry-run で回す (本番に置かない)。
// 止めるスイッチ・全体アナウンスを本番の今の中身から変える置き直し (12-15 総点検 1215-E-6・1215-F-2): maint.txt・announce.json が本番 (signal.exiledesk.com) の今の中身と違う時は、
//   管理画面でオーナーが押した時 (名乗り switch / announce と合言葉、Y-113 ⑤⑦。scripts/_marks.mjs の adminSignal) か、オーナーの言葉入りの印 exiledesk-d1-ok (Y-96) がある時だけ置く。
//   本番が読めない時は変わるか分からないので同じに止める。reply.txt だけの置き直し (R-20 の返事の合図) は今までどおり印なし。
//   出しの最中 (出しの印がある間) は置かない (R-08b。reply-put.mjs・管理画面と同じ)。
//   --live-from <置き場> = 本番の代わりにその置き場の maint.txt・announce.json と比べる (確かめ用。--dry-run の時だけ受ける = 本番に置く回しでは使えない)
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { adminSignal, markWhy } from "./_marks.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "server", "signal", "public");
const argv = process.argv.slice(2);
const dry = argv.includes("--dry-run");
const stop = (s) => { console.error(`止めました: ${s}`); process.exit(1); };
const files = readdirSync(dir).sort();
const want = ["_headers", "reply.txt"];
const allow = [...want, "maint.txt", "announce.json"]; // maint.txt = 止めるスイッチ (Y-116・D-104)、announce.json = 全体アナウンス (Y-118)。どちらも無くてよい
if (!want.every((f) => files.includes(f)) || files.some((f) => !allow.includes(f))) stop(`server/signal/public は ${want.join(" と ")} (と maint.txt・announce.json) だけ (今は ${files.join(", ")})`);
if (files.includes("announce.json")) {
  // {} (下げている) か { id: 英数 8 字, ja, en, at } だけ。文は日本語 400 字・英語 1000 字まで (Y-118、announce.mjs と同じ)
  let a = null;
  try { a = JSON.parse(readFileSync(join(dir, "announce.json"), "utf8")); } catch { /* 下で止める */ }
  const keys = a && typeof a === "object" && !Array.isArray(a) ? Object.keys(a).sort().join(",") : null;
  const ok = keys === "" || (keys === "at,en,id,ja" && /^[0-9a-z]{8}$/.test(a.id) && typeof a.ja === "string" && typeof a.en === "string"
    && a.ja.trim() && a.en.trim() && a.ja.length <= 400 && a.en.length <= 1000 && (a.at === null || typeof a.at === "string"));
  if (!ok) stop("announce.json は {} か { id (英数 8 字), ja, en, at } だけ (Y-118)");
}
if (files.includes("maint.txt")) {
  // 1 行目「メンテ 0|1」、続けて「止める <シミュ,エミュ>」「札 <英数の id,…>」「再開 <HH:MM>」を 1 行ずつまで (Y-116)
  const m = readFileSync(join(dir, "maint.txt"), "utf8").trim().split(/\r?\n/).map((l) => l.trim());
  const rest = m.slice(1);
  const ok = /^メンテ\s*[01]$/.test(m[0] ?? "") && rest.length <= 3
    && rest.every((l) => /^止める\s+(シミュ|エミュ)(,(シミュ|エミュ))?$/.test(l) || /^札\s+[a-z0-9]{2,60}(,[a-z0-9]{2,60})*$/.test(l) || /^再開\s+([01]\d|2[0-3]):[0-5]\d$/.test(l))
    && new Set(rest.map((l) => l.split(/\s/)[0])).size === rest.length;
  if (!ok) stop("maint.txt は 1 行目「メンテ 0|1」、続けて「止める シミュ,エミュ」「札 <id,…>」「再開 18:00」を 1 行ずつまで (Y-116)");
}
const lines = readFileSync(join(dir, "reply.txt"), "utf8").trim().split(/\r?\n/).filter(Boolean);
if (lines.length > 1 || (lines[0] && !/^返事\s+[0-9a-z]{8}(,[0-9a-z]{8})*$/i.test(lines[0].trim()))) stop("reply.txt は 1 行「返事 <要望・投稿の id の頭 8 字 (英数) をカンマで>」(合図なしは空)");

const liveAt = argv.indexOf("--live-from");
const liveDir = liveAt >= 0 ? argv[liveAt + 1] : null;
if (liveAt >= 0 && (!dry || !liveDir)) stop("--live-from <置き場> は確かめ用。--dry-run と一緒の時だけ");
// 出しの最中は置かない (R-08b)
if (!dry && existsSync(join(homedir(), ".claude", "exiledesk-release-ok"))) stop("出しの最中 (出しの印がある) なので合図のサイトは置かない。出しの後にやり直す (R-08b)");

// 止めるスイッチ・全体アナウンスが本番の今の中身から変わるか (1215-E-6・1215-F-2)。比べは形をそろえてから: maint.txt は行の並び、announce.json は中身 (無い = {})
const LIVE = "https://signal.exiledesk.com";
const shape = {
  "maint.txt": (t) => String(t ?? "").replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean).join("\n"),
  "announce.json": (t) => { const j = JSON.parse(String(t ?? "").trim() || "{}"); return JSON.stringify(Object.fromEntries(Object.entries(j).sort(([a], [b]) => (a < b ? -1 : 1)))); },
};
async function liveText(name) {
  if (liveDir) return existsSync(join(liveDir, name)) ? readFileSync(join(liveDir, name), "utf8") : null;
  const r = await fetch(`${LIVE}/${name}?t=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${r.status}`);
  return r.text();
}
const moved = [];
for (const name of Object.keys(shape)) {
  const local = files.includes(name) ? readFileSync(join(dir, name), "utf8") : null;
  try { if (shape[name](local) !== shape[name](await liveText(name))) moved.push(`${name} が本番の今の中身と違う`); }
  catch (e) { moved.push(`${name} を本番と比べられない (${String(e?.message ?? e).slice(0, 60)})`); }
}
if (moved.length) {
  const who = adminSignal();
  const mark = who ? null : markWhy("d1");
  if (!who && mark) stop(`${moved.join("・")}。止めるスイッチ (Y-116)・全体アナウンス (Y-118) を変える置き直しは、オーナーが管理画面で押した時だけ (Y-113 ⑤⑦)。AI は書いて置かない (Y-114)。手で置くならオーナーの言葉の後にブラックが置く印が要る (Y-96) — ${mark}`);
  console.log(`止めるスイッチ・全体アナウンスの置き直し: ${moved.join("・")} (${who ? `管理画面の名乗り ${who}` : "印 exiledesk-d1-ok"})`);
}
const args = ["--dir", join(root, "server", "live"), "exec", "wrangler", "deploy", "-c", join(root, "server", "signal", "wrangler.jsonc"), ...(dry ? ["--dry-run"] : [])];
const r = spawnSync("pnpm", args, { stdio: "inherit", shell: process.platform === "win32" });
process.exit(r.status ?? 1);
