/**
 * admin/release-pre.mjs — 出しの帯の 12-15 の段 (先の見張り・画面の確かめ・版上げ・後片付け) と段ごとの時刻 (設計図 system.md Y-117)。
 *   12-15 に R-09 が変わり、最終チェック長は立ってすぐ版上げ前の HEAD で check-all を裏で回す (1460/1461 の確かめと同時)。
 *   帯は deploy:web の中の段しか知らず、v1.0.8 では check-all の最中に「今ここ」が無く、check-all の赤の中止を「上げ ✕」と読んだ
 *   (止まりの文の「版上げ」。オーナー 12-15「なら管理画面と乖離があるのでは」、ブラック 271)。
 *   check-all の進みは repo の progress/check-all-run.log の「check-all 始め」の塊から読む (出しの始め以後・deploy:web の開始より前で、
 *   run.log に check-all の行がある時だけ。deploy:web の中の ⓪ で回った塊は出す前の見張りの物)。
 *   時刻は手元の記録の実際の時刻だけ (run.log は分、check-all と出す前の見張りは秒、上げの終わりは deploy の出力のファイルの書いた時)。
 */

/** 記録の否定の行 (「版上げ・deploy はしていない」「版上げ前の HEAD」) は段の印にしない */
const NOT = /していない|しない|せず|せぬ|前の\s*HEAD|版上げ前/;
const CA = /check-all|main 全体の見張り/;
export const SCREEN_RE = /146[01]|preview:prod|本番の作り|開発版の作り|画面の確かめ/;
const SCREEN_OK = /(146[01]|本番の作り|開発版の作り|画面の確かめ).*(通り|通った|OK|ＯＫ|済み|○)/;
export const BUMP_RE = /版上げ|版を上げ|version bump/i;
const BUMP_OK = /(版上げ|版を上げ).*(commit|済み|した)/;
export const TIDY_RE = /後片付け|req-shipped|印は?消した|印を消/;
export const TIDY_OK = /後片付け.*済み|印は?消した|印を消した|req-shipped.*(apply|済み)/;

const TS = /^(\d\d):(\d\d):(\d\d) (.*)$/;
/** 「HH:MM:SS」→ その日の ms (base より 12 時間以上前なら次の日) */
const atOf = (day, h, m, s, base) => {
  const d = new Date(day); d.setHours(Number(h), Number(m), Number(s), 0);
  let t = d.getTime();
  if (base != null && t < base - 12 * 3600e3) t += 86400e3;
  return t;
};

/**
 * check-all-run.log の中から、この出しの「先の見張り」の塊を取る。
 *   text = check-all-run.log の中身、day = 出しの日、fromAt = 出しの始め (run.log の最初の行)、untilAt = deploy:web の開始 (無ければ null)
 *   返り = { startAt, endAt, total, head, rows: [{ hm, mark, label, sec, note }], end: { ok, red, sec, text } | null } か null
 */
export function checkAllBlock({ text = "", day, fromAt, untilAt = null }) {
  if (!text || fromAt == null) return null;
  const rows = String(text).replace(/\r/g, "").split("\n");
  let best = null;
  for (let i = 0; i < rows.length; i++) {
    const m = TS.exec(rows[i]);
    if (!m || !/^check-all 始め[:：]/.test(m[4])) continue;
    const at = atOf(day, m[1], m[2], m[3], fromAt);
    // 分の粒で比べる (run.log は分まで)
    const min = Math.floor(at / 60e3);
    if (min < Math.floor(fromAt / 60e3)) continue;
    if (untilAt != null && min >= Math.floor(untilAt / 60e3)) continue;
    best = { i, at, text: m[4] };
  }
  if (!best) return null;
  const total = Number(/(\d+)\s*本/.exec(best.text)?.[1] ?? 0) || null;
  const head = /HEAD\s+(\w+)/.exec(best.text)?.[1] ?? null;
  const out = { startAt: best.at, endAt: null, total, head, rows: [], end: null };
  for (let i = best.i + 1; i < rows.length; i++) {
    const m = TS.exec(rows[i]);
    if (!m) continue;
    const body = m[4];
    if (/^check-all 始め[:：]/.test(body)) break; // 次の塊
    const at = atOf(day, m[1], m[2], m[3], best.at);
    const e = /^(済み|止まり) check-all[:：]\s*(.*)$/.exec(body);
    if (e) {
      const red = Number(/赤\s*(\d+)/.exec(e[2])?.[1] ?? 0);
      out.end = { ok: e[1] === "済み" && red === 0, red, sec: Number(/(\d+)\s*秒\s*$/.exec(e[2])?.[1] ?? 0) || null, text: `${e[1]} check-all: ${e[2]}` };
      out.endAt = at;
      break;
    }
    const r = /^([○×－-])\s+(.*?)(?:\s+\((\d+) 秒\))?(?:(?::\s+|：\s*)(.*))?$/.exec(body); // 「lint:hex」の : は名前の内 (後ろに空白の無い :)
    if (r) out.rows.push({ hm: `${m[1]}:${m[2]}:${m[3]}`, mark: r[1], label: r[2].replace(/[:：]\s*前の結果を使った.*$/, ""), sec: r[3] ? Number(r[3]) : null, note: (r[4] ?? "").slice(0, 160) });
  }
  return out;
}

/** 先の見張りの吹き出しの行 (check-all の 1 本ずつ。○ 通った・× 赤・－ 前の結果を使った、まだの本数は 1 行に) */
export function checkAllItems(block, state) {
  if (!block) return [{ label: "check-all (版上げ前の HEAD、裏で 1 回)", rule: "R-09", state, note: "check-all-run.log にこの出しの塊が無い" }];
  const items = block.rows.map((r) => ({
    label: r.label, rule: "", note: [r.mark !== "○" && r.mark !== "×" && "前の結果を使った", r.sec != null && `${r.sec} 秒`, r.note.replace(/^前の結果を使った\s*/, "")].filter(Boolean).join(" · "),
    // 「－ 前の結果を使った」は通った物として数える (飛ばしたのではない。済みのまとめの「飛ばした所」に並べない)
    state: r.mark === "×" ? (/知らせ/.test(r.label) ? "done" : "fail") : "done",
  }));
  // 知らせの × (「check-flag-age --gate (G-56、知らせ)」) は止めない。本数の外のこともある
  for (const it of items) if (it.state === "done" && /知らせ/.test(it.label) && block.rows.find((r) => r.label === it.label)?.mark === "×") it.note = `× 知らせ (止めない)${it.note ? ` · ${it.note}` : ""}`;
  // 吹き出しが 41 行にならないよう: × を先頭に、10 秒以上かかった物・前の結果を使った物・知らせは 1 行ずつ、残りの短い ○ は 1 行にまとめる
  const keep = (r, it) => it.state === "fail" || (r.sec ?? 0) >= 10 || r.mark !== "○" || /知らせ/.test(it.note);
  const short = block.rows.map((r, i) => [r, items[i]]).filter(([r, it]) => !keep(r, it));
  const shown = block.rows.map((r, i) => [r, items[i]]).filter(([r, it]) => keep(r, it)).sort(([, a], [, b]) => (a.state === "fail" ? 0 : 1) - (b.state === "fail" ? 0 : 1)).map(([, it]) => it);
  items.length = 0;
  items.push(...shown);
  if (short.length) items.push({ label: `ほか ${short.length} 本 (各 10 秒まで)`, rule: "", state: "done", note: `${short.map(([r]) => r.label.replace(/\s*\(.*$/, "")).join("・").slice(0, 150)} · 合わせて ${short.reduce((a, [r]) => a + (r.sec ?? 0), 0)} 秒` });
  const left = block.total ? Math.max(0, block.total - block.rows.length) : 0;
  if (!block.end && left > 0) items.push({ label: `残り ${left} 本`, rule: "", state: state === "fail" ? "fail" : "run", note: "回している (済んだ順に 1 行ずつ出る)" });
  items.unshift({ label: `check-all (HEAD ${block.head ?? "?"}・${block.total ?? "?"} 本)`, rule: "R-09", state: block.end ? (block.end.ok ? "done" : "fail") : state, note: block.end?.text ?? "回している" });
  return items;
}

/**
 * 12-15 の段の様子。L = run.log の行 [{ at, text }]、block = checkAllBlock の返り、previewAt = release-<版>-preview-run.log の出来た時 (無ければ null)
 *   返り = { checkall, screen, bump, tidy } (wait・run・done・fail)
 */
export function preStates({ L = [], block = null, previewAt = null, webStarted = false }) {
  const T = L.map((l) => l.text).filter((t) => !NOT.test(t) || /通り|済み/.test(t));
  const any = (re) => T.some((t) => re.test(t));
  const st = { checkall: "wait", screen: "wait", bump: "wait", tidy: "wait" };
  // 先の見張り: run.log に check-all の行 (deploy:web の開始より前) があり、塊がある時だけ (前の形の出しは ⓪ が出す前の見張りの中)
  if (block) st.checkall = block.end ? (block.end.ok ? "done" : "fail") : "run";
  else if (!webStarted && L.some((l) => CA.test(l.text) && /裏|始め|回す/.test(l.text))) st.checkall = "run";
  const sc = T.filter((t) => SCREEN_RE.test(t) && !/146[01]\s*は?\s*止め/.test(t));
  if (sc.length || previewAt != null) st.screen = sc.some((t) => SCREEN_OK.test(t)) ? "done" : "run";
  if (any(BUMP_RE)) st.bump = any(BUMP_OK) ? "done" : "run";
  if (any(TIDY_RE)) st.tidy = any(TIDY_OK) ? "done" : "run";
  return st;
}

/** run.log のその段の行 (否定の行「版上げ前の」「はしていない」と「1461 は止めた」は除く。吹き出しの行) */
export const stageLines = (L, re) => L.filter((l) => re.test(l.text) && (!NOT.test(l.text) || /通り|済み/.test(l.text)) && !/146[01]\s*は?\s*止め/.test(l.text));

const firstAt = (L, re, after = -Infinity) => L.find((l) => l.at >= after && re.test(l.text) && (!NOT.test(l.text) || /通り|済み/.test(l.text)))?.at ?? null;

/**
 * 段ごとの時刻 { <段の id>: { from, to } } (ms、まだの端は null = 帯が今の時刻で数える)。
 *   deploy = 今の回の deploy の出力 (出す前の見張りの「HH:MM:SS」の行)、deployEndAt = その出力のファイルを最後に書いた時
 */
export function stageTimes({ stages = [], L = [], block = null, previewAt = null, deploy = "", deployEndAt = null, day, re }) {
  const S = Object.fromEntries(stages.map((s) => [s.id, s.state]));
  const out = {};
  const put = (id, from, to) => {
    if (from == null || S[id] === "wait" || S[id] === "skip") return;
    out[id] = { from, to: S[id] === "run" ? null : to ?? null };
  };
  if (block) put("checkall", block.startAt, block.endAt);
  const scFrom = [previewAt, firstAt(L, SCREEN_RE)].filter((x) => x != null).sort((a, b) => a - b)[0] ?? null;
  const bumpAt = firstAt(L, BUMP_OK) ?? firstAt(L, BUMP_RE);
  put("screen", scFrom, firstAt(L, SCREEN_OK) ?? bumpAt);
  put("bump", bumpAt, firstAt(L, BUMP_OK) ?? bumpAt);
  for (const [id, a, b] of [["d1", /D1/, /D1.*(済み|rc=0)/], ["worker", /server\/live|Worker/, /(server\/live|Worker).*(済み|Version|rc=0)/], ["tsc", re.tsc, re.tscOk]]) put(id, firstAt(L, a), firstAt(L, b));
  // deploy:web の中: 見張り+作り = 開始 → 出す前の見張りの最初の行、出す前の見張り = 最初の行 → 「済み: 止め」、上げ = その後 → 出力のファイルの最後
  const webAt = [...L].reverse().find((l) => re.webStart.test(l.text))?.at ?? null;
  const webOkAt = [...L].reverse().find((l) => re.webOk.test(l.text))?.at ?? null;
  const pts = String(deploy).split("\n").map((l) => TS.exec(l.trim())).filter(Boolean);
  const base = webAt ?? block?.startAt ?? null;
  const preFrom = pts[0] ? atOf(day, pts[0][1], pts[0][2], pts[0][3], base) : null;
  const preEndM = pts.find((m) => /^済み[:：]\s*止め/.test(m[4]));
  const preTo = preEndM ? atOf(day, preEndM[1], preEndM[2], preEndM[3], base) : null;
  put("build", webAt, preFrom);
  put("preguard", preFrom, preTo);
  put("upload", preTo, deployEndAt ?? webOkAt);
  const verAt = firstAt(L, re.verify, webOkAt ?? Infinity);
  put("verify", webOkAt, verAt);
  const pushAt = [firstAt(L, re.pushDone, webOkAt ?? -Infinity), firstAt(L, /push\s+[0-9a-f]{7,}/, webOkAt ?? -Infinity)].filter((x) => x != null).sort((a, b) => a - b)[0] ?? null;
  put("push", verAt ?? webOkAt, pushAt);
  put("tidy", pushAt ?? firstAt(L, TIDY_RE), firstAt(L, TIDY_OK));
  return out;
}
