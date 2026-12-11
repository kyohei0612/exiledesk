/**
 * admin/release-steps.mjs — 出しの帯の段の中身 (段の箱のホバーの吹き出し、設計図 system.md Y-117)。
 *   オーナー 12-06「ここさ現状なにを通過して何をチェックしてるか分かりやすく1行ずつでいいから複数あるなら記載して欲しいなホバーで確認できるように」
 *   行の一覧は手で持たず、出しの台本から機械で作る (ずれないため。表はここに置かない):
 *     見張り       = scripts/recipe-guards.mjs の RUNNERS (名前は各台本の出力の札 `[木を開く速さ]` 等)
 *     作り         = package.json の build:web の `&&` の並び (名前は各台本の頭の注釈)
 *     出す前の見張り = scripts/pre-deploy-table.mjs の COMPARES (前後の比べ) と scripts/pre-deploy-guard.mjs の記録の札 (入口の確かめ・見た目の見張り)
 *     上げ         = server/web の deploy (wrangler)
 *     型・版の確認・push = docs/spec/release.md の R-06・R-10・R-08。D1・Worker は run.log のその段の行
 *   様子と数字は deploy の出力 (その段の札が出ている一番新しい回) と run.log の行から読む。
 *   返り = { <段の id>: [{ label, rule, state, note }] }。state は段と同じ wait・run・done・skip・fail
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.env.EXILEDESK_RELEASE_SRC || process.cwd();
const read = (p) => { try { return readFileSync(join(ROOT, p), "utf8").replace(/\r/g, ""); } catch { return ""; } };
// eslint-disable-next-line no-control-regex
const plain = (s) => s.replace(/\x1b\[[0-9;]*m/g, "").replace(/\r/g, "");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cut = (s, n = 160) => { const t = s.trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const lineOf = (text, re) => { let hit = null; for (const l of text.split("\n")) { const m = re.exec(l); if (m) hit = m; } return hit; };

/** 台本の頭の注釈の 1 文目 (「name.mjs — 中身」か最初の // の行)。日付の括弧から後と「。」から後は落とす */
function headerOf(file) {
  const head = read(file).split("\n").slice(0, 14);
  const dash = head.map((l) => / — (.+)$/.exec(l)?.[1]).find(Boolean);
  const first = dash ?? head.map((l) => /^\s*\/\/\s*(.+)$/.exec(l)?.[1]).find(Boolean) ?? "";
  return cut(first.replace(/\s*\(\d{4}-\d\d-\d\d.*$|\s*\(\d{4}-.*$/, "").replace(/\s*\(20\d\d.*$/, "").replace(/。.*$/, "").replace(/\s*\(\d\d?-\d\d[ 、].*$/, ""), 60);
}

/** 見張り: RUNNERS の決まりの番号と札 */
function recipeRunners() {
  return [...read("scripts/recipe-guards.mjs").matchAll(/\{\s*rule:\s*"(R-[\w-]+)",\s*script:\s*"([^"]+)"/g)].map(([, rule, script]) => {
    const tag = /`\[([^\]`$]+)\]/.exec(read(script))?.[1] ?? script.replace(/^.*\/|\.mjs$/g, "");
    return { rule, tag };
  });
}

/** 出す前の見張りの頭の注釈から、札の決まりの番号 (その行の U-xx、無ければ台本の U-xx に ①・②a の印) */
function preRule(head, fileRule, label) {
  const hl = head.find((l) => l.includes(label));
  if (!hl) return fileRule;
  const own = /U-\d+[a-z]?/.exec(hl.slice(hl.indexOf(label)))?.[0];
  if (own) return own;
  const before = hl.slice(0, hl.indexOf(label));
  const circ = [...before.matchAll(/[①-⑨]/g)].at(-1)?.[0] ?? "";
  const letter = /(?:^|\s)([a-z])\s*$/.exec(before)?.[1] ?? "";
  return `${fileRule} ${circ}${letter}`.trim();
}

/** release.md の行の題 (「- **R-10 出した後は版の番号だけ**」) と本文 */
function paperRow(id) {
  const m = new RegExp(`^- \\*\\*${esc(id)} ([^*]+)\\*\\*[:：]?(.*)$`, "m").exec(read("docs/spec/release.md"));
  return { title: (m?.[1] ?? id).replace(/\s*\([\d-]+\)\s*$/, "").trim(), body: m?.[2] ?? "" };
}

/** 様子の決まっていない行を段の様子で埋める (済み → みな済み、今・止まり → 最初の 1 行を今、後はまだ) */
function fill(items, st) {
  let first = true;
  for (const it of items) {
    if (it.state) continue;
    if (st === "run" || st === "fail") { it.state = first ? st : "wait"; first = false; } else it.state = st;
  }
  return items;
}

export function stageItems({ runs = [], runLines = [], stages = [], stopped = null }) {
  const R = runs.map(plain);
  /** その段の札が出ている一番新しい回 */
  const runWith = (re) => [...R].reverse().find((t) => re.test(t)) ?? "";
  const stOf = Object.fromEntries(stages.map((s) => [s.id, s.state]));
  const logLast = (re) => [...runLines].reverse().find((l) => re.test(l.text));
  const logNote = (re) => { const l = logLast(re); return l ? cut(`${l.hm} ${l.text}`) : ""; };
  const out = {};

  // --- 型 (R-06 の型チェック) ---
  const tscCmd = /`([^`]*vue-tsc[^`]*)`/.exec(paperRow("R-06").body)?.[1] ?? "vue-tsc --noEmit";
  out.tsc = fill([{ label: `型チェック ${tscCmd}`, rule: "R-06", state: null, note: logNote(/型チェック|型の確かめ|tsc/) }], stOf.tsc);

  // --- 見張り (レシピ回し R-06b〜d、R-06e が回すかを決める) ---
  {
    const T = runWith(/\[レシピ回し\]/);
    const all = lineOf(T, /^\[レシピ回し\] (飛ばした.*)$/);
    out.guard = recipeRunners().map(({ rule, tag }) => {
      const own = T.split("\n").filter((l) => l.startsWith(`[${tag}]`)).map((l) => l.slice(tag.length + 2).trim());
      const pass = lineOf(T, new RegExp(`^\\[レシピ回し\\] ${esc(rule)} 通過 (\\d+) 秒`));
      const fell = lineOf(T, new RegExp(`^\\[レシピ回し\\] (${esc(rule)} .*落ちた.*)$`));
      const skip = lineOf(T, new RegExp(`^\\[レシピ回し\\] ${esc(rule)} (飛ばした.*)$`));
      const sum = own.findLast((l) => /^済み/.test(l));
      const it = { label: tag, rule, state: null, note: "" };
      if (all) Object.assign(it, { state: "skip", note: cut(all[1].replace(/\s*済み$/, "")) });
      else if (skip) Object.assign(it, { state: "skip", note: cut(skip[1]) });
      else if (fell) Object.assign(it, { state: "fail", note: cut(own.at(-1) ?? fell[1]) });
      else if (pass) Object.assign(it, { state: "done", note: cut(`${(sum ?? "").replace(/^済み\s*\(?|\)$/g, "")}${sum ? " · " : ""}${pass[1]} 秒`) });
      else if (own.length) Object.assign(it, { state: stOf.guard === "done" ? "done" : "run", note: cut(own.at(-1)) });
      return it;
    });
    fill(out.guard, stOf.guard === "skip" ? "skip" : stOf.guard === "done" ? "done" : "wait");
  }

  // --- 作り (build:web の並び) ---
  {
    let scripts = {};
    try { scripts = JSON.parse(read("package.json")).scripts ?? {}; } catch { /* 無い */ }
    const B = runWith(/build:web/);
    const items = String(scripts["build:web"] ?? "").split("&&").map((c) => c.trim()).filter(Boolean).map((cmd) => {
      const m = /^node (\S+\.mjs)\s*(.*)$/.exec(cmd);
      const label = m ? `${headerOf(m[1]) || m[1]}${m[2] ? ` (${m[1].replace(/^.*\//, "")} ${m[2].split(/\s+/)[0]})` : ` (${m[1].replace(/^.*\//, "")})`}` : cmd;
      return { label, rule: "", state: null, note: "", cmd };
    });
    const vi = items.findIndex((x) => /^vite build/.test(x.cmd));
    const built = /✓ built in ([\d.]+m?s)/.exec(B);
    if (vi >= 0 && built) items[vi].note = `built in ${built[1]}`;
    const st = stOf.build;
    if (st === "run" || st === "fail") {
      const p = vi < 0 ? 0 : built ? vi + 1 : /vite v\d/.test(B) ? vi : 0;
      items.forEach((x, i) => { if (i < p) x.state = "done"; });
    }
    out.build = fill(items, st).map(({ cmd, ...x }) => x);
  }

  // --- 出す前の見張り (⓪ main 全体 → ① 前後の比べ → ②a 入口の確かめ → ②b 見た目の見張り) ---
  // 並びは pre-deploy-guard.mjs の log() の出てくる順から機械で取る (12-11 オーナーの絵: check-all の最中に「前後の比べ」へ ↻ が付いた)。
  // 「回している」は出力に行が出て、まだ済みの行が無い物だけ。出力に行の無い物は「まだ」のまま (一番上を今と見なさない)
  {
    const src = read("scripts/pre-deploy-guard.mjs");
    const head = src.split("\n").slice(0, 15);
    const fileRule = /U-\d+/.exec(head.join("\n"))?.[0] ?? "U-88";
    // log(`<札>: …`)・log(`<札> ○: …`)・log(`<札> 始め (…`) の <札>。「比べ ${c.id}」は COMPARES の行に広げる。札の後に「:」か ○・×・始め が無い log (門の印・知らせ) は段の行にしない
    const order = [];
    for (const [, body] of src.matchAll(/(?<![.\w])log\(`([^`]*)`/g)) {
      if (/^比べ \$\{/.test(body)) { if (!order.includes("比べ")) order.push("比べ"); continue; }
      const m = /^([^:$]+?)(?:\s+(?:○|×|始め)(?=[\s:])|\s+\$\{[^}]*"○"|:)/.exec(body);
      const label = m?.[1].replace(/\s+(○|×|始め).*$/, "").trim();
      if (label && label !== "済み" && !order.includes(label)) order.push(label);
    }
    const TIME = "^\\d\\d:\\d\\d:\\d\\d ";
    const P = runWith(new RegExp(`${TIME}(${[...order.map((l) => esc(l === "比べ" ? "比べ " : l)), "済み: 止め"].join("|")})`, "m"));
    const finished = new RegExp(`${TIME}済み: 止め`, "m").test(P);
    const stopOf = (label) => lineOf(P, new RegExp(`止めました: ${esc(label)}[:：]?\\s*(.*)$`))?.[1];
    const items = [];
    for (const label of order) {
      if (label === "比べ") {
        const cmpRule = preRule(head, fileRule, "前後の比べ");
        for (const [, id, , ja, rest] of read("scripts/pre-deploy-table.mjs").matchAll(/\{\s*id: "([^"]+)", owner: "([^"]+)", ja: "([^"]+)"(.*)$/gm)) {
          const strict = /strict:\s*true/.test(rest);
          const l = lineOf(P, new RegExp(`${TIME}比べ ${esc(id)}\\b[^:]*: (.*?)(?: \\(\\d+ 秒\\))?$`));
          const fell = lineOf(P, new RegExp(`止めました: (${esc(id)} .*)$`)) ?? lineOf(P, new RegExp(`${TIME}(比べ ${esc(id)} 落ちた.*)$`));
          const it = { label: `前後の比べ ${ja.replace(/\s*\(.*$/, "")} [${id}]`, rule: cmpRule, state: null, note: "" };
          if (fell) Object.assign(it, { state: "fail", note: cut(fell[1]) });
          else if (l) {
            const n = Number(/違い (\d+)/.exec(l[1])?.[1] ?? 0);
            Object.assign(it, { state: /^飛ばした/.test(l[1]) ? "skip" : n > 0 && strict ? "fail" : "done", note: cut(`${l[1]}${n > 0 && !strict ? " (知らせだけ)" : ""}`) });
          }
          items.push(it);
        }
        continue;
      }
      // 「<札>: 中身」「<札> ○: 中身」「<札> 始め (…)」の中身 (後の「(n 秒)」は落とす)
      const lines = P.split("\n").map((l) => new RegExp(`${TIME}${esc(label)}(:| ○| ×| 始め)\\s*(.*?)(?: \\(\\d+ 秒\\))?$`).exec(l)).filter(Boolean).map((m) => ({ mark: m[1].trim(), text: m[2].replace(/^:\s*/, "") }));
      const stop = stopOf(label);
      const short = label.replace(/の見張り/, "");
      const it = { label, rule: preRule(head, fileRule, head.some((h) => h.includes(label)) ? label : short), state: null, note: "" };
      const last = lines.at(-1);
      if (stop) Object.assign(it, { state: "fail", note: cut(stop.replace(/^\d\d:\d\d:\d\d\s*/, "").replace(/^\[[^\]]+\]\s*(済み[:：]\s*)?/, "").replace(/\s*\(\d+ 秒\)/, "")) });
      else if (last?.mark === "×") Object.assign(it, { state: "fail", note: cut(last.text) });
      else if (last?.mark === "○") Object.assign(it, { state: "done", note: cut(last.text) });
      else if (last?.mark === "始め") Object.assign(it, { state: finished ? "done" : "run", note: cut(`始め ${last.text}`) });
      else if (last) {
        const going = /^回す|並べて回す/.test(last.text) && !finished;
        Object.assign(it, { state: /^飛ばした/.test(last.text) ? "skip" : going ? "run" : "done", note: cut(last.text) });
      }
      items.push(it);
    }
    // 後の行が出ていれば前の「回している」は済み (順に回るので)。段が済みならみな済み
    const st = stOf.preguard;
    const lastOut = items.findLastIndex((x) => x.state);
    items.forEach((x, i) => { if (x.state === "run" && (i < lastOut || st === "done")) x.state = "done"; });
    // 段が済み・飛ばし → 残りも同じ。今・止まり → 行の出ていない物は「まだ」
    for (const it of items) if (!it.state) it.state = st === "run" || st === "fail" ? "wait" : st;
    out.preguard = items;
  }

  // --- 上げ (server/web の deploy) ---
  {
    let cmd = "wrangler deploy";
    try { cmd = JSON.parse(read("server/web/package.json")).scripts?.deploy ?? cmd; } catch { /* 無い */ }
    const D = R.at(-1) ?? "";
    const up = [...D.matchAll(/Uploaded (\d+) of (\d+) assets/g)].at(-1);
    const ver = /Current Version ID: (\S+)/.exec(D)?.[1];
    const note = [up && `上げ ${up[1]} / ${up[2]}`, ver && `Version ${ver.slice(0, 8)}`].filter(Boolean).join(" · ");
    out.upload = fill([{ label: `本番の Web へ ${cmd} (server/web)`, rule: "", state: null, note }], stOf.upload);
  }

  // --- 版の確認・push・D1・Worker (run.log の行) ---
  out.verify = fill([{ label: paperRow("R-10").title, rule: "R-10", state: null, note: logNote(/版確認|版の確認|本番\s*v?\d|本番 Version/) }], stOf.verify);
  out.push = fill([{ label: `main へ push (${paperRow("R-08").title})`, rule: "R-08", state: null, note: logNote(/push/i) }], stOf.push);
  for (const [id, re] of [["d1", /D1/], ["worker", /server\/live|Worker/]]) {
    const ls = runLines.filter((l) => re.test(l.text));
    out[id] = ls.length ? ls.map((l) => ({ label: cut(l.text, 120), rule: "", state: stOf[id], note: l.hm })) : [{ label: "run.log にこの段の行が無い", rule: "", state: stOf[id], note: "" }];
  }

  // 経緯: 決まりの番号のある行に、run.log の止まり・回し直し・通過の行 (番号か名前の頭を含む物) と、札の測り直しの行を足す
  // (前の回の deploy の出力は上書きされて残らない事があるので、止まって回し直した所は run.log から拾う。12-06 ブラック 264「なにしてんのかわからん」)
  const DECIDE = /止まり|詰まり|回し直し|やり直し|通過|だけ|飛ばし|中止|測り直/;
  for (const s of stages) for (const it of out[s.id] ?? []) {
    if (!it.rule) continue;
    const key = it.label.split(/の|\s|\(|\[/)[0];
    const head = it.rule.split(" ")[0];
    const own = new RegExp(`${esc(head)}(?![\\w-])`); // R-06 が R-06b に当たらない
    const hit = (t) => (!it.rule.includes(" ") && own.test(t)) || (key.length >= 2 && !["前後", "main"].includes(key) && t.includes(key.slice(0, 3)));
    it.history = runLines.filter((l) => DECIDE.test(l.text) && hit(l.text)).map((l) => cut(`${l.hm} ${l.text}`, 200));
    const tag = it.label;
    const T = runWith(new RegExp(`^\\[${esc(tag)}\\]`, "m"));
    // 札の行は deploy の出力 (最後の回) の物なので、run.log の最後の deploy:web の開始の後に並べる (時の順)
    const startHm = runLines.findLast((l) => /deploy:web.*(開始|回し直し|やり直し)/.test(l.text))?.hm ?? "";
    const at = it.history.filter((h) => h.slice(0, 5) <= startHm).length;
    const mine = T.split("\n").filter((l) => l.startsWith(`[${tag}]`) && /もう 1 回|測り直|越え/.test(l)).map((l) => cut(`最後の回: ${l.slice(tag.length + 2)}`, 200));
    it.history.splice(at, 0, ...mine);
    if (!it.history.length) delete it.history;
  }

  // 段が止まりで、止まりの行が無い時は、止まりの文が決まりの番号か名前を含む行 (無ければ今の行) を止まりに
  for (const s of stages) {
    const items = out[s.id];
    if (s.state !== "fail" || !items?.length || items.some((x) => x.state === "fail")) continue;
    const hit = items.find((x) => stopped && ((x.rule && stopped.includes(x.rule.split(" ")[0])) || stopped.includes(x.label))) ?? items.find((x) => x.state === "run") ?? items.find((x) => x.state !== "done" && x.state !== "skip") ?? items.at(-1);
    hit.state = "fail";
    if (stopped) hit.note = cut(stopped);
  }
  return out;
}
