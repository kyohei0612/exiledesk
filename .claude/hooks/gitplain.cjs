// gitplain.cjs — 見張りが打つ git を、git の設定と属性に左右させない部品 (総点検 12-15 1215-C-02。このファイルだけでは動かない)。
// 差分を読む見張り (足すのでなく直すの fixGaps・全写し・紙と一緒に・通った印の patch-id) は、設定 (diff.noprefix・mnemonicPrefix・external・relative・color.*・
//   core.quotePath・-c で渡した物) や属性 (.gitattributes・.git/info/attributes の -diff・diff=<driver> の textconv / command) で差分の形が変わると、
//   何も見つけずに通す。打つ側で形を決める (設定の見張りを 1 個ずつ足さない):
//   FLAGS: diff の口 (頭は a/ b/・色なし・外の diff と textconv なし・cwd で絞らない)。TEXT: 中身の行を読む時 (属性でバイナリ扱いにされても字で出す)
//   plainEnv: 子の git に同じ設定を効かせる env (GIT_CONFIG_COUNT)。git commit の -c が子に渡す設定と、git の読みを変える環境の変数 (DROP) は外す
//   parsePatch: 差分 (-U0) をファイルごとに { file, old, plus, minus, at } にする。名前は ---/+++ の行で読む (引用符の付いた名前・空白の入った名前も)
const FLAGS = ["--no-color", "--no-ext-diff", "--no-textconv", "--src-prefix=a/", "--dst-prefix=b/", "--no-relative"];
const TEXT = [...FLAGS, "--text"];
const CONFIG = { "diff.noprefix": "false", "diff.mnemonicPrefix": "false", "diff.relative": "false", "core.quotePath": "false", "color.ui": "false", "color.diff": "false" };
// 外から来ると git の読みを変える環境の変数: -c・GIT_CONFIG_COUNT で渡した設定、外の diff、差分の前後の行数、pathspec の読み方 (:(literal) が効かなくなる)、属性の出どころ
const DROP = /^GIT_(CONFIG_(COUNT|KEY_\d+|VALUE_\d+|PARAMETERS)|EXTERNAL_DIFF|DIFF_OPTS|(LITERAL|GLOB|NOGLOB|ICASE)_PATHSPECS|ATTR_SOURCE)$/i;
/** env に CONFIG を載せた写し (DROP の変数は捨てる)。差分を読む git は台本を手で回す時もこの env で打つ */
function plainEnv(env = process.env) {
  const out = {};
  for (const [k, v] of Object.entries(env)) if (!DROP.test(k)) out[k] = v;
  const pairs = Object.entries(CONFIG);
  out.GIT_CONFIG_COUNT = String(pairs.length);
  pairs.forEach(([k, v], i) => { out[`GIT_CONFIG_KEY_${i}`] = k; out[`GIT_CONFIG_VALUE_${i}`] = v; });
  return out;
}

// 引用符の付いた名前 ("a/src/\346…" の形) を戻す。空白の入った名前の後ろの TAB も落とす
function unquote(s) {
  s = String(s).replace(/\t$/, "");
  if (!/^".*"$/.test(s)) return s;
  const body = s.slice(1, -1), bytes = [];
  const ESC = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11 };
  for (let i = 0; i < body.length; i++) {
    if (body[i] !== "\\") { bytes.push(...Buffer.from(body[i], "utf8")); continue; }
    const oct = body.slice(i + 1, i + 4).match(/^[0-7]{1,3}/);
    if (oct) { bytes.push(parseInt(oct[0], 8) & 255); i += oct[0].length; continue; }
    i++;
    if (body[i] in ESC) bytes.push(ESC[body[i]]); else bytes.push(...Buffer.from(body[i] || "", "utf8"));
  }
  return Buffer.from(bytes).toString("utf8");
}
const side = (s) => { const p = unquote(s); return p === "/dev/null" ? null : p.replace(/^[ab]\//, ""); };

/** 差分の字 → [{ file (新しい名前。消したファイルは前の名前), old, plus: [足した行], minus: [消した行], at: [[新しい側の頭の行, 行の数]…] }] */
function parsePatch(text) {
  const out = [];
  let cur = null, head = false;
  for (const ln of String(text).split(/\r?\n/)) {
    if (ln.startsWith("diff --git ")) {
      // 名前の仮置き (中身の無い差分 = 空のファイル・権限だけ、には ---/+++ の行が無い)
      const same = ln.match(/^diff --git a\/(.+) b\/\1$/), quoted = ln.match(/^diff --git ("a\/.*") ("b\/.*")$/);
      cur = { file: same ? same[1] : quoted ? side(quoted[2]) : null, old: null, plus: [], minus: [], at: [] };
      out.push(cur); head = true; continue;
    }
    if (!cur) continue;
    if (head) {
      // 頭の行 (最初の @@ まで)。ここを過ぎた「--- 」「+++ 」は消した・足した中身の行
      let m;
      if ((m = ln.match(/^--- (.+)$/))) { cur.old = side(m[1]); cur.file = cur.file || cur.old; continue; }
      if ((m = ln.match(/^\+\+\+ (.+)$/))) { cur.file = side(m[1]) || cur.old || cur.file; continue; }
      if ((m = ln.match(/^rename (from|to) (.+)$/))) { if (m[1] === "from") cur.old = unquote(m[2]); else cur.file = unquote(m[2]); continue; }
      if (!ln.startsWith("@@")) continue;
      head = false;
    }
    const h = ln.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/);
    if (h) { cur.at.push([Number(h[1]), h[2] === undefined ? 1 : Number(h[2])]); continue; }
    if (ln.startsWith("+")) cur.plus.push(ln.slice(1));
    else if (ln.startsWith("-")) cur.minus.push(ln.slice(1));
  }
  return out.filter((e) => e.file);
}

module.exports = { FLAGS, TEXT, CONFIG, plainEnv, unquote, parsePatch };
