/**
 * admin/fake.mjs — 管理画面の作り物 (--fake / EXILEDESK_ADMIN_FAKE=1)。本番に行かず、全部の口が動く中身をメモリの中に作る (Y-110 の画面を作る・スナップを撮る用)。
 *   D1 は node:sqlite のメモリ (server/live の migrations と migrations-posts をそのまま当てる) = 箱の UPDATE と記事の review() が本物の SQL で動く。KV は Map。
 *   中身: 要望 8 (返事済み 2・保留 1・バグと要望・ja と en・画像付き 1)・箱 6 (wait 2・ok 2・no 1・used 1)・記事 4 (見る待ち 1・出した 2・隠した 1)・記録 5 行。
 *   書くとメモリの中だけ変わり、記録は by = "fake" (置き場は data-cache/admin-fake/、立つたびに作り直す)。
 */
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ADMIN_DIR, LOG_FILE, ROOT, ensureDir } from "./log.mjs";

const LIVE = join(ROOT, "server", "live");
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

/** D1 の形 (prepare・bind・first・all・run・batch) を node:sqlite のメモリで */
async function sqliteD1(migDir) {
  const { DatabaseSync } = await import("node:sqlite");
  const raw = new DatabaseSync(":memory:");
  for (const f of readdirSync(migDir).filter((f) => f.endsWith(".sql")).sort()) raw.exec(readFileSync(join(migDir, f), "utf8"));
  const norm = (v) => (v === undefined ? null : typeof v === "boolean" ? (v ? 1 : 0) : v);
  const mk = (sql, args) => ({
    bind: (...a) => mk(sql, a.map(norm)),
    first: async () => raw.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: raw.prepare(sql).all(...args), success: true }),
    run: async () => (raw.prepare(sql).run(...args), { success: true }),
    _run: () => (/^\s*select/i.test(sql) ? raw.prepare(sql).all(...args) : raw.prepare(sql).run(...args)),
  });
  return {
    raw,
    prepare: (sql) => mk(sql, []),
    batch: async (stmts) => {
      raw.exec("BEGIN");
      try { const out = stmts.map((s) => s._run()); raw.exec("COMMIT"); return out; }
      catch (e) { raw.exec("ROLLBACK"); throw e; }
    },
  };
}

const H = 3600e3, D = 86400e3;
const fakeSteps = new Map(); // 返事の作り物の段 (id → { done, fail })
const iso = (ms) => new Date(ms).toISOString();
const aim = (ja, en) => ({ modId: `fake/${en.replace(/\W+/g, "")}`, tier: 1, ja, en });

function seedFeedback(kv, now) {
  const ctx = (o) => ({ version: "0.1.878", lang: "ja", base: "Sapphire Ring", mode: "hand", ...o });
  // その時の画面を開く (Y-120c) の見本: エミュは打った手の手順 (hand.plan)、シミュ・デイリーは見本の木 (visual-guard の tree-s0hIXAlm)
  const plan = { schema: "craft-stage-plan/1", title: null, base: "Sapphire Ring", item_level: 82, start_rarity: "normal", start_paste: null, seed: 4242, steps: ["transmute", "augment", "regal", "chaos", "chaos"].map((c, i) => ({ currency: c, omen: null, times: 1, note: null, seed: 1000 + i })) };
  const emu = { scene: { page: "emu" }, hand: { plan, steps: plan.steps.length } };
  let tree = null; try { tree = { code: readFileSync(join(ROOT, "scripts", "visual-guard-samples", "tree-s0hIXAlm.txt"), "utf8").trim(), ageSec: 60 }; } catch { /* 無ければ木の道は出ない */ }
  const list = [
    { id: "fake000A", kind: "bug", text: "エミュでカオスオーブを打つと MOD が 2 つ消えることがある。再現はまだ 1 回だけです。", context: ctx({ summaryJa: ["エミュレーター · Sapphire Ring · 手 5"], ...emu }), images: ["imgFake01"] },
    { id: "fake000B", kind: "request", text: "シミュレーターの木を画像で保存したいです", context: ctx({ mode: "sim", base: null, scene: { page: "sim" }, treeDraft: tree }) },
    { id: "fake000C", kind: "bug", text: "The daily ranking does not update after I submit.", context: ctx({ lang: "en", base: "Time-Lost Diamond" }) },
    { id: "fake000D", kind: "request", text: "Please add a dark/light theme toggle.", context: ctx({ lang: "en" }) },
    { id: "fake000E", kind: "request", text: "スパムシミュの音を小さくできるようにしてほしい", context: ctx({ base: null, scene: { page: "daily", daily: { view: "detail", topicId: "d2026-12-08", state: "playing", minutes: 12 } }, treeDraft: tree }) },
    { id: "fake000F", kind: "bug", text: "スマホでクラフト台が横にはみ出す", context: ctx({ viewport: { w: 390, h: 844 } }) },
    { id: "fake000G", kind: "request", text: "相場の表示を Divine 換算にもしてほしい", context: ctx({}) },
    { id: "fake000H", kind: "bug", text: "(返事への返事) まだ直っていないようです", context: ctx({ ...emu }), replyTo: "fake000A", ago: 2 },
  ];
  list.forEach((f, i) => {
    const at = now - (f.ago ?? (i + 1) * 5) * H; // ago = 何時間前 (会話の見本の返信は元より新しく)
    const fb = { ...f, at: iso(at), contact: "", ua: "fake", ip: "0.0.0.0" };
    kv.set(`fb:${String(9_999_999_999_999 - at).padStart(13, "0")}:${f.id}`, JSON.stringify(fb));
  });
  // 返事済み 2 (fbr:)。箱の 1 件にも返事
  kv.set("fbhead", JSON.stringify({ at: now, id: "fake000H" })); // 要望の印 (Y-43c、live の feedback.ts が要望を置くたびに書く)
  // 会話の見本 (Y-120b): A に返事 → その人が H で返信 (返事なし)
  kv.set("fbr:fake000A", JSON.stringify({ text: "直しました。次の版 (0.1.879) で確かめてみてください。", version: "0.1.879", at: iso(now - 4 * H) }));
  kv.set("fbr:fake000B", JSON.stringify({ text: "木を画像で保存できるようにしました。", version: "0.1.870", at: iso(now - 30 * H) }));
  kv.set("fbr:fake000D", JSON.stringify({ text: "テーマの切り替えを足しました。", en: "Added a theme toggle. Sharing ExileDesk helps a lot!", version: "0.1.871", at: iso(now - 20 * H) }));
  kv.set("fbr:pbox000003", JSON.stringify({ text: "強制ポップで 6 MOD ですけどよろしいですか！？", at: iso(now - 10 * H), kind: "box" }));
  // 保留 1 (手元のファイルだけ、write.mjs の hold と同じ形)
  writeFileSync(join(ADMIN_DIR, "hold.json"), JSON.stringify({ fake000E: { at: now - H, imgs: 0 } }));
}

async function seedLogs(db, now) {
  db.raw.exec(`INSERT INTO daily_nicks (id, name, name_key, pass_hash, created) VALUES ('nk1', '見本A', '見本A', 'x', ${now - 30 * D}), ('nk2', '見本D', '見本D', 'x', ${now - 20 * D})`);
  const box = (id, h, nick, status, why, note, base, baseJa, ilvl, aims) =>
    db.prepare("INSERT INTO daily_box (id, created, ip_hash, nick_id, note, item, status, why) VALUES (?, ?, NULL, ?, ?, ?, ?, ?)")
      .bind(id, now - h * H, nick, note, JSON.stringify({ base, baseJa, ilvl, aims }), status, why).run();
  await box("pbox000001", 3, "nk1", "wait", null, "火耐性と命中で", "Sapphire Ring", "サファイアリング", 82, [aim("+(31-35)% の火耐性", "+(31-35)% to Fire Resistance"), aim("命中力 +(161-200)", "+(161-200) to Accuracy Rating")]);
  await box("pbox000002", 6, null, "wait", null, "", "Gold Ring", "ゴールドリング", 79, [aim("アイテムレアリティ (11-15)% 増加", "(11-15)% increased Rarity of Items found")]);
  await box("pbox000003", 30, "nk1", "ok", null, "6 MOD 全部", "Ruby Ring", "ルビーリング", 82, [aim("+(41-45)% の冷気耐性", "+(41-45)% to Cold Resistance")]);
  await box("pbox000004", 40, "nk2", "ok", null, "ジュエルで", "Time-Lost Diamond", "タイムロストダイヤモンド", 82, [aim("ミニオンの効果範囲 (3-5)% 増加", "Minions have (3-5)% increased Area of Effect")]);
  await box("pbox000005", 50, null, "no", "運営が落としました: 同じ品が続いた", "", "Iron Ring", "アイアンリング", 50, [aim("+(5-10) の筋力", "+(5-10) to Strength")]);
  await box("pbox000006", 80, "nk2", "used", null, "お題に出た", "Amethyst Ring", "アメジストリング", 82, [aim("+(13-17)% の混沌耐性", "+(13-17)% to Chaos Resistance")]);
  // 今日のお題 (出ている物) と次のお題 (16:00 に出る物)。日 D のお題は D の 16:00 JST から
  const jst = new Date(now + 9 * H), h = jst.getUTCHours(), dayOf = (n) => new Date(Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate() + n)).toISOString().slice(0, 10);
  const [today, next] = h < 16 ? [dayOf(-1), dayOf(0)] : [dayOf(0), dayOf(1)];
  const topic = (day, boxId, base, baseJa, aims) => db.prepare("INSERT INTO daily_topics (id, day, week, box_id, slot, base, base_ja, ilvl, aims, seed, shown_by) VALUES (?, ?, ?, ?, 3, ?, ?, 82, ?, 1, 'roll')").bind(`d${day}`, day, day, boxId, base, baseJa, JSON.stringify(aims)).run();
  await topic(today, "pbox000006", "Amethyst Ring", "アメジストリング", [aim("+(13-17)% の混沌耐性", "+(13-17)% to Chaos Resistance"), aim("+(31-35)% の火耐性", "+(31-35)% to Fire Resistance")]);
  await box("pbox000007", 26, "nk1", "used", null, "次のお題に", "Emerald Ring", "エメラルドリング", 82, [aim("+(31-35)% の雷耐性", "+(31-35)% to Lightning Resistance"), aim("最大ライフ +(60-69)", "+(60-69) to maximum Life")]);
  // 週の予定 (D-80g の見本): 今日のお題の日から 8 日分。お題になっていない日だけ管理画面で直せる
  const PLAN = [["Sapphire Ring", "サファイアリング", "Ring"], ["Leather Belt", "レザーベルト", "Belt"], ["Gold Amulet", "ゴールドアミュレット", "Amulet"], ["Iron Ring", "アイアンリング", "Ring"], ["Heavy Belt", "ヘビーベルト", "Belt"], ["Jade Amulet", "ジェードアミュレット", "Amulet"], ["Ruby Ring", "ルビーリング", "Ring"], ["Topaz Ring", "トパーズリング", "Ring"]];
  for (let i = 0; i < PLAN.length; i++) {
    const day = dayOf(i - (h < 16 ? 1 : 0));
    await db.prepare("INSERT INTO daily_plan (day, week, slot, item_class, base, base_ja, sample_id, ilvl, aims) VALUES (?, ?, ?, ?, ?, ?, NULL, 82, ?)").bind(day, day, i % 7, PLAN[i][2], PLAN[i][0], PLAN[i][1], JSON.stringify([aim("最大ライフ +(60-69)", "+(60-69) to maximum Life"), aim("+(31-35)% の火耐性", "+(31-35)% to Fire Resistance")])).run();
  }
  await topic(next, "pbox000007", "Emerald Ring", "エメラルドリング", [aim("+(31-35)% の雷耐性", "+(31-35)% to Lightning Resistance"), aim("最大ライフ +(60-69)", "+(60-69) to maximum Life")]);
  db.prepare("INSERT INTO fb_images (id, fb_id, at, mime, data) VALUES (?, ?, ?, ?, ?)").bind("imgFake01", "fake000A", now - 5 * H, "image/png", PNG).run();
  // Discord に直に書かれた要望の見本 (Y-46b): 人の 2 つの続け書きは 1 行、webhook (要望管理君) は並ばない
  const sf = (ms) => ((BigInt(ms) - 1420070400000n) << 22n).toString();
  const dm = (ms, author, text, o = {}) => ({ id: sf(ms), at: iso(ms), author, bot: false, webhook: false, text, files: [], ...o });
  const dcBody = { status: "ok", at: iso(now - H), channels: [{ id: "1557330674430648382", name: "要望管理場所", messages: [
    dm(now - 4 * H, "要望管理君", "**💬 要望・バグ** (サイトから)", { bot: true, webhook: true }),
    dm(now - 3 * H, "見本の人", "Discord から失礼します。スパムシミュの音を小さくできますか"),
    dm(now - 3 * H + 5 * 60e3, "見本の人", "PC の版です", { files: ["sound.png"] }),
  ] }] };
  db.prepare("INSERT INTO discord_daily (day, at, body) VALUES (?, ?, ?)").bind(iso(now + 14.5 * H + 9 * H).slice(0, 10), now - H, JSON.stringify(dcBody)).run();
}

async function seedPosts(db, now) {
  const post = (id, nick, lang, status, title, md, pub, why, pubAt) =>
    db.prepare("INSERT INTO blog_posts (id, nick_id, lang, title, md, html, pub_title, pub_md, pub_html, status, re_pending, why, created, updated, submitted_at, published_at, pub_updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)")
      .bind(id, nick, lang, title, md, `<h1>${title}</h1><p>${md.replace(/!\[[^\]]*\]\(i\/\d+\)/g, "")}</p>`, pub ? title : null, pub ? md : null, pub ? `<h1>${title}</h1>` : null, status, why, now - 5 * D, now - 2 * H, now - 3 * H, pubAt, pubAt).run();
  await post("pstAAAA001", "nk1", "ja", "pending", "金の指輪の作り方", "まず エッセンスで ![図](i/1)", false, null, null);
  await post("pstAAAA002", "nk2", "ja", "published", "ジュエルの狙い方", "フラクチャーから始める", true, null, now - 3 * D);
  await post("pstAAAA003", "nk1", "en", "published", "Chaos spam on rings", "Spam until it hits.", true, null, now - 2 * D);
  await post("pstAAAA004", "nk2", "ja", "hidden", "相場の話", "古い相場のまま", true, JSON.stringify(["hidden:相場が古い"]), now - 4 * D);
  db.prepare("INSERT INTO blog_post_images (post_id, n, nick_id, mime, w, h, bytes, data, created) VALUES (?, 1, 'nk1', 'image/png', 16, 16, ?, ?, ?)").bind("pstAAAA001", PNG.length, PNG, now - 4 * D).run();
  // コメント (P-73〜P-75): 見えている 3 (1 つは返信)・隠した 1・消した親 1 (返信あり)
  const cm = (id, post, parent, nick, body, state, at) =>
    db.prepare("INSERT INTO blog_post_comments (id, post_id, parent, nick_id, body, state, ip_hash, at) VALUES (?, ?, ?, ?, ?, ?, 'fakeip', ?)").bind(id, post, parent, nick, body, state, at).run();
  await cm("fakecmt00001", "pstAAAA002", null, "nk1", "参考になりました。フラクチャーの後は何を打ちますか?", "ok", now - 2 * D);
  await cm("fakecmt00002", "pstAAAA002", "fakecmt00001", "nk2", "ありがとうございます。次は完璧なエッセンスです。", "ok", now - 2 * D + H);
  await cm("fakecmt00003", "pstAAAA002", null, "nk1", "宣伝 https://example.com", "hidden", now - D);
  await cm("fakecmt00004", "pstAAAA003", null, "nk2", "", "deleted", now - D);
  await cm("fakecmt00005", "pstAAAA003", "fakecmt00004", "nk1", "Nice guide!", "ok", now - 3 * H);
  db.prepare("UPDATE blog_posts SET likes = ?, comments = ? WHERE id = ?").bind(4, 2, "pstAAAA002").run();
  db.prepare("UPDATE blog_posts SET likes = ?, comments = ? WHERE id = ?").bind(1, 1, "pstAAAA003").run();
}

/** 記録 5 行 (返事 2・箱 2 (1 つは落ちた)・記事 1)。箱の落としは今の中身 (pbox000005 = no) と前後が合うので「戻す」が効く */
function seedLog(now) {
  rmSync(LOG_FILE, { force: true });
  const rows = [
    [{ by: "fake", kind: "reply", what: "要望への返事", target: "fbr:fake000B", before: null, after: JSON.stringify({ text: "木を画像で保存できるようにしました。", version: "0.1.870", at: iso(now - 30 * H) }) }, "ok", 30],
    [{ by: "script", kind: "reply", what: "要望への返事", target: "fbr:fake000D", before: null, after: JSON.stringify({ text: "テーマの切り替えを足しました。" }) }, "ok", 20],
    [{ by: "fake", kind: "box", what: "箱 drop", target: "daily_box:pbox000005", before: { status: "wait", why: null }, after: { status: "no", why: "運営が落としました: 同じ品が続いた" } }, "ok", 12],
    [{ by: "fake", kind: "box", what: "箱 note", target: "daily_box:pbox000002", before: { status: "wait", note: "x" }, after: { status: "wait", note: "" } }, "fail", 8],
    [{ by: "fake", kind: "post", what: "記事 publish", target: "blog_posts:pstAAAA003", before: { status: "pending", re_pending: 0, why: null }, after: { act: "publish" } }, "ok", 6],
  ];
  const lines = [];
  rows.forEach(([r, state, h], i) => {
    const id = `fake${i}-${(now - h * H).toString(36)}`;
    lines.push(JSON.stringify({ id, at: iso(now - h * H), state: "start", bookmark: null, ...r }));
    lines.push(JSON.stringify({ id, at: iso(now - h * H + 2000), state, note: state === "ok" ? "" : "作り物の失敗 (wrangler が落ちた形)" }));
  });
  writeFileSync(LOG_FILE, lines.map((l) => l + "\n").join(""));
}

export async function fakeSource(now = Date.now()) {
  ensureDir();
  const logs = await sqliteD1(join(LIVE, "migrations"));
  const posts = await sqliteD1(join(LIVE, "migrations-posts"));
  const kv = new Map();
  seedFeedback(kv, now);
  await seedLogs(logs, now);
  await seedPosts(posts, now);
  seedLog(now);
  const pick = (db) => (db === "exiledesk-posts" ? posts : logs);
  let ann = ""; // 全体アナウンスも初めは出していない
  let maint = ""; // 初めは何も止めていない (本物の maint.txt が無い時と同じ)。止めの見本は試しの台本の中で押して作る
  // 見張り (Y-111) の見本: 立てて少し後に、箱の投稿と要望が 1 つずつ届く (EXILEDESK_ADMIN_FAKE_ARRIVE_MS、0 で届かない)
  const arrive = Number(process.env.EXILEDESK_ADMIN_FAKE_ARRIVE_MS ?? 40000);
  if (arrive > 0) setTimeout(() => {
    const t = Date.now();
    logs.raw.prepare("INSERT INTO daily_box (id, created, ip_hash, nick_id, note, item, status, why) VALUES (?, ?, NULL, 'nk2', ?, ?, 'wait', NULL)").run("pboxnew001", t, "今送った投稿", JSON.stringify({ base: "Topaz Ring", baseJa: "トパーズリング", ilvl: 82, aims: [aim("+(31-35)% の雷耐性", "+(31-35)% to Lightning Resistance")] }));
    kv.set(`fb:${String(9_999_999_999_999 - t).padStart(13, "0")}:fNew0001`, JSON.stringify({ id: "fakenew1", kind: "bug", text: "今送った要望: 打ち直しで画面が固まる", at: iso(t), context: { version: "0.1.879", lang: "ja" }, images: [] }));
    kv.set("fbhead", JSON.stringify({ at: t, id: "fakenew1" }));
  }, arrive).unref();
  return {
    fake: true,
    d1Read: async (db, sql) => pick(db).raw.prepare(sql).all(),
    kvList: async (prefix) => [...kv.keys()].filter((k) => k.startsWith(prefix)),
    kvBulk: async (keys) => Object.fromEntries(keys.filter((k) => kv.has(k)).map((k) => [k, kv.get(k)])),
    kvGet: async (key) => kv.get(key) ?? null,
    bookmark: async () => null,
    writer: async (db) => pick(db),
    kvWrite: async (key, value) => void (value == null ? kv.delete(key) : kv.set(key, value)),
    /** 返事の作り物: 台本と同じ記録 (Y-112 ②) を通して Map に置くだけ。合図・確かめの段は済みとする */
    /** 止めるスイッチの作り物 (Y-116): maint.txt はメモリだけ (本物のファイル・合図のサイトに触れない)。置き直しは 1.5 秒かかる形 */
    maintLocal: () => maint,
    maintWrite: async (text) => { await new Promise((ok) => setTimeout(ok, 1500)); maint = text; },
    maintLive: async () => maint,
    /** 全体アナウンスの作り物 (Y-118): announce.json はメモリだけ。英語は claude を呼ばず、決まった見本の文を 1.5 秒で返す */
    annLocal: () => ann,
    annWrite: async (text) => { await new Promise((ok) => setTimeout(ok, 1500)); ann = text; },
    annLive: async () => ann,
    translate: async (ja) => { await new Promise((ok) => setTimeout(ok, 1500)); return `[EN sample] ${ja.length} chars of Japanese. Maintenance will finish around 18:00 JST. Thank you for using ExileDesk!`; },
    /** 次のお題の差し替えの作り物 (台本 daily-roll --redo の形だけ: 前のお題の箱を ok に戻し、選んだ物を used にして行を書き換える) */
    async redo(args) {
      const day = args[args.indexOf("--day") + 1], id = `d${day}`;
      const cur = logs.raw.prepare("SELECT box_id FROM daily_topics WHERE id = ?").get(id);
      if (!cur) throw new Error("お題を変えられなかった: 直す口: ④ 置いたお題が無い");
      const ti = args.indexOf("--tune");
      if (ti >= 0) { // 細かい設定の作り物: 段・印をお題の狙いに写し、品質を写しに置く (本物は _daily-tune.mjs で組み直す)
        const t = JSON.parse(args[ti + 1]), by = new Map(t.aims.map((a) => [a.modId, a]));
        const row = logs.raw.prepare("SELECT aims FROM daily_topics WHERE id = ?").get(id);
        const aims = JSON.parse(row.aims).map((a) => { const x = by.get(a.modId) ?? {}; const { noFrac: _n, ...rest } = a; return { ...rest, tier: x.tier ?? a.tier, ...(x.noFrac ? { noFrac: 1 } : {}) }; });
        logs.raw.prepare("UPDATE daily_topics SET aims = ?, type_snap = ? WHERE id = ?").run(JSON.stringify(aims), JSON.stringify({ quality: t.quality, quiet: 1 }), id);
        return "作り物: 段・聖別・品質を直して組み直した (知らせは流さない)";
      }
      const pi = args.indexOf("--pick"), ri = args.indexOf("--reject-box");
      // 本物は外れたら控えから戻す = 何も変わらない。作り物は先に確かめる
      if (pi >= 0 && args[pi + 1] !== "plan" && !["ok", "wait"].includes(logs.raw.prepare("SELECT status FROM daily_box WHERE id = ?").get(args[pi + 1])?.status)) throw new Error(`お題を変えられなかった: 直す口: 何も書かずに終わる — 選んだ投稿 ${args[pi + 1]} が箱に無い`);
      if (cur.box_id) logs.raw.prepare(ri >= 0 ? "UPDATE daily_box SET status = 'no', why = ? WHERE id = ?" : "UPDATE daily_box SET status = 'ok' WHERE id = ?").run(...(ri >= 0 ? [args[ri + 1], cur.box_id] : [cur.box_id]));
      const want = pi >= 0 ? args[pi + 1] : logs.raw.prepare("SELECT id FROM daily_box WHERE status = 'ok' AND id != ? ORDER BY id LIMIT 1").get(cur.box_id ?? "")?.id ?? "plan";
      if (want === "plan") {
        logs.raw.prepare("UPDATE daily_topics SET box_id = NULL, base = 'Lazuli Ring', base_ja = 'ラズライトリング', aims = ? WHERE id = ?").run(JSON.stringify([aim("最大マナ +(60-69)", "+(60-69) to maximum Mana")]), id);
        return "作り物: 予定のベースで組み直した";
      }
      const b = logs.raw.prepare("SELECT id, item, status FROM daily_box WHERE id = ?").get(want);
      if (!b || !["ok", "wait"].includes(b.status)) throw new Error(`お題を変えられなかった: 直す口: 何も書かずに終わる — 選んだ投稿 ${want} が箱に無い`);
      const it = JSON.parse(b.item);
      logs.raw.prepare("UPDATE daily_box SET status = 'used' WHERE id = ?").run(want);
      logs.raw.prepare("UPDATE daily_topics SET box_id = ?, base = ?, base_ja = ?, aims = ? WHERE id = ?").run(want, it.base, it.baseJa ?? null, JSON.stringify(it.aims ?? []), id);
      return `作り物: 投稿 ${want} で組み直した`;
    },
    /** 返事の作り物: 印 (o.until) まで済んだ形で返し、続き (resume) は 4 秒待って読めた形。文に「止まる見本」があれば続きの確かめで止まる (1 回目だけ) */
    async reply(o, say = () => {}) {
      const { logBefore, logDone } = await import("./log.mjs");
      const all = o.pop === false ? ["put", "verify"] : ["put", "txt", "signal", "verify"];
      if (o.resume) {
        const st = fakeSteps.get(o.id) ?? { done: ["put"], fail: false };
        if (o.until) return { id: o.id, done: all.slice(0, all.indexOf(o.until) + 1) };
        await new Promise((ok) => setTimeout(ok, 4000));
        if (st.fail) { st.fail = false; for (const x of all) if (x !== "verify" && !st.done.includes(x)) { st.done.push(x); say(`済み: ${x}`); } fakeSteps.set(o.id, st); throw new Error("確かめで止まった: 2 分待っても本番の返事の口から今の文が読めない (作り物)"); }
        for (const x of all) if (!st.done.includes(x)) { st.done.push(x); say(`済み: ${x}`); }
        fakeSteps.set(o.id, st);
        return { id: o.id, done: st.done };
      }
      const key = `fbr:${o.id}`;
      const body = { text: o.ja.trim(), ...(o.en?.trim() ? { en: o.en.trim() } : {}), ...(o.version ? { version: o.version } : {}), at: new Date().toISOString(), ...(o.kind === "box" ? { kind: "box" } : {}), ...(o.pop === false ? { pop: false } : {}) };
      const logId = logBefore({ by: "fake", kind: "reply", what: `${o.kind === "box" ? "クラフト箱の投稿" : "要望"}への返事`, target: key, before: kv.get(key) ?? null, after: JSON.stringify(body) });
      kv.set(key, JSON.stringify(body));
      logDone(logId, true);
      const done = o.until ? all.slice(0, all.indexOf(o.until) + 1) : all;
      fakeSteps.set(o.id, { done: [...done], fail: /止まる見本/.test(o.ja) });
      return { id: o.id, logId, done };
    },
  };
}

