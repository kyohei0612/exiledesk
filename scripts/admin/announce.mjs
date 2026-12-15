/**
 * admin/announce.mjs — 全体アナウンス (設計図 system.md Y-118・shared-ui.md U-37c、オーナー 12-06「スイッチのとこに全体アナウンス付けて欲しい。
 *   基本日本語で言うから英語に勝手に自動変換してもらったらおk」)。
 *   置き場 = 合図だけの別サイトの announce.json (server/signal/public/announce.json)。中身:
 *     { "id": "<英数 8 字>", "ja": "<日本語の文>", "en": "<英語の文>", "at": "<出した時刻 ISO>" }   下げている時は {}
 *   サイトは押した時の合図の読み (force-update.ts) で拾い、id ごとに 1 回だけ強制ポップ (日本語の画面は ja、英語の画面は en)。
 *   出す・下げるは止めるスイッチと同じ: 書いてその 1 ファイルだけ commit (push しない) → 合図のサイトを置き直す → サイトから読めるまで待つ。
 *   記録 (log.mjs、kind announce) に前の形を残し、記録から戻せる (write.mjs の undo)。D1・KV には書かない。
 *   英語の自動の訳 = 手元の claude の CLI (オーナーの Claude の契約、鍵なし) に用語集 GLOSSARY.md とカレンシーの名前の対を渡す。画面で直せる。
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { ROOT, logBefore, logDone } from "./log.mjs";
import { signalAs, signalWrite } from "./switch.mjs";

export const ANN_FILE = join(ROOT, "server", "signal", "public", "announce.json");
export const ANN_URL = "https://signal.exiledesk.com/announce.json";
export const JA_MAX = 400;
export const EN_MAX = 1000;
const ID_RE = /^[0-9a-z]{8}$/;
const http = (status, msg) => Object.assign(new Error(msg), { status });

/** announce.json の文 → { id, ja, en, at } か null (下げている・読めない = 出さない側に倒す) */
export function parseAnn(text) {
  try {
    const j = JSON.parse(String(text ?? "").trim() || "{}");
    if (!j || typeof j !== "object" || !ID_RE.test(String(j.id ?? "")) || typeof j.ja !== "string" || typeof j.en !== "string" || !j.ja.trim() || !j.en.trim()) return null;
    return { id: j.id, ja: j.ja, en: j.en, at: typeof j.at === "string" ? j.at : null };
  } catch { return null; }
}
export const formatAnn = (a) => (a ? JSON.stringify({ id: a.id, ja: a.ja, en: a.en, at: a.at }) : "{}") + "\n";
const same = (a, b) => formatAnn(a) === formatAnn(b);

export const realAnnLocal = () => (existsSync(ANN_FILE) ? readFileSync(ANN_FILE, "utf8") : "");
export const realAnnWrite = (text) => signalWrite("announce.json", text, "chore(announce): 全体アナウンス (Y-118、管理画面)");
export async function realAnnLive() {
  const r = await fetch(`${ANN_URL}?t=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
  if (r.status === 404) return "";
  if (!r.ok) throw new Error(`サイトの announce.json が読めない (${r.status})`);
  return r.text();
}

/** 今の形 (手元の announce.json と、サイトから読めた物) */
export async function announceState(src) {
  const local = parseAnn(src.annLocal());
  let live = null, liveError = null, read = false;
  try { live = parseAnn(await src.annLive()); read = true; } catch (e) { liveError = e.message ?? String(e); }
  return { local, live, liveError, inSync: read ? same(local, live) : null, jaMax: JA_MAX, enMax: EN_MAX };
}

/** 文の形をそろえる (前後の空白・3 行以上の空行・\r を除く) */
const tidy = (s) => String(s ?? "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();

/** 出す (b = { ja, en }) か下げる (b = { off: true })。restore = 記録から戻す時の前の形そのまま */
export async function announceSet(ctx, b, tag = "", by = "admin", restore) {
  let next;
  if (restore !== undefined) next = restore;
  else if (b?.off) next = null;
  else {
    const ja = tidy(b?.ja), en = tidy(b?.en);
    if (!ja) throw http(400, "日本語の文が空");
    if (!en) throw http(400, "英語の文が空 (「英語を作る」を押すか、手で書く)");
    if (ja.length > JA_MAX) throw http(400, `日本語は ${JA_MAX} 字まで`);
    if (en.length > EN_MAX) throw http(400, `英語は ${EN_MAX} 字まで`);
    next = { id: randomBytes(6).readUIntBE(0, 6).toString(36).padStart(8, "0").slice(-8), ja, en, at: new Date(ctx.now()).toISOString() };
  }
  const before = parseAnn(ctx.src.annLocal());
  if (same(before, next)) throw http(400, next ? "変わる所が無い" : "今は出していない");
  const what = next ? (before ? "全体アナウンスを差し替える" : "全体アナウンスを出す") : "全体アナウンスを下げる";
  const logId = logBefore({ by, kind: "announce", what: `${what}${tag ? ` ${tag}` : ""}`, target: "signal:announce.json", before, after: next });
  try {
    await signalAs(ctx, "announce", () => ctx.src.annWrite(formatAnn(next)));
    const live = await waitLive(ctx.src, next);
    logDone(logId, live, live ? "" : "置いたがサイトからまだ読めない (少し待って取り直す)");
    return { ok: true, logId, state: next, live };
  } catch (e) {
    logDone(logId, false, e.message);
    throw http(409, e.message);
  }
}

async function waitLive(src, want) {
  for (let i = 0; i < 10; i++) {
    try { if (same(parseAnn(await src.annLive()), want)) return true; } catch { /* 次へ */ }
    await new Promise((ok) => setTimeout(ok, 3000));
  }
  return false;
}

/* ---- 英語の自動の訳 ---- */

/** 文に出てくるカレンシーの日本語名 → 英語名の対 (名前はジンのデータを読むだけ) */
function currencyPairs(ja) {
  try {
    const J = JSON.parse(readFileSync(join(ROOT, "src", "i18n", "currency-hover-ja.json"), "utf8"));
    const E = JSON.parse(readFileSync(join(ROOT, "src", "i18n", "currency-hover-en.json"), "utf8"));
    const out = [];
    for (const [id, v] of Object.entries(J)) {
      const n = String(v?.n ?? ""), en = String(E[id]?.n ?? "");
      if (n.length >= 2 && en && ja.includes(n)) out.push(`${n} = ${en}`);
    }
    return out.slice(0, 40);
  } catch { return []; }
}

/** 訳すための頼みの文 (system と user)。直訳 (オーナー 12-06「あー直訳でおｋ」、ブラック 264) */
export function translatePrompt(ja) {
  const glossary = (() => { try { return readFileSync(join(ROOT, "src", "i18n", "GLOSSARY.md"), "utf8"); } catch { return ""; } })();
  const pairs = currencyPairs(ja);
  const system = [
    "You translate short site-wide announcements for ExileDesk (a Path of Exile 2 crafting emulator website) from Japanese into English.",
    "Translate literally: keep the meaning, order and sentences of the Japanese as they are. Do not add, drop, embellish or rephrase anything; only make it grammatical English.",
    "Rules: output ONLY the English text, no quotes, no notes, no preface. Keep line breaks, numbers, times, URLs and version numbers as they are.",
    "If a Japanese time like 18:00 appears, it is Japan time (JST): write it as \"18:00 JST\".",
    "Use the official Path of Exile 2 English names for game terms. Follow this glossary of the site (Japanese | English):",
    glossary,
    ...(pairs.length ? ["Currency names that appear in this text (Japanese = official English):", ...pairs] : []),
  ].join("\n");
  return { system, user: `Translate this announcement into English:\n\n${ja}` };
}

/** 本物の訳: 手元の claude の CLI (道具なし・このリポジトリの外で・セッションを残さない)。返り = 英語の文 */
export function realTranslate(ja) {
  const { system, user } = translatePrompt(ja);
  const dir = mkdtempSync(join(tmpdir(), "exiledesk-ann-"));
  const sysFile = join(dir, "system.txt");
  writeFileSync(sysFile, system);
  return new Promise((ok, ng) => {
    const args = ["-p", "--output-format", "text", "--model", "sonnet", "--tools", '""', "--setting-sources", '""', "--no-session-persistence", "--system-prompt-file", `"${sysFile}"`];
    // claude は npm の .cmd なので shell 越し。旗は決まった物だけで、文は stdin で渡す (cmd に人の文を通さない)
    const p = spawn("claude", args, { cwd: dir, windowsHide: true, shell: true, env: process.env });
    let out = "", errOut = "";
    p.stdout.on("data", (c) => { out += c; });
    p.stderr.on("data", (c) => { errOut += c; });
    const t = setTimeout(() => p.kill(), 120e3);
    const end = () => { clearTimeout(t); rmSync(dir, { recursive: true, force: true }); };
    p.on("error", (e) => { end(); ng(http(502, `claude の CLI を呼べなかった: ${e.message}`)); });
    p.on("close", (code) => {
      end();
      const en = tidy(out);
      if (code === 0 && en) return ok(en);
      if (/authenticate|not logged in|login|OAuth/i.test(errOut + out)) return ng(http(502, "英語を作れなかった: この PC の claude の CLI がログインしていない。PowerShell で `claude auth login` を 1 回 (ブラウザで Claude にログイン) してから押し直す。英語は手で書いても出せる"));
      ng(http(502, `英語を作れなかった (claude の CLI ${code}): ${(errOut || out).trim().split("\n").slice(-2).join(" / ").slice(0, 300)}`));
    });
    p.stdin.end(user);
  });
}

/** 画面の「英語を作る」。b = { ja } → { en } */
export async function announceTranslate(ctx, b) {
  const ja = tidy(b?.ja);
  if (!ja) throw http(400, "日本語の文が空");
  if (ja.length > JA_MAX) throw http(400, `日本語は ${JA_MAX} 字まで`);
  const en = await ctx.src.translate(ja);
  if (en.length > EN_MAX) throw http(502, `英語が長すぎる (${en.length} 字)。日本語を短くして作り直す`);
  return { en };
}
