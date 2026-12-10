/**
 * tree-open-speed.mjs — 出しの見張り「木を開く速さ」(R-06b、11-29 オーナー「Gも台本に組み込む形で」)。`pnpm deploy:web` の頭で毎回勝手に回る (係が手で回す 1 行ではない)。
 * 決まった 4 本の木 (ブリーチの指輪 181 箱・アビス 532 箱・ヴェールの名前の木 122 箱・嘲笑の仮面の木 540 箱) を打ち方から組み直す秒数と、写しで開く秒数・結果の指紋を出す。
 * ブリーチの指輪の組み直しが 5 秒を超えたら止める (出しを止める。11-29 に 4.3〜4.9 秒、PC の混みで揺れるので、越えた時だけ別の回しでもう 1 回測り、2 回とも越えたら止める。
 * 1 回の回しで組むのは 1 回 = 2 回目は覚えが温まって 4 割ほど速く出る)。写しで開けない時・写しで開いた木の箱・配置・例が組み直しと違う時も止める。
 * 加えて、作り直した木で手ごとの整理 (use-tree の edit → tidyJunk) を 2 回回し、ブリーチの指輪の 2 回目が 100 ms を超えたら (もう 1 回測って 2 回とも越えたら) 止める (ほかの木は数だけ残す。アビスは 11-30 に 480 ms 前後で、線に入れると今の main で落ちるため)。
 * 加えて、重い木 (r/s0hIXAlm) と小さな木で手を 1 つ置く ms を測り、差が 1 秒を超えたら (もう 1 回測って 2 回とも越えたら) 止める (12-04 オーナーの速さの目標)。
 * 木の置き場は本体の data-cache/tree-open-speed/ (人のレシピなので公開のリポジトリに入れない)。1 回ごとの数は同じ所の history.log に 1 行ずつ足す (遅くなりだした頃が後から分かる)。
 * node scripts/tree-open-speed.mjs で 1 分前後
 */
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

/** 止める線 (ms) */
const LIMIT_MS = 5000;
/** 見る木 (先頭が止める線を見る木) */
const TREES = [["breach-ring.txt", "ブリーチの指輪"], ["abyss-532.txt", "アビスの木"], ["veil-named.txt", "ヴェールの名前の木"], ["mask-540.txt", "嘲笑の仮面の木"], ["heavy-s0h.txt", "重い仮面の木 r/s0hIXAlm"], ["small-c1fcd7c5.txt", "小さな木 (要望 c1fcd7c5、33 箱)"]];
const [HEAD_FILE, HEAD_NAME] = TREES[0];
/** 手ごとの整理 (tidyJunk) の止める線 (ms)。作り直した木で 2 回回した 2 回目。1 手 1.6 秒の syncEssClash は 100 倍超 / 画面で打つ手が引っかからない目安 (整理の後に画面の組み直しも掛かるので 1 手の半分以下) */
const TIDY_LIMIT_MS = 100;
/**
 * 開く時の未設定の数え (unsetIssues) の止める線 (ms)。見る木は嘲笑の仮面の木 (540 箱、オーナー 12-03 r/uC0pZjCS「重い理由にぴったしのテスト」)。
 * 段の数えが箱ごとに木全体を数え直す 2 乗 (12-03 に 8.5 秒、開くのが倍になった) が戻ったら止める。直した後は数十 ms
 */
const UNSET_LIMIT_MS = 1000;
const [UNSET_FILE, UNSET_NAME] = TREES[3];
/**
 * 手を 1 つ置く速さの線 (12-04 オーナー「あのツリー環境でも箱が少ない時と一緒の速度で行動できるのが主ね誤差1秒で許容しようか」)。
 * 重い木 (r/s0hIXAlm 555 箱) と小さな木で、手を 1 つ置く ms (probe の handMs、画面の edit の道 + 配置・未設定の数え) の差が 1 秒を超えたら止める。
 * 線の道探し・Vue Flow の箱の測りは画面だけの重さで node では測れない (本番の画面の差は sim-heavy1204 の表で人が測る)
 */
const HAND_GAP_MS = 1000;
const [BIG_FILE, BIG_NAME] = TREES[4];
const [SMALL_FILE, SMALL_NAME] = TREES[5];
const label = new Map(TREES);
const say = (s) => console.log(`[木を開く速さ] ${s}`);
const stop = (s) => { console.error(`[木を開く速さ] 止めました: ${s}。出しを止めてシミュ部長へ (R-06b)`); process.exit(1); };

// 作業場で回しても本体の置き場を見る (git の共通の .git の上)
const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
const DIR = join(dirname(resolve(common)), "data-cache", "tree-open-speed");
const missing = TREES.filter(([f]) => !existsSync(join(DIR, f))).map(([f]) => f);
if (missing.length) stop(`見る木が無い (${DIR} に ${missing.join("・")})`);

/** 木 files を 1 回の回しで測る (行の並び) */
function measure(files) {
  const out = join(tmpdir(), `tree-open-speed-${process.pid}-${Date.now()}.json`);
  const r = spawnSync("pnpm -s exec vitest run -c scripts/tree-open-speed.config.ts --reporter=dot", {
    stdio: ["ignore", "ignore", "inherit"], shell: true,
    env: { ...process.env, TOS_TREES: files.map((f) => join(DIR, f)).join(";"), TOS_OUT: out },
  });
  if (r.status !== 0 || !existsSync(out)) stop(`台本が最後まで回らなかった (終わりの番号 ${r.status})`);
  const rows = JSON.parse(readFileSync(out, "utf8"));
  rmSync(out, { force: true });
  return rows;
}
const stamp = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Tokyo" });
/** 1 行を出して history.log に残す */
function report(x, note = "") {
  const fp = Object.entries(x.fp).map(([k, v]) => `${k}=${v}`).join(" ");
  const copy = x.copyMs == null ? `${x.hasBuilt ? "写しが打ち方と合わない" : "写しを作らない"} (木 ${x.chars} 字・${x.schema})` : `${x.copyMs} ms`;
  const line = `${label.get(x.name) ?? x.name} (${x.boxes} 箱)${note}: 組み直し ${(x.rebuildMs / 1000).toFixed(2)} 秒 / 整理 1 回目 ${x.tidy1Ms} ms・2 回目 ${x.tidy2Ms} ms / 手を 1 つ置く ${x.handMs ?? "-"} ms / 未設定の数え ${x.unsetMs} ms / 最終チェック ${x.checkMs} ms / 写しで開く ${copy} / 指紋 ${fp}`;
  say(line);
  appendFileSync(join(DIR, "history.log"), `${stamp} ${line}\n`);
}

const rows = measure(TREES.map(([f]) => f));
for (const x of rows) report(x);
/**
 * 木の元の箱の数 (置いた時に組めた数)。今の版で 8 割を切った木は線が軽い木を測っている (12-10 監査 A5: 1.0 の決まりで古い手が通らず、ブリーチの指輪 73 箱・アビス 3 箱)。
 * 今は知らせだけ (止めない。オーナー 12-10 おけ、ブラック 268)。1.0 の poe2db の値が出た後に重い見本の木を作り直し、止める形に切り替える (R-06b)
 */
const BOXES_WANT = new Map([["breach-ring.txt", 181], ["abyss-532.txt", 532], ["veil-named.txt", 122], ["mask-540.txt", 540], ["heavy-s0h.txt", 555], ["small-c1fcd7c5.txt", 33]]);
for (const x of rows) {
  const want = BOXES_WANT.get(x.name);
  if (want && x.boxes < want * 0.8) say(`知らせ (止めない): ${label.get(x.name)}が ${x.boxes} 箱しか組めない (元は ${want} 箱、8 割を切った)。線は軽い木を測っている。重い見本の木の作り直し待ち (R-06b)`);
}
const bad = rows.filter((x) => x.copySame === false).map((x) => `${label.get(x.name)}: 写しで開いた木の箱・配置・例が組み直しと違う`);
let head = rows.find((x) => x.name === HEAD_FILE);
if (!head) stop(`${HEAD_NAME}の数が無い`);
if (head.copyMs == null) bad.push(`${HEAD_NAME}が写しで開けない`);
if (head.rebuildMs > LIMIT_MS) {
  // 越えた時だけ、別の回しでもう 1 回 (PC の混みの揺れで止めない)
  say(`${HEAD_NAME}が ${(head.rebuildMs / 1000).toFixed(2)} 秒で線 (${LIMIT_MS / 1000} 秒) を越えたので、もう 1 回測ります`);
  const again = measure([HEAD_FILE]).find((x) => x.name === HEAD_FILE);
  if (!again) stop(`${HEAD_NAME}の 2 回目の数が無い`);
  report(again, " 2 回目");
  head = again;
  if (head.rebuildMs > LIMIT_MS) bad.push(`${HEAD_NAME}の組み直しが 2 回とも線を越えた (${(head.rebuildMs / 1000).toFixed(2)} 秒、線は ${LIMIT_MS / 1000} 秒)`);
}
// 手ごとの整理: 線を見るのは組み直しと同じ先頭の木 (ほかの木は数だけ残す)。越えた時だけ別の回しでもう 1 回 (混みの揺れで止めない)
let tidy = rows.find((x) => x.name === HEAD_FILE);
if (tidy.tidy2Ms > TIDY_LIMIT_MS) {
  say(`${HEAD_NAME}の整理の 2 回目が ${tidy.tidy2Ms} ms で線 (${TIDY_LIMIT_MS} ms) を越えたので、もう 1 回測ります`);
  tidy = measure([HEAD_FILE]).find((x) => x.name === HEAD_FILE);
  if (!tidy) stop(`${HEAD_NAME}の整理の 2 回目の数が無い`);
  report(tidy, " 整理の 2 回目");
  if (tidy.tidy2Ms > TIDY_LIMIT_MS) bad.push(`${HEAD_NAME}の手ごとの整理が 2 回とも線を越えた (2 回目 ${tidy.tidy2Ms} ms、線は ${TIDY_LIMIT_MS} ms)`);
}
// 開く時の未設定の数え: 線を見るのは嘲笑の仮面の木 (ほかの木は数だけ残す)。越えた時だけ別の回しでもう 1 回
let unset = rows.find((x) => x.name === UNSET_FILE);
if (!unset) stop(`${UNSET_NAME}の数が無い`);
if (unset.unsetMs > UNSET_LIMIT_MS) {
  say(`${UNSET_NAME}の未設定の数えが ${unset.unsetMs} ms で線 (${UNSET_LIMIT_MS} ms) を越えたので、もう 1 回測ります`);
  unset = measure([UNSET_FILE]).find((x) => x.name === UNSET_FILE);
  if (!unset) stop(`${UNSET_NAME}の未設定の数えの 2 回目の数が無い`);
  report(unset, " 未設定の数えの 2 回目");
  if (unset.unsetMs > UNSET_LIMIT_MS) bad.push(`${UNSET_NAME}の開く時の未設定の数えが 2 回とも線を越えた (${unset.unsetMs} ms、線は ${UNSET_LIMIT_MS} ms。段の数えの 2 乗が戻っていないか)`);
}
// 手を 1 つ置く: 重い木と小さな木の差。越えた時だけ 2 本を別の回しでもう 1 回
const gapOf = (rs) => { const b = rs.find((x) => x.name === BIG_FILE), m = rs.find((x) => x.name === SMALL_FILE); return b?.handMs == null || m?.handMs == null ? null : { big: b.handMs, small: m.handMs, gap: b.handMs - m.handMs }; };
let gap = gapOf(rows);
if (!gap) stop(`${BIG_NAME}か${SMALL_NAME}の手を置く数が無い`);
if (gap.gap > HAND_GAP_MS) {
  say(`手を 1 つ置く差が ${gap.gap} ms (${BIG_NAME} ${gap.big} ms − ${SMALL_NAME} ${gap.small} ms) で線 (${HAND_GAP_MS} ms) を越えたので、もう 1 回測ります`);
  const again = measure([BIG_FILE, SMALL_FILE]);
  for (const x of again) report(x, " 手の差の 2 回目");
  gap = gapOf(again);
  if (!gap) stop(`手を置く差の 2 回目の数が無い`);
  if (gap.gap > HAND_GAP_MS) bad.push(`手を 1 つ置く差が 2 回とも線を越えた (${BIG_NAME} ${gap.big} ms − ${SMALL_NAME} ${gap.small} ms = ${gap.gap} ms、線は ${HAND_GAP_MS} ms)`);
}
if (bad.length) stop(bad.join(" / "));
say(`済み (${HEAD_NAME} ${(head.rebuildMs / 1000).toFixed(2)} 秒 ≦ ${LIMIT_MS / 1000} 秒・写しで開く ${head.copyMs} ms・整理の 2 回目 ${tidy.tidy2Ms} ms ≦ ${TIDY_LIMIT_MS} ms・${UNSET_NAME}の未設定の数え ${unset.unsetMs} ms ≦ ${UNSET_LIMIT_MS} ms・手を 1 つ置く差 ${gap.gap} ms ≦ ${HAND_GAP_MS} ms)`);
