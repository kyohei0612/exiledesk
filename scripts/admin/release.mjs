/**
 * admin/release.mjs — 出しの進み具合を読む (設計図 system.md Y-117、オーナー 12-06「そのファイル上げてる途中ってのも管理画面開いたら可視化したいけど」)。
 *   読むのは手元のファイルだけ (本番の取り物 0):
 *     最終チェック長の共有メモ <NOTES>/<ブラックの id>/progress/ の
 *       release-<版>.md (一番上の 今・詰まり・更新)・release-<版>-run.log (区切りごとに「HH:MM 中身」の 1 行)・release-<版>-deploy*.txt (deploy:web の出力、一番新しい物が今の回)
 *     出しの印 ~/.claude/exiledesk-release-ok の有無 (server.mjs が渡す)
 *   どの版かは、置き場の下の release-<数>.md のうち一番新しく書かれた物。ブラックの代が替わって置き場の id が変わっても拾える。
 *   段は deploy:web の中の順 (recipe-guards → build:web → pre-deploy-guard → wrangler) に合わせる。
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";

/** 置き場の根 (設定はここ 1 か所)。EXILEDESK_RELEASE_NOTES で替えられる (作り物・確かめ用) */
export const NOTES_ROOT = process.env.EXILEDESK_RELEASE_NOTES || join(homedir(), "AppData", "Roaming", "Claude", "side-session-notes");
const MD_RE = /^release-(\d[\d.]*)\.md$/;

export const STAGES = [
  { id: "d1", ja: "D1" },
  { id: "worker", ja: "Worker" },
  { id: "tsc", ja: "型" },
  { id: "guard", ja: "見張り" },
  { id: "build", ja: "作り" },
  { id: "preguard", ja: "出す前の見張り" },
  { id: "upload", ja: "上げ" },
  { id: "verify", ja: "版の確認" },
  { id: "push", ja: "push" },
];

const mtime = (p) => { try { return statSync(p).mtimeMs; } catch { return 0; } };
const read = (p) => { try { return readFileSync(p, "utf8"); } catch { return ""; } };
// eslint-disable-next-line no-control-regex
const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, "").replace(/\r/g, "");

/** 一番新しい release-<版>.md の置き場と版 */
export function findRelease(root = NOTES_ROOT) {
  let best = null;
  let dirs = [];
  try { dirs = readdirSync(root); } catch { return null; }
  for (const d of dirs) {
    const pd = join(root, d, "progress");
    let names = [];
    try { names = readdirSync(pd); } catch { continue; }
    for (const n of names) {
      const m = MD_RE.exec(n);
      if (!m) continue;
      const t = Math.max(mtime(join(pd, n)), mtime(join(pd, `release-${m[1]}-run.log`)));
      if (!best || t > best.t) best = { dir: pd, ver: m[1], t };
    }
  }
  return best;
}

/** 「今: …」「詰まり: …」「更新: …」 */
function board(md) {
  const pick = (k) => (new RegExp(`^${k}[:：]\\s*(.*)$`, "m").exec(md)?.[1] ?? "").trim();
  return { now: pick("今"), stuck: pick("詰まり"), updated: pick("更新") };
}

/** 段ごとの様子を決める。返り = { stages, current, upload, stopped, done } */
export function judge({ runLines, deploy, md }) {
  const L = runLines.map((l) => l.text);
  const any = (re) => L.some((t) => re.test(t));
  const D = plain(deploy);
  const st = Object.fromEntries(STAGES.map((s) => [s.id, "wait"]));
  const lastIdx = (re) => { for (let i = L.length - 1; i >= 0; i--) if (re.test(L[i])) return i; return -1; };

  const b = board(md);
  const allDone = /^全部済み|全部.*済み/.test(b.now) || any(/済み\s*全部|全部済み/);
  const webStart = lastIdx(/deploy:web.*(開始|やり直し|回し直し)/);
  const webOk = lastIdx(/deploy:web\s*済み|Web deploy 済み/);
  const webDone = webOk > webStart && webOk >= 0;

  if (any(/D1/)) st.d1 = any(/D1.*(済み|rc=0)/) ? "done" : "run";
  if (any(/server\/live|Worker/)) st.worker = any(/(server\/live|Worker).*(済み|Version)/) ? "done" : "run";
  if (any(/型チェック|型の確かめ|tsc/)) st.tsc = any(/(型チェック|型の確かめ|tsc).*(済み|rc=0)/) ? "done" : "run";

  let upload = null;
  if (webStart >= 0 || D) {
    const ups = [...D.matchAll(/Uploaded (\d+) of (\d+) assets/g)];
    if (ups.length) { const u = ups.at(-1); upload = { n: Number(u[1]), m: Number(u[2]) }; }
    const hasBuild = /^> \S+ build:web\b/m.test(D);
    const hasPre = /^\d\d:\d\d:\d\d /m.test(D);
    const preOk = /^\d\d:\d\d:\d\d 済み: 止め 0/m.test(D);
    const hasUp = /^> wrangler deploy/m.test(D) || /Starting asset upload/.test(D);
    const upOk = /Current Version ID|Deployed \S+ triggers/.test(D);
    if (webDone) for (const k of ["guard", "build", "preguard", "upload"]) st[k] = "done";
    else {
      st.guard = hasBuild ? "done" : "run";
      if (hasBuild) st.build = hasPre || hasUp ? "done" : "run";
      if (hasPre) st.preguard = preOk || hasUp ? "done" : "run";
      if (hasUp) st.upload = upOk ? "done" : "run";
    }
  }
  if (any(/版確認|版の確認/)) st.verify = webDone && any(/push/i) ? "done" : "run";
  if (any(/push/i)) st.push = any(/push.*済み|済み.*push/i) || allDone ? "done" : "run";
  if (allDone) for (const s of STAGES) if (st[s.id] === "run") st[s.id] = "done";

  // 後の段に進んでいるのに印の無い前の段 = この出しでは無い段
  const order = STAGES.map((s) => s.id);
  const reached = Math.max(...order.map((id, i) => (st[id] !== "wait" ? i : -1)));
  for (let i = 0; i < reached; i++) if (st[order[i]] === "wait") st[order[i]] = "skip";
  // 今の段の印が無い間 (済んだ段の次へ移る間) は、済んだ段の次を「今」に
  if (!allDone && !order.some((id) => st[id] === "run") && reached >= 0 && reached + 1 < order.length) st[order[reached + 1]] = "run";

  // 止まり: run.log の最後が 詰まり・止まり・エラー・中止 か、今の回の deploy が ELIFECYCLE で終わって後の行が無い
  let stopped = null;
  const last = L.at(-1) ?? "";
  if (!allDone && /詰まり|止まり|エラー|中止/.test(last)) stopped = last.replace(/^(詰まり|止まり)[:：]\s*/, "");
  else if (!allDone && !webDone && /ELIFECYCLE/.test(D)) {
    const why = [...D.matchAll(/^.*(止めました|止め$|落ちた).*$/gm)].at(-1)?.[0];
    stopped = why ? why.trim().slice(0, 240) : "deploy:web が止まった";
  }
  const current = order.find((id) => st[id] === "run") ?? null;
  if (stopped && current) st[current] = "fail";
  return { stages: STAGES.map((s) => ({ ...s, state: st[s.id] })), current, upload, stopped, done: allDone, board: b };
}

let cache = { key: "", val: null };

/** 今の出しの様子。mark = 出しの印のパス */
export function releaseState({ mark, root = NOTES_ROOT, now = Date.now() } = {}) {
  const marked = !!mark && existsSync(mark);
  const markAt = marked ? mtime(mark) : null;
  const f = findRelease(root);
  if (!f) return { marked, markAt, found: false, root, sig: createHash("sha1").update(`${marked}|none`).digest("hex").slice(0, 12) };
  const runP = join(f.dir, `release-${f.ver}-run.log`);
  const mdP = join(f.dir, `release-${f.ver}.md`);
  let deploys = [];
  try { deploys = readdirSync(f.dir).filter((n) => n.startsWith(`release-${f.ver}-deploy`) && n.endsWith(".txt")).map((n) => ({ n, t: mtime(join(f.dir, n)) })).sort((a, b) => b.t - a.t); } catch { /* 無い */ }
  const depP = deploys[0] ? join(f.dir, deploys[0].n) : null;
  const key = [marked, markAt, mtime(runP), mtime(mdP), depP, depP && mtime(depP), depP && statSync(depP).size].join("|");
  if (cache.key === key) return { ...cache.val, now };
  const day = new Date(mtime(runP) || mtime(mdP) || now);
  const runLines = read(runP).split(/\r?\n/).map((l) => /^(\d{1,2}):(\d{2})\s+(.*)$/.exec(l.trim())).filter(Boolean).map((m) => {
    const d = new Date(day); d.setHours(Number(m[1]), Number(m[2]), 0, 0);
    return { at: d.getTime(), hm: `${m[1].padStart(2, "0")}:${m[2]}`, text: m[3] };
  });
  const md = read(mdP);
  const deploy = depP ? read(depP) : "";
  const j = judge({ runLines, deploy, md });
  const startedAt = runLines[0]?.at ?? null;
  const endedAt = j.done ? runLines.at(-1)?.at ?? mtime(mdP) : null;
  const pkg = (() => { try { return JSON.parse(read(join(process.cwd(), "package.json"))).version; } catch { return null; } })();
  const ver = f.ver.includes(".") ? f.ver : pkg && /^\d+\.\d+\./.test(pkg) ? `${pkg.split(".").slice(0, 2).join(".")}.${f.ver}` : f.ver;
  const val = {
    marked, markAt, found: true, ver, dir: f.dir,
    ...j, startedAt, endedAt, lastAt: runLines.at(-1)?.at ?? null,
    lines: runLines.slice(-10).map(({ hm, text }) => ({ hm, text })),
    deployFile: deploys[0]?.n ?? null, tries: deploys.length,
    sig: createHash("sha1").update(key).digest("hex").slice(0, 12),
  };
  cache = { key, val };
  return { ...val, now };
}
