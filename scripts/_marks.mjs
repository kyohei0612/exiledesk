/**
 * _marks.mjs — オーナーの OK の印 (~/.claude/exiledesk-<名前>-ok) を台本から見る口と、本番の D1・KV の書き換えの 2 段 (設計図 Y-96・G-38b、12-05)
 *   markWhy(name)  … 印が使えなければその訳、使えれば null。使える = ある・置いてから 2 時間以内・中に「引用: <オーナーの言葉>」の行がある。
 *                    引用が会話の記録のオーナーの発言にあるかは、印を置く時にフック (.claude/hooks/marks.cjs) が照らす。台本は形と期限だけ見る
 *   d1Routine()    … 今の回しが日課 (予定のタスクの形) ならその名前、でなければ null
 *   d1WriteGate()  … 本番の D1・KV に書く前に呼ぶ。日課なら通し、それ以外は印 exiledesk-d1-ok が無ければ投げる
 * 日課 = ① daily-roll.mjs --d1 のその日の分 (--day を付けないか、付けても既定の日。--redo・--redo-restore・--after・--reject-box・--verify は除く)
 *        ② daily-fetch-home.mjs (引数なし = 日曜の週の取得、--more = daily-roll の取り直し)  ③ post-ai-review.mjs の昨日か今日の分
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";

/** 印の期限 (Y-96・G-38b)。印のファイルの時刻から */
export const MARK_TTL_MS = 2 * 3600e3;
export const markPath = (name) => join(homedir(), ".claude", `exiledesk-${name}-ok`);
/** 印の中の引用の行 (「引用: …」、全角のコロンも可) */
export const quoteOf = (text) => (/^\s*引用\s*[:：]\s*(\S.*?)\s*$/m.exec(String(text)) || [])[1] || null;

export function markWhy(name, now = Date.now()) {
  const p = markPath(name);
  if (!existsSync(p)) return `印 ${p} が無い`;
  const age = now - statSync(p).mtimeMs;
  if (age > MARK_TTL_MS) return `印 ${p} は ${Math.round(age / 60e3)} 分前に置いた物 (期限 2 時間)。オーナーの言葉を引いて置き直す`;
  const t = readFileSync(p, "utf8");
  if (!quoteOf(t)) return `印 ${p} に「引用: <オーナーの言葉>」の行が無い (touch の空の印は使えない、G-38b)`;
  // 置き場の記録 (12-10 B3、フック .claude/hooks/marks.cjs が Write の時だけ書く): 中身が同じで、記録の時刻から 2 時間以内
  let e = null;
  try { e = JSON.parse(readFileSync(join(homedir(), ".claude", "exiledesk-marks.json"), "utf8"))[name]; } catch {}
  if (!e || e.sha !== createHash("sha256").update(t.replace(/\r/g, "").trim()).digest("hex")) return `印 ${p} が置き場の記録と合わない (Write で置き直す。Bash・写し・touch の印は使えない、G-38b)`;
  if (now - e.at > MARK_TTL_MS) return `印 ${p} は ${Math.round((now - e.at) / 60e3)} 分前に置いた物 (期限 2 時間)。オーナーの言葉を引いて置き直す`;
  return null;
}

const JST = 9 * 3600e3, H16 = 16 * 3600e3, DAY = 86400e3;
/** daily-roll.mjs の既定の組む日 (D-59): 4:00〜16:00 JST なら次の日、16:00〜翌 4:00 なら今の日 */
export function rollDefaultDay(now = Date.now()) {
  const curNo = Math.floor((now + JST - H16) / DAY);
  const sinceStart = (now + JST - H16) % DAY;
  return new Date((sinceStart >= 12 * 3600e3 ? curNo + 1 : curNo) * DAY).toISOString().slice(0, 10);
}
const jstDay = (now, back = 0) => new Date(now + JST - back * DAY).toISOString().slice(0, 10);

/** 日課の形か (Y-96 の 1 段目)。引数は知っている物だけ (知らない引数が 1 つでもあれば日課でない) */
export function d1Routine(argv = process.argv, now = Date.now()) {
  const script = basename(String(argv[1] || "")).toLowerCase();
  const a = argv.slice(2);
  const only = (ok) => a.every((x) => ok.includes(x));
  if (script === "daily-roll.mjs") {
    const at = a.indexOf("--day");
    const rest = at >= 0 ? a.filter((_, i) => i !== at && i !== at + 1) : a;
    if (!rest.includes("--d1") || !rest.every((x) => ["--d1", "--week-only", "--no-more", "--dry"].includes(x))) return null;
    if (at >= 0 && a[at + 1] !== rollDefaultDay(now)) return null;
    return "daily-roll --d1 (その日の分)";
  }
  if (script === "daily-fetch-home.mjs" && only(["--more"])) return "daily-fetch-home (週の取得・取り直し)";
  if (script === "post-ai-review.mjs") {
    const days = a.filter((x) => x !== "--dry");
    if (days.length <= 1 && (!days.length || [jstDay(now, 1), jstDay(now)].includes(days[0]))) return "post-ai-review (昨日・今日の日報)";
  }
  return null;
}

/** 管理画面でオーナーが押した書き込み (Y-113、12-06 オーナー「お勧め機能とか一旦全部実装しておｋ」)。種類は 5 つだけ (plan = 週の予定 D-80g は 12-06 オーナー「あとクラフト箱の設定とかいじれるようにしたい…」、topic は 12-06 オーナー「肝心のこのお題に変更ボタンと今の予定してるクラフトお題を表示した方が良い」)。
 *  合言葉は管理画面のサーバー (scripts/admin/) が立った時に ~/.claude/exiledesk-admin-nonce に置く物と同じ時だけ。AI がこの環境を名乗るのはフック (Y-114) が止める */
export const ADMIN_KINDS = ["reply", "box", "post", "topic", "plan"];
const adminKind = (env, kinds) => {
  const kind = env.EXILEDESK_ADMIN_WRITE, nonce = env.EXILEDESK_ADMIN_NONCE;
  if (!kinds.includes(kind) || !nonce) return null;
  try { return readFileSync(join(homedir(), ".claude", "exiledesk-admin-nonce"), "utf8").trim() === nonce ? kind : null; } catch { return null; }
};
export function adminWrite(env = process.env) { return adminKind(env, ADMIN_KINDS); }
/** 管理画面でオーナーが押した合図のサイトの置き直し (Y-113 ⑤ 止めるスイッチ = switch・⑦ 全体アナウンス = announce)。scripts/deploy-signal.mjs が照らす。
 *  D1・KV の書きの名乗り (ADMIN_KINDS) とは別の種類で、d1WriteGate は通さない (12-15 総点検 1215-E-6・1215-F-2) */
export const SIGNAL_KINDS = ["switch", "announce"];
export function adminSignal(env = process.env) { return adminKind(env, SIGNAL_KINDS); }

/** 本番の D1・KV に書く前の確かめ (Y-96)。日課でなく印も使えなければ投げる (何も書かずに止まる) */
export function d1WriteGate(what = "本番の D1・KV への書き込み") {
  if (d1Routine()) return;
  if (adminWrite()) return; // Y-113 管理画面でオーナーが押した書き込み (返事・箱・記事・次のお題の差し替え・週の予定 D-80g の 5 種類。スイッチ Y-113 ⑤ は D1・KV に書かないのでここを通らない)
  const why = markWhy("d1");
  if (why) throw new Error(`${what}を止めた (Y-96): 日課 (予定のタスクの daily-roll --d1 その日の分・daily-fetch-home・post-ai-review の昨日今日) でない回しは、オーナーの言葉の後にブラックが置く印が要る — ${why}`);
}

/** wrangler の引数が本番の D1・KV の書き換えか (読み = SELECT・PRAGMA の読み・kv get / list は false)。_d1-shim の wrangler() が使う */
export function isRemoteWrite(args) {
  const a = args.map(String);
  const has = (f) => a.includes(f);
  if (a[0] === "d1" && a[1] === "execute") {
    if (!has("--remote")) return false;
    const ci = a.indexOf("--command");
    if (has("--file")) return true;
    return ci < 0 || !readOnlySql(a[ci + 1] || "");
  }
  if (a[0] === "d1" && a[1] === "migrations") return a[2] === "apply" && has("--remote");
  if (a[0] === "d1" && a[1] === "time-travel") return a[2] === "restore";
  if (a[0] === "d1") return ["delete", "create"].includes(a[1]);
  if (a[0] === "kv") return ["put", "delete"].includes(a[2]) && !has("--local");
  return false;
}

// SQL の字 ('…')・名前 ("…"・`…`・[…]) を外した形。注 (行の注・塊の注) と閉じていない引用は読めない = null (注の中の ' で書きの文が字の中に見えていた)。フック .claude/hooks/marks.cjs の sqlBare と同じ形
export function sqlBare(sql) {
  const s = String(sql);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "'" || c === '"' || c === "`" || c === "[") {
      const close = c === "[" ? "]" : c;
      let j = i + 1;
      for (; ; j++) {
        if (j >= s.length) return null;
        if (s[j] !== close) continue;
        if (close !== "]" && s[j + 1] === close) { j++; continue; }
        break;
      }
      out += c === "'" ? "''" : " x ";
      i = j;
    } else if ((c === "-" && s[i + 1] === "-") || (c === "/" && s[i + 1] === "*")) return null;
    else out += c;
  }
  return out;
}
// 読む PRAGMA: 引数つきは表・索引を読む物だけ (user_version(5) は書き)、引数なしは片付けの物 (optimize など) を除く
const PRAGMA_READ = /^PRAGMA\s+(?:\w+\.)?(?:(?:table_info|table_xinfo|table_list|index_list|index_info|index_xinfo|foreign_key_list|foreign_key_check|integrity_check|quick_check)\s*(?:\(\s*[\w'. ]*\s*\))?|(?!optimize|incremental_vacuum|wal_checkpoint|shrink_memory)\w+)$/i;
/** 読むだけの SQL か: どの文も SELECT・EXPLAIN・WITH・読む PRAGMA で、字と名前の外に書きの語が無い。replace( は関数。フック .claude/hooks/marks.cjs の readOnlySql と同じ形 */
export function readOnlySql(sql) {
  const bare = sqlBare(sql);
  if (bare === null) return false;
  if (/\b(INSERT|UPDATE|DELETE|UPSERT|CREATE|DROP|ALTER|VACUUM|ATTACH|DETACH|REINDEX)\b/i.test(bare) || /\bREPLACE\b(?!\s*\()/i.test(bare)) return false;
  return bare.split(";").map((s) => s.trim()).filter(Boolean).every((s) => /^(SELECT|EXPLAIN|WITH)\b/i.test(s) || PRAGMA_READ.test(s));
}
